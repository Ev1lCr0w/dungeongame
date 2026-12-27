"use strict";
// ═══════════════════════════════════════════════════════════════
//  SHEET — the character sheet and the hall of legends: pages to read, with their button always in reach
// ═══════════════════════════════════════════════════════════════
const fact=(v,label,col)=>`<div class="fact"><b${col?` style="color:${col}"`:''}>${v}</b><span>${label}</span></div>`;
const noted=(title,body)=>body?`<div class="noted"><h3>${title}</h3><p>${body}</p></div>`:'';
function readPage(kind,html){ // → the panel, with its one list ready to scroll
  const ov=document.getElementById('generic-overlay'),p=document.getElementById('generic-panel');
  p.className='panel fit plain '+kind;p.innerHTML=html;ov.classList.add('open');
  const L=p.querySelector('.scr');L.onscroll=()=>packFade(L);packFade(L);return p;
}

// ── THE CHARACTER ──
function drawSheet(){
  const t=gearTotals(),sb=setBonuses(),cls=Object.keys(G.classLevels).map(id=>`${CLASS_BY_ID[id].name} ${G.classLevels[id]}`).join(' / '),paths=Object.keys(G.path||{}).map(c=>PATHS[c].find(q=>q[0]===G.path[c])[1]);
  const defs=[];
  if(G.fireResist)defs.push('fire resistance');
  if(G.dodge)defs.push(Math.round(G.dodge*100)+'% dodge');
  if(G.race.id==='elf')defs.push('18% Fey Step dodge');
  if(G.regenItem)defs.push(`regenerate ${G.regenItem} a turn in fights and on new ground`);
  if(t.save>0)defs.push(`+${t.save} saves`);
  if(G.raging)defs.push('rage: half damage');
  if(G.race.id==='dwarf')defs.push('poison resist, +2 CON saves');
  if(rawAC()>20)defs.push('AC past 20 counts a third');
  const facts=[fact(t.ac,'AC'),fact(signed(t.hit),'to hit'),fact(t.dmg,'damage'),fact(`${G.hp}/${G.maxHp}${G.tempHP?` +${G.tempHP}`:''}`,'health'),fact(signed(profBonus(G.level)),'proficiency'),...(G.spells?[fact(spellDC(G),'spell DC')]:[]),...(G.maxSlots?[fact(`${G.slots}/${G.maxSlots}`,'spell slots')]:[]),fact(G.gold,'gold'),fact(G.kills||0,'kills'),fact(G.floor,'floor')];
  const p=readPage('sheet',`<div class="pk-head"><h2>${G.name.replace(/[<&]/g,'')}</h2><div class="pk-stats"><span>${G.race.name}</span><span>${cls}</span><span>level <b>${G.level}</b></span></div></div>
    <div class="scr" data-read tabindex="-1">
      <div class="stat-row">${STAT_NAMES.map(s=>{const v=G.stats[s];return `<div class="sbox"><div class="sn">${s}</div><div class="sv">${v}</div><div class="sm">${signed(mod(v))}</div></div>`;}).join('')}</div>
      <div class="facts">${facts.join('')}</div>
      <div class="notes">
      ${noted('Defenses',defs.length?defs.join(', ').replace(/^./,q=>q.toUpperCase()):'None beyond your armor')}
      ${noted('Features',(G.activeFeats||[]).map(f=>FEAT_NAMES[f]||f).concat(G.featsTaken||[]).join(', '))}
      ${noted('Lineage',G.race.trait)}
      ${noted('Path',paths.join(', '))}
      ${noted('Powers',(G.powers||[]).join(', '))}
      ${noted('Spells',(G.spells||[]).join(', '))}
      ${PET?noted(PET.name,PET.downed?'Your wolf is down':`Your wolf, ${PET.hp} of ${PET.maxHp} health`):''}
      ${noted('Relics',(G.relicsOn||[]).map(id=>`<b>${RELICS[id].name}:</b> ${relicAbout(id)}${isAwake(id)?' '+RELICS[id].more:''}`).join('<br>'))}
      ${G.ng?noted(`New Game+${G.ng}`,(G.curses||[]).map(c=>`<b>${CURSES[c][0]}:</b> ${CURSES[c][2]} ${CURSES[c][3]}`).join('<br>')||'No curses'):''}
      </div>
      <div class="worn">${DOLL_ORDER.map(s=>{const n=wornIn(s),it=ITEMS[n];return `<div class="${n?'':'none'}"><span class="ic">${it&&it.sym||SLOT_ICONS[s]}</span><span style="${it&&it.rarity?`color:${it.col}`:''}">${n||`no ${s}`}</span></div>`;}).join('')}</div>
      <p class="sets">Rare set <b>${setCount('rare')} of 3</b><span></span>Legendary set <b>${setCount('legendary')} of 3</b>${sb.ac?`<br>Your set gives +${sb.ac} AC and +${sb.save} saves${sb.atk?`, and +${sb.atk} to hit`:''}`:''}</p>
    </div>
    <div class="pk-acts"><button class="btn" id="cs-pack">Open pack</button><button class="btn btn-red" id="cs-close">Close</button></div>`);
  p.querySelector('#cs-close').onclick=closeGeneric;
  p.querySelector('#cs-pack').onclick=()=>{closeGeneric();openInventory();};
}

// ── THE HALL ──
let HALL_TAB='';
function drawHall(tab){
  const runs=runsLoad(),b=bestStats(),earned=achvLoad(),got=ACHV.filter(a=>earned[a.id]).length;HALL_TAB=tab||(runs.length?'runs':'deeds');
  const so=statsLoad(),COUNT={goblin_bane:['goblinKills',25],dragonslayer:['dragonKills',5],coward:['screams',10]},safe=s=>String(s).replace(/[<&]/g,'');
  const heroes=()=>runs.length?`<div class="runs">${runs.slice(0,10).map(r=>`<div class="run${r.result==='won'?' won':''}"><div><b>${r.result==='won'?'⚜':'☠'} ${safe(r.n)}</b><small>${r.ng?`New Game+${r.ng}, `:''}${r.daily?'daily, ':''}${r.diff==='hard'?'hardcore, ':''}${r.date}</small></div><p>${r.race} ${r.cls}${/\d/.test(r.cls)?'':`, level ${r.lvl}`}. Floor ${r.floor}, ${r.kills||0} kills, ${r.gold}g${r.cause?`. Slain by ${safe(r.cause)}`:''}.</p></div>`).join('')}</div>`:'<p class="pk-hush">No runs yet. Forge a hero and descend!</p>';
  const deeds=()=>`<div class="deeds">${[...ACHV].sort((x,y)=>!!earned[y.id]-!!earned[x.id]).map(a=>{const has=!!earned[a.id],c=!has&&COUNT[a.id];
    return `<div class="deed${has?' has':''}"><span class="de">${has?a.emoji:'🔒'}</span><div><b>${a.name}</b><p>${a.desc}${c?` <i>${Math.min(c[1],so[c[0]]||0)} of ${c[1]}</i>`:''}</p></div></div>`;}).join('')}</div>`;
  const p=readPage('hall',`<div class="pk-head"><h2>Hall of legends</h2>${b?`<div class="pk-stats"><span><b class="gold">${b.wins}</b> of ${b.total} won</span></div>`:''}</div>
    <div class="pk-tabs" role="tablist">${[['runs','Heroes',runs.slice(0,10).length],['deeds','Deeds',`${got} of ${ACHV.length}`]].map(([id,n,c])=>`<button role="tab" class="pk-tab" data-tab="${id}" aria-selected="${HALL_TAB===id}">${n} <span>${c}</span></button>`).join('')}</div>
    <div class="scr" data-read tabindex="-1">${HALL_TAB==='runs'?(b?`<div class="facts">${fact(b.depth,'deepest floor')}${fact(b.kills,'most kills')}${fact(b.gold,'most gold')}${so.ngWon?fact('+'+so.ngWon,'best New Game+'):''}</div>`:'')+heroes():deeds()}</div>
    <div class="pk-acts"><span></span><button class="btn btn-red" id="hall-close">Close</button></div>`);
  p.querySelector('#hall-close').onclick=closeGeneric;
  p.querySelectorAll('.pk-tab').forEach(el=>el.onclick=e=>{if(HALL_TAB===el.dataset.tab)return;sfx('click');drawHall(el.dataset.tab);if(e.detail===0)document.querySelector('.hall [aria-selected=true]').focus();});
}
