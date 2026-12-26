"use strict";
// ═══════════════════════════════════════════════════════════════
//  THINGS — loot, furniture, doors, and the interface's little icons
// ═══════════════════════════════════════════════════════════════

// ── LOOT: painted in a 32×32 box centred on (0,0) ──
function flask(P,liq,shape){
  const glass='#9fb6bf';
  if(shape==='wide'){P.part(poly([[-3,-12],[3,-12],[3,-4],[10.6,9],[8,13],[-8,13],[-10.6,9],[-3,-4]]),glass,{vol:2,a:.8});P.part(poly([[-6,1],[6,1],[10,9],[7.6,12],[-7.6,12],[-10,9]]),liq,{vol:2.4});}
  else{P.part(oval(0,4,9.6),glass,{vol:2,a:.8});P.part(box(-3,-10,6,8,1),glass,{vol:1,a:.85});P.within(oval(0,4,8.6),()=>P.part(poly([[-10,1],[-3,2.4],[4,.2],[10,1.4],[10,15],[-10,15]]),liq,{vol:2.6}));}
  P.part(box(-3.6,-14.6,7.2,5.4,1.6),'#8a6238',{vol:1.1});P.part(box(-3.9,-9.8,7.8,2,1),GOLD,{vol:.6});
  P.line(curve([[-6,1],[-6.6,5],[-4.6,9]],false),'#ffffff',1.5,.75);P.fill(oval(3,6,1),'#fff',.45);P.fill(oval(1,9,.7),'#fff',.4);P.glow(0,5,11,liq,.4);
}
function scroll(P,ink,rune){
  P.part(curve([[-9,-9],[8,-10],[9,8],[-8,10]]),'#cdb787',{vol:2.2});
  for(const y of[-10,9.6]){P.part(box(-11.4,y-2.4,22.8,5,2.4),'#b89c68',{vol:1.6});for(const x of[-12.4,12.4])P.part(oval(x,y,1.6,2.6),'#7a4a2a',{vol:.8});}
  P.line(rune,ink,2,.95);P.glow(0,0,10,ink,.45);
}
const RUNE={fire:curve([[-4,5],[-5,-1],[0,-6],[1,-1],[4,-3],[4,4],[0,6],[-4,5]],false),heal:(()=>{const p=new Path2D();p.moveTo(0,-5);p.lineTo(0,5);p.moveTo(-5,0);p.lineTo(5,0);return p;})(),
  frost:(()=>{const p=new Path2D();for(let i=0;i<3;i++){const a=i*Math.PI/3;p.moveTo(-Math.cos(a)*6,-Math.sin(a)*6);p.lineTo(Math.cos(a)*6,Math.sin(a)*6);}return p;})(),
  bolt:(()=>{const p=new Path2D();p.moveTo(2,-7);p.lineTo(-3,0);p.lineTo(2,0);p.lineTo(-2,7);return p;})(),acid:curve([[0,-6],[4,1],[2,6],[-2,6],[-4,1],[0,-6]],false),venom:curve([[-4,-5],[4,-3],[-4,1],[4,4],[-1,7]],false)};
function ringArt(P,metal,gem){
  const r=new Path2D();r.ellipse(0,3,7.6,7,0,0,Math.PI*2);P.line(r,dark(metal,.5),4.4);P.line(r,metal,3.2);P.line(r,light(metal,.6),1,.8);
  P.part(poly([[-4.6,-7],[0,-13],[4.6,-7],[0,-1.6]]),gem,{vol:1.6,hi:'#ffffff'});P.line(poly([[-4.6,-7],[4.6,-7]]),light(gem,.6),.8,.8);P.glow(0,-7,9,gem,.6);}
function bootArt(P,c,trim){for(const [x,y,k] of[[-5,-2,.94],[3,1,1]])P.at(x,y,0,k,()=>{P.part(curve([[-6,-13],[3,-13],[3.4,-1],[11,5],[11,10],[-6,10],[-6.4,0]]),c,{vol:2.6});P.part(box(-7,-14.6,11,4.6,1.6),trim,{vol:1.2});P.line(curve([[-6,8.4],[3,8.8],[11,8]],false),dark(c,.6),1.6);for(let i=0;i<3;i++)P.line(poly([[0,-7+i*3.4],[4,-6+i*3.4]]),trim,1);});}
const ITEM_ART={
  'Health Potion':P=>flask(P,'#d23b3b'),'Greater Potion':P=>flask(P,'#b3202f','wide'),'Potion of Giants':P=>flask(P,'#e0862c','wide'),'Antidote':P=>flask(P,'#4fae57'),
  "Alchemist's Fire":P=>{flask(P,'#ff7a1e');P.part(curve([[0,-22],[4,-16],[2,-12],[-2,-12],[-4,-16]]),'#ffb04a',{vol:1});P.glow(0,-15,8,'#ff9a3a',.6);},'Flask of Oil':P=>flask(P,'#6d4a22'),'Flask of Frost':P=>flask(P,'#8fd8ff'),
  'Vial of Revive':P=>{P.part(curve([[0,-6],[6,-12],[12,-6],[10,3],[0,13],[-10,3],[-12,-6],[-6,-12]]),'#d8557f',{vol:3,hi:'#fff'});P.part(box(-3,-15,6,6,1.4),GOLD,{vol:1});P.line(curve([[-8,-6],[-8.6,-1],[-5,4]],false),'#fff',1.6,.8);P.glow(0,0,15,'#ff7aa8',.7);},
  'Scroll of Fireball':P=>scroll(P,'#d1451f',RUNE.fire),'Scroll of Healing':P=>scroll(P,'#2f8f52',RUNE.heal),'Scroll of Frost':P=>scroll(P,'#3b8fc0',RUNE.frost),'Scroll of Lightning':P=>scroll(P,'#3f6fd8',RUNE.bolt),'Scroll of Acid':P=>scroll(P,'#7d8f12',RUNE.acid),'Scroll of Venom':P=>scroll(P,'#3a8a3f',RUNE.venom),
  'Chain Shirt':P=>tunic(P,'#98a3ad','mail'),'Troll Hide':P=>tunic(P,'#54683a','hide'),'Dragon Scale Mail':P=>tunic(P,'#a8391f','scale'),
  'Cloak of Bats':P=>{P.part(curve([[-4,-13],[4,-13],[10,-4],[13,10],[8,8],[4,13],[0,9],[-4,13],[-8,8],[-13,10],[-10,-4]]),'#4c2a62',{vol:3});for(const x of[-5,0,5])P.line(curve([[x*.4,-10],[x,0],[x*1.4,9]],false),'#26123a',1.1);P.part(oval(0,-12,2.8),GOLD,{vol:1});P.line(curve([[-4,-12],[0,-9.4],[4,-12]],false),'#a06ac0',1.4);},
  'Wooden Shield':P=>P.at(0,0,0,1.3,()=>drawShield(P,'Wooden Shield')),'Tower Shield':P=>P.at(0,0,0,.92,()=>drawShield(P,'Tower Shield')),
  'Iron Helm':P=>P.at(1,3,0,1.12,()=>{P.fill(curve([[-5,-2],[7,-2],[6,7],[-4,7]]),'#0d0a10');drawHelm(P,'Iron Helm');}),'Dragonbone Helm':P=>P.at(0,5,0,1.02,()=>{P.fill(curve([[-5,-2],[7,-2],[6,7],[-4,7]]),'#0d0a10');drawHelm(P,'Dragonbone Helm');}),
  'Leather Boots':P=>bootArt(P,'#8a5a33','#c08a52'),'Elven Boots':P=>bootArt(P,'#3f8a5c','#d8c778'),
  'Ring of Protection':P=>ringArt(P,'#d9a93f','#4f8fe0'),'Ring of Regeneration':P=>ringArt(P,'#b9c4cf','#3fc06d'),
  'Amulet of Health':P=>{P.line(curve([[-9,-14],[-8,-4],[0,3],[8,-4],[9,-14]],false),dark(GOLD,.5),2.8);P.line(curve([[-9,-14],[-8,-4],[0,3],[8,-4],[9,-14]],false),GOLD,1.6);P.part(oval(0,5,7.4),GOLD,{vol:1.8});P.part(oval(0,5,4.6),'#c92f3a',{vol:1.6,hi:'#fff'});P.glow(0,5,10,'#ff5a5a',.6);},
  '__gold':P=>{for(const [x,y] of[[-8,6],[0,8],[8,6],[-4,3],[4,3],[0,-1],[-10,9],[10,9]]){P.part(oval(x,y+1.4,5,2.9),dark(GOLD,.35),{vol:.6});P.part(oval(x,y,5,2.9),'#e8b93f',{vol:1.1});P.line(oval(x,y,3.2,1.7),dark(GOLD,.35),.7,.8);}P.glow(1,1,14,'#ffd75a',.45);},
};
function tunic(P,c,k){const T=curve([[-6,-12],[0,-9.6],[6,-12],[13,-7],[12,1],[8,-1],[8.6,12],[0,13.6],[-8.6,12],[-8,-1],[-12,1],[-13,-7]]);P.part(T,c,{vol:3});P.within(T,()=>DRESS[k](c)(P,{shY:-12,hipY:13,shW:13,wst:9,hx:0}));P.line(curve([[-6,-12],[0,-8.4],[6,-12]],false),dark(c,.7),1.8);}
const WEAPON_BOX={sword:[-8,10,.72,.6],flame:[-8,10,.72,.6],frost:[-8,10,.72,.6],rapier:[-10,12,.66,.6],axe:[-6,10,.62,.5],bow:[-3,0,.6,.35],staff:[-3,4,.44,.42],mace:[-7,8,.78,.6],hammer:[-6,9,.74,.6]};
function itemPaint(name){
  const r=gearRoot(name),base=name.replace(/^(Rare|Legendary) /,'');
  const w=WEAPON_ART[r];
  if(w){const [x,y,k,a]=WEAPON_BOX[w];return P=>P.at(x,y,a,k*1.06,()=>drawWeapon(P,w));}
  return ITEM_ART[r]||ITEM_ART[base]||null;
}
function bakeItem(name,s){const r=name==='__gold'?name:gearRoot(name),fn=itemPaint(name);
  if(!fn)throw new Error('no painting for item '+name);
  return bake('item|'+r,36,36,18,18,fn,{h:30,foot:.12,round:3,s});}

// ── FURNITURE: floor contact at (0,0), one tile is 52 wide ──
const barrelArt=P=>{const b=curve([[-13,-2],[-16,-17],[-13,-33],[13,-33],[16,-17],[13,-2],[0,1]]);P.part(b,'#7a4f2c',{vol:4.4});P.within(b,()=>{for(let i=-3;i<=3;i++)P.line(curve([[i*4,-33],[i*5,-17],[i*4,1]],false),'#2c1809',.9,.8);});
  for(const y of[-8,-26])P.line(curve([[-14.6,y-1],[0,y+2.6],[14.6,y-1]],false),'#2b2a30',4);for(const y of[-8,-26])P.line(curve([[-14.6,y-1.6],[0,y+2],[14.6,y-1.6]],false),'#8b8f98',2.4);P.part(oval(0,-33,12.6,4.2),'#93633a',{vol:1.5});};
const PROP_ART={
  brazier:P=>{for(const s of[-1,1])P.part(limb([[s*3,-14,1.6],[s*9,-1,1.7]]),'#4a4650',{vol:.9});P.part(limb([[0,-16,1.8],[0,-1,1.7]]),'#5a5660',{vol:.9});P.part(curve([[-15,-25],[15,-25],[11,-15],[0,-12],[-11,-15]]),'#6a6068',{vol:2.6});P.part(oval(0,-25.4,15,4.4),'#3a2c2a',{vol:1.4});for(let i=0;i<9;i++)P.fill(oval(-9+PX.rnd()*18,-26+PX.rnd()*3,2.4,1.5),i&1?'#ff9a3a':'#c23a1a');P.line(curve([[-15,-25],[0,-21],[15,-25]],false),GOLD,1.3,.8);},
  cauldron:P=>{for(const s of[-1,1])P.part(limb([[s*8,-6,2],[s*11,0,1.6]]),'#24222a',{vol:.8});P.part(curve([[-16,-24],[-19,-13],[-11,-2],[11,-2],[19,-13],[16,-24]]),'#3a3842',{vol:4.4});P.part(oval(0,-25,16.6,5.4),'#4d4a56',{vol:1.4});P.part(oval(0,-25,13,3.8),'#4fc46a',{vol:1.1});for(const [x,y,r] of[[-6,-26,2.4],[3,-25,3],[8,-27,1.8],[-1,-29,1.6]])P.part(oval(x,y,r),'#9cf0a0',{vol:.8,a:.85});P.glow(0,-27,20,'#6bff8a',.55);},
  candle:P=>{for(const [x,y,h] of[[-7,-1,11],[1,1,16],[8,-1,8]]){P.part(oval(x,y,5.4,2.2),'#cbbd98',{vol:.7});P.part(box(x-2.6,y-h,5.2,h,1.4),'#dccfaa',{vol:1.3});P.line(poly([[x,y-h],[x,y-h-2]]),'#1c1512',1);}},
  barrel:barrelArt,
  oilbarrel:P=>{barrelArt(P);P.part(box(-8,-24,16,15,1.4),'#8c2a1e',{vol:1.2});P.at(0,-16,0,.86,()=>P.part(curve([[0,-8],[3,-3],[5.4,1],[3,6],[-3,6],[-5.4,1],[-2.4,-3]]),'#ffc04a',{vol:1.1}));P.part(curve([[7,-31],[12,-32],[13,-20],[11,-12],[9,-19]]),'#1a0f10',{vol:1.2,hi:'#c9a45a'});},
  crate:P=>{P.part(box(-16,-27,32,28,1.6),'#80562f',{vol:3});for(const y of[-19,-10])P.line(poly([[-16,y],[16,y]]),'#2c1809',1.1);P.part(poly([[-14,-3],[10,-26],[14,-26],[14,-22],[-10,1],[-14,1]]),'#a0713f',{vol:1.2});for(const a of[[-16,-27,32,5],[-16,-4,32,5],[-16,-27,5,28],[11,-27,5,28]])P.part(box(...a,1),'#946338',{vol:1.1});P.part(poly([[-16,-27],[-11,-34],[20,-34],[16,-27]]),'#a5774a',{vol:1.3});for(const x of[-13.4,13.4])for(const y of[-24.6,-1.6])P.fill(oval(x,y,.9),'#d3d6da',.8);},
  bookshelf:P=>{P.part(box(-21,-56,42,57,1.6),'#4d3120',{vol:3.4});P.part(box(-23,-60,46,6,1.6),'#6b452b',{vol:1.5});const C=['#7b2a2c','#2f5a4a','#3b4276','#8d6a2c','#5a3566','#6c5a46'];
    for(let r=0;r<3;r++){const y=-51+r*17;P.fill(box(-17.6,y,35.2,14,.6),'#130c0c');let x=-17;while(x<15){const w=2.6+PX.rnd()*2.6,h=9+PX.rnd()*4;if(PX.rnd()<.88){P.part(box(x,y+14-h,w,h,.5),C[PX.rnd()*6|0],{vol:.9,line:.7});P.line(poly([[x+.4,y+17-h],[x+w-.4,y+17-h]]),GOLD,.8,.8);}x+=w+.3;}P.part(box(-19,y+13.4,38,2.6,.6),'#6b452b',{vol:.7});}},
  chest:P=>{P.part(box(-18,-17,36,18,2),'#7d4c26',{vol:3});P.part(curve([[-19,-16],[-18,-29],[-8,-33],[8,-33],[18,-29],[19,-16]]),'#8f5a2f',{vol:3.2});for(const x of[-14,9.4]){P.part(box(x,-31,4.6,32,1),'#c39a3c',{vol:1.1});}P.part(box(-19,-18.6,38,4,1),'#c39a3c',{vol:1.1});P.part(box(-4.4,-21,8.8,10,1.8),'#e0b64a',{vol:1.4});P.fill(oval(0,-17,1.5),'#1d0f08');P.fill(poly([[-.8,-16.6],[.8,-16.6],[1.2,-13],[-1.2,-13]]),'#1d0f08');P.glow(0,-17,9,'#ffd66a',.35);},
  statue:P=>{const c='#7b7a86';P.part(box(-15,-9,30,10,1.4),dark(c,.15),{vol:2});P.part(box(-12,-14,24,6,1.2),c,{vol:1.4});P.part(curve([[-9,-14],[-11,-36],[-7,-52],[7,-52],[11,-36],[9,-14]]),c,{vol:4});P.part(oval(0,-58,6.4,7.6),light(c,.1),{vol:2.2});P.part(curve([[-9,-52],[-9,-62],[0,-70],[9,-62],[9,-52],[5,-58],[0,-62],[-5,-58]]),c,{vol:1.8});P.part(poly([[-1.6,-46],[1.6,-46],[2,-16],[0,-13],[-2,-16]]),light(c,.25),{vol:.9});P.part(box(-6,-46.6,12,2.6,1),light(c,.2),{vol:.8});P.part(oval(0,-43,4.4,3),c,{vol:1});P.line(curve([[4,-52],[2,-40],[7,-30]],false),'#1b1822',1.1,.8);},
  pillar:P=>{const c='#77737f';P.part(box(-17,-8,34,9,1.6),dark(c,.12),{vol:2});P.part(box(-11,-66,22,60,2),c,{vol:4.6});for(const x of[-5,0,5])P.line(poly([[x,-62],[x,-10]]),dark(c,.5),1.4,.75);P.part(box(-16,-72,32,9,2),light(c,.06),{vol:2});P.part(box(-19,-77,38,6.4,1.6),c,{vol:1.6});P.line(curve([[-9,-50],[-3,-42],[-6,-33],[0,-26]],false),'#1b1822',1.2,.8);},
  pot:P=>{P.part(curve([[-6,-28],[-13,-20],[-14,-10],[-7,0],[7,0],[14,-10],[13,-20],[6,-28]]),'#9c5b3a',{vol:3.8});P.part(oval(0,-29,8,2.8),'#b46f48',{vol:1.1});P.fill(oval(0,-29,5.2,1.6),'#160c0c');const z=new Path2D();for(let i=0;i<7;i++)z[i?'lineTo':'moveTo'](-13+i*4.4,i&1?-14:-18);P.line(z,'#e0c79a',1.4,.8);P.line(curve([[-13.4,-11],[0,-8],[13.4,-11]],false),'#e0c79a',1.2,.7);},
  coffin:P=>{P.part(poly([[-9,-54],[9,-54],[16,-38],[10,1],[-10,1],[-16,-38]]),'#4a3226',{vol:3.4});P.part(poly([[-6.6,-50],[6.6,-50],[12.4,-37],[7.8,-3],[-7.8,-3],[-12.4,-37]]),'#5f4231',{vol:1.8});P.part(box(-1.6,-45,3.2,27,1),GOLD,{vol:.9});P.part(box(-7,-38,14,3.2,1),GOLD,{vol:.9});for(const [x,y] of[[-13,-38],[13,-38],[-8.6,-1.4],[8.6,-1.4]])P.fill(oval(x,y,1.2),'#c9b06a');},
  throne:P=>{P.part(curve([[-15,-26],[-16,-58],[-9,-66],[0,-76],[9,-66],[16,-58],[15,-26]]),'#4c3a4a',{vol:3.4});P.part(curve([[-9.6,-28],[-10,-54],[0,-63],[10,-54],[9.6,-28]]),'#7c2231',{vol:2});P.part(box(-17,-26,34,11,2),'#7c2231',{vol:2.2});P.part(box(-17,-16,34,17,1.6),'#4c3a4a',{vol:2.6});for(const s of[-1,1]){P.part(box(s*17-4,-37,8,38,2),'#5b4658',{vol:2});P.part(oval(s*17,-38,4.6),GOLD,{vol:1.4});P.part(poly([[s*12-2,-62],[s*13,-76],[s*12+3,-60]]),GOLD,{vol:.9});}P.part(oval(0,-69,3),'#7fe0b0',{vol:1.1});},
  anvil:P=>{P.part(box(-13,-9,26,10,2),'#5e3d25',{vol:2});P.part(curve([[-9,-9],[-5,-17],[-6,-22],[7,-22],[6,-17],[10,-9]]),'#4a4e58',{vol:2});P.part(curve([[-25,-27],[-15,-31],[17,-31],[17,-22],[-10,-21],[-17,-24]]),'#6a707c',{vol:2.6});P.line(poly([[-14,-29.6],[16,-29.6]]),'#cdd6e0',1.3,.8);P.at(9,-32,1.15,.62,()=>drawWeapon(P,'hammer'));},
  bones:P=>{const b='#c9bd9c';for(const [x,y,a,k] of[[-6,-3,1.2,.6],[5,-2,2,.55],[1,2,.3,.5]])P.at(x,y,a,k,()=>drawWeapon(P,'bone'));for(let i=0;i<3;i++)P.line(curve([[-10+i*4,2],[-13+i*4,-4],[-8+i*4,-8]],false),dark(b,.4),2.2),P.line(curve([[-10+i*4,2],[-13+i*4,-4],[-8+i*4,-8]],false),b,1.4);},
  skull:P=>P.at(0,-6,-.14,.92,()=>{const b='#cdc1a0';P.part(curve([[-7,-2],[-6.4,-7],[-1,-10],[5,-8.6],[8,-4],[7.4,1],[5.6,5],[-1,5.6],[-6,2.4]]),b,{vol:2.4});P.fill(oval(-.6,-1.6,2.3,2.2),'#120b14');P.fill(oval(5,-1.6,2.1,2.2),'#120b14');P.fill(poly([[2.4,3],[3.3,.6],[4.2,3]]),'#120b14');for(let i=0;i<4;i++)P.line(poly([[0+i*1.5,3.8],[0+i*1.5,5.6]]),'#241820',.6);}),
  web:P=>{P.x.globalAlpha=.75;const R=[];for(let i=0;i<9;i++){const a=i/9*6.28+.2;R.push([Math.cos(a)*21,Math.sin(a)*15]);P.line(poly([[0,0],R[i]]),'#c9cede',.7,.7);}for(const k of[.3,.52,.76,.96]){const p=new Path2D();for(let i=0;i<=9;i++){const a=R[i%9],b=R[(i+8)%9];if(!i)p.moveTo(a[0]*k,a[1]*k);else p.quadraticCurveTo((a[0]+b[0])*.42*k,(a[1]+b[1])*.42*k,a[0]*k,a[1]*k);}P.line(p,'#d9deea',.7,.7);}P.x.globalAlpha=1;P.part(oval(4,2,2.4,2),'#1a1420',{vol:.6});},
  mushroom:P=>{for(const [x,y,k,c] of[[-7,0,.8,'#5fb8a8'],[3,3,1.15,'#4aa0b8'],[11,-1,.62,'#6fc48c']])P.at(x,y,0,k,()=>{P.part(curve([[-2.4,0],[-1.8,-9],[1.8,-9],[2.8,0]]),'#cfc7ae',{vol:1});P.part(curve([[-9,-8],[-5,-16],[2,-17.4],[9,-11],[9,-7.4],[0,-6.4]]),c,{vol:2.2});for(const [a,b] of[[-3,-12],[3,-13],[5,-9]])P.fill(oval(a,b,1.2),'#eafff6',.85);P.glow(0,-10,14,c,.5);});},
  banner:P=>{P.part(limb([[-12,3,1.4],[-8,-28,1.3],[-6,-42,1]]),'#5e4128',{vol:.8});P.part(curve([[-7,-40],[6,-37],[15,-40],[13,-28],[16,-16],[6,-20],[-3,-15],[-8,-18]]),'#7a2432',{vol:2.6});P.part(oval(4,-28,4),GOLD,{vol:1});P.line(curve([[10,-38],[8,-28],[11,-18]],false),'#35101a',1.1);},
  gem:P=>{for(const [x,y,h,w,a] of[[-6,1,17,4,-.3],[6,1,14,3.6,.35],[0,3,25,5,0]])P.at(x,y,a,1,()=>{P.part(poly([[-w,0],[-w,-h+6],[0,-h],[w,-h+6],[w,0],[0,3]]),'#4f8fd8',{vol:1.8,hi:'#fff'});P.line(poly([[0,-h],[0,2]]),'#d9f0ff',.8,.75);});P.glow(0,-10,19,'#6fb8ff',.55);},
  prisoner:P=>{P.part(box(-24,-70,6,70,1.6),'#4c4853',{vol:1.8});P.at(4,0,0,.92,()=>humanoid(P,FOLK.prisoner(),POSES.i1));for(const [a,b] of[[-20,-62],[-20,-52]])P.line(curve([[a,b],[-8,b+18],[2+(b+62)*.3,-33]],false),'#1d1b22',3.4),P.line(curve([[a,b],[-8,b+18],[2+(b+62)*.3,-33]],false),'#8d929c',1.8);},
  wolfcage:P=>{P.part(box(-24,-4,48,6,1.4),'#4d3a2a',{vol:1.6});P.at(-3,-4,0,.86,()=>BEAST.wolf(P,{}));for(let i=0;i<7;i++)P.part(box(-23+i*7.4,-48,2.4,45,.9),'#646a76',{vol:.9});P.part(box(-25,-52,50,6,1.6),'#565b66',{vol:1.6});P.part(oval(0,-54,4,3),'#565b66',{vol:.8});},
  shrine:P=>{const c='#77728c';P.part(box(-22,-7,44,8,1.4),dark(c,.12),{vol:1.8});for(const s of[-1,1])P.part(box(s*15-3.6,-50,7.2,45,1.4),c,{vol:2});P.part(curve([[-27,-50],[-24,-58],[0,-55],[24,-58],[27,-50],[0,-47]]),light(c,.08),{vol:2.2});P.part(box(-19,-45,38,4.6,1),c,{vol:1.2});P.part(poly([[-6,-17],[0,-36],[6,-17],[0,-9]]),'#b79cff',{vol:2,hi:'#fff'});P.glow(0,-22,26,'#b99aff',.8);},
  altar:P=>{const c='#5a4a50';P.part(poly([[-21,-23],[21,-23],[17,1],[-17,1]]),c,{vol:3});P.part(box(-24,-30,48,8.6,1.6),light(c,.08),{vol:2});P.part(curve([[-11,-37],[11,-37],[7,-30],[-7,-30]]),'#8d7a4a',{vol:1.6});P.part(oval(0,-37,11,3),'#a01626',{vol:1});for(const [x,l] of[[-7,12],[3,19],[9,9]])P.fill(curve([[x-1.4,-31],[x-1,-31+l],[x+1,-31+l],[x+1.4,-31]]),'#8d1020',.95);P.at(18,-32,.5,.7,()=>drawWeapon(P,'dagger'));P.glow(0,-37,20,'#ff3b4a',.7);for(const x of[-17,0,14])P.fill(oval(x,-10,2),'#a8303a',.6);},
  idol:P=>{const c='#d2a03a';P.part(box(-18,-9,36,10,1.6),'#5e5560',{vol:2});P.part(curve([[-15,-9],[-17,-22],[-9,-30],[9,-30],[17,-22],[15,-9]]),c,{vol:3.4});P.part(curve([[-11,-30],[-13,-46],[-6,-56],[6,-56],[13,-46],[11,-30]]),c,{vol:3.2});for(const s of[-1,1]){P.part(poly([[s*8,-51],[s*18,-62],[s*12,-44]]),c,{vol:1.2});P.glow(s*4.6,-45,6,'#ff4a4a',.95);}P.fill(box(-6,-38,12,3.4,1),'#3b2008');for(let i=0;i<4;i++)P.fill(box(-5+i*2.7,-38,1.9,2,.3),'#fff1c0');P.part(oval(0,-18,4.6),'#d13a44',{vol:1.6,hi:'#fff'});P.glow(0,-18,14,'#ffcf5a',.6);},
};
function bakeProp(type){const fn=PROP_ART[type];if(!fn)throw new Error('no painting for prop '+type);const flat=/^(bones|skull|web|mushroom|banner|gem|candle)$/.test(type);return bake('prop|'+type+(/^(block|boulder)$/.test(type)?B.kind:''),68,96,34,88,fn,{h:50,foot:flat?.1:.34,ink:type==='web'?0:1,grain:type==='web'?0:undefined});}
// flame base height for props that burn
const FLAMES={brazier:[[0,-27,1.25]],candle:[[-7,-14,.32],[1,-17,.36],[8,-11,.3]]};

// ── DOORS: kind = front|side, two tiles or one ──
function bakeDoor(kind,wide,open){
  const w=wide?2:1,K='door'+kind+w+open;
  if(kind==='front')return bake(K,52*w+20,96,10,84,P=>{ // origin = tile's lower left
    const W=52*w,st='#6d6876',wd='#6e4426';
    P.part(box(-2,-66,9,66,1.4),st,{vol:2});P.part(box(W-7,-66,9,66,1.4),st,{vol:2});
    const arch=new Path2D();arch.moveTo(-4,-58);arch.lineTo(-4,-66);arch.quadraticCurveTo(W/2,-88,W+4,-66);arch.lineTo(W+4,-58);arch.quadraticCurveTo(W/2,-76,-4,-58);arch.closePath();
    const hole=new Path2D();hole.moveTo(7,0);hole.lineTo(7,-60);hole.quadraticCurveTo(W/2,-73,W-7,-60);hole.lineTo(W-7,0);hole.closePath();
    const leaf=(x,lw,hinge)=>{P.part(box(x,-68,lw,67,1),wd,{vol:2.6});for(let i=1;i<lw/8;i++)P.line(poly([[x+i*8,-67],[x+i*8,-1]]),'#23120a',1,.85);
      for(const y of[-55,-16]){P.part(box(x,y,lw,5,1),'#4e525c',{vol:1.1});for(let i=0;i<lw/9;i++)P.fill(oval(x+4+i*9,y+2.4,1),'#c6ccd6',.85);}
      const rx=hinge<0?x+lw-6:x+6;P.line(oval(rx,-31,3.2),'#1b1512',2.8);P.line(oval(rx,-31,3.2),GOLD,1.6);};
    if(open){for(const s of[0,1])P.part(poly(s?[[W-7,-62],[W-15,-56],[W-15,4],[W-7,0]]:[[7,-62],[15,-56],[15,4],[7,0]]),dark(wd,.15),{vol:1.6});}
    else P.within(hole,()=>{P.fill(hole,'#0c0810');if(w===2){leaf(7,45,-1);leaf(52,45,1);}else leaf(7,38,-1);});
    P.part(arch,light(st,.05),{vol:2});P.part(poly([[W/2-5,-81],[W/2+5,-81],[W/2+3.4,-68],[W/2-3.4,-68]]),light(st,.2),{vol:1.3});
  },{h:80,foot:.25});
  // side-on: the door stands edge toward us across a passage running left and right
  return bake(K,60,52*w+60,4,52*w+48,P=>{const H=52*w,wd='#6e4426';
    if(open){P.part(box(15,-H-22,20,24,1.4),'#6d6876',{vol:2});P.part(box(17,-34,30,34,1.4),wd,{vol:2.4});for(const y of[-27,-10])P.part(box(17,y,30,4,1),'#4e525c',{vol:.9});return;}
    P.part(box(15,-H-22,20,H+20,1.6),wd,{vol:2.8});P.part(box(13.4,-H-26,23,9,1.6),'#6d6876',{vol:2});
    for(let y=-H-10;y<-10;y+=22){P.part(box(14.4,y,21,5,1),'#4e525c',{vol:1.1});P.fill(oval(19,y+2.4,1),'#c6ccd6',.85);P.fill(oval(31,y+2.4,1),'#c6ccd6',.85);}
    P.line(poly([[25,-H-16],[25,-4]]),'#23120a',1.1);P.line(oval(30,-H/2-8,3),GOLD,1.6);
  },{h:H52(w),foot:.25});
}
function H52(w){return 52*w+20;}

// ── ICONS: drawn in a 32 box, keyed by the emoji the rules text uses ──
const heartPath=k=>curve([[0,-5*k],[5*k,-11*k],[12*k,-6*k],[9*k,3*k],[0,12*k],[-9*k,3*k],[-12*k,-6*k],[-5*k,-11*k]]);
const I={
  swords:P=>{P.at(-7,9,.72,.66,()=>drawWeapon(P,'sword'));P.at(7,9,-.72,.66,()=>drawWeapon(P,'sword'));},
  skull:P=>P.at(-1,1,0,1.32,()=>skull(P,'#d8ccac','#000000',{r:.1})),
  scroll:P=>scroll(P,'#5a3a22',(()=>{const p=new Path2D();for(const y of[-4,0,4]){p.moveTo(-5,y);p.lineTo(5,y);}return p;})()),
  book:P=>{P.part(poly([[0,-9],[-13,-11],[-13,9],[0,12]]),'#d9cba4',{vol:2});P.part(poly([[0,-9],[13,-11],[13,9],[0,12]]),'#c9b98e',{vol:2});P.line(poly([[0,-9],[0,12]]),'#4a2c1a',1.8);for(let i=0;i<4;i++){P.line(poly([[-10,-6+i*4],[-3,-5+i*4]]),'#6b5236',1,.8);P.line(poly([[3,-5+i*4],[10,-6+i*4]]),'#6b5236',1,.8);}},
  coin:P=>{P.part(oval(0,0,11.6),'#e0ad38',{vol:2.6});P.line(oval(0,0,8.4),dark(GOLD,.45),1.3);P.line(heartPath(.36),dark(GOLD,.5),1.6);},
  heart:P=>{P.part(heartPath(1.04),'#c22f37',{vol:3.4,hi:'#ffd0c8'});},
  blood:P=>P.part(curve([[0,-15],[5,-5],[9.6,4],[5,12],[-5,12],[-9.6,4],[-5,-5]]),'#b3202c',{vol:3,hi:'#ffc0b8'}),
  flame:P=>{P.part(curve([[0,-15],[4,-7],[10,-2],[10,8],[4,14],[-5,14],[-10,7],[-9,-1],[-4,-4]]),'#e0601f',{vol:2.6});P.part(curve([[1,-5],[5,2],[5,9],[0,12],[-5,9],[-4,2]]),'#ffcf5a',{vol:1.4,line:0});},
  shield:P=>P.at(0,0,0,.94,()=>drawShield(P,'Tower Shield')),
  die:P=>{P.part(poly([[0,-14],[12,-7],[12,7],[0,14],[-12,7],[-12,-7]]),'#a83a34',{vol:2.6});P.line(poly([[0,-8],[8,6],[-8,6]]),'#f0d9b0',1.2);for(const [a,b] of[[[0,-14],[0,-8]],[[12,-7],[8,6]],[[-12,-7],[-8,6]],[[0,14],[8,6]],[[0,14],[-8,6]],[[12,-7],[0,-8]],[[-12,-7],[0,-8]]])P.line(poly([a,b]),'#f0d9b0',1,.7);},
  fireball:P=>{P.glow(0,0,17,'#ff7a2a',.7);for(let i=0;i<9;i++)P.at(0,0,i*.7,1,()=>P.part(curve([[-3.4,-6],[0,-15.5],[3.4,-6]]),i&1?'#e0601f':'#f09a34',{vol:1}));P.part(oval(0,0,8.6),'#ffcf5a',{vol:2.2,hi:'#fff'});},
  frost:P=>{for(let i=0;i<3;i++)P.at(0,0,i*Math.PI/3,1,()=>{P.line(poly([[0,-13],[0,13]]),'#12202c',4.4);P.line(poly([[0,-13],[0,13]]),'#c6ecff',2.4);for(const s of[-1,1])P.line(curve([[-4,s*11],[0,s*7],[4,s*11]],false),'#c6ecff',2);});},
  club:P=>P.at(-5,10,.6,.86,()=>drawWeapon(P,'club')),
  d20:c=>P=>{P.part(poly([[0,-14],[12,-7],[12,7],[0,14],[-12,7],[-12,-7]]),c,{vol:2.6});P.line(poly([[0,-9],[9,7],[-9,7]]),light(c,.6),1,.6);for(const [a,b] of[[[0,-14],[0,-9]],[[12,-7],[9,7]],[[-12,-7],[-9,7]],[[12,-7],[0,-9]],[[-12,-7],[0,-9]]])P.line(poly([a,b]),light(c,.6),.9,.5);},
  trophy:P=>{for(const s of[-1,1])P.line(curve([[s*8,-9],[s*14,-7],[s*11,0],[s*6,2]],false),GOLD,2.4);P.part(curve([[-9,-13],[9,-13],[8,-1],[2.4,5],[-2.4,5],[-8,-1]]),'#dca93a',{vol:2.6});P.part(box(-2,4,4,6,1),GOLD,{vol:.8});P.part(box(-7,9,14,5,1.4),'#6b452b',{vol:1.2});},
  calendar:P=>{P.part(box(-12,-10,24,23,2),'#d8caa6',{vol:2});P.part(box(-12,-11,24,8,2),'#9c2f35',{vol:1.6});for(const x of[-6,6])P.part(box(x-1.4,-14.6,2.8,7,1),IRON,{vol:.7});for(let y=0;y<3;y++)for(let x=0;x<4;x++)P.fill(box(-9+x*5,0+y*4,3,2.6,.5),'#7a6444',.85);},
  gear:P=>{for(let i=0;i<8;i++)P.at(0,0,i*Math.PI/4,1,()=>P.part(box(-2.8,-14.4,5.6,8,1),'#8b9099',{vol:1}));P.part(oval(0,0,9.6),'#9aa0aa',{vol:2.4});P.part(oval(0,0,4),'#201a22',{vol:1});},
  pack:P=>{P.part(curve([[-10,-7],[-7,-13],[7,-13],[10,-7],[12,11],[0,14],[-12,11]]),'#85562f',{vol:3.2});P.part(curve([[-10,-9],[0,-12],[10,-9],[8.6,2],[0,4.6],[-8.6,2]]),'#a06c3d',{vol:2});P.part(box(-2.6,0,5.2,6.6,1),GOLD,{vol:1});P.line(curve([[-4,-13],[0,-17],[4,-13]],false),'#5a3820',2.2);P.part(box(-8,6,16,6.4,1.6),'#74492a',{vol:1.2});},
  camp:P=>{P.part(poly([[-15,12],[0,-13],[15,12]]),'#8d7a52',{vol:2.8});P.part(poly([[-5,12],[0,-8],[6,12]]),'#1c1410',{vol:1});P.fill(curve([[0,12],[-3,7],[0,1],[3,7]]),'#ff9a3a');},
  hourglass:P=>{P.part(curve([[-8,-12],[8,-12],[7,-5],[1.4,0],[7,5],[8,12],[-8,12],[-7,5],[-1.4,0],[-7,-5]]),'#a9c0c4',{vol:1.8,a:.85});P.part(poly([[-5,-6],[5,-6],[0,-.6]]),'#e2b85c',{vol:.8});P.part(curve([[-6,11],[0,4],[6,11]]),'#e2b85c',{vol:1});for(const y of[-15,11])P.part(box(-10,y,20,4,1.4),'#7a4a28',{vol:1.1});},
  spark:P=>{const st=(x,y,r,c)=>P.part(poly([0,1,2,3,4,5,6,7].map(i=>[x+Math.cos(i*Math.PI/4-Math.PI/2)*(i&1?r*.28:r),y+Math.sin(i*Math.PI/4-Math.PI/2)*(i&1?r*.28:r)])),c,{vol:1.2,hi:'#fff'});st(-2,2,12,'#f0d27a');st(9,-9,5.4,'#f7e6ae');P.glow(-2,2,13,'#ffe9a0',.4);},
  star:P=>{P.part(poly([...Array(10)].map((_,i)=>[Math.cos(i*Math.PI/5-Math.PI/2)*(i&1?5.6:13.6),Math.sin(i*Math.PI/5-Math.PI/2)*(i&1?5.6:13.6)])),'#e8bb45',{vol:2});P.glow(0,0,13,'#ffe08a',.35);},
  gem:P=>{P.part(poly([[-7,-9],[7,-9],[13,-1],[0,13],[-13,-1]]),'#4b93dc',{vol:2.2,hi:'#fff'});P.line(poly([[-13,-1],[13,-1]]),'#d3ecff',1,.8);P.line(poly([[-7,-9],[-4,-1],[0,13],[4,-1],[7,-9]]),'#d3ecff',.9,.7);},
  bolt:P=>P.part(poly([[4,-15],[-8,2],[-1,2],[-5,15],[9,-3],[2,-3]]),'#f0c84a',{vol:1.6,hi:'#fff'}),
  wind:P=>{for(const [y,l] of[[-7,9],[0,13],[7,7]])P.line(curve([[-13,y],[l-4,y],[l,y-3],[l-3,y-6]],false),'#c6dbe2',2.8);},
  sun:P=>{for(let i=0;i<8;i++)P.at(0,0,i*Math.PI/4,1,()=>P.part(poly([[-2.6,-8],[0,-15],[2.6,-8]]),'#e8b23c',{vol:.8}));P.part(oval(0,0,8),'#f4cf62',{vol:2});},
  arm:P=>{P.part(limb([[-9,11,5],[-8,-2,5.4],[6,-1,4.6]]),'#c98f6c',{vol:2.6});P.part(limb([[6,-1,4],[8,-10,3.6]]),'#c98f6c',{vol:2});P.part(oval(8,-11,4.6),'#d29a76',{vol:1.8});},
  fist:P=>{P.part(box(-14,-5,9,11,2),'#6b4329',{vol:1.6});P.part(box(-6,-8,16,16,5),'#c98f6c',{vol:3});for(let i=0;i<4;i++)P.part(box(5,-8+i*4,7,4,1.8),'#d29a76',{vol:1});for(const y of[-6,0,6])P.line(poly([[12.6,y],[16,y*1.3]]),'#f0d9a0',1.4);},
  loop:P=>{P.line(curve([[9,-6],[2,-11],[-8,-8],[-11,1],[-6,10],[4,11],[11,4]],false),'#1a1018',6);P.line(curve([[9,-6],[2,-11],[-8,-8],[-11,1],[-6,10],[4,11],[11,4]],false),'#a9c4d0',3.6);P.part(poly([[4,-3],[15,-1],[11,-12]]),'#a9c4d0',{vol:1});},
  note:P=>{P.part(oval(-5,9,5,3.8,-.3),'#cdbb92',{vol:1.4});P.line(poly([[-1,8],[-1,-12]]),'#cdbb92',2.6);P.part(curve([[-1,-13],[8,-9],[8,0],[5,-4],[-1,-6]]),'#cdbb92',{vol:1});},
  horn:P=>{P.part(poly([[-13,-4],[-5,-4],[4,-12],[4,12],[-5,4],[-13,4]]),'#b59a6a',{vol:2.2});P.line(curve([[8,-6],[11,0],[8,6]],false),'#e8dcc0',2);P.line(curve([[11.6,-9],[16,0],[11.6,9]],false),'#e8dcc0',1.8,.7);},
  mutehorn:P=>{P.part(poly([[-13,-4],[-5,-4],[4,-12],[4,12],[-5,4],[-13,4]]),'#8d7f68',{vol:2.2});P.line(poly([[8,-5],[15,5]]),'#d8564a',2.4);P.line(poly([[15,-5],[8,5]]),'#d8564a',2.4);},
  lock:P=>{P.line(curve([[-6,0],[-6,-9],[0,-14],[6,-9],[6,0]],false),'#1b171c',5.6);P.line(curve([[-6,0],[-6,-9],[0,-14],[6,-9],[6,0]],false),'#9aa0aa',3.2);P.part(box(-10,-2,20,15,2.4),'#a8823a',{vol:2.4});P.fill(oval(0,4,2),'#20140c');P.fill(poly([[-1,4],[1,4],[1.6,10],[-1.6,10]]),'#20140c');},
  chart:P=>{for(const [x,h,c] of[[-10,10,'#8c5a34'],[-2,17,'#a87a3a'],[6,24,'#c9a045']])P.part(box(x-1,13-h,7,h,1),c,{vol:1.4});P.line(poly([[-13,13.6],[14,13.6]]),'#d8caa6',1.6);},
  anvil:P=>P.at(3,13,0,.8,()=>PROP_ART.anvil(P)),
  potion:P=>flask(P,'#d23b3b'),brew:P=>flask(P,'#e0862c','wide'),revive:P=>ITEM_ART['Vial of Revive'](P),leaf:P=>{P.part(curve([[-11,11],[-10,-4],[2,-13],[12,-13],[11,-2],[2,9]]),'#5a8f4a',{vol:2.4});P.line(curve([[-13,14],[-3,3],[9,-10]],false),'#cfe3a8',1.4);},
  axe:P=>P.at(-5,10,.5,.62,()=>drawWeapon(P,'axe')),dagger:P=>P.at(-6,7,.7,1,()=>drawWeapon(P,'dagger')),bow:P=>P.at(-3,0,.35,.62,()=>drawWeapon(P,'bow')),
  helm:P=>ITEM_ART['Iron Helm'](P),boots:P=>ITEM_ART['Leather Boots'](P),ring:P=>ITEM_ART['Ring of Protection'](P),amulet:P=>ITEM_ART['Amulet of Health'](P),mail:P=>ITEM_ART['Chain Shirt'](P),
  cloak:P=>{P.part(curve([[-4,-13],[4,-13],[11,0],[13,13],[0,11],[-13,13],[-11,0]]),'#8e2a2d',{vol:3});for(const x of[-5,0,5])P.line(curve([[x*.4,-10],[x,0],[x*1.5,11]],false),'#47121a',1.1);P.part(oval(0,-12,2.8),GOLD,{vol:1});},
  shrine:P=>P.at(0,15,0,.5,()=>PROP_ART.shrine(P)),altar:P=>P.at(0,13,0,.62,()=>PROP_ART.altar(P)),idol:P=>P.at(0,15,0,.5,()=>PROP_ART.idol(P)),chest:P=>P.at(0,13,0,.76,()=>PROP_ART.chest(P)),coffin:P=>P.at(0,14,0,.52,()=>PROP_ART.coffin(P)),
  pray:P=>{for(const s of[-1,1])P.part(curve([[s*1,-14],[s*5,-4],[s*8,8],[s*3,12],[0,8]]),s<0?'#d29a76':'#bd8462',{vol:1.8});for(const s of[-1,1])P.part(box(s*6-4,8,8,6,1.6),'#4b5f8c',{vol:1.2});P.glow(0,-14,8,'#ffe9a0',.6);},
  steps:P=>{for(let i=0;i<4;i++)P.part(box(-13+i*6.4,-9+i*5.6,26-i*6.4,6,.8),mix('#8b8698','#3a3448',i/4),{vol:1.3});P.part(poly([[3,-15],[13,-15],[8,-8]]),'#e0ad38',{vol:1.1});},
  down:P=>P.part(poly([[-4,-13],[4,-13],[4,2],[11,2],[0,14],[-11,2],[-4,2]]),'#d9a23a',{vol:2}),up:P=>P.part(poly([[-4,13],[4,13],[4,-2],[11,-2],[0,-14],[-11,-2],[-4,-2]]),'#6fbf7a',{vol:2}),
  map:P=>{P.part(poly([[-13,-9],[-4,-12],[4,-8],[13,-11],[13,10],[4,13],[-4,9],[-13,12]]),'#cbb47e',{vol:2});P.line(curve([[-9,5],[-3,0],[2,3],[8,-4]],false),'#9c3a2a',1.6);P.line(poly([[6,-7],[10,-2]]),'#9c3a2a',1.8);P.line(poly([[10,-7],[6,-2]]),'#9c3a2a',1.8);},
  walk:P=>{for(const [x,y] of[[-5,5],[5,-5]]){P.part(oval(x,y,3.6,5.4,.2),'#a98a62',{vol:1.2});P.part(oval(x-1,y+7.6,2.6,2.2),'#a98a62',{vol:.9});}},
  chain:P=>{for(let i=0;i<3;i++){const p=oval(-8+i*8,8-i*8,6,3.4,-.78);P.line(p,'#17131a',4.6);P.line(p,'#9aa0aa',2.6);}},
  target:P=>{for(const [r,c] of[[13,'#a83232'],[9,'#e2d5b4'],[5,'#a83232']])P.part(oval(0,0,r),c,{vol:1.2});},
  sleep:P=>{for(const [x,y,k] of[[-6,6,1],[3,-1,.8],[9,-8,.62]]){const z=new Path2D();z.moveTo(x-5*k,y-5*k);z.lineTo(x+5*k,y-5*k);z.lineTo(x-5*k,y+5*k);z.lineTo(x+5*k,y+5*k);P.line(z,'#1c1430',4.4);P.line(z,'#b9a7ff',2.4);}},
  tear:P=>P.part(curve([[0,-13],[5,-3],[8,5],[4,12],[-4,12],[-8,5],[-5,-3]]),'#5f9fd0',{vol:2.6,hi:'#fff'}),
  shock:P=>{P.part(oval(0,0,12.4),'#d8b45a',{vol:2.6});for(const x of[-4.6,4.6]){P.fill(oval(x,-3,2.8,3.4),'#f6eedb');P.fill(oval(x,-2.6,1.1),'#1b1210');}P.part(curve([[-3.6,3],[3.6,3],[4,10],[-4,10]]),'#2a0f12',{vol:.8});},
  greed:P=>{P.part(oval(0,0,12.4),'#d8b45a',{vol:2.6});for(const x of[-4.6,4.6])P.part(oval(x,-3,3.4),'#e8bb45',{vol:1,hi:'#fff'});P.fill(curve([[-7,3],[0,5],[7,3],[4,10],[-4,10]]),'#3a1410');P.glow(0,-3,12,'#ffe08a',.35);},
  mask:P=>{P.part(curve([[-10,-10],[0,-12],[10,-10],[9,3],[0,13],[-9,3]]),'#b78ad6',{vol:2.6});for(const s of[-1,1])P.fill(curve([[s*2,-3],[s*5,-6],[s*8,-3],[s*5,-1]]),'#180d22');P.fill(curve([[-5,5],[0,7],[5,4],[0,9]]),'#180d22');},
  person:P=>{P.part(curve([[-11,14],[-9,4],[0,1],[9,4],[11,14]]),'#5a6f8c',{vol:2.4});P.part(oval(0,-6,6.4,7.4),'#d29a76',{vol:2});},
  mortar:P=>P.part(oval(0,0,9),'#4fae57',{vol:2.4}),
  copy:P=>{P.part(box(-9,-10,16,22,1.4),'#a99467',{vol:1.6});P.part(box(-5,-13,16,22,1.4),'#d8caa6',{vol:1.8});for(let i=0;i<4;i++)P.line(poly([[-2,-8+i*4],[8,-8+i*4]]),'#6b5236',1.1,.8);},
};
const ICON_OF={'👂':P=>{P.part(curve([[-4,12],[-9,2],[-9,-8],[-1,-14],[8,-10],[9,-1],[4,5],[2,12]]),'#d29a76',{vol:2.6});P.line(curve([[-4,-1],[-3,-8],[3,-8],[4,-2],[0,2]],false),'#7a4a34',1.8);},'💥':I.fireball,'❄i':I.frost,'🔨i':I.club,'💥n':I.d20('#8c2f2c'),'💥d':I.d20('#c08a24'),'💥f':I.d20('#4a4650'),'⚔':I.swords,'💀':I.skull,'☠':I.skull,'📜':I.scroll,'📖':I.book,'📚':I.book,'🪙':I.coin,'💰':I.coin,'🤑':I.greed,'❤':I.heart,'💖':I.revive,'💚':I.leaf,'🩸':I.blood,'🔥':I.flame,'🛡':I.shield,'🎲':I.die,'🏆':I.trophy,'📅':I.calendar,'⚙':I.gear,'🎒':I.pack,'🏕':I.camp,'⏳':I.hourglass,
  '✨':I.spark,'🌟':I.star,'💠':I.gem,'⚡':I.bolt,'💨':I.wind,'☀':I.sun,'💪':I.arm,'🤜':I.fist,'🔁':I.loop,'🎵':I.note,'🔊':I.horn,'🔇':I.mutehorn,'🔒':I.lock,'📊':I.chart,'⚒':I.anvil,'🧪':I.potion,'⚗':I.brew,'🌿':I.leaf,'🪓':I.axe,'🗡':I.dagger,'🏹':I.bow,'🪖':I.helm,'🥾':I.boots,'💍':I.ring,'📿':I.amulet,'🦺':I.mail,'🧣':I.cloak,
  '⛩':I.shrine,'⚱':I.altar,'🛕':I.idol,'🧰':I.chest,'⚰':I.coffin,'🙏':I.pray,'🔻':I.steps,'⬇':I.down,'⬆':I.up,'🗺':I.map,'🚶':I.walk,'🏃':I.walk,'⛓':I.chain,'🎯':I.target,'💤':I.sleep,'😢':I.tear,'😱':I.shock,'🎭':I.mask,'🧎':I.person,'📋':I.copy,'🟢':I.mortar};
// creature emoji show the creature itself, cropped to its head: [id, x, y, size] in art units
const FACE_OF={'🐉':['dragon',41,-82,50],'🐲':['wyrmling',41,-82,50],'🐺':['wolf',20,-34,36],'🦇':['bat',0,-38,34],'🐀':['rat',12,-13,34],'👺':['goblin',6,-46,34],'🧟':['zombie',5,-58,26],'👻':['wraith',2,-56,28],'🧌':['troll',16,-86,36],'🦑':['mindflayer',3,-62,32],'🧛':['vampire',3,-64,28],'🪤':['mimic',1,-26,44],'🪨':['ogre',9,-68,38]};
const EMOJI_RE=/⟦[^⟧]+⟧|❄i|🔨i|[\u{1F000}-\u{1FAFF}\u2694\u2620\u2764\u26a1\u2728\u23f3\u2699\u2692\u2697\u26b0\u26b1\u26d3\u26e9\u2b06\u2b07\u2600](?:\ufe0f|\u200d[\u2640\u2642\u{1F000}-\u{1FAFF}]\ufe0f?)*/gu;
// people emoji show a hero's face: [race, class, sex]
const HERO_FACE={'🧑':['human','fighter','m'],'👨':['human','fighter','m'],'👩':['human','fighter','f'],'🧝':['elf','fighter','f'],'🧔':['dwarf','fighter','m'],'🧒':['halfling','fighter','m'],'👦':['halfling','fighter','m'],'👧':['halfling','fighter','f'],'👹':['halforc','fighter','m'],'😈':['tiefling','fighter','m'],'🧙':['human','wizard','m']};
const ICONS_DONE=new Map();
function iconCanvas(tok,px=64){const k=tok+px;if(!ICONS_DONE.has(k))ICONS_DONE.set(k,paintIcon(tok,px));return ICONS_DONE.get(k);}
function paintIcon(tok,px){
  const raw=tok.replace(/\ufe0f/g,''),hf=HERO_FACE[raw.split('\u200d')[0]];
  if(hf)return faceCanvas(hf,px);
  if(raw[0]==='⟦')return iconCrop(bakeItem(raw.slice(1,-1),px/34));
  const f=FACE_OF[raw]||FACE_OF[raw.split('\u200d')[0]];
  if(f){const s=px/f[3],b=bakeCreature(f[0],'i0',{s,breath:f[0]==='wyrmling'?'poison':'fire'});const c=newCanvas(px,px);c.getContext('2d').drawImage(b.c,-(b.ox+f[1]-f[3]/2)*s,-(b.oy+f[2]-f[3]/2)*s);return c;}
  const k=raw.split('\u200d')[0],fn=ICON_OF[raw]||ICON_OF[k];
  if(!fn)return null;
  return iconCrop(bake('icon|'+k,34,34,17,17,fn,{h:30,foot:.1,round:2.6,s:px/34,ink:1}));
}
const iconCrop=b=>b.c;
function faceCanvas([race,cls,sex],px){const v=cls==='wizard'?46:32,s=px/v,b=bakeHero({race,cls,sex,weapon:'none'},'i0',s),c=newCanvas(px,px),cy=heroFaceY(race)-(cls==='wizard'?8:0);c.getContext('2d').drawImage(b.c,-(b.ox+3-v/2)*s,-(b.oy+cy-v/2)*s);return c;}
function heroFaceY(r){const q=BUILD[r]||{};return -(q.leg||1)*27-(q.torsoLen||20)-9;}
const ICON_URL=new Map();
function iconURL(tok){if(!ICON_URL.has(tok)){const c=iconCanvas(tok);ICON_URL.set(tok,c?c.toDataURL():null);}return ICON_URL.get(tok);}
function iconEl(tok){const u=iconURL(tok);if(!u)return null;const i=document.createElement('i');i.className='ic2';i.style.backgroundImage=`url(${u})`;i.setAttribute('aria-hidden','true');return i;}

// Every emoji the rules text writes into the page becomes a painted icon before it is ever shown.
function iconize(root){
  if(root.nodeType===3){swapText(root);return;}
  if(root.nodeType!==1)return;
  hydrateFigures(root);
  const w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT),L=[];while(w.nextNode())L.push(w.currentNode);L.forEach(swapText);
}
function swapText(n){
  const t=n.nodeValue,p=n.parentNode;if(!p||!t||/^(SCRIPT|STYLE|TEXTAREA)$/.test(p.nodeName))return;
  EMOJI_RE.lastIndex=0;if(!EMOJI_RE.test(t))return;EMOJI_RE.lastIndex=0;
  const f=document.createDocumentFragment();let i=0,m,hit=false;
  while((m=EMOJI_RE.exec(t))){const e=iconEl(m[0]);if(!e)continue;hit=true;f.append(t.slice(i,m.index),e);i=m.index+m[0].length;}
  if(!hit)return;f.append(t.slice(i));n.replaceWith(f);
}
// <span class="fig" data-fig="hero|race|class|sex" data-px="96"> → a painted figure
function hydrateFigures(root){
  const L=root.matches&&root.matches('.fig[data-fig]')?[root]:[...(root.querySelectorAll?root.querySelectorAll('.fig[data-fig]'):[])];
  L.forEach(el=>{if(el.firstChild)return;
    const c=figureCanvas(el.dataset.fig,+el.dataset.px||96,el.dataset.crop);if(c)el.append(c);});
}
const CLASS_KIT={fighter:'Longsword',barbarian:'Greataxe',rogue:'Rapier',ranger:'Longbow',wizard:'Quarterstaff',cleric:'Mace',paladin:'Warhammer'};
function figureCanvas(spec,px,crop){
  const [k,a,b,c]=spec.split('|'),dpr=Math.min(2,window.devicePixelRatio||1);
  const view=crop==='face'?(k==='hero'||k==='me'?34:k==='lich'?50:k==='drake'?62:40):k==='lich'?136:92,s=px*dpr/view;
  let art,cx=8,cy=-39;
  if(k==='me'||k==='hero'){const h=k==='me'?(crop==='face'?{...heroNow(),weapon:'none',shield:null}:heroNow()):{race:a||'human',cls:b||'fighter',sex:c||'m',weapon:crop==='face'?'none':CLASS_KIT[b||'fighter']};
    art=(NEWCAST&&castFigure('hero',h,'i0',s))||bakeHero(h,'i0',s);if(crop==='face'){cx=3;cy=heroFaceY(h.race)-2;if(art.lit){cx=1.4;cy=-63;}}}
  else if(k==='drake'){art=bakeCreature('dragon','i0',{breath:a,s});cx=37;cy=-80;}
  else{art=bakeCreature(k,'i0',{s,phase:1});if(crop==='face'){if(k==='lich'){cx=5;cy=-78;}else{const f=Object.values(FACE_OF).find(q=>q[0]===k);if(f){cx=f[1];cy=f[2];}else{cx=5;cy=-58;}}}else if(k==='lich')cy=-62;}
  const cv=newCanvas(px*dpr,px*dpr);cv.style.width=cv.style.height=px+'px';
  const x=cv.getContext('2d');x.drawImage(art.c,-(art.ox+cx)*s+cv.width/2,-(art.oy+cy)*s+cv.height/2);
  return cv;
}
function watchIcons(){
  iconize(document.body);
  new MutationObserver(ms=>{for(const m of ms){if(m.type==='characterData')swapText(m.target);else m.addedNodes.forEach(iconize);}}).observe(document.body,{childList:true,subtree:true,characterData:true});
}

// ── INTERFACE SURFACES: painted once, handed to the stylesheet ──
function paintInterface(){
  const set=(n,c)=>document.documentElement.style.setProperty(n,`url(${c.toDataURL()})`);
  // aged dark hide for panels
  const t=newCanvas(512,512),x=t.getContext('2d'),im=x.createImageData(512,512);
  for(let i=0;i<262144;i++){const X=i&511,Y=i>>9,v=NOISE.s(X+Y,(Y-X)*.5)*.55+NOISE.at(X*2,Y*2)*.45,k=.72+v*.62;im.data[i*4]=27*k;im.data[i*4+1]=21*k;im.data[i*4+2]=30*k;im.data[i*4+3]=255;}
  x.putImageData(im,0,0);set('--hide',t);
  // iron-and-brass frame, sliced at 26 of 96
  const F=new Brush(96,96,0,0,2);PX.reseed(5);
  const rim=(a,w,c)=>{const p=box(a,a,96-a*2,96-a*2,7);p.addPath(box(a+w,a+w,96-(a+w)*2,96-(a+w)*2,4));F.x.save();F.x.shadowColor='rgba(0,0,0,.9)';F.x.shadowBlur=5;F.x.fillStyle=c;F.x.fill(p,'evenodd');F.x.restore();
    F.line(box(a+.8,a+.8,96-a*2-1.6,96-a*2-1.6,6),light(c,.4),.9,.7);F.line(box(a+w,a+w,96-(a+w)*2,96-(a+w)*2,4),'#050308',1.2,.9);};
  rim(4,6,'#4a424c');rim(11,2,'#8d6c36');
  for(const X of[10,86])for(const Y of[10,86]){F.at(X,Y,Math.PI/4,1,()=>F.part(box(-7,-7,14,14,2),'#8d6c36',{vol:2.4}));F.part(oval(X,Y,3.6),'#c9a55a',{vol:1.4});}
  F.finish({h:96,foot:.1,round:2,ink:0,rimA:.15});set('--frame',F.c);
  // button plate, sliced at 14 of 64
  const plate=(n,c,e)=>{const b=new Brush(64,64,0,0,2);PX.reseed(9);b.part(poly([[8,2],[56,2],[62,8],[62,56],[56,62],[8,62],[2,56],[2,8]]),'#5a4a3c',{vol:2});b.part(poly([[10,5],[54,5],[59,10],[59,54],[54,59],[10,59],[5,54],[5,10]]),c,{vol:4.5,g:[0,4,0,60],c1:light(c,.12),c2:dark(c,.3)});b.line(poly([[10,5],[54,5],[59,10],[59,54],[54,59],[10,59],[5,54],[5,10]]),e,1.1,.85);b.finish({h:64,foot:.12,round:3,ink:0,rimA:.1,grain:.42});set(n,b.c);};
  plate('--plate','#3a2a24','#b08a4a');plate('--plate-hot','#5c2a20','#e0a552');plate('--plate-dim','#26202a','#6a5a58');
}
