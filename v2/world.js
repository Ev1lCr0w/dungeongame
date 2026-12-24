"use strict";
// ═══════════════════════════════════════════════════════════════
//  WORLD — stone, moss, magma and marble; and the light that finds them
// ═══════════════════════════════════════════════════════════════
const BIOMES={
  'Stone Halls':{kind:'slab',lo:'#23222e',mid:'#5d5a68',hi:'#8d8794',tint:'#6a5b4c',wall:'#77717c',wallLo:'#2a2632',cap:'#2b2834',mortar:'#121018',
    ambient:[40,41,64],torch:[255,206,148],fire:'#ff9a3c',banner:'#2f4a7c',emblem:'#c9b06a',decal:['crack','crack','rubble','puddle','straw','stain']},
  'Fungal Depths':{kind:'cobble',lo:'#141c18',mid:'#48554a',hi:'#76836a',tint:'#5f7440',wall:'#56645a',wallLo:'#18231d',cap:'#1d2a22',mortar:'#0c1410',
    ambient:[26,54,50],torch:[255,214,158],fire:'#ffab4a',banner:'#2f5a38',emblem:'#b9c96a',decal:['moss','moss','moss','sprout','sprout','puddle','root','crack']},
  'Ember Reaches':{kind:'basalt',lo:'#150d0e',mid:'#4a3a38',hi:'#7a5f55',tint:'#6e3a28',wall:'#5a4440',wallLo:'#1d1011',cap:'#241617',mortar:'#0d0607',lava:1,
    ambient:[62,32,30],torch:[255,196,132],fire:'#ff7a2a',banner:'#7a2018',emblem:'#e0a03a',decal:['crack','ash','ash','rubble','crack','bone']},
  'Necropolis':{kind:'marble',lo:'#120f1c',mid:'#3c3650',hi:'#6e6688',tint:'#5a3f7a',wall:'#514a68',wallLo:'#181226',cap:'#1c1630',mortar:'#0a0812',
    ambient:[48,36,78],torch:[236,206,196],fire:'#8dffb8',banner:'#3f1f58',emblem:'#8dffb8',decal:['rune','rune','bone','crack','stain','ash']},
};
let B=BIOMES['Stone Halls'],TEX=null;const TEXES={};
const TT=8;                        // textures repeat every 8 tiles
const LOW=()=>!!(typeof OPTS!=='undefined'&&OPTS.low);
function clamp01(v){return v<0?0:v>1?1:v;}
function sstep(a,b,v){v=clamp01((v-a)/(b-a));return v*v*(3-2*v);}

// Turn a height field into a lit, pigmented texture. h(x,y) → {h, tone, hue, glow}
function renderStone(W,H,heights,tone,emis,b,o={}){
  const c=newCanvas(W,H),x=c.getContext('2d'),im=x.createImageData(W,H),d=im.data;
  const lo=hexRGB(b.lo),mid=hexRGB(o.mid||b.mid),hi=hexRGB(b.hi),ti=hexRGB(b.tint),k=(o.relief||1)*W/768*7;
  let ec=null,ed=null,ei=null;if(emis){ec=newCanvas(W,H);ei=ec.getContext('2d').createImageData(W,H);ed=ei.data;}
  for(let y=0;y<H;y++)for(let q=0;q<W;q++){
    const i=y*W+q,j=i*4,h=heights[i];
    const hx=heights[y*W+(q+1)%W]-heights[y*W+(q-1+W)%W],hy=heights[((y+1)%H)*W+q]-heights[((y-1+H)%H)*W+q];
    let L=.52+(hx*.75+hy*1)*k;L=L<.05?.05:L>1.25?1.25:L;       // light from the upper left
    const u=q*768/W,v=y*768/H,g=NOISE.at((u+v)*.9,(v-u)*.22)-.5,m=NOISE.s(u*.34,v*.34)-.5;
    let t=(.22+h*.5+(tone[i]-.5)*.34+g*.2+m*.22)*(.35+L*1.18);t=clamp01(t);
    const w=clamp01((m+.12)*2.2)*.42;
    for(let c3=0;c3<3;c3++){
      let r=t<.5?lo[c3]+(mid[c3]-lo[c3])*t*2:mid[c3]+(hi[c3]-mid[c3])*(t-.5)*2;
      r+=(ti[c3]*(t*1.5)-r)*w;d[j+c3]=r;
    }
    d[j+3]=255;
    if(emis){const e=emis[i];if(e>0){const f=clamp01(e);ed[j]=255;ed[j+1]=60+170*f*f;ed[j+2]=20+90*f*f*f;ed[j+3]=255*f;d[j]=d[j]*(1-f)+255*f;d[j+1]=d[j+1]*(1-f)+(70+150*f)*f;d[j+2]=d[j+2]*(1-f)+30*f;}}
  }
  x.putImageData(im,0,0);if(emis)ec.getContext('2d').putImageData(ei,0,0);
  return {c,e:ec};
}
// distance to nearest cell border in a jittered grid; wraps at n cells
function cells(W,H,nx,ny,jit,wob,round){
  const px=new Float32Array(nx*ny),py=new Float32Array(nx*ny),pt=new Float32Array(nx*ny);
  for(let i=0;i<nx*ny;i++){px[i]=.5+(PX.rnd()-.5)*jit;py[i]=.5+(PX.rnd()-.5)*jit;pt[i]=PX.rnd();}
  const h=new Float32Array(W*H),t=new Float32Array(W*H),edge=new Float32Array(W*H);
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){
    const u0=x/W*256,v0=y/H*256,u=x/W*nx+(NOISE.s(u0*2,v0*2)-.5)*wob,v=y/H*ny+(NOISE.s(u0*2+90,v0*2+40)-.5)*wob;
    const cx=Math.floor(u),cy=Math.floor(v);let d1=9,d2=9,id=0;
    for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++){
      const a=((cx+i)%nx+nx)%nx,b=((cy+j)%ny+ny)%ny,k=b*nx+a,dx=cx+i+px[k]-u,dy=cy+j+py[k]-v,dd=Math.sqrt(dx*dx+dy*dy);
      if(dd<d1){d2=d1;d1=dd;id=k;}else if(dd<d2)d2=dd;}
    const i=y*W+x,e=d2-d1;edge[i]=e;h[i]=sstep(.02,round,e);t[i]=pt[id];
  }
  return {h,t,edge};
}
// rows of cut stone with staggered joints; wraps
function courses(W,H,rows,per,wob,bev,varH){
  const h=new Float32Array(W*H),t=new Float32Array(W*H),R=[];
  let y0=0;const hs=[];for(let r=0;r<rows;r++)hs.push(1+(PX.rnd()-.5)*(varH||0));const sum=hs.reduce((a,b)=>a+b,0);
  for(let r=0;r<rows;r++){const J=[],n=per+(PX.rnd()*2|0),off=PX.rnd();for(let i=0;i<n;i++)J.push([(i+off+(PX.rnd()-.5)*.42)/n,PX.rnd()]);J.sort((a,b)=>a[0]-b[0]);const hh=hs[r]/sum;R.push({y:y0,h:hh,J});y0+=hh;}
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){
    const n0=NOISE.s(x/W*512,y/H*512*H/W)-.5,n1=NOISE.s(x/W*512+80,y/H*512*H/W+30)-.5;
    const u=((x/W+n0*wob)%1+1)%1,v=((y/H+n1*wob*W/H)%1+1)%1;
    let r=R[rows-1];for(const q of R)if(v>=q.y&&v<q.y+q.h){r=q;break;}
    let k=r.J.length-1;for(let i=0;i<r.J.length;i++)if(u>=r.J[i][0])k=i;if(u<r.J[0][0])k=r.J.length-1;
    const a=r.J[k][0],b=r.J[(k+1)%r.J.length][0];let l=u-a;if(l<0)l+=1;let z=b-u;if(z<0)z+=1;
    const e=Math.min(Math.min(l,z)*W,Math.min(v-r.y,r.y+r.h-v)*H)/W;
    const i=y*W+x;h[i]=sstep(.0012,bev,e);t[i]=r.J[k][1];
  }
  return {h,t};
}
function buildTextures(name){
  if(TEXES[name])return TEXES[name];
  const b=BIOMES[name],N=LOW()?512:768,T1=N/TT;PX.reseed(name.length*131+7);
  const rough=(f,amt,x,y)=>(NOISE.s(x/N*f*256/8*1,y/N*f*256/8)-.5)*amt;
  let F,em=null;
  const chip=f=>{for(let y=0;y<N;y++)for(let x=0;x<N;x++){const i=y*N+x,n=NOISE.s(x/N*768,y/N*768),n2=NOISE.s(x/N*256+50,y/N*256+9);f.h[i]=f.h[i]*(.72+n*.34)+(n2-.5)*.34;if(n>.79)f.h[i]-=(n-.79)*1.5;}};
  if(b.kind==='slab'){F=courses(N,N,9,7,.011,.011,.5);chip(F);}
  else if(b.kind==='cobble'){F=cells(N,N,13,13,.8,.5,.34);chip(F);}
  else if(b.kind==='marble'){F=courses(N,N,8,8,.0022,.0045,0);for(let y=0;y<N;y++)for(let x=0;x<N;x++){const i=y*N+x,n=NOISE.s(x/N*256,y/N*256),v=Math.abs(NOISE.s(x/N*512+n*60,y/N*512+n*40)-.5);F.h[i]=F.h[i]*.86+(v<.02?.12:0)+(n-.5)*.1;}}
  else{F=cells(N,N,11,11,.86,.7,.2);em=new Float32Array(N*N);for(let y=0;y<N;y++)for(let x=0;x<N;x++){const i=y*N+x,m=sstep(.55,.72,NOISE.s(x/N*256+20,y/N*256+70));em[i]=m*(1-sstep(.03,.17,F.edge[i]));}chip(F);}
  const floor=renderStone(N,N,F.h,F.t,em,b,{relief:b.kind==='marble'?.55:1});
  // wall face: eight tiles wide, one tall and a bit
  const WH=Math.round(T1*1.0),big=courses(N,WH,b.kind==='marble'?2:3,b.kind==='marble'?10:15,b.kind==='cobble'?.008:.003,b.kind==='marble'?.007:.0085,.35);
  for(let i=0;i<big.h.length;i++){const x=i%N,y=i/N|0;big.h[i]=big.h[i]*(.76+NOISE.s(x/N*768,y/N*768)*.34)+(NOISE.s(x/N*256+7,y/N*256+99)-.5)*.3;}
  let wem=null;if(b.lava){wem=new Float32Array(N*WH);const v=cells(N,WH,20,3,.9,.5,.2);for(let i=0;i<wem.length;i++){const x=i%N,y=i/N|0;wem[i]=sstep(.6,.76,NOISE.s(x/N*256+140,y/N*256+30))*(1-sstep(.02,.12,v.edge[i]));}}
  const wall=renderStone(N,WH,big.h,big.t,wem,{...b,mid:b.wall,lo:b.wallLo},{relief:.9});
  { // walls darken toward the floor and catch light on their top course
    const x=wall.c.getContext('2d'),g=x.createLinearGradient(0,0,0,WH);g.addColorStop(0,'rgba(255,236,204,.16)');g.addColorStop(.18,'rgba(0,0,0,0)');g.addColorStop(.6,'rgba(5,2,10,.12)');g.addColorStop(1,'rgba(4,2,8,.62)');x.fillStyle=g;x.fillRect(0,0,N,WH);
    if(b.kind==='cobble')drips(x,N,WH,'#5f8a3c',46);
  }
  // wall tops
  const C=cells(N,N,16,16,.9,.6,.3);for(let i=0;i<C.h.length;i++)C.h[i]=C.h[i]*.35+NOISE.s((i%N)/N*512,(i/N|0)/N*512)*.42;
  const cap=renderStone(N,N,C.h,C.t,null,{...b,mid:mix(b.cap,b.wall,.35),hi:b.wall,lo:'#07050b'},{relief:.6});
  {const x=cap.c.getContext('2d');x.fillStyle=rgba(dark(b.cap,.35),.66);x.fillRect(0,0,N,N);}
  return TEXES[name]={floor:floor.c,lava:floor.e,wall:wall.c,wallLava:wall.e,cap:cap.c,t:T1,wh:WH};
}
function drips(x,W,H,col,n){for(let i=0;i<n;i++){const X=PX.rnd()*W,w=3+PX.rnd()*9,l=H*(.12+PX.rnd()*.55),g=x.createLinearGradient(0,0,0,l);g.addColorStop(0,rgba(col,.8));g.addColorStop(1,rgba(dark(col,.4),0));x.fillStyle=g;x.beginPath();x.moveTo(X-w,0);x.quadraticCurveTo(X-w*.3,l*.6,X,l);x.quadraticCurveTo(X+w*.4,l*.5,X+w,0);x.fill();}}
function useBiome(){B=BIOMES[THEME.name]||BIOMES['Stone Halls'];TEX=buildTextures(THEME.name);buildLights();}

// ── FLOOR DRESSING ──
const DECAL={
  crack:P=>{let a=PX.rnd()*6.28,x=-Math.cos(a)*17,y=-Math.sin(a)*14;const p=[[x,y]];for(let i=0;i<7;i++){a+=(PX.rnd()-.5)*1.5;x+=Math.cos(a)*6;y+=Math.sin(a)*5;p.push([x,y]);}const l=new Path2D();p.forEach((q,i)=>i?l.lineTo(...q):l.moveTo(...q));P.at(.7,.9,0,1,()=>P.line(l,'#ffffff',1.2,.13));P.line(l,'#050308',1.7,.75);P.line(poly([p[3],[p[3][0]+7,p[3][1]-6]]),'#050308',1,.6);},
  rubble:P=>{for(let i=0;i<6;i++){const x=PX.rnd()*30-15,y=PX.rnd()*22-9,r=1.6+PX.rnd()*3.6;P.fill(oval(x+1.4,y+r*.7,r*1.2,r*.6),'#000',.4);P.part(curve([[x-r,y],[x-r*.4,y-r],[x+r*.8,y-r*.8],[x+r,y+r*.3],[x,y+r*.8]]),mix(B.wall,B.mid,PX.rnd()),{vol:1.2});}},
  puddle:P=>{const s=curve([[-17,1],[-10,-8],[4,-9],[16,-3],[14,7],[1,10],[-11,8]]);P.fill(s,'#1c2a38',.42);P.line(s,'#c4d8e6',.7,.3);P.within(s,()=>{P.soft(-5,-4,13,'#9dbbd0',.5);P.line(curve([[-11,0],[-2,-3],[9,-1]],false),'#e6f2fa',1,.45);P.line(curve([[-3,5],[4,3.6],[11,4.4]],false),'#e6f2fa',.8,.3);});},
  straw:P=>{for(let i=0;i<24;i++){const x=PX.rnd()*32-16,y=PX.rnd()*24-12,a=PX.rnd()*3.1;P.line(poly([[x,y],[x+Math.cos(a)*8,y+Math.sin(a)*5]]),i&1?'#a88d52':'#6d5930',1,.75);}},
  stain:P=>{for(let i=0;i<5;i++)P.soft(PX.rnd()*20-10,PX.rnd()*16-8,9+PX.rnd()*10,'#0a0508',.2);},
  moss:P=>{for(let i=0;i<70;i++){const a=PX.rnd()*6.28,r=PX.rnd()**.6*19,x=Math.cos(a)*r,y=Math.sin(a)*r*.75;P.fill(oval(x,y,1.2+PX.rnd()*2.4,1+PX.rnd()*1.6),['#3b5a26','#56763a','#2a4320','#7a9448'][PX.rnd()*4|0],.7);}},
  sprout:P=>{const c=PX.rnd()<.5?'#58c0a8':'#c77a4a';for(let i=0;i<4;i++){const x=PX.rnd()*26-13,y=PX.rnd()*16-3,h=5+PX.rnd()*7;P.fill(oval(x+1,y+.6,4,1.4),'#000',.4);P.line(poly([[x,y],[x+.6,y-h]]),'#cbbf9c',1.8);P.part(curve([[x-4,y-h+1],[x,y-h-4.4],[x+5,y-h+1],[x,y-h+1.6]]),c,{vol:1.1});P.fill(oval(x-.6,y-h-1.4,.8),'#fff',.7);}if(c==='#58c0a8')P.glow(0,-4,13,c,.3);},
  root:P=>{const n=1+(PX.rnd()*2|0),d=PX.rnd()<.5?1:-1;for(let i=0;i<n;i++){const y=-8+PX.rnd()*16,p=curve([[-25*d,y-8+PX.rnd()*8],[-12*d,y+7-PX.rnd()*14],[1*d,y-7+PX.rnd()*14],[(8+PX.rnd()*15)*d,y+9-PX.rnd()*18]],false);P.at(1,1.6,0,1,()=>P.line(p,'#000',3.4,.4));P.line(p,'#33261b',3.2);P.line(p,'#6d543a',1.4,.8);}},
  ash:P=>{for(let i=0;i<5;i++)P.soft(PX.rnd()*24-12,PX.rnd()*18-9,6+PX.rnd()*8,i&1?'#8a7f7a':'#1a1213',.24);for(let i=0;i<7;i++)P.fill(oval(PX.rnd()*30-15,PX.rnd()*22-11,.8),B.lava?'#ff9a4a':'#8a84a0',.7);},
  bone:P=>PROP_ART.bones(P),
  rune:P=>{const c='#a67cff';P.line(oval(0,0,17,12.6),c,1.3,.55);P.line(oval(0,0,13,9.6),c,.8,.4);const l=new Path2D();for(let i=0;i<5;i++){const a=i*2.513-1.57;l[i?'lineTo':'moveTo'](Math.cos(a)*13,Math.sin(a)*9.6);}l.closePath();P.line(l,c,1,.5);P.glow(0,0,20,c,.2);},
};
function bakeDecal(k,v){return bake('decal'+THEME.name+k+v,56,44,28,22,DECAL[k],{raw:k!=='bone',seed:k+v+'x'});}
const WALL_ART={
  banner:P=>{P.part(box(-15,-49,30,3,1.2),'#7a5a36',{vol:.9});P.part(poly([[-12,-47],[12,-47],[12,-12],[6,-17],[0,-8],[-6,-17],[-12,-12]]),B.banner,{vol:3});P.line(poly([[-9,-44],[9,-44],[9,-18],[6,-21],[0,-13],[-6,-21],[-9,-18]]),B.emblem,1.1,.75);P.part(poly([[0,-39],[6,-31],[0,-23],[-6,-31]]),B.emblem,{vol:1.3});for(const x of[-6,0,6])P.line(poly([[x,-46],[x,-18]]),'#000',1.6,.16);},
  chains:P=>{for(const s of[-9,9]){P.part(oval(s,-42,3),'#565a64',{vol:.9});for(let i=0;i<5;i++)P.line(oval(s,-37+i*5,1.5,2.7),'#14111a',2.6),P.line(oval(s,-37+i*5,1.5,2.7),'#868c98',1.3);P.line(oval(s,-9,4,3),'#14111a',3.4);P.line(oval(s,-9,4,3),'#868c98',1.8);}},
  hole:P=>{P.fill(curve([[-13,-37],[-3,-42],[11,-38],[14,-26],[7,-15],[-7,-14],[-14,-24]]),'#060409');P.line(curve([[-13,-37],[-3,-42],[11,-38]],false),'#000',2,.6);P.line(curve([[14,-26],[7,-15],[-7,-14]],false),light(B.wall,.3),1.2,.6);for(const x of[-3,3.6])P.glow(x,-26,3,B.fire,.9);},
  roots:P=>{for(let i=0;i<5;i++){const x=-20+i*10,l=16+PX.rnd()*26,p=curve([[x,-52],[x+5-PX.rnd()*10,-52+l*.5],[x+4-PX.rnd()*8,-52+l]],false);P.line(p,'#1c140e',3.6);P.line(p,'#5f4a33',1.9);if(i&1)for(let k=0;k<4;k++)P.part(curve([[x+k-2,-46+k*6],[x+5+k,-49+k*6],[x+7+k,-43+k*6]]),'#5d8a3e',{vol:.8});}},
  skulls:P=>{P.fill((()=>{const p=new Path2D();p.moveTo(-17,-10);p.lineTo(-17,-32);p.quadraticCurveTo(0,-50,17,-32);p.lineTo(17,-10);p.closePath();return p;})(),'#07050c');P.line(curve([[-17,-10],[-17,-32],[0,-46],[17,-32],[17,-10]],false),light(B.wall,.18),2.4,.8);P.at(-7,-16,0,.8,()=>skull(P,'#a89d84',B.fire,{r:2.6}));P.at(8,-15,0,.74,()=>skull(P,'#978c76',B.fire,{r:2.4}));P.part(box(-18,-11,36,4,1),B.wall,{vol:1.1});},
  vent:P=>{const s=curve([[-3,-50],[4,-40],[-2,-30],[5,-20],[0,-6],[-5,-19],[-9,-30],[-4,-40]]);P.fill(s,'#ff7a22');P.fill(curve([[-2,-46],[1,-38],[-4,-30],[1,-20],[-1,-12],[-4,-24],[-6,-32]]),'#ffe08a');P.glow(-1,-28,24,'#ff7a22',.7);},
  sconce:P=>{P.part(box(-3,-30,6,13,1.4),'#4a4650',{vol:1.1});P.part(limb([[0,-20,1.8],[3,-14,1.6],[1,-25,1.6]]),'#6a6670',{vol:.8});P.part(curve([[-7,-37],[7,-37],[4,-27],[-4,-27]]),'#5a5560',{vol:1.5});P.line(curve([[-7,-37],[0,-35],[7,-37]],false),GOLD,1.2,.8);},
};
function bakeWallArt(k){return bake('wall'+THEME.name+k,56,60,28,54,WALL_ART[k],{h:60,foot:.1,round:3});}
function wallDress(x,y){
  const h=tileHash(x,y);
  if(h>=.94)return 'sconce';
  if(h>=.87&&h<.91)return 'banner';
  if(h>=.80&&h<.85)return {slab:'chains',cobble:'roots',basalt:'vent',marble:'skulls'}[B.kind];
  if(h>=.76&&h<.79)return 'hole';
  if(B.kind==='cobble'&&h<.12)return 'roots';
  if(B.kind==='marble'&&h<.07)return 'skulls';
  return null;
}

// ── TILES ──
// seamless fills: the texture is pinned to the world, so neighbouring tiles always line up
let FILLS={};
function texFill(k){const key=THEME.name+k;let p=FILLS[key];if(!p){p=ctx.createPattern(TEX[k],'repeat');p.setTransform(new DOMMatrix().scale(TS/TEX.t));FILLS[key]=p;}return p;}
function drawGround(x0,x1,y0,y1){ctx.fillStyle=texFill('floor');ctx.beginPath();for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++)if(EXPLORED[y][x]&&MAP[y][x]!==T.WALL){let e=x;while(e<x1&&EXPLORED[y][e+1]&&MAP[y][e+1]!==T.WALL)e++;ctx.rect(x*TS,y*TS,(e-x+1)*TS+.5,TS+.5);x=e;}ctx.fill();}
const RAISE=14;                    // how far wall tops lean over the tile behind them
const isWall=(x,y)=>x<0||y<0||x>=MW||y>=MH||MAP[y][x]===T.WALL;
const seen=(x,y)=>x>=0&&y>=0&&x<MW&&y<MH&&EXPLORED[y][x];
function drawFloorTile(x,y){
  const px=x*TS,py=y*TS,h=tileHash(x,y);
  // pools of shadow break up the repeat
  if(h>.3&&h<.42){ctx.fillStyle='rgba(6,3,10,.17)';ctx.fillRect(px,py,TS+.5,TS+.5);}
  if(MAP[y][x]===T.STAIR)return;
  const h2=tileHash(x+31,y+17);
  if(h2<.3){const L=B.decal,k=L[(h2*997|0)%L.length],b=bakeDecal(k,(h2*7919|0)%6);blit(b,px+TS/2,py+TS/2);}
}
// contact shadow where walls meet floor
function drawFloorShade(x,y){
  const px=x*TS,py=y*TS,g=SHADE;
  if(isWall(x,y-1))ctx.drawImage(g.n,px,py,TS+.5,TS*.62);
  if(isWall(x-1,y))ctx.drawImage(g.w,px,py,TS*.36,TS+.5);
  if(isWall(x+1,y))ctx.drawImage(g.e,px+TS*.64,py,TS*.36+.5,TS+.5);
}
const SHADE=(()=>{const mk=(w,h,a)=>{const c=newCanvas(w,h),x=c.getContext('2d'),g=x.createLinearGradient(...a);g.addColorStop(0,'rgba(3,1,7,.78)');g.addColorStop(.45,'rgba(3,1,7,.26)');g.addColorStop(1,'rgba(3,1,7,0)');x.fillStyle=g;x.fillRect(0,0,w,h);return c;};
  return {n:mk(4,48,[0,0,0,48]),w:mk(32,4,[0,0,32,0]),e:mk(32,4,[32,0,0,0])};})();
function drawWallTile(x,y){
  const px=x*TS,py=y*TS,t=TEX.t,face=!isWall(x,y+1),top=py-RAISE;
  const capH=face?TS*.36:TS+.5;
  ctx.fillStyle=texFill('cap');ctx.fillRect(px,top,TS+.5,capH);
  if(!face){ // the strip between this cap and the next row's
    ctx.fillRect(px,top+TS,TS+.5,RAISE+.5);
  }else{
    const fy=top+capH,fh=py+TS-fy;
    ctx.drawImage(TEX.wall,(x%TT)*t,0,t,TEX.wh,px,fy,TS+.5,fh+.5);
    ctx.fillStyle=rgba(light(B.wall,.35),.5);ctx.fillRect(px,fy-1.6,TS+.5,1.8);
    ctx.fillStyle='rgba(4,2,8,.55)';ctx.fillRect(px,fy+.2,TS+.5,2.2);
    if(!isWall(x-1,y)){ctx.fillStyle=rgba(light(B.wall,.3),.28);ctx.fillRect(px,fy,2,fh);}
    if(!isWall(x+1,y)){ctx.fillStyle='rgba(4,2,8,.5)';ctx.fillRect(px+TS-3,fy,3.5,fh);}
  }
  // carved edges wherever the top meets open air
  const E=rgba(light(B.wall,.3),.85);ctx.fillStyle=E;
  if(!isWall(x,y-1))ctx.fillRect(px,top,TS+.5,3);
  if(!isWall(x-1,y))ctx.fillRect(px,top,2.6,capH+(face?0:RAISE));
  if(!isWall(x+1,y)){ctx.fillStyle=rgba(light(B.wall,.12),.6);ctx.fillRect(px+TS-2,top,2.5,capH+(face?0:RAISE));}
  if(face){const d=wallDress(x,y);if(d)blit(bakeWallArt(d),px+TS/2,py+TS+2);
    if(d==='sconce')drawFlame(px+TS/2,py+TS-34,.72,B.fire,x*3.1);}
  const sec=SECRETS.find(s=>s.x===x&&s.y===y&&s.revealed&&!s.open);
  if(sec){
    const p=.6+.4*Math.sin(torchPhase*3),cx=px+TS/2,y0=face?top+capH:top,H=face?TS*.86:TS;
    for(const [w,c] of[[7,`rgba(255,200,90,${.22*p})`],[3,`rgba(255,214,120,${.6*p})`],[1.3,'#fff3cf']]){ctx.strokeStyle=c;ctx.lineWidth=w;ctx.beginPath();ctx.moveTo(cx-2,y0+3);ctx.lineTo(cx+5,y0+H*.28);ctx.lineTo(cx-6,y0+H*.5);ctx.lineTo(cx+4,y0+H*.72);ctx.lineTo(cx-1,y0+H*.95);ctx.moveTo(cx+5,y0+H*.28);ctx.lineTo(cx+14,y0+H*.4);ctx.moveTo(cx-6,y0+H*.5);ctx.lineTo(cx-15,y0+H*.62);ctx.stroke();}
  }
}
function bakeStairs(){return bake('stairs'+THEME.name,72,72,36,36,P=>{
  P.part(box(-25,-25,50,50,2),B.wall,{vol:3});P.fill(box(-20,-20,40,40,1),'#040207');
  for(let i=0;i<6;i++){const w=38-i*3.4,y=-19+i*6.4;P.x.globalAlpha=1;P.part(box(-w/2,y,w,6.6,.6),mix(mix(B.wall,B.hi,.3),'#050308',i/6.4),{vol:1.2});}
  const g=P.x.createLinearGradient(0,-20,0,20);g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(1,'rgba(2,0,5,.75)');P.x.fillStyle=g;P.x.fillRect(-20,-20,40,40);
  for(const [x,y] of[[-22.4,-22.4],[22.4,-22.4],[-22.4,22.4],[22.4,22.4]])P.part(oval(x,y,2.6),GOLD,{vol:1});
},{foot:0,h:40});}
const TRAP_ART={
  spike:P=>{P.fill(box(-19,-17,38,34,2),'#0a070d',.75);for(let y=0;y<3;y++)for(let x=0;x<3;x++){const X=-12+x*12,Y=-6+y*11;P.fill(oval(X,Y+1,4,2),'#000');P.part(poly([[X-3,Y+1],[X,Y-12],[X+3,Y+1]]),'#aab2bd',{vol:1});P.fill(poly([[X-1,Y-8],[X,Y-12],[X+1,Y-8]]),'#a3262a',.9);}},
  flame:P=>sigil(P,'#ff8a3a',RUNE.fire),frost:P=>sigil(P,'#8fdcff',RUNE.frost),
  gas:P=>{P.part(oval(0,0,17,13),'#3c4038',{vol:2});for(let i=-2;i<=2;i++)P.fill(box(-11+Math.abs(i)*2,i*4.4-1.2,22-Math.abs(i)*4,2.4,1),'#060806');P.glow(0,0,20,'#7fd05a',.45);},
};
function sigil(P,c,r){P.fill(oval(0,0,19,15),'#0a070d',.45);P.line(oval(0,0,18,14),c,1.8,.9);P.line(oval(0,0,14,10.6),c,.9,.7);P.line(r,c,2.4,.95);P.glow(0,0,24,c,.5);}
function bakeTrap(t){return bake('trap'+t,56,48,28,24,TRAP_ART[t],{raw:t!=='spike'&&t!=='gas',foot:.05,h:20});}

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
    while(t<R){if(tx<ty){t=tx;tx+=ix;x+=sx;}else{t=ty;ty+=iy;y+=sy;}if(lightStop(x,y)){t+=dy<-.15?1.02:.75;break;}}
    t=Math.min(t,R);P.push(lx+dx*t,ly+dy*t);
  }
  return P;
}
function buildLights(){ // fixed lamps for this floor; polygons are cached and dropped when a door or wall changes
  LAMPS=[];FLASHES=[];
  TORCHES.forEach(t=>LAMPS.push({x:t.x+.5,y:t.y+1.12,wy:t.y,tx:t.x,ty:t.y,r:5,c:hexRGB(B.fire),k:.95,fl:t.x*2.3}));
  for(let y=1;y<MH-1;y++)for(let x=1;x<MW-1;x++)if(MAP[y][x]===T.WALL&&MAP[y+1][x]!==T.WALL&&wallDress(x,y)==='vent')LAMPS.push({x:x+.5,y:y+1.1,tx:x,ty:y,r:3.4,c:[255,110,40],k:.8,fl:x});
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
    g.addColorStop(0,q(1));g.addColorStop(.25,q(.9));g.addColorStop(.5,q(.56));g.addColorStop(.78,q(.18));g.addColorStop(1,'rgb(0,0,0)');
    x.fillStyle=g;
    if(poly){x.beginPath();for(let i=0;i<poly.length;i+=2)i?x.lineTo(poly[i]*TS,poly[i+1]*TS):x.moveTo(poly[0]*TS,poly[1]*TS);x.closePath();x.fill();}
    else x.fillRect(cx-R,cy-R,R*2,R*2);
  };
  const rays=LOW()?64:150,fk=s=>1+Math.sin(torchPhase*2.1+s)*.05+Math.sin(torchPhase*5.3+s*2.7)*.035;
  // the hero's own torch
  const gx=(G.rx??G.x)+.5,gy=(G.ry??G.y)+.5,gi=G.hp>0?1:.35;
  put(gx,gy,10.4,B.torch,1.12*fk(0)*gi,traceLight(gx,gy,10.4,LOW()?90:220));
  put(gx,gy,2.6,B.torch,.3*gi);
  const lamp=(l,on)=>{l.on=(l.on||0)+((on?1:0)-(l.on||0))*Math.min(1,dt*.006);if(l.on<.02)return;if(!l.poly)l.poly=traceLight(l.x,l.y,l.r,rays);put(l.x,l.y,l.r*(.97+fk(l.fl)*.03),l.c,l.k*l.on*fk(l.fl),l.poly);};
  LAMPS.forEach(l=>lamp(l,VIS[l.ty]&&VIS[l.ty][l.tx]));
  DECOR.forEach(d=>{if(!d.light)return;const l=DL.get(d)||{x:d.x+.5,y:d.y+.5,r:d.type==='brazier'?5.2:3.7,c:d.type==='brazier'?hexRGB(B.fire):d.lcol,k:.9,fl:d.x*1.7};DL.set(d,l);lamp(l,VIS[d.y]&&VIS[d.y][d.x]);});
  ENEMIES.forEach(e=>{if(e.dead||!VIS[e.y]||!VIS[e.y][e.x])return;const a=AURA_LIGHT(e);if(a)put((e.rx??e.x)+.5,(e.ry??e.y)+.2,a[1],hexRGB(a[0]),a[2]*fk(e.x),LOW()?null:traceLight(e.x+.5,e.y+.5,a[1],72));});
  ITEMS_ON.forEach(i=>{if(i.name==='__gold'||!VIS[i.y]||!VIS[i.y][i.x])return;const d=ITEMS[i.name];if(d)put(i.x+.5,i.y+.5,1.5,hexRGB(d.col),.42);});
  ANIMS.forEach(a=>{if(a.type==='proj')put(a.x+(a.tx-a.x)*a.t+.5,a.y+(a.ty-a.y)*a.t+.4,3.8,hexRGB(a.col),1);});
  FLASHES=FLASHES.filter(f=>{f.t-=dt*.0022;if(f.t<=0)return false;const k=f.t/f.m;put(f.x,f.y,f.r*(1.25-k*.25),f.c,k*1.3,f.poly||(f.poly=traceLight(f.x,f.y,f.r*1.2,rays)));return true;});
  // the unknown stays black: one soft pixel per tile
  drawUnknown(x);
}
const DL=new WeakMap();
const AURA_LIGHT=e=>e.id==='lich'?[e.p3?'#ff4d5e':e.p2?'#b77bff':'#5fe89a',5.2,.95]:e.breathType&&e.id!=='wyrmling'?[DRAKES[e.breathType].g,3.8,.6]:e.breathType?[DRAKES[e.breathType].g,2.4,.35]:e.id==='wraith'?['#7fe6da',2.6,.5]:e.id==='mindflayer'?['#8affe6',2.2,.35]:e.id==='tgoblin'?['#ffd75a',2.4,.5]:e.elite?[AFFIXES[e.elite].col,2.2,.5]:null;
let UK=null,UKD=null,UKS='';
function drawUnknown(x){
  if(!UK){UK=newCanvas(MW+2,MH+2);UKD=UK.getContext('2d').createImageData(MW+2,MH+2);}
  // memory fades in rather than popping
  const d=UKD.data;let ch=false;
  for(let y=-1;y<=MH;y++)for(let q=-1;q<=MW;q++){const i=((y+1)*(MW+2)+q+1)*4+3,on=seen(q,y),v=on&&VIS[y][q]?0:on?84:255,o=d[i],n=o+(v-o)*(v<o?.22:.12);if(Math.abs(v-o)>1){d[i]=Math.abs(n-v)<3?v:Math.round(n);ch=true;}}
  if(ch||!UKS){UK.getContext('2d').putImageData(UKD,0,0);UKS='1';}
  x.globalCompositeOperation='source-over';x.imageSmoothingEnabled=true;x.imageSmoothingQuality='high';
  x.drawImage(UK,-TS,-TS-RAISE*.4,(MW+2)*TS,(MH+2)*TS);
}
function resetUnknown(){if(UKD){for(let i=3;i<UKD.data.length;i+=4)UKD.data[i]=255;UKS='';}}
