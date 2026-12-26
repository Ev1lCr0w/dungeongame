"use strict";
// ═══════════════════════════════════════════════════════════════
//  VOICES: which recording belongs to what happens, and where it comes from
//  sfx(type,{id,at}) in game.js asks voice() first and plays the old beep only if no recording is ready.
//  hear() and say() have no beep behind them: they add sounds the old game never made.
//  Nothing here may draw from the seeded numbers (RAND, rnd, R0).
// ═══════════════════════════════════════════════════════════════
const HEARD={click:'click',dice:'dice',hit:'blunt',crit:'crit',miss:'miss',spell:'arcane-cast',fire:'fire-hit',heal:'heal',gold:'gold',levelup:'levelup',death:'toll',victory:'levelup',
  descend:'stairs',buy:'gold',shop:'page',enemyhit:'fist',heartbeat:'heartbeat',door:'door',whoop:'levelup',bosshorn:'boss'};
const BEAST={mindflayer:'horror',tgoblin:'goblin',wolf:'wolf',rat:'rat',bat:'bat',goblin:'goblin',skeleton:'skeleton',zombie:'zombie',orc:'orc',ogre:'ogre',troll:'troll',wraith:'wraith',vampire:'vampire',wyrmling:'wyrmling',mimic:'mimic',lich:'lich'};
const beastOf=e=>BEAST[e.id]||(/dragon$/.test(e.id||'')?'dragon':null);
const BLOWS={rat:'bite',bat:'bite',mimic:'bite',vampire:'bite',wolf:'bite',goblin:'blade',skeleton:'blade',orc:'axe',ogre:'blunt',troll:'claw'};
const ELEMENT={holy:'holy',radiant:'holy',force:'arcane'},elementOf=v=>ELEMENT[v]||(/^(fire|frost|lightning|acid|poison|necrotic|arcane)$/.test(v)?v:null);
const heroVoice=a=>`hero-${G.gender==='f'?'f':'m'}-${a}`;

// left or right of the hero, and how far off
function from(at){
  if(!at||typeof G==='undefined'||G.x===undefined)return{};
  const dx=at.x-G.x,d=Math.hypot(dx,at.y-G.y);return{pan:Math.max(-1,Math.min(1,dx/8))*.8,far:Math.max(0,Math.min(1,(d-1.5)/11))};
}
function hear(id,at,o){return !!id&&soundOn&&SND.play(id,{...from(at),...o});}
function voice(type,o={}){
  if(!SND.on)return false;if(!soundOn)return true;
  return SND.play(o.id||(type==='step'?stepOn():HEARD[type]),{...from(o.at),vol:o.vol||1,rate:o.rate||1,wait:o.wait||0});
}
const LASTSAID={};
function say(e,act,o){
  const b=e&&!e.decoy&&beastOf(e);if(!b||!SND.on)return false;
  const k=b+'-'+act,t=performance.now(),quiet={notice:1500,hurt:140,attack:90,die:60}[act];if(t-(LASTSAID[k]||-9e9)<quiet)return false;LASTSAID[k]=t;
  return hear(k,e,{rate:e.id==='tgoblin'?1.25:e.mini?.86:1,...o});
}
function stepOn(){const s=surfAt(G.x,G.y);return s==='water'||s==='ice'?'step-'+s:THEME.name==='Fungal Depths'?'step-moss':'step-stone';}

// your weapon, landing
function weaponKind(w){const n=(w&&w.name||'').toLowerCase();return w&&w.ranged||/bow/.test(n)?'arrow-hit':/axe/.test(n)?'axe':/staff|mace|hammer|club|maul|flail/.test(n)?'blunt':/fist|unarmed/.test(n)?'fist':'blade';}
function strikeSound(e,crit,w){
  const k=weaponKind(w);sfx(crit?'crit':'hit',{id:k,at:e});if(crit)hear('crit',e);
  if(/flametongue/i.test(w.name))hear('ignite',e,{vol:.6});else if(/frost brand/i.test(w.name))hear('frost-hit',e,{vol:.6});
}
const swingSound=w=>hear(/axe|blunt/.test(weaponKind(w))?'swing-heavy':'swing-light');
function castSound(name,sp){
  if(sp.skill)return{id:{Roar:'warcry',Shadowstep:'teleport','Pinning Shot':'bow','Rain of Arrows':'bow',Banner:'warcry','Lay Trap':'lever',Snare:'lever'}[name]||'swing-heavy'};
  const el=elementOf(sp.vfx);return{id:name==='Shield Spell'?'shield':name==='Misty Step'?'teleport':sp.vfx==='heal'?'holy-cast':name==='Toll the Dead'?'necrotic-cast':(el||'arcane')+'-cast'};
}
function landSound(name,sp,t){
  if(sp.skill){if(/Shot|Arrows/.test(name))hear('arrow-hit',t);return;}
  if(name==='Toll the Dead'){hear('toll',t,{vol:.7});hear('necrotic-hit',t);return;}
  const el=elementOf(sp.vfx);if(el&&sp.vfx!=='heal')hear(name==='Fireball'?'explosion':el+'-hit',t);
}
function trapSound(t){return{id:{spike:'spikes',flame:'fire-hit',frost:'frost-hit',gas:'poison-hit'}[t.type]||'spikes',at:t};}
// a foe's blow, landing on you
function blowSound(e,crit){const b=beastOf(e);hear(BLOWS[b]||'claw',e);if(crit)hear('crit',null,{vol:.7});}
function areaSound(e,p){
  const el=elementOf(p.el)||'arcane',c=XY(p.tiles[p.tiles.length>>1]),at={x:c[0],y:c[1]};
  if(p.k==='breath'||p.k==='storm'||p.k==='lunge')say(e,'attack');if(p.k==='blast')say(e,'notice');
  if(p.k==='breath'&&el==='fire')hear('fire-cast',e);if(p.k==='smash')hear('blunt',at);
  return{id:{breath:el+'-hit',storm:'necrotic-hit',smash:'quake',dive:'quake',hurl:'boulder',blast:'arcane-hit',lunge:'claw',sweep:'axe',ambush:'blade',volley:'arrow-hit',blaze:'fire-hit'}[p.k]||'blunt',at};
}
// a dragon swells the turn before it breathes, and you can hear it
function breathIn(e){if(e.plan&&e.plan.k==='breath'&&inView(e))hear('dragon-inhale',e,{rate:e.id==='wyrmling'?1.45:1,wait:.25});}

// ── MUSIC AND BACKGROUND ── looked at three times a second; true while the recordings have it in hand
const PLACES={'Stone Halls':'stone','Fungal Depths':'fungal','Ember Reaches':'ember','Necropolis':'sanctum'};
function themeNow(){
  if(getComputedStyle(document.getElementById('s-game')).display==='none')return'title';
  if(gameOver||!G.cls)return null;
  if(document.querySelector('#generic-overlay.open #shop-leave'))return'shop';
  if(FIGHT){const boss=ENEMIES.filter(e=>!e.dead&&e.boss&&e.aware);return boss.some(e=>e.finalBoss)?'lich':boss.length?'boss':'combat';}
  return PLACES[THEME.name];
}
function soundtrack(){
  if(!SND.on)return false;
  const t=themeNow(),place=t&&t!=='title'?PLACES[THEME.name]:null;
  SND.music(t);SND.bed(place);if(place)SND.room(place);return !SND.themeLost;
}
function soundLevels(){SND.level({music:Math.min(1,OPTS.music/.4),fx:Math.min(2,OPTS.sfx/.45),bed:OPTS.bed===undefined?.5:OPTS.bed});}
function setSound(on){soundOn=on;OPTS.mute=!on;optsSave();SND.mute(!on);}
// ears open on the first touch, and again after a phone has put the page to sleep
function openEars(){
  if(!SND.on&&SND.start()){soundLevels();SND.mute(!soundOn);SND.loaded().then(keepForOffline);}else SND.start();
  if(AC&&AC.state==='suspended')AC.resume().catch(()=>{});
}
function keepForOffline(){if('serviceWorker' in navigator)navigator.serviceWorker.ready.then(r=>r.active&&r.active.postMessage('keep the sounds')).catch(()=>{});}
for(const ev of ['pointerdown','touchend','click','keydown'])document.addEventListener(ev,openEars,true);
document.addEventListener('visibilitychange',()=>SND.sleep(document.hidden));
