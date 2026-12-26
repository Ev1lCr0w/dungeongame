"use strict";
// ═══════════════════════════════════════════════════════════════
//  WORLD — stone, moss, magma and marble; and the light that finds them
// ═══════════════════════════════════════════════════════════════
const BIOMES={
  'Stone Halls':{kind:'slab',lo:'#23222e',mid:'#5d5a68',hi:'#8d8794',tint:'#6a5b4c',wall:'#77717c',wallLo:'#2a2632',cap:'#2b2834',mortar:'#121018',
    dark:[62,60,92],ambient:[40,41,66],torch:[255,206,148],fire:'#ff9a3c',banner:'#2f4a7c',emblem:'#c9b06a',decal:['crack','crack','rubble','straw','stain']},
  'Fungal Depths':{kind:'cobble',lo:'#141c18',mid:'#48554a',hi:'#76836a',tint:'#5f7440',wall:'#56645a',wallLo:'#18231d',cap:'#1d2a22',mortar:'#0c1410',
    dark:[46,76,66],ambient:[28,54,52],torch:[255,214,158],fire:'#ffab4a',banner:'#2f5a38',emblem:'#b9c96a',decal:['moss','moss','moss','sprout','sprout','root','crack']},
  'Ember Reaches':{kind:'basalt',lo:'#150d0e',mid:'#4a3a38',hi:'#7a5f55',tint:'#6e3a28',wall:'#5a4440',wallLo:'#1d1011',cap:'#241617',mortar:'#0d0607',lava:1,
    dark:[88,52,46],ambient:[60,34,34],torch:[255,196,132],fire:'#ff7a2a',banner:'#7a2018',emblem:'#e0a03a',decal:['crack','ash','ash','rubble','crack','bone']},
  'Necropolis':{kind:'marble',lo:'#120f1c',mid:'#3c3650',hi:'#6e6688',tint:'#5a3f7a',wall:'#514a68',wallLo:'#181226',cap:'#1c1630',mortar:'#0a0812',
    dark:[68,54,100],ambient:[48,38,80],torch:[236,206,196],fire:'#8dffb8',banner:'#3f1f58',emblem:'#8dffb8',decal:['rune','rune','bone','crack','stain','ash']},
};
let B=BIOMES['Stone Halls'],TEX=null;const TEXES={};
const LOW=()=>!!(typeof OPTS!=='undefined'&&OPTS.low);
function clamp01(v){return v<0?0:v>1?1:v;}
function sstep(a,b,v){v=clamp01((v-a)/(b-a));return v*v*(3-2*v);}

function useBiome(){B=BIOMES[THEME.name]||BIOMES['Stone Halls'];TEX=buildTextures(THEME.name);resetHalls();buildLights();}

const TRAP_ART={
  flame:P=>sigil(P,'#ff8a3a',RUNE.fire),frost:P=>sigil(P,'#8fdcff',RUNE.frost),
};
function sigil(P,c,r){P.fill(oval(0,0,19,15),'#0a070d',.45);P.line(oval(0,0,18,14),c,1.8,.9);P.line(oval(0,0,14,10.6),c,.9,.7);P.line(r,c,2.4,.95);P.glow(0,0,24,c,.5);}
function bakeTrap(t){return TRAP_IRON[t]?sculpted('trap|'+B.kind+t,56,56,28,28,TRAP_IRON[t],{foot:0}):bake('trap'+t,56,48,28,24,TRAP_ART[t],{raw:1,h:20});}

// ── LIGHT ──
// A small canvas holds the light of the world. Each lamp's reach is traced against the
// walls, so stone blocks it; the result is multiplied over the painted scene.
let LM=null,LX=null,LAMPS=[],FLASHES=[];const LS=.25;
const lightStop=(x,y)=>x<0||y<0||x>=MW||y>=MH||MAP[y][x]===T.WALL||!!doorClosedAt(x,y);
function traceLight(lx,ly,R,n){ // tile coords; returns polygon reaching a little way into what it hits
  const P=[];
  for(let i=0;i<n;i++){
    const a=i/n*Math.PI*2,dx=Math.cos(a),dy=Math.sin(a);let x=Math.floor(lx),y=Math.floor(ly),t=0;
    const sx=dx>0?1:-1,sy=dy>0?1:-1,ix=Math.abs(1/(dx||1e-9)),iy=Math.abs(1/(dy||1e-9));
    let tx=(dx>0?x+1-lx:lx-x)*ix,ty=(dy>0?y+1-ly:ly-y)*iy;
    while(t<R){if(tx<ty){t=tx;tx+=ix;x+=sx;}else{t=ty;ty+=iy;y+=sy;}if(lightStop(x,y)){t+=dy<-.15?(isTall(x,y)?Math.min(2.6,1.86/-dy):1.02):.75;break;}}
    t=Math.min(t,R);P.push(lx+dx*t,ly+dy*t);
  }
  return P;
}
function buildLights(){ // fixed lamps for this floor; polygons are cached and dropped when a door or wall changes
  LAMPS=[];FLASHES=[];
  TORCHES.forEach(t=>LAMPS.push({x:t.x+.5,y:t.y+1.12,wy:t.y,tx:t.x,ty:t.y,r:5,c:hexRGB(B.fire),k:.95,fl:t.x*2.3}));
  for(let y=1;y<MH-1;y++)for(let x=1;x<MW-1;x++)if(isFace(x,y)){const l=wallLamp(x,y);if(l)LAMPS.push({x:x+.5,tx:x,ty:y,fl:x*1.9,...l});}
  PLANS=new WeakMap();ROOMS.forEach(planOf); // some floors give light of their own
  for(let y=0;y<MH;y++)for(let x=0;x<MW;x++)if(MAP[y][x]===T.STAIR)LAMPS.push({x:x+.5,y:y+.5,tx:x,ty:y,r:2.9,c:hexRGB(THEME.stair),k:.62,fl:9});
}
function flash(x,y,col,r=5,life=1){FLASHES.push({x:x+.5,y:y+.5,c:hexRGB(col),r,t:life,m:life});if(FLASHES.length>8)FLASHES.shift();}
let lightStamp='';
function drawLight(X0,Y0,vw,vh,dt){
  const w=Math.ceil(vw*LS)+2,h=Math.ceil(vh*LS)+2;
  if(!LM||LM.width!==w||LM.height!==h){LM=newCanvas(w,h);LX=LM.getContext('2d');}
  const st=G.floor+'|'+DOORS.filter(d=>d.open).length+'|'+SECRETS.filter(s=>s.open).length;
  if(st!==lightStamp){lightStamp=st;LAMPS.forEach(l=>l.poly=null);}
  const x=LX,A=B.ambient;
  x.setTransform(1,0,0,1,0,0);x.globalCompositeOperation='source-over';x.globalAlpha=1;
  x.fillStyle=`rgb(${A[0]},${A[1]},${A[2]})`;x.fillRect(0,0,w,h);
  x.setTransform(LS,0,0,LS,-X0*LS,-Y0*LS);x.globalCompositeOperation='lighter';
  const put=(lx,ly,r,c,k,poly)=>{
    const cx=lx*TS,cy=ly*TS,R=r*TS;if(cx+R<X0||cy+R<Y0||cx-R>X0+vw||cy-R>Y0+vh||k<=.01)return;
    const g=x.createRadialGradient(cx,cy,0,cx,cy,R),q=v=>`rgb(${c[0]*k*v|0},${c[1]*k*v|0},${c[2]*k*v|0})`;
    g.addColorStop(0,q(1));g.addColorStop(.25,q(.84));g.addColorStop(.5,q(.5));g.addColorStop(.78,q(.17));g.addColorStop(1,'rgb(0,0,0)');
    x.fillStyle=g;
    if(poly){x.beginPath();for(let i=0;i<poly.length;i+=2)i?x.lineTo(poly[i]*TS,poly[i+1]*TS):x.moveTo(poly[0]*TS,poly[1]*TS);x.closePath();x.fill();}
    else x.fillRect(cx-R,cy-R,R*2,R*2);
  };
  const rays=LOW()?64:150,fk=s=>1+Math.sin(torchPhase*2.1+s)*.05+Math.sin(torchPhase*5.3+s*2.7)*.035;
  // the hero's own torch
  const gx=(G.rx??G.x)+.5,gy=(G.ry??G.y)+.5,gi=G.hp>0?1:.35;
  put(gx,gy,10.4,B.torch,1.12*fk(0)*gi,traceLight(gx,gy,10.4,LOW()?90:220));
  put(gx,gy,3.2,B.torch,.36*gi);
  const lamp=(l,on)=>{l.on=(l.on||0)+((on?1:0)-(l.on||0))*Math.min(1,dt*.006);if(l.on<.02)return;if(!l.poly)l.poly=traceLight(l.x,l.y,l.r,rays);put(l.x,l.y,l.r*(.97+fk(l.fl)*.03),l.c,l.k*l.on*fk(l.fl),l.poly);};
  LAMPS.forEach(l=>lamp(l,VIS[l.ty]&&VIS[l.ty][l.tx]));
  DECOR.forEach(d=>{if(!d.light)return;const l=DL.get(d)||{x:d.x+.5,y:d.y+.5,r:d.type==='brazier'?5.2:3.7,c:d.type==='brazier'?hexRGB(B.fire):d.lcol,k:.9,fl:d.x*1.7};DL.set(d,l);lamp(l,VIS[d.y]&&VIS[d.y][d.x]);});
  ENEMIES.forEach(e=>{if(e.dead||!VIS[e.y]||!VIS[e.y][e.x])return;put((e.rx??e.x)+.5,(e.ry??e.y)+.2,1.7,B.torch,.34);const a=AURA_LIGHT(e);if(a)put((e.rx??e.x)+.5,(e.ry??e.y)+.2,a[1],hexRGB(a[0]),a[2]*fk(e.x),LOW()?null:traceLight(e.x+.5,e.y+.5,a[1],72));});
  ITEMS_ON.forEach(i=>{if(i.name==='__gold'||!VIS[i.y]||!VIS[i.y][i.x])return;const d=ITEMS[i.name];if(d)put(i.x+.5,i.y+.5,1.5,hexRGB(d.col),.42);});
  ANIMS.forEach(a=>{if(a.type==='proj')put(a.x+(a.tx-a.x)*a.t+.5,a.y+(a.ty-a.y)*a.t+.4,3.8,hexRGB(a.col),1);});
  FLASHES=FLASHES.filter(f=>{f.t-=dt*.0022;if(f.t<=0)return false;const k=f.t/f.m;put(f.x,f.y,f.r*(1.25-k*.25),f.c,k*1.3,f.poly||(f.poly=traceLight(f.x,f.y,f.r*1.2,rays)));return true;});
  x.globalCompositeOperation='lighter';lightHalls(x);
  lightBattle(x);
  // the unknown stays black: one soft pixel per tile
  drawUnknown(x);
}
const DL=new WeakMap();
const AURA_LIGHT=e=>e.id==='lich'?[e.p3?'#ff4d5e':e.p2?'#b77bff':'#5fe89a',5.2,.95]:e.breathType&&e.id!=='wyrmling'?[DRAKES[e.breathType].g,3.8,.6]:e.breathType?[DRAKES[e.breathType].g,2.4,.35]:e.id==='wraith'?['#7fe6da',2.6,.5]:e.id==='mindflayer'?['#8affe6',2.2,.35]:e.id==='tgoblin'?['#ffd75a',2.4,.5]:e.elite?[AFFIXES[e.elite].col,2.2,.5]:null;
let UK=null,UKD=null,UKS='';
function drawUnknown(x){
  if(!UK){UK=newCanvas(MW+2,MH+2);UKD=UK.getContext('2d').createImageData(MW+2,MH+2);resetUnknown();}
  // memory fades in rather than popping
  const d=UKD.data;let ch=false;
  for(let y=-1;y<=MH;y++)for(let q=-1;q<=MW;q++){const i=((y+1)*(MW+2)+q+1)*4+3,on=seen(q,y),up=!(on&&VIS[y][q])&&loft(q,y),v=on&&VIS[y][q]||up&&VIS[y+1][q]?0:on||up?84:255,o=d[i],n=o+(v-o)*(v<o?.22:.12);if(Math.abs(v-o)>1){d[i]=Math.abs(n-v)<3?v:Math.round(n);ch=true;}}
  if(ch||!UKS){UK.getContext('2d').putImageData(UKD,0,0);UKS='1';}
  x.globalCompositeOperation='source-over';x.imageSmoothingEnabled=true;x.imageSmoothingQuality='high';
  x.drawImage(UK,-TS,-TS-RAISE*.4,(MW+2)*TS,(MH+2)*TS);
}
// what has not been seen is not quite black: the same bare rock everywhere, so it gives nothing away
function resetUnknown(){if(UKD){const d=UKD.data,c=B.dark;for(let i=0;i<d.length;i+=4){d[i]=c[0];d[i+1]=c[1];d[i+2]=c[2];d[i+3]=255;}UKS='';}}
