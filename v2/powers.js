"use strict";
// ═══════════════════════════════════════════════════════════════
//  PATHS AND POWERS — who a hero becomes: a path at 3, powers at 6, 10 and 13, a finisher at 16
// ═══════════════════════════════════════════════════════════════
const PATHS={
  fighter:[['champion','Champion','⚔','You land critical hits more often, and each turn the first one gives you another strike.','Critical hits come more often still, and hit for two more weapon dice.'],
    ['battlemaster','Battle Master','🤜','Your first hit each turn trips the target. Those too big to trip take 2d8 more instead.','You trip anything, and every trip deals 3d8 more.']],
  barbarian:[['berserker','Berserker','🪓','While raging, you swing once more each turn.','While raging, you swing twice more each turn.'],
    ['titan','Titan','💪','You can shove anything, even dragons, and twice as far. Slams hurt far more.','Shoved foes are knocked flat, and slams hit three times as hard.']],
  rogue:[['assassin','Assassin','🗡','Your blows on foes that have not seen you are always critical.','So are your blows from the shadows, after Cunning Action.'],
    ['trickster','Trickster','💣','Flasks and bombs cost only a bonus action.','Your flasks and bombs do double damage, and you carry three more bombs a floor.']],
  ranger:[['hunter','Hunter','🏹','Your arrows hit harder as you grow, and fly on through to strike the next foe behind.','They strike every foe in line, and you loose one more each turn.'],
    ['beastmaster','Beast Master','🐺','A wolf joins you. It grows as you do, and gets back up after each fight.','Your wolf attacks twice.']],
  wizard:[['evoker','Evoker','🔥','Your spells hit harder as you grow, your blasts reach one tile further, and fire never harms you.','That extra force triples, and blasts cost one slot less.'],
    ['abjurer','Abjurer','🛡','Casting a spell raises a shield that soaks up damage.','The shield is twice as strong.']],
  cleric:[['light','Light','☀','Your radiant spells set foes burning, and what burns cannot heal.','They burn twice as hot.'],
    ['war','War','🔨i','After you cast a spell, you can strike as a bonus action for 4d8 more, guided by your wisdom. Half of that mends you.','That strike deals 4d8 more radiant damage.']],
  paladin:[['vengeance','Vengeance','⚡','Once a turn you can charge a foe from across the room. Every blow deals 2d8 more.','Your charge deals 5d8 more and knocks foes flat.'],
    ['devotion','Devotion','✨','Foes beside you hit a quarter softer.','Foes within three tiles hit half as hard.']],
};
const POWER_AT=[6,10,13,19,22],PATH_AT=3,CAP_AT=16;
const onPath=id=>Object.values(G.path||{}).includes(id);
const capped=id=>{for(const c in G.path||{})if(G.path[c]===id)return classLevel(c)>=CAP_AT;return false;};
const pw=n=>!!G.powers&&G.powers.includes(n);
const usesLeft=n=>(SPELLS[n].limit||0)-((G.used||{})[n]||0);
const pTurn=()=>G.turnT||(G.turnT={}),pFx=()=>G.fx||(G.fx={});
const wMod=(w=G.weapon)=>onPath('war')?Math.max(mod(G.stats[w.abil]),mod(G.stats.wis)):mod(G.stats[w.abil]);
const blow=()=>{const w=G.weapon;return roll(w.dmg)+wMod()+(G.weaponAtk||0)+(w.bonus?roll(w.bonus):0)+(G.raging?3:0)+(G.featBrute?2:0);};
const nearFoes=n=>ENEMIES.filter(e=>!e.dead&&!gone(e)&&inView(e)&&dist(e,G)<=n);
const allSpells=()=>[...(G.spells||[]),...(G.powers||[]).filter(n=>SPELLS[n])];
const spellCost=n=>Math.max(0,SPELLS[n].cost-(SPELLS[n].aoe&&SPELLS[n].cost&&capped('evoker')?1:0));
const reachOf=sp=>sp.aoe?sp.aoe+(onPath('evoker')?1:0):0;
const saves=(e,ab)=>rollSave(e,ab,spellDC(G));

// a leap or a step through the air: open floor you can see, and never past a puzzle
function landing(t){
  if(!passable(t.x,t.y)||MAP[t.y][t.x]!==T.FLOOR||enemyAt(t.x,t.y)||(PET&&!PET.downed&&PET.x===t.x&&PET.y===t.y)||(t.x===G.x&&t.y===G.y))return 'It needs open floor';
  let r=roomOf(t.x,t.y);if(!r||r.kind==='risen')r=roomOf(G.x,G.y);return r&&!r.solved&&r.kind!=='risen'?'Something about this room prevents it':'';
}
function moveTo(t){
  spawnParticle(G.x,G.y,'#c8b8ff',14,1.6);G.x=t.x;G.y=t.y;G.rx=t.x;G.ry=t.y;spawnParticle(G.x,G.y,'#c8b8ff',14,1.6);
  VIS=computeFOV(G.x,G.y);updateCamera();const it=ITEMS_ON.find(i=>i.x===G.x&&i.y===G.y);if(it)pickup(it);
}
const setFx=(k,n,label,col)=>{pFx()[k]=n;addCond(label,col);};
const FX_LABEL={haste:'Hasted',spirits:'Spirits',sanct:'Sanctuary',faith:'Shield of Faith',banner:'Banner'};

const POWERS={ // class → name → [icon, what it does]. Those that are also in SPELLS are used, the rest simply work
  fighter:{'Parry':['🛡','Once a turn, when a foe beside you misses, you strike back.'],'Whirlwind':['💨'],'Shield Wall':['🛡','If you end your turn without moving, every hit on you is a quarter softer.'],'Precise Strike':['🎯','Your first strike each turn has advantage.'],'Unbroken':['💖','Once a floor, a killing blow leaves you standing with a quarter of your health.']},
  barbarian:{'Leap':['🥾'],'Cleave':['🪓','Once a turn, a kill gives you another strike.'],'Roar':['🔊'],'Thick Hide':['🦺','Every hit on you does a little less, and less still as you grow.'],'Blood Fury':['🩸','The more you are hurt, the harder you hit.']},
  rogue:{'Poisoned Blade':['🟢','Your hits poison for three turns.'],'Shadowstep':['💨'],'Lay Trap':['🪤'],'Twin Strike':['🗡','You strike twice with each attack. Only the first can be a Sneak Attack.'],'Slippery':['🏃','Foes get no free hits as you leave, and one blow in six misses you.']},
  ranger:{'Pinning Shot':['📌'],'Fire Arrows':['🔥','Your arrows burn for 1d8 more, and light any oil they land in.'],'Rain of Arrows':['🌧'],'Eagle Eye':['🌟','Your shots have advantage at four tiles or more.'],'Snare':['⛓']},
  wizard:{'Frost Nova':['❄i'],'Chain Lightning':['⚡'],'Misty Step':['💨'],'Wall of Fire':['🧱'],'Haste':['⏳']},
  cleric:{'Spirit Guardians':['👻'],'Flame Strike':['🕯'],'Sanctuary':['🛡'],'Hold Foe':['⛓'],'Life Ward':['💖']},
  paladin:{'Thunder Smite':['🔨i','Your smites knock foes back and down, and hurt those beside them.'],'Shield of Faith':['🛡'],'Cleansing Light':['💚'],'Second Smite':['⚔','You can smite twice a turn, and each smite is stronger.'],'Banner':['🚩']},
};
const S1='#aed6f1';
Object.assign(SPELLS,{
  // spells, paid for with slots
  'Frost Nova':{cost:2,range:0,self:true,near:2,vfx:'frost',col:S1,desc:'Every foe within 2 tiles takes 5d8 frost, growing with your level, and is held fast for a turn (CON save: half, not held). Water freezes.',
    cast:()=>{spawnExplosion(G.x,G.y,2,S1);const F=nearFoes(2);within(G.x,G.y,2,(x,y)=>{if(x!==G.x||y!==G.y)elementAt(x,y,'frost');});F.forEach(e=>{const s=saves(e,'con');let d=roll(grow('5d8',4))+spellPower();if(s)d=Math.floor(d/2);else e.pinned=2;damageEnemy(e,d,'frost');});msg('Frost bursts outward!','magic');}},
  'Chain Lightning':{cost:3,range:8,vfx:'lightning',col:'#5dade2',desc:'6d8 lightning, growing with your level, that leaps on to three more foes within 4 tiles.',
    cast:(c,e)=>{const hit=[e];while(hit.length<4){const l=hit[hit.length-1],n=ENEMIES.filter(q=>!q.dead&&!gone(q)&&!hit.includes(q)&&dist(q,l)<=4&&los(l.x,l.y,q.x,q.y)).sort((a,b)=>dist(a,l)-dist(b,l))[0];if(!n)break;chainFx(l,n);hit.push(n);}
      const d=roll(grow('6d8',3))+spellPower();msg(`Lightning leaps through ${hit.length} foe${hit.length>1?'s':''} for ${d}!`,'magic');hit.forEach(q=>{if(!q.dead)damageEnemy(q,d,'lightning');});return true;}},
  'Misty Step':{cost:1,bonus:true,range:6,tile:'open',vfx:'arcane',col:'#c8b8ff',desc:'Vanish, and appear up to 6 tiles away. A bonus action.',cast:(c,t)=>{moveTo(t);}},
  'Wall of Fire':{cost:2,range:7,tile:'any',vfx:'fire',col:'#e67e22',desc:'A wall of flame five tiles wide, burning for 5 turns. Foes in it take 4d8 at once, growing with your level.',
    cast:(c,t)=>{const dx=t.x-G.x,dy=t.y-G.y,px=Math.abs(dy)>=Math.abs(dx)?1:0,py=px?0:1,d=roll(grow('4d8',4))+spellPower();for(let i=-2;i<=2;i++){const x=t.x+px*i,y=t.y+py*i;if(!floorTile(x,y))continue;const e=enemyAt(x,y);pour(x,y,'fire',5);if(e)damageEnemy(e,d,'fire');}msg('Flame roars up from the floor!','magic');}},
  'Haste':{cost:3,range:0,self:true,vfx:'arcane',col:'#f0d472',desc:'For 4 turns, two actions a turn and three more tiles. The first is ready at once.',cast:()=>{setFx('haste',4,'Hasted','#f0d472');if(FIGHT){FIGHT.action=true;FIGHT.move+=3;}}},
  'Spirit Guardians':{cost:2,range:0,self:true,vfx:'holy',col:'#f0d472',desc:'For 6 turns, foes that begin their turn within 2 tiles take 3d8 radiant, growing with your level.',cast:()=>setFx('spirits',6,'Spirits','#f0d472')},
  'Flame Strike':{cost:3,range:8,aoe:1,vfx:'fire',col:'#ffd36b',desc:'A pillar of holy fire: 7d8 radiant, growing with your level, to all within a tile (DEX save halves).',
    cast:(c,t)=>{const sp=SPELLS['Flame Strike'],r=reachOf(sp),d=roll(grow('7d8',3))+spellPower();spawnExplosion(t.x,t.y,2,'#ffd36b');ENEMIES.filter(e=>!e.dead&&dist(e,t)<=r).forEach(e=>{damageEnemy(e,saves(e,'dex')?Math.floor(d/2):d,'radiant');kindle(e);});return true;}},
  'Sanctuary':{cost:1,bonus:true,range:0,self:true,vfx:'holy',col:'#8fd8ff',desc:'For 3 turns, half of all blows and bolts aimed at you turn aside. A bonus action.',cast:()=>setFx('sanct',3,'Sanctuary','#8fd8ff')},
  'Hold Foe':{cost:2,range:7,vfx:'holy',col:'#c9a2e8',desc:'Holds a foe helpless for 2 turns, or 1 for the mightiest (CON save).',cast:(c,e)=>{if(saves(e,'con')){spawnText(e.x,e.y,'save','#9b8870',14);msg(`The ${e.name} breaks free.`,'magic');}else{flushOut(e);e.stunnedT=e.boss||e.big?1:2;e.plan=null;spawnText(e.x,e.y,'held','#c9a2e8',18);msg(`The ${e.name} is held fast!`,'magic');}return true;}},
  'Life Ward':{cost:2,limit:1,range:0,self:true,vfx:'heal',col:'#ff9ac0',desc:'The next blow that would kill you leaves you with a third of your health instead. Once per rest.',cast:()=>{G.lifeWard=true;addCond('Life Ward','#ff9ac0');}},
  'Shield of Faith':{cost:1,bonus:true,range:0,self:true,vfx:'holy',col:'#8fd8ff',desc:'For 6 turns, every hit on you is a quarter softer. A bonus action.',cast:()=>setFx('faith',6,'Shield of Faith','#8fd8ff')},
  'Cleansing Light':{cost:2,bonus:true,range:0,self:true,vfx:'heal',col:'#ffe08a',desc:'Heals 3d8, growing with your level, cures poison, and sets foes within 3 tiles burning. A bonus action.',cast:c=>{const h=roll(grow('3d8',3))+mod(G.stats.cha);heal(c,h);G.poisonT=0;removeCond('Poisoned');nearFoes(3).forEach(e=>{e.lit=3;spawnText(e.x,e.y-.6,'burns','#ffe08a',15);});}},
  // skills, with so many uses a rest
  'Whirlwind':{skill:true,cost:0,limit:2,range:0,self:true,near:1,vfx:'arcane',col:'#e8dcc4',desc:'Strike every foe beside you, hard. Twice per rest.',cast:()=>{const F=nearFoes(1);spawnExplosion(G.x,G.y,1,'#e8dcc4');sfx('crit',{id:'blade'});F.forEach(e=>damageEnemy(e,blow()+blow()+Math.floor(G.level/2),'physical'));msg(`${G.name} spins through ${F.length} foe${F.length>1?'s':''}!`,'hit');}},
  'Leap':{skill:true,cost:0,limit:3,bonus:true,range:4,tile:'open',vfx:'arcane',col:'#d9a24a',desc:'Jump up to 4 tiles, over anything, and land hard: 2d10 plus your level to foes beside you. Three times per rest.',cast:(c,t)=>{moveTo(t);shake=Math.max(shake,12);sfx('hit',{id:'quake'});dust(G.x,G.y);nearFoes(1).forEach(e=>damageEnemy(e,roll('2d10')+G.level,'physical'));}},
  'Roar':{skill:true,cost:0,limit:1,bonus:true,range:0,self:true,near:3,vfx:'arcane',col:'#e8705a',desc:'Foes within 3 tiles lose their next turn. The mightiest only falter, and hit nothing with their next blow. Once per rest.',cast:()=>{shake=Math.max(shake,14);nearFoes(3).forEach(e=>{if(e.boss||e.big)e.shaken=true;else{e.stunnedT=1;e.plan=null;}spawnText(e.x,e.y-.6,'terrified','#e8705a',15);});msg(`${G.name} roars!`,'warn');}},
  'Shadowstep':{skill:true,cost:0,limit:2,bonus:true,range:6,tile:'open',vfx:'arcane',col:'#8fe3b0',desc:'Slip through the dark, up to 6 tiles. Your next strike is a Sneak Attack. Twice per rest.',cast:(c,t)=>{moveTo(t);G.hidden=true;spawnText(G.x,G.y-.5,'hidden','#8fe3b0',17);}},
  'Lay Trap':{skill:true,cost:0,limit:3,bonus:true,range:4,tile:'open',vfx:'arcane',col:'#c0392b',desc:'Set spikes on a tile you can see. The next foe to step there takes 5d8 plus your level. Three times per rest.',cast:(c,t)=>{TRAPS.push({x:t.x,y:t.y,type:'spike',revealed:true,checked:true,disarmed:false,mine:'5d8'});}},
  'Pinning Shot':{skill:true,cost:0,limit:3,range:8,vfx:'arcane',col:'#d7d0c0',desc:'A shot that hits as usual and nails the foe to the floor for 2 turns. Three times per rest.',cast:(c,e)=>{arrowHit(e);if(!e.dead){arrowHit(e);if(!e.dead){e.pinned=2;spawnText(e.x,e.y-.6,'pinned','#d9a24a',16);}}return true;}},
  'Rain of Arrows':{skill:true,cost:0,limit:2,range:8,aoe:2,vfx:'arcane',col:'#d7d0c0',desc:'Arrows fall on everything within 2 tiles (DEX save halves). Twice per rest.',cast:(c,t)=>{ENEMIES.filter(e=>!e.dead&&!gone(e)&&dist(e,t)<=2).forEach(e=>{const d=blow()+blow()+G.level;damageEnemy(e,saves(e,'dex')?Math.floor(d/2):d,'physical');});return true;}},
  'Snare':{skill:true,cost:0,limit:3,bonus:true,range:5,tile:'open',vfx:'arcane',col:'#8fbf9a',desc:'Set a snare on a tile you can see. The next foe to step there is caught for 2 turns. Three times per rest.',cast:(c,t)=>{TRAPS.push({x:t.x,y:t.y,type:'frost',revealed:true,checked:true,disarmed:false,mine:'2d6',snare:true});}},
  'Banner':{skill:true,cost:0,limit:1,bonus:true,range:0,self:true,vfx:'holy',col:'#f0d472',desc:'For 5 turns your strikes have advantage, and you mend a little each turn. Once per rest.',cast:()=>setFx('banner',5,'Banner','#f0d472')},
});
const powerInfo=(c,n)=>{const [icon,d]=POWERS[c][n];return{icon,desc:d||SPELLS[n].desc,used:!!SPELLS[n]};};

// ── CHOOSING ──
function owed(){ // what this hero may still choose, soonest first
  const L=[];
  for(const c in G.classLevels){
    const lv=classLevel(c);if(lv>=PATH_AT&&!(G.path||{})[c])L.push({c,path:true});
    const have=(G.powers||[]).filter(n=>POWERS[c][n]).length,due=Math.min(5,POWER_AT.filter(l=>lv>=l).length+(c===G.cls.id?G.extraPowers||0:0));for(let i=have;i<due;i++)L.push({c});
  }
  return L;
}
function openPower(cb){
  const o=owed()[0];if(!o){cb();return;}
  busy=true;const ov=document.getElementById('generic-overlay'),p=document.getElementById('generic-panel'),cl=CLASS_BY_ID[o.c];
  const card=(k,v,icon,name,desc,tag)=>`<div class="choice power" data-${k}="${v}"><h4><span class="pi" data-tok="${icon}"></span>${name}${tag?`<span class="ptag">${tag}</span>`:''}</h4>${desc}</div>`;
  p.innerHTML=o.path?`<h2>Choose your path</h2><div class="psub">This shapes your ${cl.name} for the rest of the run</div><div class="choice-list">${PATHS[o.c].map(([id,n,i,d,f])=>card('path',id,i,n,`<p>${d}</p><p class="later">At level ${CAP_AT}: ${f}</p>`)).join('')}</div>`
    :`<h2>Learn a power</h2><div class="psub">The ones you leave will be offered again</div><div class="choice-list">${Object.keys(POWERS[o.c]).filter(n=>!pw(n)).map(n=>{const q=powerInfo(o.c,n),s=SPELLS[n];return card('power',n,q.icon,n,`<p>${q.desc}</p>`,!q.used?'always on':s.cost?`${s.cost} slot${s.cost>1?'s':''}`:'');}).join('')}</div>`;
  p.querySelectorAll('.pi').forEach(s=>{const i=iconEl(s.dataset.tok);if(i)s.append(i);});
  ov.classList.add('open');
  p.querySelectorAll('[data-path]').forEach(el=>el.onclick=()=>{closeGeneric();takePath(o.c,el.dataset.path);cb();});
  p.querySelectorAll('[data-power]').forEach(el=>el.onclick=()=>{closeGeneric();const n=el.dataset.power;G.powers=[...(G.powers||[]),n];sfx('levelup');flashBanner(n,'#f0d472');msg(`You have learned ${n}.`,'loot');updateSidebar();cb();});
}
function takePath(c,id){
  G.path={...(G.path||{}),[c]:id};const P=PATHS[c].find(q=>q[0]===id);sfx('levelup');flashBanner(P[1],'#f0d472');msg(`You walk the path of the ${P[1]}. ${P[3]}`,'loot');
  if(id==='beastmaster'&&!PET){
    const s=[[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,-1],[1,-1],[-1,1]].map(([a,b])=>[G.x+a,G.y+b]).find(([x,y])=>passable(x,y)&&!enemyAt(x,y))||[G.x,G.y];
    PET={name:pick(['Fang','Ghost','Ash','Luna','Grim','Shadow']),glyph:'🐺',x:s[0],y:s[1],rx:s[0],ry:s[1],hp:1,maxHp:1,ac:12,atk:4,dmg:'1d8+2',downed:false};award('wolf_friend');
  }
  growWolf();updateSidebar();
}
function growWolf(){ // a beast master's wolf keeps pace
  if(!PET||!onPath('beastmaster'))return;const l=G.level,m=12+l*8;
  PET.hp+=Math.max(0,m-PET.maxHp);PET.maxHp=Math.max(PET.maxHp,m);PET.ac=13+Math.floor(l/3);PET.atk=Math.max(PET.atk,5+Math.floor(l*.6));PET.dmg=`${1+Math.floor(l/4)}d8+${2+Math.floor(l/3)}`;
}
function capNote(c){ // a finisher needs no choosing, only telling
  if(classLevel(c)!==CAP_AT||!(G.path||{})[c])return;const P=PATHS[c].find(q=>q[0]===G.path[c]);
  setTimeout(()=>flashBanner(`${P[1]}, perfected`,'#ffd66a'),500);msg(`Your path is complete. ${P[4]}`,'loot');
}
const levelHint=(c,nl)=>nl===PATH_AT?' <b>Choose your path.</b>':POWER_AT.includes(nl)?' <b>Learn a new power.</b>':nl===CAP_AT&&(G.path||{})[c]?` <b>Your path is perfected:</b> ${PATHS[c].find(q=>q[0]===G.path[c])[4]}`:'';

// ── YOUR BLOWS ──
const sureCrit=e=>(onPath('assassin')&&(e.surprised||e.asleep||e.ambushed))||(G.hidden&&capped('assassin'));
const edge=(e,melee)=>!!(FIGHT&&((pw('Precise Strike')&&!pTurn().struck)||pFx().banner>0))||(!melee&&G.weapon.ranged&&pw('Eagle Eye')&&dist(e,G)>=4);
const warReady=()=>!!(FIGHT&&FIGHT.bonus&&FIGHT.war&&onPath('war'));
const canStrike=()=>FIGHT.action||FIGHT.strikes>0||warReady();
function moreSwings(){ // beyond the usual, once a turn
  const t=pTurn();let n=0;
  if(G.raging&&onPath('berserker')&&!t.frenzy){t.frenzy=true;n+=capped('berserker')?2:1;}
  if(pw('Twin Strike'))n++;if(G.weapon.ranged&&capped('hunter')&&!t.third){t.third=true;n++;}
  return n;
}
const powerSpan=e=>{ // what a preview can promise
  let s=[0,0];const add=(a,b)=>{s=[s[0]+a,s[1]+b];},t=pTurn();
  if(G.soulPower)add(2*G.soulPower,2*G.soulPower);{const c=crownBonus();if(c)add(c,c);}
  if(pw('Blood Fury')){const f=fury();add(f,f);}if(onPath('hunter')&&G.weapon.ranged){const h=Math.ceil(G.level*.4);add(h,h);}if(onPath('vengeance'))add(2,16);if(t.charge)add(...(capped('vengeance')?[5,40]:[2,16]));
  if(FIGHT&&!FIGHT.action&&!FIGHT.strikes&&warReady())add(...(capped('war')?[8,64]:[4,32]));
  if(onPath('battlemaster')&&!t.trip){if(capped('battlemaster'))add(3,24);else if(e.big||e.boss)add(2,16);}
  return s;
};
const fury=()=>Math.floor((1-G.hp/G.maxHp)*(3+G.level*.6));
function blowBonus(e,crit){ // added before the blow lands
  let d=2*(G.soulPower||0)+crownBonus();const t=pTurn();
  if(pw('Blood Fury'))d+=fury();if(onPath('hunter')&&G.weapon.ranged)d+=Math.ceil(G.level*.4);
  if(onPath('vengeance')){d+=roll('2d8');if(t.charge){d+=roll(capped('vengeance')?'5d8':'2d8');t.charge=false;if(capped('vengeance'))e.prone=true;}}
  if(G.warNow){const w=roll(capped('war')?'8d8':'4d8');d+=w;G.warNow=false;heal(G,Math.ceil(w/2));}
  if(crit&&capped('champion'))d+=roll('2d'+G.weapon.dmg.split('d')[1]);
  if(onPath('battlemaster')&&!t.trip&&!e.dead){t.trip=true;const big=e.big||e.boss,c=capped('battlemaster');if(c)d+=roll('3d8');else if(big)d+=roll('2d8');if(c||!big){e.prone=true;spawnText(e.x,e.y-.7,'tripped','#8dffb8',16);}}
  return d;
}
function afterHit(e,crit,arrow){ // and what follows
  scorch(e);
  if(crit&&onPath('champion')&&!pTurn().crit){pTurn().crit=true;G.moreStrikes=(G.moreStrikes||0)+1;spawnText(G.x,G.y-.6,'again!','#ffd66a',17);}
  if(e.dead){if(!arrow&&pw('Cleave')&&FIGHT&&!pTurn().cleave){pTurn().cleave=true;G.moreStrikes=(G.moreStrikes||0)+1;spawnText(G.x,G.y-.6,'cleave!','#ffd66a',17);}return;}
  if(pw('Poisoned Blade')){e.venom=3;}
  if(G.smote){G.smote=false;if(pw('Thunder Smite')){
    const dx=Math.sign(e.x-G.x),dy=Math.sign(e.y-G.y);spawnExplosion(e.x,e.y,1,'#c9a2e8');shake=Math.max(shake,10);
    ENEMIES.filter(o=>o!==e&&!o.dead&&dist(o,e)<=1).forEach(o=>damageEnemy(o,roll('2d8')+Math.floor(G.level/2),'physical'));
    if(!e.big&&!e.boss){e.prone=true;for(let i=0;i<2;i++){const x=e.x+dx,y=e.y+dy;if(!passable(x,y)||enemyAt(x,y))break;e.x=x;e.y=y;enemyTrapCheck(e);if(e.dead)break;}}}}
  if(arrow&&pw('Fire Arrows')&&!e.dead){damageEnemy(e,roll('1d8')+Math.floor(G.level/4),'fire');elementAt(e.x,e.y,'fire');}
}
const takeMore=()=>{const n=G.moreStrikes||0;G.moreStrikes=0;return n;};
function pierce(e){ // on through, to whoever stands behind
  if(!onPath('hunter')||G.piercing)return;G.piercing=true;
  const dx=e.x-G.x,dy=e.y-G.y,n=Math.max(Math.abs(dx),Math.abs(dy)),L=[];
  for(let i=1;i<=6;i++){const x=Math.round(e.x+dx/n*i),y=Math.round(e.y+dy/n*i);if(!floorTile(x,y))break;const o=ENEMIES.find(q=>!q.dead&&!gone(q)&&!q.aloft&&q!==e&&!L.includes(q)&&dist(q,{x,y})<=(i>1?1:0)&&dist(q,G)>dist(e,G)-1);if(o){L.push(o);if(!capped('hunter'))break;}}
  L.forEach(o=>{if(!o.dead){chainFx(e,o);arrowHit(o);}});G.piercing=false;
}
const flaskCost=()=>onPath('trickster')?'bonus':'action',flaskX=()=>capped('trickster')?2:1;
const smites=()=>pw('Second Smite')?2:1,smiteDice=()=>`${2+Math.floor(classLevel('paladin')/4)+(pw('Second Smite')?1:0)}d8`;
const kindle=e=>{if(onPath('light')&&!e.dead){flushOut(e);if(!e.dead)e.lit=Math.max(e.lit||0,3);}};
const litHeat=()=>capped('light')?4:onPath('light')?2:1;

// ── THEIR BLOWS ──
function soften(d,e){
  if(onPath('devotion')&&e){const c=capped('devotion');if(dist(e,G)<=(c?3:1))d*=c?.5:.75;}
  if(G.braced)d*=.75;if(pFx().faith>0)d*=.75;if(pw('Thick Hide'))d-=2+G.level/4;
  return Math.max(1,Math.floor(d));
}
// the tiles a spell or a flask will cover, for the preview
function coverOf(I){
  const t=I.tile,L=[],n=I.radius||0;
  if(I.using==='Wall of Fire'){const px=Math.abs(t.y-G.y)>=Math.abs(t.x-G.x)?1:0;for(let i=-2;i<=2;i++)L.push([t.x+(px?i:0),t.y+(px?0:i)]);}
  else if(n)for(let y=-n;y<=n;y++)for(let x=-n;x<=n;x++)L.push([t.x+x,t.y+y]);
  return L.filter(([x,y])=>floorTile(x,y)).map(([x,y])=>K(x,y));
}
function turnedAway(e){ // true if this blow never lands
  let w='';if(e.shaken){e.shaken=false;w='falters';}else if(pFx().sanct>0&&RAND()<.5)w='turned aside';else if(pw('Slippery')&&RAND()<1/6)w='slipped';
  if(w)spawnText(G.x,G.y-.3,w,'#8dffb8',16);return !!w;
}
function parry(e){
  if(!pw('Parry')||!FIGHT||pTurn().parry||dist(e,G)>1||gone(e)||e.aloft)return;pTurn().parry=true;
  const d=blow()+Math.floor(G.level/2);spawnText(G.x,G.y-.6,'parry','#ffd66a',17);msg(`${G.name} turns the blow and strikes back for ${d}!`,'hit');damageEnemy(e,d,'physical');
}
function cheatDeath(){
  let f=0;if(G.lifeWard){G.lifeWard=false;removeCond('Life Ward');f=1/3;}else if(pw('Unbroken')&&G.unbroken!==G.floor+'/'+(G.ng||0)){G.unbroken=G.floor+'/'+(G.ng||0);f=.25;}
  if(!f)return false;G.hp=Math.ceil(G.maxHp*f);sfx('levelup');spawnExplosion(G.x,G.y,2,'#ffd66a');flashBanner('Not yet','#ffd66a');msg(`${G.name} refuses to fall!`,'loot');return true;
}
// at the start of a foe's turn. True if that finished it.
function powerTick(e){
  if(e.dead||gone(e)||e.decoy||!FIGHT)return e.dead;
  if(e.venom>0){e.venom--;spawnParticle(e.x,e.y,'#4fae57',5,1);damageEnemy(e,roll('1d8')+Math.floor(G.level/2),'poison');}
  if(!e.dead&&pFx().spirits>0&&dist(e,G)<=2){chainFx(G,e);damageEnemy(e,roll(grow('3d8',5))+spellPower(),'radiant');kindle(e);}
  if(e.pinned>0){e.pinned--;e.held=true;}
  return !!e.dead;
}
// ── TURNS ── a new turn of yours (called from fightRound), and the end of a fight
function powerRound(){
  G.turnT={};G.braced=false;G.warNow=false;G.moreStrikes=0;G.again=0;const f=pFx();
  for(const k in f)if(f[k]>0&&--f[k]<=0)removeCond(FX_LABEL[k]);
  if(!FIGHT)return;FIGHT.war=false;
  if(f.haste>0){G.again=1;FIGHT.move+=3;}
  if(f.banner>0&&G.hp<G.maxHp)heal(G,3+Math.floor(G.level/3));
}
function powersRest(){
  for(const k in pFx())removeCond(FX_LABEL[k]);G.fx={};G.turnT={};G.again=0;G.braced=false;G.warNow=false;G.moreStrikes=0;
  if(PET&&onPath('beastmaster')){if(PET.downed){PET.downed=false;msg(`${PET.name} gets back up.`,'heal');}PET.hp=Math.max(PET.hp,Math.ceil(PET.maxHp*.75));}
}
function castDone(n){ // after any spell of yours
  const sp=SPELLS[n];if(sp.limit)G.used={...(G.used||{}),[n]:((G.used||{})[n]||0)+1};
  if(sp.skill)return;
  if(FIGHT&&!sp.bonus)FIGHT.war=true;
  if(onPath('abjurer')){const t=Math.round((sp.cost?4+G.level:G.level/2)*(capped('abjurer')?2:1));if(t>(G.tempHP||0)){G.tempHP=t;spawnText(G.x,G.y-.6,`shield ${t}`,'#5fb8ff',15);}}
}
function drawPowers(X,Y){
  const f=pFx();if(f.spirits>0){floorRing(X,Y,TS*2.3,'#f0d472',.35);for(let i=0;i<3;i++){const a=torchPhase*.9+i*2.1;GLOWQ.push({x:X+Math.cos(a)*TS*1.7,y:Y-26+Math.sin(a)*TS*.9,r:20,col:'#ffe9a8',a:.8});}}
  if(f.haste>0)floorRing(X,Y,30,'#f0d472',.6,5);if(f.sanct>0||f.faith>0)GLOWQ.push({x:X,y:Y-30,r:56,col:'#8fd8ff',a:.3});if(f.banner>0)floorRing(X,Y,34,'#f0d472',.45,-1);
  if((G.tempHP||0)>5&&onPath('abjurer'))GLOWQ.push({x:X,y:Y-30,r:50,col:'#5fb8ff',a:.25});
}

// ── ICONS ── so that no two things on one hero's bar look alike
Object.assign(ICON_OF,{
  '🔔':P=>{P.part(curve([[-12,9],[-8,2],[-7,-7],[0,-13],[7,-7],[8,2],[12,9],[0,12]]),'#c9a24a',{vol:3});P.part(oval(0,12,3.4),'#8a6a2a',{vol:1.4});P.line(curve([[-9,6],[0,8.5],[9,6]],false),'#7a5a20',1.6);},
  '🕯':P=>{P.fill(poly([[-7,-16],[7,-16],[10,13],[-10,13]]),'#ffd36b',.45);P.at(0,2,0,.95,()=>ICON_OF['🔥'](P));P.glow(0,0,17,'#ffe9a8',.5);},
  '🧱':P=>{for(const [x,y,k] of [[-9,3,.55],[9,3,.55],[0,0,.78]])P.at(x,y,0,k,()=>ICON_OF['🔥'](P));P.part(box(-15,9,30,5,1.5),'#4a3a34',{vol:1.4});},
  '📌':P=>{P.line(poly([[-11,-11],[8,8]]),'#17131a',5);P.line(poly([[-11,-11],[8,8]]),'#c8a070',2.8);P.part(poly([[13,13],[3,9],[9,3]]),'#aab4c0',{vol:1.6});P.line(poly([[-15,-8],[-9,-9],[-8,-15]]),'#a83232',2.6);P.line(poly([[0,14],[14,14]]),'#8a7a66',2.4);},
  '🌧':P=>{for(const [x,y] of [[-9,-3],[0,3],[9,-3]]){P.line(poly([[x,y-10],[x,y+7]]),'#17131a',4.4);P.line(poly([[x,y-10],[x,y+7]]),'#c8a070',2.2);P.part(poly([[x,y+12],[x-3.6,y+5],[x+3.6,y+5]]),'#aab4c0',{vol:1});}},
  '🎋':P=>{for(const r of [-.55,.55,0])P.at(0,13,r,1,()=>{P.line(poly([[0,0],[0,-22]]),'#17131a',4.4);P.line(poly([[0,0],[0,-22]]),'#c8a070',2.3);P.part(poly([[0,-29],[-3.8,-21],[3.8,-21]]),'#aab4c0',{vol:1});P.line(poly([[-3,2],[0,-3],[3,2]]),'#a83232',2);});},
  '🚩':P=>{P.line(poly([[-9,-15],[-9,15]]),'#17131a',4.6);P.line(poly([[-9,-15],[-9,15]]),'#c9a24a',2.6);P.part(curve([[-8,-13],[3,-11],[13,-13],[9,-5],[13,3],[2,1],[-8,3]]),'#8c2f3c',{vol:2.4});P.part(oval(1,-5,3),'#e8bb45',{vol:1});},
});
