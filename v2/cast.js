"use strict";
// ═══════════════════════════════════════════════════════════════
//  CAST — the figures of SCULPT: jointed, armoured, with faces and fingers.
//  Units: feet at (0,0), a human stands about 67 tall, facing right.
//  A sample so far: the human fighter, the skeleton and the orc.
// ═══════════════════════════════════════════════════════════════
const lerp=(a,b,t)=>a+(b-a)*t,mixN=(a,b,t)=>Array.isArray(a)?a.map((v,i)=>lerp(v,b[i],t)):lerp(a,b,t);
const smooth=t=>t*t*(3-2*t);
// ── MOVEMENT ── every pose is the same few numbers, so any two can be blended
// hip, lean, head; fN fF: ankles [x,y,toe]; hN hF: hands; wa: weapon angle, 0 is up; fl: cloth trailing
const mixPose=(a,b,t)=>{const o={};for(const k in a)o[k]=mixN(a[k],b[k]===undefined?a[k]:b[k],t);return o;};
const WALK_N=12,ATK_N=9;
function gait(u,st,lift){ // one foot around its loop: planted going back, lifted coming forward
  u=((u%1)+1)%1;
  if(u<.56){const t=u/.56;return [st*(1-2*t),0,t<.16?-.34*(1-t/.16):t>.62?.62*((t-.62)/.38):0];}
  const t=(u-.56)/.44,e=smooth(t);return [st*(2*e-1),-lift*Math.sin(Math.PI*Math.min(1,t*1.08)),lerp(.72,-.34,Math.min(1,t*1.25))];
}
function poseFor(M,name){ // M: a move set {idle,walk,atk:[[t,pose]…]}
  const k=name[0],i=+name.slice(1);
  if(k==='w'){
    const u=i/WALK_N,w=M.walk,b=M.idle,a=Math.cos(u*2*Math.PI),n=gait(u,w.st,w.lift),f=gait(u+.5,w.st,w.lift),bob=Math.cos(u*4*Math.PI);
    return {...b,hip:[b.hip[0]+w.fwd,b.hip[1]+w.dip+bob*w.bob],lean:b.lean+w.lean,head:b.head-w.lean*.6,
      fN:[n[0]+b.fN[0]*.5,n[1],n[2]],fF:[f[0]+b.fF[0]*.5,f[1],f[2]],
      hN:[b.hN[0]-a*w.arm+w.fwd,b.hN[1]-Math.abs(a)*w.arm*.18],hF:[b.hF[0]+a*w.arm*w.far+w.fwd,b.hF[1]-Math.abs(a)*w.arm*.12],
      wa:b.wa+a*w.sway,fl:w.fl+Math.sin(u*4*Math.PI)*.8,tw:a};
  }
  if(k==='a'){
    const t=i/(ATK_N-1),K=M.atk;let j=0;while(j<K.length-2&&t>K[j+1][0])j++;
    const q=(t-K[j][0])/(K[j+1][0]-K[j][0]);return mixPose({...M.idle,...K[j][1]},{...M.idle,...K[j+1][1]},smooth(Math.max(0,Math.min(1,q))));
  }
  const br=[0,.55,1,.55][i&3],b=M.idle;return {...b,br,hip:[b.hip[0],b.hip[1]+br*.35],hN:[b.hN[0],b.hN[1]-br*.5],hF:[b.hF[0],b.hF[1]-br*.6],fl:b.fl+br*.5};
}
const rot=(x,y,a)=>[x*Math.cos(a)-y*Math.sin(a),x*Math.sin(a)+y*Math.cos(a)];
function reach(a,b,l1,l2,s){ // elbow or knee between two points; the far end is pulled in if out of reach
  let dx=b[0]-a[0],dy=b[1]-a[1],d=Math.hypot(dx,dy)||1e-6;const mx=(l1+l2)*.995;if(d>mx){dx*=mx/d;dy*=mx/d;d=mx;}
  const c=Math.max(-1,Math.min(1,(l1*l1+d*d-l2*l2)/(2*l1*d))),t=Math.atan2(dy,dx)+s*Math.acos(c);
  return {j:[a[0]+Math.cos(t)*l1,a[1]+Math.sin(t)*l1],e:[a[0]+dx,a[1]+dy]};
}

// ── SMALL PARTS ──
const rivet=(P,x,y,c='#d9b765',r=.55)=>P.part(S_.oval(x,y,r),c,MAT.gold,{r:.6,sh:.5,edge:.6});
// a fist closed round a haft that runs along y; the hand sits on the side away from the reader's thumb
function fist(P,c,mat,o={}){
  const w=o.w||1,k=o.knuckle;
  for(let i=0;i<4;i++){const y=(-2.7+i*1.75)*w,x=(i===0?.1:i===3?-.25:.25)*w;
    P.part(S_.limb([(-2.5+x)*w,y-.1,1.02*w],[(.2+x)*w,y-.25,1.1*w],[(2.1+x)*w,y+.25,.82*w]),c,mat,{r:.95*w,sh:.7,edge:.75});
    if(k)P.part(S_.blob([-2.9*w+x,y-.95*w],[-.9*w+x,y-1.1*w],[-.7*w+x,y+.7*w],[-2.9*w+x,y+.8*w]),k,MAT.steel,{r:.7,sh:.4,edge:.7});}
  P.part(S_.limb([-2.9*w,-3.2*w,1.15*w],[-1.1*w,-4.3*w,1.05*w],[1.5*w,-4.1*w,.8*w]),c,mat,{r:1,sh:.7,edge:.7});
}
const RUST='#7d5139';

// ── WEAPONS: grip at the origin, business end toward −y ──
const ARMS={
  longsword(P){
    const L=-39,c='#c3ccd6';
    P.part(S_.poly([-2.5,-6],[-2,L+7],[0,L],[2,L+7],[2.5,-6]),c,MAT.steel,{r:.5,flat:[0,-.2],sh:1,edge:.2});
    P.part(S_.poly([-2.5,-6],[-2,L+7],[0,L],[.15,-6]),c,MAT.steel,{r:.5,flat:[-.75,-.25],sh:0,edge:0});
    P.part(S_.poly([2.5,-6],[2,L+7],[0,L],[0,-6]),mix(c,'#8b97a6',.25),MAT.steel,{r:.5,flat:[.8,.28],sh:0,edge:0});
    P.carve(S_.tube(1.1,[0,-7],[0,-26]),.55,{ao:.35});
    P.part(S_.limb([0,-5,1.15],[0,1.5,1.35],[0,6,1.05]),'#54301f',MAT.leather,{r:1.1});P.carve(grooves(.45,[0,1,2,3,4,5].map(i=>[[-1.6,-3.6+i*1.7],[1.6,-4.4+i*1.7]])),.5);
    P.part(S_.blob([-7.6,-7.4],[-6.6,-5],[-2,-5],[0,-4.2],[2,-5],[6.6,-5],[7.6,-7.4],[6.2,-7.6],[1.8,-6.9],[0,-8.4],[-1.8,-6.9],[-6.2,-7.6]),'#c8983c',MAT.gold,{r:1.1});
    P.part(S_.oval(0,-6,1.25,1.35),'#8c1f2a',MAT.wet,{r:1,sh:.4});P.part(S_.oval(0,7.4,1.95),'#c8983c',MAT.gold,{r:1.6});P.part(S_.oval(0,7.4,.8),'#8c1f2a',MAT.wet,{r:.7,sh:.3});
  },
  oldsword(P){ // long in the grave: notched, eaten and brown at the edges
    const c='#a7a6a2',L=[[-2.4,-6],[-2.6,-14],[-1.9,-17],[-2.4,-20],[-2.2,-28],[-1.2,-30],[-1.8,-32],[-.6,-38]],R=[[2.4,-6],[2.5,-11],[1.7,-13],[2.4,-16],[2.1,-24],[1.3,-26],[1.9,-28],[1.4,-33],[-.6,-38]];
    P.part(S_.poly(...L,[0,-34],[0,-6]),c,MAT.iron,{r:.5,flat:[-.6,-.2],sh:1});P.part(S_.poly(...R,[0,-34],[0,-6]),mix(c,'#5b5752',.3),MAT.iron,{r:.5,flat:[.7,.2],sh:0});
    for(const [x,y,r] of[[-1,-11,2],[1,-19,2.4],[-.6,-27,2],[.4,-35,1.6]])P.tint(S_.oval(x,y,r,r*1.5),RUST,.62,1.1);
    P.part(S_.limb([0,-5,1],[0,6,1]),'#3d2a20',MAT.leather,{r:1});for(let i=0;i<5;i++)P.carve(S_.tube(.5,[-1.5,-3.4+i*1.9],[1.5,-4.2+i*1.9]),.5);
    P.part(S_.blob([-6.4,-7],[-5.6,-4.8],[0,-4.6],[5.2,-5.6],[6.6,-6.4],[4.6,-7.4],[0,-7.2]),'#6d5b43',MAT.iron,{r:1});P.part(S_.oval(0,6.8,1.6),'#6d5b43',MAT.iron,{r:1.3});
  },
  greataxe(P){
    P.part(S_.limb([0,25,1.5],[.3,2,1.55],[0,-37,1.45]),'#5d3f28',MAT.wood,{r:1.3});P.carve(grooves(.35,[0,1,2,3,4,5,6].map(i=>[[-.8+i%3*.7,20-i*7],[-.6+i%3*.7,14-i*7]])),.4);
    for(let i=0;i<7;i++)P.part(S_.tube(1.25,[-1.7,9.4-i*1.55],[1.7,8.6-i*1.55]),'#3a2619',MAT.leather,{r:.6,sh:.3});
    P.part(S_.poly([-1.6,24],[0,29],[1.6,24]),'#6f747b',MAT.iron,{r:.8});
    const c='#8e959d';
    for(const f of[-1,1]){const big=f>0?1.08:.86,q=(x,y)=>[f*x*big,-30+(y)*big];
      P.part(S_.blob(q(.6,-4),q(6,-6.4),q(11,-12),q(15.2,-13.5),q(17.2,-4),q(17,4.5),q(13.6,12.5),q(10.6,8.4),q(6,4.6),q(.6,4)),c,MAT.iron,{r:3.2,sh:1.6});
      P.part(S_.blob(q(12.6,-12.4),q(15.4,-13.4),q(17.4,-4),q(17,4.6),q(13.8,12.2),q(13.2,8),q(14.6,2),q(14.6,-5)),'#c5ccd3',MAT.steel,{r:.8,sh:0,flat:[f*.5,0],edge:.15});
      P.carve(S_.tube(.7,q(4,-3.2),q(9,-6),q(12.4,-9)),.5);P.carve(S_.tube(.7,q(4,2.6),q(8.4,4.4),q(11.4,7.6)),.5);P.carve(S_.tube(1.3,q(6.8,-.6),q(9.6,-1.4)),.7);
      P.tint(S_.oval(...q(5,0),4,3.4),RUST,.4,2);P.tint(S_.oval(...q(16,2),2,5),'#6a1218',.55,1.2);}
    P.hollow(S_.poly([18.8,-31],[16.4,-29.6],[18.8,-28]),.5,.4);
    P.part(S_.blob([-2.6,-36],[2.6,-36],[3.1,-30],[2.6,-24],[-2.6,-24],[-3.1,-30]),'#565b62',MAT.iron,{r:1.6});for(const y of[-34,-26])P.part(S_.tube(1.3,[-2.8,y],[2.8,y]),'#7b6a45',MAT.iron,{r:.6,sh:.5});rivet(P,0,-30,'#a4a9ae',1);
    P.part(S_.poly([-1.3,-36],[0,-43.5],[1.3,-36]),'#7d848c',MAT.iron,{r:.8});
  },
};
// the round shield, seen a little from the side; centre at origin
function roundShield(P,worn){
  const a=8.6,b=11.4;
  P.part(S_.oval(1.6,.4,a,b),'#3a2a1e',MAT.wood,{r:1.4,sh:2.6});
  P.part(S_.oval(0,0,a,b),worn?'#5d4430':'#7a4f2c',MAT.wood,{r:4.6,sh:0});
  P.within(S_.oval(0,0,a,b),()=>{for(let i=-2;i<=2;i++){const x=i*3.1+.4;P.tint(S_.box(x-1.5,-12,3,24,.1),i&1?'#4a2f1c':'#96683c',.32,.3);P.carve(S_.tube(.55,[x+1.55,-12],[x+1.6+(i&1?.2:-.1),12]),.75,{ao:.8});}
    const G=[];for(let i=0;i<16;i++){const x=(PX.rnd()*2-1)*8,y=(PX.rnd()*2-1)*9;G.push([[x,y],[x+.1,y+2+PX.rnd()*4]]);}P.carve(grooves(.28,G),.35);
    if(!worn){P.tint(S_.poly([-9,-2.1],[9,-2.1],[9,2.1],[-9,2.1]),'#8e2a2d',.75,.15);P.tint(S_.poly([-1.8,-12],[1.8,-12],[1.8,12],[-1.8,12]),'#8e2a2d',.75,.15);}
    else{P.carve(S_.tube(.8,[-6,-8],[-2,-3],[-3,1]),.9);P.carve(S_.tube(.6,[3,8],[5,3]),.8);P.tint(S_.oval(3,6,5,4),'#2a1c14',.5,2);}});
  P.part(Object.assign(S_.of(oval(0,0,a-.7,b-.7),[[-a,-b],[a,b]],1),{w:1.9}),worn?'#77695c':'#a3abb4',worn?MAT.iron:MAT.steel,{r:.95,sh:.9});
  for(let i=0;i<10;i++){const t=i*.628+.2;P.part(S_.oval(Math.cos(t)*(a-.7),Math.sin(t)*(b-.7),.6),worn?'#8d7c66':'#d6b25c',worn?MAT.iron:MAT.gold,{r:.6,sh:.35});}
  if(worn)for(const [x,y] of[[5,-8.6],[-7,3]])P.tint(S_.oval(x,y,2.6,2.4),RUST,.6,1);
  P.part(S_.oval(0,0,3.5,4.2),worn?'#7b7168':'#aab3bd',worn?MAT.iron:MAT.steel,{r:3.2,sh:1.3});P.carve(Object.assign(S_.of(oval(0,0,2.5,3.1),[[-3,-4],[3,4]],1),{w:.45}),.4);
}

// ── ARMOUR OVER BONES: each works in the bone's own space, y runs down it ──
const PLATE={
  thigh(P,L,c,t){
    P.part(S_.limb([0,-1,4.5],[.5,L*.4,4.4],[0,L,3.1]),'#4b5058',MAT.iron,{r:3.4,sh:1.6});
    P.part(S_.blob([-3.9,1.5],[.5,-.6],[4.7,2],[4.6,L*.5],[3.4,L-3],[0,L-1.8],[-3.2,L-3],[-4.2,L*.45]),c,MAT.steel,{r:3.3,sh:1});
    P.carve(S_.tube(.7,[1.2,.4],[1.5,L*.5],[.6,L-3]),-.5);P.part(S_.tube(.85,[-3.3,L-3.4],[0,L-2.2],[3.5,L-3.4]),t,MAT.gold,{r:.5,sh:.5});
  },
  shin(P,L,c,t){
    P.part(S_.blob([-2.9,.5],[0,-1.4],[3,.5],[3.2,L*.35],[2.2,L*.8],[2.7,L+.6],[-2.3,L+.6],[-2.3,L*.8],[-3.9,L*.36]),c,MAT.steel,{r:2.8,sh:1.3});
    P.carve(S_.tube(.75,[1,0],[1.2,L*.5],[.7,L]),-.55);P.part(S_.tube(.8,[-2.3,L-.2],[.2,L+.6],[2.6,L-.2]),t,MAT.gold,{r:.5,sh:.5});
  },
  knee(P,c,t){ // at the joint
    P.part(S_.blob([-3.2,-2.6],[0,-4.2],[3.6,-2.8],[4.2,.3],[3,3.2],[0,4.6],[-3,2.6],[-3.8,0]),light(c,.08),MAT.steel,{r:2.9,sh:1.2,bulge:.72});
    P.part(S_.blob([-3.6,-1.4],[-1.8,-2.4],[-1.2,2],[-3.4,2.4],[-5.8,3],[-6.2,-.2],[-5.4,-2.4]),c,MAT.steel,{r:1.1,sh:.9,bulge:.6});P.carve(S_.tube(.5,[-2,0],[-5.8,.4]),.4);
    P.carve(S_.tube(.6,[1.4,-3.6],[2.2,0],[1.4,3.4]),-.6);P.part(S_.oval(-2.6,0,.85),t,MAT.gold,{r:.8,sh:.4});
  },
  foot(P,c,t){ // ankle at origin, toe to the right, sole at y=3.4
    P.part(S_.blob([-3.4,-1.6],[0,-3],[2.6,-1.4],[6.4,.8],[9.6,2.2],[9.4,3.5],[2,3.7],[-3.2,3.6],[-4,1.4]),c,MAT.steel,{r:2.2,sh:1});
    for(let i=0;i<4;i++)P.carve(S_.tube(.55,[.4+i*2,-2.4+i*1],[1.7+i*2,.4+i*.5],[1.3+i*2,3.6]),.55);P.carve(S_.tube(.8,[-3.8,2.8],[3,3.1],[9,3]),.5);
  },
  upper(P,L,c){P.part(S_.limb([0,0,3.6],[0,L*.5,3.4],[0,L,2.7]),'#5a626c',MAT.iron,{r:2.8,sh:1.6});mailRows(P,-4,4,0,L);P.part(S_.blob([-3.4,L*.3],[0,L*.2],[3.5,L*.3],[3.3,L*.75],[0,L*.9],[-3.2,L*.75]),c,MAT.steel,{r:2.4,sh:.8});},
  elbow(P,c,t){P.part(S_.oval(0,0,3.2,3.4),light(c,.1),MAT.steel,{r:2.4,sh:1});P.part(S_.blob([-1,-2.4],[2.4,-3.8],[5,-1],[4.2,2.6],[.6,3]),c,MAT.steel,{r:1.4,sh:.7});P.carve(S_.tube(.5,[0,0],[4,-1]),.4);rivet(P,0,0,t,.8);},
  fore(P,L,c,t){
    P.part(S_.blob([-2.6,0],[0,-1],[2.7,0],[2.9,L*.4],[2.1,L*.78],[-2,L*.78],[-3,L*.35]),c,MAT.steel,{r:2.3,sh:1.2});P.carve(S_.tube(.6,[-.6,0],[-.7,L*.7]),-.5);
    P.part(S_.blob([-2.1,L*.62],[2.2,L*.62],[3.3,L*.95],[-3.2,L*.95]),light(c,.08),MAT.steel,{r:1.4,sh:.7});P.part(S_.tube(.8,[-2.1,L*.64],[0,L*.68],[2.2,L*.64]),t,MAT.gold,{r:.5,sh:.4});},
};
function mailRows(P,x0,x1,y0,y1,k=.55){ // all the rings in one path: one pass over the pixels
  const p=new Path2D();for(let y=y0,r=0;y<y1;y+=1.35,r++)for(let x=x0+(r&1)*.8;x<x1;x+=1.6){p.moveTo(x-.7,y);p.quadraticCurveTo(x,y+1.5,x+.7,y);}
  const s=S_.of(p,[[x0-1,y0],[x1+1,y1+1]],.5);s.w=.42;P.carve(s,k,{ao:.75});}
const grooves=(w,L)=>{const p=new Path2D();let a=[];for(const l of L){p.addPath(curve(l,false));a=a.concat(l);}const s=S_.of(p,a,w);s.w=w;return s;};

// ── THE RIG ──
// B: body {thigh,shin,ank, sh:[near,far] shoulders from the hip, arm:[upper,fore], neck}
function skeletonOf(B,p){
  const h=p.hip,l=p.lean,add=q=>{const r=rot(q[0],q[1],l);return [h[0]+r[0],h[1]+r[1]];},br=(p.br||0)*.5;
  const nS=add([B.sh[0][0],B.sh[0][1]-br]),fS=add([B.sh[1][0],B.sh[1][1]-br]),hN=[h[0]-B.hip,h[1]],hF=[h[0]+B.hip,h[1]];
  const leg=(o,f)=>{const a=rot(0,-B.ank,f[2]*.7),r=reach(o,[f[0]+a[0]*-.0+(f[2]>0?f[2]*2:0),f[1]-B.ank-(f[2]>0?f[2]*3.6:0)],B.thigh,B.shin,-1);return {h:o,k:r.j,a:r.e,t:f[2]};};
  const arm=(o,q,s)=>{const r=reach(o,q,B.arm[0],B.arm[1],s);return {s:o,e:r.j,h:r.e};};
  return {h,l,br,add,N:arm(nS,p.hN,B.elbow?B.elbow[0]:1),F:arm(fS,p.hF,B.elbow?B.elbow[1]:1),LN:leg(hN,p.fN),LF:leg(hF,p.fF),neck:add([B.neck[0],B.neck[1]-br])};
}

// ── A HUMAN FACE, turned a little to the right; centre of the head at origin ──
function humanHead(P,o){
  const sk=o.skin,hr=o.hair,dk=mix(sk,'#5a2418',.55);
  // hair behind, ear, skull
  P.part(S_.blob([-6.6,-3],[-5,-8],[1,-9.6],[5,-7.4],[3,2],[-3.6,6],[-6.8,4]),dark(hr,.25),MAT.hair,{r:3});
  P.part(S_.blob([-4.9,-4.6],[-1,-8],[3.6,-7.4],[5.7,-4],[5.9,-1.4],[5.9,1.4],[5.6,3.8],[4.9,6.9],[2.3,8.1],[-.6,7.1],[-3.9,4.4],[-5,0]),sk,MAT.skin,{r:4,sh:1.4,edge:.35});
  // planes of the face: brow, eye hollows, cheekbone, jaw
  P.hollow(S_.blob([-1,-2.4],[1.4,-2.9],[2.6,-1.4],[1.4,.1],[-.9,-.2]),.5,.9);P.hollow(S_.blob([4,-2.7],[5.9,-2.4],[5.8,-.2],[4.4,0]),.55,.7);
  P.carve(S_.tube(1.3,[-1.5,-2.9],[.8,-3.6],[2.7,-2.8]),-.55);P.carve(S_.tube(1.1,[4,-2.9],[5.8,-3]),-.45);
  P.carve(S_.tube(2,[-2.6,1.4],[-.4,1.5],[1.4,2.1]),-.5);P.hollow(S_.blob([-2.6,2.6],[.2,2.8],[1,5],[-1.4,5]),.34,1.2);
  P.tint(S_.oval(.1,1.6,2.1,1.2),'#b04a34',.3,1.2);P.tint(S_.oval(5.2,1.5,1.1,1.1),'#b04a34',.25,.8);
  // a short beard along the jaw
  const bd=dark(hr,.12);
  P.tint(S_.blob([-4,.6],[-2.6,2.2],[-.4,3.4],[1.6,2.9],[5.2,2.8],[5.8,4],[4.6,7.6],[2,8.6],[-1.4,7.2],[-4,4]),bd,.5,.8);
  P.part(S_.blob([-4.2,-.4],[-3,1.6],[-1.4,3.7],[.6,5.6],[2.6,6.2],[4.6,5.5],[5.7,3.6],[5.9,5],[5,7.8],[3,9.3],[.6,8.8],[-2.2,6.6],[-4.4,3]),bd,MAT.hair,{r:1.5,sh:.5,edge:.25,sk:.4,a:.93,fade:[-3.4,-.6,-2.8,3.2]});
  P.carve(grooves(.28,[[[-3.4,2],[-2.6,4.4],[-1.2,6.6]],[[-2,3.4],[-1.1,5.4],[.4,7.8]],[[-.4,5],[.6,6.6],[1.4,8.8]],[[1.4,6],[2,7.4],[2.4,9.2]],[[2.8,6.3],[3,7.6],[3.2,9.2]],[[4.2,5.9],[4,7.2],[3.8,8.8]],[[5.3,4.8],[5,6.4],[4.6,7.8]]]),.5,{ao:.45});
  // nose
  P.part(S_.blob([2.9,-2.6],[3.9,-2.6],[5,.2],[5.5,1.9],[4.6,2.7],[3.1,2.5],[2.6,1.6],[3,-.4]),light(sk,.06),MAT.skin,{r:1.5,sh:.9,sk:.5,edge:.2,fade:[3.4,-2.6,3.9,.6]});P.carve(S_.tube(.7,[3.6,-2.6],[4.3,-.4],[4.9,1.4]),-.35);
  P.hollow(S_.oval(3.5,2.5,.55,.35),.6,.3);P.hollow(S_.oval(4.9,2.5,.4,.3),.5,.3);P.tint(S_.oval(4.8,1.4,.8,.8),'#c05a44',.3,.6);
  // eyes
  for(const [x,y,w,ir] of[[1,-1.15,1.42,1.18],[4.95,-1.15,.86,5.1]]){
    P.part(S_.blob([x-w,y+.1],[x,y-.78],[x+w,y-.05],[x+.1,y+.6]),'#d9cbb8',MAT.wet,{r:.8,sh:0,edge:.7});
    P.tint(S_.oval(ir,y-.05,.62,.68),o.eye||'#3f6076',.95,0);P.tint(S_.oval(ir+.02,y-.05,.3,.34),'#0c0a10',1,0);P.tint(S_.oval(ir-.22,y-.32,.2,.2),'#ffffff',1,0);
    P.tint(S_.tube(.52,[x-w-.15,y+.05],[x-.1,y-.95],[x+w+.1,y-.1]),'#24110e',.92,.08);P.tint(S_.tube(.3,[x-w*.8,y+.35],[x+.1,y+.7],[x+w*.8,y+.3]),dk,.6,.12);
    P.tint(S_.tube(.3,[x-w,y-.9],[x-.1,y-1.6],[x+w,y-1]),dk,.6,.15);}
  P.part(S_.blob([-1.6,-2.5],[-.4,-3.6],[1.4,-3.8],[2.7,-3],[2.6,-2.4],[1.2,-3],[-.2,-2.9]),dark(hr,.2),MAT.hair,{r:.5,sh:.25});
  P.part(S_.blob([3.8,-2.8],[4.9,-3.7],[5.9,-3.4],[5.9,-2.8],[4.9,-3]),dark(hr,.2),MAT.hair,{r:.5,sh:.25});
  
  // mouth, under a moustache
  P.tint(S_.blob([1.2,4.6],[3.2,4.3],[5,4.5],[4.4,5.5],[3.2,5.8],[1.8,5.5]),'#a3564a',.75,.2);P.carve(S_.tube(.34,[1.2,4.7],[3.2,4.75],[5,4.6]),.45,{ao:.85});P.carve(S_.tube(.7,[2.2,5.3],[3.4,5.4],[4.4,5.2]),-.25);
  P.part(S_.blob([.3,5],[1.2,3.8],[2.6,3.2],[3.6,3.5],[4.5,3.2],[5.4,3.8],[5.7,4.6],[4.6,4.3],[3.6,4.3],[2.2,4.4]),bd,MAT.hair,{r:.7,sh:.4,edge:.4});P.carve(grooves(.24,[[[2.8,3.5],[1.6,4],[.7,4.7]],[[4.2,3.5],[5,4],[5.4,4.4]]]),.4);
  P.carve(S_.tube(.8,[2.2,2.4],[1.3,3.1],[.9,3.8]),.22,{ao:.25});
  if(o.scar){P.carve(S_.tube(.34,[-2.6,-.4],[-1.4,1.4],[-1,3]),.3,{ao:.2});P.tint(S_.tube(.42,[-2.6,-.4],[-1.4,1.4],[-1,3]),'#e2a394',.45,.12);}
  // ear
  P.part(S_.blob([-4.8,-1.7],[-3.3,-2.1],[-2.8,-.4],[-3.1,1.6],[-4,2.4],[-4.9,.8]),sk,MAT.skin,{r:.9,sh:.6});P.hollow(S_.oval(-3.8,0,.6,1.1),.6,.4);
}
// swept-back hair, cut from locks
function hairLocks(P,c,L){L.forEach(([w,...pts],i)=>{const s=S_.limb(...pts.map((p,k)=>[p[0],p[1],w*(p[2]===undefined?[.75,1,.8,.25][Math.min(3,k)]:p[2])]));P.part(s,i&1?c:light(c,.1),MAT.hair,{r:w*.9,sh:.7,edge:.7});
  P.carve(grooves(.3,[-.35,.3].map(f=>pts.map(p=>[p[0]+f*w,p[1]+f*w*.7]))),.4,{ao:.5});});}

// ── CLOTH ── a hanging cape: two rows of points, folds between them
function capeOf(P,K,p,col,len,o={}){
  const a=K.add([-9.5,-21]),b=K.add([6,-21.5]),fl=p.fl,y1=-len,x0=K.h[0]-17-fl*1.9,x1=K.h[0]+9-fl*.7,mid=(a[1]+y1)/2;
  const e=o.torn,hem=[];const N=e?11:7;for(let i=0;i<=N;i++){const t=i/N;hem.push([lerp(x1,x0,t),y1+(e?(i&1?-5.5+PX.rnd()*3:1.5+PX.rnd()*1.5):Math.sin(t*9+fl*.5)*1.1)+t*(-1.4)*Math.max(0,fl)*.8]);}
  const sh=e?S_.poly([a[0]+1,a[1]-1],[b[0],b[1]],[K.h[0]+8,mid],...hem,[K.h[0]-12.5-fl,mid],[a[0]-2.5,a[1]+7]):S_.blob([a[0]+1,a[1]-1.5],[b[0],b[1]-1],[K.h[0]+8.5,mid],...hem,[K.h[0]-14.5-fl,mid+2],[a[0]-3.4,a[1]+5]);
  P.part(sh,light(col,.05),MAT.cloth,{r:3.4,sh:2,c2:dark(col,.4),edge:.55});
  P.within(sh,()=>{[.12,.27,.43,.6,.76,.9].forEach((t,i)=>{const top=[lerp(b[0],a[0],t),a[1]+2],bot=[lerp(x1,x0,t)+Math.sin(i*2.1)*1.5,y1+1],m=[lerp(K.h[0]+8,K.h[0]-14-fl,t)+Math.sin(i*1.7+fl*.4)*1.6,mid];
      P.carve(S_.tube(2.4+(i%2)*1.1,top,m,bot),1.5+(i%3)*.5,{ao:.55});P.carve(S_.tube(1.6,[top[0]-2.3,top[1]],[m[0]-2.6,m[1]],[bot[0]-2.8,bot[1]]),-1.1);});
    if(o.trim)P.tint(S_.tube(1.5,...hem.map(q=>[q[0],q[1]-1.9])),o.trim,.85,.1,MAT.gold);});
}

// ── THE FIGHTER ──
const MOVES={
  sword:{idle:{hip:[-1,-35],lean:.03,head:.02,fN:[-7.4,0,0],fF:[6.6,0,0],hN:[-15.5,-33],hF:[13,-39],wa:-.24,fl:0,br:0},
    walk:{st:8.6,lift:5,bob:.85,dip:.9,fwd:1,lean:.09,arm:4.6,far:.5,sway:.07,fl:3.4},
    atk:[[0,{}],[.22,{hip:[-4,-33.2],lean:-.2,head:.12,hN:[-20,-55],hF:[13,-41],wa:-1.05,fN:[-9,0,0],fF:[7,-1.5,-.2],fl:-2}],
      [.4,{hip:[2,-33.6],lean:.08,head:.02,hN:[0,-73],hF:[12,-37],wa:.12,fN:[-9,0,.25],fF:[13,-1,-.25],fl:2.5}],
      [.55,{hip:[6.5,-31],lean:.32,head:-.18,hN:[30,-46],hF:[6,-33],wa:1.62,fN:[-10,0,.5],fF:[15,0,0],fl:6}],
      [.7,{hip:[6.5,-30.6],lean:.36,head:-.2,hN:[24,-27],hF:[4,-32],wa:2.3,fN:[-10,0,.5],fF:[15,0,0],fl:4.5}],[1,{}]]},
};
const HUMAN={thigh:16.8,shin:15.4,ank:3.4,hip:3.5,sh:[[-8.8,-19],[7.8,-19.4]],arm:[11.4,11],elbow:[1,1],neck:[1.2,-21.8]};
function paintFighter(P,h,p){
  const K=skeletonOf(HUMAN,p),c='#99a5b4',cl='#b3bfcd',t='#cfa046',red='#93262b',sk=SKIN.human;
  capeOf(P,K,p,red,3.5,{trim:'#c09040'});
  const leg=(L,far)=>{const q=far?mix(c,'#4e5766',.42):c,g=far?mix(t,'#6a4a22',.4):t;
    P.at(L.a[0],L.a[1],L.t,1,()=>PLATE.foot(P,q,g));P.bone(L.h,L.k,l=>PLATE.thigh(P,l,q,g));P.bone(L.k,L.a,l=>PLATE.shin(P,l,q,g));P.at(L.k[0],L.k[1],Math.atan2(L.a[1]-L.h[1],L.a[0]-L.h[0])-Math.PI/2,.86,()=>PLATE.knee(P,q,g));};
  leg(K.LF,1);
  // far arm
  P.bone(K.F.s,K.F.e,l=>PLATE.upper(P,l,mix(c,'#4e5766',.35)));P.bone(K.F.e,K.F.h,l=>PLATE.fore(P,l,mix(c,'#4e5766',.25),t));P.at(K.F.e[0],K.F.e[1],0,.9,()=>PLATE.elbow(P,mix(c,'#4e5766',.3),t));
  if(!h.shield)P.at(K.F.h[0],K.F.h[1],-1.2,.95,()=>fist(P,'#5b4636',MAT.leather,{knuckle:c}));
  leg(K.LN,0);
  // body, in its own leaning space
  P.at(K.h[0],K.h[1],K.l,1,()=>{
    const b=-K.br;
    // skirt of plates
    P.part(S_.blob([-7.4,-3],[7,-3],[8.2,3],[7.4,6.4],[2,5],[-3,5.4],[-8.4,6.6],[-8.8,3]),'#5a626c',MAT.iron,{r:2.6,sh:2});mailRows(P,-8,8,2,8);
    P.part(S_.blob([-8.6,.6],[-1.6,1],[-1,4],[-2.2,8.2],[-5.8,9],[-9.2,6.8]),c,MAT.steel,{r:2,sh:1.4});P.part(S_.blob([1.6,1],[7.6,.4],[8.5,6],[5.4,8.2],[2.6,7.4]),mix(c,'#5c6675',.2),MAT.steel,{r:2,sh:1.4});
    P.part(S_.tube(.8,[-8.8,6.6],[-5.6,8.5],[-2.4,7.7]),t,MAT.gold,{r:.5,sh:.4});P.part(S_.tube(.8,[2.8,7],[5.4,7.7],[8.3,5.8]),t,MAT.gold,{r:.5,sh:.4});P.carve(S_.tube(.6,[-5,2],[-5.4,8]),-.4);
    P.part(S_.blob([-1.7,1],[2.4,1],[2.8,10],[.6,13],[-1.7,10.4]),red,MAT.cloth,{r:1.4,sh:1.4,c2:dark(red,.35)});P.carve(S_.tube(1,[.2,2],[.6,12]),.7);P.part(S_.tube(.7,[-1.5,9.8],[.6,12],[2.6,9.6]),t,MAT.gold,{r:.4,sh:.3});
    for(let i=0;i<3;i++){const y=3.2-i*2.5,w=8.6-i*.5;P.part(S_.blob([-w,y-2],[0,y-.8],[w*.94,y-2.1],[w*.96,y+.5],[0,y+1.9],[-w,y+.7]),i&1?cl:c,MAT.steel,{r:1.3,sh:1});}
    // breastplate
    P.part(S_.blob([-6.6,-2.4+b*.3],[0,-1],[6.6,-2.6],[8,-9],[8.8,-15+b],[7.6,-20.6+b],[2,-22+b],[-5.6,-21.4+b],[-9.4,-17+b],[-8.8,-9]),cl,MAT.steel,{r:5.2,sh:1.7,bulge:1.12});
    P.carve(S_.tube(1.1,[2.6,-21+b],[3.4,-13],[2,-2.4]),-.7);                     // keel
    P.carve(S_.tube(.7,[-8.4,-9.4],[-3,-6.6],[2.4,-8.2],[7.6,-9.4]),.65);P.carve(S_.tube(.5,[-8.2,-8.6],[-3,-5.8],[2.3,-7.4],[7.5,-8.6]),-.5);
    for(const [a,q] of[[[-1.6,-18],[-5.6,-11]],[[-.4,-18.4],[-3,-11]],[[4.6,-18.4],[6.6,-11.4]]])P.carve(S_.tube(.5,[a[0],a[1]+b],q),.3);
    P.tint(S_.blob([-6,-6.6],[-1,-5],[0,-2],[-5,-3]),'#5c5148',.28,1.6);
    // lion's mark, small and gold
    P.part(S_.poly([-3.4,-15.6+b],[-1.1,-16.6+b],[1.3,-15.6+b],[.9,-12.4+b],[-1.1,-10.6+b],[-3,-12.4+b]),red,MAT.leather,{r:.7,sh:.6});P.part(S_.poly([-1.1,-15.7+b],[-.5,-14.2+b],[.6,-14+b],[-.3,-13+b],[-.1,-11.8+b],[-1.1,-12.4+b],[-2.1,-11.8+b],[-1.9,-13+b],[-2.7,-14+b],[-1.7,-14.2+b]),'#e2b856',MAT.gold,{r:.5,sh:.3});
    P.part(S_.tube(1.1,[-6.8,-20.2+b],[-1,-18.7+b],[2.8,-18.2+b],[7,-19.8+b]),t,MAT.gold,{r:.6,sh:.6});
    // belt
    P.part(S_.blob([-7.4,-3.6],[0,-2],[7,-3.7],[7.1,-1.1],[0,.7],[-7.5,-1]),'#4f2f1e',MAT.leather,{r:1,sh:1.1});P.part(S_.box(.4,-2.9,3.9,3.6,.8),t,MAT.gold,{r:.8,sh:.7});P.part(S_.box(1.5,-1.9,1.7,1.6,.4),'#4f2f1e',MAT.leather,{r:.4,sh:0});
    P.part(S_.blob([-7.2,-1.6],[-3.6,-1.2],[-3.4,3.2],[-5.6,4],[-7.6,2.6]),'#6b4329',MAT.leather,{r:1.4,sh:1});P.carve(S_.tube(.5,[-7,.7],[-5.4,1.7],[-3.6,.8]),.6);rivet(P,-5.4,1.5);
  });
  // neck and gorget
  P.at(K.neck[0],K.neck[1],K.l,1,()=>{
    P.part(S_.limb([-.6,3,3.5],[.2,-5,3.1]),mix(sk,'#5a2418',.25),MAT.skin,{r:2.4});
    P.part(S_.blob([-5.4,-.6],[0,1.3],[5.4,-.8],[6.4,2.6],[1.4,5.2],[-6.4,2.8]),c,MAT.steel,{r:1.6,sh:1});P.part(S_.blob([-4.3,-2.4],[.4,-.7],[4.6,-2.6],[5,-.2],[.5,1.7],[-4.7,0]),cl,MAT.steel,{r:1.1,sh:.9});P.part(S_.tube(.7,[-4.2,-2.3],[.4,-.7],[4.5,-2.5]),t,MAT.gold,{r:.4,sh:.4});
  });
  const pauldron=(s,k,far)=>P.at(s[0],s[1],K.l*.6+(far?.12:-.1),[far?.8:.94,.92],()=>{const q=far?mix(c,'#4e5766',.2):cl;
    for(let i=2;i>=0;i--){const y=i*2.7,w=5.6-i*.45;P.part(S_.blob([-w-.6,y-.4],[-w*.6,y-4+i*.8],[w*.6,y-4+i*.8],[w+.4,y-.6],[w,y+2.6],[0,y+3.9],[-w,y+2.8]),i&1?c:q,MAT.steel,{r:2.3,sh:1.1});if(i<2)P.part(S_.tube(.65,[-w,y+2.3],[0,y+3.4],[w,y+2.1]),t,MAT.gold,{r:.4,sh:.4});}
    P.part(S_.blob([-5.8,-1],[-4.4,-5],[0,-6.6],[4.6,-5],[6,-1.2],[3.4,1.2],[-3,1.4]),light(q,.05),MAT.steel,{r:3.2,sh:1.2});P.carve(S_.tube(.8,[-4,-4],[.4,-2.6],[4.6,-3.8]),-.6);P.part(S_.tube(.95,[-5.6,-.6],[-2.6,1.2],[3.2,1],[5.8,-.9]),t,MAT.gold,{r:.55,sh:.6});rivet(P,-3.8,-.8);rivet(P,3.8,-1.1);});
  pauldron([K.F.s[0]+.6,K.F.s[1]-.4],1,1);
  if(h.shield)P.at(K.F.h[0]+1.2,K.F.h[1]+.5,p.lean*.5+.05,1,()=>roundShield(P));
  // head
  P.at(K.neck[0]+.9,K.neck[1]-8.1,K.l*.5+p.head,.95,()=>{humanHead(P,{skin:sk,hair:'#5b3a22',eye:'#4a7590',scar:1});
    hairLocks(P,'#6a4528',[[1.7,[-4.6,-3.4],[-6.6,0],[-6.4,4],[-5.4,7]],[1.7,[-3.6,-6],[-6.8,-3.6],[-7.6,.6],[-7.8,4]],[1.5,[-2.8,-4.6],[-4.3,-2.6],[-4.4,-.6],[-4.6,.8]],
      [1.9,[1.4,-7],[-2.6,-8.4],[-6,-6],[-7.6,-2]],[1.8,[4,-6.6],[.6,-9],[-3.4,-9.2],[-6.4,-6.6]],[1.5,[5.2,-5.4],[3.4,-7.8],[0,-7.4],[-3,-5]],[1.1,[5.4,-5.2],[4.4,-6.6],[2.2,-6.4],[1,-4.4]]]);});
  // near arm, sword in hand
  P.bone(K.N.s,K.N.e,l=>PLATE.upper(P,l,c));
  const hand=()=>P.at(K.N.h[0],K.N.h[1],p.wa,1,()=>{P.part(S_.blob([-2.6,-3.2],[1.6,-3.4],[2,3],[-2.4,3.4]),'#5b4636',MAT.leather,{r:1.6});if(h.weapon!=='none')ARMS.longsword(P);fist(P,'#66503d',MAT.leather,{knuckle:cl});});
  P.bone(K.N.e,K.N.h,l=>PLATE.fore(P,l,cl,t));hand();P.at(K.N.e[0],K.N.e[1],0,1,()=>PLATE.elbow(P,cl,t));
  pauldron([K.N.s[0]-.4,K.N.s[1]-.2],1,0);
}

// ── THE SKELETON ──
MOVES.bones={idle:{hip:[-1,-33.4],lean:.1,head:.06,fN:[-7,0,0],fF:[6.8,0,0],hN:[-14,-31],hF:[14,-38],wa:-.14,fl:0,br:0},
  walk:{st:8.4,lift:5.6,bob:.9,dip:.6,fwd:1.4,lean:.1,arm:4.4,far:.5,sway:.1,fl:2.6},
  atk:MOVES.sword.atk.map(([t,q])=>[t,q.hip?{...q,hip:[q.hip[0],q.hip[1]+1],lean:q.lean+.05}:q])};
const BONES={thigh:16,shin:14.8,ank:3,hip:3.8,sh:[[-7.8,-18.4],[7.4,-18.8]],arm:[11.6,11.4],elbow:[1,1],neck:[1.6,-20.6]};
const boneOf=(P,L,w,c,o={})=>{ // a long bone: two knuckled ends and a waisted shaft
  P.part(S_.limb([0,.4,w*1.25],[.3,L*.3,w*.82],[-.1,L*.7,w*.78],[0,L-.4,w*1.15]),c,MAT.bone,{r:w*1.1,sh:1.2,edge:.7});
  for(const [x,y,r] of[[-w*.75,.1,1.05],[w*.75,-.1,1],[-w*.7,L-.1,1],[w*.75,L+.1,.95]])P.part(S_.oval(x,y,r*w*.95),light(c,.08),MAT.bone,{r:w*.8,sh:.4,edge:.7});
  P.carve(S_.tube(.4,[w*.3,L*.28],[w*.1,L*.72]),.4);if(o.two)P.part(S_.limb([w*1.5,1.6,w*.55],[w*1.9,L*.5,w*.5],[w*1.1,L-1.4,w*.55]),dark(c,.12),MAT.bone,{r:w*.6,sh:.8,edge:.7});
  for(let i=0;i<4;i++){const y=L*(.15+PX.rnd()*.7);P.tint(S_.oval((PX.rnd()-.5)*w,y,w*.6,1.3),'#6b5030',.35,.7);}
};
function boneHand(P,c){for(let i=0;i<4;i++){const y=-2.6+i*1.75;P.part(S_.limb([-2.8,y,.72],[-.9,y-.35,.62],[.9,y-.2,.62]),c,MAT.bone,{r:.6,sh:.6,edge:.8});P.part(S_.limb([.9,y-.2,.62],[2.3,y+.35,.45]),c,MAT.bone,{r:.5,sh:.5,edge:.8});P.part(S_.oval(-.9,y-.35,.78),light(c,.1),MAT.bone,{r:.6,sh:.3,edge:.7});}
  P.part(S_.limb([-2.7,-3.4,.75],[-.8,-4.5,.68],[1.3,-4.1,.45]),c,MAT.bone,{r:.6,sh:.6,edge:.8});}
function skullHead(P,c,gl){
  P.part(S_.blob([-2.4,3.4],[-.6,6.2],[2.2,7.9],[4.6,7.6],[5.6,5.2],[4.8,3],[1,3.4]),dark(c,.18),MAT.bone,{r:1.7,sh:1.2});   // jaw
  P.part(S_.limb([-3.4,.4,1.2],[-2.8,3.4,1.25],[-1,5.8,1.1]),dark(c,.12),MAT.bone,{r:1.1,sh:.8});
  P.hollow(S_.blob([-.2,3.2],[5.2,3],[5.2,5],[2.4,5.6],[.2,4.8]),.85,.4);
  for(let i=0;i<5;i++)P.part(S_.box(.7+i*.88,4.7-Math.abs(i-2.4)*.12,.74,1.35,.3),light(c,.12),MAT.bone,{r:.4,sh:.2,edge:.8});
  P.part(S_.blob([-5.6,-1.6],[-5.2,-6],[-1.6,-9],[3,-8.4],[5.8,-5],[6,-2.4],[5.8,.4],[5,2.4],[4.8,3.7],[2.6,4.1],[.4,3.5],[-1.4,1.7],[-4.4,1.6]),c,MAT.bone,{r:4.4,sh:1.4,edge:.45});
  for(let i=0;i<5;i++)P.part(S_.box(.5+i*.9,3-Math.abs(i-2.4)*.1,.78,1.55,.3),light(c,.22),MAT.bone,{r:.42,sh:.4,edge:.8});
  P.hollow(S_.blob([-4.2,-3.4],[-2.4,-4],[-1.8,-1],[-3.4,.6]),.42,1.3);                                                   // temple
  P.carve(S_.tube(1.5,[-1.8,-3.7],[.8,-4.3],[2.6,-3.2]),-.7);P.carve(S_.tube(1.2,[4.2,-3.4],[5.9,-3.6]),-.6);P.carve(S_.tube(1.4,[-3.6,.9],[-1,1.4],[1.4,1.6]),-.65); // brow and cheek
  const eye=(x,y,a,b)=>{P.tint(S_.oval(x,y,a,b,-.15),'#0a0710',.98,.35);P.hollow(S_.oval(x,y,a,b,-.15),.95,.5);P.carve(Object.assign(S_.of(oval(x,y,a+.25,b+.25),[[x-a-1,y-b-1],[x+a+1,y+b+1]],1),{w:.6}),-.45);};
  eye(.75,-1.35,1.95,1.75);eye(5,-1.45,.95,1.55);
  P.tint(S_.poly([2.7,1.9],[3.5,-.4],[4.4,1.9],[3.55,1.4]),'#0a0710',.98,.15);P.carve(S_.tube(.4,[2.5,2],[3.4,-.7],[4.7,2]),-.4);
  P.carve(S_.tube(.38,[-1.4,-8.4],[-.6,-6.6],[-1.7,-5.4],[-.7,-4.2]),.8,{ao:.95});P.carve(S_.tube(.28,[-1.7,-5.4],[-3,-4.6]),.6,{ao:.9});P.carve(S_.tube(.3,[4,-7],[3.3,-5.8],[4,-4.8]),.6,{ao:.85});
  P.tint(S_.oval(-3,-4,2.6,2.2),'#7a5c36',.35,1.6);P.tint(S_.oval(2,-6.6,2.2,1.4),'#8a6c42',.25,1.2);P.tint(S_.oval(1.4,3,2.6,.9),'#6b4c2a',.4,.6);
  P.glow(.9,-1.3,3.4,gl,.95,{core:.62});P.glow(4.95,-1.4,2.6,gl,.85,{core:.42});
}
function paintSkeleton(P,h,p){
  const K=skeletonOf(BONES,p),c='#dacdac',cf=mix(c,'#4e4a56',.38),rag='#5b2027';
  const leg=(L,q)=>{P.at(L.a[0],L.a[1],L.t,1,()=>{P.part(S_.blob([-3,-1],[-.6,-2],[1.8,-.4],[3,2],[-1.6,3.2],[-3.6,2.6]),q,MAT.bone,{r:1.4,sh:1});for(let i=0;i<3;i++)P.part(S_.limb([1.2,.6+i*.85,.72],[4.4,1.3+i*.8,.6],[7.4-i*.7,2.5+i*.35,.5]),q,MAT.bone,{r:.6,sh:.5,edge:.8});});
    P.bone(L.k,L.a,l=>boneOf(P,l,1.55,q,{two:1}));P.bone(L.h,L.k,l=>boneOf(P,l,1.8,q));P.part(S_.oval(L.k[0]+.9,L.k[1],1.9,2.1),light(q,.06),MAT.bone,{r:1.5,sh:.8});};
  // what is left of a cloak
  {const a=K.add([-8,-19]),b=K.add([5,-19.6]),f=p.fl,H=[];for(let i=0;i<=10;i++)H.push([lerp(K.h[0]+5-f*.6,K.h[0]-15-f*1.8,i/10),lerp(-13,-9,i/10)+(i&1?-6-PX.rnd()*5:1+PX.rnd()*3)]);
    const sh=S_.poly([a[0],a[1]],[b[0],b[1]],[K.h[0]+6,-26],...H,[K.h[0]-13-f,-26],[a[0]-3,a[1]+7]);P.part(sh,'#3a2430',MAT.wool,{r:2.6,c2:'#1d1420',sh:1.6});
    P.within(sh,()=>{for(let i=0;i<5;i++){const t=.1+i*.2;P.carve(S_.tube(2.2,[lerp(b[0],a[0],t),a[1]],[lerp(K.h[0]+5,K.h[0]-12-f,t),-26],[lerp(K.h[0]+4,K.h[0]-14-f*1.6,t),-8]),1.4,{ao:.5});}
      for(const [x,y,r] of[[-7,-22,1.7],[-10,-29,1.3]])P.hollow(S_.oval(K.h[0]+x-f*.6,y,r,r*1.5),.95,.3);});}
  leg(K.LF,cf);P.bone(K.F.s,K.F.e,l=>boneOf(P,l,1.35,cf));P.bone(K.F.e,K.F.h,l=>boneOf(P,l,1.1,cf,{two:1}));
  leg(K.LN,c);
  P.at(K.h[0],K.h[1],K.l,1,()=>{const b=-K.br;
    // pelvis
    P.part(S_.blob([-6.4,-3],[-3.4,-4],[-.6,-1.6],[.6,-1.6],[3,-3.8],[6,-2.8],[5.2,1],[2.4,2.6],[.8,4.4],[-1,4.2],[-3,2.6],[-5.8,1]),c,MAT.bone,{r:1.9,sh:1.6});P.hollow(S_.oval(-2.9,.9,1.3,1.1),.9,.35);P.hollow(S_.oval(3,.9,1.1,1),.9,.35);
    // dark behind the ribs, far ribs, spine
    P.part(S_.blob([-6.6,-17+b],[6,-18+b],[6.8,-11],[4,-6.4],[-4,-6.4],[-7,-11]),'#15101a',MAT.wool,{r:3,sh:0,edge:0});
    for(let i=0;i<5;i++){const y=-16.6+i*2.3+b,w=6.6-i*.35;P.part(S_.tube(.95,[1,y-.8],[-w*.6,y-2],[-w,y+.2]),dark(c,.5),MAT.bone,{r:.6,sh:.4});P.part(S_.tube(.95,[1,y-.8],[w*.6,y-2],[w*.9,y]),dark(c,.55),MAT.bone,{r:.6,sh:.4});}
    for(let i=0;i<8;i++){const y=-1.6-i*2.3;P.part(S_.blob([-1.7,y-.9],[1.9,y-.9],[2.2,y+.7],[.2,y+1.2],[-2,y+.7]),i>2?dark(c,.3):c,MAT.bone,{r:.9,sh:.7,edge:.8});}
    // near ribs, hooped round to the breastbone
    for(let i=0;i<6;i++){const y=-17.6+i*2.25+b,w=8-Math.abs(i-2)*.5,d=1.8+i*.45,e=i>4;
      P.part(S_.tube(1.35,[-w*.72,y-1.2],[-w,y+.9],[-w*.72,y+d+.6],[-w*.2,y+d+.9],...(e?[]:[[2.2,y+d-.6]])),light(c,.04),MAT.bone,{r:.8,sh:1.1,edge:.7});
      if(i!==3)P.part(S_.tube(1.25,[w*.72,y-1.6],[w*.88,y+.6],[w*.7,y+d-.2],...(e?[]:[[3.6,y+d-.5]])),mix(c,'#6d6a78',.2),MAT.bone,{r:.75,sh:1,edge:.7});}
    P.part(S_.blob([1.4,-18+b],[4.4,-18.2+b],[4,-12],[3.4,-7.6],[2.2,-7.6],[1.8,-12]),c,MAT.bone,{r:1.1,sh:.8});for(let i=0;i<4;i++)P.carve(S_.tube(.4,[1.4,-15.6+i*2.2],[4.4,-15.8+i*2.2]),.5);
    P.part(S_.limb([2.6,-18.2+b,.8],[-3,-19.6+b,.85],[-8,-18.8+b,.9]),c,MAT.bone,{r:.8,sh:.9});P.part(S_.limb([3.4,-18.4+b,.8],[7.6,-19+b,.85]),c,MAT.bone,{r:.8,sh:.9});
    // rotted belt and tabard
    P.part(S_.poly([-4.6,-1],[4.4,-1],[5,7],[3.8,5.6],[3.2,12],[1.8,8.4],[.8,13.6],[-.6,9],[-1.8,11.6],[-2.8,6.4],[-4.4,8.4]),rag,MAT.wool,{r:1.4,c2:dark(rag,.45),sh:1.5});P.carve(S_.tube(1.2,[-1.6,0],[-1.2,8]),.8);P.carve(S_.tube(1.1,[2,0],[2.2,9]),.8);P.hollow(S_.oval(.4,5,.9,1.3),.9,.25);
    P.part(S_.blob([-6.6,-3],[0,-1.7],[6.2,-3],[6.4,-.9],[0,.6],[-6.8,-.8]),'#3f2a1c',MAT.leather,{r:.9,sh:1});P.part(S_.box(.6,-2.4,3.2,3,.6),'#7a6140',MAT.iron,{r:.7,sh:.5});P.hollow(S_.box(1.5,-1.6,1.4,1.4,.3),.8,.2);
    P.part(S_.limb([5.4,-.4,.4],[7.4,2.6,.5],[6.6,6.4,.4]),'#3f2a1c',MAT.leather,{r:.5});
  });
  P.at(K.neck[0],K.neck[1],K.l,1,()=>{for(let i=0;i<3;i++)P.part(S_.blob([-1.6,1-i*2],[1.8,.8-i*2],[2,2.2-i*2],[-1.8,2.4-i*2]),c,MAT.bone,{r:.8,sh:.7,edge:.8});});
  // one surviving shoulder plate on the far side is long gone; the near one hangs on
  P.at(K.neck[0]+1.2,K.neck[1]-6.4,K.l*.4+p.head,.98,()=>skullHead(P,'#e6d9b6','#7fd8ff'));
  if(h.shield)P.at(K.F.h[0]+1.2,K.F.h[1]+.6,K.l*.5+.08,.98,()=>roundShield(P,1));
  P.bone(K.N.s,K.N.e,l=>boneOf(P,l,1.45,c));P.bone(K.N.e,K.N.h,l=>boneOf(P,l,1.15,c,{two:1}));P.part(S_.oval(K.N.e[0],K.N.e[1],1.8),light(c,.05),MAT.bone,{r:1.3,sh:.8});
  P.at(K.N.h[0],K.N.h[1],p.wa,1,()=>{ARMS.oldsword(P);boneHand(P,light(c,.05));});
  P.at(K.N.s[0]-.4,K.N.s[1],K.l*.6-.12,.98,()=>{const i='#6c645e';
    P.part(S_.blob([-5.2,1],[0,-.6],[5,1],[4.8,4.4],[2.6,3.8],[1,5.6],[-1.6,4.4],[-4.8,5]),i,MAT.iron,{r:1.6,sh:1.3});P.part(S_.blob([-5.8,.6],[-4.6,-3.6],[-.4,-5.4],[4.4,-3.8],[5.8,.4],[2.8,2.2],[-2.8,2.4]),light(i,.08),MAT.iron,{r:3,sh:1.3});
    P.part(S_.tube(1,[-5.6,1],[-2.8,2.5],[2.8,2.3],[5.6,.7]),'#86694a',MAT.iron,{r:.6,sh:.5});P.tint(S_.oval(2,-2,2.4,2),RUST,.7,1);P.tint(S_.oval(-3.4,1.4,2,1.4),RUST,.6,.8);P.carve(S_.tube(.6,[-2.4,-4.6],[-1.4,-2.4],[-2.2,-1]),.9,{ao:.9});P.part(S_.poly([-.9,-4.6],[.2,-9],[1.3,-4.7]),'#7b736c',MAT.iron,{r:.7,sh:.6});});
}

// ── THE ORC ──
MOVES.axe={idle:{hip:[-2,-32.4],lean:.13,head:-.04,fN:[-9.4,0,0],fF:[8.6,0,0],hF:[13.5,-37],hN:[0,0],wa:.84,fl:0,br:0},
  walk:{st:8.8,lift:4.8,bob:1.1,dip:.7,fwd:1,lean:.09,arm:1.6,far:1,sway:.08,fl:2},
  atk:[[0,{}],[.24,{hip:[-6,-31],lean:-.2,head:.1,hF:[-1,-67],wa:-.95,fN:[-12,0,0],fF:[7,-2,-.25]}],[.4,{hip:[0,-31.6],lean:.06,head:0,hF:[14,-70],wa:.35,fN:[-12,0,.2],fF:[13,-1.5,-.25]}],
    [.55,{hip:[6,-28],lean:.44,head:-.3,hF:[33,-37],wa:1.95,fN:[-12,0,.45],fF:[17,0,0]}],[.72,{hip:[6,-27.6],lean:.48,head:-.3,hF:[31,-30],wa:2.2,fN:[-12,0,.45],fF:[17,0,0]}],[1,{}]]};
const ORC={thigh:15,shin:14,ank:3.8,hip:5,sh:[[-12.2,-20.4],[10.4,-21.4]],arm:[14.4,14],elbow:[1,-1],neck:[5.4,-23]};
function furRing(P,L,c,r=2.6){L.forEach(([x,y,a,l],i)=>{const q=[c,light(c,.14),dark(c,.2)][i%3],e=[x+Math.sin(a)*l,y+Math.cos(a)*l];P.part(S_.limb([x,y,r],[(x+e[0])/2+PX.rnd()-.5,(y+e[1])/2,r*.75],[e[0],e[1],.25]),q,MAT.hair,{r:r*.7,sh:.9,edge:.7});P.carve(grooves(.33,[[[x-.4,y],[e[0],e[1]]],[[x+.9,y],[e[0]+.3,e[1]-1]]]),.45);});}
function orcHead(P,sk){
  const dk=mix(sk,'#20301c',.5),wp='#8c1f1f';
  // far ear, topknot
  P.part(S_.blob([4.6,-3.6],[8.4,-6.6],[10.4,-7],[8.8,-3],[6,-.6]),dark(sk,.22),MAT.hide,{r:1.1});
  P.part(S_.limb([-2.6,-7,2],[-6,-12,2.3],[-10.6,-11.6,1.8],[-13,-6.4,.3]),'#1b161c',MAT.hair,{r:1.6});for(const f of[-1,0,1])P.carve(S_.tube(.35,[-2.8+f*.7,-8],[-6.2+f*.4,-12.4+f],[-10.8,-11.4+f],[-12.8,-7]),.5);
  P.part(S_.blob([-4.4,-9.2],[-2.2,-10.6],[-.6,-8],[-2.8,-6.6]),'#cbbd97',MAT.bone,{r:1,sh:.6});P.carve(S_.tube(.4,[-3.9,-8.4],[-1.7,-9.6]),.5);
  // skull, then a jaw like a shovel
  P.part(S_.blob([-6.8,-1],[-5.8,-5.8],[-2,-8.4],[3,-8],[6,-5],[7,-1.6],[7.2,2],[5,5],[-2,5],[-6,3]),sk,MAT.hide,{r:4.4,sh:1.7,edge:.4});
  P.part(S_.blob([-5.4,2.4],[-1,2.4],[4,2],[8.2,2.6],[9,5.4],[7.6,8.8],[3.6,10.4],[-1,9.4],[-4.8,6.4]),light(sk,.04),MAT.hide,{r:3.4,sh:1,edge:.45,fade:[-3,.6,-2,4]});
  P.hollow(S_.blob([-3.4,-2.6],[1.4,-3.2],[2.6,-1],[.6,.8],[-2.6,.4]),.62,.9);P.hollow(S_.blob([4.6,-3],[7,-2.6],[6.8,0],[5,.4]),.62,.7);
  P.carve(S_.tube(2,[-3.6,1.6],[-1,1.6],[1.4,2.6]),-.65);P.carve(S_.tube(.5,[-3.4,2.8],[-1,3.2],[.2,5]),.4);
  // brow: one heavy shelf
  P.part(S_.blob([-4.4,-3.6],[-1.4,-5.2],[2,-4.8],[4,-3.6],[5.4,-4.7],[7.2,-4.2],[7.4,-2.6],[5.2,-2.6],[3.8,-1.6],[2,-2.6],[-1.6,-2.8],[-4,-2.2]),light(sk,.03),MAT.hide,{r:1.5,sh:1.3,edge:.3});P.carve(S_.tube(.4,[-1.4,-6.4],[1.6,-6.2],[4.6,-6.4]),.45);P.carve(S_.tube(.45,[3.2,-4.6],[3.6,-3]),.6);
  // eyes, small and amber
  for(const [x,y,w] of[[.5,-1.35,1.3],[5.5,-1.35,.95]]){P.part(S_.blob([x-w,y+.3],[x-.2,y-.55],[x+w,y-.35],[x+.3,y+.6]),'#e9a62c',MAT.wet,{r:.7,sh:0,edge:.7});P.tint(S_.oval(x+.32,y,.36,.5),'#160a06',1,0);P.tint(S_.oval(x+.05,y-.25,.18,.18),'#fff4d0',1,0);P.tint(S_.tube(.55,[x-w-.2,y],[x-.1,y-.8],[x+w+.2,y-.6]),'#141a10',.95,.1);P.glow(x+.2,y,1.9,'#ffb52e',.4);}
  // nose: broad, broken once
  P.part(S_.blob([3,-2.2],[4.6,-2.2],[5.4,0],[6.9,1.6],[6.6,3],[4.6,3.1],[2.4,3.3],[1.6,2.2],[2.8,.2]),light(sk,.08),MAT.hide,{r:1.6,sh:1.1,edge:.3,fade:[3.6,-2.2,4,.2]});P.tint(S_.oval(2.9,2.7,.7,.45),'#0f1409',.95,.12);P.tint(S_.oval(5.6,2.6,.6,.4),'#0f1409',.95,.12);P.carve(S_.tube(.4,[2.8,-.6],[4.8,-.2]),.5);
  // mouth, teeth, tusks
  P.tint(S_.blob([-1,5.2],[3,4.6],[7.6,4.6],[8.4,5.4],[7,6.4],[3.4,6.8],[0,6.4]),'#210c0e',.95,.2);P.hollow(S_.blob([-1,5.2],[3,4.6],[7.6,4.6],[7,6.2],[3.4,6.6],[0,6.2]),.5,.3);
  for(let i=0;i<4;i++)P.part(S_.box(1.9+i*1.05,5.4,.9,1.2,.3),'#cdbf8f',MAT.bone,{r:.4,sh:.2});P.carve(S_.tube(1.5,[-1.2,7],[3,7.6],[7.8,6.8]),-.5);P.tint(S_.tube(1.1,[-1,6.8],[3,7.4],[7.6,6.6]),mix(sk,'#6a3a34',.5),.5,.3);
  P.part(S_.limb([.2,7.2,1.25],[-.3,4.8,1.05],[.5,1.7,.15]),'#e6d9ad',MAT.bone,{r:1.1,sh:1});P.part(S_.limb([7,6.9,1.1],[7.7,4.8,.9],[7.4,2.2,.15]),'#e6d9ad',MAT.bone,{r:1,sh:.9});P.tint(S_.oval(.2,6.8,1.4,.8),'#7a5a2c',.6,.5);P.tint(S_.oval(7,6.6,1.2,.8),'#7a5a2c',.6,.5);P.part(S_.tube(.75,[-.9,5.4],[.7,5.2]),'#8b7440',MAT.gold,{r:.4,sh:.3});
  P.hollow(S_.oval(3.6,9,2,.6),.35,.6);
  // war paint, scars, warts
  P.tint(S_.blob([-5.6,-3],[-1,-2.2],[-.4,1],[-3,2.4],[-5.6,.6]),wp,.62,.35);P.tint(S_.poly([-4,3],[-2.6,2.6],[-2,8],[-3,7.4]),wp,.5,.25);P.tint(S_.poly([-2,3.2],[-1,3.2],[-.6,8.4],[-1.5,8.2]),wp,.45,.25);
  P.carve(S_.tube(.4,[1.2,-7.4],[2.2,-5],[1.8,-3]),.5,{ao:.3});P.tint(S_.tube(.6,[1.2,-7.4],[2.2,-5],[1.8,-3]),'#a9b57e',.5,.12);
  for(const [x,y] of[[-3.8,-5.4],[4.8,8],[-4.4,4.6]])P.part(S_.oval(x,y,.5),light(sk,.12),MAT.hide,{r:.5,sh:.3});
  // near ear, notched and ringed
  P.part(S_.blob([-4.6,-1.4],[-8.4,-5.4],[-12.6,-7.6],[-11.2,-3.6],[-8.6,.4],[-5.2,2]),sk,MAT.hide,{r:1.5,sh:1.1});P.hollow(S_.blob([-5.6,-.6],[-8.6,-3.8],[-10.6,-5.4],[-9.2,-2.6],[-7,.2]),.6,.5);P.part(Object.assign(S_.of(oval(-8.9,1.4,1.2,1.4),[[-11,-1],[-7,4]],1),{w:.6}),'#c79a3c',MAT.gold,{r:.4,sh:.5});
}
function paintOrc(P,h,p){
  const q=p.wa;p={...p,hN:[p.hF[0]-Math.sin(q)*12.4,p.hF[1]+Math.cos(q)*12.4]}; // both hands on the haft
  const K=skeletonOf(ORC,p),sk='#66803f',sf=mix(sk,'#2c3a30',.35),lt='#4c3423',fur='#5a4636',ir='#6d7178';
  const leg=(L,far)=>{const t=far?'#41342a':'#574437',b=far?'#402d20':'#5d422e',f=far?dark(fur,.25):fur;
    P.at(L.a[0],L.a[1],L.t,1,()=>{P.part(S_.blob([-4.4,-3],[0,-4.4],[3.6,-2.4],[8.4,.6],[10.4,2.4],[10,3.8],[1,4],[-4.6,3.9]),b,MAT.leather,{r:2.5,sh:1.2});P.carve(S_.tube(.7,[-4.6,2.8],[3,3.1],[10,3]),.6);P.part(S_.blob([5.6,-.6],[8.8,.6],[10.6,2.6],[9.6,3.6],[6,3.2],[4.8,1.2]),ir,MAT.iron,{r:1.3,sh:.6});});
    P.bone(L.h,L.k,l=>{P.part(S_.limb([-.4,-1,6],[.4,l*.45,5.4],[0,l,4]),t,MAT.leather,{r:4.4,sh:1.8});P.carve(S_.tube(1.2,[-3,l*.7],[0,l*.86],[3,l*.7]),.8);P.carve(S_.tube(1,[-3,l*.5],[0,l*.62],[2.6,l*.5]),.5);P.carve(S_.tube(.5,[2.8,0],[2.4,l*.8]),.5);});
    P.bone(L.k,L.a,l=>{P.part(S_.blob([-3.6,-1],[0,-2],[4,-1],[4.4,l*.4],[3.4,l+1],[-3.4,l+1],[-4.6,l*.4]),b,MAT.leather,{r:3.2,sh:1.4});for(let i=0;i<3;i++){P.carve(S_.tube(.9,[-4.4,l*(.3+i*.2)],[0,l*(.42+i*.2)],[4.2,l*(.3+i*.2)]),.8);P.carve(S_.tube(.8,[4.2,l*(.36+i*.2)],[0,l*(.48+i*.2)],[-4.2,l*(.36+i*.2)]),.5);}
      furRing(P,[-3.8,-2.2,-.6,1,2.6,4].map((x,i)=>[x,.6+(i&1)*.6,(x*.06),5+PX.rnd()*1.5]),f,1.9);});
    P.at(L.k[0]+.8,L.k[1]-.6,0,1,()=>{P.part(S_.blob([-3.2,-3],[.4,-4.2],[3.8,-2.8],[4,1.4],[.8,4],[-2.8,2]),far?dark(ir,.3):ir,MAT.iron,{r:2,sh:1.2});P.part(S_.poly([-.6,-1.2],[2.8,-.6],[-.2,1.4]),light(ir,.1),MAT.iron,{r:.8,sh:.7});});};
  leg(K.LF,1);
  const arm=(A,far)=>{const s=far?sf:sk;P.bone(A.s,A.e,l=>{P.part(S_.blob([-4.8,-1],[0,-3.6],[5,-1],[5.2,l*.4],[3.8,l*.86],[0,l+1.6],[-3.6,l*.86],[-5.2,l*.42]),s,MAT.hide,{r:3.8,sh:1.8});
      P.part(S_.blob([-3.6,l*.28],[0,l*.16],[4.6,l*.3],[4.6,l*.62],[1.4,l*.86],[-2.6,l*.7]),light(s,.05),MAT.hide,{r:2.4,sh:.6,sk:.45,edge:.25});P.carve(S_.tube(.35,[1.6,l*.24],[2.2,l*.5],[1.4,l*.8]),-.45);});};
  const fore=(A,far)=>{const s=far?sf:sk;P.bone(A.e,A.h,l=>{P.part(S_.blob([-3.2,-1.6],[0,-2.6],[3.4,-1.4],[4.6,l*.28],[2.9,l*.85],[-2.7,l*.85],[-4.4,l*.28]),s,MAT.hide,{r:3,sh:1.5});P.carve(S_.tube(1.2,[-1.6,0],[-1.2,l*.4]),.5,{ao:.35});
      P.part(S_.blob([-4.2,l*.3],[0,l*.24],[4.1,l*.3],[3.2,l*.84],[0,l*.9],[-3.2,l*.84]),'#4b3122',MAT.leather,{r:2,sh:1.1});for(const y of[.38,.72])P.part(S_.tube(1.3,[-3.9+y,l*y],[0,l*(y+.05)],[3.9-y,l*y]),ir,MAT.iron,{r:.7,sh:.6});
      for(const x of[-2,.4,2.6])P.part(S_.poly([x-.9,l*.6],[x+.2,l*.46],[x+1,l*.62]),'#8d9198',MAT.iron,{r:.6,sh:.7});});};
  arm(K.F,1);leg(K.LN,0);
  P.at(K.h[0],K.h[1],K.l,1,()=>{const b=-K.br;
    // hide skirt under a broad belt
    P.part(S_.poly([-10,-2],[9.6,-2],[11,6],[9,5.4],[8,10],[5.6,7],[3.6,12],[1.6,8.8],[-1,14],[-3,9],[-5.6,12],[-7,7.6],[-9.6,9.6],[-10.8,4]),'#5b3b26',MAT.hide,{r:2,c2:'#2c1c14',sh:2});for(const x of[-6.6,-2,2.6,6.6])P.carve(S_.tube(1.2,[x,0],[x*1.05,9]),.8);
    // trunk
    P.part(S_.blob([-9.4,-1],[0,1],[9.2,-1.2],[10.2,-9],[12,-17+b],[9.6,-23.4+b],[1,-25.4+b],[-9,-23.4+b],[-13,-17.6+b],[-10.6,-9]),sk,MAT.hide,{r:6,sh:2});
    P.part(S_.blob([-7.6,-2.4],[-1,-.6],[6.8,-2.4],[7.6,-7],[3,-10],[-4,-10],[-8.2,-7]),light(sk,.08),MAT.hide,{r:4.4,sh:0,edge:.12}); // belly
    P.part(S_.blob([-11.4,-18.4+b],[-6,-21.4+b],[.6,-20.6+b],[2.4,-15],[-.6,-10.6],[-6.4,-9.8],[-11,-12.6]),light(sk,.05),MAT.hide,{r:4,sh:1.4,sk:.55,edge:.3});
    P.part(S_.blob([3.6,-20.6+b],[8.2,-21.2+b],[11.2,-17.6+b],[10,-12],[6,-10.4],[3.2,-14]),light(sk,.02),MAT.hide,{r:3.4,sh:1.3,sk:.55,edge:.3});
    P.carve(S_.tube(.7,[2.2,-9.6],[2,-1.8]),.7);for(const y of[-7.6,-4.8])P.carve(S_.tube(.6,[-4.6,y+.4],[-1,y+1],[2,y],[5.4,y+.6]),.42);P.tint(S_.oval(-6.4,-12,1,.8),mix(sk,'#5a3a2c',.7),.6,.3);P.tint(S_.oval(7.6,-12.4,.8,.7),mix(sk,'#5a3a2c',.7),.6,.3);
    for(const [x,y,l] of[[-8.6,-15.6,5],[-7.6,-13.8,5]]){P.carve(S_.tube(.5,[x,y],[x+l,y+2]),.5,{ao:.3});P.tint(S_.tube(.7,[x,y],[x+l,y+2]),'#a5a874',.45,.15);}
    P.tint(S_.poly([4.4,-19],[6.2,-19],[7.4,-6],[6,-6.6]),'#8c1f1f',.42,.4);
    // strap and iron boss
    P.part(S_.blob([-10.6,-22],[-7.6,-23],[2.6,-11.6],[8.6,-3.4],[6.2,-2],[-.4,-9]),lt,MAT.leather,{r:1.1,sh:1.3});P.carve(S_.tube(.35,[-9.2,-21.8],[1,-10.8],[7.2,-3]),.4);
    P.part(S_.oval(-.2,-11.6,3.5,3.6),ir,MAT.iron,{r:1.8,sh:1.1});P.part(S_.oval(-.2,-11.6,1.7,1.8),light(ir,.15),MAT.iron,{r:1.5,sh:.5});for(let i=0;i<6;i++){const a=i*1.047;P.part(S_.oval(-.2+Math.cos(a)*2.6,-11.6+Math.sin(a)*2.7,.42),'#a4a9ae',MAT.iron,{r:.4,sh:.2});}
    P.part(S_.blob([-10,-4],[0,-2],[9.6,-4.2],[10,-.2],[0,2],[-10.4,0]),lt,MAT.leather,{r:1.5,sh:1.5});for(const y of[-3,.2])P.carve(S_.tube(.35,[-9.8,y],[0,y+1.7],[9.6,y-.2]),.4);
    P.part(S_.blob([-1.6,-4],[2,-5],[5.6,-4],[5.2,.6],[2,3.6],[-1.2,.8]),'#a99a72',MAT.bone,{r:1.7,sh:1});P.hollow(S_.oval(.7,-1.8,1,.9),.95,.3);P.hollow(S_.oval(3.5,-1.8,.9,.9),.95,.3);P.hollow(S_.poly([1.7,.4],[2.2,-.8],[2.7,.4]),.9,.2);
    for(const x of[-7.6,-4.4,7.4])rivet(P,x,-1.9+Math.abs(x)*-.05,'#8d9198',.8);
    P.part(S_.blob([-9.6,-.4],[-6.8,-.2],[-6.6,4.4],[-8.4,5.6],[-10.2,4]),'#5a3d28',MAT.leather,{r:1.3,sh:1});
  });
  // fur across the shoulders
  P.at(K.neck[0],K.neck[1],K.l,1,()=>{P.part(S_.limb([-3,3,5.4],[2.4,-2.4,4.8]),sf,MAT.hide,{r:3.6});furRing(P,[[-16,2.4,-.5,7],[8,1.6,.5,6],[-13,.8,-.35,7.4],[5.4,2,.3,6.4],[-10,.2,-.2,7],[2.6,2.8,.1,6],[-7,.6,-.1,6.4],[-4,1.6,0,6],[-.8,2.6,.05,5.6]],fur,2.7);});
  // shoulder iron
  P.at(K.F.s[0]+.8,K.F.s[1]-.8,.2,.9,()=>{P.part(S_.blob([-5,1.6],[-4,-3.6],[1,-5.4],[5.6,-2.6],[6,2.4],[1,4]),dark(ir,.15),MAT.iron,{r:2.8,sh:1.3});P.part(S_.tube(1,[-4.8,1.8],[1,3.8],[5.8,2.2]),'#8b7a58',MAT.iron,{r:.6,sh:.4});});
  P.at(K.neck[0]+3.4,K.neck[1]-4.6,K.l*.3+p.head,1.02,()=>orcHead(P,light(sk,.04)));
  const near=()=>{arm(K.N,0);fore(K.N,0);};
  fore(K.F,1);
  P.at(K.F.h[0],K.F.h[1],p.wa,1,()=>{ARMS.greataxe(P);fist(P,sf,MAT.hide,{w:1.16});});
  near();P.at(K.F.h[0]-Math.sin(p.wa)*12.4,K.F.h[1]+Math.cos(p.wa)*12.4,p.wa,1,()=>{fist(P,sk,MAT.hide,{w:1.22});});
  P.at(K.N.s[0]-.6,K.N.s[1]-.6,K.l*.4-.12,1.06,()=>{P.part(S_.blob([-6.4,2.4],[0,.6],[6.2,2.2],[6,6.4],[0,8],[-6,6.6]),dark(ir,.12),MAT.iron,{r:2,sh:1.6});
    P.part(S_.blob([-7,2],[-5.8,-3.6],[-.6,-6],[5.2,-4.2],[7,1.4],[3.4,3.6],[-3.4,3.8]),ir,MAT.iron,{r:3.6,sh:1.5});P.part(S_.tube(1.2,[-6.8,2.2],[-3.4,3.9],[3.4,3.7],[6.8,1.6]),'#8b7a58',MAT.iron,{r:.7,sh:.6});
    for(const [x,y,a] of[[-4.2,-3,-.5],[.2,-4.6,0],[4.2,-3,.45]])P.at(x,y,a,1,()=>P.part(S_.poly([-1.3,.8],[0,-6],[1.3,.8]),'#9aa0a6',MAT.iron,{r:.9,sh:1}));P.tint(S_.oval(-3,1,2.6,1.6),RUST,.55,1);P.tint(S_.oval(3,-1.4,2,1.6),RUST,.4,1);P.carve(S_.tube(.5,[-1,-3],[1.6,-.6]),.7);});
}

// ── one door, as bakeHero and bakeCreature have; null when a figure has no new form yet ──
const CASTBOX=[140,134,62,122];
// keep only the painted part of the board, and the torch layers at half size: a fifth of the memory
function trimmed(P,r){
  const {A,W,H,s}=P;let a=W,b=H,c=0,d=0;for(let y=0;y<H;y++)for(let x=0;x<W;x++)if(A[y*W+x]>.02){if(x<a)a=x;if(x>c)c=x;if(y<b)b=y;if(y>d)d=y;}
  const m=Math.ceil(3*s);a=Math.max(0,a-m)&~1;b=Math.max(0,b-m)&~1;c=Math.min(W,c+m);d=Math.min(H,d+m);const w=Math.max(2,(c-a+1)&~1),h=Math.max(2,(d-b+1)&~1);
  const cut=(im,k)=>{const o=newCanvas(w*k,h*k),x=o.getContext('2d');x.imageSmoothingQuality='high';x.drawImage(im,a,b,w,h,0,0,w*k,h*k);return o;};
  return {c:cut(r.c,1),lit:r.lit.map(l=>cut(l,.5)),ox:P.ox-a/s,oy:P.oy-b/s,s,w:w/s,h:h/s,glows:P.glows};
}
let NEWCAST=true;
const CAST_IDS={skeleton:1,orc:1};
const castHas=h=>h.race==='human'&&h.cls==='fighter'&&h.sex==='m'&&(!h.weapon||h.weapon==='none'||gearRoot(h.weapon)==='Longsword')&&!h.armor&&!h.helm&&!h.cloak&&!h.boots&&(!h.shield||gearRoot(h.shield)==='Wooden Shield');
const castReady=(id,h,p)=>castFigure(id,h,p,ART_SCALE,null,true);
function castFigure(id,h,pose='i0',s=ART_SCALE,fire,peek){
  const f=fire||(typeof B!=='undefined'?hexRGB(B.fire):[255,160,70]);
  let key,paint,o={};
  if(id==='hero'){if(!castHas(h))return null;key='F'+(h.shield?'s':'')+(h.weapon==='none'?'n':'');paint=P=>paintFighter(P,h,poseFor(MOVES.sword,pose));}
  else if(id==='skeleton'){key='S';paint=P=>paintSkeleton(P,{shield:1},poseFor(MOVES.bones,pose));o={rim:'#8fb8e0'};}
  else if(id==='orc'){key='O';paint=P=>paintOrc(P,{},poseFor(MOVES.axe,pose));o={h:72};}
  else return null;
  const k='cast|'+key+pose+'|'+f+'@'+s.toFixed(2);if(peek)return BAKED.has(k);let b=BAKED.get(k);if(b){BAKED.delete(k);BAKED.set(k,b);return b;}
  const [w,H,ox,oy]=CASTBOX,P=new Sculpt(w,H,ox,oy,s);PX.reseed(key.length*97+key.charCodeAt(0));paint(P);const r=P.light({fire:f.map(v=>Math.min(255,v*1.08)),...o});
  b=trimmed(P,r);BAKED.set(k,b);if(BAKED.size>420)BAKED.delete(BAKED.keys().next().value);return b;
}

// ── STRIDE, SWING AND TORCHLIGHT ── what the frame loop needs to know about a figure, kept off the saved game
const STAGE=new WeakMap();
function stageOf(o){let s=STAGE.get(o);if(!s)STAGE.set(o,s={ph:0,av:-1,hit:null,l:[0,0,0,0],x:null,y:null});return s;}
// o: the hero or a foe. dt in frames. → the pose to paint and how far the blow carries the body
const ATK_LEN=24;
function castMove(o,moving,seed,F){
  const s=stageOf(o),x=o.rx??o.x,y=o.ry??o.y,hit=o.lunge||o.swing||null;
  if(s.x!==null){const d=Math.hypot(x-s.x,y-s.y);if(d<1.5)s.ph+=d*WALK_N*.8;}s.x=x;s.y=y;
  if(hit&&hit!==s.hit&&!(s.av>=0&&s.av<.3)){s.av=0;s.dx=hit.dx;s.dy=hit.dy;}s.hit=hit;
  if(s.av>=0){s.av+=F/ATK_LEN*(s.av<.4?1.5:s.av>.7?1:.95);if(s.av>=1)s.av=-1;}
  if(s.av>=0){const k=s.av<.3?-.18*Math.sin(s.av/.3*Math.PI):Math.sin(Math.min(1,(s.av-.3)/.7)*Math.PI);return {pose:'a'+Math.min(ATK_N-1,Math.round(s.av*(ATK_N-1))),dx:(s.dx||0)*k*13,dy:(s.dy||0)*k*11};}
  if(moving)return {pose:'w'+(Math.floor(s.ph)%WALK_N),dx:0,dy:0};
  s.ph=0;return {pose:'i'+(Math.floor(torchPhase*.8+seed)&3),dx:0,dy:0};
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
function blitLit(b,x,y,o,L){
  blit(b,x,y,o);if(!b.lit||o.white||LOW())return;
  ctx.save();ctx.globalCompositeOperation='lighter';const f=o.flip,fk=1+Math.sin(torchPhase*2.1)*.05+Math.sin(torchPhase*5.3)*.04;
  [f?L[1]:L[0],f?L[0]:L[1],L[2],L[3]].forEach((v,i)=>{if(v<.03)return;blit({...b,c:b.lit[i]},x,y,{...o,a:Math.min(1,v*fk)*(o.a??1)});});ctx.restore();
}

// paint poses ahead of need, one at a time, while nothing is moving
const POSE_LIST=[...Array(ATK_N).keys()].map(i=>'a'+i).concat([...Array(WALK_N).keys()].map(i=>'w'+i),['i0','i1','i2','i3']);
let warmAt=0;
function warmCast(ts){
  if(!NEWCAST||ts<warmAt)return;warmAt=ts+70;
  if([G,...ENEMIES].some(o=>{const s=STAGE.get(o);return s&&s.av>=0||Math.abs(o.x-(o.rx??o.x))+Math.abs(o.y-(o.ry??o.y))>.03;}))return;
  const me=heroNow(),L=[];if(castHas(me))L.push(['hero',me]);for(const id in CAST_IDS)if(ENEMIES.some(e=>!e.dead&&e.id===id))L.push([id,null]);
  for(const [id,h] of L)for(const p of POSE_LIST)if(!castReady(id,h,p)){castFigure(id,h,p);return;}
  warmAt=ts+1500;
}
