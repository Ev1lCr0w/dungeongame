"use strict";
// ═══════════════════════════════════════════════════════════════
//  RELICS — what the merchant keeps back for a hero who has won before
//  Each changes how you fight. Owned for good, two worn at a time, swapped only between fights.
//  An owned relic can be awakened: the same work, done better.
//  On the hero: G.awake (awakened), G.relics (owned), G.relicsOn (worn), G.relicOffer {ng, L} (the three on sale this run).
// ═══════════════════════════════════════════════════════════════
const RELIC_COST=[1500,2500,4000],AWAKE_COST=5000,CROWN_PER=500,CROWN_MOST=20;
const RELICS={ // id: name, worth (its price, by place in RELIC_COST), what it does, tool it needs
  chain:{name:'Long Chain',worth:0,tool:'hook',about:'Your Hookshot reaches twice as far, and you strike the foe at the end of it.',more:'Your first throw each turn is free.'},
  ember:{name:'Ember Heart',worth:0,about:'Fire never harms you. Start a turn standing in it, and it mends you.',more:'Your attacks set the ground under foes alight.'},
  crown:{name:"Miser's Crown",worth:0,about:()=>`Every hit and spell does 2 more damage for each ${CROWN_PER} gold you carry, up to ${crownMost()}. Now: ${crownNow()}.`,more:'Its limit is doubled.'},
  bell:{name:'Grave Bell',worth:1,about:'Whatever you kill bursts, and hurts every foe beside it.',more:'The burst reaches two tiles.'},
  boots:{name:"Wayfarer's Boots",worth:1,about:'On the first turn of a fight you move twice as far, straight through foes, and none can strike you as you leave.',more:'And again on your second turn.'},
  satchel:{name:'Bottomless Satchel',worth:1,tool:'bombs',about:'Your bombs come back at the start of every fight, and their blasts never hurt you.',more:'In a fight they go off at once.'},
  mirror:{name:'Mirror Shield',worth:2,about:'The first spell or breath to hit you each fight does half damage, and its full force goes back at whoever sent it.',more:'And so does the second.'},
  hourglass:{name:'Drowned Hourglass',worth:2,about:'Once a floor, in a fight, take back your whole last turn and everything that followed it.',more:'It works twice a floor.'},
};
const relicAbout=id=>{const a=RELICS[id].about;return typeof a==='function'?a():a;};
const ownsRelic=id=>!!G.relics&&G.relics.includes(id);
const relic=id=>!!G.relicsOn&&G.relicsOn.includes(id)&&G.stolen!==id; // worn, and so at work

function relicOffer(){ // one of each price where he has it; the same three all run. Asked for while the day's dice are out
  if(!G.ng)return [];
  if(!G.relicOffer||G.relicOffer.ng!==G.ng){
    const L=shuffle(Object.keys(RELICS).filter(id=>!ownsRelic(id)&&(!RELICS[id].tool||hasTool(RELICS[id].tool)))),out=[];
    for(const w of [0,1,2]){const id=L.find(k=>RELICS[k].worth===w);if(id)out.push(id);}
    for(const id of L)if(out.length<3&&!out.includes(id))out.push(id);
    G.relicOffer={ng:G.ng,L:out.sort((a,b)=>RELICS[a].worth-RELICS[b].worth)};
  }
  return G.relicOffer.L;
}
const isAwake=id=>!!G.awake&&G.awake.includes(id),awake=id=>relic(id)&&isAwake(id); // awake: worn, and awakened
const relicPrice=id=>RELIC_COST[RELICS[id].worth];
function wearRelic(id,on){ // → words to say
  const L=(G.relicsOn||[]).filter(k=>k!==id),n=RELICS[id].name;
  if(on){if(L.length>=relicsMax())return '';L.push(id);}
  G.relicsOn=L;updateSidebar();saveGame();return on?`You wear the ${n}.`:`The ${n} is in your pack.`;
}

// ── WHAT THEY DO ──
const crownBonus=()=>relic('crown')?crownNow():0,crownMost=()=>CROWN_MOST*(isAwake('crown')?2:1),crownNow=()=>Math.min(crownMost(),2*Math.floor(G.gold/CROWN_PER));
const fireproof=()=>onPath('evoker')||relic('ember');
const hookReach=()=>TOOLS.hook.range*(relic('chain')?2:1);
const ghosting=()=>!!FIGHT&&!!FIGHT.ghost; // this turn you pass through foes
function relicsReady(){ // as a fight begins
  if(relic('satchel')&&hasTool('bombs'))G.bombs=Math.max(G.bombs||0,capped('trickster')?6:3);
  stepOut();
  PAST=[];markTurn();
}
function stepOut(){ // the boots: the first turn, and the second once awakened
  if(relic('boots')&&(FIGHT.round===1||FIGHT.round===2&&awake('boots'))){FIGHT.move*=2;FIGHT.ghost=true;}
}
const toolCost=id=>id==='bombs'?flaskCost():id==='hook'&&FIGHT&&awake('chain')&&!pTurn().thrown?'':TOOLS[id].cost;
function scorch(e){if(awake('ember')&&FIGHT)elementAt(e.x,e.y,'fire',0,true);} // where your blow landed
function bask(){ // a turn begins in the flames
  if(!relic('ember')||G.hp>=G.maxHp)return;const n=Math.ceil(G.maxHp*.06);G.hp=Math.min(G.maxHp,G.hp+n);spawnText(G.x,G.y,'+'+n,'#ffb04a',18);spawnParticle(G.x,G.y,'#ff9a3a',10,1.4);
}
let MIRRORED=null; // {e, n}: on its way back
function mirror(e,d,full){ // d: what is about to hurt you. full: what was sent
  if(!relic('mirror')||!FIGHT||(FIGHT.mirrored||0)>=(awake('mirror')?2:1)||!e||e.dead||d<=0)return d;
  FIGHT.mirrored=(FIGHT.mirrored||0)+1;MIRRORED={e,n:Math.max(1,Math.round(full))};return Math.max(1,Math.ceil(d/2));
}
function sendBack(){ // once the blow is over and done with
  const m=MIRRORED;MIRRORED=null;if(!m||m.e.dead||G.hp<=0||gameOver)return;
  chainFx(G,m.e);sfx('crit',{id:'shield'});spawnText(G.x,G.y-.6,'mirrored','#bfe6ff',18);msg(`Your shield throws it back at the ${m.e.name}!`.replace("the Vol'","Vol'"),'loot');damageEnemy(m.e,m.n,'arcane');
}
function toll(e){ // something of yours has died
  if(!relic('bell')||!FIGHT||e.decoy)return;
  const L=ENEMIES.filter(o=>o!==e&&!o.dead&&!gone(o)&&dist(o,e)<=(awake('bell')?2:1));if(!L.length)return;
  const d=roll('4d8')+G.level;spawnExplosion(e.x,e.y,awake('bell')?2:1,'#8dffb8');sfx('death',{id:'toll',at:e});msg(`The Grave Bell tolls for ${d}.`,'loot');L.forEach(o=>{if(!o.dead)damageEnemy(o,d,'necrotic');});
}
function strikeHooked(e){
  if(!relic('chain')||!e||e.dead||gone(e)||e.aloft||dist(e,G)>1||G.hp<=0)return;
  const d=blow()+G.level+crownBonus();G.lunge={dx:Math.sign(e.x-G.x),dy:Math.sign(e.y-G.y),t:1};strikeSound(e,false,G.weapon);msg(`${G.name} meets the ${e.name} for ${d}!`.replace("the Vol'","Vol'"),'hit');damageEnemy(e,d,'physical');
}
function standClear(){ // never come to rest inside a foe
  if(!enemyAt(G.x,G.y))return;
  for(let r=1;r<6;r++)for(let j=-r;j<=r;j++)for(let i=-r;i<=r;i++){const x=G.x+i,y=G.y+j;if(Math.max(Math.abs(i),Math.abs(j))===r&&passable(x,y)&&!enemyAt(x,y)&&!(PET&&!PET.downed&&PET.x===x&&PET.y===y)&&los(G.x,G.y,x,y)){G.x=x;G.y=y;VIS=computeFOV(x,y);updateCamera();return;}}
}

// ── THE HOURGLASS ── the last two turns are remembered as they began, the way a save is
let PAST=[]; // {round, s}
function markTurn(){
  if(!relic('hourglass')||!FIGHT||G.stunnedT>0||G.hp<=0)return;
  PAST=PAST.filter(q=>q.round!==FIGHT.round).slice(-1);PAST.push({round:FIGHT.round,s:JSON.stringify(packGame())});
}
const glassHere=()=>G.floor+'/'+(G.ng||0),glassTurns=()=>G.glassAt===glassHere()?G.glassN||1:0; // times it was turned on this floor
const glassSpent=()=>glassTurns()>=(awake('hourglass')?2:1);
function turnGlass(){
  if(busy||gameOver||!FIGHT||DLG||overlayOpen()||glassSpent()||!PAST.length)return;
  const was=PAST[0],n=glassTurns()+1;takeUp(JSON.parse(was.s));G.glassAt=glassHere();G.glassN=n;PAST=[];
  if(FIGHT)FIGHT.over=false;G.rx=G.x;G.ry=G.y;TAPPED=null;KEYFOE=null;CHAIN=null;MIRRORED=null;
  stillThere();VIS=computeFOV(G.x,G.y);enterFloor();sfx('spell',{id:'teleport'});flash(G.x,G.y,'#9fd0ff',9,1.6);flashBanner('Time turns back','#9fd0ff');msg('The sand runs upward. It is your last turn again.','magic');
  updateSidebar();refreshView();saveGame();
}

// ── AT THE MERCHANT, AND IN THE PACK ──
const relicPic=id=>`⟦${RELICS[id].name}⟧`;
const relicWords=(id,note)=>heading(relicPic(id),RELICS[id].name,`${isAwake(id)?'Awakened relic':'Relic'}${ownsRelic(id)?relic(id)?', worn':', in your pack':''}`,'#9fe0d0')+`<p>${relicAbout(id)}${isAwake(id)?` <b class="up">${RELICS[id].more}</b>`:''}${note?' '+note:''}</p>${ownsRelic(id)&&!isAwake(id)?`<p class="pk-kind">Awakened: ${RELICS[id].more}</p>`:''}`;
const BIGPIC={},relicBig=id=>BIGPIC[id]||(BIGPIC[id]=`<i class="ic2" aria-hidden="true" style="background-image:url(${iconCanvas(relicPic(id),160).toDataURL()})"></i>`);
function shopRelics(){ // he takes gold for these, whatever he takes for the rest. Those you own can be awakened
  const L=relicOffer();return [...L,...(G.relics||[]).filter(id=>!L.includes(id))].map(id=>{const own=ownsRelic(id),up=isAwake(id),c=own?AWAKE_COST:relicPrice(id),can=!up&&G.gold>=c;
    return {key:'relic'+id,attr:`data-relic="${id}"${up?' data-awake':''}`,sym:relicBig(id),name:RELICS[id].name,col:up?'#d8f6c8':'#4f8f86',cost:up?'awakened':goldTag(c),badge:own?'✓':'',can:can||up,verb:up?'':`${own?'Awaken':'Buy'} ${goldTag(c)}`,
      about:()=>relicWords(id,can||up?'':`<b class="down">${shortBy2(c)}</b>`),
      run(){if(isAwake(id)||G.gold<c)return '';G.gold-=c;sfx('buy');hear('levelup');
        if(own)return awaken(id);
        G.relics=[...(G.relics||[]),id];msg(`The ${RELICS[id].name} is yours.`,'loot');
        return (G.relicsOn||[]).length<relicsMax()?wearRelic(id,true):`It is yours. You wear ${countWord(relicsMax())} already: change them in your pack.`;}};}).concat(giftWare());
}
function awaken(id){ // → words to say
  G.awake=[...(G.awake||[]),id];updateSidebar();saveGame();msg(`The ${RELICS[id].name} awakens. ${RELICS[id].more}`,'loot');return `The ${RELICS[id].name} awakens.`;
}
const packRelics=()=>[...(G.relics||[])].sort((a,b)=>relic(b)-relic(a)); // worn first
function relicAction(id){
  if(G.stolen===id)return {note:"Vol'tharix has it. Break a soul jar to get it back."};
  if(FIGHT)return {note:'You can change relics only between fights.'};
  if(relic(id))return {label:'Take off',run(){PACK.said=wearRelic(id,false);PACK.pick=null;drawPack(true);}};
  const full=(G.relicsOn||[]).length>=relicsMax();return {label:'Wear',off:full,note:full?`You wear ${countWord(relicsMax())} already. Take one off first.`:'',run(){PACK.said=wearRelic(id,true);PACK.pick=null;drawPack(true);}};
}

// ── WHAT THEY LOOK LIKE ── in the 36 box every item is painted in
Object.assign(ITEM_ART,{
  'Long Chain':P=>{for(let i=0;i<5;i++){const p=oval(-11+i*4.6,10-i*4.6,4.6,2.7,-.78);P.line(p,'#17131a',4);P.line(p,i&1?'#8f98a4':'#b4bcc6',2.1);}P.part(curve([[7,-8],[12,-15],[16,-9],[12,-3],[11,-8]]),'#c7ced6',{vol:1.8,hi:'#fff'});P.part(oval(8,-7,2.6),GOLD,{vol:1.2});},
  'Ember Heart':P=>{P.glow(0,0,17,'#ff7a2a',.6);P.part(heartPath(1.12),'#3a1c1c',{vol:3.4});P.line(curve([[-7,-5],[-3,0],[-5,5],[0,10]],false),'#ff8a2e',2.2);P.line(curve([[5,-8],[2,-2],[7,2],[2,8]],false),'#ffb84a',1.8);P.line(curve([[-3,0],[2,-2]],false),'#ffd36b',1.5);P.glow(0,1,8,'#ffb04a',.6);},
  "Miser's Crown":P=>{P.part(poly([[-13,8],[-14,-7],[-7,0],[-4.6,-12],[0,-2],[4.6,-12],[7,0],[14,-7],[13,8]]),GOLD,{vol:2.6});P.part(box(-13.4,6,26.8,5.6,1.4),dark(GOLD,.18),{vol:1.6});for(const [x,c] of[[-8,'#c22f37'],[0,'#3fae6d'],[8,'#4b93dc']])P.part(oval(x,8.8,2.2),c,{vol:1.3,hi:'#fff'});for(const [x,y] of[[-14,-8],[-4.6,-13],[4.6,-13],[14,-8]])P.part(oval(x,y,1.9),'#f4e2a8',{vol:1,hi:'#fff'});},
  'Grave Bell':P=>{P.glow(0,2,16,'#8dffb8',.35);P.part(curve([[-12,9],[-8.6,2],[-7.4,-7],[0,-12],[7.4,-7],[8.6,2],[12,9],[0,12]]),'#4d6a62',{vol:3.2});P.part(box(-2.4,-16,4.8,4.6,1.4),'#39504a',{vol:1.2});P.part(oval(0,12,3.2),'#26352f',{vol:1.2});P.fill(oval(-3,-1,1.9,2.3),'#0e1613');P.fill(oval(3,-1,1.9,2.3),'#0e1613');P.line(poly([[-3,5],[3,5]]),'#0e1613',1.6);P.line(curve([[-10,6.6],[0,9],[10,6.6]],false),'#a9d8c2',1.2,.7);},
  "Wayfarer's Boots":P=>{bootArt(P,'#4a5f8c','#b9d0ff');for(const [x,y] of[[-13,-3],[-14,2],[-12,7]])P.line(curve([[x,y],[x+4,y-1.4],[x+8,y]],false),'#cfe0ff',1.5,.7);P.glow(0,8,14,'#9fbcff',.35);},
  'Bottomless Satchel':P=>{P.line(curve([[-9,-6],[-6,-15],[6,-15],[9,-6]],false),'#3a2416',3);P.part(curve([[-12,-6],[12,-6],[14,8],[8,13],[-8,13],[-14,8]]),'#7a4a2a',{vol:3});P.part(curve([[-12,-7],[12,-7],[10,2],[0,5.6],[-10,2]]),'#935c36',{vol:2});P.part(oval(0,3.6,2.6),GOLD,{vol:1.2});P.part(oval(-4,-10,4.6),'#2b2a33',{vol:2,hi:'#9aa'});P.part(oval(5,-10.6,4.2),'#2b2a33',{vol:2,hi:'#9aa'});P.line(curve([[5,-14],[8,-17],[11,-16]],false),'#d8c08a',1.4);P.glow(11,-16,5,'#ffb04a',.8);},
  'Mirror Shield':P=>{P.part(curve([[0,-16],[13,-11],[12,3],[0,16],[-12,3],[-13,-11]]),'#8d98a8',{vol:2.4});P.part(curve([[0,-12],[9.6,-8],[8.8,2],[0,11.6],[-8.8,2],[-9.6,-8]]),'#bfe3f2',{vol:1.6,hi:'#fff'});P.fill(poly([[-7,-7],[-2,-9.6],[-7,3]]),'#ffffff',.65);P.fill(poly([[1,-10],[4,-9],[-4,6],[-6,3.6]]),'#ffffff',.4);P.part(oval(0,-14.6,2.2),GOLD,{vol:1.2});},
  'Drowned Hourglass':P=>{P.glow(0,0,16,'#5fb0e0',.4);for(const y of[-15,12])P.part(box(-10,y,20,3.6,1.2),'#5a7f86',{vol:1.4});P.part(curve([[-7.6,-11],[7.6,-11],[6.4,-4.6],[1.4,0],[6.4,4.6],[7.6,11.6],[-7.6,11.6],[-6.4,4.6],[-1.4,0],[-6.4,-4.6]]),'#a8d8ea',{vol:1.8,a:.8});P.part(poly([[-5.2,-6.6],[5.2,-6.6],[0,-1]]),'#3f8fc4',{vol:.8});P.part(curve([[-6,11],[0,5],[6,11]]),'#3f8fc4',{vol:.8});for(const x of[-9,9])P.line(poly([[x,-12],[x,12]]),'#3f5f66',1.8);P.line(curve([[-10,13],[-13,6],[-10,0]],false),'#5a8f5a',1.8);},
});
