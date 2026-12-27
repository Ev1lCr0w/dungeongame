"use strict";
// ═══════════════════════════════════════════════════════════════
//  PUPPET — figures are painted once, in parts, and moved on every frame.
//  A figure is {box, key, rig(pose) → where each part is, paint(board, places), move, light}.
//  Units: feet at (0,0), a human stands about 68 tall, facing right.
// ═══════════════════════════════════════════════════════════════
const lerp=(a,b,t)=>a+(b-a)*t,smooth=t=>t<=0?0:t>=1?1:t*t*(3-2*t);
const mixN=(a,b,t)=>Array.isArray(a)?a.map((v,i)=>v+(b[i]-v)*t):a+(b-a)*t;
const mixPose=(a,b,t)=>{const o={};for(const k in a)o[k]=typeof a[k]==='number'||Array.isArray(a[k])?mixN(a[k],b[k]===undefined?a[k]:b[k],t):a[k];return o;};
const spin=(x,y,a)=>[x*Math.cos(a)-y*Math.sin(a),x*Math.sin(a)+y*Math.cos(a)];
function reach(a,b,l1,l2,s){ // elbow or knee between two points; the far end is pulled in if out of reach
  let dx=b[0]-a[0],dy=b[1]-a[1],d=Math.hypot(dx,dy)||1e-6;const mx=(l1+l2)*.995,mn=Math.abs(l1-l2)+.5,q=d>mx?mx:d<mn?mn:d;dx*=q/d;dy*=q/d;d=q;
  const c=Math.max(-1,Math.min(1,(l1*l1+d*d-l2*l2)/(2*l1*d))),t=Math.atan2(dy,dx)+s*Math.acos(c);
  return {j:[a[0]+Math.cos(t)*l1,a[1]+Math.sin(t)*l1],e:[a[0]+dx,a[1]+dy]};
}
const along=(a,b)=>Math.atan2(b[1]-a[1],b[0]-a[0])-Math.PI/2; // the turn that points +y from a to b

// ── painted parts, kept by figure and size ──
const PUPPETS=new Map();
const fireNow=()=>(typeof B!=='undefined'?hexRGB(B.fire):[255,154,60]).map(v=>Math.min(255,v*1.08));
// a figure is painted in short steps, so one can be got ready behind the scenes without a stutter
const JOBS=new Map();
const hashOf=t=>{let h=7;for(const ch of t)h=(h*31+ch.charCodeAt(0))|0;return h;};
const snap=s=>Math.max(1,Math.ceil(s*4-.01)/4);
function job(D,s,fire){
  s=snap(s);const k=D.key+'@'+s.toFixed(2)+'|'+fire,p=PUPPETS.get(k);if(p)return p;
  let j=JOBS.get(k);if(j)return j;
  const [w,h,ox,oy]=D.box,o={...D.light,fire};let P=null,form=null,i=0;const parts=[];
  j={D,s,k,step(){ // → true once finished
    if(!P){P=new Sculpt(w,h,ox,oy,s);if(D.of)P.grain=[(D.of.box[2]-ox)*s,(D.of.box[3]-oy)*s];P.seed=hashOf(D.seed||D.key);P.cuts=[];P.queue=[];D.paint(P,D.rig(D.rest));j.q=P.queue;P.queue=null;return false;}
    if(j.q.length){P.lay(...j.q.shift());return false;}
    if(!form){form=P.outline(o);return false;}
    if(i<P.cuts.length){parts.push(P.light(P.cuts[i],form,o));P.cuts[i++]={};if(i<P.cuts.length)return false;}
    JOBS.delete(k);PUPPETS.set(k,j.done={D,s,parts});if(PUPPETS.size>30)PUPPETS.delete(PUPPETS.keys().next().value);return true;}};
  JOBS.set(k,j);return j;
}
function puppetOf(D,s=ART_SCALE,fire=fireNow()){
  const j=job(D,s,fire);if(j.parts){const k=j.k||(j.k=D.key+'@'+j.s.toFixed(2)+'|'+fire);PUPPETS.delete(k);PUPPETS.set(k,j);return j;}
  while(!j.step());return j.done;
}
const forget=D=>{for(const [k,p] of PUPPETS)if(p.D===D&&(D.key.startsWith('relief')||p.s!==snap(ART_SCALE)))PUPPETS.delete(k);};
const readyPuppet=(D,s=ART_SCALE,fire=fireNow())=>!!job(D,s,fire).parts;
// How long to paint in one frame. A slow device draws few frames, so a fixed few milliseconds in each would
// leave it idle most of the time: give it `part` of the frame instead. On a fast one, `ms` is all it takes.
let GAP=16; // milliseconds from one frame to the next, smoothed (measured in ahead.js)
const timeFor=(ms,part)=>Math.max(ms,Math.min(70,GAP*part));
// paint what is coming a few milliseconds at a time
let WARM=[];
function warm(D,s=ART_SCALE,first){if(!D)return;const f=fireNow();if(WARM.some(w=>w[0]===D&&w[1]===s)||readyPuppet(D,s,f))return;WARM[first?'unshift':'push']([D,s,f]);}
function warmCast(ms=5){
  const t=performance.now();while(WARM.length){const j=job(...WARM[0]);if(j.parts||j.step())WARM.shift();if(performance.now()-t>ms)return;}
}
// draw at the context's origin. at: places from rig(). L: torchlight [right,left,behind,before] or null
function drawParts(g,p,at,L,white){
  for(const q of p.parts){
    const f=at[q.name];if(!f)continue;const a=(f[2]||0)-q.f0[2];
    g.save();g.translate(f[0],f[1]);if(a)g.rotate(a);if(f[3]!==undefined||f[4]!==undefined){ // stretch, measured in the part's own space
      const r=q.f0[2];g.rotate(r);g.scale(f[3]??1,f[4]??1);g.rotate(-r);}
    g.translate(-q.f0[0],-q.f0[1]);if(f.a!==undefined)g.globalAlpha*=f.a;
    const lay=c=>{
      if(!f.warp){g.drawImage(c,q.x,q.y,q.w,q.h);return;}
      // cloth: narrow bands, each slid and widened by how far down it hangs
      const H=4,top=q.f0[1],ky=c.height/q.h,len=f.len||q.y+q.h-top;
      let [d0,w0,v0]=f.warp(Math.max(0,(q.y-top)/len));
      for(let y=0;y<q.h;y+=H){const h=Math.min(H,q.h-y),[d1,w1,v1]=f.warp(Math.max(0,(q.y+y+h-top)/len)),wd=(w0+w1)/2,k=(d1-d0)/h,hh=Math.min(q.h-y,h+.9),yy=q.y+y+((v0||0)+(v1||0))/2;
        g.save();g.transform(wd,0,k,1,q.f0[0]*(1-wd)+d0-k*yy,0);g.drawImage(c,0,y*ky,c.width,hh*ky,q.x,yy,q.w,hh);g.restore();d0=d1;w0=w1;v0=v1;}
    };
    if(white){lay(whiteOf(q,white));g.restore();continue;}
    lay(q.c);
    if(L){ // the flame stays put while the part turns under it
      const c=Math.cos(a),s=Math.sin(a),l=[0,0,0,L[3]],add=(k,x,y)=>{if(k<.02)return;const X=x*c+y*s,Y=y*c-x*s;if(X>0)l[0]+=k*X;else l[1]-=k*X;if(Y<0)l[2]-=k*Y;else l[3]+=k*Y*.6;};
      add(L[0],1,0);add(L[1],-1,0);add(L[2],0,-1);
      const ga=g.globalAlpha;g.globalCompositeOperation='lighter';
      if(f.warp){const i=l.indexOf(Math.max(...l));if(l[i]>.05){g.globalAlpha=ga*Math.min(1,l[i]);lay(q.lit[i]);}}
      else for(let i=0;i<4;i++)if(l[i]>.05){g.globalAlpha=ga*Math.min(1,l[i]);g.drawImage(q.lit[i],q.x,q.y,q.w,q.h);}
    }
    g.restore();
  }
}
// where each part's glows have got to, in figure space
function partGlows(p,at,fn){
  for(const q of p.parts){if(!q.glows.length)continue;const f=at[q.name];if(!f)continue;const a=(f[2]||0)-q.f0[2];
    for(const g of q.glows){let x=g.x-q.f0[0],y=g.y-q.f0[1];if(f.warp){const w=f.warp(Math.max(0,y/(f.len||40)));x=x*w[1]+w[0];}const v=spin(x,y,a);fn({...g,x:f[0]+v[0],y:f[1]+v[1],a:g.a*(f.a??1)});}}
}
// a still of a figure, shaped like anything bake() returns, for portraits, icons and the title
function stillOf(D,pose=D.rest,name='rest',s=ART_SCALE){
  const k='still|'+D.key+'|'+name+'@'+s.toFixed(2);let b=BAKED.get(k);if(b){BAKED.delete(k);BAKED.set(k,b);return b;}
  const p=puppetOf(D,s),[w,h,ox,oy]=D.box,at=D.rig(pose),c=newCanvas(Math.ceil(w*s),Math.ceil(h*s)),g=c.getContext('2d'),glows=[];
  g.scale(s,s);g.translate(ox,oy);drawParts(g,p,at,null);partGlows(p,at,q=>glows.push(q));
  b={c,ox,oy,s,w,h,glows,cast:1};if(snap(s)!==snap(ART_SCALE))forget(D);BAKED.set(k,b);if(BAKED.size>560)BAKED.delete(BAKED.keys().next().value);return b;
}

// ── STRIDE, SWING AND WEIGHT ── kept beside the game, never in the save
const STAGE=new WeakMap();
function stageOf(o){let s=STAGE.get(o);if(!s)STAGE.set(o,s={ph:0,av:-1,hit:null,l:[0,0,0,0],x:null,y:null,v:0,fl:0,fv:0,mode:'idle',mix:1,from:null,pose:null,fc:0,idle:R0()*9});return s;}
const ATK_LEN=26;
// o: the hero or a foe; D: its figure; F: this frame's length → {at, dx, dy}
function perform(o,D,F,q={}){
  const s=stageOf(o),x=o.rx??o.x,y=o.ry??o.y,hit=o.lunge||o.swing||null,M=D.move;
  let sp=0;if(s.x!==null){const d=Math.hypot(x-s.x,y-s.y);if(d<1.5){s.ph+=Math.min(d*(M.pace||.62),.058*F*(M.pace||.62)/.62);sp=d/Math.max(.2,F);}}s.x=x;s.y=y;
  s.go=s.go===undefined?0:s.go+(Math.min(1,sp*14)-s.go)*Math.min(1,.4*F);
  if(hit&&hit!==s.hit&&!(s.av>=0&&s.av<.3)){s.av=0;s.dx=hit.dx;s.dy=hit.dy;}s.hit=hit;
  if(s.av>=0){s.av+=F/(M.len||ATK_LEN)*(s.av<.38?2.1:s.av<.62?1.05:.9);if(s.av>=1)s.av=-1;}
  s.idle+=.05*F*(q.asleep?.45:.8);
  const mode=q.asleep?'sleep':s.av>=0?'atk':q.fly&&M.fly?'fly':s.go>.12&&!q.still?'walk':'idle';
  if(mode!==s.mode){s.from=s.pose;s.mode=mode;s.mix=0;s.rate=mode==='atk'?1/5:1/9;}
  if(mode==='fly')s.wing=(s.wing||0)+F/36;
  let p=mode==='atk'?M.atk(s.av):mode==='walk'?M.walk(s.ph):mode==='fly'?M.fly(s.wing):mode==='sleep'&&M.sleep?M.sleep(s.idle):M.idle(s.idle);
  if(s.mix<1&&s.from){s.mix=Math.min(1,s.mix+F*s.rate);p=mixPose(s.from,p,smooth(s.mix));}
  s.pose=p;p={...p};
  // cloth and loose things lag behind, swing past and settle
  const want=p.fl+(mode==='walk'?s.go*2.5:0);s.fv+=((want-s.fl)*.075-s.fv*.2)*F;s.fl+=s.fv*F;s.fl=Math.max(-9,Math.min(13,s.fl));p.fl=s.fl;p.t=torchPhase+s.idle;
  // a blow landing rocks the body back
  const hurt=o.flash>0?o.flash:o.hitT>0?Math.min(1,o.hitT):0;s.fc+=((hurt>s.fc?hurt:0)-s.fc)*Math.min(1,(hurt>s.fc?.6:.14)*F);p.hurt=s.fc;
  const k=s.av<0?0:s.av<.3?-.18*Math.sin(s.av/.3*Math.PI):Math.sin(Math.min(1,(s.av-.3)/.7)*Math.PI);
  return {at:D.rig(p),dx:(s.dx||0)*k*(M.lunge??13),dy:(s.dy||0)*k*(M.lunge??13)*.85,pose:p};
}
// along the very tiles it stepped on, at an even pace matched to how fast the steps come
const PACE=.14;
function stride(o,F){
  const s=stageOf(o);if(o.rx===undefined||o.rx===null||(o.rx===o.x&&o.ry===o.y&&s.way&&s.way.length)){o.rx=o.x;o.ry=o.y;s.way=[];}
  if(!s.way||s.tx===undefined){s.way=o.rx===o.x&&o.ry===o.y?[]:[[o.x,o.y]];s.tx=o.x;s.ty=o.y;s.tm=0;s.v=0;}
  if(o.x!==s.tx||o.y!==s.ty){
    const now=performance.now(),gap=(now-s.tm)/16.7;s.pace=gap>5&&gap<26?Math.max(.05,.98/gap):PACE;s.tm=now;
    if(Math.abs(o.x-s.tx)+Math.abs(o.y-s.ty)>4){o.rx=o.x;o.ry=o.y;s.way=[];s.v=0;}else if(o.rx!==o.x||o.ry!==o.y)s.way.push([o.x,o.y]);s.tx=o.x;s.ty=o.y;}
  if(!s.way.length){s.v*=Math.pow(.6,F);return;}
  let left=0,x=o.rx,y=o.ry;for(const [a,b] of s.way){left+=Math.hypot(a-x,b-y);x=a;y=b;}
  s.v+=((s.pace||PACE)*Math.max(1,left/1.25)-s.v)*Math.min(1,.4*F);let st=Math.min(left,s.v*F);
  while(st>1e-6&&s.way.length){const [a,b]=s.way[0],d=Math.hypot(a-o.rx,b-o.ry);if(d<=st+1e-6){o.rx=a;o.ry=b;st-=d;s.way.shift();}else{o.rx+=(a-o.rx)/d*st;o.ry+=(b-o.ry)/d*st;st=0;}}
}
const strideLeft=o=>{const s=STAGE.get(o);return s&&s.way?s.way.length:0;};
// turning round takes a moment, and so does falling over: → {flip, sx, rot}
function bearing(o,left,down,F){
  const s=stageOf(o),t=left?-1:1;if(s.turn===undefined){s.turn=t;s.lie=down?1:0;}
  s.turn+=Math.max(-.3*F,Math.min(.3*F,t-s.turn));s.lie+=((down?1:0)-s.lie)*Math.min(1,.2*F);
  return {flip:s.turn<0,sx:Math.max(.22,Math.abs(s.turn)),rot:s.lie>.01?(left?1:-1)*1.38*s.lie:0};
}
const clearLine=(ax,ay,bx,by)=>{const n=Math.ceil(Math.hypot(bx-ax,by-ay)*2);for(let i=1;i<n;i++)if(lightStop(Math.floor(ax+(bx-ax)*i/n),Math.floor(ay+(by-ay)*i/n)))return false;return true;};
// how much flame falls on a figure from each side: [right, left, behind, before]
function torchOn(o,own,F){
  const s=stageOf(o),x=(o.rx??o.x)+.5,y=(o.ry??o.y)+.62,L=[0,0,0,0];
  const add=(lx,ly,r,k)=>{const dx=lx-x,dy=ly-y,d=Math.hypot(dx,dy);if(d>=r||k<.02||!clearLine(x,y,lx,ly))return;const a=k*Math.pow(1-d/r,.9)*1.35,u=dx/(d+.3),v=dy/(d+.3);L[0]+=a*Math.max(0,u);L[1]+=a*Math.max(0,-u);L[2]+=a*Math.max(0,-v);L[3]+=a*Math.max(0,v);};
  LAMPS.forEach(l=>{if(l.on>.02)add(l.x,l.y,l.r*1.15,l.k*l.on);});
  DECOR.forEach(d=>{const l=d.light&&DL.get(d);if(l&&l.on>.02)add(l.x,l.y,l.r*1.15,l.k*l.on);});
  FLASHES.forEach(f=>add(f.x,f.y,f.r*1.2,f.t/f.m*1.4));
  ANIMS.forEach(a=>{if(a.type==='proj')add(a.x+(a.tx-a.x)*a.t+.5,a.y+(a.ty-a.y)*a.t+.5,4,1.1);});
  if(!own)add((G.rx??G.x)+.5,(G.ry??G.y)+.6,8,G.hp>0?.6:.2);
  const e=Math.min(1,.16*F);for(let i=0;i<4;i++)s.l[i]+=(Math.min(.85,L[i])-s.l[i])*e;return s.l;
}
let SOLO=null; // one spare board, for figures that are see-through, struck white or asleep
// the living figure in the world: x,y at its feet; o as blit() takes it
function drawFigure(D,at,x,y,o,L){
  const p=puppetOf(D,ART_SCALE*Math.max(1,o.s||1)),f=o.flip,fk=1+Math.sin(torchPhase*2.1)*.05+Math.sin(torchPhase*5.3)*.04,l=L&&!LOW()&&!o.white?[f?L[1]:L[0],f?L[0]:L[1],L[2],L[3]].map(v=>v*fk):null;
  const s=o.s||1,a=o.a??1,whole=a<1;
  ctx.save();ctx.imageSmoothingQuality='low';ctx.translate(x,y);if(o.rot)ctx.rotate(o.rot);ctx.scale((f?-1:1)*s*(o.sx||1),s*(o.sy||1));
  if(whole){const [w,h,ox,oy]=D.box,k=p.s,W=Math.ceil(w*k),H=Math.ceil(h*k);if(!SOLO)SOLO=newCanvas(W,H);if(SOLO.width<W||SOLO.height<H){SOLO.width=Math.max(W,SOLO.width);SOLO.height=Math.max(H,SOLO.height);}
    const g=SOLO.getContext('2d');g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,SOLO.width,SOLO.height);g.setTransform(k,0,0,k,ox*k,oy*k);drawParts(g,p,at,l,o.white);ctx.globalAlpha*=a;ctx.drawImage(SOLO,0,0,W,H,-ox,-oy,W/k,H/k);}
  else drawParts(ctx,p,at,l,o.white);
  ctx.restore();return p;
}
function figureGlows(p,at,x,y,o,k=1){const s=o.s||1,f=o.flip?-1:1;partGlows(p,at,g=>GLOWQ.push({x:x+g.x*s*f,y:y+g.y*s*(o.sy||1),r:g.r*s,col:g.col,a:g.a*k*(g.halo?1:.42)}));}
