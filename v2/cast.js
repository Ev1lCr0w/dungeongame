"use strict";
// ═══════════════════════════════════════════════════════════════
//  CAST — who wears what: every hero, and every monster on two legs
// ═══════════════════════════════════════════════════════════════
const RACE_BODY={human:{},elf:{leg:1.05,bulk:.93},dwarf:{leg:.7,bulk:1.2,torso:.93,arm:.94,head:1.06},halfling:{leg:.68,bulk:.86,torso:.84,arm:.84,head:1.02},halforc:{leg:1.02,bulk:1.15,torso:1.03,arm:1.06},dragonborn:{leg:1.02,bulk:1.12,torso:1.03,arm:1.05,head:1.04},tiefling:{leg:1.03,bulk:.96}};
const KIND={sword:['longsword','slash','near'],flame:['flame','slash','near'],frost:['frost','slash','near'],mace:['mace','slash','near'],hammer:['hammer','slash','near'],rapier:['rapier','thrust','near'],axe:['greataxe','chop','both'],staff:['staff','staff','near'],bow:['bow','bow','bow']};
const HEROES=new Map();
function heroKey(h){return ['hero',h.race,h.cls,h.sex,h.weapon==='none'?'none':gearRoot(h.weapon),gearRoot(h.shield),gearRoot(h.armor),gearRoot(h.helm),gearRoot(h.cloak),gearRoot(h.boots)].join('|');}
function heroNow(){const e=G.equip||{};return {race:G.race.id,cls:G.cls.id,sex:G.gender==='f'?'f':'m',weapon:G.weapon.name,shield:e.shield,armor:e.armor,helm:e.helm,cloak:e.cloak,boots:e.boots};}
function heroFigure(h){ // h: {race,cls,sex,weapon,shield,armor,helm,cloak,boots}
  const key=heroKey(h);let D=HEROES.get(key);if(D)return D;
  const f=h.sex==='f',race=h.race,sk=SKIN[race]||SKIN.human,rb=RACE_BODY[race]||{},hm=race==='dragonborn'||race==='halforc'?MAT.hide:MAT.skin,B=body({...rb,bulk:(rb.bulk||1)*(f?.9:1)});
  const kind=h.weapon==='none'?null:WEAPON_ART[gearRoot(h.weapon)]||'sword',[arm,mv,grip]=kind?KIND[kind]:[null,'slash','near'],high=34.4*B.kl+20*B.kt;
  let A,cape=null,cover=null,capL=high-4;
  switch(h.cls){
    case 'barbarian':{const hd='#6e4a30';A={...LEGS.soft('#5f4a36','#5d4029',{fur:'#7d6248',wrap:1,patch:1}),...ARMSET.bare(sk,hd,{mat:hm,band:'#b98a3a',ink:f?null:'#3b4f74'}),torso:BODYART.bare(sk,{mat:hm,f:f?'#6e4a30':null,strap:f?null:'#3b2416',kilt:hd,ink:f?null:'#3b4f74'}),neck:P=>{neckOf(sk,hm)(P);furRing(P,[[-7.6,1,-.5,6.6],[7,0,.5,6],[-5.4,1.6,-.3,7],[5,1.4,.3,6.4],[-3,2.4,-.1,7],[3,2.4,.15,6.2],[0,3,0,6.6]],'#7d6248',2.2);},shoulder:furCap('#7d6248')};break;}
    case 'rogue':A={...LEGS.soft('#474b55','#563c2c',{cuff:'#6d4c36',buckle:'#a9aeb4'}),...ARMSET.soft('#48534f','#66482f','#46342a',{glove:1,stud:'#a9aeb4'}),torso:BODYART.jerkin('#586459',{sash:'#6e4b32',shirt:'#3a4441',gold:'#a9aeb4'}),neck:neckOf(sk,hm,'#2c3d34'),shoulder:leatherCap('#604a36',{t:'#a9aeb4'})};cape=['#34503f',{x1:7}];cover='hood';break;
    case 'ranger':A={...LEGS.soft('#544a35','#5f4028',{cuff:'#7a5636',wrap:1}),...ARMSET.soft('#48643c','#66452a','#6b4a2e',{glove:1,stud:'#c9a24a'}),torso:BODYART.jerkin('#6a5432',{shirt:'#48643c',sash:'#4f3421'}),neck:neckOf(sk,hm,'#3f5f36'),shoulder:leatherCap('#6b4a2c'),
      pack:P=>{P.at(-1,-2,-.42,1,()=>{P.part(S_.blob([-3.4,-8],[3,-8.4],[3.2,12],[0,14],[-3.2,12]),'#6b4329',MAT.leather,{r:2,sh:1.4});P.part(S_.tube(1.2,[-3.4,-6],[0,-5],[3.2,-6.4]),'#c9a24a',MAT.gold,{r:.6,sh:.4});P.part(S_.tube(1,[-3.2,6],[0,7],[3.2,5.8]),'#3f2718',MAT.leather,{r:.5,sh:.3});for(let i=0;i<4;i++){const x=-2.2+i*1.5,y=-9-(i%2)*1.6;P.part(S_.tube(.5,[x,-7],[x,y-5]),'#c9b48a',MAT.wood,{r:.4,sh:.3});P.part(S_.poly([x-1.2,y-6.6],[x,y-4.6],[x+1.2,y-6.6],[x+1,y-1.8],[x,y-1],[x-1,y-1.8]),i&1?'#d8d2c0':'#b8473a',MAT.cloth,{r:.4,sh:.3});}});}};cape=['#3b5c33',{}];cover='hood';break;
    case 'wizard':A={...LEGS.soft('#26365f','#4f3524',{}),...ARMSET.robe('#35539a','#c9b06a',sk,{mat:hm}),torso:BODYART.robe('#35539a','#c9b06a',{inner:'#d8cdb4',belt:'#7a5330',gem:'#7fd0ff',book:'#7a2f2a'}),robe:robeSkirt('#304c8c','#c9b06a'),neck:neckOf(sk,hm)};cover='hat';break;
    case 'cleric':A={...LEGS.soft('#8d8168','#6b4a2e',{}),...ARMSET.robe('#d9cdb2','#c0922f',sk,{mat:hm}),torso:BODYART.robe('#d9cdb2','#c0922f',{stole:'#a3322f',belt:'#7a5330',inner:'#f2ead6',book:'#54321f'}),robe:robeSkirt('#cfc2a4','#c0922f',{front:'#a3322f'}),neck:neckOf(sk,hm,'#e6dcc2'),shoulder:null};cover='coif';break;
    case 'paladin':A={...LEGS.plate('#c3cad4','#d9ae4c'),...ARMSET.plate('#c3cad4','#d9ae4c','#6a5a78'),torso:BODYART.plate('#c3cad4','#d9ae4c',{tab:'#4d3a86',sun:1,long:1}),neck:gorget('#c3cad4','#d9ae4c',sk),shoulder:pauldron('#c9cfd8','#e0b858')};cape=['#4d3a86',{trim:'#d9ae4c'}];cover='wing';break;
    default:A={...LEGS.plate('#99a5b4','#cfa046'),...ARMSET.plate('#99a5b4','#cfa046','#5b4636'),torso:BODYART.plate('#99a5b4','#cfa046'),neck:gorget('#99a5b4','#cfa046',sk),shoulder:pauldron('#99a5b4','#cfa046')};cape=['#93262b',{trim:'#c09040'}];
  }
  // found armor goes on over the class's own
  const ar=gearRoot(h.armor);
  if(ar==='Chain Shirt'){A.torso=BODYART.mail('#98a3ad');A.upper=ARMSET.soft('#98a3ad',null,sk,{mat:MAT.iron,mail:1}).upper;if(!A.robe)A.shoulder=leatherCap('#7d858f',{m:MAT.steel,t:'#d6b25c'});}
  if(ar==='Dragon Scale Mail'){A.torso=BODYART.scale('#a8391f');A.shoulder=(P,far)=>P.at(0,0,0,far?.82:.96,()=>{const c=farTone('#a8391f',far,.2);for(let i=2;i>=0;i--)for(let k=-1;k<=1;k++)P.part(S_.blob([k*3.4-2.6,i*2.4-4],[k*3.4+2.6,i*2.4-4],[k*3.4+2,i*2.4],[k*3.4,i*2.4+2.6],[k*3.4-2,i*2.4]),mix(c,'#ff9a4a',.1+i*.05),MAT.steel,{r:1.4,sh:.8});horn(P,[[-1,-4,1.6],[-3.4,-8,1.2],[-7,-10,.2]],'#e0cf9f');});}
  if(ar==='Troll Hide'){A.torso=BODYART.hide('#5d7343');A.shoulder=furCap('#4a5a34');}
  const cl=gearRoot(h.cloak);if(cl)cape=['#4c2a62',{torn:1,trim:'#a06ac0'}];if(cape)A.cape=capeArt(cape[0],capL,cape[1]);
  const bt=gearRoot(h.boots);if(bt){const c=bt==='Elven Boots'?'#3f8a5c':'#8a5a33',q=LEGS.soft('#4b4038',c,{cuff:bt==='Elven Boots'?'#c9d6a4':'#b98a5a',buckle:'#d9b04e'});A.foot=q.foot;if(!A.robe&&!/fighter|paladin/.test(h.cls))A.shin=LEGS.soft(h.cls==='rogue'?'#34363d':h.cls==='ranger'?'#544a35':'#5f4a36',c,{cuff:bt==='Elven Boots'?'#c9d6a4':'#b98a5a',buckle:'#d9b04e'}).shin;}
  if(race==='tiefling')A.tail=P=>{P.part(S_.limb([0,0,1.9],[-7,6,1.6],[-9,14,1.2],[-15,18,.9],[-20,14,.6]),sk,MAT.skin,{r:1.5,sh:1});P.part(S_.poly([-19,15.4],[-25.6,14],[-21.6,8.6]),dark(sk,.3),MAT.skin,{r:.9,sh:.4});};
  const sh=gearRoot(h.shield),shArt=sh==='Tower Shield'?towerShield:sh?roundShield:null,back=shArt&&grip!=='near';
  if(back){const q=A.pack;A.pack=P=>{q&&q(P);P.at(1,3,-.12,.9,()=>shArt(P));};}
  const helm=gearRoot(h.helm),drag=race==='dragonborn';
  A.head=P=>{
    if(helm){heroFace(P,race,f,'hair');P.at(drag?-.6:0,drag?-.4:0,0,drag?1.05:1,()=>helm==='Dragonbone Helm'?COVER.dragonbone(P):COVER.iron(P));return;}
    if(cover==='hood'||cover==='coif'){const c={rogue:'#33473d',ranger:'#46683a',cleric:'#e6dcc2'}[h.cls];COVER.hoodBack(P,c);heroFace(P,race,f,drag?null:'hair');if(!drag)COVER.hood(P,c,cover==='coif'?'#c0922f':null);
      if(h.cls==='rogue'&&!drag){P.part(S_.blob([-4,2],[1,2.6],[5.8,1.4],[6.2,3.4],[4.6,7],[2,8.8],[-1.6,7.4],[-4.2,4.4]),'#26302c',MAT.cloth,{r:1.8,sh:.7});P.carve(grooves(.6,[[[-2.6,3.6],[1.6,4.4],[5.2,3.2]],[[-1.6,5.8],[1.6,6.4],[4.4,5.4]]]),.5);}
      if(h.cls==='ranger'){P.part(S_.limb([-5,-8,.6],[-10,-13,1.5],[-16,-14.6,.3]),'#c4593a',MAT.hair,{r:.9,sh:.7});P.carve(S_.tube(.3,[-5,-8],[-10,-13],[-15.6,-14.4]),.5);}return;}
    if(cover==='hat'){if(race==='human'&&!f){const g='#cfc8ba';face(P,{skin:sk,hair:g,eye:'#4a7590',beard:'long',nose:1.1});hairLocks(P,g,[[1.8,[-4.6,-3],[-6.6,1],[-6.4,6],[-5.4,10]],[1.6,[-3,-3.6],[-4.6,0],[-4.6,4],[-4.4,7]],[2,[-2.6,4.6],[-3,9],[-1.8,14],[-.4,17]],[2,[4.8,4.8],[5.2,9],[4,14],[2.4,17]],[2.4,[1,6.6],[.8,11],[1.2,16],[1.6,22]]]);P.part(S_.blob([-.4,5.4],[1.2,3.6],[3.4,3.2],[5.6,3.8],[6.4,6.8],[4.6,5.4],[3.4,5],[1.6,5.6]),light(g,.2),MAT.hair,{r:.9,sh:.6});}else heroFace(P,race,f,race==='elf'||f?null:'hair');COVER.hat(P,'#304c8c','#c9b06a');return;}
    heroFace(P,race,f);if(cover==='wing'&&!drag){COVER.circlet(P,'#d9ae4c');COVER.wing(P);}
    if(h.cls==='barbarian'&&!drag){P.tint(S_.blob([-2.4,-2.2],[1,-1.6],[2.6,.4],[.6,1.4],[-2.6,.4]),'#a3262a',.55,.3);P.tint(S_.poly([-1.6,1.6],[-.6,1.6],[-.2,5],[-1.2,4.6]),'#a3262a',.5,.2);P.tint(S_.oval(5.2,-.4,1,1),'#a3262a',.45,.4);}
  };
  const small=race==='halfling'?.84:race==='dwarf'?.92:1;
  D=person({key,B,A,M:MOVE[mv],grip,capeL:capL,joint:h.cls==='barbarian'?.35:.6,weapon:arm?P=>P.at(0,0,0,small,()=>ARMS[arm](P)):null,shield:shArt&&!back?P=>P.at(0,0,0,small,()=>shArt(P)):null});
  HEROES.set(key,D);if(HEROES.size>60)HEROES.delete(HEROES.keys().next().value);return D;
}
const HEROPOSE={i0:0};
function bakeHero(h,pose='i0',s){return stillOf(heroFigure(h),undefined,'rest',s);}

// ── MONSTERS ON TWO LEGS ──
const own=(k,fn)=>(P,...a)=>P.at(0,0,0,Array.isArray(k)?k.map(v=>1/v):1/k,()=>fn(P,...a));
const skelTorso=P=>{const c='#dacdac',rag='#5b2027';
    // pelvis
    P.part(S_.blob([-6.4,-3],[-3.4,-4],[-.6,-1.6],[.6,-1.6],[3,-3.8],[6,-2.8],[5.2,1],[2.4,2.6],[.8,4.4],[-1,4.2],[-3,2.6],[-5.8,1]),c,MAT.bone,{r:1.9,sh:1.6});P.hollow(S_.oval(-2.9,.9,1.3,1.1),.9,.35);P.hollow(S_.oval(3,.9,1.1,1),.9,.35);
    // dark behind the ribs, far ribs, spine
    P.part(S_.blob([-6.6,-17],[6,-18],[6.8,-11],[4,-6.4],[-4,-6.4],[-7,-11]),'#15101a',MAT.wool,{r:3,sh:0,edge:0});
    for(let i=0;i<5;i++){const y=-16.6+i*2.3,w=6.6-i*.35;P.part(S_.tube(.95,[1,y-.8],[-w*.6,y-2],[-w,y+.2]),dark(c,.5),MAT.bone,{r:.6,sh:.4});P.part(S_.tube(.95,[1,y-.8],[w*.6,y-2],[w*.9,y]),dark(c,.55),MAT.bone,{r:.6,sh:.4});}
    for(let i=0;i<8;i++){const y=-1.6-i*2.3;P.part(S_.blob([-1.7,y-.9],[1.9,y-.9],[2.2,y+.7],[.2,y+1.2],[-2,y+.7]),i>2?dark(c,.3):c,MAT.bone,{r:.9,sh:.7,edge:.8});}
    // near ribs, hooped round to the breastbone
    for(let i=0;i<6;i++){const y=-17.6+i*2.25,w=8-Math.abs(i-2)*.5,d=1.8+i*.45,e=i>4;
      P.part(S_.tube(1.35,[-w*.72,y-1.2],[-w,y+.9],[-w*.72,y+d+.6],[-w*.2,y+d+.9],...(e?[]:[[2.2,y+d-.6]])),light(c,.04),MAT.bone,{r:.8,sh:1.1,edge:.7});
      if(i!==3)P.part(S_.tube(1.25,[w*.72,y-1.6],[w*.88,y+.6],[w*.7,y+d-.2],...(e?[]:[[3.6,y+d-.5]])),mix(c,'#6d6a78',.2),MAT.bone,{r:.75,sh:1,edge:.7});}
    P.part(S_.blob([1.4,-18],[4.4,-18.2],[4,-12],[3.4,-7.6],[2.2,-7.6],[1.8,-12]),c,MAT.bone,{r:1.1,sh:.8});for(let i=0;i<4;i++)P.carve(S_.tube(.4,[1.4,-15.6+i*2.2],[4.4,-15.8+i*2.2]),.5);
    P.part(S_.limb([2.6,-18.2,.8],[-3,-19.6,.85],[-8,-18.8,.9]),c,MAT.bone,{r:.8,sh:.9});P.part(S_.limb([3.4,-18.4,.8],[7.6,-19,.85]),c,MAT.bone,{r:.8,sh:.9});
    // rotted belt and tabard
    P.part(S_.poly([-4.6,-1],[4.4,-1],[5,7],[3.8,5.6],[3.2,12],[1.8,8.4],[.8,13.6],[-.6,9],[-1.8,11.6],[-2.8,6.4],[-4.4,8.4]),rag,MAT.wool,{r:1.4,c2:dark(rag,.45),sh:1.5});P.carve(S_.tube(1.2,[-1.6,0],[-1.2,8]),.8);P.carve(S_.tube(1.1,[2,0],[2.2,9]),.8);P.hollow(S_.oval(.4,5,.9,1.3),.9,.25);
    P.part(S_.blob([-6.6,-3],[0,-1.7],[6.2,-3],[6.4,-.9],[0,.6],[-6.8,-.8]),'#3f2a1c',MAT.leather,{r:.9,sh:1});P.part(S_.box(.6,-2.4,3.2,3,.6),'#7a6140',MAT.iron,{r:.7,sh:.5});P.hollow(S_.box(1.5,-1.6,1.4,1.4,.3),.8,.2);
    P.part(S_.limb([5.4,-.4,.4],[7.4,2.6,.5],[6.6,6.4,.4]),'#3f2a1c',MAT.leather,{r:.5});
};
const bruteTorso=(sk,o={})=>P=>{const lt='#4c3423',ir='#6d7178';
    // hide skirt under a broad belt
    P.part(S_.poly([-10,-2],[9.6,-2],[11,6],[9,5.4],[8,10],[5.6,7],[3.6,12],[1.6,8.8],[-1,14],[-3,9],[-5.6,12],[-7,7.6],[-9.6,9.6],[-10.8,4]),'#5b3b26',MAT.hide,{r:2,c2:'#2c1c14',sh:2});for(const x of[-6.6,-2,2.6,6.6])P.carve(S_.tube(1.2,[x,0],[x*1.05,9]),.8);
    // trunk
    P.part(S_.blob([-9.4,-1],[0,1],[9.2,-1.2],[10.2,-9],[12,-17],[9.6,-23.4],[1,-25.4],[-9,-23.4],[-13,-17.6],[-10.6,-9]),sk,MAT.hide,{r:6,sh:2});
    P.part(S_.blob([-7.6,-2.4],[-1,-.6],[6.8,-2.4],[7.6,-7],[3,-10],[-4,-10],[-8.2,-7]),light(sk,.08),MAT.hide,{r:4.4,sh:0,edge:.12}); // belly
    P.part(S_.blob([-11.4,-18.4],[-6,-21.4],[.6,-20.6],[2.4,-15],[-.6,-10.6],[-6.4,-9.8],[-11,-12.6]),light(sk,.05),MAT.hide,{r:4,sh:1.4,sk:.55,edge:.3});
    P.part(S_.blob([3.6,-20.6],[8.2,-21.2],[11.2,-17.6],[10,-12],[6,-10.4],[3.2,-14]),light(sk,.02),MAT.hide,{r:3.4,sh:1.3,sk:.55,edge:.3});
    P.carve(S_.tube(.7,[2.2,-9.6],[2,-1.8]),.7);for(const y of[-7.6,-4.8])P.carve(S_.tube(.6,[-4.6,y+.4],[-1,y+1],[2,y],[5.4,y+.6]),.42);P.tint(S_.oval(-6.4,-12,1,.8),mix(sk,'#5a3a2c',.7),.6,.3);P.tint(S_.oval(7.6,-12.4,.8,.7),mix(sk,'#5a3a2c',.7),.6,.3);
    for(const [x,y,l] of[[-8.6,-15.6,5],[-7.6,-13.8,5]]){P.carve(S_.tube(.5,[x,y],[x+l,y+2]),.5,{ao:.3});P.tint(S_.tube(.7,[x,y],[x+l,y+2]),'#a5a874',.45,.15);}
    if(!o.belly&&!o.bare)P.tint(S_.poly([4.4,-19],[6.2,-19],[7.4,-6],[6,-6.6]),'#8c1f1f',.42,.4);
    if(o.belly){P.part(S_.blob([-9.4,-3],[-1,1.4],[9,-3],[10.4,-9],[4,-14],[-5,-13.6],[-10.6,-9]),light(sk,.1),MAT.hide,{r:5.4,sh:.8,edge:.2});P.hollow(S_.oval(2.4,-6,.9,1.4),.7,.4);P.carve(S_.tube(.6,[-7.6,-12],[0,-14.6],[8.4,-12.6]),.4);}
    if(!o.belly&&!o.bare){
    P.part(S_.blob([-10.6,-22],[-7.6,-23],[2.6,-11.6],[8.6,-3.4],[6.2,-2],[-.4,-9]),lt,MAT.leather,{r:1.1,sh:1.3});P.carve(S_.tube(.35,[-9.2,-21.8],[1,-10.8],[7.2,-3]),.4);
    P.part(S_.oval(-.2,-11.6,3.5,3.6),ir,MAT.iron,{r:1.8,sh:1.1});P.part(S_.oval(-.2,-11.6,1.7,1.8),light(ir,.15),MAT.iron,{r:1.5,sh:.5});for(let i=0;i<6;i++){const a=i*1.047;P.part(S_.oval(-.2+Math.cos(a)*2.6,-11.6+Math.sin(a)*2.7,.42),'#a4a9ae',MAT.iron,{r:.4,sh:.2});}
    }
    P.part(S_.blob([-10,-4],[0,-2],[9.6,-4.2],[10,-.2],[0,2],[-10.4,0]),lt,MAT.leather,{r:1.5,sh:1.5});for(const y of[-3,.2])P.carve(S_.tube(.35,[-9.8,y],[0,y+1.7],[9.6,y-.2]),.4);
    P.part(S_.blob([-1.6,-4],[2,-5],[5.6,-4],[5.2,.6],[2,3.6],[-1.2,.8]),'#a99a72',MAT.bone,{r:1.7,sh:1});P.hollow(S_.oval(.7,-1.8,1,.9),.95,.3);P.hollow(S_.oval(3.5,-1.8,.9,.9),.95,.3);P.hollow(S_.poly([1.7,.4],[2.2,-.8],[2.7,.4]),.9,.2);
    for(const x of[-7.6,-4.4,7.4])rivet(P,x,-1.9+Math.abs(x)*-.05,'#8d9198',.8);
    P.part(S_.blob([-9.6,-.4],[-6.8,-.2],[-6.6,4.4],[-8.4,5.6],[-10.2,4]),'#5a3d28',MAT.leather,{r:1.3,sh:1});
};
const TWOLEG={
  skeleton(){const c='#dacdac',cf=f=>f?mix(c,'#4e4a56',.38):c,B=body({leg:.96,hunch:.07});
    const A={foot:(P,f)=>{const q=cf(f);P.part(S_.blob([-3,-1],[-.6,-2],[1.8,-.4],[3,2],[-1.6,3.2],[-3.6,2.6]),q,MAT.bone,{r:1.4,sh:1});for(let i=0;i<3;i++)P.part(S_.limb([1.2,.6+i*.85,.72],[4.4,1.3+i*.8,.6],[7.4-i*.7,2.5+i*.35,.5]),q,MAT.bone,{r:.6,sh:.5,edge:.8});},
      thigh:(P,L,f)=>boneOf(P,L,1.8,cf(f)),shin:(P,L,f)=>{boneOf(P,L,1.55,cf(f),{two:1});P.part(S_.oval(.9,-.4,1.9,2.1),light(cf(f),.06),MAT.bone,{r:1.5,sh:.8});},upper:(P,L,f)=>boneOf(P,L,1.45,cf(f)),fore:(P,L,f)=>{boneOf(P,L,1.15,cf(f),{two:1});P.part(S_.oval(0,0,1.8),light(cf(f),.05),MAT.bone,{r:1.3,sh:.8});},grip:P=>boneHand(P,light(c,.05)),palm:(P,f)=>openHand(P,cf(f),MAT.bone,{claw:c}),
      torso:skelTorso,neck:P=>{for(let i=0;i<3;i++)P.part(S_.blob([-1.6,1-i*2],[1.8,.8-i*2],[2,2.2-i*2],[-1.8,2.4-i*2]),c,MAT.bone,{r:.8,sh:.7,edge:.8});},head:P=>skullHead(P,'#e6d9b6','#7fd8ff'),cape:capeArt('#3a2430',42,{torn:1,m:MAT.wool,x1:6,w:15,holes:[[-6,24,1.7],[-9,32,1.3]]}),
      shoulder:P=>{const i='#6c645e';
    P.part(S_.blob([-5.2,1],[0,-.6],[5,1],[4.8,4.4],[2.6,3.8],[1,5.6],[-1.6,4.4],[-4.8,5]),i,MAT.iron,{r:1.6,sh:1.3});P.part(S_.blob([-5.8,.6],[-4.6,-3.6],[-.4,-5.4],[4.4,-3.8],[5.8,.4],[2.8,2.2],[-2.8,2.4]),light(i,.08),MAT.iron,{r:3,sh:1.3});
    P.part(S_.tube(1,[-5.6,1],[-2.8,2.5],[2.8,2.3],[5.6,.7]),'#86694a',MAT.iron,{r:.6,sh:.5});P.tint(S_.oval(2,-2,2.4,2),RUST,.7,1);P.tint(S_.oval(-3.4,1.4,2,1.4),RUST,.6,.8);P.carve(S_.tube(.6,[-2.4,-4.6],[-1.4,-2.4],[-2.2,-1]),.9,{ao:.9});P.part(S_.poly([-.9,-4.6],[.2,-9],[1.3,-4.7]),'#7b736c',MAT.iron,{r:.7,sh:.6});}};
    return person({key:'skeleton',B:{...B,head:[.6,-6.6]},A,M:MOVE.slash,weapon:ARMS.oldsword,shield:P=>roundShield(P,1),bareFar:1,capeL:42,joint:.8,light:{rim:'#8fb8e0'}});},
  orc(){const sk='#66803f',kb=1.34,kt=1.05,fur='#5a4636',ir='#6d7178',B={...body({leg:.93,bulk:kb,torso:kt,arm:1.24,hunch:.1}),neck:[5,-22.4],head:[3.6,-4.8],hs:1.02,sh:[[-12.4,-20.2],[10.4,-21]]};
    const L=LEGS.soft('#574437','#5d422e',{fur,knee:ir,kneeM:MAT.iron,wrap:1,toe:ir}),R=ARMSET.bare(sk,'#4b3122',{mat:MAT.hide,hand:1.05});
    const A={...L,...R,torso:own([kb,kt],bruteTorso(sk)),neck:own(kb,P=>{P.part(S_.limb([-3,3,5.4],[2.4,-2.4,4.8]),mix(sk,'#2c3a30',.35),MAT.hide,{r:3.6});furRing(P,[[-16,2.4,-.5,7],[8,1.6,.5,6],[-13,.8,-.35,7.4],[5.4,2,.3,6.4],[-10,.2,-.2,7],[2.6,2.8,.1,6],[-7,.6,-.1,6.4],[-4,1.6,0,6],[-.8,2.6,.05,5.6]],fur,2.7);}),head:P=>orcHead(P,light(sk,.04)),
      shoulder:own(kb,(P,far)=>{if(far){P.at(0,0,.1,.9,()=>{P.part(S_.blob([-5,1.6],[-4,-3.6],[1,-5.4],[5.6,-2.6],[6,2.4],[1,4]),dark(ir,.15),MAT.iron,{r:2.8,sh:1.3});P.part(S_.tube(1,[-4.8,1.8],[1,3.8],[5.8,2.2]),'#8b7a58',MAT.iron,{r:.6,sh:.4});});return;}
        P.part(S_.blob([-6.4,2.4],[0,.6],[6.2,2.2],[6,6.4],[0,8],[-6,6.6]),dark(ir,.12),MAT.iron,{r:2,sh:1.6});P.part(S_.blob([-7,2],[-5.8,-3.6],[-.6,-6],[5.2,-4.2],[7,1.4],[3.4,3.6],[-3.4,3.8]),ir,MAT.iron,{r:3.6,sh:1.5});P.part(S_.tube(1.2,[-6.8,2.2],[-3.4,3.9],[3.4,3.7],[6.8,1.6]),'#8b7a58',MAT.iron,{r:.7,sh:.6});
        for(const [x,y,a] of[[-4.2,-3,-.5],[.2,-4.6,0],[4.2,-3,.45]])P.at(x,y,a,1,()=>P.part(S_.poly([-1.3,.8],[0,-6],[1.3,.8]),'#9aa0a6',MAT.iron,{r:.9,sh:1}));P.tint(S_.oval(-3,1,2.6,1.6),RUST,.55,1);P.tint(S_.oval(3,-1.4,2,1.6),RUST,.4,1);P.carve(S_.tube(.5,[-1,-3],[1.6,-.6]),.7);})};
    return person({key:'orc',B,A,M:MOVE.chop,grip:'both',weapon:ARMS.greataxe,joint:.3,light:{h:72}});},
};
const FIGS=new Map();
function creatureFigure(id,o={}){
  if(id==='risen')return heroFigure(o.look);
  if(id==='shade')return heroFigure(o.h||{race:'human',cls:'fighter',sex:'m',weapon:'Longsword'});
  if(/dragon$/.test(id)&&id!=='dragon')id='dragon';const k=id+(o.breath||'')+(o.phase||'')+(o.down?'d':'');let D=FIGS.get(k);if(D)return D;
  const fn=TWOLEG[id]||(typeof WILD!=='undefined'&&WILD[id]);if(!fn)return null;D=fn(o);FIGS.set(k,D);return D;
}
