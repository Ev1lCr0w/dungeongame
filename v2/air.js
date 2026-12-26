"use strict";
// ═══════════════════════════════════════════════════════════════
//  AIR — what drifts, crawls, falls and shines between the walls.
//  All of it is for looks: it draws from Math.random, never the dungeon's dice, and "low effects" leaves it out.
// ═══════════════════════════════════════════════════════════════
// ── SHADOWS THAT KEEP THEIR SHAPE ── a prop's own outline, thrown away from the hero's torch
function shapeOf(b){if(b.sh)return b.sh;const k=.45,c=newCanvas(b.c.width*k/b.s*1.2,b.c.height*k/b.s*1.2),x=c.getContext('2d');x.imageSmoothingQuality='high';x.drawImage(b.c,0,0,c.width,c.height);x.globalCompositeOperation='source-in';x.fillStyle='#030107';x.fillRect(0,0,c.width,c.height);return b.sh=c;}
function throwShadow(b,x,y){
  const hx=((G.rx??G.x)+.5)*TS,hy=((G.ry??G.y)+.7)*TS,dx=x-hx,dy=y-hy,d=Math.hypot(dx,dy)||1,l=Math.min(.95,.28+d/(TS*7));let sy=dy/d*l*.62;if(Math.abs(sy)<.1)sy=sy<0?-.1:.1;
  ctx.save();ctx.globalAlpha=.5*Math.max(.25,1-d/(TS*9));ctx.translate(x,y-2);ctx.transform(1,0,-dx/d*l,-sy,0,0);ctx.drawImage(shapeOf(b),-b.ox,-b.oy,b.w,b.h);ctx.restore();
}

const frac=v=>v-Math.floor(v);
// ── SPRITES ──
let WISPS=new Map();
function wisp(col,v){ // a torn scrap of mist
  const k=col+v;let c=WISPS.get(k);if(c)return c;const W=128,H=56;c=newCanvas(W,H);const x=c.getContext('2d'),im=x.createImageData(W,H),d=im.data,[r,g,b]=hexRGB(col);
  for(let j=0;j<H;j++)for(let i=0;i<W;i++){const u=(i/W-.5)*2,w=(j/H-.5)*2,q=Math.max(0,1-u*u-w*w),n=NOISE.s(i*.42+v*61,j*.85+v*37)*.7+NOISE.s(i*1.1+v*13,j*1.9)*.3,a=q*q*clamp01((n-.3)*2.1),z=(j*W+i)*4;d[z]=r;d[z+1]=g;d[z+2]=b;d[z+3]=a*255;}
  x.putImageData(im,0,0);WISPS.set(k,c);return c;
}
let SHAFTS=new Map();
function shaft(col){ // moonlight through bars
  let c=SHAFTS.get(col);if(c)return c;c=newCanvas(200,230);const x=c.getContext('2d'),[r,g,b]=hexRGB(col);
  for(let i=0;i<4;i++){const u=i*12.4,L=x.createLinearGradient(0,0,60,210);L.addColorStop(0,`rgba(${r},${g},${b},.62)`);L.addColorStop(.5,`rgba(${r},${g},${b},.3)`);L.addColorStop(1,`rgba(${r},${g},${b},0)`);x.fillStyle=L;for(let k=0;k<5;k++){x.globalAlpha=.26;x.beginPath();x.moveTo(14+u-k,4);x.lineTo(23+u+k,4);x.lineTo(96+u*1.9+k*3,222);x.lineTo(74+u*1.9-k*3,222);x.fill();}}
  const f=x.createRadialGradient(126,196,2,126,196,56);f.addColorStop(0,`rgba(${r},${g},${b},.34)`);f.addColorStop(1,`rgba(${r},${g},${b},0)`);x.globalAlpha=1;x.save();x.translate(0,118);x.scale(1,.4);x.fillStyle=f;x.fillRect(60,130,140,140);x.restore();SHAFTS.set(col,c);return c;
}

// ── SMALL LIVES ──
let AIR={k:'',moths:[],bugs:[],flies:[],fall:0};
function stockAir(){
  const k=G.floor+B.kind+ROOMS.length+'|'+(ROOMS[0]?ROOMS[0].x*99+ROOMS[0].y:0);if(AIR.k===k)return;
  AIR={k,moths:[],bugs:[],flies:[],fall:2};
  for(const o of wallsOf())if(o.k==='sconce'&&B.kind!=='marble')for(let i=0;i<1+(o.s*9|0)%2;i++)AIR.moths.push({o,p:R0()*9,r:9+R0()*13,v:.7+R0()*.8});
  ROOMS.forEach(r=>{const n=B.kind==='marble'?1:2;for(let i=0;i<n;i++)AIR.bugs.push({r,x:r.x+R0()*r.w,y:r.y+.12+R0()*.2,a:0,go:0,t:R0()*200});});
  const n={slab:0,cobble:26,basalt:0,marble:7}[B.kind];for(let i=0;i<n;i++)AIR.flies.push({x:0,y:0,p:R0()*9,q:R0()*9,s:R0(),tr:[]});
}
const inSight=(x,y)=>{const a=Math.floor(x/TS),b=Math.floor(y/TS);return VIS[b]&&VIS[b][a];};
// crawling things, on the floor and under everything that stands
function drawCrawlers(F){
  if(LOW())return;stockAir();
  for(const b of AIR.bugs){
    const X=b.x*TS,Y=b.y*TS;b.t-=F;const near=Math.abs(b.x-G.x)+Math.abs(b.y-G.y)<1.6;
    if(b.t<=0||(near&&!b.go)){b.go=b.go&&!near?0:1;b.t=b.go?20+R0()*50:60+R0()*260;b.a=near?Math.atan2((b.y-G.y)*.3,b.x-G.x-.5)+(R0()-.5):(R0()<.5?0:Math.PI)+(R0()-.5)*.6;}
    if(b.go){const v=(near?.05:.026)*F;b.x+=Math.cos(b.a)*v;b.y+=Math.sin(b.a)*v*.4;b.a+=(R0()-.5)*.3;const r=b.r;if(b.x<r.x+.1||b.x>r.x+r.w-.1){b.a=Math.PI-b.a;b.x=Math.max(r.x+.1,Math.min(r.x+r.w-.1,b.x));}b.y=Math.max(r.y+.06,Math.min(r.y+.5,b.y));}
    if(!inSight(X,Y))continue;
    ctx.save();ctx.translate(X,Y);ctx.rotate(b.a);ctx.strokeStyle='#0b070c';ctx.lineWidth=.7;const w=b.go?Math.sin(b.t*1.6)*1.2:0;ctx.beginPath();for(const i of[-1.6,0,1.6])for(const s of[-1,1]){ctx.moveTo(i,0);ctx.lineTo(i+w*(i?s:-s)*.6,s*3.4);}ctx.stroke();
    ctx.fillStyle={slab:'#2a1d18',cobble:'#1c3a34',basalt:'#3a1710',marble:'#241a34'}[B.kind];ctx.beginPath();ctx.ellipse(0,0,3.4,2,0,0,6.29);ctx.fill();ctx.fillStyle='rgba(220,220,255,.35)';ctx.fillRect(-1.6,-1.2,2.4,.8);ctx.restore();
  }
}
// in the shining pass
function drawAir(F){
  if(LOW())return;stockAir();const t=torchPhase;
  for(const o of wallsOf()){ // shafts of light, and flames mirrored in polished stone
    if(!VIS[o.y][o.x]||!isTall(o.x,o.y))continue;const X=o.x*TS+TS/2,Y=(o.y+1)*TS;if(X<camX-160||X>camX+VW+160||Y<camY-60||Y>camY+VH+100)continue;
    if(o.w.shaft){ctx.globalAlpha=.5+.1*Math.sin(t*.4+o.s);ctx.drawImage(shaft(o.w.shaft),X-34,Y-78);if(R0()<.06)PARTICLES.push({x:X+R0()*70,y:Y-40+R0()*110,vx:.05,vy:.04,life:1.2,col:o.w.shaft,r:.8,k:'mote'});}
    else if(o.k==='sconce'&&B.kind==='marble'){ctx.globalAlpha=.3+.04*Math.sin(t*4+o.s);ctx.drawImage(stamp(B.fire),X-9,Y+2,18,86);}
  }
  for(const m of AIR.moths){const o=m.o;if(!VIS[o.y][o.x])continue;m.p+=.05*F*m.v;const q=m.p*2.2,X=o.x*TS+TS/2+Math.sin(q)*m.r+Math.sin(q*2.7)*4,Y=(o.y+1)*TS-(isTall(o.x,o.y)?62:42)+Math.cos(q*1.3)*m.r*.6,f=Math.abs(Math.sin(m.p*17));
    ctx.globalAlpha=.75;ctx.fillStyle='#d8b98a';for(const s of[-1,1]){ctx.beginPath();ctx.moveTo(X,Y);ctx.lineTo(X+s*(1+f*2.6),Y-1.9);ctx.lineTo(X+s*(.8+f*2),Y+1.6);ctx.fill();}}
  for(const w of AIR.flies){
    if(!inSight(w.x,w.y)||w.x<camX-30||w.x>camX+VW+30||w.y<camY-30||w.y>camY+VH+30){w.x=camX+R0()*VW;w.y=camY+R0()*VH;w.s=0;w.tr.length=0;continue;}
    w.p+=.02*F;w.s=Math.min(1,w.s+.01*F);
    if(B.kind==='cobble'){w.x+=Math.sin(w.p*1.7+w.q)*.5*F;w.y+=Math.cos(w.p*1.3+w.q*2)*.4*F;const a=Math.pow(Math.max(0,Math.sin(w.p*2.1+w.q)),2)*w.s;if(a>.02){glowAt(w.x,w.y,9,'#b8ff7a',a*.5);glowAt(w.x,w.y,2.6,'#f4ffd0',a);}}
    else{w.x+=Math.sin(w.p*.9+w.q)*.8*F;w.y+=(Math.cos(w.p*.7+w.q)*.5-.1)*F;w.tr.push([w.x,w.y]);if(w.tr.length>16)w.tr.shift();w.tr.forEach(([x,y],i)=>glowAt(x,y,1.5+i*.42,'#8dffc8',i/16*.13*w.s));glowAt(w.x,w.y,16,'#6fe0b0',.22*w.s);glowAt(w.x,w.y,4,'#eafff4',.7*w.s);}
  }
  // now and then the roof lets go a little grit
  AIR.fall-=.0167*F;if(AIR.fall<=0){AIR.fall=3+R0()*6;const x=G.x+(R0()*9-4.5|0),y=G.y+(R0()*9-4|0);if(VIS[y]&&VIS[y][x]&&!isWall(x,y))AIR.drop={x:(x+.2+R0()*.6)*TS,y:(y+.7)*TS,t:0};}
  const d=AIR.drop;if(d){d.t+=.0167*F;if(d.t>1)AIR.drop=null;else{const c={slab:'#b8a890',cobble:'#8fae7a',basalt:'#ff9a4a',marble:'#b0a0d0'}[B.kind];ctx.fillStyle=c;for(let i=0;i<9;i++){const u=d.t*1.7-i*.07;if(u<0||u>1)continue;ctx.globalAlpha=.5;ctx.fillRect(d.x+Math.sin(i*7)*2.4,d.y-120+120*u*u,1,2+u*3);}if(d.t>.6)glowAt(d.x,d.y,8+(d.t-.6)*30,c,(1-d.t)*.3);}}
}
function drawMist(dt){
  const col={slab:'#8c8aa4',cobble:'#7fae92',basalt:'#a8705c',marble:'#9a7cc8'}[B.kind];
  FOGS.forEach((f,i)=>{f.x+=f.vx*dt*.2;if(f.x<-f.r*2)f.x=MW*TS+f.r;if(f.x>MW*TS+f.r*2)f.x=-f.r;
    if(f.x+f.r*2.4<camX||f.x-f.r*2.4>camX+VW||f.y+f.r<camY||f.y-f.r>camY+VH||!inSight(f.x,f.y))return;
    const r=f.r*2.1*(1+Math.sin(torchPhase*.5+f.ph)*.1);ctx.globalAlpha=Math.min(.5,f.a*3.4);ctx.drawImage(wisp(col,i%3),f.x-r,f.y-r*.42,r*2,r*.84);});
  ctx.globalAlpha=1;
}

// ── WATER ── two sheets of light sliding over one another
let CAUST=null;
function caustics(){
  if(CAUST)return CAUST;const N=128,c=newCanvas(N,N),x=c.getContext('2d'),im=x.createImageData(N,N),d=im.data;
  for(let j=0;j<N;j++)for(let i=0;i<N;i++){const a=Math.abs(NOISE.s(i*.5,j*.75)*2-1),b=Math.abs(NOISE.s(i*.75+90,j+40)*2-1),v=Math.pow(1-Math.min(1,Math.min(a,b)*2.4),3),z=(j*N+i)*4;d[z]=150;d[z+1]=214;d[z+2]=236;d[z+3]=v*210;}
  // soften the wrap so the sheet repeats without a line
  x.putImageData(im,0,0);const o=newCanvas(N,N),y=o.getContext('2d');y.drawImage(c,0,0);return CAUST=o;
}
let WATERP=null;
const POOL={water:{lip:'rgba(6,10,16,.5)',deep:()=>({slab:'rgba(13,34,52,.86)',cobble:'rgba(12,42,38,.86)',basalt:'rgba(30,26,34,.86)',marble:'rgba(22,16,48,.86)'})[B.kind],sheen:[[3.1,1.3,.92,.34],[-2.2,1.9,.68,.26]],ring:'200,232,244'},
  oil:{lip:'rgba(150,98,44,.5)',deep:()=>'rgba(36,21,15,.93)',sheen:[],ring:'196,150,96'}};
function drawPool(S,k){
  const t=torchPhase,Q=POOL[k];surfPath(S,TS*.57);ctx.fillStyle=Q.lip;ctx.fill();surfPath(S,TS*.51);ctx.fillStyle=Q.deep();ctx.fill();
  if(LOW())return;ctx.save();ctx.clip();if(!WATERP)WATERP=ctx.createPattern(caustics(),'repeat');
  const L=[...S].map(XY),x0=Math.min(...L.map(p=>p[0]))*TS-9,y0=Math.min(...L.map(p=>p[1]))*TS-9,x1=(Math.max(...L.map(p=>p[0]))+1)*TS+9,y1=(Math.max(...L.map(p=>p[1]))+1)*TS+9,a=Math.max(x0,camX),b=Math.max(y0,camY),w=Math.min(x1,camX+VW)-a,h=Math.min(y1,camY+VH+20)-b;
  if(w>0&&h>0){ctx.fillStyle=WATERP;for(const [vx,vy,z,al] of Q.sheen){WATERP.setTransform(new DOMMatrix().translate(t*vx,t*vy).scale(z,z*.8));ctx.globalAlpha=al;ctx.fillRect(a,b,w,h);}}
  ctx.globalAlpha=1;ctx.restore();
  ctx.lineWidth=1;S.forEach(q=>{const [x,y]=XY(q),h=tileHash(x,y);if(h>.4)return;const u=frac(t*.16+h*9),X=x*TS+12+h*60,Y=y*TS+16+h*50;ctx.strokeStyle=`rgba(${Q.ring},${(1-u)*(k==='oil'?.22:.5)})`;ctx.beginPath();ctx.ellipse(X,Y,2+u*15,1+u*7.5,0,0,6.29);ctx.stroke();});
}
