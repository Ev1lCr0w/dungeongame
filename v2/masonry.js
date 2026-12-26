"use strict";
// ═══════════════════════════════════════════════════════════════
//  MASONRY — what is built into the walls and laid into the floors.
//  Carved with the same relief brush as the figures (sculpt.js), so the halls and
//  the people in them look like the work of one hand.
//  On a wall, (0,0) is the middle of its foot: plinth to −17, moulding from −83, 98 tall.
// ═══════════════════════════════════════════════════════════════
const addMat=(n,m)=>{m.i=MATS.length;MAT[n]=m;MATS.push(m);};
addMat('stone',{k:.07,p:12,m:0,w:.22,n:.95});addMat('marble',{k:.4,p:34,m:0,w:.26,n:.35});addMat('glass',{k:.95,p:46,m:0,w:.4,n:0});
addMat('ember',{k:0,p:4,m:0,w:.4,n:.4,e:.92});addMat('wax',{k:.16,p:14,m:0,w:.5,n:.15,s:.5});addMat('leaf',{k:.16,p:14,m:0,w:.34,n:.45});
// one carving, shaped like anything bake() returns; lit holds its four layers of torchlight
function sculpted(key,w,h,ox,oy,fn,o={}){
  const s=o.s||snap(ART_SCALE),k='relief:'+key+'@'+s.toFixed(2);let b=BAKED.get(k);if(b){BAKED.delete(k);BAKED.set(k,b);return b;}
  const P=new Sculpt(w,h,ox,oy,s);P.seed=hashOf(o.seed||key);P.cuts=[];P.on('it',[0,0,0],()=>fn(P),{ink:o.ink});
  const L={h:o.h||h,foot:o.foot===undefined?.1:o.foot,round:o.round||3,expose:o.expose||1.16,rimA:o.rimA===undefined?.4:o.rimA,fire:fireNow()},q=P.light(P.cuts[0],P.outline(L),L);
  b={c:q.c,lit:o.lit?q.lit:null,ox:-q.x,oy:-q.y,s,w:q.w,h:q.h,glows:q.glows,cast:1};
  BAKED.set(k,b);if(BAKED.size>560)BAKED.delete(BAKED.keys().next().value);return b;
}
const lay2=(g,b,x,y,flip)=>{if(flip){g.save();g.translate(x,y);g.scale(-1,1);g.drawImage(b.c,-b.ox,-b.oy,b.w,b.h);g.restore();}else g.drawImage(b.c,x-b.ox,y-b.oy,b.w,b.h);};
const rnd01=()=>PX.rnd(),between=(a,b)=>a+(b-a)*PX.rnd();
const TRIM=()=>STONEWORK[B.kind].trim;

// ── SMALL HELPERS ──
const archPts=(w,h,y0,point=.5)=>[[-w,y0],[-w,y0-h*.6],[-w*.86,y0-h*.82],[-w*.4*point*1.6,y0-h*.98],[0,y0-h*(1+.06*point)],[w*.4*point*1.6,y0-h*.98],[w*.86,y0-h*.82],[w,y0-h*.6],[w,y0]];
const S_arch=(w,h,y0,pt)=>{const L=archPts(w,h,y0,pt),p=new Path2D();p.moveTo(...L[0]);p.lineTo(...L[1]);p.quadraticCurveTo(-w,y0-h*.9,0,y0-h*(1+.05*(pt||.5)));p.quadraticCurveTo(w,y0-h*.9,w,y0-h*.6);p.lineTo(w,y0);p.closePath();return S_.of(p,[[-w,y0],[w,y0-h*1.05]]);};
// a recess with a dressed surround: dark inside, fn paints what stands in it
function alcove(P,w,h,y0,c,fn,o={}){
  P.part(S_arch(w+4.2,h+4.6,y0,o.pt),c,MAT.stone,{r:1.8,sh:1.4});
  for(let i=0;i<7;i++){const a=-Math.PI*(i+.5)/7,x=Math.cos(a)*(w+2),y=y0-h*.6+Math.sin(a)*h*.42;P.carve(S_.tube(.6,[x,y],[x+Math.cos(a)*4,y+Math.sin(a)*4.4]),.6);}
  for(const s of[-1,1])for(let y=y0-7;y>y0-h*.55;y-=8)P.carve(S_.tube(.6,[s*w,y],[s*(w+4.4),y]),.6);
  P.part(S_arch(w,h,y0,o.pt),o.back||'#0b0810',MAT.wool,{r:.6,sh:0,edge:0});
  P.within(S_arch(w,h,y0,o.pt),()=>{P.hollow(S_arch(w,h,y0,o.pt),.1,1);fn&&fn();P.hollow(S_.box(-w,y0-h*1.1,w*.7,h*1.2,1),.34,3);P.hollow(S_.box(-w,y0-h*1.1,w*2,h*.3,1),.5,3);});
  P.part(S_.box(-w-5.4,y0-1,w*2+10.8,4.4,.8),light(c,.08),MAT.stone,{r:1.2,sh:1.4});
}
function candleArt(P,x,y,h,c='#d9cba4',w=1.7){P.part(S_.oval(x,y,w*1.9,w*.8),dark(c,.12),MAT.wax,{r:.7,sh:.6});P.part(S_.box(x-w,y-h,w*2,h,.7),c,MAT.wax,{r:1.3,sh:.7});P.part(S_.limb([x-w*.7,y-h+.6,.6],[x-w*.9,y-h+3.4,.5]),light(c,.1),MAT.wax,{r:.5,sh:.3});P.part(S_.tube(.5,[x,y-h],[x+.2,y-h-1.8]),'#1c1210',MAT.wool,{r:.3,sh:0});}
function skullArt(P,x,y,k=1,c='#b9ad8c',flip=1){P.at(x,y,0,[k*flip,k],()=>{
  P.part(S_.blob([-5.4,-1],[-5.6,-5.6],[-1.4,-8.6],[4,-7.6],[6.2,-3.6],[5.4,-.4],[4.4,2.6],[-.6,3],[-4.4,1.6]),c,MAT.bone,{r:2.6,sh:1});P.part(S_.blob([-1,2],[4.4,2],[4,4.6],[-.4,4.8]),dark(c,.1),MAT.bone,{r:.9,sh:.3});
  for(const [a,b] of[[.1,-1.9],[4,-1.9]])P.part(S_.oval(a,b,1.6,1.7),'#0c0710',MAT.wool,{r:.5,sh:0,edge:0});P.part(S_.poly([1.6,1.2],[2.3,-.6],[3,1.2]),'#0c0710',MAT.wool,{r:.3,sh:0,edge:0});for(let i=0;i<4;i++)P.carve(S_.tube(.35,[.2+i*1.1,2.4],[.2+i*1.1,4.4]),.5);});}
function chainLinks(P,x0,y0,x1,y1,c='#7d828e'){const n=Math.max(2,Math.round(Math.hypot(x1-x0,y1-y0)/3.4)),a=Math.atan2(y1-y0,x1-x0)-Math.PI/2;for(let i=0;i<=n;i++){const t=i/n;P.at(x0+(x1-x0)*t,y0+(y1-y0)*t,a,1,()=>i&1?P.part(S_.box(-.55,-2.3,1.1,4.6,.5),c,MAT.iron,{r:.5,sh:.5}):P.part({...S_.oval(0,0,1.35,2.2),w:.95,b:[-2,-3,2,3]},c,MAT.iron,{r:.45,sh:.5}));}}
function ivy(P,pts,n,cs=['#3f6a30','#54823a','#2f5228']){P.part(S_.tube(1.1,...pts),'#3a2c1e',MAT.wood,{r:.6,sh:.6});for(let i=0;i<n;i++){const t=PX.rnd()*(pts.length-1),k=t|0,a=pts[k],b=pts[k+1],x=a[0]+(b[0]-a[0])*(t-k)+between(-3.6,3.6),y=a[1]+(b[1]-a[1])*(t-k)+between(-2,2),r=between(1.6,3);P.at(x,y,between(-1,1),1,()=>P.part(S_.blob([-r,-r*.5],[0,-r*.8],[r,-r*.5],[r*.4,r*.5],[0,r*1.2],[-r*.4,r*.5]),cs[PX.rnd()*cs.length|0],MAT.leaf,{r:.9,sh:.7}));}}
function shroom(P,x,y,h,w,c,o={}){const st='#c8bfa4';P.part(S_.limb([x,y,w*.24],[x+(o.lean||0)*.5,y-h*.5,w*.17],[x+(o.lean||0),y-h,w*.2]),st,MAT.skin,{r:1.1,sh:1});P.at(x+(o.lean||0),y-h,0,1,()=>{P.part(S_.blob([-w,.8],[-w*.9,-w*.5],[-w*.2,-w*.95],[w*.6,-w*.8],[w,.2],[w*.6,1.4],[-w*.5,1.6]),c,MAT.wet,{r:w*.42,sh:1.4});P.tint(S_.oval(-w*.2,-w*.55,w*.42,w*.2),'#ffffff',.18,1);for(let i=0;i<5;i++)P.part(S_.oval(between(-w*.7,w*.7),between(-w*.7,-w*.1),w*.09+.25),light(c,.55),MAT.skin,{r:.4,sh:0});if(o.glow)P.glow(0,-w*.2,w*(o.glow===true?2.4:o.glow),light(c,.1),.5);});}
function crystal(P,x,y,h,w,a,c){P.at(x,y,a,1,()=>{P.part(S_.poly([-w,0],[-w,-h+w*1.6],[0,-h],[w,-h+w*1.6],[w,0],[0,w*.4]),c,MAT.glass,{r:.8,sh:1.2});P.part(S_.poly([-w,0],[-w,-h+w*1.6],[0,-h],[-w*.1,0]),light(c,.28),MAT.glass,{r:.5,flat:[-.6,-.1],sh:0,edge:0});P.carve(S_.tube(.4,[-w*.1,0],[0,-h]),-.3,{li:.5});});}
function rubbleArt(P,n,wx,wy,c,r0=1.4,r1=3.4){for(let i=0;i<n;i++){const x=between(-wx,wx),y=between(-wy,wy),r=between(r0,r1);P.part(S_.blob([x-r,y],[x-r*.5,y-r*.8],[x+r*.6,y-r*.7],[x+r,y+.1],[x+r*.4,y+r*.5],[x-r*.6,y+r*.5]),mix(c,'#221c24',PX.rnd()*.4),MAT.stone,{r:r*.7,sh:1});}}

// ── COLUMNS set against the walls ── 20 wide, foot to moulding
const COLUMN={
  slab(P){const c=TRIM();P.part(S_.box(-10,-12,20,13,1.4),dark(c,.06),MAT.stone,{r:2});P.part(S_.box(-8.4,-17,16.8,6,1.6),c,MAT.stone,{r:1.8});P.part(S_.box(-6,-84,12,68,1),c,MAT.stone,{r:4.6,sh:3,c2:dark(c,.18)});for(const y of[-34,-52,-69])P.carve(S_.tube(.7,[-6,y],[6,y]),.7);
    P.part(S_.blob([-6,-80],[-9.6,-88],[9.6,-88],[6,-80],[0,-79]),c,MAT.stone,{r:2.2});P.part(S_.box(-10.6,-95,21.2,8,1),light(c,.08),MAT.stone,{r:1.6,sh:2});P.carve(S_.tube(.7,[2,-60],[-1,-52],[3,-44]),.7);},
  cobble(P){const c=TRIM();P.part(S_.box(-10,-13,20,14,2),dark(c,.1),MAT.stone,{r:2.4});P.part(S_.box(-6.4,-84,12.8,72,1.4),c,MAT.stone,{r:4.6,sh:3,c2:dark(c,.3)});for(const y of[-28,-45,-62])P.carve(S_.tube(1,[-6.4,y],[6.4,y+1]),.8);P.part(S_.box(-10.4,-94,20.8,11,1.6),light(c,.04),MAT.stone,{r:2,sh:2});P.tint(S_.blob([-10,-94],[10,-94],[6,-78],[1,-84],[-6,-72]),'#4f7a34',.7,2);P.tint(S_.blob([-10,0],[10,0],[8,-10],[-3,-7],[-9,-16]),'#46702f',.7,2);
    ivy(P,[[5,-92],[7,-74],[1,-58],[-5,-46],[2,-30],[6,-16]],26);},
  basalt(P){const c=TRIM();P.part(S_.poly([-10.6,0],[-10.6,-10],[-7.6,-15],[7.6,-15],[10.6,-10],[10.6,0]),dark(c,.16),MAT.stone,{r:1.6});for(const [a,b,f,k] of[[-7,-2.6,-.75,.05],[-2.6,2.8,0,.02],[2.8,7,.75,.26]])P.part(S_.box(a,-88,b-a,74,.4),dark(c,k),MAT.stone,{r:.9,flat:[f,0],sh:a<-6?2.4:0,c2:dark(c,k+.22)});
    P.part(S_.poly([-10.8,-96],[10.8,-96],[7.4,-84],[-7.4,-84]),c,MAT.stone,{r:1.6,sh:2});for(const y of[-30,-66]){P.part(S_.box(-8,y,16,5.4,.6),'#4a4448',MAT.iron,{r:1,sh:1.4});for(const x of[-5.4,0,5.4])P.part(S_.oval(x,y+2.7,1),'#8d8488',MAT.steel,{r:.7,sh:.4});}
    P.part(S_.tube(1.1,[-1,-60],[1,-53],[-1.6,-46],[.6,-38]),'#ff8a34',MAT.ember,{r:.4,sh:0,edge:0});P.glow(0,-49,9,'#ff6a1e',.55);},
  marble(P){const c=TRIM();P.part(S_.box(-10.4,-9,20.8,10,1),dark(c,.2),MAT.marble,{r:1.6});P.part(S_.box(-8.6,-15,17.2,7,2.4),c,MAT.marble,{r:2.2});P.part(S_.box(-6.4,-82,12.8,68,.6),c,MAT.marble,{r:2.6,sh:3,c2:dark(c,.28)});for(const x of[-3.6,0,3.6])P.carve(S_.tube(1.5,[x,-79],[x,-18]),.95);
    P.part(S_.box(-7.4,-20,14.8,2.4,.8),'#a98644',MAT.gold,{r:.8});P.part(S_.box(-7.4,-80,14.8,2.4,.8),'#a98644',MAT.gold,{r:.8});P.part(S_.poly([-10.4,-96],[10.4,-96],[6.6,-82],[-6.6,-82]),light(c,.06),MAT.marble,{r:1.6,sh:2});skullArt(P,-.4,-86,.78,'#c9bd9c');},
};
const bakeColumn=()=>sculpted('col|'+B.kind,30,104,15,101,COLUMN[B.kind],{h:104,foot:.16});

// ── ON THE WALLS ── {fn, hang: sways from its top, lamp, fire: where flames burn, live(x,y): what moves}
const cloth=(P,w,y0,y1,c,trim,o={})=>{ // a hanging cloth with folds and a torn or pointed hem
  const h=y1-y0,pt=o.pts||[[-w,y1-5],[-w*.5,y1-1],[0,y1+5],[w*.5,y1-1],[w,y1-5]];
  P.part(S_.poly([-w,y0],[w,y0],...pt.slice().reverse()),c,MAT.cloth,{r:1.4,sh:2.4,c2:dark(c,.3)});
  for(const [x,d] of[[-w*.72,.8],[-w*.3,1],[w*.16,.9],[w*.62,1]])P.carve(S_.tube(3,[x,y0+1],[x*1.04,y0+h*.5],[x*.96,y1-3]),d,{ao:.34});
  if(trim){P.part(S_.box(-w,y0+1.4,w*2,1.8,.2),trim,MAT.gold,{r:.6,sh:.3});for(const s of[-1,1])P.part(S_.tube(1.1,[s*(w-1.6),y0+3],[s*(w-1.7),y1-6]),trim,MAT.gold,{r:.4,sh:.2});}
};
const rod=(P,w,y,c='#6b4a2c')=>{P.part(S_.limb([-w-2,y,1.4],[w+2,y,1.4]),c,MAT.wood,{r:1.2,sh:1.6});for(const s of[-1,1])P.part(S_.oval(s*(w+3),y,1.9),'#b08a42',MAT.gold,{r:1.4,sh:.8});};
const WALLS={
  slab:{
    banner:{hang:1,fn(P){rod(P,13,-80);cloth(P,12,-79,-26,'#2b4684','#c2a052');P.part(S_.blob([-6,-62],[0,-64.5],[6,-62],[5.4,-52],[0,-45],[-5.4,-52]),'#c9a951',MAT.gold,{r:1.4,sh:.7});P.part(S_.blob([-4.2,-60.4],[0,-62.2],[4.2,-60.4],[3.8,-53],[0,-47.6],[-3.8,-53]),'#7d2029',MAT.cloth,{r:.9,sh:.3});P.part(S_.poly([-.8,-60],[.8,-60],[.8,-49.4],[-.8,-49.4]),'#e0c676',MAT.gold,{r:.5,sh:.2});P.part(S_.poly([-3,-56.6],[3,-56.6],[3,-55],[-3,-55]),'#e0c676',MAT.gold,{r:.5,sh:.2});}},
    window:{lamp:{r:3.6,c:[120,150,215],k:.62,y:1.5},shaft:'#9db8f0',fn(P){alcove(P,10.6,48,-26,TRIM(),()=>{P.part(S_arch(10.6,48,-26),'#5b7fc0',MAT.ember,{r:.5,sh:0,edge:0,c2:'#22355f'});P.part(S_.oval(3.6,-58,3.8),'#e9f0ff',MAT.ember,{r:.6,sh:0,edge:0});P.tint(S_.oval(3.6,-58,8),'#b8ccff',.4,3);P.tint(S_.blob([-11,-30],[-4,-37],[3,-33],[11,-39],[11,-25],[-11,-25]),'#101a34',.9,1);});for(const x of[-5.4,0,5.4])P.part(S_.box(x-.9,-76,1.8,51,.6),'#33323c',MAT.iron,{r:.8,sh:1.2});for(const y of[-38,-54])P.part(S_.box(-10.6,y,21.2,1.8,.6),'#33323c',MAT.iron,{r:.8,sh:.8});P.glow(0,-52,26,'#8fb0ff',.26,{halo:1});}},
    arms:{fn(P){for(const s of[-1,1])P.at(s*2,-46,s*.72,[s*.98,.98],()=>ARMS.longsword(P));P.at(0,-48,0,1,()=>{P.part(S_.blob([-10,-12],[0,-14.4],[10,-12],[9.2,3],[0,13.6],[-9.2,3]),'#8d97a4',MAT.steel,{r:1.8,sh:2.4});P.part(S_.blob([-8,-10],[0,-12],[8,-10],[7.4,2.2],[0,11],[-7.4,2.2]),'#7c2029',MAT.cloth,{r:1.4,sh:.2});P.part(S_.blob([-8,-10],[0,-12],[0,11],[-7.4,2.2]),'#253c74',MAT.cloth,{r:1.2,sh:.1});P.part(S_.box(-1.1,-11,2.2,21,.5),'#c9a24a',MAT.gold,{r:.8,sh:.4});P.part(S_.oval(0,-2,3),'#d9b45a',MAT.gold,{r:2,sh:.8});});}},
    chains:{hang:.7,fn(P){for(const s of[-1,1]){P.part(S_.oval(s*10,-74,3),'#5b5f6a',MAT.iron,{r:1.6});chainLinks(P,s*10,-73,s*9,s<0?-42:-32);P.at(s*9,s<0?-38:-28,0,1,()=>{P.part({...S_.oval(0,0,4,3.4),w:2.2,b:[-6,-6,6,6]},'#6a6e7a',MAT.iron,{r:.9,sh:.9});});}}},
    captive:{fn(P){const c='#b5a988';for(const s of[-1,1]){P.part(S_.oval(s*13,-68,2.6),'#5b5f6a',MAT.iron,{r:1.4});chainLinks(P,s*13,-67,s*11.4,-60);P.part({...S_.oval(s*11,-57,2,1.8),w:1.3,b:[s*11-3,-60,s*11+3,-54]},'#6a6e7a',MAT.iron,{r:.6});P.part(S_.limb([s*10.6,-56,.9],[s*8.4,-49,1.1]),c,MAT.bone,{r:.9});P.part(S_.limb([s*8.4,-49,1.1],[s*4.4,-43.6,1]),c,MAT.bone,{r:.9});}
      P.part(S_.limb([0,-44,1.3],[.6,-32,1.4],[0,-24,1.2]),c,MAT.bone,{r:1});for(let i=0;i<5;i++)for(const s of[-1,1])P.part(S_.tube(1.1,[0,-42.6+i*2.7],[s*4.8,-43+i*2.7],[s*4.4,-39.6+i*2.7],[s*1.4,-38.8+i*2.7]),c,MAT.bone,{r:.5,sh:.6});P.part(S_.blob([-4,-26],[4,-26],[3,-21],[0,-19.6],[-3,-21]),c,MAT.bone,{r:1.4});for(const s of[-1,1]){P.part(S_.limb([s*2.4,-22,1.1],[s*4.4,-14,1.1]),c,MAT.bone,{r:.9});P.part(S_.limb([s*4.4,-14,1.1],[s*3.4,-5,.9]),c,MAT.bone,{r:.9});}
      P.part(S_.poly([-4.6,-26],[4.6,-26],[5.4,-15],[2,-18],[-1,-13],[-3,-17],[-5.6,-14]),'#4a3a34',MAT.cloth,{r:.9});P.at(1,-49,.3,1,()=>skullArt(P,0,0,.92,c));}},
    niche:{fire:[[-6,-37.4,.26],[6.4,-34.6,.24]],lamp:{r:2.4,c:[255,190,110],k:.55},fn(P){const c=TRIM();alcove(P,11,42,-25,c,()=>{const m='#8a8792';P.part(S_.blob([-7,-24],[-6,-33],[-2,-36],[3,-36],[6.6,-33],[7.4,-24]),m,MAT.stone,{r:2.4,sh:1.4});P.part(S_.oval(.4,-43,4.2,5.2),light(m,.08),MAT.stone,{r:2.4,sh:1.2});P.part(S_.blob([-4.4,-43],[-4.6,-49],[.4,-51],[5.2,-48.6],[4.6,-44],[2,-46.4],[-2,-46]),dark(m,.1),MAT.stone,{r:1.3,sh:.5});P.carve(S_.tube(.5,[1,-43.4],[1.6,-41.4],[.6,-41]),.5);P.hollow(S_.oval(2,-44,1),.6,.4);P.hollow(S_.oval(-1.2,-44,1),.6,.4);});candleArt(P,-6,-25.4,9);candleArt(P,6.4,-25.4,6.4);}},
    tapestry:{hang:.5,fn(P){rod(P,16,-80,'#4e3a26');cloth(P,16,-79,-28,'#6d2430','#b8934a',{pts:[[-16,-28],[-9,-26],[-5,-30],[3,-26.6],[9,-29],[16,-27]]});const g='#c4a45c';for(const x of[-8,0,8])P.part(S_.poly([x-2.6,-40],[x-2.6,x?-52:-60],[x+2.6,x?-52:-60],[x+2.6,-40]),g,MAT.cloth,{r:.9,sh:.4});for(const [x,y] of[[-8,-53],[0,-61],[8,-53]])for(const d of[-2,0,2])P.part(S_.box(x+d-.7,y-1.6,1.4,2.6,.2),g,MAT.cloth,{r:.5,sh:.3});P.part(S_.box(-11,-42,22,4,.4),g,MAT.cloth,{r:1,sh:.4});P.part(S_arch(1.6,5,-38),'#40121a',MAT.cloth,{r:.4,sh:0});for(const [x,y] of[[-9,-68],[0,-71],[9,-68]])P.part(S_.poly([x,y-3],[x+.9,y-.9],[x+3,y],[x+.9,y+.9],[x,y+3],[x-.9,y+.9],[x-3,y],[x-.9,y-.9]),g,MAT.gold,{r:.6,sh:.3});}},
    shelf:{fire:[[11,-49,.24]],lamp:{r:2,c:[255,190,110],k:.4},fn(P){for(const [y,k] of[[-30,0],[-52,1]]){P.part(S_.box(-17,y,34,3,.6),'#6a4526',MAT.wood,{r:1,sh:3});for(const s of[-1,1])P.part(S_.poly([s*13-1.2,y+3],[s*13+1.2,y+3],[s*13,y+9]),'#4d3019',MAT.wood,{r:.7});let x=-15;const C=['#7b2a2c','#2f5a4a','#3b4276','#8d6a2c','#5a3566'];while(x<(k?4:12)){const w=between(2.2,4),h=between(9,14);if(PX.rnd()<.8)P.part(S_.box(x,y-h,w,h,.4),C[PX.rnd()*5|0],MAT.leather,{r:.8,sh:.8});else skullArt(P,x+3,y-4.6,.66);x+=w+.4+(PX.rnd()<.2?4:0);}}candleArt(P,11,-52,6);P.part(S_.blob([12,-30],[10.4,-34],[12.4,-37],[12.4,-40],[15,-40],[15,-37],[17,-34],[15.6,-30]),'#4f8a6a',MAT.glass,{r:1.2,sh:.8});}},
  },
  cobble:{
    roots:{hang:.35,fn(P){for(let i=0;i<6;i++){const x=-17+i*6.8,l=between(26,60),d=between(-5,5);P.part(S_.limb([x,-94,2.4],[x+d,-94+l*.4,1.9],[x-d*.6,-94+l*.75,1.2],[x+d*.4,-94+l,.5]),'#5a4630',MAT.wood,{r:1.6,sh:2});if(i&1)P.part(S_.limb([x+d,-94+l*.4,1.2],[x+d+7,-94+l*.6,.8],[x+d+6,-94+l*.8,.4]),'#6a5438',MAT.wood,{r:.8,sh:1.4});}for(let i=0;i<16;i++){const x=between(-18,18),y=between(-92,-66);P.at(x,y,between(-1,1),1,()=>P.part(S_.blob([-2.4,-1],[0,-2.4],[2.4,-1],[0,3]),['#4a7a35','#5f9440','#38602c'][i%3],MAT.leaf,{r:.9,sh:.8}));}}},
    shelves:{lamp:{r:2.6,c:[90,220,190],k:.5},fn(P){for(const [x,y,w,c] of[[-9,-34,9,'#4fae9c'],[7,-46,10,'#57b8a6'],[-5,-58,8,'#3f9a90'],[10,-28,6.6,'#63c4a8'],[2,-70,6,'#4fae9c']]){P.part(S_.blob([x-w,y+1],[x-w*.8,y-w*.36],[x,y-w*.5],[x+w*.8,y-w*.36],[x+w,y+1],[x+w*.5,y+w*.34],[x-w*.5,y+w*.34]),c,MAT.wet,{r:w*.26,sh:3});P.part(S_.blob([x-w*.8,y+1.4],[x,y+.8],[x+w*.8,y+1.4],[x+w*.4,y+w*.34],[x-w*.4,y+w*.34]),'#d8e8c8',MAT.skin,{r:.9,sh:0});P.carve(S_.tube(.5,[x-w*.7,y-w*.1],[x,y-w*.28],[x+w*.7,y-w*.1]),.5);P.glow(x,y+1,w*1.8,'#6ff0d0',.42);}}},
    vines:{hang:.8,fn(P){rod(P,9,-84,'#4d3b28');for(const x of[-10,-4,2,8,13])ivy(P,[[x,-90],[x+between(-3,3),-70],[x+between(-4,4),-50],[x+between(-4,4),between(-40,-24)]],13);}},
    hollow:{eyes:1,fn(P){P.part(S_.blob([-14,-30],[-15,-48],[-5,-62],[8,-60],[15,-46],[12,-30],[0,-24]),'#2c3a30',MAT.stone,{r:2.4,sh:0});P.part(S_.blob([-10.6,-31],[-11,-46],[-4,-56],[6,-55],[11,-44],[9,-31],[0,-27]),'#050806',MAT.wool,{r:1,sh:0,edge:0});for(const [x,y,l] of[[-9,-50,9],[-3,-56,7],[4,-55,10],[9,-48,6]])P.part(S_.limb([x,y,1.2],[x+1,y+l*.6,.9],[x-.6,y+l,.3]),'#5d4a32',MAT.wood,{r:.8});for(let i=0;i<9;i++)P.part(S_.blob([-14+i*3.4,-28],[-13+i*3.4,-32],[-11+i*3.4,-28.6],[-12+i*3.4,-25]),'#46702f',MAT.leaf,{r:1,sh:.8});}},
    leak:{drip:'#9fe0d0',fn(P){const c=TRIM();P.part(S_.box(-7,-62,14,10,1.6),c,MAT.stone,{r:1.8,sh:2});P.part(S_.oval(0,-56.6,3.6),'#050806',MAT.wool,{r:.8,sh:0});P.part(S_.limb([0,-56,2.4],[.6,-44,2],[-.4,-26,2.6],[0,-10,3.6]),'#6fa89c',MAT.glass,{r:1.2,sh:.4,a:.6,edge:.1});P.tint(S_.blob([-6,-50],[6,-50],[9,-6],[-9,-6]),'#3f6a2c',.6,3);for(let i=0;i<22;i++){const y=between(-46,-6),s=PX.rnd()<.5?-1:1;P.at(s*between(3,9),y,between(-1,1),1,()=>P.part(S_.blob([-2,-.8],[0,-2],[2,-.8],[0,2.2]),i&1?'#5f9440':'#3f6a30',MAT.leaf,{r:.8,sh:.6}));}}},
    glowcaps:{lamp:{r:3.2,c:[130,235,170],k:.62},fn(P){for(const [x,h,w,c,l] of[[-11,30,8,'#3f9e8c',-3],[4,46,11,'#4fb48c',2],[13,24,6.4,'#6cc47c',3],[-3,18,6,'#58b0a0',-1]])shroom(P,x,-1,h,w,c,{lean:l,glow:2.6});}},
    idol:{fn(P){const c='#66705f';alcove(P,12,46,-22,TRIM(),()=>{P.part(S_.blob([-10,-20],[-11,-40],[-6,-54],[6,-54],[11,-40],[10,-20]),c,MAT.stone,{r:3.4,sh:1.4});for(const s of[-1,1]){P.part(S_.oval(s*4.4,-43,2.6,3),dark(c,.2),MAT.stone,{r:.9,sh:.4});P.part(S_.oval(s*4.4,-42.6,1.3),'#9ff0b0',MAT.ember,{r:.5,sh:0});P.glow(s*4.4,-42.6,6,'#7df0a0',.7);}P.part(S_.blob([-1.8,-44],[1.8,-44],[2.8,-34],[-2.8,-34]),light(c,.06),MAT.stone,{r:1.3});P.hollow(S_.blob([-6,-31],[0,-29.6],[6,-31],[4,-26],[-4,-26]),.85,.5);for(let i=0;i<4;i++)P.part(S_.box(-4.4+i*2.4,-31,1.6,2.6,.4),light(c,.2),MAT.stone,{r:.5,sh:.2});});P.tint(S_.blob([-16,-24],[-8,-28],[0,-23],[16,-27],[16,-18],[-16,-18]),'#4f7a34',.75,1.4);ivy(P,[[13,-70],[15,-54],[11,-38],[14,-22]],16);}},
  },
  basalt:{
    furnace:{lamp:{r:3.8,c:[255,116,40],k:1},embers:1,fn(P){const c=TRIM();P.part(S_arch(17,50,-15,.2),c,MAT.stone,{r:2.2,sh:2});P.part(S_arch(12.4,42,-18,.2),'#ff9a3a',MAT.ember,{r:.6,sh:0,edge:0,c2:'#ffd27a'});P.tint(S_.blob([-13,-62],[13,-62],[12,-44],[4,-38],[-3,-46],[-12,-38]),'#c2310c',.85,3);P.tint(S_.blob([-12,-20],[-6,-32],[-1,-24],[4,-36],[8,-24],[12,-30],[12,-17],[-12,-17]),'#fff0b0',.8,1.6);for(const x of[-9,-4.5,0,4.5,9])P.part(S_.box(x-1.2,-60,2.4,43,.6),'#2b2426',MAT.iron,{r:.9,sh:.6});for(const y of[-28,-46])P.part(S_.box(-13,y,26,2.6,.6),'#2b2426',MAT.iron,{r:.9,sh:.6});P.part(S_.box(-18,-18,36,5,1),light(c,.05),MAT.stone,{r:1.4,sh:1.4});for(const s of[-1,1])P.part(S_.oval(s*14.8,-44,1.5),'#7d7478',MAT.steel,{r:1});P.glow(0,-34,34,'#ff7a26',.6);}},
    spout:{lamp:{r:3.6,c:[255,104,30],k:.95},pour:1,fn(P){const c='#554844';P.part(S_.blob([-15,-44],[-14,-64],[-6,-74],[6,-74],[14,-64],[15,-44],[8,-34],[-8,-34]),c,MAT.stone,{r:3.6,sh:3});for(const s of[-1,1]){P.part(S_.limb([s*9,-68,3],[s*17,-74,2],[s*16,-84,.6]),light(c,.14),MAT.bone,{r:1.8,sh:1.6});P.part(S_.blob([s*2,-60],[s*9,-64],[s*12,-59],[s*4,-56]),dark(c,.2),MAT.stone,{r:1,sh:.6});P.part(S_.oval(s*6.6,-57.4,2.4,1.5),'#ffb84a',MAT.ember,{r:.5,sh:0});P.glow(s*6.6,-57.4,8,'#ff8a2e',.8);}
      P.part(S_.blob([-2.6,-58],[2.6,-58],[4,-49],[0,-47.4],[-4,-49]),light(c,.05),MAT.stone,{r:1.6});P.part(S_.blob([-9,-46],[0,-44],[9,-46],[7,-36],[-7,-36]),'#ff8a2a',MAT.ember,{r:.8,sh:0});for(const [x,l] of[[-7.4,5],[-4,3.6],[4,3.6],[7.4,5]])P.part(S_.poly([x-1.2,-45.4],[x+1.2,-45.4],[x,-45.4+l]),'#cfc0a0',MAT.bone,{r:.6,sh:.3});P.part(S_.limb([0,-40,3.4],[0,-26,2.6],[0,-4,3.6]),'#ff9a34',MAT.ember,{r:.8,sh:0,edge:0,c2:'#ff5a14'});P.tint(S_.tube(2,[-.4,-39],[0,-20],[0,-6]),'#ffe08a',.8,.7);P.glow(0,-22,20,'#ff7a26',.6);}},
    chains:{hang:.7,fn(P){for(const [x,y] of[[-11,-36],[0,-26],[11,-44]]){P.part(S_.oval(x,-80,2.8),'#4d484c',MAT.iron,{r:1.4});chainLinks(P,x,-78,x,y,'#6d666a');P.part(S_.tube(2.2,[x,y],[x,y+5],[x+4.4,y+7.4],[x+6,y+2.6]),'#6d666a',MAT.iron,{r:.9,sh:1});}}},
    banner:{hang:1,fn(P){rod(P,13,-80,'#3a2c2a');cloth(P,12,-79,-24,'#7d2018','#b98a3a',{pts:[[-12,-34],[-8,-26],[-5,-33],[-1,-22],[3,-30],[7,-24],[12,-36]]});P.part(S_.blob([-6,-58],[-8,-66],[-3,-62],[0,-65],[3,-62],[8,-66],[6,-58],[3,-50],[0,-46],[-3,-50]),'#e0a03a',MAT.gold,{r:1.2,sh:.5});for(const s of[-1,1])P.hollow(S_.oval(s*2.4,-57,1.1,.8),.8,.3);P.tint(S_.blob([-12,-40],[-4,-34],[5,-38],[12,-42],[12,-22],[-12,-22]),'#160807',.75,3);}},
    shards:{fn(P){for(const [x,h,w,a] of[[-12,34,4,-.24],[-5,52,5,-.08],[4,42,4.6,.1],[11,28,3.8,.3],[0,24,3.6,-.02]])crystal(P,x,0,h,w,a,'#2c2330');for(const [x,y,x2,y2] of[[-5,-4,-6,-26],[4,-3,6,-20]]){P.part(S_.tube(1,[x,y],[x2,y2]),'#ff7a2a',MAT.ember,{r:.4,sh:0,edge:0});}P.glow(0,-10,18,'#ff6a1e',.45);}},
    vent:{lamp:{r:3.4,c:[255,110,40],k:.8},embers:1,fn(P){P.part(S_.blob([-4,-78],[5,-66],[-1,-54],[8,-40],[3,-26],[6,-14],[-2,-14],[-6,-28],[-2,-42],[-9,-56],[-5,-68]),'#2c1a16',MAT.stone,{r:2,sh:0});P.part(S_.blob([-3,-74],[2.6,-65],[-3.4,-54],[5,-40],[0,-27],[3,-15],[0,-15],[-3.4,-28],[0,-41],[-6.6,-55],[-3,-66]),'#ff8a2e',MAT.ember,{r:.8,sh:0});P.tint(S_.tube(1.4,[-1.6,-70],[-4,-56],[2,-40],[-1,-27],[1.4,-17]),'#ffe9a0',.9,.8);P.glow(0,-44,26,'#ff7a22',.6);}},
    rack:{fn(P){P.part(S_.box(-17,-66,34,3.4,.8),'#4a3426',MAT.wood,{r:1.2,sh:2.4});P.part(S_.box(-17,-30,34,3.4,.8),'#4a3426',MAT.wood,{r:1.2,sh:2.4});P.at(-11,-40,0,.94,()=>ARMS.longsword(P));P.at(0,-44,0,.78,()=>ARMS.greataxe(P));P.at(11,-40,0,.94,()=>ARMS.longsword(P));for(const x of[-15.4,15.4])P.part(S_.box(x-1.6,-70,3.2,46,.8),'#5b4230',MAT.wood,{r:1.1,sh:1.6});}},
  },
  marble:{
    ossuary:{fn(P){const c=TRIM();for(const y of[-24,-46,-68]){P.part(S_.box(-18,y-19,36,20,1),dark(c,.1),MAT.marble,{r:1.4,sh:1.4});P.part(S_.box(-16,y-17.6,32,16.4,.6),'#07050c',MAT.wool,{r:.6,sh:0,edge:0});P.within(S_.box(-16,y-17.6,32,16.4,.6),()=>{for(let i=0;i<4;i++)skullArt(P,-12+i*8+between(-.8,.8),y-5.4,.88,mix('#a99d7e','#7d7466',PX.rnd()),PX.rnd()<.5?-1:1);for(let i=0;i<3;i++)P.part(S_.limb([between(-15,10),y-13,1],[between(-10,15),y-12,1]),'#8d8268',MAT.bone,{r:.8,sh:.6});P.hollow(S_.box(-16,y-18,32,7,1),.7,2);});P.part(S_.box(-18.6,y-1.6,37.2,3,.6),light(c,.06),MAT.marble,{r:1,sh:1.2});}}},
    candles:{fire:[[-12,-43.4,.3],[-6,-48.4,.34],[0,-45.4,.3],[6,-51.4,.36],[12,-41.4,.28]],lamp:{r:3.4,c:[120,255,175],k:.72},fn(P){const c=TRIM();P.part(S_.poly([-17,-32],[17,-32],[11,-22],[-11,-22]),c,MAT.marble,{r:1.8,sh:3});P.part(S_.box(-18,-36,36,5,.8),light(c,.1),MAT.marble,{r:1.4,sh:2});for(const [x,h] of[[-12,6],[-6,11],[0,8],[6,14],[12,4]])candleArt(P,x,-35.6,h,'#c8c0b4');for(const [x,l] of[[-13,9],[-5,6],[7,11]])P.part(S_.limb([x,-33,1.1],[x+.3,-33+l*.6,.9],[x,-33+l,.6]),'#c8c0b4',MAT.wax,{r:.8,sh:.6});P.tint(S_.oval(0,-58,17,15),'#8dffb8',.1,5);}},
    knight:{fn(P){const c='#7c7496';alcove(P,11.6,58,-16,TRIM(),()=>{P.part(S_.blob([-8,-14],[-9,-40],[-7,-50],[7,-50],[9,-40],[8,-14]),c,MAT.marble,{r:3.4,sh:1.4});P.part(S_.oval(0,-57,4.8,6),light(c,.06),MAT.marble,{r:2.4,sh:1.2});P.part(S_.box(-4.6,-58.6,9.2,2,.4),'#0a0812',MAT.wool,{r:.4,sh:0});P.part(S_.box(-.7,-62,1.4,9,.4),light(c,.16),MAT.marble,{r:.6,sh:.3});for(const s of[-1,1]){P.part(S_.oval(s*8,-47,3.6,3.2),light(c,.06),MAT.marble,{r:1.8,sh:1});P.part(S_.limb([s*8.4,-45,2.2],[s*8,-36,2],[s*2,-33,1.7]),c,MAT.marble,{r:1.5,sh:.8});}P.part(S_.box(-1.2,-38,2.4,24,.4),light(c,.24),MAT.marble,{r:.9,sh:1});P.part(S_.box(-5,-39,10,2.2,.6),light(c,.24),MAT.marble,{r:.8,sh:.6});P.part(S_.oval(0,-42,1.8),light(c,.24),MAT.marble,{r:1,sh:.4});},{pt:.9});}},
    tablet:{lamp:{r:2.6,c:[170,110,255],k:.6},fn(P){const c=TRIM();P.part(S_.blob([-14,-20],[-14,-66],[-9,-76],[9,-76],[14,-66],[14,-20]),dark(c,.06),MAT.marble,{r:2.2,sh:2.4});P.carve(S_.of(curve([[-11,-23],[-11,-64],[-7,-73],[7,-73],[11,-64],[11,-23]]),[[-11,-73],[11,-23]]),0);const ru='#b88cff';for(let r=0;r<5;r++)for(let i=0;i<4;i++){const x=-8+i*5.3,y=-64+r*9,L=[[x+between(-1.4,1.4),y-3],[x+between(-1.8,1.8),y],[x+between(-1.4,1.4),y+3]];P.part(S_.tube(1,...L),ru,MAT.ember,{r:.4,sh:0,edge:0});if(PX.rnd()<.6)P.part(S_.tube(.9,[x-1.6,y-between(0,2)],[x+1.8,y+between(-1,2)]),ru,MAT.ember,{r:.4,sh:0,edge:0});}P.glow(0,-46,26,'#a878ff',.55);}},
    window:{lamp:{r:3.4,c:[168,112,240],k:.62,y:1.5},shaft:'#b48cff',fn(P){alcove(P,11.6,54,-24,TRIM(),()=>{P.part(S_arch(11.6,54,-24,.9),'#3d2170',MAT.ember,{r:.5,sh:0,edge:0});const C=['#8a4fe0','#4b2ca8','#c05ad0','#3f7fd0','#6a3fc0'];for(let i=0;i<8;i++){const a=i*Math.PI/4;P.part(S_.poly([0,-58],[Math.cos(a-.34)*8.6,-58+Math.sin(a-.34)*8.6],[Math.cos(a+.34)*8.6,-58+Math.sin(a+.34)*8.6]),C[i%5],MAT.ember,{r:.4,sh:0,edge:.4});}P.part(S_.oval(0,-58,2.4),'#ffe6a0',MAT.ember,{r:.5,sh:0});for(let r=0;r<3;r++)for(let i=0;i<3;i++)P.part(S_.poly([-10+i*7,-45+r*7],[-7+i*7,-48+r*7],[-4+i*7,-45+r*7],[-7+i*7,-41+r*7]),C[(r*3+i)%5],MAT.ember,{r:.4,sh:0,edge:.4});},{pt:.9});for(const x of[-3.6,3.6])P.part(S_.box(x-.7,-48,1.4,24,.4),'#1d1828',MAT.iron,{r:.6,sh:.6});P.part({...S_.oval(0,-58,9.4),w:1.5,b:[-11,-69,11,-47]},'#2a2338',MAT.iron,{r:.6,sh:.6});P.glow(0,-50,28,'#b080ff',.3,{halo:1});}},
    drape:{hang:.8,fn(P){rod(P,16,-82,'#8d6c36');for(const s of[-1,1])P.at(s*8.4,0,0,[s,1],()=>{cloth(P,8.4,-81,-18,'#4a1f68','#a98644',{pts:[[-8.4,-26],[-5,-20],[-2,-27],[2,-17],[5,-24],[8.4,-20]]});});P.part(S_.blob([-17,-81],[-8,-68],[0,-74],[8,-68],[17,-81]),'#5b2a7e',MAT.cloth,{r:2,sh:2});for(const x of[-8,8])P.part(S_.oval(x,-67,1.6),'#c9a24a',MAT.gold,{r:1,sh:.6});}},
    chains:{hang:.7,fn(P){for(const [x,y] of[[-10,-40],[10,-30]]){P.part(S_.oval(x,-78,2.8),'#5a5468',MAT.iron,{r:1.4});chainLinks(P,x,-76,x,y,'#7a7488');}P.at(-10,-34,.1,1,()=>skullArt(P,0,0,.9));P.part({...S_.oval(10,-27,4,3.4),w:2.2,b:[4,-33,16,-21]},'#7a7488',MAT.iron,{r:.9,sh:.9});}},
  },
};
const SCONCE={ // the torches that light the halls; the flame itself is drawn live at −52
  slab(P){P.part(S_.blob([-4,-26],[-5,-40],[0,-45],[5,-40],[4,-26],[0,-22]),'#4a4650',MAT.iron,{r:1.3,sh:1.8});for(const y of[-40,-28])P.part(S_.oval(0,y,1.1),'#9a9298',MAT.steel,{r:.8,sh:.4});P.part(S_.tube(2.4,[0,-30],[5,-28],[4,-37],[0,-40]),'#5a5560',MAT.iron,{r:1,sh:1.4});P.part(S_.limb([0,-32,1.9],[0,-47,2.5]),'#6b4628',MAT.wood,{r:1.5,sh:1.6});P.part(S_.blob([-6.4,-52],[6.4,-52],[4.4,-43],[-4.4,-43]),'#5f5862',MAT.iron,{r:1.8,sh:1.2});P.part(S_.box(-6.8,-53.4,13.6,2.4,.9),'#b08a42',MAT.gold,{r:.8,sh:.6});P.glow(0,-52,11,'#ff9a3c',.8);},
  cobble(P){SCONCE.slab(P);P.tint(S_.blob([-6,-26],[6,-26],[5,-44],[-5,-40]),'#4c7a58',.55,2);ivy(P,[[-5,-24],[-3,-34],[4,-38],[3,-46]],7);},
  basalt(P){P.part(S_.poly([-5,-22],[5,-22],[6.4,-40],[0,-46],[-6.4,-40]),'#332a2c',MAT.iron,{r:1.4,sh:1.8});for(const s of[-1,1])P.part(S_.limb([s*5,-46,1.7],[s*9.4,-51,1.2],[s*8.6,-60,.4]),'#4a3f42',MAT.iron,{r:1,sh:1.2});P.part(S_.blob([-7.4,-52],[7.4,-52],[4.6,-41],[-4.6,-41]),'#443a3e',MAT.iron,{r:2,sh:1.2});for(const x of[-4,0,4])P.part(S_.oval(x,-46.4,1.1),'#ff8a34',MAT.ember,{r:.4,sh:0});P.part(S_.box(-7.8,-53.6,15.6,2.6,.9),'#6d5f62',MAT.iron,{r:.9,sh:.6});P.glow(0,-51,13,'#ff7a2a',.9);},
  marble(P){P.part(S_.blob([-5,-20],[-6,-36],[0,-42],[6,-36],[5,-20],[0,-16]),'#3c3450',MAT.marble,{r:1.6,sh:1.8});P.part(S_.box(-4,-45,8,12,1),'#8d6c36',MAT.gold,{r:1.3,sh:1.2});skullArt(P,-.4,-34,1.02,'#c9bd9c');P.part(S_.blob([-7.6,-52.4],[7.6,-52.4],[4.6,-43],[-4.6,-43]),'#a98644',MAT.gold,{r:1.8,sh:1.2});P.part(S_.box(-8,-54,16,2.4,.9),'#c9a24a',MAT.gold,{r:.8,sh:.6});P.glow(0,-52,12,'#8dffb8',.8);},
};
const bakeWall=k=>k==='sconce'?sculpted('sconce|'+B.kind,34,72,17,68,SCONCE[B.kind],{h:72}):sculpted('wall|'+B.kind+'|'+k,48,104,24,101,WALLS[B.kind][k].fn,{h:110});

// ── WHO HANGS WHERE ── the same tile always gets the same piece, and never the seeded dice
function wallPick(x,y){
  if(!isTall(x,y)&&!(isFace(x,y)&&!isWall(x,y-1)))return null;
  const h=tileHash(x,y);if(h>=.94)return 'sconce';
  if(!isTall(x,y)||SECRETS.some(s=>s.x===x&&s.y===y&&s.revealed))return null;
  if(h>=.62||(h>=.3&&tileHash(x-1,y)>=.62))return null; // some bare wall between them
  // where there is a floor behind, not yet found, only pieces that can quietly come down when it is
  const W=WALLS[B.kind],L=Object.keys(W).filter(k=>isWall(x,y-1)||!(W[k].hang||W[k].lamp||W[k].fire||W[k].eyes||W[k].drip));return L[(h*7919+x*3+y*5|0)%L.length];
}
const wallLamp=(x,y)=>{const k=isWall(x,y-1)?wallPick(x,y):null,w=k&&k!=='sconce'&&WALLS[B.kind][k];return w&&w.lamp?{...w.lamp,y:y+(w.lamp.y||1.1)}:null;};
const columnAt=(x,y)=>{const a=isTall(x-1,y),b=isTall(x,y);return a!==b||(a&&b&&x%3===0);}; // on the left edge of tile x
function dressWall(g,x,y){ // the parts that keep still
  const X=x*TS+TS/2,Y=(y+1)*TS,k=wallPick(x,y),tall=isTall(x,y);
  if(k){const w=WALLS[B.kind][k];if(!(w&&w.hang))lay2(g,bakeWall(k),X,Y+(tall?0:20));}
  if(tall)for(const c of[x,x+1])if(columnAt(c,y))lay2(g,bakeColumn(),c*TS,Y+1);
}
let WLIFE=null;
function wallsOf(){ // everything on this floor's walls that moves or burns
  if(WLIFE&&WLIFE.v===MAPV&&WLIFE.m===MAP)return WLIFE;const L=[];
  for(let y=1;y<MH-1;y++)for(let x=1;x<MW-1;x++){if(!isFace(x,y))continue;const k=wallPick(x,y);if(k&&(k==='sconce'||isWall(x,y-1)))L.push({x,y,k,w:WALLS[B.kind][k]||{},s:tileHash(y,x)*9});}
  L.v=MAPV;L.m=MAP;return WLIFE=L;
}
function wallLife(add,x0,x1,y0,y1){
  for(const o of wallsOf())if(o.x>=x0-1&&o.x<=x1+1&&o.y>=y0-1&&o.y<=y1+1&&seen(o.x,o.y)){
    if(o.w.hang||VIS[o.y][o.x])add(o.y-.46,()=>drawWallLife(o));}
}
function drawWallLife(o){
  const X=o.x*TS+TS/2,tall=isTall(o.x,o.y),Y=(o.y+1)*TS+(tall?0:20),b=bakeWall(o.k),vis=VIS[o.y][o.x],t=torchPhase,w=o.w;
  if(w.hang){ // swings a little from the rail it hangs on
    const a=(Math.sin(t*.55+o.s)+.4*Math.sin(t*1.27+o.s*2))*.022*w.hang;ctx.save();ctx.translate(X,Y-82);ctx.transform(1,0,a,1,0,0);ctx.drawImage(b.c,-b.ox,82-b.oy,b.w,b.h);ctx.restore();}
  if(!vis)return;
  if(o.k==='sconce'){drawFlame(X,Y-52,.86,B.fire,o.x*3.1);GLOWQ.push({x:X,y:Y-60,r:92,col:B.fire,a:.17+.02*Math.sin(t*4+o.s)});if(R0()<.03)PARTICLES.push({x:X+(R0()-.5)*8,y:Y-70,vx:(R0()-.5)*.3,vy:-.7-R0()*.4,life:.7,col:light(B.fire,.3),r:1.1,k:'mote'});return;}
  queueGlows(b,X,Y,{},.8+.2*Math.sin(t*1.7+o.s));
  if(w.fire)w.fire.forEach(([x,y,k],i)=>drawFlame(X+x,Y+y,k,B.kind==='marble'?B.fire:'#ffc25a',o.x*2+i*1.7));
  if(w.eyes){const q=Math.sin(t*.35+o.s*3);if(q>-.2){const a=Math.min(1,(q+.2)*4)*(Math.sin(t*1.9+o.s)>.985?0:1),dx=Math.sin(t*.21+o.s)*3;for(const s of[-3,3])GLOWQ.push({x:X+dx+s,y:Y-41,r:4.4,col:'#ffd23a',a:.95*a});}}
  if(LOW())return;
  if(w.embers&&R0()<.05)PARTICLES.push({x:X+(R0()-.5)*16,y:Y-30-R0()*20,vx:(R0()-.5)*.5,vy:-.8-R0()*.6,life:1,col:'#ff9a3a',r:1.3,k:'mote'});
  if(w.pour){for(let i=0;i<3;i++){const u=frac(t*.32+i/3+o.s);GLOWQ.push({x:X+Math.sin(u*9)*1.2,y:Y-40+u*36,r:7,col:'#ffd06a',a:.55*Math.sin(u*Math.PI)});}GLOWQ.push({x:X,y:Y,r:20+2*Math.sin(t*3),col:'#ff6a1e',a:.55});if(R0()<.06)PARTICLES.push({x:X+(R0()-.5)*8,y:Y-3,vx:(R0()-.5)*1.4,vy:-1.1-R0(),life:.6,col:'#ffb04a',r:1.4,k:'spark'});}
  if(w.drip)drip(X,Y-54,Y+4,w.drip,o.s);
}
// a falling drop and the ring it makes
function drip(x,y0,y1,col,s){
  const u=frac(torchPhase*.42+s);if(u<.5){const v=u*2,y=y0+(y1-y0)*v*v;GLOWQ.push({x,y,r:3.4,col,a:.7});}
  else{const v=(u-.5)*2;ctx.save();ctx.globalAlpha=(1-v)*.5;ctx.strokeStyle=col;ctx.lineWidth=1.2;ctx.beginPath();ctx.ellipse(x,y1,3+v*11,1.4+v*4.6,0,0,6.29);ctx.stroke();ctx.restore();}
}

// ── LAID INTO THE FLOOR ── one large piece to a room, chosen by where the room is
const ringOf=(r,w,cx=0,cy=0)=>({...S_.oval(cx,cy,r),w,b:[cx-r-w,cy-r-w,cx+r+w,cy+r+w]});
const wedge=(a,b,r0,r1,n=5)=>{const L=[];for(let i=0;i<=n;i++){const t=a+(b-a)*i/n;L.push([Math.cos(t)*r1,Math.sin(t)*r1]);}for(let i=n;i>=0;i--){const t=a+(b-a)*i/n;L.push([Math.cos(t)*r0,Math.sin(t)*r0]);}return S_.poly(...L);};
const flat=(P,sh,c,m,o)=>P.part(sh,c,m,{r:.9,sh:.5,edge:.45,...o});
function worn(P,n,R,a=.5){for(let i=0;i<n;i++){const t=PX.rnd()*6.28,r=PX.rnd()*R;P.hollow(S_.oval(Math.cos(t)*r,Math.sin(t)*r,between(4,16),between(3,10),t),a*between(.3,1),5);}for(let i=0;i<4;i++){let t=PX.rnd()*6.28,x=Math.cos(t)*R*.9,y=Math.sin(t)*R*.9;const L=[[x,y]];for(let k=0;k<6;k++){t+=Math.PI+between(-.6,.6);x+=Math.cos(t)*R*.22;y+=Math.sin(t)*R*.22;t-=Math.PI;L.push([x,y]);}P.carve(S_.tube(1,...L),.9);}}
const INLAY={ // w,h in tiles; fn paints round (0,0); em: what of it glows
  slab:{
    compass:{w:4,h:4,fn(P){flat(P,S_.oval(0,0,97),'#413f4e',MAT.stone,{r:2.2});for(let i=0;i<16;i++)flat(P,wedge(i*.3927+.02,i*.3927+.373,78,94),i&1?'#6d6a78':'#55536a',MAT.stone,{r:1.2});P.part(ringOf(76,3),'#a07c3c',MAT.gold,{r:1.2,sh:.6});flat(P,S_.oval(0,0,73),'#4c4b5e',MAT.stone,{r:1.4});
      for(let i=0;i<8;i++){const a=i*.7854,l=i&1?48:72,w=i&1?9:14;P.at(0,0,a,1,()=>{flat(P,S_.poly([0,-l],[w*.7,-w],[0,0]),i&1?'#5b2c34':'#8d8898',MAT.stone,{flat:[.3,-.1]});flat(P,S_.poly([0,-l],[-w*.7,-w],[0,0]),i&1?'#7c3b42':'#b0a9b4',MAT.stone,{flat:[-.3,-.1]});});}
      P.part(ringOf(24,2.4),'#a07c3c',MAT.gold,{r:1,sh:.6});flat(P,S_.oval(0,0,15),'#35466e',MAT.stone,{r:2});P.part(S_.oval(0,0,6),'#c29a4c',MAT.gold,{r:2.4,sh:.8});worn(P,14,86);}},
    drain:{w:2,h:2,fn(P){flat(P,S_.box(-46,-46,92,92,5),'#4b4957',MAT.stone,{r:3});for(const s of[0,1,2,3])P.at(0,0,s*Math.PI/2,1,()=>{P.carve(S_.tube(1,[-34,-45],[-34,45]),.8);});flat(P,S_.box(-31,-31,62,62,3),'#07060c',MAT.wool,{r:1,edge:0});P.part({...S_.box(-31,-31,62,62,3),w:5,b:[-35,-35,35,35]},'#56545f',MAT.iron,{r:1.6,sh:2});for(let i=-2;i<=2;i++)P.part(S_.box(i*11.4-2,-30,4,60,1),'#4d4b57',MAT.iron,{r:1.4,sh:2.4});for(const y of[-12,12])P.part(S_.box(-30,y-2,60,4,1),'#565460',MAT.iron,{r:1.4,sh:2});for(const x of[-31,31])for(const y of[-31,31])P.part(S_.oval(x,y,2.6),'#8a8790',MAT.steel,{r:1.6});P.tint(S_.oval(8,34,26,14),'#5d3a26',.5,8);}},
    ruin:{w:4,h:3,fn(P){P.tint;P.part(S_.blob([-84,-10],[-60,-52],[-6,-62],[48,-54],[88,-20],[78,34],[30,60],[-34,58],[-74,34]),'#3a3029',MAT.wool,{r:5,sh:0,edge:.6});for(let i=0;i<30;i++){const x=between(-70,70),y=between(-44,44);P.tint(S_.oval(x,y,between(5,16),between(3,9)),i&1?'#4d4034':'#2a221e',.6,3);}
      for(const [x,y,w,h,a] of[[-58,-26,34,22,.2],[46,-30,30,26,-.3],[-30,34,38,20,.12],[52,24,26,22,.5],[-4,-40,24,18,-.1]])P.at(x,y,a,1,()=>P.part(S_.box(-w/2,-h/2,w,h,3),mix('#73707e','#8d8794',PX.rnd()),MAT.stone,{r:3,flat:[between(-.3,.3),between(-.3,.2)],sh:3.4}));rubbleArt(P,34,66,40,'#777380',1.6,5);
      for(let i=0;i<34;i++){const x=between(-50,56),y=between(-26,38);for(let k=0;k<4;k++)P.part(S_.limb([x+k*1.6,y,.9],[x+k*2+between(-3,3),y-between(5,10),.7],[x+k*3-4+between(-3,3),y-between(9,15),.2]),['#4d6a34','#6a8442','#3b5529'][k%3],MAT.leaf,{r:.6,sh:.8});}}},
  },
  cobble:{
    fairy:{w:4,h:4,lamp:{r:3,c:[110,230,170],k:.5},fn(P){P.part(S_.blob([-86,0],[-66,-58],[0,-80],[64,-60],[88,4],[58,62],[-4,82],[-66,56]),'#33502a',MAT.leaf,{r:6,sh:0,edge:.5});for(let i=0;i<420;i++){const a=PX.rnd()*6.28,r=Math.sqrt(PX.rnd())*82;P.part(S_.oval(Math.cos(a)*r,Math.sin(a)*r,between(1.6,3.8),between(1.4,2.8)),['#3f6a30','#54823a','#6c9446','#2f5228'][i&3],MAT.leaf,{r:1.2,sh:.6});}
      for(let i=0;i<15;i++){const a=i/15*6.283+between(-.12,.12),r=64+between(-5,5);shroom(P,Math.cos(a)*r,Math.sin(a)*r*.92+5,between(7,14),between(4,7.4),['#4fb48c','#5fb8c8','#c9794a'][i%3],{lean:between(-2,2),glow:i%3===2?0:2.2});}}},
    roots:{w:5,h:4,fn(P){const go=(x,y,a,w,n)=>{const L=[[x,y,w]];for(let i=0;i<n;i++){a+=between(-.5,.5);x+=Math.cos(a)*13;y+=Math.sin(a)*13;L.push([x,y,w*(1-(i+1)/n*.8)]);if(w>3&&PX.rnd()<.42)go(x,y,a+(PX.rnd()<.5?.8:-.8),w*.55,n-i>4?5:3);}P.part(S_.limb(...L),mix('#5a452f','#7a5f40',PX.rnd()),MAT.wood,{r:w*.7,sh:w*.8});};
      for(let i=0;i<7;i++)go(-30+i*10,-92,1.57+(i-3)*.33,between(4,7),12);for(let i=0;i<80;i++){const x=between(-90,90),y=between(-90,20);P.tint(S_.oval(x,y,5,3),'#4f7a34',.5,2);}}},
    sun:{w:4,h:4,fn(P){flat(P,S_.oval(0,0,94),'#4d564a',MAT.stone,{r:2.4});for(let k=0;k<3;k++)for(let i=0;i<24;i++)if(PX.rnd()<.8)flat(P,wedge(i*.2618+.02,i*.2618+.245,64+k*10,72.5+k*10,2),[['#8a7a4a','#a08c52'],['#3f6a6a','#4d8078'],['#8a4a34','#9c5a3c']][k][i&1],MAT.marble,{r:.8,sh:.3});
      for(let i=0;i<12;i++)if(i!==4&&i!==9)P.at(0,0,i*.5236,1,()=>flat(P,S_.poly([-7,-26],[0,-58],[7,-26]),i&1?'#b0904a':'#c9a85a',MAT.marble,{r:1}));flat(P,S_.oval(0,0,24),'#b0904a',MAT.marble,{r:2.4});for(const s of[-1,1])P.hollow(S_.oval(s*8,-4,3,2),.8,.6);P.carve(S_.tube(1.4,[-6,10],[6,10]),.9);P.carve(S_.tube(1.2,[0,-3],[-2,5],[2,5.4]),.7);
      for(let i=0;i<260;i++){const a=between(-.6,1.9),r=between(30,96);P.part(S_.oval(Math.cos(a)*r,Math.sin(a)*r,between(1.6,4),between(1.4,3)),['#3f6a30','#54823a','#2f5228'][i%3],MAT.leaf,{r:1.2,sh:.6});}worn(P,10,80);}},
  },
  basalt:{
    grate:{w:4,h:4,lamp:{r:3.6,c:[255,104,34],k:.62},glow:1,fn(P){flat(P,S_.oval(0,0,90),'#3a302e',MAT.stone,{r:3});for(let i=0;i<12;i++)flat(P,wedge(i*.5236+.02,i*.5236+.5,72,87),i&1?'#5a4b46':'#4a3e3a',MAT.stone,{r:1.6});P.part(S_.oval(0,0,70),'#c8481a',MAT.ember,{r:.6,sh:0,edge:0});for(let i=0;i<26;i++){const a=PX.rnd()*6.28,r=PX.rnd()*66;P.tint(S_.oval(Math.cos(a)*r,Math.sin(a)*r,between(6,18),between(4,10),a),i%3?'#ff9a3a':'#6d1c08',.7,4);}
      for(const r of[24,46])P.part(ringOf(r,5),'#2f282b',MAT.iron,{r:1.8,sh:1.4});P.part(ringOf(69,7),'#3b3336',MAT.iron,{r:2.4,sh:2});for(let i=0;i<12;i++)P.at(0,0,i*.5236,1,()=>{P.part(S_.box(-2.6,-68,5.2,i%3?44:68,1),'#2f282b',MAT.iron,{r:1.8,sh:1.4});P.part(S_.oval(0,-69,2.8),'#7a6f72',MAT.steel,{r:1.8,sh:.6});});P.part(S_.oval(0,0,9),'#3b3336',MAT.iron,{r:3.4,sh:1.4});P.glow(0,0,80,'#ff7a26',.34);}},
    seal:{w:4,h:4,glow:1,fn(P){flat(P,S_.oval(0,0,94),'#241c22',MAT.marble,{r:3});P.part(ringOf(86,4),'#6d5a3a',MAT.gold,{r:1.4,sh:.6});P.part(ringOf(58,3),'#6d5a3a',MAT.gold,{r:1.2,sh:.6});for(let i=0;i<9;i++)P.at(0,0,i*.698,1,()=>{const L=[];for(let k=0;k<5;k++)L.push([between(-7,7),-66-k*3.2]);P.part(S_.tube(1.7,...L),'#ff7a2a',MAT.ember,{r:.6,sh:0,edge:0});});
      flat(P,S_.blob([-20,8],[-30,-18],[-16,-36],[16,-36],[30,-18],[20,8],[12,26],[0,34],[-12,26]),'#43363a',MAT.stone,{r:4,sh:1.6});for(const s of[-1,1]){P.part(S_.limb([s*18,-28,6],[s*40,-34,4],[s*48,-14,1]),'#54464a',MAT.stone,{r:3,sh:1.4});P.part(S_.blob([s*6,-8],[s*18,-15],[s*21,-7],[s*10,-2]),'#ff8a2e',MAT.ember,{r:.8,sh:0});}P.part(S_.blob([-4,12],[0,6],[4,12],[0,15]),'#ff8a2e',MAT.ember,{r:.8,sh:0});for(let i=0;i<5;i++)P.carve(S_.tube(1.2,[-10+i*5,22],[-9+i*4.6,30]),.9);worn(P,12,80);}},
    crater:{w:4,h:3,glow:1,lamp:{r:2.6,c:[255,96,30],k:.6},fn(P){P.part(S_.blob([-88,0],[-62,-50],[0,-62],[66,-48],[90,2],[60,50],[-6,64],[-66,46]),'#1a1314',MAT.stone,{r:6,sh:0,edge:.5});P.part(S_.blob([-46,2],[-32,-26],[4,-34],[38,-22],[48,6],[24,30],[-20,32]),'#8a2408',MAT.ember,{r:1,sh:0,edge:0});for(let i=0;i<34;i++){const a=PX.rnd()*6.28,q=Math.sqrt(PX.rnd()),x=Math.cos(a)*q*38,y=Math.sin(a)*q*26,r=between(7,12);P.part(S_.blob(...[0,1,2,3,4,5].map(k=>[x+Math.cos(k*1.05)*r*between(.8,1.2),y+Math.sin(k*1.05)*r*.8*between(.8,1.2)])),'#33262a',MAT.stone,{r:2.4,sh:.6,flat:[between(-.3,.3),between(-.3,.3)]});}
      for(let i=0;i<10;i++){const a=i*.628+between(-.2,.2);P.part(S_.tube(between(1,2.2),[Math.cos(a)*44,Math.sin(a)*30],[Math.cos(a+.1)*60,Math.sin(a+.1)*40],[Math.cos(a-.06)*78,Math.sin(a-.06)*50]),'#ff7a2a',MAT.ember,{r:.5,sh:0,edge:0});}rubbleArt(P,26,82,50,'#4a3c3a',1.6,5);P.glow(0,0,60,'#ff6a1e',.4);}},
    plates:{w:4,h:2,fn(P){for(let i=0;i<4;i++){const x=-104+i*52;P.part(S_.box(x+1.4,-49,49,98,2),i&1?'#4d4447':'#463d40',MAT.iron,{r:2.4,sh:2.4});for(const dx of[6,46])for(const y of[-43,-14,14,43])P.part(S_.oval(x+dx,y,2.2),'#8a7d80',MAT.steel,{r:1.4,sh:.8});for(let k=0;k<5;k++)for(let q=0;q<3;q++)P.carve(S_.tube(2,[x+14+q*9+(k&1?4:0),-34+k*17],[x+20+q*9+(k&1?4:0),-28+k*17]),-.5,{li:.1});P.tint(S_.oval(x+between(10,40),between(-30,30),between(10,22),between(6,14)),'#7a3a1e',.55,6);}}},
  },
  marble:{
    circle:{w:5,h:5,glow:1,lamp:{r:3.4,c:[110,255,170],k:.42},fn(P){for(const [r,w] of[[122,3],[108,1.6],[70,2.4]])P.part(ringOf(r,w),'#b9b2c8',MAT.steel,{r:1,sh:.5});for(let i=0;i<18;i++)P.at(0,0,i*.349,1,()=>{const L=[];for(let k=0;k<4;k++)L.push([between(-5,5),-111-k*2.6]);P.part(S_.tube(1.5,...L),'#6fe8a4',MAT.ember,{r:.5,sh:0,edge:0});});
      const V=[...Array(7)].map((_,i)=>{const a=i*.8976-1.5708;return [Math.cos(a)*106,Math.sin(a)*106];});for(let i=0;i<7;i++){const a=V[i],b=V[(i+3)%7];P.part(S_.tube(2,a,b),'#a79fbd',MAT.steel,{r:.8,sh:.4});}for(const [x,y] of V){flat(P,S_.oval(x,y,9),'#1c1630',MAT.marble,{r:2});P.part(S_.oval(x,y,3.4),'#7df0b0',MAT.ember,{r:1,sh:0});P.glow(x,y,17,'#8dffb8',.4);}flat(P,S_.oval(0,0,26),'#1c1630',MAT.marble,{r:3});P.part(ringOf(26,2),'#b9b2c8',MAT.steel,{r:.9,sh:.4});skullArt(P,-1,3,3.1,'#b0a78e');worn(P,10,110,.4);}},
    star:{w:4,h:4,fn(P){flat(P,S_.oval(0,0,96),'#17122a',MAT.marble,{r:2.4});P.part(ringOf(90,4),'#a98644',MAT.gold,{r:1.4,sh:.6});P.part(ringOf(78,1.6),'#a98644',MAT.gold,{r:.8,sh:.4});for(let i=0;i<16;i++){const l=i&1?44:74,w=i&1?7:11;P.at(0,0,i*.3927,1,()=>{flat(P,S_.poly([0,-l],[w,-l*.34],[0,0]),i&1?'#5a4a86':'#8a6c36',i&1?MAT.marble:MAT.gold,{flat:[.4,-.1]});flat(P,S_.poly([0,-l],[-w,-l*.34],[0,0]),i&1?'#7a68ac':'#caa45a',i&1?MAT.marble:MAT.gold,{flat:[-.4,-.1]});});}flat(P,S_.oval(0,0,14),'#241c40',MAT.marble,{r:3,sh:1});P.part(ringOf(14,2),'#caa45a',MAT.gold,{r:.9,sh:.5});for(let i=0;i<24;i++){const a=i*.2618;P.part(S_.oval(Math.cos(a)*84,Math.sin(a)*84,1.6),'#b9b2c8',MAT.steel,{r:1,sh:.3});}worn(P,14,86,.4);}},
    graves:{w:5,h:2,fn(P){for(let i=0;i<3;i++)P.at(-84+i*84,0,0,1,()=>{P.part(S_.box(-33,-48,66,96,2),'#2b243e',MAT.marble,{r:3,sh:2});P.part({...S_.box(-28,-43,56,86,2),w:1.8,b:[-31,-46,31,46]},'#8d6c36',MAT.gold,{r:.8,sh:.4});if(i===1){skullArt(P,-2,-22,2.1,'#a59b86');for(const s of[-1,1])P.part(S_.limb([s*20,2,2.4],[-s*20,26,2]),'#a59b86',MAT.bone,{r:1.8,sh:1.2});}else{P.part(S_.oval(0,-27,8,9.6),'#5d5478',MAT.marble,{r:3,sh:1});P.part(S_.blob([-14,-14],[0,-19],[14,-14],[12,34],[-12,34]),'#544b6e',MAT.marble,{r:4,sh:1});P.part(S_.box(-1.6,-12,3.2,42,1),'#8a80a4',MAT.marble,{r:1.2,sh:.8});P.part(S_.box(-8,-7,16,3,1),'#8a80a4',MAT.marble,{r:1.1,sh:.6});}for(let k=0;k<3;k++)P.carve(S_.tube(1,[-18+k,36+k*3-3],[18-k*2,36+k*3-3]),.6);});worn(P,10,110,.4);}},
  },
};
const inlayBake=k=>{const q=INLAY[B.kind][k],w=q.w*TS+16,h=q.h*TS+16;return sculpted('inlay|'+B.kind+'|'+k,w,h,w/2,h/2,q.fn,{s:Math.min(1.5,snap(ART_SCALE)),foot:0,rimA:.12,ink:.5,round:2,expose:1.06});};
// rugs run the length of a room, so they are woven to measure
const RUG={slab:['#1f2c4e','#94793f','#4e1f2a'],marble:['#33184a','#8e7548','#181029']};
function rugBake(n){const [c,t,d]=RUG[B.kind],w=n*TS-14,h=2*TS-22;return bake('rug|'+B.kind+n,w+24,h+12,w/2+12,h/2+6,P=>{
  const x=-w/2,y=-h/2;P.fill(box(x+2,y+4,w,h,3),'#000',.45);for(let i=0;i<h/3;i++)for(const s of[-1,1])P.line(poly([[s*w/2,y+1.5+i*3],[s*(w/2+between(5,9)),y+1.5+i*3+between(-1,1)]]),t,1.1,.8);
  P.fill(box(x,y,w,h,1.5),c);P.x.save();P.x.clip(box(x,y,w,h,1.5));
  P.line(box(x+5,y+5,w-10,h-10,1),t,2.4,.95);P.line(box(x+10,y+10,w-20,h-20,1),d,5,.95);P.line(box(x+15,y+15,w-30,h-30,1),t,1.4,.9);
  for(let i=0;i<n*2-1;i++){const X=(i-(n-1))*TS/2,k=i&1?1:.56;P.fill(poly([[X,-17*k],[X+13*k,0],[X,17*k],[X-13*k,0]]),i&1?d:t,.95);P.fill(poly([[X,-10*k],[X+7.6*k,0],[X,10*k],[X-7.6*k,0]]),i&1?t:c);if(i&1)P.fill(poly([[X,-5],[X+3.8,0],[X,5],[X-3.8,0]]),d);}
  for(let i=0;i<w/8;i++)for(const s of[-1,1])P.fill(oval(x+8+i*8,s*(h/2-10),1.2),t,.8);
  for(let i=0;i<h;i+=1.5)P.line(poly([[x,y+i],[x+w,y+i]]),i%3?'#000':'#fff',.7,i%3?.16:.05); // the weave
  for(let i=0;i<n*5;i++)P.soft(between(x,-x),between(y,-y),between(8,22),i%4?'#0a0610':'#8a7a66',i%4?.3:.14);for(let i=0;i<3;i++){const X=between(x+10,-x-10),Y=PX.rnd()<.5?y:-y;P.fill(curve([[X-9,Y-4],[X+between(-3,3),Y+(Y<0?between(6,14):-between(6,14))],[X+9,Y+4]]),'#0c0910',.8);}
  P.x.restore();},{raw:1});}
let PLANS=new WeakMap();
function planOf(r){
  let p=PLANS.get(r);if(p&&p.k===B.kind)return p;p={k:B.kind,L:[],band:!r.kind||r.kind!=='treasure'};PLANS.set(r,p);
  const h=tileHash(r.x*3+1,r.y*5+2),cx=(r.x+r.w/2)*TS,cy=(r.y+r.h/2)*TS,I=INLAY[B.kind],stair=MAP[r.cy]&&MAP[r.cy][r.cx]===T.STAIR;
  if(r.kind||r.w<5)return p; // puzzle rooms keep a plain floor: what matters there is already on it
  const clear=(w,hh)=>{for(let y=Math.floor(cy/TS-hh/2);y<cy/TS+hh/2;y++)for(let x=Math.floor(cx/TS-w/2);x<cx/TS+w/2;x++)if(PITS.has(K(x,y))||isWall(x,y))return false;return true;};
  const all=Object.keys(I).filter(k=>I[k].w<=r.w-.9&&I[k].h<=r.h-.9&&!stair&&clear(I[k].w,I[k].h));
  if(G.floor===10&&r===ROOMS[ROOMS.length-1]&&all.includes('circle'))p.L.push({k:'circle',x:cx,y:cy});
  else if(RUG[B.kind]&&r.h>=4&&(h<.3||!all.length)&&clear(r.w-1,2)&&!stair){const n=Math.min(8,r.w-2+(r.w&1?0:0));p.L.push({rug:n,x:cx,y:cy});}
  else if(all.length&&h<.92)p.L.push({k:all[(h*7919|0)%all.length],x:cx,y:cy});
  for(const q of p.L)if(q.k){const l=I[q.k].lamp;if(l)LAMPS.push({x:q.x/TS,y:q.y/TS,tx:Math.floor(q.x/TS),ty:Math.floor(q.y/TS),fl:r.x*1.3,...l});}
  return p;
}
const itemBake=q=>q.rug?rugBake(q.rug):inlayBake(q.k);
const touches=(q,b,x,y)=>q.x-b.ox<(x+1)*TS&&q.x-b.ox+b.w>x*TS&&q.y-b.oy<(y+1)*TS&&q.y-b.oy+b.h>y*TS;
function paintRoom(g,r,x,y){
  const p=planOf(r);if(p.band&&r.w>3&&r.h>3)bandTile(g,r,x,y);
  for(const q of p.L){const b=itemBake(q);if(touches(q,b,x,y))lay2(g,b,q.x,q.y);}
}
// a dressed border runs round the room, a hand's breadth from the wall
function bandTile(g,r,x,y){
  const L=TEX.band;if(!L)return;const q=TEX.q,w=12,d=9,X0=r.x*TS+d,Y0=r.y*TS+d,X1=(r.x+r.w)*TS-d,Y1=(r.y+r.h)*TS-d,H=L.height,row=(Y,f)=>{const a=Math.max(x*TS,X0),b=Math.min((x+1)*TS,X1);g.drawImage(L,(x%TT)*TS*q+(a-x*TS)*q,0,(b-a)*q,H,a,Y,b-a+.4,w);},col=X=>{const a=Math.max(y*TS,Y0),b=Math.min((y+1)*TS,Y1);g.save();g.translate(X,a);g.transform(0,1,1,0,0,0);g.drawImage(L,(y%TT)*TS*q+(a-y*TS)*q,0,(b-a)*q,H,0,0,b-a+.4,w);g.restore();};
  if(y===r.y)row(Y0);if(y===r.y+r.h-1)row(Y1-w);if(x===r.x)col(X0);if(x===r.x+r.w-1)col(X1-w);
  const c=TEX.stud;if(c)for(const [a,b,i,j] of[[X0,Y0,r.x,r.y],[X1-w,Y0,r.x+r.w-1,r.y],[X0,Y1-w,r.x,r.y+r.h-1],[X1-w,Y1-w,r.x+r.w-1,r.y+r.h-1]])if(i===x&&j===y)g.drawImage(c,a-2,b-2,w+4,w+4);
}
function glowRoom(g,r,x,y){let hit=false;for(const q of planOf(r).L){if(!q.k||!INLAY[B.kind][q.k].glow)continue;const b=inlayBake(q.k),e=b.em||(b.em=emberOf(b));if(touches(q,b,x,y)){g.drawImage(e,q.x-b.ox,q.y-b.oy,b.w,b.h);hit=true;}}return hit;}
function emberOf(b){ // only the burning parts of a painting, for the light map
  const w=Math.ceil(b.w*.5),h=Math.ceil(b.h*.5),c=newCanvas(w,h),x=c.getContext('2d',{willReadFrequently:true});x.drawImage(b.c,0,0,w,h);const im=x.getImageData(0,0,w,h),d=im.data;
  for(let i=0;i<d.length;i+=4){const m=Math.max(d[i],d[i+1],d[i+2]),n=Math.min(d[i],d[i+1],d[i+2]),v=clamp01(((m-n)/255-.34)*3.4)*clamp01((m-120)/70);d[i+3]*=v;}x.putImageData(im,0,0);return c;}

// ── WEAR AND LITTER ── soft patches wider than a tile, and what gathers at the foot of a wall
const PATCH={
  damp:P=>{for(let i=0;i<9;i++)P.soft(between(-16,16),between(-12,12),between(12,26),'#07060d',.17);},
  pale:P=>{for(let i=0;i<8;i++)P.soft(between(-18,18),between(-12,12),between(10,24),'#b7ab98',.055);},
  moss:P=>{for(let i=0;i<5;i++)P.soft(between(-14,14),between(-10,10),between(12,24),'#1c2f16',.34);for(let i=0;i<230;i++){const a=PX.rnd()*6.28,r=Math.pow(PX.rnd(),.7)*34,x=Math.cos(a)*r,y=Math.sin(a)*r*.76,q=between(1,2.8);P.fill(oval(x+.7,y+.9,q,q*.7),'#0a1408',.5);P.fill(oval(x,y,q,q*.7),['#3b5a26','#4f7a30','#6b9240','#2d4a20'][PX.rnd()*4|0],.85);}for(let i=0;i<9;i++){const x=between(-22,22),y=between(-14,14);P.line(poly([[x,y],[x+between(-1,1),y-between(3,6)]]),'#a9b86a',.6,.8);}},
  soot:P=>{for(let i=0;i<9;i++)P.soft(between(-18,18),between(-12,12),between(12,28),'#050203',.24);},
  ash:P=>{for(let i=0;i<8;i++)P.soft(between(-18,18),between(-12,12),between(8,20),'#9a8e88',.1);for(let i=0;i<60;i++)P.fill(oval(between(-28,28),between(-20,20),between(.4,1.2)),i%6?'#a39892':'#ff9a4a',i%6?.35:.8);},
  dust:P=>{for(let i=0;i<8;i++)P.soft(between(-18,18),between(-12,12),between(12,26),'#a99fc0',.06);for(let i=0;i<40;i++)P.fill(oval(between(-28,28),between(-20,20),between(.4,1)),'#c9c0d8',.25);},
  crack:P=>{const go=(x,y,a,n,w)=>{const L=[[x,y]];for(let i=0;i<n;i++){a+=between(-.9,.9)*(i&1?1:-.4);const l=between(2.4,6);x+=Math.cos(a)*l;y+=Math.sin(a)*l*.86;L.push([x,y]);if(w>.7&&PX.rnd()<.3)go(x,y,a+(PX.rnd()<.5?.9:-.9),3+PX.rnd()*3|0,w*.55);}const p=new Path2D();L.forEach((q,i)=>i?p.lineTo(...q):p.moveTo(...q));P.at(.6,.8,0,1,()=>P.line(p,'#ffffff',w*.8,.12));P.line(p,'#040206',w,.72);};const a=PX.rnd()*6.28;go(-Math.cos(a)*22,-Math.sin(a)*17,a,9,1.15);},
  blood:P=>{for(let i=0;i<12;i++){const a=PX.rnd()*6.28,r=PX.rnd()*17;P.fill(oval(Math.cos(a)*r,Math.sin(a)*r*.7,between(1.6,7),between(1.2,4.6),PX.rnd()),'#24080c',.42);}},
  spore:P=>{for(let i=0;i<5;i++)P.soft(between(-14,14),between(-10,10),between(10,20),'#2f8a74',.12);for(let i=0;i<46;i++)P.fill(oval(between(-26,26),between(-18,18),between(.5,1.3)),i&1?'#8ff0c8':'#4fae8c',.55);},
};
const LITTER={ // drawn round (0,0), about 44 by 18
  rubble:P=>rubbleArt(P,13,20,5,B.wall,1.4,4.2),
  bones:P=>{const c='#b5a988';for(let i=0;i<6;i++){const x=between(-15,13),y=between(-3,5),a=between(-.8,.8);P.at(x,y,a,1,()=>{P.part(S_.limb([-5,0,.9],[5,0,.9]),c,MAT.bone,{r:.8,sh:1});for(const s of[-1,1])for(const t of[-1,1])P.part(S_.oval(s*5.4,t*.8,1.1),c,MAT.bone,{r:.8,sh:.4});});}skullArt(P,between(-10,10),-2,.9,c,PX.rnd()<.5?-1:1);},
  straw:P=>{for(let i=0;i<46;i++){const x=between(-20,20),y=between(-4,7),a=between(-.6,.6);P.part(S_.tube(.7,[x-Math.cos(a)*5,y-Math.sin(a)*5],[x+Math.cos(a)*5,y+Math.sin(a)*5]),['#a88d52','#7d6636','#c2a868'][i%3],MAT.wood,{r:.4,sh:.6});}},
  grass:P=>{for(let i=0;i<14;i++){const x=between(-20,20),y=between(1,7);for(let k=0;k<5;k++)P.part(S_.limb([x+k,y,.8],[x+k*1.6-3,y-between(4,8),.6],[x+k*3-7+between(-2,2),y-between(8,14),.2]),['#4d6a34','#6a8442','#3b5529'][k%3],MAT.leaf,{r:.5,sh:.7});}},
  caps:P=>{for(let i=0;i<7;i++)shroom(P,between(-19,19),between(0,7),between(4,11),between(2.4,5),['#4fae9c','#c9794a','#8a6fb0','#5fb87c'][i%4],{lean:between(-1.4,1.4),glow:i%4===1?0:2.2});},
  fern:P=>{for(let i=0;i<6;i++){const a=-1.57+(i-2.5)*.46,l=between(13,20);for(let k=1;k<7;k++){const t=k/7,x=Math.cos(a)*l*t,y=6+Math.sin(a)*l*t+t*t*7,q=(1-t)*4.6+1;for(const s of[-1,1])P.part(S_.limb([x,y,.8],[x+Math.cos(a+s*1.1)*q,y+Math.sin(a+s*1.1)*q,.3]),i&1?'#4d8038':'#3a6630',MAT.leaf,{r:.5,sh:.6});}}},
  root:P=>{for(let i=0;i<3;i++)P.part(S_.limb([-22,between(-6,0),2.4],[-8,between(-3,6),2],[7,between(-3,6),1.4],[22,between(0,8),.5]),'#5a4630',MAT.wood,{r:1.4,sh:1.6});},
  clinker:P=>{rubbleArt(P,11,20,5,'#4a3c3a',1.6,4.6);for(let i=0;i<8;i++){const x=between(-18,18),y=between(-3,6);P.part(S_.oval(x,y,between(.7,1.5)),'#ff8a34',MAT.ember,{r:.4,sh:0});P.glow(x,y,5,'#ff6a1e',.5);}},
  shards:P=>{for(let i=0;i<6;i++)crystal(P,-17+i*7,6,between(7,17),between(1.6,2.8),between(-.5,.5),'#2c2330');},
  wax:P=>{for(let i=0;i<5;i++)candleArt(P,-16+i*8+between(-2,2),between(2,7),between(3,9),'#c8c0b4',1.5);},
  urn:P=>{P.at(-6,3,1.3,1,()=>{P.part(S_.blob([-4,-9],[-7,-3],[-5,5],[5,5],[7,-3],[4,-9]),'#7a6f8c',MAT.marble,{r:3,sh:1.6});P.part(S_.oval(0,-10,4.6,1.8),'#948aa6',MAT.marble,{r:1,sh:.4});});for(let i=0;i<6;i++)P.part(S_.poly([between(2,16),between(-1,6)],[between(4,18),between(-2,4)],[between(5,18),between(2,8)]),'#7a6f8c',MAT.marble,{r:.8,sh:.8});P.tint(S_.oval(8,4,9,4),'#a9a0b8',.4,3);},
};
const GROUNDS={
  slab:{patch:['damp','damp','pale','pale','crack','blood'],litter:['rubble','rubble','straw','bones','grass','straw']},
  cobble:{patch:['moss','moss','moss','damp','spore','crack'],litter:['caps','fern','grass','root','rubble','fern','caps']},
  basalt:{patch:['soot','soot','ash','ash','crack'],litter:['clinker','clinker','shards','rubble','bones']},
  marble:{patch:['dust','dust','crack','damp','blood'],litter:['bones','wax','urn','rubble','bones']},
};
const patchBake=(k,v)=>bake('patch|'+k+v,76,60,38,30,PATCH[k],{raw:1,s:Math.min(2,ART_SCALE)});
const litterBake=(k,v)=>sculpted('litter|'+B.kind+k+v,56,34,28,20,LITTER[k],{foot:0,rimA:.2,seed:k+v+B.kind});
function wear(g,x,y){
  const L=GROUNDS[B.kind].patch;
  for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++){const a=x+i,b=y+j,h=tileHash(a+31,b+17);if(h>.42||isWall(a,b))continue;const n=h*7919|0;lay2(g,patchBake(L[n%L.length],n%5),a*TS+(n%37)+6,b*TS+(n%29)+10,n&1);}
}
function foot(g,x,y){
  const L=GROUNDS[B.kind].litter;
  for(let i=-1;i<=1;i++){const a=x+i;if(!isWall(a,y-1)||isWall(a,y)||MAP[y][a]===T.STAIR||DOORS.some(d=>d.x===a&&d.y===y))continue;const h=tileHash(a+7,y+3);if(h<.52)lay2(g,litterBake(L[(h*997|0)%L.length],(h*7919|0)%3),a*TS+TS/2+(h*40-10),y*TS+11,h<.26);}
  for(const s of[-1,1])if(isWall(x+s,y)&&!isWall(x,y-1)){const h=tileHash(x+s*9,y+11);if(h<.3)lay2(g,litterBake(L[(h*997|0)%L.length],(h*7919|0)%3),x*TS+(s<0?13:TS-13),y*TS+30,s>0);}
}
