"use strict";
// ═══════════════════════════════════════════════════════════════
//  PACK — one screen for what you wear and what you carry
//  A tap only shows a thing. The button at the foot of the screen equips, drinks, throws or takes off.
//  The rules live in useItem, equipItem and unequipSlot (game.js); nothing here changes them.
// ═══════════════════════════════════════════════════════════════
const PACK={tab:'gear',pick:null,said:''}; // pick: {item} in the pack, or {slot} on the body. said: what just happened
const DOLL_ORDER=['helm','armor','weapon','shield','cloak','boots','amulet','ring'],SUPPLY_ORDER=['Potion','Scroll','Flask','Relic','Key'];
const wornIn=s=>s==='weapon'?G.weapon&&G.weapon.name:G.equip&&G.equip[s];
const attr=s=>s.replace(/&/g,'&amp;').replace(/"/g,'&quot;');
const plainName=n=>n.replace(/^(Rare|Legendary) /,''); // the border says how rare it is, and the details do in words

function packItems(tab){ // gear by where it is worn, best first; supplies by kind
  const at=(L,v)=>(L.indexOf(v)+99)%99,all=Object.keys(ITEMS);
  return Object.keys(G.inv).filter(n=>G.inv[n]>0&&ITEMS[n]&&!!ITEMS[n].slot===(tab==='gear')).sort((a,b)=>{const p=ITEMS[a],q=ITEMS[b];
    return p.slot?at(DOLL_ORDER,p.slot)-at(DOLL_ORDER,q.slot)||gearScore(b)-gearScore(a)||(a<b?-1:1):at(SUPPLY_ORDER,p.type)-at(SUPPLY_ORDER,q.type)||all.indexOf(a)-all.indexOf(b);});
}

const packUpgrade=()=>packItems('gear').some(isUpgrade); // is anything in the bag better than what you wear?
const BAG_UP='<span class="bag-up">⬆</span>';

// ── WHAT GEAR WOULD CHANGE ──
const signed=n=>(n<0?'-':'+')+Math.abs(n);
function gearTotals(){
  const sb=setBonuses(),w=G.weapon,m=wMod()+(G.weaponAtk||0)+(G.featBrute?2:0);
  return {ac:playerAC(),dmg:w.dmg+(m?signed(m):'')+(w.bonus?` +${w.bonus}`:''),avg:avgRoll(w.dmg)+m+(w.bonus?avgRoll(w.bonus):0),hit:wMod()+profBonus(G.level)+(G.weaponAtk||0)+sb.atk,
    reach:w.ranged?w.range||8:0,save:(G.saveBonus||0)+sb.save,dodge:Math.round((G.dodge||0)*100),regen:G.regenItem||0,hp:G.maxHp,fire:!!G.fireResist,rare:setCount('rare')>=3,legendary:setCount('legendary')>=3};
}
function tryOn(slot,name){ // the numbers you would have with this in that slot. Everything is put back before anyone looks
  const keep={};for(const k of['equip','weapon','weaponAtk','bonusAC','saveBonus','dodge','regenItem','maxHp','hp','fireResist','fireResistN'])if(k in G)keep[k]=G[k];
  const had=new Set(Object.keys(G)),was=wornIn(slot);
  try{
    G.equip={...G.equip,[slot]:name};
    if(slot==='weapon'){const it=ITEMS[name];G.weapon={name,dmg:it.dmg,abil:it.abil,bonus:it.bonus,ranged:it.ranged,range:it.range};G.weaponAtk=it.atk||0;}
    else{if(was)applyGear(was,-1);if(name)applyGear(name,1);}
    return gearTotals();
  }finally{for(const k of Object.keys(G))if(!had.has(k))delete G[k];Object.assign(G,keep);}
}
function gearChange(slot,name){
  const a=gearTotals(),b=tryOn(slot,name),L=[],add=(good,t)=>L.push(`<span class="${good?'up':'down'}">${t}</span>`),num=(k,label,unit='')=>{if(a[k]!==b[k])add(b[k]>a[k],`${label} ${a[k]}${unit} → ${b[k]}${unit}`);};
  num('ac','AC');if(a.dmg!==b.dmg)add(b.avg>=a.avg,`Damage ${a.dmg} → ${b.dmg}`);num('hit','To hit');
  if(!a.reach!==!b.reach)add(b.reach,b.reach?`Shoots ${b.reach} tiles`:'Close up only');
  num('hp','Max health');num('dodge','Dodge','%');num('save','Saves');num('regen','Healing a turn');
  if(a.fire!==b.fire)add(b.fire,b.fire?'Half damage from fire':'Fire hurts in full');
  for(const [k,n] of[['rare','Rare'],['legendary','Legendary']])if(a[k]!==b[k])add(b[k],b[k]?`Completes a ${n} set`:`Breaks your ${n} set`);
  return L.length?L.join(' '):'<span>No change to your numbers</span>';
}

// ── WHAT A THING IS, AND WHAT THE BUTTON DOES ──
function packAction(){ // → {label, off, note, run} for whatever is picked
  const {item,slot,relic:id}=PACK.pick||{};
  if(id)return relicAction(id);
  if(slot){const n=wornIn(slot);
    if(!n||slot==='weapon')return {note:n?'To change it, equip another weapon from your pack.':''};
    return {label:'Take off',run(){PACK.said=`${n} is in your pack.`;PACK.pick=null;unequipSlot(slot);}};
  }
  const it=ITEMS[item];if(!it)return {};
  if(it.slot)return {label:'Equip',run(){const old=wornIn(it.slot);PACK.said=`You ${it.slot==='weapon'?'take up':'put on'} ${item}.${old?` ${old} is in your pack.`:''}`;PACK.pick=null;useItem(item);}};
  if(it.use==='key'||it.use==='revive')return {note:it.use==='key'?'Walk into the locked door to use it.':''};
  const aim=it.use==='scroll'||it.use==='throw',cost=!FIGHT?'':it.use==='scroll'?'action':it.use==='throw'?flaskCost():'bonus',off=cost==='bonus'&&!aim&&!FIGHT.bonus;
  return {label:it.use==='throw'?'Throw':it.use==='scroll'?'Aim':it.type==='Potion'?'Drink':'Read',off,
    note:off?'Your bonus action is spent this turn.':cost?`Takes your ${cost==='bonus'?'bonus action':'action'}.`:'',run(){useItem(item);}};
}
const itemKind=it=>it.rarity?it.rarity[0].toUpperCase()+it.rarity.slice(1)+' '+(it.type||'').toLowerCase():it.type||'';
const heading=(pic,name,kind,col)=>`<div class="pk-what"><span class="pk-pic">${pic}</span><div><h3${col?` style="color:${col}"`:''}>${name}</h3><p class="pk-kind">${kind}</p></div></div>`;
const wornDesc=n=>(ITEMS[n]||{}).desc||(G.weapon&&n===G.weapon.name?`${G.weapon.dmg} damage`:'');
const sideOf=(n,kind)=>{const it=ITEMS[n]||{};return `<div class="pk-side"><p class="pk-kind">${kind}</p><div class="pk-what"><span class="pk-pic">${it.sym||SLOT_ICONS[it.slot]||SLOT_ICONS.weapon}</span><h3${it.rarity?` style="color:${it.col}"`:''}>${n}</h3></div><p>${wornDesc(n)}</p></div>`;};
function thingWords(n,have,note,diff,vs){ // a thing by name: what it is, what it does, what it would change. vs: beside what you wear now
  const it=ITEMS[n]||{},old=vs&&it.slot&&wornIn(it.slot);
  if(old)return `<div class="pk-vs">${sideOf(old,it.slot==='weapon'?'In your hand':'Worn now')}${sideOf(n,itemKind(it)+(have?', '+have:''))}</div>${diff}${note?`<p>${note}</p>`:''}`; // side by side
  return heading(it.sym||SLOT_ICONS[it.slot]||'',n,itemKind(it)+(have?', '+have:''),it.rarity&&it.col)+`<p>${(it.desc||'').replace(' (click distant foes)','')}${it.use==='heal'?` You have ${G.hp} of ${G.maxHp}.`:''}${note?' '+note:''}</p>${diff||''}`;
}
function wearWords(n){const it=ITEMS[n],old=it&&it.slot&&wornIn(it.slot);return it&&it.slot?`<p class="pk-diff"><i>${old?'If you swap:':'If you put it on:'}</i> ${gearChange(it.slot,n)}</p>`:'';}
function packAbout(){ // the words for whatever is picked
  const {item,slot,relic:id}=PACK.pick||{},n=slot?wornIn(slot):item,act=packAction();
  if(id)return relicWords(id,act.note?`<b class="${act.off?'down':''}">${act.note}</b>`:'');
  if(!PACK.pick){
    const empty=!Object.keys(G.inv).some(k=>G.inv[k]>0&&ITEMS[k]);
    return `<p class="pk-hush">${PACK.said||(empty?'Your pack is empty. What you find in the dungeon ends up here.':`${MOBILE?'Tap':'Choose'} anything to see what it does.`)}</p>`;
  }
  if(!n){const fit=packItems('gear').filter(k=>ITEMS[k].slot===slot).length;
    return `<div class="pk-what"><span class="pk-pic empty">${SLOT_ICONS[slot]}</span><div><h3>No ${slot}</h3><p class="pk-kind">Nothing worn here</p></div></div><p>${fit?`${fit===1?'One thing':fit+' things'} in your pack will fit.`:'Nothing in your pack fits here yet.'}</p>`;}
  const it=ITEMS[n]||{},have=slot?(slot==='weapon'?'in your hand':'worn'):G.inv[n]>1?`you have ${G.inv[n]}`:isUpgrade(n)?'an upgrade':'';
  return thingWords(n,have,act.note?`<b class="${act.off?'down':''}">${act.note}</b>`:'',slot?slot==='weapon'?'':`<p class="pk-diff"><i>If you take it off:</i> ${gearChange(slot,null)}</p>`:wearWords(n),!slot);
}

// ── DRAWING IT ──
function drawPack(again){ // again: something was equipped or taken off, so keep the tab and the place in the list
  const ov=document.getElementById('generic-overlay'),p=document.getElementById('generic-panel'),was=again&&p.querySelector('.pk-list'),top=was?was.scrollTop:0;
  if(!again){
    PACK.pick=null;PACK.said='';p.className='panel fit pack';const gear=packItems('gear');
    PACK.tab=FIGHT?'supplies':packUpgrade()?'gear':PACK.tab;if(PACK.tab!=='relics'&&!packItems(PACK.tab).length)PACK.tab=PACK.tab==='gear'&&packItems('supplies').length?'supplies':'gear';
  }
  const t=gearTotals(),slotHTML=s=>{const n=wornIn(s),it=ITEMS[n],up=n?smithLevel(n):0;
    return `<button class="pd-slot${n?'':' empty'}" data-slot="${s}" style="${it&&it.rarity?`border-color:${it.col}`:n?'border-color:var(--border2)':''}" aria-label="${attr(s+': '+(n||'nothing'))}"><span class="ic">${it&&it.sym||SLOT_ICONS[s]}</span><span class="lb">${s}</span>${up?`<span class="pk-n">+${up}</span>`:''}</button>`;};
  p.innerHTML=`<div class="pk-head"><h2>Pack</h2><div class="pk-stats"><span><b>${t.ac}</b> AC</span><span><b>${t.dmg}</b> damage</span><span><b>${G.hp}/${G.maxHp}</b> health</span></div></div>
    <div class="pk-doll"><div class="pd-fig"><span class="fig" data-fig="me" data-px="240"></span>${t.rare||t.legendary?`<div class="pk-set">${t.rare?'<span class="rare">Rare set</span> ':''}${t.legendary?'<span class="legendary">Legendary set</span>':''}</div>`:''}</div>${DOLL_ORDER.map(slotHTML).join('')}</div>
    <div class="pk-tabs" role="tablist"></div><div class="pk-list scr"></div><div class="pk-info" aria-live="polite"></div>
    <div class="pk-acts"><button class="btn" id="pk-do"></button><button class="btn btn-red" id="inv-close">Close</button></div>`;
  ov.classList.add('open');
  const list=p.querySelector('.pk-list');list.onscroll=()=>packFade(list);
  document.getElementById('inv-close').onclick=closeGeneric;
  document.getElementById('pk-do').onclick=e=>{const a=packAction(),keys=e.detail===0,i=[...list.children].findIndex(q=>q.classList.contains('sel'));if(!a.run||a.off)return;a.run();
    if(keys&&overlayOpen()){const L=document.querySelectorAll('.pk-list .pk-item');(L[Math.max(0,Math.min(i,L.length-1))]||document.getElementById('inv-close')).focus();}};
  p.querySelectorAll('[data-slot]').forEach(el=>el.onclick=e=>{ // show what is worn there, and light up what else would fit
    PACK.pick={slot:el.dataset.slot};if(PACK.tab!=='gear'&&packItems('gear').length){PACK.tab='gear';packList();}else packPicked();
    const fit=list.querySelector('.pk-item:not(.dim)');if(fit&&fit.scrollIntoView)fit.scrollIntoView({block:'nearest'});packReach(e);});
  packList();list.scrollTop=top;if(!again)packFit();packFade(list);
}
function packFit(){ // when there is more than fits under the full figure, the figure makes room
  const p=document.getElementById('generic-panel'),list=p.querySelector('.pk-list');if(!list||!p.classList.contains('pack'))return;
  p.classList.remove('tight');const most=Math.max(packItems('gear').length,packItems('supplies').length);
  const room=list.clientHeight;
  p.classList.toggle('tight',room<180||Math.ceil(most/4)*90-6>room);packFade(list); // 180: room for the longest words below, too
}
function packFade(L){L.classList.toggle('more',L.scrollHeight-L.scrollTop-L.clientHeight>6);L.classList.toggle('less',L.scrollTop>6);}
const packReach=e=>{if(e.detail===0){const b=document.getElementById('pk-do');if(b.style.visibility!=='hidden'&&!b.disabled)b.focus();}}; // chosen with a key: the next press acts
function packList(){
  const p=document.getElementById('generic-panel'),list=p.querySelector('.pk-list'),tabs=p.querySelector('.pk-tabs'),R=packRelics();if(PACK.tab==='relics'&&!R.length)PACK.tab='gear';const L=packItems(PACK.tab);
  tabs.classList.toggle('three',!!R.length);
  tabs.innerHTML=[['gear','Gear'],['supplies','Supplies']].map(([id,name])=>{const I=packItems(id);return `<button role="tab" class="pk-tab" data-tab="${id}" aria-selected="${PACK.tab===id}">${name} <span>${I.length}</span>${I.some(isUpgrade)?' <span class="up">⬆</span>':''}</button>`;}).join('')+(R.length?`<button role="tab" class="pk-tab" data-tab="relics" aria-selected="${PACK.tab==='relics'}">Relics <span>${R.length}</span></button>`:'');
  tabs.querySelectorAll('.pk-tab').forEach(el=>el.onclick=e=>{if(PACK.tab===el.dataset.tab)return;PACK.tab=el.dataset.tab;PACK.pick=null;PACK.said='';sfx('click');packList();list.scrollTop=0;packFade(list);if(e.detail===0)tabs.querySelector('[aria-selected=true]').focus();});
  list.innerHTML=PACK.tab==='relics'?R.map(id=>`<button class="pk-item" data-relic="${id}"${isAwake(id)?" data-awake":""} style="border-color:${relic(id)?'#9fe0d0':'#4f8f86'}" aria-label="${attr(RELICS[id].name+(relic(id)?', worn':'')+(isAwake(id)?', awakened':''))}"><span class="ic">${relicPic(id)}</span><span class="nm">${RELICS[id].name}</span>${relic(id)?'<span class="pk-n">✓</span>':''}</button>`).join(''):L.map(n=>{const it=ITEMS[n];
    return `<button class="pk-item" data-item="${attr(n)}" style="${it.rarity?`border-color:${it.col}`:''}" aria-label="${attr(n+(G.inv[n]>1?', '+G.inv[n]:'')+(isUpgrade(n)?', upgrade':''))}"><span class="ic">${it.sym}</span><span class="nm">${plainName(n)}</span>${G.inv[n]>1?`<span class="pk-n">×${G.inv[n]}</span>`:''}${isUpgrade(n)?'<span class="pk-up">⬆</span>':''}</button>`;}).join('')
    ||`<p class="pk-hush">${PACK.tab==='gear'?'No spare gear.':'No potions, scrolls or flasks.'}</p>`;
  list.querySelectorAll('.pk-item').forEach(el=>el.onclick=e=>{PACK.pick=el.dataset.relic?{relic:el.dataset.relic}:{item:el.dataset.item};sfx('click');packPicked();if(el.scrollIntoView)el.scrollIntoView({block:'nearest'});packReach(e);});
  packPicked();
}
function packPicked(){ // only the words and the button change, so nothing moves under your thumb
  const p=document.getElementById('generic-panel'),{item,slot,relic:id}=PACK.pick||{},a=packAction(),b=document.getElementById('pk-do');
  p.querySelectorAll('.pk-item').forEach(el=>{const on=id?el.dataset.relic===id:!!item&&el.dataset.item===item;el.classList.toggle('sel',on);el.classList.toggle('dim',!!slot&&!!el.dataset.item&&ITEMS[el.dataset.item].slot!==slot);});
  p.querySelectorAll('.pd-slot').forEach(el=>el.classList.toggle('sel',el.dataset.slot===slot));
  p.querySelector('.pk-info').innerHTML=packAbout();
  b.style.visibility=a.label?'':'hidden';b.textContent=a.label||'';b.disabled=!!a.off;
  packFade(p.querySelector('.pk-list'));
}
window.addEventListener('resize',()=>{if(!overlayOpen())return;packFit();document.querySelectorAll('#generic-panel .scr').forEach(packFade);});
