"use strict";
// ═══════════════════════════════════════════════════════════════
//  KIT — bones, plate, cloth, flesh and arms: what the figures are built from
// ═══════════════════════════════════════════════════════════════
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
  flame(P){ARMS._great(P,'#d9742e','#7a2416',(q)=>{q.tint(S_.blob([-1.2,-8],[-1.8,-20],[0,-33],[1.6,-20],[1.2,-8]),'#ffd878',.85,.6);for(let i=0;i<5;i++)q.tint(S_.tube(.9,[-2,-11-i*5],[0,-13.4-i*5],[1.8,-11.6-i*5]),'#fff2b4',.7,.3);q.glow(0,-14,8,'#ff8a2e',.55);q.glow(0,-28,9,'#ff8a2e',.6);});},
  frost(P){ARMS._great(P,'#9fd0ea','#3f5f8c',(q)=>{q.tint(S_.blob([-1.2,-8],[-1.6,-20],[0,-34],[1.4,-20],[1.2,-8]),'#f1fcff',.8,.6);for(const [x,y,l] of[[-2.6,-12,-3],[2.6,-17,3],[-2.4,-24,-2.6],[2.2,-29,2.4]])q.part(S_.poly([x*.8,y+1.6],[x+l,y-2.4],[x*.8,y-1.4]),'#dff6ff',MAT.wet,{r:.6,sh:.3});q.glow(0,-14,8,'#7fd0ff',.45);q.glow(0,-28,9,'#7fd0ff',.5);});},
  _great(P,c,g,fx){const L=-40;P.part(S_.poly([-3,-6],[-3.4,-14],[-2.5,-18],[-3,-26],[-1.8,L+7],[0,L],[1.8,L+7],[3,-26],[2.5,-18],[3.4,-14],[3,-6]),c,MAT.steel,{r:.7,sh:1,edge:.25});P.part(S_.poly([-3,-6],[-3.4,-14],[-2.5,-18],[-3,-26],[-1.8,L+7],[0,L],[.1,-6]),light(c,.12),MAT.steel,{r:.5,flat:[-.6,-.2],sh:0,edge:0});P.part(S_.poly([3,-6],[3.4,-14],[2.5,-18],[3,-26],[1.8,L+7],[0,L],[0,-6]),dark(c,.15),MAT.steel,{r:.5,flat:[.6,.2],sh:0,edge:0});fx(P);
    P.part(S_.limb([0,-5,1.2],[0,1.5,1.4],[0,6.4,1.1]),'#33211b',MAT.leather,{r:1.1});P.carve(grooves(.45,[0,1,2,3,4,5].map(i=>[[-1.6,-3.6+i*1.7],[1.6,-4.4+i*1.7]])),.5);
    P.part(S_.blob([-8.6,-10],[-7.4,-6.4],[-3,-5],[0,-3.8],[3,-5],[7.4,-6.4],[8.6,-10],[6,-8.4],[2.4,-7.4],[0,-8.6],[-2.4,-7.4],[-6,-8.4]),g,MAT.gold,{r:1.2});P.part(S_.oval(0,-6,1.5),c,MAT.wet,{r:1.1,sh:.4});P.part(S_.blob([-2,7],[0,5.8],[2,7],[1.4,9.4],[0,10.6],[-1.4,9.4]),g,MAT.gold,{r:1.3});},
  rapier(P){P.part(S_.poly([-1,-5],[-.7,-30],[0,-42],[.7,-30],[1,-5]),'#d0d8e0',MAT.steel,{r:.7,sh:.8,edge:.3});P.carve(S_.tube(.4,[0,-6],[0,-30]),.4);P.part(S_.limb([0,-4,1],[0,1,1.2],[0,5.4,.9]),'#2e2430',MAT.leather,{r:1});P.carve(grooves(.35,[0,1,2,3].map(i=>[[-1.3,-3+i*2],[1.3,-3.6+i*2]])),.5);
    P.part(S_.blob([-5.4,-5.6],[-2,-7.6],[2,-7.6],[5.4,-5.6],[3.6,-3.6],[0,-3],[-3.6,-3.6]),'#cfa046',MAT.gold,{r:1.8,sh:.8});P.part(S_.tube(1,[-4.6,-5],[-5.6,0],[-3,4.6],[0,5.6]),'#cfa046',MAT.gold,{r:.6,sh:.6});P.part(S_.tube(.8,[4.4,-5],[4.6,-1.6],[2,.6]),'#cfa046',MAT.gold,{r:.5,sh:.5});P.part(S_.oval(0,6.6,1.6),'#cfa046',MAT.gold,{r:1.3});},
  bow(P){const w=(a,b)=>{P.part(S_.limb([-2,a*25,.7],[4.4,a*18.6,1.3],[7.2,a*8,1.7],[5,0,1.7]),'#7a4c26',MAT.wood,{r:1.2,sh:1});P.carve(S_.tube(.4,[-.4,a*23],[5.2,a*16],[7,a*7]),.4);P.part(S_.limb([-2.2,a*25.4,.8],[-4.4,a*24,.4]),'#d8c9a0',MAT.bone,{r:.6,sh:.4});P.part(S_.tube(1.6,[5.6,a*12.4],[8.6,a*12]),'#c49a48',MAT.gold,{r:.7,sh:.4});};P.part(S_.tube(.4,[-3,-24.6],[-3,24.6]),'#e6dcc2',MAT.bone,{r:.4,sh:.3,edge:.2});w(-1);w(1);P.part(S_.blob([3,-4.6],[6.8,-4.6],[7.2,0],[6.8,4.6],[3,4.6]),'#3f2718',MAT.leather,{r:1.4,sh:.7});},
  staff(P){P.part(S_.limb([-.4,33,1.5],[.5,14,1.6],[-.3,-10,1.5],[.2,-32,1.7]),'#6a4526',MAT.wood,{r:1.3,sh:1});P.carve(grooves(.4,[[[-.4,28],[.2,12]],[[.6,8],[0,-10]],[[-.6,-4],[-.2,-28]]]),.5);P.part(S_.poly([-1.6,31],[0,36],[1.6,31]),'#8d8f94',MAT.iron,{r:.8});P.part(S_.tube(1.4,[-1.8,-9],[1.8,-9.6]),'#c9a24a',MAT.gold,{r:.7,sh:.4});P.part(S_.tube(1.4,[-1.8,-26],[1.8,-26.6]),'#c9a24a',MAT.gold,{r:.7,sh:.4});
    P.part(S_.limb([.2,-30,1.7],[-4.4,-35,1.7],[-5,-42,1.4],[-.6,-46.6,1.1],[4,-45,.6]),'#5d3b20',MAT.wood,{r:1.2,sh:.9});P.part(S_.limb([.4,-31,1.5],[4.6,-34.6,1.2],[5.4,-39.4,.5]),'#6a4526',MAT.wood,{r:1,sh:.8});P.part(S_.oval(.2,-39,3.3),'#58bfe8',MAT.wet,{r:2.6,sh:.6});P.tint(S_.oval(-.8,-40,1.2,.9),'#eafaff',.8,.5);P.glow(.2,-39,9,'#6fd0ff',.7);},
  mace(P){P.part(S_.limb([0,9,1.2],[0,-6,1.3],[0,-20,1.4]),'#8a8f97',MAT.steel,{r:1.1});P.part(S_.limb([0,-4,1.6],[0,6,1.5]),'#4a2d1c',MAT.leather,{r:1.2});P.carve(grooves(.45,[0,1,2,3,4].map(i=>[[-1.6,-2.6+i*1.8],[1.6,-3.4+i*1.8]])),.5);P.part(S_.oval(0,9.6,1.9),'#c8983c',MAT.gold,{r:1.4});
    for(const [x,k] of[[-6.6,.7],[6.6,.7],[-4,.9],[4,.9]])P.part(S_.blob([x*.3,-33],[x,-31],[x*1.12,-26.4],[x,-22],[x*.3,-19.6]),mix('#c8983c','#8d8f94',.35*k),MAT.steel,{r:1.2,sh:.9});P.part(S_.blob([-1.7,-34],[0,-35],[1.7,-34],[2.1,-26],[1.7,-19],[0,-18.4],[-1.7,-19],[-2.1,-26]),'#d3a94c',MAT.gold,{r:1.3,sh:.9});P.part(S_.poly([-1.3,-34],[0,-39],[1.3,-34]),'#d3a94c',MAT.gold,{r:.8,sh:.4});P.part(S_.oval(0,-18.6,3.4,1.5),'#c8983c',MAT.gold,{r:1,sh:.6});},
  hammer(P){P.part(S_.limb([0,11,1.4],[0,-8,1.5],[0,-27,1.5]),'#5d3f28',MAT.wood,{r:1.2});P.part(S_.limb([0,-4,1.8],[0,7,1.7]),'#3a2a4a',MAT.leather,{r:1.2});P.carve(grooves(.45,[0,1,2,3,4,5].map(i=>[[-1.7,-2.8+i*1.8],[1.7,-3.6+i*1.8]])),.5);P.part(S_.oval(0,11.6,1.9),'#d3a94c',MAT.gold,{r:1.4});const c='#aab3be';
    P.part(S_.blob([-9.4,-36.4],[-8,-37.4],[8,-37.4],[9.4,-36.4],[9.4,-26.4],[8,-25.4],[-8,-25.4],[-9.4,-26.4]),c,MAT.steel,{r:2,sh:1.4});for(const f of[-1,1]){P.part(S_.blob([f*7.6,-38],[f*10.6,-37.4],[f*10.8,-25.4],[f*7.6,-24.8]),light(c,.12),MAT.steel,{r:1.1,sh:.8});P.carve(S_.tube(.5,[f*5.6,-36.6],[f*5.6,-26.2]),.5);}P.part(S_.blob([-3,-38.6],[3,-38.6],[3.2,-24.4],[-3.2,-24.4]),'#d3a94c',MAT.gold,{r:1.2,sh:.9});P.part(S_.poly([0,-35.6],[1.6,-31.4],[0,-27.2],[-1.6,-31.4]),'#fff0b0',MAT.wet,{r:.8,sh:.3});P.glow(0,-31.4,5,'#ffe9a0',.45);P.part(S_.poly([-1.4,-38],[0,-42],[1.4,-38]),'#d3a94c',MAT.gold,{r:.8});},
  dagger(P){P.part(S_.poly([-2,-4],[-1.7,-14],[.8,-21],[2,-13],[2,-4]),'#a3a8ac',MAT.iron,{r:.8,sh:.8,edge:.3});P.carve(S_.tube(.5,[0,-5],[.3,-15]),.5);P.tint(S_.oval(1,-12,1.4,3),'#6a1218',.4,.8);P.part(S_.limb([0,-3.6,1],[0,5,1]),'#3d2a20',MAT.leather,{r:.9});P.part(S_.blob([-4,-5],[4,-5],[3.4,-3.2],[-3.4,-3.2]),'#6d6558',MAT.iron,{r:.8});P.part(S_.oval(0,5.6,1.3),'#6d6558',MAT.iron,{r:1});},
  club(P){P.part(S_.limb([0,9,1.8],[.3,-6,2.4],[1,-22,5],[.6,-33,5.4],[0,-38,3]),'#6a4a30',MAT.wood,{r:3.4,sh:1.4});P.carve(grooves(.7,[[[-1,4],[-1.4,-14],[-2.6,-32]],[[1,0],[2.4,-16],[3.4,-32]],[[0,-20],[.6,-34]]]),.7);P.hollow(S_.oval(-1,-27,1.4,1),.7,.4);for(const y of[-19,-31])P.part(S_.tube(2.2,[-4.6-(y<-25?.8:0),y],[.6,y+1.4],[5.8,y]),'#6f747b',MAT.iron,{r:1,sh:.7});for(const [x,y,a,b] of[[-5,-23,-10,-25],[6,-26,11.4,-28],[-5,-34,-9.4,-38],[5,-36,9,-41],[.6,-25,1,-30]])P.part(S_.poly([x,y+1.6],[a,b],[x+.6,y-1.6]),'#b4b9be',MAT.iron,{r:.9,sh:.8});},
  bone(P){P.part(S_.limb([0,6,1.5],[0,-8,1.3],[0,-20,1.6]),'#d6cbb0',MAT.bone,{r:1.2});for(const [x,y] of[[-1.5,-21],[1.6,-21.4],[-1.4,7],[1.5,6.8]])P.part(S_.oval(x,y,1.9),'#e0d5ba',MAT.bone,{r:1.4,sh:.5});},
  lichstaff(P,g='#7dffb0'){P.part(S_.limb([0,40,1.6],[.8,14,2],[-.4,-14,1.8],[0,-42,1.9]),'#3f2f49',MAT.wood,{r:1.5,sh:1.1});P.carve(grooves(.5,[[[-.6,34],[.8,14]],[[.4,10],[-.6,-14]],[[-.6,-10],[.3,-38]]]),.6);for(const y of[-6,-22,-38])P.part(S_.tube(1.8,[-2.2,y],[2.2,y-.8]),'#a88a4e',MAT.gold,{r:.8,sh:.5});
    for(const f of[1,-1]){horn(P,[[f*.6,-41,1.8],[f*8,-46,1.7],[f*9,-54,1.2],[f*4.6,-61,.2]],'#cbbd97');P.part(S_.limb([f*5,-44,1.1],[f*11,-42.4,.8],[f*14,-45,.2]),'#cbbd97',MAT.bone,{r:.8,sh:.5});}P.at(0,-40,0,.44,()=>skullHead(P,'#d8caa6',g));P.part(S_.oval(0,-52,4.2),g,MAT.wet,{r:3.2,sh:.7});P.tint(S_.oval(-1.2,-53.4,1.5,1.1),'#ffffff',.8,.6);P.glow(0,-52,17,g,.75);},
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

function towerShield(P){const o=S_.blob([-8.6,-15],[-4,-17.4],[0,-18.4],[4,-17.4],[8.6,-15],[9.4,0],[8.2,12],[0,19],[-8.2,12],[-9.4,0]),n=S_.blob([-6.6,-12.8],[0,-15.4],[6.6,-12.8],[7.2,0],[6.2,10.4],[0,16],[-6.2,10.4],[-7.2,0]);P.at(1.6,.4,0,1,()=>P.part(o,'#4a4f57',MAT.iron,{r:1.6,sh:2.6}));P.part(o,'#a3abb5',MAT.steel,{r:2.4,sh:0});P.part(n,'#6b2430',MAT.leather,{r:3.4,sh:.8});
  P.within(n,()=>{P.tint(S_.poly([-8,-16],[0,-16],[0,1],[-8,1]),'#8e2f3a',.5,.2);P.tint(S_.poly([0,1],[8,1],[8,17],[0,17]),'#8e2f3a',.5,.2);});P.part(S_.blob([-1.3,-15.4],[1.3,-15.4],[1.5,0],[1.2,15.6],[-1.2,15.6],[-1.5,0]),'#d3a94c',MAT.gold,{r:.9,sh:.7});P.part(S_.blob([-7,-1.2],[7,-1.2],[7,1.6],[-7,1.6]),'#d3a94c',MAT.gold,{r:.9,sh:.7});P.part(S_.oval(0,.2,3.4,3.8),'#aab3bd',MAT.steel,{r:2.8,sh:1.1});P.part(S_.poly([-1.2,-1],[0,-5],[1.2,-1],[0,4.6]),'#d3a94c',MAT.gold,{r:.7,sh:.3});for(const [x,y] of[[-7.6,-13],[7.6,-13],[-8.3,0],[8.3,0],[-6.8,11],[6.8,11],[0,17]])rivet(P,x,y,'#e0c070',.7);}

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
  const h=p.hip,l=p.lean,add=q=>{const r=spin(q[0],q[1],l);return [h[0]+r[0],h[1]+r[1]];},br=(p.br||0)*.5;
  const nS=add([B.sh[0][0],B.sh[0][1]-br]),fS=add([B.sh[1][0],B.sh[1][1]-br]),hN=[h[0]-B.hip,h[1]],hF=[h[0]+B.hip,h[1]];
  const leg=(o,f)=>{const a=spin(0,-B.ank,f[2]*.7),r=reach(o,[f[0]+a[0]*-.0+(f[2]>0?f[2]*2:0),f[1]-B.ank-(f[2]>0?f[2]*3.6:0)],B.thigh,B.shin,-1);return {h:o,k:r.j,a:r.e,t:f[2]};};
  const arm=(o,q,s)=>{const r=reach(o,q,B.arm[0],B.arm[1],s);return {s:o,e:r.j,h:r.e};};
  return {h,l,br,add,N:arm(nS,p.hN,B.elbow?B.elbow[0]:1),F:arm(fS,p.hF,B.elbow?B.elbow[1]:1),LN:leg(hN,p.fN),LF:leg(hF,p.fF),neck:add([B.neck[0],B.neck[1]-br])};
}

// swept-back hair, cut from locks
function hairLocks(P,c,L){L.forEach(([w,...pts],i)=>{const s=S_.limb(...pts.map((p,k)=>[p[0],p[1],w*(p[2]===undefined?[.75,1,.8,.25][Math.min(3,k)]:p[2])]));P.part(s,i&1?c:light(c,.1),MAT.hair,{r:w*.9,sh:.7,edge:.7});
  P.carve(grooves(.3,[-.35,.3].map(f=>pts.map(p=>[p[0]+f*w,p[1]+f*w*.7]))),.4,{ao:.5});});}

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
