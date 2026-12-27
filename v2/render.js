"use strict";
// ═══════════════════════════════════════════════════════════════
//  RENDER — the frame loop: scene → light → everything that shines
// ═══════════════════════════════════════════════════════════════
let ZOOM=1,DPR=1,VW=800,VH=600;    // VW×VH: visible area in world units
let torchPhase=0,ambTimer=2500,beatTimer=0,hitStop=0,critFlash=0,AUTO=false,autoNextT=0;
let FRAME=1; // this frame's length, 1 at 60 a second
let GLOWQ=[],RINGS=[],SLOWT=0,AUTOQ=1,miniT=0;
// shake and flashes: off by choice, or by default when the device asks for less motion
const STILL=matchMedia('(prefers-reduced-motion: reduce)');
const calm=()=>typeof OPTS!=='undefined'&&OPTS.shake!==undefined?!OPTS.shake:STILL.matches;
const R0=Math.random;              // looks never draw from the seeded dungeon dice

function scaleFor(w,h){ // → [zoom, screen pixels, pixels of paint per world unit]
  let z=Math.max(.86,Math.min(2.2,Math.min(w/900,h/640)));const d=Math.min(LOW()?1:2.5,window.devicePixelRatio||1)*AUTOQ;
  z=Math.round(TS*z*d)/(TS*d); // a tile is a whole number of pixels, so the still parts of the scene are copied, not resampled
  return [z,d,Math.max(1,Math.ceil(z*d*4)/4)];
}
function resizeCanvas(){
  const stage=document.getElementById('stage'),w=stage.clientWidth||1,h=stage.clientHeight||1;
  [ZOOM,DPR,ART_SCALE]=scaleFor(w,h);
  canvas.width=Math.round(w*DPR);canvas.height=Math.round(h*DPR);
  VW=w/ZOOM;VH=h/ZOOM;
  mini.width=MW*4;mini.height=MH*4;miniT=0;
}
function updateCamera(){tCamX=G.x*TS+TS/2-VW/2;tCamY=G.y*TS+TS/2-VH/2-8+(document.body.classList.contains('lowbar')?18:MOBILE?34:46)/ZOOM; // leave room for the bar
  const L=typeof FIGHT!=='undefined'&&FIGHT?ENEMIES.filter(e=>alert(e)&&inView(e)):[];if(!L.length)return;
  // in a fight, lean toward the foes without losing sight of the hero
  const lean=(v,m)=>Math.max(-m,Math.min(m,v*.6)),mid=k=>(Math.min(...L.map(e=>e[k]))+Math.max(...L.map(e=>e[k])))/2-G[k];
  tCamX+=lean(mid('x')*TS,VW*.27);tCamY+=lean(mid('y')*TS,VH*.16);
}
function enterFloor(){ // called whenever a floor is loaded or restored
  useBiome();resetUnknown();RINGS=[];updateCamera();camX=tCamX;camY=tCamY;castList();planCarving();
}

// draw a baked painting with its origin at (x,y)
function blit(b,x,y,o){
  if(!o){ctx.drawImage(b.c,x-b.ox,y-b.oy,b.w,b.h);return;}
  ctx.save();if(o.a!==undefined)ctx.globalAlpha*=o.a;ctx.translate(x,y);if(o.rot)ctx.rotate(o.rot);
  const s=o.s||1;ctx.scale((o.flip?-1:1)*s*(o.sx||1),s*(o.sy||1));
  ctx.drawImage(o.white?whiteOf(b,o.white):b.c,-b.ox,-b.oy,b.w,b.h);ctx.restore();
}
function whiteOf(b,col){const k='w'+col;if(b[k])return b[k];const c=newCanvas(b.c.width,b.c.height),x=c.getContext('2d');x.drawImage(b.c,0,0);x.globalCompositeOperation='source-atop';x.globalAlpha=.78;x.fillStyle=col;x.fillRect(0,0,c.width,c.height);return b[k]=c;}
function queueGlows(b,x,y,o={},k=1){const s=o.s||1,f=o.flip?-1:1;for(const g of b.glows)GLOWQ.push({x:x+g.x*s*f,y:y+g.y*s*(o.sy||1),r:g.r*s,col:g.col,a:g.a*k*(g.halo?1:.42)});}
const STAMPS=new Map();
function stamp(col){let c=STAMPS.get(col);if(!c){c=newCanvas(64,64);const x=c.getContext('2d'),g=x.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,rgba(col,1));g.addColorStop(.3,rgba(col,.45));g.addColorStop(.65,rgba(col,.12));g.addColorStop(1,rgba(col,0));x.fillStyle=g;x.fillRect(0,0,64,64);STAMPS.set(col,c);if(STAMPS.size>120)STAMPS.delete(STAMPS.keys().next().value);}return c;}
function glowAt(x,y,r,col,a){ctx.globalAlpha=Math.max(0,Math.min(1,a));ctx.drawImage(stamp(col),x-r,y-r,r*2,r*2);}
const SHADOW=(()=>{const c=newCanvas(64,64),x=c.getContext('2d'),g=x.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,'rgba(3,1,6,.85)');g.addColorStop(.55,'rgba(3,1,6,.5)');g.addColorStop(1,'rgba(3,1,6,0)');x.fillStyle=g;x.fillRect(0,0,64,64);return c;})();
// shadows lean away from the hero's torch
function castShadow(x,y,w,lean=1){
  const hx=((G.rx??G.x)+.5)*TS,hy=((G.ry??G.y)+.5)*TS,dx=x-hx,dy=y-hy,d=Math.hypot(dx,dy);
  ctx.drawImage(SHADOW,x-w,y-w*.36,w*2,w*.72);
  if(lean&&d>20){const L=Math.min(2.4,.7+d/(TS*3))*w;ctx.save();ctx.translate(x,y);ctx.rotate(Math.atan2(dy*.8,dx));ctx.globalAlpha*=.55;ctx.drawImage(SHADOW,-w*.5,-w*.42,L*1.5,w*.84);ctx.restore();}
}
function flamePath(x,y,w,h,s){
  const t=torchPhase*3.2+s,k=Math.sin(t)*.18+Math.sin(t*2.3)*.1,tip=x+w*k*1.6;
  ctx.beginPath();ctx.moveTo(x-w*.5,y);ctx.bezierCurveTo(x-w*.72,y-h*.36,x-w*(.2-k),y-h*.5,tip,y-h);ctx.bezierCurveTo(x+w*(.16+k),y-h*.56,x+w*.78,y-h*.34,x+w*.5,y);ctx.quadraticCurveTo(x,y+w*.32,x-w*.5,y);ctx.fill();
}
function drawFlame(x,y,k,col,s=0){
  const h=(26+Math.sin(torchPhase*4+s)*3)*k,w=15*k;
  ctx.save();ctx.fillStyle=mix(col,'#7a1408',col==='#8dffb8'?0:.35);ctx.globalAlpha*=.85;flamePath(x,y,w*1.25,h*1.2,s);ctx.fillStyle=col;flamePath(x,y,w,h,s+1);ctx.fillStyle=light(col,.6);flamePath(x,y+k,w*.62,h*.66,s+2);ctx.fillStyle='#fffdf0';flamePath(x,y+k,w*.3,h*.36,s+3);ctx.restore();
  GLOWQ.push({x,y:y-h*.4,r:30*k*(1+Math.sin(torchPhase*5+s)*.07),col,a:.5});
}

// ── EFFECTS the rules ask for ──
const FXI={'💤':1,'😱':1,'🤑':1,'😢':1,'☠':1};
function spawnText(tx,ty,text,col,size=18){
  FLOATERS.push({x:tx*TS+TS/2,y:ty*TS+TS*.1,vy:-.95,vx:(R0()-.5)*.7,life:1,text,col,size:size*1.42,icon:FXI[text]?text:null});
}
function spawnParticle(tx,ty,col,n=8,spread=1.4){
  if(LOW())n=Math.ceil(n/2);
  for(let i=0;i<n*1.6;i++){const a=R0()*Math.PI*2,s=(R0()*spread+.3)*2;
    PARTICLES.push({x:tx*TS+TS/2,y:ty*TS+TS*.3,vx:Math.cos(a)*s,vy:Math.sin(a)*s-.8,life:.7+R0()*.5,col,r:R0()*3.4+1.6,k:i%3?'spark':'mote'});}
  flash(tx,ty,col,1.6+Math.min(3,n/9),.55);
}
function spawnExplosion(tx,ty,radius,col){
  spawnParticle(tx,ty,col,38,3.4);
  for(let i=0;i<16;i++){const a=R0()*6.28,s=R0()*radius*TS*.8;PARTICLES.push({x:tx*TS+TS/2+Math.cos(a)*s,y:ty*TS+TS/2+Math.sin(a)*s*.8,vx:Math.cos(a)*.4,vy:-.5-R0()*.7,life:1+R0()*.6,col,r:9+R0()*15,k:'puff'});}
  RINGS.push({x:tx*TS+TS/2,y:ty*TS+TS/2,r:radius*TS*1.25,t:0,col});flash(tx,ty,col,radius*2.6+2,1.5);
  shake=Math.max(shake,10);
}
function dust(x,y){for(let i=0;i<3;i++)PARTICLES.push({x:x*TS+TS/2+(R0()-.5)*16,y:y*TS+TS*.9,vx:(R0()-.5)*.7,vy:-.18-R0()*.25,life:.5,col:'#8a7a66',r:5+R0()*4,k:'dust'});}

// ── WHO STANDS WHERE ──
const MON_SCALE={ogre:1.02,troll:1.04,lich:1.34,mindflayer:1.02,vampire:1.02,rat:.92,bat:.9,wolf:.92};
const HEAD_H={shade:76,rat:34,bat:62,goblin:58,tgoblin:62,skeleton:74,zombie:72,orc:74,ogre:78,wraith:72,doppel:72,troll:80,mindflayer:80,vampire:80,mimic:50,lich:104,wyrmling:104,wolf:56};
function monArt(e){ // → [id, options, scale]
  if(/dragon$/.test(e.id))return['dragon',{breath:e.breathType},e.guardian?1.16:.94];
  if(e.id==='wyrmling')return['wyrmling',{breath:'poison'},.5];
  if(e.id==='wraith'&&e.name==='Doppelganger')return['doppel',{},1];
  if(e.id==='risen')return['risen',{look:lookOfFallen(e.risen)},1];
  if(e.id==='shade')return['shade',{h:e.shade&&e.shade.h},1.12];
  if(e.mini)return[e.id,{},1.5];
  return[e.id,e.id==='lich'?{phase:e.p3?3:e.p2?2:1}:{},MON_SCALE[e.id]||1];
}
const figureOf=e=>{const [id,opt]=monArt(e);return creatureFigure(id,opt);};
const inks=(D,sc)=>ART_SCALE*Math.max(1,sc||1);
function castList(){ // get everyone on this floor painted before they are met, nearest first
  WARM=[];JOBS.clear();warm(heroFigure(heroNow()));const d=e=>Math.abs(e.x-G.x)+Math.abs(e.y-G.y);
  [...ENEMIES].sort((a,b)=>d(a)-d(b)).forEach(e=>{const sc=monArt(e)[2];warm(figureOf(e),inks(0,sc));if(e.finalBoss)for(const phase of[2,3])warm(creatureFigure('lich',{phase}),inks(0,sc));});if(PET)warm(creatureFigure('wolf'));if(DECOR.some(d=>d.type==='merchant'))warm(creatureFigure('merchant'),ART_SCALE,1);
}
const ease=(k,dt)=>1-Math.pow(1-k,dt/16.7);
function bar(x,y,w,h,f,c){ctx.fillStyle='rgba(5,2,8,.85)';ctx.fillRect(x-w/2-1.5,y-1.5,w+3,h+3);ctx.fillStyle='#2c1016';ctx.fillRect(x-w/2,y,w,h);ctx.fillStyle=c;ctx.fillRect(x-w/2,y,w*Math.max(0,Math.min(1,f)),h);ctx.fillStyle='rgba(255,255,255,.25)';ctx.fillRect(x-w/2,y,w*Math.max(0,Math.min(1,f)),h*.35);}
let BARS=[];
function floorRing(x,y,r,col,a,spin=1){ // glowing sigil under champions and buffs
  const b=bake('ring'+col,64,64,32,32,P=>{P.line(oval(0,0,28),col,2.2,.9);P.line(oval(0,0,23),col,1,.7);for(let i=0;i<8;i++){const t=i*Math.PI/4;P.fill(poly([[Math.cos(t-.09)*23,Math.sin(t-.09)*23],[Math.cos(t)*29,Math.sin(t)*29],[Math.cos(t+.09)*23,Math.sin(t+.09)*23]]),col,.95);}P.soft(0,0,30,col,.22);},{raw:1});
  ctx.save();ctx.globalAlpha=a;ctx.translate(x,y);ctx.scale(r/28,r/28*.5);ctx.rotate(torchPhase*.35*spin);ctx.drawImage(b.c,-32,-32,64,64);ctx.restore();
  GLOWQ.push({x,y,r:r*1.25,col,a:a*.28});
}
function drawEnemy(e){
  if(e.walled){drawWalled(e);return;}
  const hs=e.hitShake>0?(R0()-.5)*e.hitShake*.7:0;
  const [id,opt,sc]=monArt(e),big=/dragon|lich/.test(id),float=id==='wraith'||id==='doppel'||id==='bat'||id==='lich';
  const X=(e.rx??e.x)*TS+TS/2,Y=(e.ry??e.y)*TS+TS*.86,seed=(e.sd??(e.sd=R0()*9));
  const D=creatureFigure(id,opt),left=(G.rx??G.x)<(e.rx??e.x)-.05,b=bearing(e,left,e.prone||e.downT>0,FRAME),flip=b.flip,mv=perform(e,D,FRAME,{asleep:e.asleep,fly:e.aloft}),x=X+mv.dx+hs,y=Y+mv.dy,spot=(n,a,c)=>{const h=mv.at[n],q=spin(a,c,h[2]);return [x+(flip?-1:1)*(h[0]+q[0])*sc,y+(h[1]+q[1])*sc-(e.air||0)];};
  if(e.finalBoss&&copies().length)trueShadow(X,Y);
  if(!e.decoy)castShadow(X,Y+1,(id==='dragon'?60*sc:id==='lich'?34:id==='ogre'||id==='troll'?25:id==='wyrmling'?30:18));
  if(e.throat){const [tx,ty]=mv.at.n2?spot('n2',4,-6):[X,Y-66*sc-(e.air||0)];GLOWQ.push({x:tx,y:ty,r:34+6*Math.sin(torchPhase*5),col:'#ffb52e',a:.85},{x:tx,y:ty,r:13,col:'#fff2c0',a:.9});}
  if(e.plan&&e.plan.k==='breath'&&id==='dragon'){const m=flip?-1:1,g=DRAKES[e.breathType].g,[tx,ty]=spot('head',24,3);GLOWQ.push({x:tx,y:ty,r:30+12*Math.sin(torchPhase*6),col:g,a:.8});if(R0()<.4)PARTICLES.push({x:tx+m*(20+R0()*50)*sc,y:ty+(R0()-.5)*30*sc,vx:-m*1.6,vy:.1,life:.5,col:g,r:2.6,k:'mote'});}
  if(e.risen)GLOWQ.push({x:X,y:Y-34,r:46,col:'#8dffb8',a:.3+.08*Math.sin(torchPhase*2)});
  if(e.lit)GLOWQ.push({x:X,y:Y-34,r:52,col:'#ffe08a',a:.5});
  if(e.guard)GLOWQ.push({x:X,y:Y-34,r:46,col:'#7fb3e8',a:.3});
  if(e.elite)floorRing(X,Y,27,AFFIXES[e.elite].col,.75+.2*Math.sin(torchPhase*3+seed));
  const lift0=float?6+Math.sin(torchPhase*1.3+seed)*4:0;
  e.air=(e.air||0)+((e.aloft?84:0)-(e.air||0))*Math.min(1,.09*FRAME);const lift=lift0+e.air;
  const o={flip,s:sc,sx:b.sx,a:e.mist?.3:e.asleep?.8:id==='wraith'||id==='doppel'?.9:1};if(b.rot)o.rot=b.rot;
  if(e.flash>.45)o.white='#fff2dc';
  const p=(id==='shade'?drawShade(e,D,mv.at,x,y-lift,o,torchOn(e,false,FRAME)):drawFigure(D,mv.at,x,y-lift,o,torchOn(e,false,FRAME)));if(!e.asleep&&!b.rot)figureGlows(p,mv.at,x,y-lift,o,.8+.2*Math.sin(torchPhase*2.6+seed));
  const top=y-lift-(id==='dragon'?112*sc:HEAD_H[id]||70)*(id==='dragon'?1:sc);
  if(e.hp<e.maxHp&&!(e.boss&&big))BARS.push({x:X,y:top-8,w:e.boss?64:38,f:e.hp/e.maxHp,c:e.boss?'#e08a2e':'#c9302f'});
  if(e.asleep&&!FIGHT)BARS.push({icon:'💤',x:X+16,y:top-4-Math.sin(torchPhase)*4});
  drawDeep(e,X,Y,top);
  if(e.marked)BARS.push({icon:'🎯',x:X-20,y:top-6});
}
let ME=null; // the hero as last drawn
function drawPlayer(){
  const X=(G.rx??G.x)*TS+TS/2,Y=(G.ry??G.y)*TS+TS*.86,b=bearing(G,(G.face||1)<0,G.hp<=0,FRAME);
  // new gear is painted behind the scenes and put on when it is ready
  let D=heroFigure(heroNow());if(D!==ME){if(!ME||ME.s!==ART_SCALE||readyPuppet(D)){ME=D;ME.s=ART_SCALE;}else{warm(D,ART_SCALE,1);D=ME;}}
  const mv=perform(G,D,FRAME),x=X+mv.dx,y=Y+mv.dy;
  ctx.drawImage(SHADOW,X-20,Y-7,40,15);
  if(G.raging)floorRing(X,Y,26,'#ff4a34',.8,3);
  if(G.blessTurns>0)floorRing(X,Y,30,'#f0d472',.5,-1);
  const o={flip:b.flip,sx:b.sx};if(b.rot)o.rot=b.rot;
  if(G.hitT>.6)o.white='#ff6a50';
  const p=drawFigure(D,mv.at,x+(G.hitT>0?(R0()-.5)*G.hitT*4:0),y,o,torchOn(G,true,FRAME));if(!b.rot)figureGlows(p,mv.at,x,y,o,.8);
  if(G.raging)for(let i=0;i<2;i++)if(R0()<.3)PARTICLES.push({x:X+(R0()-.5)*30,y:Y-R0()*40,vx:0,vy:-.9,life:.6,col:'#ff5a34',r:3,k:'mote'});
  if(G.swing){ // the weapon's sweep, left hanging in the air
    const s={...G.swing,t:Math.max(0,(G.swing.t-.36)/.64)},k=Math.sin(Math.min(1,s.t)*Math.PI),base=Math.atan2(s.dy,s.dx),a1=base-1.25+2.5*s.t,col=G.weapon.name.includes('Flame')?'#ff9a3a':G.weapon.name.includes('Frost')?'#9fe4ff':'#fff0d0';
    ctx.save();ctx.translate(X,Y-28);for(let i=0;i<7;i++){ctx.globalAlpha=k*(.5-i*.065);ctx.strokeStyle=col;ctx.lineWidth=11-i*1.3;ctx.lineCap='butt';ctx.beginPath();ctx.arc(0,0,38+i*.6,a1-.22-i*.17,a1-i*.17);ctx.stroke();}ctx.restore();
  }
  drawPowers(X,Y);
  if(G.shieldAC){const p=.5+.2*Math.sin(torchPhase*3);GLOWQ.push({x:X,y:Y-30,r:52,col:'#5fb8ff',a:.3});ctx.save();ctx.globalAlpha=p;ctx.strokeStyle='#a9dcff';ctx.lineWidth=2;ctx.beginPath();ctx.ellipse(X,Y-30,30,42,0,0,6.29);ctx.stroke();ctx.fillStyle='rgba(110,180,255,.13)';ctx.fill();ctx.restore();}
}
function drawPet(){
  if(!PET||!VIS[PET.y]||!VIS[PET.y][PET.x])return;
  const D=creatureFigure(PET.downed?'wolfdown':'wolf'),b=bearing(PET,(G.rx??G.x)<(PET.rx??PET.x),false,FRAME),mv=perform(PET,D,FRAME),X=(PET.rx??PET.x)*TS+TS/2,Y=(PET.ry??PET.y)*TS+TS*.86,x=X+mv.dx,y=Y+mv.dy;
  castShadow(X,Y,18);
  const o={flip:b.flip,sx:b.sx,s:.92,a:PET.downed?.8:1},p=drawFigure(D,mv.at,x,y,o,torchOn(PET,false,FRAME));
  if(!PET.downed){figureGlows(p,mv.at,x,y,o,.7);if(PET.hp<PET.maxHp)BARS.push({x,y:y-56,w:34,f:PET.hp/PET.maxHp,c:'#3fae62'});}
  else BARS.push({icon:'💤',x:x+14,y:y-34});
}
function drawMerchant(d){ // alive, and turning to look at you
  const D=creatureFigure('merchant'),b=bearing(d,(G.rx??G.x)<d.x-.05,false,FRAME),mv=perform(d,D,FRAME),X=d.x*TS+TS/2,Y=d.y*TS+TS*.86,x=X+mv.dx,y=Y+mv.dy,o={flip:b.flip,sx:b.sx};
  castShadow(X,Y,22);const p=drawFigure(D,mv.at,x,y,o,torchOn(d,false,FRAME));if(!VIS[d.y][d.x])return;
  figureGlows(p,mv.at,x,y,o,.7);if(!FIGHT)BARS.push({icon:'⟦__gold⟧',x:X,y:y-88-Math.sin(torchPhase*1.6)*3});
}
function drawProp(d){
  if(d.type==='merchant'){drawMerchant(d);return;}
  const vis=VIS[d.y]&&VIS[d.y][d.x],x=d.x*TS+TS/2,y=d.y*TS+TS*(d.flat?.72:.86);
  const b=bakeProp(d.type);
  if(!d.flat&&d.type!=='candle'){if(b.lit&&vis&&!LOW()){ctx.drawImage(SHADOW,x-23,y-9,46,17);throwShadow(b,x,y);}else castShadow(x,y,24);}
  blit(b,x,y,d.flat&&tileHash(d.x,d.y)>.5?{flip:1}:undefined);
  if(!vis)return;if(b.lit)lightOn(b,x,y,torchOnProp(d));
  queueGlows(b,x,y,{},.75+.25*Math.sin(torchPhase*1.7+d.x));
  if(d.type==='torch'&&d.t>0){const r=roomOf(d.x,d.y),k=r&&!r.solved?.55+.75*Math.min(1,d.t/r.limit):1.2;drawFlame(x,y-43,k,'#ffa23a',d.x*3);}
  if(d.type==='pedestal'){drawIconAt(TOOLS[d.tool].icon,x,y-48+Math.sin(torchPhase*1.6)*3,38);GLOWQ.push({beam:1,x,y:y-20,h:130,w:22,col:'#ffd66a',a:.4});}
  if(d.prize)GLOWQ.push({beam:1,x,y:y-8,h:110,w:20,col:'#ffd66a',a:.34});
  if(d.soul)drawJarLight(d,x,y);if(d.lair)drawLair(d,x,y);
  const F=FLAMES[d.type];if(F)F.forEach(([fx2,fy,k],i)=>drawFlame(x+fx2,y+fy,k,d.type==='brazier'||B.kind==='marble'?B.fire:'#ffc25a',d.x*2+i));
  if(d.type==='brazier'){GLOWQ.push({x,y:y-36,r:104,col:B.fire,a:.2});if(R0()<.08)PARTICLES.push({x:x+(R0()-.5)*16,y:y-44,vx:(R0()-.5)*.4,vy:-.9-R0()*.6,life:.9,col:light(B.fire,.3),r:1.3,k:'mote'});}
  if(d.type==='oilbarrel'&&R0()<.02)PARTICLES.push({x:x+(R0()-.5)*20,y:y-20,vx:0,vy:.3,life:.5,col:'#c9964a',r:2,k:'mote'});
  if(d.type==='cauldron'&&R0()<.05)PARTICLES.push({x:x+(R0()-.5)*22,y:y-26,vx:0,vy:-.35,life:.8,col:'#8dffa0',r:3,k:'mote'});
  if(d.type==='shrine'&&R0()<.06)PARTICLES.push({x:x+(R0()-.5)*40,y:y-R0()*30,vx:0,vy:-.4,life:.9,col:'#c9b0ff',r:2.4,k:'mote'});
}
function drawDoor(d){
  const pair=d.x2!=null,side=pair?d.y2!==d.y:!(isWall(d.x-1,d.y)&&isWall(d.x+1,d.y));
  const b=bakeDoor(side?'side':'front',pair?1:0,d.open?1:0);
  blit(b,d.x*TS,((side&&pair?d.y2:d.y)+1)*TS);
}
function drawItem(it){
  const x=it.x*TS+TS/2,y=it.y*TS+TS*.62,g=it.name==='__gold',bob=g?0:Math.sin(torchPhase*1.3+it.x*2)*3,def=ITEMS[it.name],b=bakeItem(it.name);
  ctx.globalAlpha=.7;ctx.drawImage(SHADOW,x-15,y+8,30,11);ctx.globalAlpha=1;
  blit(b,x,y-(g?0:6)+bob,g?undefined:{s:1.08});
  if(g){queueGlows(b,x,y,{},.6);return;}
  queueGlows(b,x,y-6+bob,{},.6);GLOWQ.push({x,y:y-4+bob,r:24,col:def.col,a:.26+.08*Math.sin(torchPhase*2+it.y)});
  if(def.rarity)GLOWQ.push({beam:1,x,y:y+10,h:def.rarity==='legendary'?120:70,w:def.rarity==='legendary'?15:10,col:def.col,a:def.rarity==='legendary'?.5:.32});
}

function render(ts){
  let dt=Math.min(40,ts-lastTime||16);const raw=ts-lastTime;lastTime=ts;
  // if the machine is struggling, quietly paint at a lower resolution
  if(raw>30&&raw<400&&document.visibilityState==='visible'){SLOWT+=raw;if(SLOWT>3500&&AUTOQ>.6){AUTOQ*=.78;SLOWT=0;resizeCanvas();}}else SLOWT=Math.max(0,SLOWT-raw*.6);
  if(hitStop>0){hitStop--;dt=0;}
  const F=dt/16.7;FRAME=F;torchPhase+=.05*F;
  if(!gameOver){
    ambTimer-=dt;if(ambTimer<=0){playAmbience();ambTimer=2600+R0()*3800;}
    if(G.maxHp&&G.hp>0&&G.hp/G.maxHp<.25){beatTimer-=dt;if(beatTimer<=0){sfx('heartbeat');beatTimer=950;}}
  }
  // glide toward logical tiles
  const glide=o=>{if(o.trail&&followTrail(o,performance.now())){const s=STAGE.get(o);if(s)s.way=null;return;}stride(o,F);};
  glide(G);if(Math.abs(G.x-G.rx)>5||Math.abs(G.y-G.ry)>5){G.rx=G.x;G.ry=G.y;}
  // the camera follows the hero's own steps, not the tile jumps behind them
  {const k=ease(.2,dt),lx=(G.rx-G.x)*TS,ly=(G.ry-G.y)*TS;camX+=(tCamX+lx-camX)*k;camY+=(tCamY+ly-camY)*k;}
  if(calm()){shake=0;critFlash=0;hitStop=0;}
  let sx=0,sy=0;if(shake>0){sx=(R0()-.5)*shake*1.5;sy=(R0()-.5)*shake*1.5;shake*=Math.pow(.86,F);if(shake<.3)shake=0;}
  const S=ZOOM*DPR,X0=camX-sx,Y0=camY-sy;
  ctx.setTransform(1,0,0,1,0,0);ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';
  ctx.setTransform(S,0,0,S,Math.round(-X0*S),Math.round(-Y0*S));
  ENEMIES.forEach(e=>{glide(e);if(e.lunge){e.lunge.t-=.11*F;if(e.lunge.t<=0)e.lunge=null;}if(e.hitShake>0){e.hitShake*=Math.pow(.8,F);if(e.hitShake<.5)e.hitShake=0;}if(e.flash>0)e.flash-=.12*F;});
  if(PET)glide(PET);
  if(G.lunge){G.lunge.t-=.1*F;if(G.lunge.t<=0)G.lunge=null;}
  if(G.swing){G.swing.t+=.068*F;if(G.swing.t>=1)G.swing=null;}
  if(G.hitT>0)G.hitT-=.06*F;

  GLOWQ=[];BARS=[];
  const x0=Math.max(0,Math.floor(X0/TS)),x1=Math.min(MW-1,Math.floor((X0+VW)/TS)),y0=Math.max(0,Math.floor(Y0/TS)),y1=Math.min(MH-1,Math.floor((Y0+VH)/TS)+2);
  // ground
  drawHalls(X0,Y0,S);
  STAINS.forEach(s=>{if(!seen(s.x,s.y))return;const b=bake('blood'+((s.h*4)|0),64,48,32,24,P=>{for(let i=0;i<9;i++){const a=PX.rnd()*6.28,r=PX.rnd()*17;P.fill(oval(Math.cos(a)*r,Math.sin(a)*r*.6,2+PX.rnd()*6,1.4+PX.rnd()*3.6,PX.rnd()),i&1?'#4a0c10':'#330709',.8);}P.fill(oval(-3,-1,5,1.4),'#a33a3a',.3);},{raw:1});ctx.globalAlpha=.8;blit(b,s.x*TS+TS/2,s.y*TS+TS*.7);ctx.globalAlpha=1;});
  TRAPS.forEach(t=>{if(!t.revealed||t.disarmed||!seen(t.x,t.y))return;const b=bakeTrap(t.type),x=t.x*TS+TS/2,y=t.y*TS+TS*.55;blit(b,x,y);if(VIS[t.y][t.x])queueGlows(b,x,y,{},.7+.3*Math.sin(torchPhase*3+t.x));});
  drawCrawlers(F);drawBattleFloor();
  // everything that stands, back to front
  const rows={},add=(y,fn)=>(rows[y]||(rows[y]=[])).push(fn);
  // a frame stands mid-tile, so whoever is in the doorway is in front of it and whoever is north of it is behind
  DOORS.forEach(d=>{if(seen(d.x,d.y)||(d.x2!=null&&seen(d.x2,d.y2)))add(Math.min(d.y,d.y2??d.y)-.4,()=>drawDoor(d));});
  DECOR.forEach(d=>{if(seen(d.x,d.y)&&d.x>=x0-2&&d.x<=x1+2)add(d.y-(d.flat?.3:0),()=>drawProp(d));});
  ITEMS_ON.forEach(i=>{if(VIS[i.y]&&VIS[i.y][i.x])add(i.y-.2,()=>drawItem(i));});
  GHOSTS=GHOSTS.filter(g=>{g.t-=.022*F;if(g.t<=0)return false;if(g.e)add(g.y,()=>drawGhost(g));return true;});
  ENEMIES.forEach(e=>{if(!e.dead&&VIS[e.y]&&VIS[e.y][e.x])add(e.ry,()=>drawEnemy(e));});
  fireRows(add);wallLife(add,x0,x1,y0,y1);
  if(PET)add((PET.ry??PET.y)+.01,drawPet);
  add((G.ry??G.y)+.02,drawPlayer);
  const keys=Object.keys(rows).map(Number).sort((a,b)=>a-b);let ki=0;
  for(let y=y0-1;y<=y1+1;y++){
    if(y>=0&&y<MH)for(let x=x0;x<=x1;x++)if(EXPLORED[y][x]&&MAP[y][x]===T.STAIR)drawStair(x,y);
    if(y>=0&&y<MH)overlapRow(y,x0,x1);
    while(ki<keys.length&&keys[ki]<y+.5){rows[keys[ki]].forEach(f=>f());ki++;}
  }
  // light
  drawLight(X0,Y0,VW,VH,dt||16);
  ctx.setTransform(1,0,0,1,0,0);ctx.globalCompositeOperation='multiply';ctx.drawImage(LM,0,0,LM.width*S/LS,LM.height*S/LS);
  ctx.setTransform(S,0,0,S,Math.round(-X0*S),Math.round(-Y0*S));
  // all that shines
  ctx.globalCompositeOperation='lighter';
  for(const g of GLOWQ){if(g.beam){ctx.globalAlpha=g.a*(.85+.15*Math.sin(torchPhase*2+g.x));const c=stamp(g.col);ctx.drawImage(c,0,0,64,32,g.x-g.w,g.y-g.h,g.w*2,g.h);}else glowAt(g.x,g.y,g.r,g.col,g.a);}
  drawAnims(F);drawParticles(F);drawRings(F);drawMotes(dt);drawAir(F);
  lookAt();drawBattleMarks();
  ctx.globalCompositeOperation='source-over';ctx.globalAlpha=1;
  if(!LOW())drawMist(dt);
  BARS.forEach(b=>{if(b.icon)drawIconAt(b.icon,b.x,b.y,20);else bar(b.x,b.y,b.w,4.6,b.f,b.c);});
  drawPuzzleTop();drawPlanTags();
  drawFloaters(F);
  // screen-wide mood
  ctx.setTransform(1,0,0,1,0,0);ctx.globalAlpha=1;ctx.drawImage(vignette(),0,0,canvas.width,canvas.height);
  drawHPGrade();
  if(critFlash>0){ctx.fillStyle=`rgba(255,235,190,${critFlash*.4})`;ctx.fillRect(0,0,canvas.width,canvas.height);critFlash=Math.max(0,critFlash-.05);}
  const bb=document.getElementById('boss-bar'),bv=ENEMIES.find(e=>!e.dead&&e.boss&&VIS[e.y]&&VIS[e.y][e.x]);
  if(bv){if(bb.style.display!=='block')bb.style.display='block';const n=document.getElementById('bb-name');if(n.textContent!==bv.name)n.textContent=bv.name;{const J=document.getElementById('bb-jars'),n=bv.finalBoss?souls().length:0;if(J.dataset.n!==String(n)){J.dataset.n=n;J.textContent='🏺'.repeat(n);J.title=`${n} soul jars`;}}document.getElementById('bb-fill').style.width=Math.max(0,bv.hp/bv.maxHp*100)+'%';}
  else if(bb.style.display!=='none')bb.style.display='none';
  if(bv&&miniT<=1&&MOBILE&&!document.body.classList.contains('lowbar')){const L=document.getElementById('msg-log'),t=L.offsetTop+L.offsetHeight+4;bb.style.top=t>106?t+'px':'';} // a tall bit of news pushes the name down, not under
  if(--miniT<=0){miniT=8;drawMinimap();}
  if(QUEUED&&!busy){const q=QUEUED;QUEUED=null;if(performance.now()-q.at<160)q.act(q.dx,q.dy);}
  if(WALK&&!busy&&!DLG&&!overlayOpen()&&strideLeft(G)<2)walkTick();
  if(WARM.length)warmCast(timeFor(LOW()?3:5,.15));else carveAhead(timeFor(3,.1));stickTick(performance.now());drawTip(performance.now());
  if(NOW&&Math.abs(camX-tCamX)+Math.abs(camY-tCamY)>.5)placeForecast();
  if(AUTO&&!busy&&!DLG&&!gameOver&&ts>autoNextT){autoNextT=ts+90;autoStep();}
  requestAnimationFrame(render);
}
function drawStair(x,y){
  blit(bakeStairs(),x*TS+TS/2,y*TS+TS/2);
  if(!VIS[y][x])return;const p=.6+.4*Math.sin(torchPhase*2);
  GLOWQ.push({x:x*TS+TS/2,y:y*TS+TS/2,r:44,col:THEME.stair,a:.28*p+.1},{beam:1,x:x*TS+TS/2,y:y*TS+TS*.7,h:96,w:21,col:THEME.stair,a:.2*p+.06});
}
// the slain come apart into drifting ash
function drawGhost(g){
  const e=g.e,[id,opt,sc]=monArt(e),b=bakeCreature(id,'i0',{...opt,s:snap(ART_SCALE)}),x=g.x*TS+TS/2,y=g.y*TS+TS*.86,k=1-g.t,n=14,flip=e.gf??(e.gf=(G.rx??G.x)<g.x);
  ctx.save();ctx.translate(x,y);ctx.scale(flip?-sc:sc,sc);
  for(let i=0;i<n;i++){const d=Math.max(0,k*1.7-(i/n)*.7);if(d>=1)continue;const h=b.c.height/n,H=b.h/n;ctx.globalAlpha=1-d;
    ctx.drawImage(k<.12?whiteOf(b,'#fff2dc'):b.c,0,i*h,b.c.width,h,-b.ox+Math.sin(i*1.7+k*7)*d*13,-b.oy+i*H-d*24,b.w,H+.4);}
  ctx.restore();
  if(R0()<.55)PARTICLES.push({x:x+(R0()-.5)*b.w*.4*sc,y:y-R0()*b.oy*.7*sc,vx:(R0()-.5)*.5,vy:-.6-R0()*.6,life:.9,col:e.col,r:2+R0()*2,k:'mote'});
}
function drawAnims(F){
  const done=[];
  ANIMS=ANIMS.filter(a=>{
    if(a.type!=='proj')return false;
    a.t+=.105*F*Math.max(1,5/Math.max(1,Math.hypot(a.tx-a.x,a.ty-a.y)));const t=Math.min(1,a.t),X=k=>(a.x+(a.tx-a.x)*k)*TS+TS/2,Y=k=>(a.y+(a.ty-a.y)*k)*TS+TS*.36,x=X(t),y=Y(t),an=Math.atan2(a.ty-a.y,a.tx-a.x);
    if(a.col==='#d7d0c0'){ // arrow
      ctx.globalCompositeOperation='source-over';ctx.save();ctx.translate(x,y);ctx.rotate(an);ctx.strokeStyle='#1a1210';ctx.lineWidth=3.4;ctx.beginPath();ctx.moveTo(-22,0);ctx.lineTo(8,0);ctx.stroke();ctx.strokeStyle='#c49a62';ctx.lineWidth=1.8;ctx.stroke();ctx.fillStyle='#e6ebf0';ctx.beginPath();ctx.moveTo(15,0);ctx.lineTo(6,-4);ctx.lineTo(6,4);ctx.fill();ctx.fillStyle='#b8473a';ctx.beginPath();ctx.moveTo(-24,-4);ctx.lineTo(-14,0);ctx.lineTo(-24,4);ctx.lineTo(-20,0);ctx.fill();ctx.restore();ctx.globalCompositeOperation='lighter';
      for(let k=1;k<6;k++)glowAt(X(Math.max(0,t-k*.05)),Y(Math.max(0,t-k*.05)),6-k*.7,'#fff0d0',.3-k*.045);
    }else if(a.col==='#5dade2'){ // lightning
      for(let q=0;q<3;q++){ctx.globalAlpha=q?.55:1;ctx.strokeStyle=q?'#6fc4ff':'#f2fcff';ctx.lineWidth=q?5-q:2;ctx.beginPath();ctx.moveTo(X(0),Y(0));for(let i=1;i<=9;i++)ctx.lineTo(X(t*i/9)+(i<9?(R0()-.5)*20:0),Y(t*i/9)+(i<9?(R0()-.5)*20:0));ctx.stroke();}
      glowAt(x,y,34,'#8fd8ff',.9);
    }else{
      const hot=a.col==='#e67e22';
      for(let k=7;k>=0;k--){const u=Math.max(0,t-k*.042);glowAt(X(u)+(k?(R0()-.5)*k*1.5:0),Y(u)+(k?(R0()-.5)*k*1.5:0),(hot?25:20)-k*2.1,a.col,.75-k*.08);}
      glowAt(x,y,11,'#fffbe8',1);
      if(R0()<.8)PARTICLES.push({x,y,vx:(R0()-.5)*1.3,vy:(R0()-.5)*1.3-(hot?.5:0),life:.5,col:a.col,r:2.4,k:'mote'});
    }
    ctx.globalAlpha=1;
    if(a.t>=1){done.push(a);return false;}return true;
  });
  done.forEach(a=>{flash(a.tx,a.ty,a.col==='#d7d0c0'?'#fff0d0':a.col,3,.6);a.cb&&a.cb();}); // after the list settles, so a reply shot is kept
}
function drawParticles(F){
  PARTICLES=PARTICLES.filter(p=>{
    p.x+=p.vx*F;p.y+=p.vy*F;p.life-=.024*F;if(p.life<=0)return false;
    if(p.k==='spark'){p.vy+=.13*F;p.vx*=.975;ctx.globalAlpha=Math.min(1,p.life*1.5);ctx.strokeStyle=p.col;ctx.lineWidth=p.r*.62*p.life+.4;ctx.beginPath();ctx.moveTo(p.x,p.y);ctx.lineTo(p.x-p.vx*3.4,p.y-p.vy*3.4);ctx.stroke();glowAt(p.x,p.y,p.r*2.2,p.col,p.life*.5);}
    else if(p.k==='puff')glowAt(p.x,p.y,p.r*(1.9-p.life*.6),p.col,p.life*.26);
    else if(p.k==='dust')glowAt(p.x,p.y,p.r*(1.5-p.life),p.col||'#8a7a66',p.life*.16);
    else{p.vx*=.97;p.vy=p.vy*.97-.008;glowAt(p.x,p.y,(p.r||2)*2.4*Math.min(1,p.life*1.3),p.col,Math.min(1,p.life)*.9);}
    return true;});
  if(PARTICLES.length>420)PARTICLES.splice(0,PARTICLES.length-420);
}
function drawRings(F){RINGS=RINGS.filter(r=>{r.t+=.045*F;if(r.t>=1)return false;const e=1-(1-r.t)**3;ctx.globalAlpha=(1-r.t)*.8;ctx.strokeStyle=r.col;ctx.lineWidth=13*(1-r.t)+1;ctx.beginPath();ctx.ellipse(r.x,r.y,r.r*e,r.r*e*.72,0,0,6.29);ctx.stroke();glowAt(r.x,r.y,r.r*(1.1+e*.5),r.col,(1-r.t)*.65);return true;});}
function drawIconAt(tok,x,y,s){const c=iconCanvas(tok);if(c)ctx.drawImage(c,x-s/2,y-s/2,s,s);}
function drawFloaters(F){
  FLOATERS=FLOATERS.filter(f=>{
    f.y+=f.vy*F;f.vy*=Math.pow(.965,F);f.x+=(f.vx||0)*F;f.life-=.0165*F;if(f.life<=0)return false;
    ctx.globalAlpha=Math.min(1,f.life*2);const pop=1+Math.max(0,f.life-.86)*5;
    if(f.die){ // a small d20, landing beside the fighter
      const k=f.size*pop;ctx.drawImage(iconCanvas(f.cls==='crit'?'💥d':f.cls==='fail'?'💥f':'💥n'),f.x-k*.72,f.y-k*.72,k*1.44,k*1.44);
      ctx.font=`700 ${Math.round(k*.62)}px Alegreya,serif`;ctx.textAlign='center';ctx.textBaseline='middle';ctx.lineWidth=4;ctx.strokeStyle='rgba(20,5,8,.85)';ctx.strokeText(f.die,f.x,f.y+1);ctx.fillStyle='#fff3da';ctx.fillText(f.die,f.x,f.y+1);ctx.globalAlpha=1;return true;
    }
    if(f.icon){drawIconAt(f.icon,f.x,f.y,f.size*1.15*pop);ctx.globalAlpha=1;return true;}
    ctx.font=`700 ${Math.round(f.size*pop)}px "Grenze Gotisch",serif`;ctx.textAlign='center';ctx.textBaseline='middle';ctx.lineJoin='round';
    ctx.lineWidth=5;ctx.strokeStyle='rgba(8,3,10,.9)';ctx.strokeText(f.text,f.x,f.y);ctx.fillStyle=f.col;ctx.fillText(f.text,f.x,f.y);
    ctx.globalAlpha=1;return true;});
}
function drawMotes(dt){
  const m=THEME.amb;if(!m)return;const k=TS/26;
  MOTES.forEach((p,i)=>{if(LOW()&&i&1)return;p.y+=m.vy*p.sp*dt*4;p.x+=Math.sin(torchPhase+p.ph)*m.sway*.8;
    if(p.x<camX-40||p.x>camX+VW+40||p.y<camY-40||p.y>camY+VH+40){p.x=camX+R0()*VW;p.y=camY+R0()*VH;} // keep them where they can be seen
    const x=Math.floor(p.x/TS),y=Math.floor(p.y/TS);if(!VIS[y]||!VIS[y][x])return;
    glowAt(p.x,p.y,p.s*m.r*2.3*k,m.col,(m.glow?.5:.3)+.22*Math.sin(torchPhase*1.6+p.ph));});
}
let VIG=null;
function vignette(){if(VIG)return VIG;VIG=newCanvas(256,256);const x=VIG.getContext('2d'),g=x.createRadialGradient(128,128,70,128,128,186);g.addColorStop(0,'rgba(6,2,10,0)');g.addColorStop(1,'rgba(6,2,10,.72)');x.fillStyle=g;x.fillRect(0,0,256,256);return VIG;}
function drawHPGrade(){
  if(!G.maxHp||G.hp<=0)return;const f=G.hp/G.maxHp;if(f>=.5)return;
  const a=.5*(1-f/.5)*(f<.25?.7+.3*Math.sin(torchPhase*4.6):1),w=canvas.width,h=canvas.height,g=ctx.createRadialGradient(w/2,h/2,Math.min(w,h)*.28,w/2,h/2,Math.max(w,h)*.62);
  g.addColorStop(0,'rgba(120,0,0,0)');g.addColorStop(1,`rgba(140,8,12,${a})`);ctx.fillStyle=g;ctx.fillRect(0,0,w,h);
}
function drawMinimap(){
  const s=4,x=minic;x.clearRect(0,0,mini.width,mini.height);
  for(let y=0;y<MH;y++)for(let q=0;q<MW;q++){if(!EXPLORED[y][q])continue;const t=MAP[y][q];
    if(t===T.WALL){if(!isWall(q,y+1)||!isWall(q,y-1)||!isWall(q-1,y)||!isWall(q+1,y)){x.fillStyle='#4a3a2c';x.fillRect(q*s,y*s,s,s);}}
    else{x.fillStyle=t===T.STAIR?THEME.stair:VIS[y][q]?'#c9b68e':'#8a7757';x.fillRect(q*s,y*s,s,s);}}
  DOORS.forEach(d=>{if(seen(d.x,d.y)&&!d.open){x.fillStyle='#7a3f1e';x.fillRect(d.x*s,d.y*s,s,s);if(d.x2!=null)x.fillRect(d.x2*s,d.y2*s,s,s);}});
  const dot=(a,b,r,c)=>{x.fillStyle='#140a0c';x.beginPath();x.arc(a*s+2,b*s+2,r+1.2,0,7);x.fill();x.fillStyle=c;x.beginPath();x.arc(a*s+2,b*s+2,r,0,7);x.fill();};
  ENEMIES.forEach(e=>{if(!e.dead&&VIS[e.y]&&VIS[e.y][e.x])dot(e.x,e.y,e.boss?4.5:3,e.boss?'#ff8a2e':'#d0302f');});
  if(PET&&!PET.downed)dot(PET.x,PET.y,2.6,'#9fc3d8');dot(G.x,G.y,3.6,'#7fe0ff');
}
function hexA(hex,a){return rgba(hex,a);}

// ═══════════════════════════════════════════════════════════════
//  TITLE — a small torch, a long hall, and what waits at the end of it
// ═══════════════════════════════════════════════════════════════
let titleRun=0;
function titleBG(){
  const c=document.getElementById('title-canvas'),x=c.getContext('2d'),run=++titleRun;
  let W,H,D,back,narrow,cx,ls,hero,big,small,shown=0,tph=0,last=0,mx=0,my=0;const lich=creatureFigure('lich',{phase:1}),cls=['fighter','wizard','ranger','paladin'][R0()*4|0],cold=[125,255,176],warmth=[255,154,72];
  const embers=[...Array(70)].map(()=>({x:R0(),y:R0(),v:.0004+R0()*.0011,s:.8+R0()*2.6,p:R0()*9}));
  const fogs=[...Array(9)].map((_,i)=>({x:R0(),y:.72+R0()*.3,r:.25+R0()*.3,v:(R0()-.5)*.00016,p:i}));
  function rs(){
    D=Math.min(1.75,window.devicePixelRatio||1);W=innerWidth;H=innerHeight;c.width=W*D;c.height=H*D;narrow=W<820||W<H;
    cx=narrow?W*.5:W*.7;ls=narrow?Math.min(H*.0043,W*.0074):Math.min(H*.0066,W*.0052);
    hero=hero||heroFigure({race:'human',cls,sex:R0()<.5?'f':'m',weapon:CLASS_KIT[cls]});big=Math.min(4.5,ls*D);small=ls*D*.36;
    back=newCanvas(W*D,H*D);const b=back.getContext('2d');b.scale(D,D);
    b.fillStyle='#07060c';b.fillRect(0,0,W,H);
    const hy=H*(narrow?.4:.52),glow=b.createRadialGradient(cx,hy,0,cx,hy,H*.75);glow.addColorStop(0,'#4d8f78');glow.addColorStop(.3,'#26504e');glow.addColorStop(.65,'#141f31');glow.addColorStop(1,'#08070f');b.fillStyle=glow;b.fillRect(0,0,W,H);
    // pointed arches marching toward the light, far to near
    const arch=(w,h,y)=>{const p=new Path2D();p.moveTo(cx-w,y);p.lineTo(cx-w,y-h*.52);p.quadraticCurveTo(cx-w,y-h*.86,cx,y-h);p.quadraticCurveTo(cx+w,y-h*.86,cx+w,y-h*.52);p.lineTo(cx+w,y);return p;};
    const N=6;for(let i=0;i<N;i++){
      const t=i/(N-1),w=H*(.2+t*t*.62),h=H*(.62+t*t*.95),y=hy+H*(.24+t*.36),o=arch(w,h,y),col=mix('#3f7468','#0b0913',Math.pow(t,.55));
      const p=new Path2D();p.rect(-9999,-9999,19999,19999);p.addPath(o);b.fillStyle=col;b.globalAlpha=.94;b.fill(p,'evenodd');b.globalAlpha=1;
      b.strokeStyle=mix(col,'#a9f0cf',.34*(1-t*.6));b.lineWidth=1.5+t*4;b.stroke(o);b.strokeStyle=mix(col,'#050308',.6);b.lineWidth=2+t*8;b.stroke(arch(w+5+t*14,h+7+t*18,y));
      for(const s of[-1,1])for(let k=0;k<3;k++){b.strokeStyle=k?mix(col,'#050308',.45):mix(col,'#9fe0c4',.16);b.lineWidth=1+t*3;b.beginPath();b.moveTo(cx+s*(w+12+t*30+k*(8+t*20)),y);b.lineTo(cx+s*(w+12+t*30+k*(8+t*20)),y-h*.56);b.stroke();}
    }
    // the floor: long flagstones running to the vanishing point
    const fy=hy+H*.2,fl=b.createLinearGradient(0,fy,0,H);fl.addColorStop(0,'#28504a');fl.addColorStop(.35,'#121a26');fl.addColorStop(1,'#050409');b.fillStyle=fl;b.fillRect(0,fy,W,H-fy);
    b.strokeStyle='#04030a';for(let i=-14;i<=14;i++){b.globalAlpha=.55;b.lineWidth=1.6;b.beginPath();b.moveTo(cx+i*H*.028,fy);b.lineTo(cx+i*H*.24,H+20);b.stroke();}
    for(let i=0;i<9;i++){const y=fy+(H-fy)*Math.pow(i/9,2);b.globalAlpha=.5;b.lineWidth=1+i*.35;b.beginPath();b.moveTo(0,y);b.lineTo(W,y);b.stroke();}b.globalAlpha=1;
    // brushwork
    const n=newCanvas(512,512),nx=n.getContext('2d'),im=nx.createImageData(512,512);for(let i=0;i<262144;i++){const X=i&511,Y=i>>9,v=NOISE.s(X+Y,(Y-X)*.5)*255;im.data[i*4]=im.data[i*4+1]=im.data[i*4+2]=v;im.data[i*4+3]=255;}nx.putImageData(im,0,0);
    b.globalCompositeOperation='overlay';b.globalAlpha=.42;b.fillStyle=b.createPattern(n,'repeat');b.save();b.scale(1.5,1.5);b.fillRect(0,0,W,H);b.restore();b.globalCompositeOperation='source-over';b.globalAlpha=1;
  }
  rs();if(!titleBG.bound){titleBG.bound=1;addEventListener('resize',()=>titleBG.rs&&titleBG.rs());addEventListener('pointermove',e=>{titleBG.mx=e.clientX/innerWidth-.5;titleBG.my=e.clientY/innerHeight-.5;});}
  titleBG.rs=rs;
  const G2=(X,Y,r,col,a)=>{x.globalAlpha=Math.max(0,Math.min(1,a));x.drawImage(stamp(col),X-r,Y-r,r*2,r*2);};
  // the two of them are painted while the hall is already on screen, then step out of the dark
  const ready=()=>{const t=performance.now();for(const [q,s,f] of[[lich,big,cold],[hero,small,warmth]]){let j=job(q,s,f);while(!j.parts){if(j.step())break;if(performance.now()-t>timeFor(9,.5))return false;}}return true;};
  const live=(q,s,f,X,Y,k,t,L,glow)=>{const at=q.rig({...q.move.idle(t),t}),p=puppetOf(q,s,f);x.save();x.translate(X,Y);x.scale(k,k);x.globalAlpha=shown;x.globalCompositeOperation='source-over';drawParts(x,p,at,L);x.restore();x.globalCompositeOperation='lighter';partGlows(p,at,g=>G2(X+g.x*k,Y+g.y*k,g.r*k*(1+.06*Math.sin(tph*5+g.x))*glow,g.col,g.a*shown*.85));};
  const still=matchMedia('(prefers-reduced-motion: reduce)').matches;
  function loop(ts){
    if(run!==titleRun||document.getElementById('s-title').style.display==='none')return;
    const dt=Math.min(50,ts-last||16);last=ts;if(!still)tph+=dt*.001;
    mx+=((titleBG.mx||0)-mx)*.04;my+=((titleBG.my||0)-my)*.04;
    x.setTransform(D,0,0,D,0,0);x.globalCompositeOperation='source-over';x.globalAlpha=1;
    x.drawImage(back,-W*.015-mx*12,-H*.015-my*8,W*1.03,H*1.03);
    const ly=H*(narrow?.54:.9)+Math.sin(tph*.8)*H*.006,lx=cx-mx*26;
    x.globalCompositeOperation='lighter';G2(lx,ly-60*ls,95*ls,'#4fd89a',.3+.05*Math.sin(tph*1.7));
    if(ready()){titleBG.done=1;shown=Math.min(1,shown+dt/700);}if(shown)live(lich,big,cold,lx,ly,ls,tph*1.3,[.1,.1,.75+.1*Math.sin(tph*1.7),.1],1);
    // the hero, very small
    const hx=lx-(narrow?W*.34:Math.max(ls*82,W*.17)),hy=H*(narrow?.47:.93),hs=ls*.36,fk=1+.08*Math.sin(tph*9)+.05*Math.sin(tph*23);
    G2(hx+8*hs,hy-30*hs,85*hs*fk,'#ff9a48',.62);G2(hx,hy,60*hs,'#ff9a48',.4);
    if(shown)live(hero,small,warmth,hx,hy,hs,tph*1.6,[.7*fk,0,.2,.1],1.3);x.globalCompositeOperation='lighter';
    fogs.forEach(f=>{f.x+=f.v*dt;if(f.x<-.4)f.x=1.4;if(f.x>1.4)f.x=-.4;const r=f.r*W;x.globalAlpha=.11;x.drawImage(stamp('#6fb0a4'),f.x*W-r,f.y*H-r*.28+Math.sin(tph*.4+f.p)*8,r*2,r*.56);});
    embers.forEach(e=>{e.y-=e.v*dt*.09;e.x+=Math.sin(tph+e.p)*.00016;if(e.y<-.02){e.y=1.02;e.x=R0();}G2(e.x*W-mx*30*e.s,e.y*H,e.s*2.6,e.p>5?'#7dffb8':'#ffae5a',.4+.35*Math.sin(tph*2+e.p));});
    x.globalCompositeOperation='source-over';x.globalAlpha=1;
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
}
