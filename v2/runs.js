"use strict";
// ═══════════════════════════════════════════════════════════════
//  RUNS — nobody loses a hero by accident
//  A run and a daily each have a place of their own. Neither is replaced without asking, nor by another tab unseen.
// ═══════════════════════════════════════════════════════════════
const DAILY_KEY='dreadlich_v2_daily';
const slotKey=()=>G&&G.daily?DAILY_KEY:SAVE_KEY;
const TAB=Math.random().toString(36).slice(2); // who wrote a save
let STALE=null; // set once another tab has taken this run's place: nothing more is saved from here
function runIn(key){ // the hero waiting there, if the save is whole enough to play
  try{const d=JSON.parse(localStorage.getItem(key)||'null');return d&&d.g&&d.g.name&&d.g.cls&&Array.isArray(d.map)?d.g:null;}catch(e){return null;}
}
const plain=s=>String(s).replace(/[<>&"]/g,'');
const dayName=n=>{const y=Math.floor(n/10000),m=Math.floor(n/100)%100,d=n%100;return new Date(y,m-1,d).toLocaleDateString(undefined,{day:'numeric',month:'long'});};

// Asks before `go` puts a new hero where one is still playing. The old run is only replaced once the new one truly begins.
function askFirst(key,go,what='Start a new hero'){
  const r=runIn(key);if(!r){go();return;}
  const ov=document.getElementById('generic-overlay'),p=document.getElementById('generic-panel'),n=plain(r.name),old=r.daily&&r.daily!==true&&r.daily!==todaySeed();
  p.style.borderColor='';p.innerHTML=`<h2>${r.daily?(old?'An earlier daily is unfinished':'Your daily is unfinished'):'You have a run in progress'}</h2>
    <div class="choice-list">
      <div class="choice" data-run="on"><h4>▶ Continue with ${n}</h4><p>Level ${r.level} ${CLASS_BY_ID[r.cls]?CLASS_BY_ID[r.cls].name:''}, on floor ${r.floor}${old?`, from ${dayName(r.daily)}`:''}.</p></div>
      <div class="choice" data-run="new"><h4>${r.daily?"Start today's daily again":what}</h4><p>This ends ${n}'s run for good.</p></div>
    </div><div class="panel-actions"><button class="btn btn-sm" id="run-close">Back</button></div>`;
  if(old)p.querySelector('[data-run="new"] h4').textContent="Start today's daily";
  ov.classList.add('open');document.getElementById('run-close').onclick=closeGeneric;
  p.querySelector('[data-run="on"]').onclick=()=>{closeGeneric();resume(key);};
  p.querySelector('[data-run="new"]').onclick=()=>{closeGeneric();go();};
}
function resume(key){
  if(loadGame(key))return;
  clearSave(key);showRuns();alert('That run could not be loaded.');
}
function showRuns(){ // what the title screen offers
  const r=runIn(SAVE_KEY),c=document.getElementById('btn-continue');c.style.display=r?'':'none';
  if(r)c.textContent=`▶ Continue — ${r.name} · Floor ${r.floor} · Lv ${r.level}`;
  document.getElementById('btn-daily').textContent=runIn(DAILY_KEY)?'📅 Continue daily':'📅 Daily challenge';
}

// ── NOWHERE TO SAVE ── some browsers, and some private windows, keep nothing for the game. Say so while it still matters.
const NO_SAVE='This browser is not letting the game save. You can play, but your hero is lost when you close or reload the page.';
let SAVES=(()=>{try{localStorage.setItem('dreadlich_v2_try','1');const ok=localStorage.getItem('dreadlich_v2_try')==='1';localStorage.removeItem('dreadlich_v2_try');return ok;}catch(e){return false;}})(),toldNoSave=false;
function saveFailed(){ // a save was refused: from the start, or because the browser has run out of room
  SAVES=false;if(toldNoSave)return;toldNoSave=true;msg(NO_SAVE,'warn');
}
function showSaving(){const n=document.getElementById('save-note');n.style.display=SAVES?'none':'';n.textContent=SAVES?'':NO_SAVE;}
addEventListener('beforeunload',e=>{if(!SAVES&&G&&G.cls&&!gameOver&&!STALE)e.preventDefault();}); // the browser asks before the page goes

// ── ANOTHER TAB ──
function overtaken(name){ // another tab has saved over this run (or ended it, if there is no name)
  STALE={name};const el=document.getElementById('tab-note');
  el.innerHTML=`<div class="tab-card"><h2>${name?'Playing in another tab':'This run ended in another tab'}</h2><p>${name?(name===G.name?`${plain(name)}'s run has gone on in another tab. Only one of the two can be kept.`:`Another tab has started a new run with ${plain(name)}. Only one of the two can be kept.`):`${plain(G.name)}'s run is over. Nothing you do here would be kept.`}</p><div class="panel-actions">${name?`<button class="btn" id="tab-here">Keep playing ${plain(G.name)} here</button>`:''}<button class="btn btn-sm" id="tab-leave">Go to the title</button></div></div>`;
  el.style.display='flex';
  if(name)document.getElementById('tab-here').onclick=()=>{STALE=null;el.style.display='none';(function claim(){if(busy||TURN_PENDING){setTimeout(claim,120);return;}saveGame();})();};
  document.getElementById('tab-leave').onclick=()=>location.reload();
}
addEventListener('storage',e=>{ // only ever told of what other tabs do
  if(document.getElementById('s-game').style.display!=='flex'){showRuns();return;}
  if(STALE||gameOver||!G||!G.cls||e.key!==slotKey())return;
  if(!e.newValue){overtaken(null);return;}
  try{const d=JSON.parse(e.newValue);if(d.tab!==TAB)overtaken(d.g.name);}catch(x){}
});

// Dailies used to share the one place. Give an unfinished one its own.
(function(){const r=runIn(SAVE_KEY);if(r&&r.daily&&!runIn(DAILY_KEY)){try{localStorage.setItem(DAILY_KEY,localStorage.getItem(SAVE_KEY));localStorage.removeItem(SAVE_KEY);}catch(e){}}})();
showRuns();showSaving();
