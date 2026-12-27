"use strict";
// ═══════════════════════════════════════════════════════════════
//  SUMMIT — each New Game+ up to the fifth is a little harder, and brings something new that stays
//  2: your Shade on floor 8.  3: packs that join a long fight.  4: the lich steals a relic.  5: all of it.
//  G.rules is the climb this run was begun with, so a run already under way never changes.
// ═══════════════════════════════════════════════════════════════
const SUMMIT=5;
const climb=()=>Math.min(SUMMIT,G.ng||0); // foes stop growing here
const harder=n=>(G.rules||0)>=n;
const slope=()=>Math.max(0,Math.min(SUMMIT,G.rules||0)-1);
const relicsMax=()=>harder(4)?3:2,countWord=n=>['none','one','two','three'][n];
const NEWS={
  2:'Something waits by the stairs on floor 8. It wears your face, and what you won with.',
  3:'Foes hunt in packs. If a fight drags on, others come to join it.',
  4:"Vol'tharix steals one of your relics as his fight begins. Break a soul jar to get it back. You can wear three.",
  5:'The summit. Nothing grows harder after this.',
};
function newsHTML(){ // on the curse screen: whatever this hero has not met
  const to=(G.ng||0)+1,L=[];for(let n=Math.max(2,(G.rules||0)+1);n<=Math.min(SUMMIT,to);n++)L.push(NEWS[n]);
  return L.length?`<div class="news"><b>New this time</b>${L.map(t=>`<p>${t}</p>`).join('')}</div>`:'';
}
function setRules(){ // as a New Game+ begins
  G.rules=G.ng;G.stolen=null;G.past={h:heroNow(),cls:G.cls.id,ranged:!!G.weapon.ranged,relics:[...(G.relicsOn||[])]};
}

// ── YOUR SHADE ──
MONSTERS.shade={name:'Shade',glyph:'🎭',col:'#8f7bd8',hp:'1d1',ac:18,atk:10,dmg:'2d6',xp:1500,gold:[0,0],save:{str:7,dex:7,con:7,int:7,wis:7,cha:7},boss:true,big:true,tier:9};
const SHADE_ART={ // what each calling does with every third turn: kind, element, reach, words, what killed you
  fighter:['smash',null,2,'comes on in a whirl of steel','whirlwind'],barbarian:['smash',null,4,'leaps at you, roaring without a sound','leap'],
  rogue:['smash',null,6,'steps out of your own shadow','ambush'],ranger:['smash',null,8,'looses a rain of arrows','rain of arrows'],
  wizard:['blast','fire',8,'hurls your own fireball at you','fireball'],cleric:['blast','radiant',8,'calls down a pillar of cold light','pillar of light'],
  paladin:['blast','radiant',3,'brings down a dark smite','smite'],
};
const wields=(e,id)=>!!e.shade&&e.shade.relics.includes(id);
function placeShade(){
  if(!harder(2)||G.floor!==8||!G.past)return;
  let st=null;for(let y=0;y<MH;y++)for(let x=0;x<MW;x++)if(MAP[y][x]===T.STAIR)st={x,y};if(!st)return;
  const L=roomTiles(ROOMS[ROOMS.length-1]).sort((a,b)=>mdist({x:a[0],y:a[1]},st)-mdist({x:b[0],y:b[1]},st)||a[1]-b[1]||a[0]-b[0])[0];if(!L)return;
  spawnMonster('shade',...L);const e=ENEMIES[ENEMIES.length-1],p=G.past;
  // measured against you, as you are now
  Object.assign(e,{hp:Math.round(G.maxHp*1.2),ac:Math.max(15,Math.min(23,playerAC()-2)),atk:playerAC()-6,dmg:'2d6',xp:1500*(1+slope()*.2)|0,guardian:true,aware:false,
    shade:{h:p.h,cls:p.cls,ranged:p.ranged||p.cls==='wizard'||p.cls==='cleric',relics:p.relics.filter(id=>id!=='bell').slice(0,2)}});
  e.maxHp=e.hp;e.bonusDmg=Math.round(G.maxHp*.1)+(wields(e,'crown')?Math.min(10,Math.floor(G.gold/CROWN_PER)):0);if(wields(e,'ember'))e.resist='fire';
  e.speech=[['Your Shade','🎭','"You left me down here. Every time you climbed out, you left me down here."'],[G.name,(G.emoji||G.race.emoji),'"…That is my weapon."']];
  setTimeout(()=>msg('Someone stands by the stairs on this floor. You know the way they stand.','warn'),300);
}
function shadePlan(e){
  const d=dist(e,G),see=los(e.x,e.y,G.x,G.y),[k,el,far,word,hit]=SHADE_ART[e.shade.cls]||SHADE_ART.fighter;e.planned=(e.planned||0)+1;
  if(e.planned%3===0&&see&&d<=far)return{k,el:el||undefined,dmg:'3d8',tiles:around(G,1),word,hit};
  if(wields(e,'chain')&&see&&d>2&&d<=10)return{k:'hook'};
  if(wields(e,'satchel')&&see&&d>1&&e.planned%3===1)return{k:'bomb',at:[G.x,G.y]};
  return{k:e.shade.ranged&&d>1&&d<=8&&see?'shoot':'melee'};
}
function shadeAct(e,p,cb){ // true if this turn is dealt with here
  if(!e.shade||p.tiles)return false;
  if(wields(e,'hourglass')&&!e.glass&&e.wasHp>e.hp&&e.hp<e.maxHp*.35){
    e.glass=true;e.hp=e.wasHp;spawnText(e.x,e.y-.8,'time turns back','#9fd0ff',19);spawnParticle(e.x,e.y,'#9fd0ff',30,2);sfx('spell',{id:'teleport',at:e});msg('The Shade turns your hourglass over. Its last wounds close.','warn');
  }
  e.wasHp=e.hp;
  const twice=()=>enemyAttack(e,()=>{if(e.dead||G.hp<=0||gameOver||!(p.k==='shoot'||dist(e,G)<=1)){cb();return;}setTimeout(()=>p.k==='shoot'?loose(cb):enemyAttack(e,cb),140*RUSH);});
  const loose=then=>fireProjectile(e,{x:G.x,y:G.y},{wizard:'#ff9a3a',cleric:'#ffe08a'}[e.shade.cls]||'#d7d0c0',()=>enemyAttack(e,then));
  if(p.k==='shoot'&&dist(e,G)>1&&dist(e,G)<=8&&los(e.x,e.y,G.x,G.y)){fireProjectile(e,{x:G.x,y:G.y},{wizard:'#ff9a3a',cleric:'#ffe08a'}[e.shade.cls]||'#d7d0c0',twice);return true;}
  if(p.k==='bomb'){msg('The Shade throws one of your own bombs!','warn');fireProjectile(e,{x:p.at[0],y:p.at[1]},'#ffb04a',()=>{BOMBS.push({x:p.at[0],y:p.at[1],t:2});moveFoe(e,2,cb);});return true;}
  if(p.k==='hook'&&los(e.x,e.y,G.x,G.y)&&dist(e,G)<=10){
    chainFx(e,G);sfx('bosshorn',{id:'chain',at:e});msg('Your own chain drags you in!','warn');drag(G,e.x,e.y,1);VIS=computeFOV(G.x,G.y);updateCamera();
    setTimeout(()=>{if(G.hp<=0||gameOver)return;dist(e,G)<=1?enemyAttack(e,cb):cb();},260);return true;
  }
  let sp=wields(e,'boots')&&FIGHT.round<=1?10:foeSpeed(e);if(e.prone){e.prone=false;sp=Math.floor(sp/2);}
  if(dist(e,G)<=1)twice();else moveFoe(e,sp,()=>{if(!e.dead&&!e.prone&&dist(e,G)<=1&&G.hp>0)twice();else cb();});return true;
}
function shadeMirror(e,dmg,type){ // your first spell at it comes back, as it would for you
  if(!wields(e,'mirror')||e.mirrored||!type||type==='physical'||G.hp<=0)return dmg;
  e.mirrored=true;const back=Math.max(1,Math.min(Math.round(G.maxHp*.12),dmg));chainFx(e,G);spawnText(e.x,e.y-.8,'mirrored','#bfe6ff',18);msg(`Your own shield throws it back at you for ${back}!`,'warn');
  LAST_HIT='your own reflection';setTimeout(()=>{if(G.hp>0&&!gameOver)damagePlayer(back);},120);return Math.ceil(dmg/2);
}
function shadeFalls(e){
  if(!e.shade)return;
  const L=shuffle(Object.keys(RELICS).filter(id=>!ownsRelic(id)&&(!RELICS[id].tool||hasTool(RELICS[id].tool)))),id=L[0];flashBanner('You are the one who walks on','#c9a2e8');
  const asleep=shuffle((G.relics||[]).filter(k=>!isAwake(k)));if(!id&&asleep.length){hear('levelup');msg('The Shade comes apart, and something of yours stirs.','loot');awaken(asleep.find(k=>relic(k))||asleep[0]);return;}
  if(!id){const g=2500;G.gold+=g;msg(`The Shade comes apart. ${g} gold falls out of nothing.`,'loot');return;}
  G.relics=[...(G.relics||[]),id];if((G.relicsOn||[]).length<relicsMax())G.relicsOn=[...(G.relicsOn||[]),id];
  hear('levelup');msg(`The Shade comes apart, and leaves the ${RELICS[id].name} in your hand. ${relicAbout(id)}`,'loot');
}
const shadeNotes=(I,e)=>{if(!e.shade)return;
  if(wields(e,'mirror')&&!e.mirrored)I.notes.push('It holds your Mirror Shield: the first spell comes back.');
  if(wields(e,'hourglass')&&!e.glass)I.notes.push('It holds your hourglass.');};

// ── PACKS ── one group a fight, heard a turn before it is seen
function callPack(){
  if(!harder(3)||!FIGHT||FIGHT.pack===2||G.floor<6||G.floor>9)return;
  if(FIGHT.pack===1){FIGHT.pack=2;packArrives();return;}
  if(FIGHT.round<4||ENEMIES.some(e=>alert(e)&&e.guardian))return;
  FIGHT.pack=2;ENEMIES.forEach(e=>{e.coming=false;});
  const D=flood(G,60,{doors:true}),free=ENEMIES.filter(e=>!e.dead&&!e.aware&&!e.asleep&&!e.flees&&!e.guardian&&!e.hoard&&!e.decoy&&!e.mini&&!gone(e)&&!inView(e));
  let lead=null,bc=1e9;for(const e of free){const k=besideTile(D,e);if(k&&D.get(k).c<bc){bc=D.get(k).c;lead=e;}}if(!lead)return;
  const L=free.filter(e=>dist(e,lead)<=4).sort((a,b)=>dist(a,lead)-dist(b,lead)).slice(0,3);L.forEach(e=>{e.coming=true;});FIGHT.pack=1;
  sfx('door',{id:'stone-slide',vol:.6});flashBanner('Footsteps','#e8a05a');msg(`Footsteps. ${L.length>1?'A pack has':'Something has'} heard the fighting.`,'warn');
}
function packArrives(){
  const L=ENEMIES.filter(e=>e.coming&&!e.dead);let n=0;
  for(const e of L){
    e.coming=false;if(e.aware)continue;const D=flood(e,200),k=besideTile(D,G);if(!k)continue;const p=routeTo(D,k);
    while(p.length>5){const [x,y]=p[0];if(VIS[y]&&VIS[y][x]||enemyAt(x,y))break;const d=doorClosedAt(x,y);if(d){if(d.pz)break;d.open=true;}p.shift();e.x=e.rx=x;e.y=e.ry=y;}
    e.aware=true;e.gold=e.gold.map(v=>v*2);n++;say(e,'notice',{wait:n*.2});
  }
  if(n){VIS=computeFOV(G.x,G.y);msg(`${n>1?'They are':'It is'} here, and carrying plenty.`,'warn');}
}

// ── THE THIEF ──
function thieve(e){
  if(!harder(4)||e.robbed||!souls().length||!(G.relicsOn||[]).length)return;
  e.robbed=true;G.stolen=pick(G.relicsOn);const n=RELICS[G.stolen].name;
  chainFx(e,G);spawnText(G.x,G.y-.8,'stolen','#b77bff',20);sfx('spell',{id:'necrotic-cast',at:e});flashBanner(`He takes your ${n}`,'#b77bff');msg(`Vol'tharix closes his hand, and your ${n} is in it. Break a soul jar to get it back.`,'warn');updateSidebar();
}
function giveBack(){
  if(!G.stolen)return;const n=RELICS[G.stolen].name;G.stolen=null;spawnText(G.x,G.y-.8,n,'#9fe0d0',18);msg(`Your ${n} is yours again.`,'loot');updateSidebar();
}
// ── AT THE TOP ──
function climbed(){ // the lich is down
  G.stolen=null;if(!G.ng)return;
  try{const s=statsLoad();if((s.ngWon||0)<G.ng){s.ngWon=G.ng;localStorage.setItem('dnd_stats',JSON.stringify(s));}}catch(e){}
  if(harder(SUMMIT))award('circle');
}
function drawShade(e,D,at,x,y,o,L){ // a hole in the light, with your outline
  const p=drawFigure(D,at,x,y,{...o,white:e.flash>.45?'#e8dcff':'#1b1230'},null);drawFigure(D,at,x,y,{...o,a:.34},L);
  GLOWQ.push({x,y:y-36,r:50,col:'#7a5cff',a:.26+.08*Math.sin(torchPhase*2)});
  if(R0()<.35)PARTICLES.push({x:x+(R0()-.5)*30,y:y-R0()*62,vx:(R0()-.5)*.3,vy:-.5,life:.8,col:'#6a4fd0',r:3+R0()*3,k:'dust'});return p;
}
