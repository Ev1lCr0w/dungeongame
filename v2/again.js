"use strict";
// ═══════════════════════════════════════════════════════════════
//  AGAIN — New Game+: curses and their rewards, the hunter, and the lich's last trick
// ═══════════════════════════════════════════════════════════════
const NG_START=6;
const CURSES={
  sleepless:['Sleepless','💤','You can rest only once a floor.','You can carry two more healing potions.'],
  dark:['Darkness','⏳','You see only six tiles. What hunts you sees further.','Your first attack in every fight is a critical hit.'],
  champions:['Champions','🏆','Every group has a champion.','Champions always drop Legendary gear.'],
  restless:['Restless Dead','💀','In every fight, one of the slain gets back up.','You find twice the gold.'],
  famine:['Famine','🧪','No healing potions lie about, and nothing drops them.','Healing potions mend twice as much.'],
  blood:['Blood Price','🩸','The merchant takes your health for his wares, and offers no rest.','All his gear is Rare or Legendary.'],
  hunted:['Hunted','🎯','Something stalks you on every floor.','It dies with a power you have not learned, or Legendary gear.'],
  fourth:['Fourth Jar',"🏺","Vol'tharix keeps a fourth soul jar.",'Each jar you break makes you stronger and mends you.'],
};
const cursed=id=>!!G.curses&&G.curses.includes(id);
const maxPotions=()=>MAX_POTIONS+(cursed('sleepless')?2:0);
const restsPerFloor=()=>cursed('sleepless')?1:2;
const sightRange=()=>typeof G!=='undefined'&&cursed('dark')?6.5:8.5;
const sees=e=>(e.x-G.x)**2+(e.y-G.y)**2<=72.25&&los(G.x,G.y,e.x,e.y); // they need no light
const trait=(e,a)=>e.elite===a||e.elite2===a;
const firstBlow=()=>cursed('dark')&&!!FIGHT&&!FIGHT.opened;

function openCurses(cb){
  const L=G.offer||shuffle(Object.keys(CURSES).filter(c=>!cursed(c))).slice(0,3);if(!L.length){cb();return;}
  if(!G.offer){G.offer=L;if(winner())saveGame(WON_KEY);} // the same three, however often you come back
  busy=true;const ov=document.getElementById('generic-overlay'),p=document.getElementById('generic-panel');p.style.borderColor='';
  p.innerHTML=`<h2>Choose your curse</h2><div class="psub">Vol'tharix is not gone. The way back down has a price, and a reward.</div>${newsHTML()}<div class="choice-list">${L.map(c=>{const [n,i,bad,good]=CURSES[c];return `<div class="choice power" data-curse="${c}"><h4><span class="pi" data-tok="${i}"></span>${n}</h4><p>${bad}</p><p class="boon">${good}</p></div>`;}).join('')}</div>${(G.curses||[]).length?`<div class="feat-line">You already carry: ${G.curses.map(c=>CURSES[c][0]).join(', ')}</div>`:''}`;
  p.querySelectorAll('.pi').forEach(s=>{const i=iconEl(s.dataset.tok);if(i)s.append(i);});ov.classList.add('open');
  p.querySelectorAll('[data-curse]').forEach(el=>el.onclick=()=>{const c=el.dataset.curse;G.curses=[...(G.curses||[]),c];G.offer=null;closeGeneric();sfx('death');msg(`You take up the curse: ${CURSES[c][0]}.`,'warn');cb();});
}

// the second time round, every floor is fit for a hero who has already won
function again(e){const i=G.floor-6;e.hp=e.maxHp=Math.ceil(e.maxHp*[1.5,1.35,1.2,1.1][i]);e.atk+=[6,5,4,3][i];e.bonusDmg+=[28,24,18,12][i]+3*slope();const n=slope();e.hp=e.maxHp=Math.ceil(e.maxHp*(1+.06*n));e.atk+=n;}

function lichAgain(e){const n=slope();e.hp=e.maxHp=Math.ceil(e.maxHp*1.35*(1+.06*n));e.atk+=3+n;e.bonusDmg+=14+3*n;}

// ── THE ONE WHO WON ── kept until they go again, or another wins
function winner(){try{const d=JSON.parse(localStorage.getItem(WON_KEY)||'null');return d&&d.g?d.g:null;}catch(e){return null;}}
function clearWinner(){try{localStorage.removeItem(WON_KEY);}catch(e){}}
function showWinner(){ // the way back in, on the title screen
  const w=winner(),b=document.getElementById('btn-winner');b.style.display=w?'':'none';if(!w)return;
  b.textContent=`New Game+${(w.ng||0)+1} with ${w.name}`;
  b.onclick=()=>askFirst(w.daily?DAILY_KEY:SAVE_KEY,()=>{
    if(!loadGame(WON_KEY)){alert('That hero could not be loaded.');clearWinner();showWinner();return;}
    ENEMIES=[];FIGHT=null;while(DLG)endDialogue();startNewGamePlus();
  },`Start New Game+ with ${plain(w.name)}`);
}

// ── WHO WAITS ── '@' marks one of the three who guarded your tools
const NG_GROUPS=[['mindflayer','troll','troll'],['vampire','vampire'],['@','ogre'],['@','wraith','wraith'],['@','orc','orc'],['wyrmling','wyrmling','wyrmling'],['*','wyrmling','wyrmling']];
const roamer=()=>{const L=Object.keys(MINI).filter(hasTool);return pick(L.length?L:Object.keys(MINI));};
function ngGroups(D){ // half the usual groups, half new ones
  const n=D.n,a=shuffle([...D.groups]).slice(0,Math.floor(n/2)),b=shuffle(NG_GROUPS.filter(g=>g[0]!=='*'||G.floor===8)).slice(0,n-a.length);return [...a,...b];
}
function spawnAny(id,x,y){
  if(id==='@'){spawnMini(roamer(),x,y);const e=ENEMIES[ENEMIES.length-1];e.roam=true;e.atk+=2;}
  else spawnMonster(id==='*'?pick(['greendragon','whitedragon','blackdragon']):id,x,y);
}
function layCurses(){ // once the floor is laid out
  placeShade();
  if(cursed('famine'))ITEMS_ON=ITEMS_ON.filter(i=>!mends(i.name));
  if(cursed('hunted')&&G.floor<10){
    const r=[...ROOMS].sort((a,b)=>mdist({x:b.cx,y:b.cy},G)-mdist({x:a.cx,y:a.cy},G)).find(r=>roomTiles(r).length);if(!r)return;
    const [x,y]=roomTiles(r)[0];spawnMini(roamer(),x,y);const e=ENEMIES[ENEMIES.length-1];e.roam=e.hunter=true;e.name='Hunting '+e.name;toughen(e);setTimeout(()=>msg('Something on this floor has your scent.','warn'),900);
  }
}
function stalk(e,cb){ // out of a fight, it comes for you, a step at a time
  const D=flood(e,200),k=besideTile(D,G);if(k){const p=routeTo(D,k)[0];if(p){const d=doorClosedAt(...p);if(d)d.open=true;else{[e.x,e.y]=p;}}}
  cb();
}
function ngSpoils(e){ // as something dies
  if(e.hunter){const c=G.cls.id,left=Object.keys(POWERS[c]).filter(n=>!pw(n)).length-owed().filter(o=>!o.path&&o.c===c).length;
    if(left>0){G.extraPowers=(G.extraPowers||0)+1;msg('Its strength passes to you.','loot');setTimeout(askOwed,700);}else dropNear(e.x,e.y,makeVariant(pick(ELITE_GEAR),'legendary'));}
}
function askOwed(){ // when the moment allows, offer what is due
  if(!owed().length||gameOver)return;if(busy||DLG||overlayOpen()||TURN_PENDING){setTimeout(askOwed,300);return;}
  openPower(function more(){if(owed().length)openPower(more);else{busy=false;updateSidebar();saveGame();}});
}
function riseAgain(e){ // the restless dead: once a fight
  if(!cursed('restless')||!FIGHT||FIGHT.risen||e.finalBoss||e.guardian||e.mini||e.decoy||e.fell||e.summoned)return false;
  FIGHT.risen=true;e.hp=Math.ceil(e.maxHp*.5);e.undead=true;e.fell=true;e.asleep=false;e.stunnedT=1;e.plan=null;e.boulder=false;
  sfx('death',{id:'toll',at:e});say(e,'notice',{wait:.3});spawnParticle(e.x,e.y,'#8dffb8',22,1.8);spawnText(e.x,e.y-.7,'RISES','#8dffb8',20);msg(`The ${e.name} will not lie still.`,'warn');return true;
}
function jarStrength(){
  if(!cursed('fourth'))return;G.soulPower=(G.soulPower||0)+1;G.maxHp+=10;heal(G,Math.ceil(G.maxHp*.25));msg('Something of his strength runs into you.','loot');
}

// ── THE MERCHANT, PAID IN BLOOD ──
const inBlood=()=>cursed('blood');
const bloodCost=price=>Math.max(4,Math.round(G.maxHp*Math.min(.45,.04+price/1100)));
const canPay=price=>inBlood()?G.hp>bloodCost(price):G.gold>=price;
const pay=price=>{if(inBlood())G.hp-=bloodCost(price);else G.gold-=price;};
const priceTag=price=>inBlood()?`<span style="color:#ff8b7d">${bloodCost(price)} health</span>`:`${price}g`;
function bloodStock(stock){ // finer things, and what keeps you alive
  const keep=stock.filter(s=>s.name==='Vial of Revive');keep.push({name:'Greater Potion',price:40});
  shuffle([...ELITE_GEAR]).slice(0,5).forEach((n,i)=>keep.push({name:makeVariant(n,i<2?'legendary':'rare'),price:(i<2?420:160)}));return keep;
}

// ── THREE OF HIM ──
const copies=()=>ENEMIES.filter(e=>e.decoy&&!e.dead);
function splitLich(e){
  if(!G.ng||!e.finalBoss||e.split||!FIGHT||e.dead||e.hp<=0||e.hp>e.maxHp/2)return;
  e.split=true;const S=[];
  for(let y=e.y-5;y<=e.y+5;y++)for(let x=e.x-5;x<=e.x+5;x++)if(passable(x,y)&&!enemyAt(x,y)&&!(x===G.x&&y===G.y)&&!(PET&&PET.x===x&&PET.y===y)&&dist({x,y},G)>=2&&los(e.x,e.y,x,y))S.push([x,y]);
  shuffle(S);const at=[];for(const p of S)if(at.length<3&&at.every(q=>dist({x:p[0],y:p[1]},{x:q[0],y:q[1]})>=2))at.push(p);
  if(at.length<3)return;
  spawnExplosion(e.x,e.y,3,'#a569bd');[e.x,e.y]=at[0];e.rx=e.x;e.ry=e.y;e.plan=null;
  for(const [x,y] of at.slice(1))ENEMIES.push({...e,x,y,rx:x,ry:y,finalBoss:false,decoy:true,xp:0,gold:[0,0],loot:null,sd:undefined,plan:null,marked:false,lit:0,venom:0});
  shuffle(ENEMIES);sfx('bosshorn',{id:'lich-notice'});shake=16;flashBanner('Which of him?','#b77bff');msg("Vol'tharix is suddenly three. Only one of them casts a shadow.",'warn');learn('split');
  ENEMIES.forEach(q=>{if(alert(q))planFor(q);});
}
function popCopy(e){ // struck a copy
  e.dead=true;ENEMIES=ENEMIES.filter(q=>q!==e);spawnExplosion(e.x,e.y,2,'#b77bff');sfx('fire',{id:'glass',at:e});shake=Math.max(shake,12);
  const L=ENEMIES.find(q=>q.finalBoss&&!q.dead);if(L){const h=Math.ceil(L.maxHp*.06);L.hp=Math.min(L.maxHp,L.hp+h);spawnText(e.x,e.y-.7,'only a shape','#d8c8ea',18);msg('It bursts. Somewhere behind you, he laughs, and mends.','warn');}
  if(dist(e,G)<=2&&G.hp>0){LAST_HIT="one of Vol'tharix's shapes";damagePlayer(soften(ward(roll('5d8')+G.floor),e));}
}
function trueShadow(x,y){ // long and black, so that a careful eye can find it on any floor
  ctx.save();ctx.translate(x,y);ctx.transform(1,0,-1.1,.62,0,0);ctx.fillStyle='rgba(0,0,0,.72)';ctx.beginPath();ctx.moveTo(-26,2);ctx.quadraticCurveTo(-30,60,-13,96);ctx.lineTo(-15,122);ctx.lineTo(-6,108);ctx.lineTo(0,126);ctx.lineTo(6,108);ctx.lineTo(15,122);ctx.lineTo(13,96);ctx.quadraticCurveTo(30,60,26,2);ctx.closePath();ctx.fill();ctx.restore();
}
function dispelCopies(){
  const L=copies();if(!L.length)return false;L.forEach(e=>{e.dead=true;spawnParticle(e.x,e.y,'#ffe08a',26,1.8);});ENEMIES=ENEMIES.filter(e=>!e.decoy);
  msg('The light falls on him, and there is only one.','loot');return true;
}
function copyPlan(e){e.hp=(ENEMIES.find(q=>q.finalBoss)||e).hp;return{k:'bolt'};}
function copyAct(e,cb){if(dist(e,G)<=8&&los(e.x,e.y,G.x,G.y))lichBolt(e,cb,'3d8');else moveFoe(e,3,cb);}

showWinner();
