"use strict";
// ═══════════════════════════════════════════════════════════════
//  FOLK — everyone who walks on two legs: bodies, moves, outfits, faces
// ═══════════════════════════════════════════════════════════════

// ── MOVES ── a pose is a few numbers, so any two can be blended
// hip, lean, head; fN fF ankles [x,y,toe]; hN hF hands; wa weapon angle, 0 is up; fl cloth trailing. N is the side nearer the reader
function gait(u,st,lift){ // one foot around its loop: planted going back, lifted coming forward
  u=((u%1)+1)%1;
  if(u<.56){const t=u/.56;return [st*(1-2*t),0,t<.16?-.34*(1-t/.16):t>.62?.62*((t-.62)/.38):0];}
  const t=(u-.56)/.44,e=smooth(t);return [st*(2*e-1),-lift*Math.sin(Math.PI*Math.min(1,t*1.08)),lerp(.72,-.34,smooth(t*1.25))];
}
// a smooth path through timed key poses, with no stop at each one
function keyed(K,t){
  let j=0;while(j<K.length-2&&t>K[j+1][0])j++;const a=K[j],b=K[j+1],p=K[Math.max(0,j-1)],n=K[Math.min(K.length-1,j+2)],d=b[0]-a[0],u=Math.max(0,Math.min(1,(t-a[0])/d)),u2=u*u,u3=u2*u;
  const h0=2*u3-3*u2+1,h1=u3-2*u2+u,h2=3*u2-2*u3,h3=u3-u2,ta=j?d/(b[0]-p[0]):0,tb=j<K.length-2?d/(n[0]-a[0]):0;
  const f=(A,B,P,N)=>h0*A+h1*(B-P)*ta*.8+h2*B+h3*(N-A)*tb*.8,o={};
  for(const k in a[1]){const A=a[1][k],B=b[1][k],P=p[1][k],N=n[1][k];o[k]=Array.isArray(A)?A.map((v,i)=>f(v,B[i],P[i],N[i])):f(A,B,P,N);}
  return o;
}
function moves(b,w,keys,x={}){
  b={br:0,fl:0,...b};const K=keys.map(([t,q])=>[t,{...b,...q}]);
  return {rest:b,pace:.62,...x,
    idle(t){const br=.5-.5*Math.cos(t),s=Math.sin(t*.5);return {...b,br,hip:[b.hip[0]+s*.5,b.hip[1]+br*.35],lean:b.lean+s*.01,head:b.head+Math.sin(t*.37)*.035,hN:[b.hN[0]+s*.4,b.hN[1]-br*.7],hF:[b.hF[0]+s*.4,b.hF[1]-br*.8],wa:b.wa+Math.sin(t*.5+.7)*.025,fl:b.fl+s*.5};},
    sleep(t){const p=this.idle(t);return {...p,lean:p.lean+.16,head:p.head+.34,hip:[p.hip[0],p.hip[1]+1.2]};},
    walk(u){const a=Math.cos(u*2*Math.PI),n=gait(u,w.st,w.lift),f=gait(u+.5,w.st,w.lift),bob=Math.cos(u*4*Math.PI+.5),A=Math.cos(u*2*Math.PI-.35);
      return {...b,br:.4,hip:[b.hip[0]+w.fwd,b.hip[1]+w.dip+bob*w.bob],lean:b.lean+w.lean+bob*.012,head:b.head-w.lean*.6-bob*.02,fN:[n[0]+b.fN[0]*.5,n[1],n[2]],fF:[f[0]+b.fF[0]*.5,f[1],f[2]],
        hN:[b.hN[0]-A*w.arm+w.fwd,b.hN[1]-Math.abs(A)*w.arm*.18],hF:[b.hF[0]+A*w.arm*w.far+w.fwd,b.hF[1]-Math.abs(A)*w.arm*.12],wa:b.wa+A*w.sway,fl:b.fl+w.fl};},
    atk:t=>keyed(K,t)};
}
const HUMAN={thigh:16.8,shin:15.4,ank:3.4,hip:3.5,sh:[[-8.8,-19],[7.8,-19.4]],arm:[11.4,11],elbow:[1,1],neck:[1.2,-21.8],head:[.9,-8.1],hs:.95,kb:1,kt:1};
const body=o=>{const l=o.leg||1,b=o.bulk||1,t=o.torso||1,a=o.arm||1,H=HUMAN;return {...H,thigh:H.thigh*l,shin:H.shin*l,ank:H.ank*(.5+l*.5),hip:H.hip*b,sh:H.sh.map(q=>[q[0]*b,q[1]*t]),arm:H.arm.map(v=>v*a),neck:[H.neck[0]*b,H.neck[1]*t],head:[.9,-8.1*(o.head||1)+(o.sunk||0)],hs:.95*(o.head||1),kb:b,kt:t,kl:l,hunch:o.hunch||0};};
const STAND=35.6;
function fit(p,B){ // moves are written for a human; carry them over to longer, shorter and wider bodies
  const sum=B.thigh+B.shin+B.ank,l=sum/STAND,b=Math.sqrt(B.kb),H=skeletonOf(HUMAN,p),lean=p.lean+B.hunch,hip=[p.hip[0]*b,-(sum-.6)+(p.hip[1]+35)*l],K=skeletonOf(B,{...p,hip,lean}),r=(B.arm[0]+B.arm[1])/22.4;
  const hand=(h,a,c)=>[c[0]+(h[0]-a[0])*r,c[1]+(h[1]-a[1])*r];
  return {...p,hip,lean,head:p.head-B.hunch*.7,fN:[p.fN[0]*b,p.fN[1]*l,p.fN[2]],fF:[p.fF[0]*b,p.fF[1]*l,p.fF[2]],hN:hand(p.hN,H.N.s,K.N.s),hF:hand(p.hF,H.F.s,K.F.s)};
}
const W0={st:9.4,lift:5.4,bob:.9,dip:.9,fwd:1,lean:.09,arm:5,far:.5,sway:.07,fl:2.6};
const STANCE={hip:[-1,-35],lean:.03,head:.02,fN:[-7.4,0,0],fF:[6.6,0,0],hN:[-15.5,-33],hF:[13,-39],wa:-.24};
const MOVE={
  slash:moves(STANCE,W0,[[0,{}],[.22,{hip:[-4,-33.2],lean:-.2,head:.12,hN:[-20,-57],hF:[13,-43],wa:-1.05,fN:[-9,0,0],fF:[7,-1.5,-.2],fl:-2}],[.4,{hip:[2,-33.6],lean:.08,hN:[0,-75],hF:[12,-39],wa:.12,fN:[-9,0,.25],fF:[13,-1,-.25],fl:2.5}],
    [.55,{hip:[6.5,-31],lean:.32,head:-.18,hN:[30,-48],hF:[6,-35],wa:1.62,fN:[-10,0,.5],fF:[15,0,0],fl:6}],[.7,{hip:[6.5,-30.6],lean:.36,head:-.2,hN:[24,-29],hF:[4,-34],wa:2.3,fN:[-10,0,.5],fF:[15,0,0],fl:4.5}],[1,{}]]),
  thrust:moves({...STANCE,hip:[-1.5,-34.4],hN:[-9,-40],hF:[11,-44],wa:.62,fN:[-8.6,0,0],fF:[7.4,0,0]},{...W0,sway:.05},[[0,{}],[.24,{hip:[-5,-32.4],lean:-.12,head:.08,hN:[-17,-46],hF:[14,-50],wa:1.32,fN:[-10,0,0],fF:[6,-1.4,-.2],fl:-1.5}],
    [.46,{hip:[8,-29.6],lean:.3,head:-.2,hN:[31,-47],hF:[-8,-44],wa:1.5,fN:[-12,0,.55],fF:[18,0,0],fl:7}],[.62,{hip:[8.4,-29.2],lean:.32,head:-.2,hN:[32,-46],hF:[-9,-43],wa:1.53,fN:[-12,0,.55],fF:[18,0,0],fl:5}],[1,{}]]),
  chop:moves({...STANCE,hip:[-1.6,-34.2],lean:.08,hF:[11,-41],hN:[0,0],wa:.42,fN:[-8.4,0,0],fF:[7.6,0,0]},{...W0,arm:1.6,far:1,sway:.08},[[0,{}],[.24,{hip:[-5,-33],lean:-.18,head:.1,hF:[-3,-69],wa:-.95,fN:[-10,0,0],fF:[7,-2,-.25],fl:-2}],[.4,{hip:[0,-33.4],lean:.04,hF:[11,-72],wa:.35,fN:[-10,0,.2],fF:[12,-1.5,-.25],fl:2}],
    [.55,{hip:[6,-30],lean:.4,head:-.28,hF:[31,-40],wa:1.95,fN:[-11,0,.45],fF:[16,0,0],fl:6}],[.72,{hip:[6,-29.6],lean:.44,head:-.28,hF:[29,-33],wa:2.2,fN:[-11,0,.45],fF:[16,0,0],fl:4}],[1,{}]]),
  staff:moves({...STANCE,hN:[-15,-37],hF:[11.5,-35],wa:-.05},{...W0,st:8,arm:3.4,sway:.09},[[0,{}],[.26,{hip:[-3,-34],lean:-.12,head:.08,hN:[-13,-52],hF:[8,-44],wa:-.3,fF:[7,-1,-.15],fl:-2}],[.5,{hip:[4,-32.6],lean:.2,head:-.12,hN:[17,-50],hF:[21,-50],wa:.75,fN:[-9,0,.4],fF:[13,0,0],fl:6}],[.68,{hip:[4,-32.6],lean:.2,head:-.1,hN:[16,-50],hF:[22,-51],wa:.7,fN:[-9,0,.4],fF:[13,0,0],fl:4}],[1,{}]]),
  bow:moves({...STANCE,hN:[-12,-34],hF:[14,-41],wa:.12},{...W0,arm:4},[[0,{}],[.2,{hip:[-2,-34],lean:-.02,head:-.02,hN:[15,-51],hF:[25,-52],wa:.02,fN:[-9,0,0],fF:[8,0,0]}],[.46,{hip:[-3,-33.6],lean:-.08,head:.02,hN:[-3,-55],hF:[27,-53],wa:.0,fN:[-10,0,0],fF:[9,0,0],fl:-1}],[.56,{hip:[-3,-33.6],lean:-.08,head:.02,hN:[-12,-55],hF:[28,-53],wa:-.05,fN:[-10,0,0],fF:[9,0,0],fl:2}],[.74,{hip:[-2.4,-34],lean:-.04,hN:[-13,-48],hF:[24,-50],wa:.1,fN:[-10,0,0],fF:[9,0,0],fl:1}],[1,{}]]),
  // empty hands: a raking lunge
  claw:moves({...STANCE,hN:[-11,-33],hF:[14,-38],wa:0},{...W0,arm:5.4,far:.8},[[0,{}],[.24,{hip:[-4,-33],lean:-.14,head:.1,hN:[-14,-60],hF:[9,-62],fN:[-9,0,0],fF:[7,-2,-.2],fl:-2}],[.42,{hip:[3,-32.6],lean:.16,hN:[14,-64],hF:[24,-62],fN:[-9,0,.3],fF:[13,-1,-.2],fl:3}],[.56,{hip:[7,-30.4],lean:.36,head:-.22,hN:[29,-42],hF:[31,-38],fN:[-11,0,.5],fF:[16,0,0],fl:7}],[.72,{hip:[6.4,-30.6],lean:.34,head:-.2,hN:[20,-27],hF:[25,-26],fN:[-11,0,.5],fF:[16,0,0],fl:4}],[1,{}]]),
  // dragging, arms out: the dead
  shamble:moves({...STANCE,hip:[-1,-33.6],lean:.14,head:.12,hN:[12,-46],hF:[19,-48],wa:0},{...W0,st:6.4,lift:2.4,bob:.7,lean:.05,arm:1.8,far:-1,fl:1},[[0,{}],[.26,{hip:[-3,-33],lean:-.02,head:.22,hN:[2,-60],hF:[10,-62],fF:[7,-1,-.1]}],[.52,{hip:[6,-30.8],lean:.4,head:-.12,hN:[30,-44],hF:[33,-44],fN:[-10,0,.5],fF:[14,0,0],fl:4}],[.7,{hip:[6,-30.8],lean:.4,head:-.16,hN:[27,-32],hF:[30,-33],fN:[-10,0,.5],fF:[14,0,0],fl:3}],[1,{}]],{pace:.7}),
};

// ── THE BUILDER ── o: {key, B body, M moves, A art, grip near|both|bow|none, box, light}
const PERSON=[140,134,62,122];
function person(o){
  const B=o.B,A=o.A,M=o.M,g=o.grip||'near',gap=o.gap||12.4,kb=B.kb,kt=B.kt,capeY=o.capeY||[-1.2,-20];
  const rig=p0=>{
    let p=o.raw?{...p0}:fit(p0,B);const h=p0.hurt||0;if(h){p.lean-=.2*h;p.head-=.16*h;p.hip=[p.hip[0]-2.4*h,p.hip[1]+.6*h];p.hN=[p.hN[0]-3*h,p.hN[1]-2*h];p.hF=[p.hF[0]-3*h,p.hF[1]-2*h];}
    if(g==='both')p.hN=[p.hF[0]-Math.sin(p.wa)*gap,p.hF[1]+Math.cos(p.wa)*gap];
    const K=skeletonOf(B,p),F={},fl=p.fl,t=p.t||0,br=p.br||0,leg=(n,L)=>{F['th'+n]=[...L.h,along(L.h,L.k)];F['sh'+n]=[...L.k,along(L.k,L.a)];F['ft'+n]=[...L.a,L.t];},arm=(n,L)=>{F['up'+n]=[...L.s,along(L.s,L.e)];F['fo'+n]=[...L.e,along(L.e,L.h)];};
    leg('N',K.LN);leg('F',K.LF);arm('N',K.N);arm('F',K.F);
    F.haN=[...K.N.h,g==='near'||g==='both'?p.wa:F.foN[2]*.8-.2];F.haF=[...K.F.h,g==='both'||g==='bow'?p.wa:F.foF[2]*.8];
    if(g==='both')F.haN=[K.F.h[0]-Math.sin(p.wa)*gap,K.F.h[1]+Math.cos(p.wa)*gap,p.wa];
    F.torso=[...K.h,K.l,1,1+br*.012];F.back=[...K.h,K.l+(fl)*.006];F.skirt=[...K.h,K.l*.45];
    F.neck=[...K.neck,K.l];const hr=K.l*.5+p.head,hd=spin(B.head[0],B.head[1],K.l*.55);F.head=[K.neck[0]+hd[0],K.neck[1]+hd[1],hr];F.hair=F.head;
    F.shoN=[...K.N.s,K.l*.6-.1+(F.upN[2]-o.a0)*.16];F.shoF=[...K.F.s,K.l*.6+.12+(F.upF[2]-o.a1)*.16];
    F.shield=[K.F.h[0]+1.2,K.F.h[1]+.5,K.l*.5+.05+(F.foF[2]-o.a2)*.22];
    const flow=(amp,pow,ph,L)=>{const f=q=>[-fl*amp*Math.pow(q,pow)+Math.sin(t*1.7-q*3.6+ph)*(.35+Math.abs(fl)*.22)*q,1+q*.012*Math.abs(fl),-Math.max(0,Math.abs(fl)-1)*.32*q*q];return f;};
    const cp=K.add(capeY.map((v,i)=>v*(i?kt:kb)));F.cape=Object.assign([...cp,K.l*.55],{warp:flow(2.1,1.5,0),len:o.capeL||48});F.cape2=Object.assign([...cp,K.l*.6],{warp:flow(1.5,1.4,.8),len:o.capeL||48});
    const mid=(p.fN[0]+p.fF[0])/2-o.mid,wide=(Math.abs(p.fF[0]-p.fN[0])-o.wide)/26,down=-K.h[1];
    F.robe=Object.assign([K.h[0],K.h[1],K.l*.2],{warp:q=>[mid*.8*q*q-K.h[0]*.35*q-fl*.55*q*q+Math.sin(t*1.7-q*4)*(.25+Math.abs(fl)*.18)*q,1+Math.max(-.12,wide*.34)*q,0],len:down});
    F.tail=Object.assign([...K.add([-3,-1]),K.l*.5+Math.sin(t*.9)*.05-fl*.012],{warp:q=>[Math.sin(t*1.3-q*3)*1.6*q-fl*.8*q,1,0],len:18});
    F.pack=[...K.add([-9*kb,-14*kt]),K.l+Math.sin(p.fl)*.01-fl*.012];
    if(o.places)o.places(F,K,p,t);
    if(o.ghostly){}
    return F;
  };
  o.a0=o.a1=o.a2=o.mid=o.wide=0;{const p=o.raw?M.rest:fit(M.rest,B),F=rig(M.rest);o.a0=F.upN[2];o.a1=F.upF[2];o.a2=F.foF[2];o.mid=(p.fN[0]+p.fF[0])/2;o.wide=Math.abs(p.fF[0]-p.fN[0]);}
  const paint=(P,F)=>{
    const on=(n,fn,q)=>P.on(n,F[n],fn,q),sc=fn=>P.at(0,0,0,[kb,kb],fn),L=B.thigh/kb,S=B.shin/kb,U=B.arm[0]/kb,R=B.arm[1]/kb,J={ink:o.joint??.6};
    if(A.back)on('back',()=>P.at(0,0,0,[kb,kt],()=>A.back(P)));if(A.cape)on('cape',()=>A.cape(P),{ink:.7});if(A.cape2)on('cape2',()=>A.cape2(P),{ink:.7});if(A.pack)on('pack',()=>A.pack(P));if(A.tail)on('tail',()=>A.tail(P));
    const leg=(n,f)=>{on('ft'+n,()=>sc(()=>A.foot(P,f)),J);if(A.robe)return;on('th'+n,()=>sc(()=>A.thigh(P,L,f)),J);on('sh'+n,()=>sc(()=>A.shin(P,S,f)),J);};
    const up=(n,f)=>on('up'+n,()=>sc(()=>A.upper(P,U,f)),J),fore=(n,f)=>on('fo'+n,()=>sc(()=>A.fore(P,R,f)),J);
    leg('F',1);if(A.sleeveBack)A.sleeveBack(P,F);up('F',1);if(g!=='both'&&!o.armsOver)fore('F',1);if(g==='near'&&!o.shield&&!o.armsOver)on('haF',()=>sc(()=>A.palm(P,1)));
    if(!A.robe)leg('N',0);
    if(A.skirt)on('skirt',()=>P.at(0,0,0,[kb,kb],()=>A.skirt(P)));
    if(A.robe){leg('N',0);on('robe',()=>P.at(0,0,0,[kb,1],()=>A.robe(P,-F.torso[1])));}
    on('torso',()=>P.at(0,0,0,[kb,kt],()=>A.torso(P)));
    if(A.neck)on('neck',()=>P.at(0,0,0,kb,()=>A.neck(P)));
    if(A.shoulder&&!o.bareFar)on('shoF',()=>sc(()=>A.shoulder(P,1)));
    if(g==='bow'){on('haF',()=>{o.weapon(P);sc(()=>A.grip(P,1));});}
    if(o.shield)on('shield',()=>o.shield(P));
    on('head',()=>P.at(0,0,0,B.hs,()=>A.head(P)));
    if(o.armsOver){fore('F',1);on('haF',()=>sc(()=>A.palm(P,1)));}
    if(g==='both'){fore('F',1);on('haF',()=>{o.weapon(P);sc(()=>A.grip(P,1));});}
    up('N',0);
    if(g==='near'){if(o.foreOver){on('haN',()=>{o.weapon&&o.weapon(P);sc(()=>A.grip(P,0));});fore('N',0);}else{fore('N',0);on('haN',()=>{o.weapon&&o.weapon(P);sc(()=>o.weapon?A.grip(P,0):A.palm(P,0));});}}
    else{fore('N',0);on('haN',()=>sc(()=>g==='both'?A.grip(P,0):A.palm(P,0)));}
    if(A.shoulder)on('shoN',()=>sc(()=>A.shoulder(P,0)));
    if(o.extra)o.extra(P,F,on);
  };
  return {key:o.key,seed:o.seed,box:o.box||PERSON,rig,rest:M.rest,paint,move:M,light:o.light||{},h:o.h};
}

// ── OUTFITS ── far limbs sit in the figure's own shade
const farTone=(c,f,k=.3)=>f?mix(c,'#26263a',k):c;
function openHand(P,c,mat,o={}){ // a relaxed hand hanging from the wrist, fingers down
  P.part(S_.blob([-2.1,-1.6],[1.9,-1.8],[2.5,1.6],[1.4,3.4],[-1.8,3.2],[-2.6,1]),c,mat,{r:1.5,sh:.9,edge:.4});
  for(let i=0;i<4;i++){const x=-1.7+i*1.15,l=[3,3.7,3.5,2.6][i];P.part(S_.limb([x,2.2,.82],[x+.5,2.2+l*.55,.76],[x+.3,2.2+l,.5]),c,mat,{r:.8,sh:.5,edge:.7});if(o.claw)P.part(S_.poly([x-.35,2+l],[x+.5,3.6+l+(o.long||0)],[x+.95,1.9+l]),o.claw,MAT.bone,{r:.4,sh:.2});}
  P.part(S_.limb([1.8,-.6,1],[3.4,1.2,.9],[3.3,3.2,.55]),c,mat,{r:.9,sh:.6,edge:.7});if(o.claw)P.part(S_.poly([2.9,3],[3.5,5],[3.9,3]),o.claw,MAT.bone,{r:.4,sh:.2});
}
const LEGS={
  plate:(c,t)=>({foot:(P,f)=>PLATE.foot(P,farTone(c,f),farTone(t,f)),thigh:(P,L,f)=>PLATE.thigh(P,L,farTone(c,f),farTone(t,f)),shin:(P,L,f)=>{PLATE.shin(P,L,farTone(c,f),farTone(t,f));P.at(0,0,0,.86,()=>PLATE.knee(P,farTone(c,f),farTone(t,f)));}}),
  // trousers and boots; o.cuff a turned top, o.wrap thongs, o.fur
  soft:(c,b,o={})=>({
    foot(P,f){const q=farTone(b,f);P.part(S_.blob([-3.4,-2.2],[0,-3.2],[2.8,-1.8],[6.2,.2],[8.8,1.9],[8.6,3.4],[1.4,3.7],[-3.4,3.6],[-3.9,1]),q,MAT.leather,{r:2.1,sh:1});P.carve(S_.tube(.6,[-3.8,2.6],[3,2.9],[8.6,2.8]),.6);P.carve(S_.tube(.4,[2.6,-1.6],[3.4,.6],[2.8,2.6]),.4);if(o.toe)P.part(S_.blob([5,-.4],[7.6,.6],[9,2.4],[8.2,3.3],[5.2,2.9]),farTone(o.toe,f),MAT.iron,{r:1,sh:.5});},
    thigh(P,L,f){const q=farTone(c,f);P.part(S_.limb([0,-1,4.5],[.4,L*.45,4.1],[0,L,3.1]),q,MAT.cloth,{r:3.4,sh:1.6,edge:.4});P.carve(grooves(1.1,[[[-3,L*.68],[0,L*.82],[3,L*.7]],[[-3.4,L*.4],[-.6,L*.55],[2,L*.48]],[[2.8,1],[1.6,L*.3]]]),.7,{ao:.4});if(o.patch&&!f){P.part(S_.blob([-1.6,L*.5],[2,L*.46],[2.4,L*.74],[-1.4,L*.78]),mix(c,'#8a6a42',.5),MAT.cloth,{r:.5,sh:.3});}},
    shin(P,L,f){const q=farTone(c,f),e=farTone(b,f),top=o.low?L*.5:L*.12;P.part(S_.limb([0,0,3.2],[-.3,L*.4,3],[0,L,2.4]),q,MAT.cloth,{r:2.6,sh:1.2,edge:.4});if(o.knee)P.part(S_.blob([-2.8,-2.6],[.4,-3.6],[3.4,-2.2],[3.4,1.6],[.6,3.4],[-2.4,2]),farTone(o.knee,f),o.kneeM||MAT.leather,{r:1.7,sh:.9});
      P.part(S_.blob([-3.6,top],[0,top-.8],[3.6,top],[3.1,L*.6],[2.9,L+.8],[-2.9,L+.8],[-3.6,L*.5]),e,MAT.leather,{r:2.6,sh:1.2});P.carve(grooves(.7,[[[-3,L*.72],[0,L*.8],[2.8,L*.72]],[[-2.8,L*.88],[0,L*.95],[2.8,L*.88]]]),.6);
      if(o.cuff)P.part(S_.blob([-4,top-.8],[0,top-1.8],[4,top-.8],[4,top+2.4],[0,top+3.4],[-4,top+2.4]),farTone(o.cuff,f),MAT.leather,{r:1.2,sh:.9});if(o.wrap)P.carve(grooves(.8,[0,1,2,3].map(i=>[[-3.6,L*(.26+i*.17)],[0,L*(.36+i*.17)],[3.6,L*(.24+i*.17)]])),.8);
      if(o.fur)furRing(P,[-3.2,-1.6,0,1.6,3.2].map((x,i)=>[x,top+(i&1)*.5,x*.05,4.6]),farTone(o.fur,f),1.7);if(o.buckle)rivet(P,1.4,top+1,farTone(o.buckle,f),.8);}}),
  // bare legs with claws; o.rag a torn trouser to the knee
  bare:(c,o={})=>({
    foot(P,f){const q=farTone(c,f);P.part(S_.blob([-3.8,-2.4],[0,-3.2],[3,-1.6],[6.6,.6],[8.4,2.4],[7.6,3.6],[-3.4,3.6],[-4.4,1.4]),q,MAT.hide,{r:2,sh:1});for(let i=0;i<3;i++){P.part(S_.limb([4+i*.8,.2+i*1,1.35],[7.6+i*.3,1.5+i*.7,1.2]),q,MAT.hide,{r:1,sh:.5,edge:.7});P.part(S_.poly([8+i*.3,.7+i*.75],[11+i*.2,2.6+i*.5],[7.8+i*.3,2.4+i*.6]),o.claw||'#cdbf98',MAT.bone,{r:.5,sh:.3});}},
    thigh(P,L,f){const q=farTone(c,f);P.part(S_.limb([0,-1,5],[.6,L*.42,4.7],[0,L,3.2]),q,MAT.hide,{r:3.8,sh:1.6});P.carve(S_.tube(1.2,[1.6,L*.2],[1.8,L*.8]),.4,{ao:.25});if(o.rag){const r=farTone(o.rag,f);P.part(S_.poly([-5,-2],[5,-2],[5,L*.6],[3.6,L*.78],[2.2,L*.6],[.6,L*.86],[-1.2,L*.62],[-2.8,L*.8],[-4.8,L*.55]),r,MAT.wool,{r:2.6,sh:.9});P.carve(grooves(.9,[[[-2,0],[-2.4,L*.6]],[[2,0],[2.2,L*.56]]]),.6);}},
    shin(P,L,f){const q=farTone(c,f);P.part(S_.blob([-3,-1.4],[0,-2.4],[3.2,-1.2],[3,L*.3],[2.1,L*.8],[2.3,L+.8],[-2.3,L+.8],[-2.6,L*.75],[-4.4,L*.34]),q,MAT.hide,{r:2.7,sh:1.3});P.part(S_.oval(.8,-.2,2.2,2.3),light(q,.06),MAT.hide,{r:1.8,sh:.5,edge:.25});if(o.wrap)P.carve(grooves(.9,[0,1,2].map(i=>[[-3,L*(.5+i*.16)],[0,L*(.58+i*.16)],[2.8,L*(.5+i*.16)]])),.7);}}),
};
const ARMSET={
  plate:(c,t,gl)=>({upper:(P,L,f)=>PLATE.upper(P,L,farTone(c,f,.26)),fore:(P,L,f)=>{PLATE.fore(P,L,farTone(c,f,.22),t);PLATE.elbow(P,farTone(c,f,.22),t);},grip:(P,f)=>{P.part(S_.blob([-2.6,-3.2],[1.6,-3.4],[2,3],[-2.4,3.4]),gl,MAT.leather,{r:1.6});fist(P,light(gl,.08),MAT.leather,{knuckle:farTone(c,f,.2)});},palm:(P,f)=>openHand(P,farTone(gl,f),MAT.leather)}),
  // cloth or leather sleeve, bracer, glove or bare hand
  soft:(c,br,gl,o={})=>{const m=o.mat||MAT.cloth,hm=o.glove?MAT.leather:MAT.skin;return {
    upper(P,L,f){const q=farTone(c,f);P.part(S_.limb([0,-.6,4],[.2,L*.5,3.5],[0,L,2.8]),q,m,{r:2.8,sh:1.6,edge:.4});if(o.mail)mailRows(P,-4,4,-1,L);else P.carve(grooves(1,[[[-3,L*.3],[0,L*.44],[3,L*.32]],[[-2.6,L*.66],[0,L*.8],[2.6,L*.68]]]),.6,{ao:.4});},
    fore(P,L,f){const q=farTone(c,f),b=farTone(br||c,f);P.part(S_.limb([0,-.6,3],[.3,L*.4,2.8],[0,L-.6,2]),q,m,{r:2.2,sh:1.2,edge:.4});if(o.mail)mailRows(P,-3,3,-1,L*.4);if(br){P.part(S_.blob([-3.1,L*.24],[0,L*.16],[3.1,L*.24],[2.5,L*.86],[0,L*.92],[-2.5,L*.86]),b,o.metal?MAT.steel:MAT.leather,{r:1.8,sh:.9});for(const y of[.36,.7])P.part(S_.tube(.9,[-2.9+y*.6,L*y],[0,L*(y+.05)],[2.9-y*.6,L*y]),dark(b,.35),MAT.leather,{r:.5,sh:.3});if(o.stud)rivet(P,.4,L*.54,o.stud,.7);}},
    grip(P,f){const q=farTone(gl,f,.2);P.part(S_.blob([-2.6,-3.2],[1.6,-3.4],[2,3],[-2.4,3.4]),dark(q,.1),hm,{r:1.6});fist(P,q,hm,{w:o.hand||1});},palm:(P,f)=>openHand(P,farTone(gl,f,.24),hm,o)};},
  bare:(c,br,o={})=>({
    upper(P,L,f){const q=farTone(c,f);P.part(S_.blob([-4,-1],[0,-2.8],[4.1,-1],[4.3,L*.4],[3.2,L*.86],[0,L+1.4],[-3,L*.86],[-4.3,L*.42]),q,o.mat||MAT.skin,{r:3,sh:1.6,edge:.3});P.part(S_.blob([-3,L*.28],[.4,L*.18],[3.7,L*.32],[3.6,L*.64],[1,L*.86],[-2.2,L*.7]),light(q,.05),o.mat||MAT.skin,{r:2,sh:.5,sk:.4,edge:.18});if(o.band&&!f)P.part(S_.tube(1.5,[-4,L*.16],[0,L*.24],[4.1,L*.16]),o.band,MAT.gold,{r:.7,sh:.5});if(o.ink&&!f)P.tint(grooves(.7,[[[-3,L*.4],[0,L*.52],[3,L*.38]],[[-2.6,L*.56],[0,L*.7],[2.6,L*.54]]]),o.ink,.6,.15);},
    fore(P,L,f){const q=farTone(c,f);P.part(S_.blob([-2.7,-1.4],[0,-2.2],[2.9,-1.2],[3.7,L*.28],[2.3,L*.86],[-2.1,L*.86],[-3.5,L*.28]),q,o.mat||MAT.skin,{r:2.4,sh:1.3,edge:.3});P.carve(S_.tube(1,[-1.4,0],[-1,L*.45]),.35,{ao:.3});if(br){const b=farTone(br,f);P.part(S_.blob([-3.4,L*.34],[0,L*.28],[3.4,L*.34],[2.7,L*.86],[0,L*.91],[-2.7,L*.86]),b,o.iron?MAT.iron:MAT.leather,{r:1.8,sh:1});P.carve(grooves(.6,[[[-3,L*.46],[0,L*.52],[3,L*.46]],[[-2.7,L*.74],[0,L*.8],[2.7,L*.74]]]),.6);if(o.fur)furRing(P,[-2.4,0,2.4].map(x=>[x,L*.3,x*.06,4]),farTone(o.fur,f),1.4);}},
    grip(P,f){const q=farTone(c,f,.2);P.part(S_.blob([-2.6,-3.2],[1.6,-3.4],[2,3],[-2.4,3.4]),dark(q,.1),o.mat||MAT.skin,{r:1.6});fist(P,q,o.mat||MAT.skin,{w:o.hand||1.02});},palm:(P,f)=>openHand(P,farTone(c,f,.24),o.mat||MAT.skin,o)}),
  // a wide hanging sleeve
  robe:(c,t,gl,o={})=>({
    upper(P,L,f){const q=farTone(c,f);P.part(S_.limb([0,-.6,4.3],[.2,L*.5,4],[0,L,3.8]),q,MAT.cloth,{r:3,sh:1.7,edge:.4});P.carve(grooves(1.2,[[[-3,L*.3],[0,L*.46],[3,L*.3]],[[-3,L*.7],[0,L*.86],[3,L*.7]]]),.7,{ao:.4});},
    fore(P,L,f){const q=farTone(c,f),e=L*.92;P.part(S_.blob([-3.6,-1.6],[0,-2.6],[3.6,-1.4],[4.4,L*.4],[6,e],[3.4,e+2.4],[-1.4,e+3.4],[-6.4,e+1.6],[-4.8,L*.4]),q,MAT.cloth,{r:3,sh:1.8,c2:dark(q,.2),edge:.45});P.hollow(S_.blob([-4.8,e+.6],[0,e-.4],[4.8,e],[2.6,e+2],[-1.4,e+2.6]),.75,.6);
      P.carve(grooves(1.3,[[[-1.4,0],[-2.6,L*.5],[-3.6,e]],[[1.4,0],[1.8,L*.5],[2.6,e]]]),.9,{ao:.5});P.part(S_.tube(1.1,[-6,e+1.5],[-1.4,e+3.2],[3.4,e+2.2],[5.8,e]),farTone(t,f),MAT.gold,{r:.6,sh:.4});},
    grip(P,f){const q=farTone(gl,f,.2);P.part(S_.blob([-2.4,-3],[1.4,-3.2],[1.8,2.8],[-2.2,3.2]),dark(q,.1),o.mat||MAT.skin,{r:1.5});fist(P,q,o.mat||MAT.skin,{w:.94});},palm:(P,f)=>openHand(P,farTone(gl,f,.24),o.mat||MAT.skin,o)}),
};
const beltOf=(P,c,b,y=-2)=>{P.part(S_.blob([-7.4,y-1.6],[0,y],[7,y-1.7],[7.1,y+.9],[0,y+2.7],[-7.5,y+1]),c,MAT.leather,{r:1,sh:1.1});P.part(S_.box(.4,y-.9,3.9,3.6,.8),b,MAT.gold,{r:.8,sh:.7});P.part(S_.box(1.5,y+.1,1.7,1.6,.4),c,MAT.leather,{r:.4,sh:0});};
const pouchOf=(P,c,x=-5.4,y=0)=>{P.part(S_.blob([x-1.8,y-1.6],[x+1.8,y-1.2],[x+2,y+3.2],[x-.2,y+4],[x-2.2,y+2.6]),c,MAT.leather,{r:1.4,sh:1});P.carve(S_.tube(.5,[x-1.6,y+.7],[x,y+1.7],[x+1.8,y+.8]),.6);rivet(P,x,y+1.5);};
const TORSO=S_.blob([-6.6,-1.6],[0,.4],[6.6,-1.8],[7.6,-8],[8.8,-15],[7.6,-20.4],[2,-21.8],[-5.6,-21.2],[-9.4,-17],[-8.4,-8]);
const flap=(P,x0,x1,l,c,o={})=>{P.part(S_.blob([x0,-1],[x1,-1],[x1+.6,l-1.6],[(x0+x1)/2,l+1],[x0-.6,l-1.4]),c,o.m||MAT.cloth,{r:1.8,sh:1.3,c2:dark(c,.3)});P.carve(S_.tube(1.1,[(x0+x1)/2,1],[(x0+x1)/2+.2,l]),.6);if(o.t)P.part(S_.tube(.7,[x0-.4,l-1.8],[(x0+x1)/2,l+.4],[x1+.4,l-2]),o.t,MAT.gold,{r:.4,sh:.3});};
const BODYART={
  plate:(c,t,o={})=>P=>{const cl=light(c,.18),red=o.tab||'#93262b';
    P.part(S_.blob([-7.4,-3],[7,-3],[8.2,3],[7.4,6.4],[2,5],[-3,5.4],[-8.4,6.6],[-8.8,3]),'#5a626c',MAT.iron,{r:2.6,sh:2});mailRows(P,-8,8,2,8);
    P.part(S_.blob([-8.6,.6],[-1.6,1],[-1,4],[-2.2,8.2],[-5.8,9],[-9.2,6.8]),c,MAT.steel,{r:2,sh:1.4});P.part(S_.blob([1.6,1],[7.6,.4],[8.5,6],[5.4,8.2],[2.6,7.4]),mix(c,'#5c6675',.2),MAT.steel,{r:2,sh:1.4});
    P.part(S_.tube(.8,[-8.8,6.6],[-5.6,8.5],[-2.4,7.7]),t,MAT.gold,{r:.5,sh:.4});P.part(S_.tube(.8,[2.8,7],[5.4,7.7],[8.3,5.8]),t,MAT.gold,{r:.5,sh:.4});P.carve(S_.tube(.6,[-5,2],[-5.4,8]),-.4);
    P.part(S_.blob([-1.9,1],[2.6,1],[3,o.long?13:10],[.6,o.long?17:13],[-1.9,o.long?13.4:10.4]),red,MAT.cloth,{r:1.4,sh:1.4,c2:dark(red,.35)});P.carve(S_.tube(1,[.2,2],[.6,12]),.7);if(o.sun){P.part(S_.tube(.9,[.5,3],[.6,11]),t,MAT.gold,{r:.5,sh:.3});P.part(S_.tube(.9,[-1.2,5.4],[2.4,5.4]),t,MAT.gold,{r:.5,sh:.3});}else P.part(S_.tube(.7,[-1.5,9.8],[.6,12],[2.6,9.6]),t,MAT.gold,{r:.4,sh:.3});
    for(let i=0;i<3;i++){const y=3.2-i*2.5,w=8.6-i*.5;P.part(S_.blob([-w,y-2],[0,y-.8],[w*.94,y-2.1],[w*.96,y+.5],[0,y+1.9],[-w,y+.7]),i&1?cl:c,MAT.steel,{r:1.3,sh:1});}
    P.part(S_.blob([-6.6,-2.4],[0,-1],[6.6,-2.6],[8,-9],[8.8,-15],[7.6,-20.6],[2,-22],[-5.6,-21.4],[-9.4,-17],[-8.8,-9]),cl,MAT.steel,{r:5.2,sh:1.7,bulge:1.12});
    P.carve(S_.tube(1.1,[2.6,-21],[3.4,-13],[2,-2.4]),-.7);P.carve(S_.tube(.7,[-8.4,-9.4],[-3,-6.6],[2.4,-8.2],[7.6,-9.4]),.65);P.carve(S_.tube(.5,[-8.2,-8.6],[-3,-5.8],[2.3,-7.4],[7.5,-8.6]),-.5);
    P.carve(grooves(.5,[[[-1.6,-18],[-5.6,-11]],[[-.4,-18.4],[-3,-11]],[[4.6,-18.4],[6.6,-11.4]]]),.3);P.tint(S_.blob([-6,-6.6],[-1,-5],[0,-2],[-5,-3]),'#5c5148',.28,1.6);
    if(o.sun){P.part(S_.oval(-.8,-14,2.7,2.9),t,MAT.gold,{r:1.4,sh:.7});for(let i=0;i<8;i++){const a=i*.785;P.part(S_.poly([-.8+Math.cos(a-.2)*2.7,-14+Math.sin(a-.2)*2.8],[-.8+Math.cos(a)*4.7,-14+Math.sin(a)*4.9],[-.8+Math.cos(a+.2)*2.7,-14+Math.sin(a+.2)*2.8]),t,MAT.gold,{r:.5,sh:.3});}P.part(S_.oval(-.8,-14,1.1),'#fff3c4',MAT.wet,{r:.9,sh:.2});P.glow(-.8,-14,6,'#ffe9a0',.3);}
    else{P.part(S_.poly([-3.4,-15.6],[-1.1,-16.6],[1.3,-15.6],[.9,-12.4],[-1.1,-10.6],[-3,-12.4]),red,MAT.leather,{r:.7,sh:.6});P.part(S_.poly([-1.1,-15.7],[-.5,-14.2],[.6,-14],[-.3,-13],[-.1,-11.8],[-1.1,-12.4],[-2.1,-11.8],[-1.9,-13],[-2.7,-14],[-1.7,-14.2]),'#e2b856',MAT.gold,{r:.5,sh:.3});}
    P.part(S_.tube(1.1,[-6.8,-20.2],[-1,-18.7],[2.8,-18.2],[7,-19.8]),t,MAT.gold,{r:.6,sh:.6});beltOf(P,'#4f2f1e',t);pouchOf(P,'#6b4329');},
  // laced leather over a shirt; o.sash bandolier, o.skirt
  jerkin:(c,o={})=>P=>{const b=o.belt||'#4a2f1e';flap(P,-8.4,-2,o.l||9,c,{m:MAT.leather});flap(P,2.4,7.8,(o.l||9)-1,dark(c,.12),{m:MAT.leather});flap(P,-2.4,3,(o.l||9)-2,dark(c,.05),{m:MAT.leather});
    P.part(TORSO,c,MAT.leather,{r:4.8,sh:1.8});P.part(S_.blob([-1.6,-21.4],[4.4,-21.6],[3.6,-16],[2.2,-12.4],[.8,-16]),o.shirt||'#b7a78a',MAT.cloth,{r:.8,sh:0,edge:.6});P.carve(S_.tube(.9,[-1.8,-21.4],[.6,-16],[2,-12],[2,-1]),.8);P.carve(S_.tube(.7,[4.6,-21.4],[3.6,-16],[2.2,-12]),.6);
    for(let i=0;i<4;i++)P.part(S_.tube(.5,[.2+i*.25,-15.4+i*2.9],[3.6-i*.2,-14.2+i*2.9]),light(b,.35),MAT.leather,{r:.3,sh:.3});P.carve(grooves(.6,[[[-7.6,-17],[-5.6,-9],[-5.6,-2]],[[6.6,-17],[5.6,-9],[5.4,-2]]]),.5);P.carve(grooves(.35,[[[-6.9,-17],[-4.9,-9],[-4.9,-2]],[[5.9,-17],[4.9,-9],[4.7,-2]]]),-.25);
    if(o.sash){P.part(S_.blob([-9,-19],[-6.6,-20.6],[2.4,-9],[7,-3.4],[5.4,-2],[-1,-7.4]),o.sash,MAT.leather,{r:1,sh:1.1});for(let i=0;i<3;i++)P.at(-4.6+i*3.6,-13.8+i*4,.75,1,()=>{P.part(S_.box(-1.1,-2,2.2,4.6,.5),dark(o.sash,.25),MAT.leather,{r:.7,sh:.5});P.part(S_.box(-.6,-3.6,1.2,2,.4),'#aab0b8',MAT.steel,{r:.4,sh:.3});});}
    beltOf(P,b,o.gold||'#b98a3a');pouchOf(P,light(b,.12));},
  // bare chest, o.f a leather halter; o.fur across the shoulders is drawn by the neck
  bare:(sk,o={})=>P=>{const m=o.mat||MAT.skin;P.part(S_.poly([-8.4,-2],[8,-2],[9,5],[7,4.6],[5.8,9],[3.6,6],[1.8,10.6],[-.6,7],[-3,10.8],[-5,6.6],[-7.6,8.6],[-9,4]),o.kilt||'#6a4a30',MAT.hide,{r:1.8,c2:dark(o.kilt||'#6a4a30',.45),sh:1.6});P.carve(grooves(1,[[[-5,0],[-5.4,7]],[[-1,0],[-1,7]],[[3,0],[3.4,7]]]),.7);
    P.part(TORSO,sk,m,{r:4.8,sh:1.8,edge:.35});
    if(o.f){P.part(S_.blob([-9,-17.6],[-4,-20],[2,-17.6],[7.8,-19.4],[8.6,-14],[6.6,-9.4],[0,-8],[-7.8,-9]),o.f,MAT.leather,{r:3,sh:1.2});P.carve(S_.tube(.7,[1.6,-17],[2,-8.4]),.7);for(let i=0;i<3;i++)P.part(S_.tube(.5,[.2,-15+i*2.4],[3.6,-14.2+i*2.4]),light(o.f,.4),MAT.leather,{r:.3,sh:.3});P.part(S_.tube(.9,[-7.8,-9.4],[0,-8.2],[6.8,-9.6]),dark(o.f,.3),MAT.leather,{r:.5,sh:.4});P.carve(S_.tube(.6,[1.4,-7.6],[1.2,-2]),.45);}
    else{P.part(S_.blob([-8,-16],[-4,-18.4],[1,-17.6],[2,-13],[-.6,-9.8],[-5,-9.4],[-8,-11.6]),light(sk,.05),m,{r:3,sh:1,sk:.45,edge:.2});P.part(S_.blob([3,-17.6],[6.4,-18],[8.2,-15],[7.2,-10.6],[4.4,-9.8],[2.6,-13]),light(sk,.03),m,{r:2.6,sh:1,sk:.45,edge:.2});P.carve(S_.tube(.6,[1.8,-9.4],[1.6,-2]),.55,{ao:.4});P.carve(grooves(.6,[[[-3.6,-6.8],[-.6,-6.2],[1.4,-7]],[[2,-7],[4.4,-6.6]],[[-3.2,-4.2],[-.6,-3.7],[1.4,-4.4]]]),.36,{ao:.4});P.tint(S_.oval(-4.6,-11.6,.8,.6),mix(sk,'#7a3a2c',.6),.6,.25);P.tint(S_.oval(5.8,-12,.6,.6),mix(sk,'#7a3a2c',.6),.6,.25);}
    if(o.strap){P.part(S_.blob([-8.8,-18.6],[-6.4,-20],[2.4,-9],[6.8,-3.6],[5.2,-2.2],[-1,-7.6]),o.strap,MAT.leather,{r:1,sh:1.1});P.part(S_.oval(-.6,-9.8,2.2),'#7d838b',MAT.iron,{r:1.4,sh:.8});}
    if(o.ink)P.tint(grooves(.8,[[[-7.4,-14],[-4,-15.8],[-.6,-14]],[[-7,-12],[-4,-13.6],[-1,-12]]]),o.ink,.6,.15);if(o.torn)o.torn(P);
    beltOf(P,o.belt||'#5a3b24',o.gold||'#a88a4e');if(o.pouch!==0)pouchOf(P,'#6b4a2e');},
  // robe bodice; the skirt is cloth of its own
  robe:(c,t,o={})=>P=>{P.part(TORSO,c,MAT.cloth,{r:4.8,sh:1.8,edge:.45});P.carve(grooves(1.3,[[[-6,-18],[-5,-9],[-4,-1]],[[5.8,-18],[5,-9],[4,-1]],[[-2.6,-13],[-1.6,-6],[-1.2,-1]]]),.8,{ao:.5});
    if(o.inner)P.part(S_.blob([-1.8,-21.4],[5,-21.6],[2.4,-11]),o.inner,MAT.cloth,{r:.7,sh:0,edge:.7});P.part(S_.tube(1.6,[-3.4,-21.2],[-.4,-15],[2.2,-10.4],[2.2,0]),t,MAT.gold,{r:.7,sh:.7});P.part(S_.tube(1.6,[5.8,-21.2],[4,-15],[2.2,-10.4]),t,MAT.gold,{r:.7,sh:.7});
    if(o.stole){for(const [a,b] of[[-5.8,-3.4],[5.2,7]])P.part(S_.blob([a,-20.8],[b,-21],[b+.6,-6],[b+.4,1.6],[a+.6,1.6],[a-.2,-8]),o.stole,MAT.cloth,{r:.9,sh:.9});P.part(S_.tube(.8,[-4.6,-14],[-4.4,-10]),t,MAT.gold,{r:.4,sh:.2});P.part(S_.tube(.8,[-5.8,-12.4],[-3.2,-12.4]),t,MAT.gold,{r:.4,sh:.2});}
    if(o.gem){P.part(S_.oval(2.2,-10.4,2.2,2.4),t,MAT.gold,{r:1.2,sh:.7});P.part(S_.oval(2.2,-10.4,1.3,1.5),o.gem,MAT.wet,{r:1.1,sh:.3});P.glow(2.2,-10.4,4.6,o.gem,.5);}
    P.part(S_.blob([-7.4,-3.8],[0,-2.2],[7,-3.8],[7.1,-.4],[0,1.4],[-7.6,-.2]),o.belt||t,o.belt?MAT.leather:MAT.cloth,{r:1.2,sh:1.1});P.part(S_.blob([.2,-3],[2.2,-3.8],[4.4,-3],[4.2,.4],[2.2,1.4],[.4,.4]),o.buckle||t,MAT.gold,{r:1.2,sh:.6});if(o.pouch)pouchOf(P,o.pouch,-5,-.4);if(o.book){P.at(-6.4,3,.12,1,()=>{P.part(S_.box(-2.8,-3,5.6,6.8,.6),o.book,MAT.leather,{r:.9,sh:1.1});P.part(S_.box(-2.2,-2.4,.9,5.6,.2),t,MAT.gold,{r:.3,sh:.2});P.part(S_.box(1.6,-2.8,1.1,6.4,.3),'#d8c9a0',MAT.bone,{r:.4,sh:.2});P.part(S_.oval(-.2,.4,1),t,MAT.gold,{r:.6,sh:.3});});}},
  mail:c=>P=>{P.part(S_.blob([-7.6,-3],[7.2,-3],[8.8,6],[6,8.6],[0,7.4],[-6,8.8],[-9.2,6]),c,MAT.iron,{r:2.4,sh:1.8});P.part(TORSO,c,MAT.iron,{r:4.8,sh:1.6});mailRows(P,-9.4,9.4,-21,8.4,.5);P.part(S_.tube(1.3,[-6.4,-20.4],[0,-18.8],[7,-20]),'#c0a25a',MAT.gold,{r:.7,sh:.6});P.part(S_.tube(1.1,[-8.8,6.6],[-3,8.2],[3,7.4],[8.6,6]),'#c0a25a',MAT.gold,{r:.6,sh:.5});beltOf(P,'#4f2f1e','#cfa046');pouchOf(P,'#6b4329');},
  scale:c=>P=>{const row=(y,w,k)=>{for(let x=-w+(k&1)*1.6;x<w;x+=3.2)P.part(S_.blob([x,y],[x+3.2,y],[x+3,y+2.6],[x+1.6,y+4.4],[x+.2,y+2.6]),mix(c,PX.rnd()<.5?'#ff9a4a':'#5a120c',PX.rnd()*.28),MAT.steel,{r:1.1,sh:.7,edge:.6});};
    P.part(S_.blob([-7.6,-3],[7.2,-3],[8.8,5.6],[6,8],[0,7],[-6,8.2],[-9.2,5.6]),dark(c,.4),MAT.hide,{r:2.4,sh:1.8});P.part(TORSO,dark(c,.4),MAT.hide,{r:4.8,sh:1.4});P.within(S_.blob([-7.6,-3],[7.2,-3],[8.8,5.6],[6,8],[0,7],[-6,8.2],[-9.2,5.6]),()=>{for(let k=2;k>=0;k--)row(-2+k*3,9,k);});P.within(TORSO,()=>{for(let k=7;k>=0;k--)row(-22+k*2.9,9.6,k);});P.carve(S_.tube(1,[2.6,-21],[3,-12],[2,-2]),-.5);P.part(S_.tube(1.3,[-6.4,-20.4],[0,-18.8],[7,-20]),'#e0b45a',MAT.gold,{r:.7,sh:.6});beltOf(P,'#3a2018','#e0b45a');},
  hide:c=>P=>{P.part(S_.poly([-8,-2],[7.6,-2],[9,6],[7,5.4],[5.8,9.4],[3.4,6.8],[1.6,10.6],[-.8,7],[-3,10.4],[-5.2,6.8],[-7.6,9],[-9.2,5]),dark(c,.12),MAT.hide,{r:1.8,sh:1.6});P.part(TORSO,c,MAT.hide,{r:4.8,sh:1.7});for(let i=0;i<12;i++){const x=(PX.rnd()*2-1)*7,y=-19+PX.rnd()*16;P.part(S_.oval(x,y,.6+PX.rnd()*.7),light(c,.12),MAT.hide,{r:.6,sh:.3});}
    P.carve(S_.tube(.9,[1.8,-21],[2.2,-10],[2,-1]),.8);for(let i=0;i<5;i++)P.part(S_.tube(.7,[.2,-18+i*3.4],[3.8,-17+i*3.4]),'#c9b78e',MAT.bone,{r:.4,sh:.4});beltOf(P,'#43301f','#8d7a52');},
};
const neckOf=(c,m=MAT.skin,col)=>P=>{P.part(S_.limb([-.6,3,3.3],[.2,-5,2.9]),mix(c,'#5a2418',.2),m,{r:2.4});if(col)P.part(S_.blob([-5,-.8],[0,1],[5.2,-1],[5.8,1.8],[.6,4],[-5.8,2]),col,MAT.cloth,{r:1.4,sh:.9});};
const gorget=(c,t,sk)=>P=>{P.part(S_.limb([-.6,3,3.5],[.2,-5,3.1]),mix(sk,'#5a2418',.25),MAT.skin,{r:2.4});P.part(S_.blob([-5.4,-.6],[0,1.3],[5.4,-.8],[6.4,2.6],[1.4,5.2],[-6.4,2.8]),c,MAT.steel,{r:1.6,sh:1});P.part(S_.blob([-4.3,-2.4],[.4,-.7],[4.6,-2.6],[5,-.2],[.5,1.7],[-4.7,0]),light(c,.18),MAT.steel,{r:1.1,sh:.9});P.part(S_.tube(.7,[-4.2,-2.3],[.4,-.7],[4.5,-2.5]),t,MAT.gold,{r:.4,sh:.4});};
const pauldron=(c,t)=>(P,far)=>P.at(far?.6:-.4,-.3,0,[far?.8:.94,.92],()=>{const q=farTone(light(c,.18),far,.2),d=farTone(c,far,.2);
  for(let i=2;i>=0;i--){const y=i*2.7,w=5.6-i*.45;P.part(S_.blob([-w-.6,y-.4],[-w*.6,y-4+i*.8],[w*.6,y-4+i*.8],[w+.4,y-.6],[w,y+2.6],[0,y+3.9],[-w,y+2.8]),i&1?d:q,MAT.steel,{r:2.3,sh:1.1});if(i<2)P.part(S_.tube(.65,[-w,y+2.3],[0,y+3.4],[w,y+2.1]),t,MAT.gold,{r:.4,sh:.4});}
  P.part(S_.blob([-5.8,-1],[-4.4,-5],[0,-6.6],[4.6,-5],[6,-1.2],[3.4,1.2],[-3,1.4]),light(q,.05),MAT.steel,{r:3.2,sh:1.2});P.carve(S_.tube(.8,[-4,-4],[.4,-2.6],[4.6,-3.8]),-.6);P.part(S_.tube(.95,[-5.6,-.6],[-2.6,1.2],[3.2,1],[5.8,-.9]),t,MAT.gold,{r:.55,sh:.6});rivet(P,-3.8,-.8);rivet(P,3.8,-1.1);});
const leatherCap=(c,o={})=>(P,far)=>P.at(0,0,0,far?.82:.94,()=>{const q=farTone(c,far);P.part(S_.blob([-5,.4],[-4,-3.8],[0,-5.4],[4.2,-3.8],[5.2,.4],[4.4,3.4],[0,4.8],[-4.4,3.6]),q,o.m||MAT.leather,{r:2.8,sh:1.3});P.part(S_.blob([-4.6,2],[0,3.6],[4.6,1.8],[4.2,5],[0,6.6],[-4,5.2]),dark(q,.12),o.m||MAT.leather,{r:1.5,sh:.8});P.carve(S_.tube(.5,[-4.4,1],[0,2.6],[4.6,.8]),.5);rivet(P,-2.8,-.6,o.t||'#b98a3a');rivet(P,2.8,-.8,o.t||'#b98a3a');});
const furCap=c=>(P,far)=>furRing(P,[[-4,-1,-.4,6.4],[3.6,-1,.4,6],[-2.4,-2,-.2,7],[2,-2,.2,6.6],[-.2,-2.6,0,7.4]],farTone(c,far),2.4);
// the hanging skirt of a robe: waist at the origin, hem L below
const robeSkirt=(c,t,o={})=>(P,L)=>{const w=o.w||10.6,l=L-1;const sh=S_.blob([-7.2,-2.4],[0,-3.4],[6.8,-2.4],[8.4,l*.4],[w,l-3],[w-1.4,l],[w*.4,l+.6],[-w*.3,l+.8],[-w+1,l],[-w-.4,l-3],[-8.8,l*.4]);P.part(sh,c,MAT.cloth,{r:4,sh:2,c2:dark(c,.34),edge:.5});
  P.within(sh,()=>{P.carve(grooves(2.2,[-.75,-.42,-.05,.34,.7].map((k,i)=>[[5*k,0],[8*k+Math.sin(i*2)*.8,l*.5],[w*k+Math.sin(i*3)*1.2,l+1]])),1.5,{ao:.6});P.carve(grooves(1.5,[-.58,-.24,.16,.54].map((k,i)=>[[5*k,1],[8*k,l*.5],[w*k,l+1]])),-1);
    if(o.front!==0){P.part(S_.blob([-1.6,-3],[4.4,-3],[4.8,l*.6],[5,l-1],[1.4,l+.4],[-2.2,l-.8],[-1.8,l*.5]),o.front||dark(c,.14),MAT.cloth,{r:1.4,sh:.8});P.part(S_.tube(1.1,[-1.6,-2],[-1.9,l*.5],[-2.2,l-1]),t,MAT.gold,{r:.6,sh:.5});P.part(S_.tube(1.1,[4.4,-2],[4.8,l*.5],[5,l-1]),t,MAT.gold,{r:.6,sh:.5});}
    P.part(S_.tube(1.7,[-w-.2,l-3.4],[-w*.4,l-1.6],[w*.4,l-1.8],[w,l-3.6]),t,MAT.gold,{r:.8,sh:.6});});if(o.torn)for(let i=0;i<7;i++)P.hollow(S_.poly([-w+i*3.1,l+2],[-w+1.3+i*3.1,l-3-PX.rnd()*4],[-w+2.6+i*3.1,l+2]),.95,.3);};
// a cape hung from the shoulders, L long; o.torn, o.trim, o.w
const capeArt=(col,L,o={})=>P=>{const a=[-8.4,-.6],b=[7.4,-1],x0=-(o.w||17),x1=o.x1||9,y1=L,mid=L*.46,hem=[],N=o.torn?11:7;for(let i=0;i<=N;i++){const t=i/N;hem.push([lerp(x1,x0,t),y1+(o.torn?(i&1?-6+PX.rnd()*3:1+PX.rnd()*1.5):Math.sin(t*9)*1.1)]);}
  const sh=o.torn?S_.poly(a,b,[8.6,mid],...hem,[-13.4,mid],[-11.4,5]):S_.blob(a,b,[9,mid],...hem,[-14.4,mid+2],[-11.6,5]);P.part(sh,light(col,.05),o.m||MAT.cloth,{r:3.4,sh:2,c2:dark(col,.36),edge:.55});
  P.within(sh,()=>{[.12,.27,.43,.6,.76,.9].forEach((t,i)=>{const top=[lerp(b[0],a[0],t),1],m=[lerp(8,-14,t)+Math.sin(i*1.7)*1.6,mid],bot=[lerp(x1,x0,t)+Math.sin(i*2.1)*1.5,y1+1];P.carve(S_.tube(2.4+(i%2)*1.1,top,m,bot),1.5+(i%3)*.5,{ao:.55});P.carve(S_.tube(1.6,[top[0]-2.3,top[1]],[m[0]-2.6,m[1]],[bot[0]-2.8,bot[1]]),-1.1);});
    if(o.trim)P.tint(S_.tube(1.5,...hem.map(q=>[q[0],q[1]-1.9])),o.trim,.85,.1,MAT.gold);if(o.holes)for(const [x,y,r] of o.holes)P.hollow(S_.oval(x,y,r,r*1.5),.95,.3);});};
