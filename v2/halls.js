"use strict";
// ═══════════════════════════════════════════════════════════════
//  HALLS — floors and walls put together, room by room.
//  Everything that never moves is painted once into squares of six tiles and kept; a tile is
//  painted again only when more of its surroundings has been seen, or the map itself changes.
// ═══════════════════════════════════════════════════════════════
const CH=6,CU=CH*52,CEDGE=4;       // a square is 6 tiles a side, with a few pixels of overlap so no seam shows
let KEEP=22,MAPV=0,SQUARES=new Map(),SQS=0,LIFE=[],LIFEKEY=''; // LIFE: what hangs, burns or glows on the walls of this floor
const isWall=(x,y)=>x<0||y<0||x>=MW||y>=MH||MAP[y][x]===T.WALL;
const seen=(x,y)=>x>=0&&y>=0&&x<MW&&y<MH&&EXPLORED[y][x];
const RAISE=14;                    // how far a wall top leans over the tile behind it
const isFace=(x,y)=>isWall(x,y)&&y+1<MH&&!isWall(x,y+1);
// a wall stands tall unless there is known floor right behind it, which it must not hide
const isTall=(x,y)=>isFace(x,y)&&(isWall(x,y-1)||!seen(x,y-1));
const loft=(x,y)=>seen(x,y+1)&&isTall(x,y+1)&&!(seen(x,y)&&!isWall(x,y)); // this tile is covered by the wall below it
const roomBy=(x,y)=>PZ.find(r=>x>=r.x&&x<r.x+r.w&&y>=r.y&&y<r.y+r.h)||ROOMS.find(r=>x>=r.x&&x<r.x+r.w&&y>=r.y&&y<r.y+r.h);

// ── SURFACES AS BRUSHES ──
let FILLS=new Map();
function texFill(g,k){const id=THEME.name+k;let p=FILLS.get(id);if(!p){p=g.createPattern(TEX[k],'repeat');p.setTransform(new DOMMatrix().scale(1/TEX.q));FILLS.set(id,p);}return p;}
const SHADE=(()=>{const mk=(w,h,a,o=1)=>{const c=newCanvas(w,h),x=c.getContext('2d'),g=x.createLinearGradient(...a);for(const [t,v] of[[0,.86],[.12,.6],[.35,.3],[.65,.1],[1,0]])g.addColorStop(t,`rgba(3,1,8,${v*o})`);x.fillStyle=g;x.fillRect(0,0,w,h);return c;};
  return {n:mk(4,64,[0,0,0,64]),w:mk(48,4,[0,0,48,0],.9),e:mk(48,4,[48,0,0,0],.9),s:mk(4,24,[0,24,0,0],.5)};})();

// a slice of the dressed ledge, along a row or (turned) down a column
function ledgeRow(g,x,y,Y,h=17){const L=TEX.ledge,q=TEX.q,u=((x+y*3)%TT)*TS*q;g.drawImage(L,u,0,TS*q,h*q,x*TS,Y,TS+.4,h);}
function ledgeCol(g,x,y,X,Y,l,w,flip){const L=TEX.ledge,q=TEX.q,u=((y+x*3)%TT)*TS*q;g.save();g.translate(X,Y);g.transform(0,1,flip?-1:1,0,0,0);g.drawImage(L,u,0,l*q,17*q,0,0,l+.4,w);g.restore();}
function faceOf(g,x,y,k='face'){ // the wall whose foot is at the bottom of tile (x,y)
  const F=TEX[k],q=TEX.q,u=((x+y*3)%TT)*TS*q,py=y*TS;if(!F)return;
  if(isTall(x,y))g.drawImage(F,u,0,TS*q,F.height,x*TS,py+TS-FACE_H,TS+.4,FACE_H);
  else g.drawImage(F,u,F.height-49*q,TS*q,49*q,x*TS,py+3,TS+.4,49);
}
function paintWall(g,x,y){
  const px=x*TS,py=y*TS,face=isFace(x,y);
  g.fillStyle=texFill(g,'cap');g.fillRect(px,py,TS+.4,TS+.4);
  // the heart of the rock is dark; only its worked edges catch any light
  const shut=(i,j)=>isWall(x+i,y+j)||!seen(x+i,y+j),o=[shut(0,-1),shut(1,0),shut(0,1),shut(-1,0)]; // an edge is only cut where the floor beyond it is known
  g.fillStyle='rgba(4,2,8,.34)';if(o[0]&&o[1]&&o[2]&&o[3])g.fillRect(px,py,TS+.4,TS+.4);
  if(face&&seen(x,y)){
    faceOf(g,x,y);
    if(!isTall(x,y)){g.fillStyle='rgba(3,1,8,.6)';g.fillRect(px,py+3,TS+.4,2.4);g.drawImage(SHADE.n,px,py+5,TS+.4,18);}
  }
  if(!o[0])ledgeRow(g,x,y,py-RAISE);
  if(!face){
    if(!o[3]){ledgeCol(g,x,y,px,py,TS,12,0);g.fillStyle='rgba(3,1,8,.5)';g.fillRect(px+12,py,2,TS);}
    if(!o[1]){ledgeCol(g,x,y,px+TS,py,TS,12,1);g.fillStyle='rgba(3,1,8,.5)';g.fillRect(px+TS-14,py,2,TS);}
    if(!o[0]){g.fillStyle='rgba(3,1,8,.5)';g.fillRect(px,py+3,TS+.4,2.4);}
  }
  if(face&&seen(x,y))dressWall(g,x,y);
}
function paintFloor(g,x,y){
  const px=x*TS,py=y*TS;
  g.fillStyle=texFill(g,'floor');g.fillRect(px,py,TS+.4,TS+.4);
  wear(g,x,y);
  const r=roomBy(x,y);if(r)paintRoom(g,r,x,y);
  // where wall meets floor it is always dark
  const n=isWall(x,y-1),w=isWall(x-1,y),e=isWall(x+1,y);
  if(n)g.drawImage(SHADE.n,px,py,TS+.4,isTall(x,y-1)?46:30);
  if(w)g.drawImage(SHADE.w,px,py,30,TS+.4);
  if(e)g.drawImage(SHADE.e,px+TS-30,py,30.4,TS+.4);
  if(!n){if(!w&&isWall(x-1,y-1))g.drawImage(SHADE.w,px,py,16,24);if(!e&&isWall(x+1,y-1))g.drawImage(SHADE.e,px+TS-16,py,16.4,24);}
  foot(g,x,y);
}
function paintTile(g,x,y){
  if(seen(x,y)&&!isWall(x,y))paintFloor(g,x,y);else if(seen(x,y)||loft(x,y)){if(isWall(x,y))paintWall(g,x,y);else{g.fillStyle='#050308';g.fillRect(x*TS,y*TS,TS+.4,TS+.4);}}else return;
  if(loft(x,y)){faceOf(g,x,y+1);dressWall(g,x,y+1);g.fillStyle=rgba(light(STONEWORK[B.kind].trim,.3),.5);g.fillRect(x*TS,(y+2)*TS-FACE_H-.6,TS+.4,1.4);}
  else if(!isWall(x,y)&&seen(x,y+1)&&isWall(x,y+1))ledgeRow(g,x,y+1,(y+1)*TS-RAISE);
}
// what this tile's painting depends on, as one number; 0 is not yet painted
function signOf(x,y){
  const a=seen(x,y)?1:0,b=seen(x,y+1)?1:0;if(!a&&!(b&&isTall(x,y+1)))return 0;
  const w=(i,j)=>isWall(x+i,y+j)?1:0;
  return 1|MAPV<<18|(seen(x-1,y)?65536:0)|(seen(x+1,y)?131072:0)|a<<1|b<<2|(seen(x,y-1)?8:0)|w(0,0)<<4|w(0,-1)<<5|w(0,1)<<6|w(-1,0)<<7|w(1,0)<<8|w(-1,-1)<<9|w(1,-1)<<10|w(-1,1)<<11|w(1,1)<<12|w(0,2)<<13|w(-1,2)<<14|w(1,2)<<15;
}
function square(cx,cy){
  const k=cx+','+cy;let q=SQUARES.get(k);
  if(!q){
    const s=SQS,w=Math.round(CU*s)+CEDGE*2,ew=Math.round(CU*LS)+2;
    if(SQUARES.size>=KEEP){const old=SQUARES.keys().next().value;q=SQUARES.get(old);SQUARES.delete(old);q.eg.setTransform(1,0,0,1,0,0);q.eg.clearRect(0,0,q.e.width,q.e.height);q.sig.fill(0);}
    else{const c=newCanvas(w,w),e=newCanvas(ew,ew);q={c,g:c.getContext('2d'),e,eg:e.getContext('2d'),sig:new Int32Array((CH+2)*(CH+2))};}
    q.x=cx*CU-CEDGE/s;q.y=cy*CU-CEDGE/s;q.ex=cx*CU-1/LS;q.ey=cy*CU-1/LS;q.lit=false;
    for(const [g,z,a,b] of[[q.g,s,q.x,q.y],[q.eg,LS,q.ex,q.ey]]){g.setTransform(z,0,0,z,Math.round(-a*z),Math.round(-b*z));g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';}
    q.g.fillStyle=texFill(q.g,'cap');q.g.fillRect(q.x-1,q.y-1,CU+20,CU+20); // bare rock until something is seen
  }else SQUARES.delete(k);
  SQUARES.set(k,q); // the least used are let go first
  const x0=cx*CH-1,y0=cy*CH-1;
  for(let j=0;j<CH+2;j++)for(let i=0;i<CH+2;i++){
    const x=x0+i,y=y0+j,n=j*(CH+2)+i;if(x<0||y<0||x>=MW||y>=MH)continue;const s=signOf(x,y);if(s===q.sig[n])continue;q.sig[n]=s;if(!s)continue;
    const g=q.g;g.save();g.beginPath();g.rect(x*TS,y*TS,TS,TS);g.clip();paintTile(g,x,y);g.restore();
    if(glowTile(q.eg,x,y))q.lit=true;
  }
  return q;
}
// the standing light of the floor itself, laid into the light map
function glowTile(g,x,y){
  let hit=false;const px=x*TS,py=y*TS;g.save();g.beginPath();g.rect(px,py,TS,TS);g.clip();g.clearRect(px,py,TS,TS);
  if(TEX.lava&&seen(x,y)&&!isWall(x,y)){g.fillStyle=texFill(g,'lava');g.fillRect(px,py,TS+1,TS+1);hit=true;}
  if(TEX.faceLava){if(seen(x,y)&&isFace(x,y)){faceOf(g,x,y,'faceLava');hit=true;}if(loft(x,y)){faceOf(g,x,y+1,'faceLava');hit=true;}}
  if(seen(x,y)&&!isWall(x,y)){const r=roomBy(x,y);if(r&&glowRoom(g,r,x,y))hit=true;}
  g.restore();return hit;
}
let SHOWN=[];
function drawHalls(X0,Y0,S){ // the whole still world, a handful of pictures
  const s=S<=2.6?S:Math.round(2.6*TS)/TS;if(Math.abs(s-SQS)>.001){SQS=s;SQUARES.clear();}
  MAPV=SECRETS.reduce((n,s)=>n+(s.open?1:0),0);
  SHOWN=[];const x1=Math.floor((X0+VW)/CU),y1=Math.floor((Y0+VH+RAISE)/CU);
  KEEP=(Math.ceil(VW/CU)+1)*(Math.ceil((VH+RAISE)/CU)+1)+7; // what a screen can hold, and a few to walk back into
  for(let cy=Math.max(0,Math.floor(Y0/CU));cy<=y1;cy++)for(let cx=Math.max(0,Math.floor(X0/CU));cx<=x1;cx++){SHOWN.push(square(cx,cy));}
  if(X0<0||Y0<0||X0+VW>Math.ceil(MW/CH)*CU||Y0+VH>Math.ceil(MH/CH)*CU){ctx.fillStyle=texFill(ctx,'cap');ctx.fillRect(X0-2,Y0-2,VW+4,VH+4);} // past the edge of the map
  ctx.imageSmoothingEnabled=s!==S;for(const q of SHOWN)ctx.drawImage(q.c,q.x,q.y,q.c.width/s,q.c.height/s);ctx.imageSmoothingEnabled=true;
}
// wall tops are laid down again over the feet of whoever stands behind them
function overlapRow(y,x0,x1){
  for(let x=x0;x<=x1;x++){
    if(!(seen(x,y)&&isWall(x,y)&&!isWall(x,y-1)&&seen(x,y-1)))continue;
    let e=x;while(e<x1&&(e+1)%CH&&seen(e+1,y)&&isWall(e+1,y)&&!isWall(e+1,y-1)&&seen(e+1,y-1))e++;
    const Y=y*TS-RAISE,q=SQUARES.get(Math.floor(x/CH)+','+Math.floor(Y/CU));
    if(q){const s=SQS;ctx.drawImage(q.c,(x*TS-q.x)*s,(Y-q.y)*s,(e-x+1)*TS*s,RAISE*s,x*TS,Y,(e-x+1)*TS,RAISE);}
    x=e;
  }
}
function lightHalls(g){for(const q of SHOWN)if(q.lit){g.globalAlpha=.86+.14*Math.sin(torchPhase*.9+q.x);g.drawImage(q.e,q.ex,q.ey,q.e.width/LS,q.e.height/LS);}g.globalAlpha=1;}
function resetHalls(){SQUARES.clear();FILLS=new Map();SHOWN=[];}
// everything this floor will show is carved a piece at a time while you play, nearest first, so no room is late
let TOCARVE=[];
function planCarving(){
  const L=[],d=(x,y)=>Math.abs(x-G.x)+Math.abs(y-G.y);
  for(const o of wallsOf())L.push([d(o.x,o.y),()=>bakeWall(o.k)]);
  DECOR.forEach(q=>q.type!=='merchant'&&L.push([d(q.x,q.y),()=>bakeProp(q.type)]));
  DOORS.forEach(q=>{const pair=q.x2!=null,side=pair?q.y2!==q.y:!(isWall(q.x-1,q.y)&&isWall(q.x+1,q.y));for(const o of[0,1])L.push([d(q.x,q.y)+o*4,()=>bakeDoor(side?'side':'front',pair?1:0,o)]);});
  ROOMS.forEach(r=>planOf(r).L.forEach(q=>L.push([d(r.cx,r.cy),()=>itemBake(q),1])));
  const Q=GROUNDS[B.kind];new Set(Q.litter).forEach(k=>{for(let v=0;v<3;v++)L.push([9,()=>litterBake(k,v)]);});L.push([5,bakeColumn],[12,bakeStairs]);
  TOCARVE=L.sort((a,b)=>a[0]-b[0]);
}
function carveAhead(ms){const t=performance.now(),still=!FIGHT&&!busy&&strideLeft(G)===0;while(TOCARVE.length&&performance.now()-t<ms){const i=TOCARVE.findIndex(q=>still||!q[2]);if(i<0)return;TOCARVE.splice(i,1)[0][1]();}}
// a hole in the floor: broken masonry going down into nothing, with a lip of cut stone
let PITFADE=null;
function pitTile(x,y,open){
  const X=x*TS,Y=y*TS,q=TEX.q,u=((x+y*3)%TT)*TS*q,L=TEX.ledge;ctx.fillStyle='#030206';ctx.fillRect(X,Y,TS+.4,TS+.4);
  if(!PITFADE){PITFADE=newCanvas(4,64);const c=PITFADE.getContext('2d'),g=c.createLinearGradient(0,0,0,64);for(const [t,v] of[[0,.75],[.12,.2],[.4,.5],[.75,.86],[1,1]])g.addColorStop(t,`rgba(3,2,6,${v})`);c.fillStyle=g;c.fillRect(0,0,4,64);}
  const n=open(0,-1),w=open(-1,0),e=open(1,0),s=open(0,1);
  if(!n){ctx.drawImage(TEX.face,u,16*q,TS*q,50*q,X,Y,TS+.4,50);ctx.drawImage(PITFADE,X,Y,TS+.4,51);ctx.drawImage(L,u,0,TS*q,17*q,X,Y-6,TS+.4,8);}
  const side=(X0,f)=>{ctx.save();ctx.translate(X0,Y);ctx.transform(0,1,f?-1:1,0,0,0);ctx.drawImage(L,u,0,TS*q,17*q,0,-6,TS+.4,7);ctx.restore();};
  if(!w)side(X,1);if(!e)side(X+TS,0);
  if(!s)ctx.drawImage(L,u,0,TS*q,17*q,X,Y+TS-3,TS+.4,9);
}
