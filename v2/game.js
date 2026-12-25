"use strict";
// ═══════════════════════════════════════════════════════════════
//  SEEDABLE RNG — Daily Challenge gives everyone the same dungeon
// ═══════════════════════════════════════════════════════════════
let RAND=Math.random;
function mulberry32(a){return function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296;};}
function srand(seed){RAND=mulberry32(seed>>>0);}
// In a daily, each floor and each shop is dealt from its own seed, so that nothing a hero does, owns or rolls can change it.
const dailyDay=()=>G.daily===true?todaySeed():G.daily; // runs begun before the day was kept say only `true`
function dealDaily(what){if(G.daily)srand(Math.imul(dailyDay()^Math.imul(what+1,0x9E3779B1),0x85EBCA6B)^((G.ng||0)*7919));}
const freeDice=()=>{if(G.daily)RAND=Math.random;}; // fights stay as chancy as ever
function todaySeed(){const d=new Date();return d.getFullYear()*10000+(d.getMonth()+1)*100+d.getDate();}

// ═══════════════════════════════════════════════════════════════
//  SOUND ENGINE (synthesized — no external files)
// ═══════════════════════════════════════════════════════════════
let AC=null,masterGain=null,musicGain=null,soundOn=true,MUS_BUS=false;
// persisted volume options
function optsLoad(){try{return Object.assign({sfx:0.45,music:0.2},JSON.parse(localStorage.getItem('dnd_opts')||'{}'));}catch(e){return{sfx:0.45,music:0.2};}}
let OPTS=optsLoad();
function optsSave(){try{localStorage.setItem('dnd_opts',JSON.stringify(OPTS));}catch(e){}}
function applyVolumes(){
  if(!AC)return;
  masterGain.gain.value=OPTS.sfx;          // effects bus
  musicGain.gain.cancelScheduledValues(AC.currentTime);
  musicGain.gain.value=OPTS.music;         // music bus
}
function initAudio(){
  if(AC)return;
  try{
    AC=new (window.AudioContext||window.webkitAudioContext)();
    masterGain=AC.createGain();masterGain.connect(AC.destination);           // sfx bus
    musicGain=AC.createGain();musicGain.connect(AC.destination);             // music bus (independent)
    applyVolumes();
  }catch(e){}
}
// duck the music for a beat whenever a sound effect plays (DJ-style sidechain)
function duckMusic(){
  if(!AC||!musicGain)return;
  const t=AC.currentTime,g=musicGain.gain,base=OPTS.music;
  g.cancelScheduledValues(t);
  g.setValueAtTime(Math.min(g.value,base),t);
  g.setTargetAtTime(base*0.27,t,0.012);   // fast dip out of the way
  g.setTargetAtTime(base,t+0.25,0.15);    // smooth recovery
}
function tone(freq,dur,type='sine',vol=0.3,slideTo=null,delay=0){
  if(!AC||!soundOn)return;
  const t=AC.currentTime+delay;
  const o=AC.createOscillator(),g=AC.createGain();
  o.type=type;o.frequency.setValueAtTime(freq,t);
  if(slideTo)o.frequency.exponentialRampToValueAtTime(Math.max(20,slideTo),t+dur);
  g.gain.setValueAtTime(0.0001,t);
  g.gain.exponentialRampToValueAtTime(vol,t+0.012);
  g.gain.exponentialRampToValueAtTime(0.0001,t+dur);
  o.connect(g);g.connect(MUS_BUS&&musicGain?musicGain:masterGain);o.start(t);o.stop(t+dur+0.03);
}
function noise(dur,vol=0.3,filterFreq=1000,delay=0){
  if(!AC||!soundOn)return;
  const t=AC.currentTime+delay;
  const len=Math.floor(AC.sampleRate*dur);
  const buf=AC.createBuffer(1,len,AC.sampleRate);
  const data=buf.getChannelData(0);
  for(let i=0;i<len;i++)data[i]=RAND()*2-1;
  const n=AC.createBufferSource();n.buffer=buf;
  const f=AC.createBiquadFilter();f.type='lowpass';f.frequency.value=filterFreq;
  const g=AC.createGain();g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(0.0001,t+dur);
  n.connect(f);f.connect(g);g.connect(MUS_BUS&&musicGain?musicGain:masterGain);n.start(t);n.stop(t+dur);
}
function sfx(type){
  if(!AC||!soundOn)return;
  duckMusic();
  switch(type){
    case 'click': tone(440,0.06,'square',0.12,660); break;
    case 'dice': for(let i=0;i<5;i++)noise(0.035,0.16,2600,i*0.05); break;
    case 'hit': noise(0.12,0.32,800); tone(150,0.1,'sawtooth',0.18,80); break;
    case 'crit': noise(0.2,0.42,1300); tone(200,0.18,'sawtooth',0.28,90); tone(950,0.22,'square',0.14,1500,0.02); break;
    case 'miss': noise(0.1,0.13,500); break;
    case 'spell': tone(620,0.25,'sine',0.22,1240); tone(940,0.25,'sine',0.13,1880,0.03); break;
    case 'fire': noise(0.4,0.4,950); tone(120,0.4,'sawtooth',0.24,55); break;
    case 'heal': tone(523,0.18,'sine',0.2,784); tone(659,0.22,'sine',0.16,988,0.06); tone(784,0.25,'sine',0.14,1175,0.12); break;
    case 'gold': tone(988,0.08,'square',0.22,1319); tone(1319,0.1,'square',0.18,1760,0.05); break;
    case 'levelup': [523,659,784,1047].forEach((f,i)=>tone(f,0.3,'triangle',0.22,f*1.5,i*0.09)); break;
    case 'death': tone(220,0.85,'sawtooth',0.32,52); noise(0.6,0.18,400,0.1); break;
    case 'victory': [523,659,784,1047,1319].forEach((f,i)=>tone(f,0.5,'triangle',0.26,f*1.2,i*0.13)); break;
    case 'step': tone(95,0.05,'sine',0.08,72); break;
    case 'descend': tone(320,0.5,'sine',0.2,80); noise(0.4,0.13,600,0.1); break;
    case 'buy': tone(660,0.08,'square',0.16,880); tone(880,0.1,'square',0.13,1100,0.06); break;
    case 'shop': [392,523,659].forEach((f,i)=>tone(f,0.3,'triangle',0.18,f*1.3,i*0.1)); break;
    case 'enemyhit': noise(0.1,0.22,600); tone(120,0.12,'sawtooth',0.16,70); break;
    case 'heartbeat': tone(58,0.11,'sine',0.5,38); tone(52,0.1,'sine',0.38,34,0.16); break;
    case 'door': noise(0.16,0.22,300); tone(84,0.28,'sawtooth',0.13,58); tone(160,0.07,'square',0.06,120,0.14); break;
    case 'whoop': whoopVoice(); break;
    case 'bosshorn': tone(62,1.1,'sawtooth',0.28,58); tone(93,1.0,'sawtooth',0.16,88,0.08); tone(55,0.16,'sine',0.5,36,0.02); noise(0.3,0.1,900,0.1); break;
    case 'scream': screamVoice(); break;
  }
}
// a properly throaty shriek: detuned saw "vocal cords" driven through rasp
// distortion and vocal-formant bandpass filters, with vibrato and breath
function screamVoice(){
  if(!AC||!soundOn)return;
  const t=AC.currentTime,dur=0.85;
  const out=AC.createGain();out.gain.value=0.85;out.connect(masterGain);
  // rasp (soft clipping)
  const ws=AC.createWaveShaper();
  const curve=new Float32Array(256);
  for(let i=0;i<256;i++){const x=i/128-1;curve[i]=Math.tanh(2.6*x);}
  ws.curve=curve;
  // parallel formants shape it into a human "aaiiee"
  const mix=AC.createGain();mix.gain.value=1;mix.connect(out);
  [[950,7,1],[1500,9,0.7],[2900,11,0.5]].forEach(([f,q,g])=>{
    const bp=AC.createBiquadFilter();bp.type='bandpass';bp.frequency.value=f;bp.Q.value=q;
    const gg=AC.createGain();gg.gain.value=g;
    ws.connect(bp);bp.connect(gg);gg.connect(mix);
  });
  // panicky vibrato that widens as breath runs out
  const lfo=AC.createOscillator();
  lfo.frequency.setValueAtTime(6.5,t);lfo.frequency.linearRampToValueAtTime(9.5,t+dur);
  const lfoG=AC.createGain();lfoG.gain.setValueAtTime(18,t);lfoG.gain.linearRampToValueAtTime(48,t+dur);
  lfo.connect(lfoG);
  // three detuned "vocal cords": sharp rise, held wail, dying fall
  [0,9,-7].forEach(det=>{
    const o=AC.createOscillator();o.type='sawtooth';o.detune.value=det;
    o.frequency.setValueAtTime(480,t);
    o.frequency.exponentialRampToValueAtTime(1080,t+0.08);
    o.frequency.setValueAtTime(1080,t+0.08);
    o.frequency.exponentialRampToValueAtTime(920,t+0.5);
    o.frequency.exponentialRampToValueAtTime(410,t+dur);
    lfoG.connect(o.frequency);
    const g=AC.createGain();
    g.gain.setValueAtTime(0.0001,t);
    g.gain.exponentialRampToValueAtTime(0.42,t+0.05);
    g.gain.setValueAtTime(0.42,t+0.5);
    g.gain.exponentialRampToValueAtTime(0.0001,t+dur);
    o.connect(g);g.connect(ws);
    o.start(t);o.stop(t+dur+0.05);
  });
  lfo.start(t);lfo.stop(t+dur+0.05);
  noise(0.5,0.11,4200,0.03);          // breathiness
  tone(660,0.14,'sine',0.05,460,dur); // little gasp after
}
// an ecstatic two-note "WOO-HOO!" for striking it rich
function whoopVoice(){
  if(!AC||!soundOn)return;
  const t=AC.currentTime;
  [[380,760,0],[470,1000,0.16]].forEach(([f0,f1,d])=>{
    [0,8].forEach(det=>{
      const o=AC.createOscillator();o.type='sawtooth';o.detune.value=det;
      o.frequency.setValueAtTime(f0,t+d);
      o.frequency.exponentialRampToValueAtTime(f1,t+d+0.12);
      o.frequency.exponentialRampToValueAtTime(f1*0.85,t+d+0.21);
      const bp=AC.createBiquadFilter();bp.type='bandpass';bp.frequency.value=1150;bp.Q.value=2.4;
      const g=AC.createGain();
      g.gain.setValueAtTime(0.0001,t+d);
      g.gain.exponentialRampToValueAtTime(0.3,t+d+0.03);
      g.gain.exponentialRampToValueAtTime(0.0001,t+d+0.23);
      o.connect(g);g.connect(bp);bp.connect(masterGain);
      o.start(t+d);o.stop(t+d+0.26);
    });
  });
  noise(0.2,0.06,4200,0.02);
}
// ═══ REACTIVE MUSIC: one scheduler, four moods — title, explore, combat, boss ═══
const MUSIC={on:false,timer:null,step:0,mode:'title'};
const M_PROG=[ // [bass, chord tones…]
  [110.00,[220.00,261.63,329.63]],  // A minor
  [ 87.31,[220.00,261.63,349.23]],  // F major
  [ 98.00,[196.00,246.94,293.66]],  // G major
  [ 82.41,[207.65,246.94,329.63]],  // E major
];
const M_MELODY=[440,null,523.25,440,null,329.63,null,null, 349.23,null,440,null,523.25,null,null,null,
                392,null,493.88,587.33,null,493.88,null,null, 329.63,null,415.30,null,329.63,null,null,null];
const M_EXPLORE=[null,null,329.63,null,null,null,null,null, 293.66,null,null,null,261.63,null,null,null,
                 null,null,220,null,null,null,246.94,null, null,null,null,null,329.63,null,null,null];
function musicMode(){
  if(getComputedStyle(document.getElementById('s-game')).display==='none')return 'title';
  if(gameOver||typeof G==='undefined'||!G.cls)return 'silent';
  const bossVis=ENEMIES.some(e=>!e.dead&&e.boss&&VIS[e.y]&&VIS[e.y][e.x]);
  if(bossVis)return 'boss';
  const danger=ENEMIES.some(e=>!e.dead&&VIS[e.y]&&VIS[e.y][e.x]&&dist(e,G)<=8);
  return danger?'combat':'explore';
}
function musTick(){
  MUS_BUS=true;
  try{ musTickInner(); }finally{ MUS_BUS=false; }
}
function musTickInner(){
  const s=MUSIC.step++;
  const mode=musicMode();
  if(mode!==MUSIC.mode){MUSIC.mode=mode;MUSIC.step=0;} // restart phrase on mood change
  if(!soundOn||mode==='silent')return;
  const chord=M_PROG[(s>>3)%4];
  if(mode==='title'){
    if(s%8===0){tone(chord[0],2.9,'triangle',0.10,chord[0]*0.99);tone(chord[0]*2,2.9,'sine',0.045);}
    const arp=chord[1][[0,1,2,1][s%4]];
    tone(arp,0.34,'triangle',0.045,arp*0.995);
    const mel=M_MELODY[s%32];
    if(mel)tone(mel,0.62,'sine',0.075,mel*0.985);
  }else if(mode==='explore'){
    // sparse, held drones — the dungeon breathing
    const ch=M_PROG[(s>>4)%4];
    if(s%16===0)tone(ch[0],4.2,'sine',0.06,ch[0]*0.995);
    if(s%16===8)tone(ch[0]*1.5,2.2,'sine',0.03);
    const mel=M_EXPLORE[s%32];
    if(mel)tone(mel,1.1,'sine',0.04,mel*0.99);
  }else if(mode==='combat'){
    // driving minor pulse
    if(s%2===0)tone(chord[0],0.17,'triangle',0.085);
    if(s%8===0)tone(chord[0]/2>40?chord[0]/2:chord[0],1.4,'sawtooth',0.045,chord[0]*0.49);
    if(s%2===1){const arp=chord[1][[0,2,1,2][(s>>1)%4]];tone(arp*2,0.15,'square',0.026);}
    if(s%8===6)noise(0.05,0.07,3200); // hat tick
  }else if(mode==='boss'){
    // pounding fifths, war-drums, and a chromatic menace motif
    const root=(s%32)<16?82.41:77.78; // E → Eb, unsettling shift
    if(s%2===0){tone(root,0.22,'sawtooth',0.10,root*0.99);tone(root*1.5,0.22,'sawtooth',0.055);}
    if(s%4===0)tone(55,0.13,'sine',0.5,36);     // kick drum
    if(s%8===4)noise(0.09,0.13,2600);            // snare crack
    if(s%4===2){const mel=[329.63,311.13,293.66,311.13][(s>>2)%4];tone(mel,0.3,'square',0.05,mel*0.99);}
  }
}
function startMusic(){
  if(MUSIC.on||!AC)return;
  MUSIC.on=true;MUSIC.step=0;
  MUSIC.timer=setInterval(musTick,340);
}
function stopMusic(){
  if(MUSIC.timer)clearInterval(MUSIC.timer);
  MUSIC.timer=null;MUSIC.on=false;
}
// soft looping biome ambience, scheduled from the render loop
function playAmbience(){
  if(!AC||!soundOn)return;
  MUS_BUS=true;
  try{ playAmbienceInner(); }finally{ MUS_BUS=false; }
}
function playAmbienceInner(){
  const t=THEME.name;
  if(t==='Stone Halls'){ // distant water drips
    tone(1400,0.05,'sine',0.055,500); tone(900,0.08,'sine',0.04,300,0.1);
  }else if(t==='Fungal Depths'){ // wet squelch & spore puff
    tone(600,0.13,'sine',0.05,180); noise(0.07,0.028,900,0.06);
  }else if(t==='Ember Reaches'){ // fire crackle
    for(let i=0;i<3;i++)noise(0.03,0.05,2600,i*0.07+RAND()*0.05);
  }else{ // Necropolis — a faint mournful wail
    tone(196,1.5,'sine',0.032,150); tone(294,1.2,'sine',0.02,240,0.35);
  }
}
document.addEventListener('pointerdown',initAudio,{once:true});
document.addEventListener('keydown',initAudio,{once:true});
// browsers only allow audio after a gesture — start the scheduler on the first one
function maybeStartMusic(){
  if(AC&&!MUSIC.on)startMusic();
}
document.addEventListener('pointerdown',maybeStartMusic);
document.addEventListener('keydown',maybeStartMusic);

// ═══════════════════════════════════════════════════════════════
//  DATA
// ═══════════════════════════════════════════════════════════════
const STAT_NAMES=['str','dex','con','int','wis','cha'];
const STAT_FULL={str:'Strength',dex:'Dexterity',con:'Constitution',int:'Intelligence',wis:'Wisdom',cha:'Charisma'};

const RACES=[
  {id:'human',name:'Human',emoji:'🧑',m:'👨',f:'👩',mods:{str:1,dex:1,con:1,int:1,wis:1,cha:1},desc:'Versatile. +1 to every ability.',trait:'Resourceful: start with an extra Health Potion.'},
  {id:'elf',name:'High Elf',emoji:'🧝',m:'🧝‍♂️',f:'🧝‍♀️',mods:{dex:2,int:1},desc:'+2 DEX, +1 INT.',trait:'Fey Step: 18% to dodge any hit (DEX reflexes).'},
  {id:'dwarf',name:'Dwarf',emoji:'🧔',m:'🧔‍♂️',f:'🧔‍♀️',mods:{con:2,str:1},desc:'+2 CON, +1 STR.',trait:'Dwarven Resilience: +2 max HP per level, poison resist.'},
  {id:'halfling',name:'Halfling',emoji:'🧒',m:'👦',f:'👧',mods:{dex:2,cha:1},desc:'+2 DEX, +1 CHA.',trait:'Lucky: reroll natural 1s on attacks.'},
  {id:'halforc',name:'Half-Orc',emoji:'👹',mods:{str:2,con:1},desc:'+2 STR, +1 CON.',trait:'Savage Crits: critical hits deal an extra weapon die.'},
  {id:'dragonborn',name:'Dragonborn',emoji:'🐲',mods:{str:2,cha:1},desc:'+2 STR, +1 CHA.',trait:'Breath Weapon: a usable 2d6 fire cone (DEX save).'},
  {id:'tiefling',name:'Tiefling',emoji:'😈',mods:{cha:2,int:1},desc:'+2 CHA, +1 INT.',trait:'Hellish Rebuke: deal 1d6 fire to attackers who hit you.'},
];

// hd=hit die; primary ability for attacks; armor=base AC; dexCap=max dex to AC; weapon dmg
const CLASSES=[
  {id:'fighter',name:'Fighter',emoji:'⚔️',col:'#c9a227',hd:10,prim:'str',armor:16,dexCap:2,
    weapon:{name:'Longsword',dmg:'1d8',abil:'str'},
    feats:['second_wind','action_surge','extra_attack','improved_critical'],
    desc:'Master of arms. Heavy armor, extra attacks, self-healing Second Wind.'},
  {id:'barbarian',name:'Barbarian',emoji:'🪓',col:'#e74c3c',hd:12,prim:'str',armor:13,dexCap:3,
    weapon:{name:'Greataxe',dmg:'1d12',abil:'str'},
    feats:['rage','reckless','extra_attack','brutal_critical'],
    desc:'Unarmored fury. Massive HP, Rage for bonus damage & resistance.'},
  {id:'rogue',name:'Rogue',emoji:'🗡️',col:'#2ecc71',hd:8,prim:'dex',armor:13,dexCap:5,
    weapon:{name:'Rapier',dmg:'1d8',abil:'dex'},
    feats:['sneak_attack','cunning_dash','evasion','uncanny_dodge'],
    desc:'Precision killer. Sneak Attack devastates the unwary; nimble and evasive.'},
  {id:'ranger',name:'Ranger',emoji:'🏹',col:'#27ae60',hd:10,prim:'dex',armor:14,dexCap:3,
    weapon:{name:'Longbow',dmg:'1d8',abil:'dex',ranged:true,range:8},
    feats:["hunters_mark",'volley','extra_attack','colossus_slayer'],spells:["Hunter's Mark",'Cure Wounds'],sAbil:'wis',
    desc:'Ranged hunter. Strike foes from afar and mark prey for extra damage.'},
  {id:'wizard',name:'Wizard',emoji:'🧙',col:'#5dade2',hd:6,prim:'int',armor:11,dexCap:5,
    weapon:{name:'Quarterstaff',dmg:'1d6',abil:'str'},
    feats:['arcane_recovery','empowered_evocation'],spells:['Fire Bolt','Magic Missile','Sleep','Fireball','Shield Spell'],sAbil:'int',
    desc:'Arcane devastation. Fragile but commands Fireball and more from range.'},
  {id:'cleric',name:'Cleric',emoji:'✨',col:'#f0d472',hd:8,prim:'wis',armor:16,dexCap:2,
    weapon:{name:'Mace',dmg:'1d6',abil:'str'},
    feats:['turn_undead','channel_heal','potent_spellcasting'],spells:['Sacred Flame','Toll the Dead','Cure Wounds','Bless','Guiding Bolt','Healing Word'],sAbil:'wis',
    desc:'Divine champion. Heals wounds, smites with radiant light, turns undead.'},
  {id:'paladin',name:'Paladin',emoji:'🛡️',col:'#a569bd',hd:10,prim:'str',armor:18,dexCap:0,
    weapon:{name:'Warhammer',dmg:'1d8',abil:'str'},
    feats:['divine_smite','lay_on_hands','aura','improved_smite'],spells:['Bless','Cure Wounds'],sAbil:'cha',
    desc:'Holy warrior. Heaviest armor, Divine Smite burns foes, Lay on Hands heals.'},
];
const CLASS_BY_ID={};CLASSES.forEach(c=>CLASS_BY_ID[c.id]=c);
// minimum level (within that class) required for each feature
const FEAT_REQ={second_wind:1,action_surge:2,extra_attack:5,rage:1,reckless:2,sneak_attack:1,cunning_dash:2,evasion:5,hunters_mark:1,volley:5,arcane_recovery:1,turn_undead:1,channel_heal:2,divine_smite:2,lay_on_hands:1,aura:5,
  improved_critical:9,brutal_critical:9,uncanny_dodge:9,colossus_slayer:9,empowered_evocation:9,potent_spellcasting:9,improved_smite:9};
const ACTIVATABLE=['second_wind','action_surge','rage','cunning_dash','lay_on_hands','channel_heal','reckless','volley','turn_undead'];
const ABIL_LABEL={second_wind:'💚 Second Wind',action_surge:'⚡ Action Surge',rage:'🩸 Rage',cunning_dash:'🏃 Cunning Dash',lay_on_hands:'🙏 Lay on Hands',channel_heal:'🙏 Channel Divinity',reckless:'⚔️ Reckless Attack',volley:'🎋 Volley',turn_undead:'💀 Turn Undead'};
function recalcFeats(){
  const set=new Set();
  for(const id in G.classLevels){
    const cl=CLASS_BY_ID[id],lv=G.classLevels[id];
    (cl.feats||[]).forEach(f=>{if(lv>=(FEAT_REQ[f]||1))set.add(f);});
  }
  G.activeFeats=[...set];
}
function hasFeat(f){return G.activeFeats&&G.activeFeats.includes(f);}
function classLevel(id){return G.classLevels[id]||0;}
const SHOP_STOCK=[
  {name:'Health Potion',price:15},{name:'Greater Potion',price:40},{name:'Antidote',price:12},
  {name:'Potion of Giants',price:45},{name:"Alchemist's Fire",price:25},{name:'Flask of Oil',price:12},{name:'Flask of Frost',price:22},{name:'Scroll of Healing',price:35},{name:'Scroll of Fireball',price:60},
  {name:'Scroll of Frost',price:55},{name:'Scroll of Lightning',price:55},{name:'Scroll of Acid',price:55},{name:'Scroll of Venom',price:55},
  {name:'Chain Shirt',price:50},{name:'Ring of Protection',price:120},{name:'Amulet of Health',price:100},
  {name:'Flametongue',price:150},{name:'Frost Brand',price:150},{name:'Longbow +1',price:90},
  {name:'Wooden Shield',price:35},{name:'Tower Shield',price:80},{name:'Iron Helm',price:30},{name:'Dragonbone Helm',price:110},
  {name:'Leather Boots',price:30},{name:'Elven Boots',price:70},{name:'Ring of Regeneration',price:130},
];
function shuffle(a){for(let i=a.length-1;i>0;i--){const j=Math.floor(RAND()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
// what the merchant pays: half of an item's value, with rarity & reforge premiums
const EXTRA_VALUE={'Vial of Revive':90,'Troll Hide':70,'Dragon Scale Mail':160,'Cloak of Bats':80,'Greataxe +1':60};
function baseValue(name){
  const root=name.replace(/^(Rare|Legendary) /,'');
  const root2=root.replace(/ \+\d+$/,'');
  const st=SHOP_STOCK.find(s=>s.name===root)||SHOP_STOCK.find(s=>s.name===root2);
  if(st)return st.price;
  if(EXTRA_VALUE[root])return EXTRA_VALUE[root];
  if(EXTRA_VALUE[root2])return EXTRA_VALUE[root2];
  const it=ITEMS[name];
  if(!it)return 10;
  return it.slot?40:12; // plain gear (class weapons etc.) vs misc consumables
}
function sellPrice(name){
  let v=baseValue(name);
  const it=ITEMS[name]||{};
  if(it.rarity==='rare')v*=2;else if(it.rarity==='legendary')v*=4;
  const m=name.match(/ \+(\d+)$/);
  if(m)v+=45*+m[1]; // blacksmith work holds value
  return Math.max(1,Math.floor(v*0.5));
}

// Monsters with 5e-flavored stats. ac, hpDie roll, attack bonus, dmg, abilities/saves
const MONSTERS={
  rat:{name:'Giant Rat',glyph:'🐀',col:'#8a7d6b',hp:'1d6+1',ac:11,atk:3,dmg:'1d4',xp:25,gold:[0,3],save:{dex:1,con:0},tier:0,speed:1},
  bat:{name:'Dire Bat',glyph:'🦇',col:'#6c5b7b',hp:'2d6',ac:12,atk:3,dmg:'1d4+1',xp:30,gold:[0,2],save:{dex:2,con:0},tier:0,erratic:true},
  goblin:{name:'Goblin',glyph:'👺',col:'#7cb342',hp:'2d6',ac:13,atk:4,dmg:'1d6+2',xp:50,gold:[2,9],loot:'Health Potion',save:{dex:2,con:0},tier:0},
  skeleton:{name:'Skeleton',glyph:'💀',col:'#d7d0c0',hp:'2d8+2',ac:13,atk:4,dmg:'1d6+2',xp:90,gold:[0,5],loot:'Chain Shirt',save:{dex:2,con:0},undead:true,tier:1},
  zombie:{name:'Zombie',glyph:'🧟',col:'#7a8a55',hp:'3d8+9',ac:8,atk:3,dmg:'1d6+1',xp:80,gold:[0,4],save:{dex:-2,con:3},undead:true,slow:true,tier:1},
  orc:{name:'Orc',glyph:'🪓',col:'#558b2f',hp:'2d8+6',ac:13,atk:5,dmg:'1d12+3',xp:120,gold:[5,18],loot:'Greataxe +1',save:{dex:1,con:3},tier:1},
  ogre:{name:'Ogre',glyph:'🪨',col:'#a1887f',hp:'7d10+21',ac:11,atk:6,dmg:'2d8+4',xp:280,gold:[10,40],loot:'Greater Potion',save:{dex:-1,con:4},tier:2},
  wraith:{name:'Wraith',glyph:'👻',col:'#80cbc4',hp:'4d8+8',ac:13,atk:6,dmg:'2d6+3',xp:240,gold:[8,30],lifeSteal:true,save:{dex:3,con:2},undead:true,tier:2},
  troll:{name:'Troll',glyph:'🧌',col:'#8e44ad',hp:'7d10+28',ac:14,atk:7,dmg:'2d6+3',xp:420,gold:[15,55],loot:'Troll Hide',regen:5,burnStops:true,save:{dex:1,con:5},tier:2},
  mindflayer:{name:'Deep Horror',glyph:'🦑',col:'#9b59b6',hp:'10d8+10',ac:15,atk:7,dmg:'2d8+3',xp:520,gold:[40,90],stun:true,save:{dex:3,con:2,int:6},tier:3},
  vampire:{name:'Vampire',glyph:'🧛',col:'#c0392b',hp:'12d8+24',ac:16,atk:8,dmg:'2d6+4',xp:680,gold:[60,120],lifeSteal:true,loot:'Cloak of Bats',save:{dex:5,con:4},undead:true,boss:true,tier:3},
  dragon:{name:'Young Red Dragon',glyph:'🐉',col:'#e67e22',hp:'17d10+85',ac:18,atk:10,dmg:'2d10+6',xp:1800,gold:[200,400],breath:'8d6',breathType:'fire',resist:'fire',vuln:'frost',loot:'Dragon Scale Mail',save:{dex:4,con:6},boss:true,tier:4},
  wyrmling:{name:'Dragon Wyrmling',glyph:'🐲',col:'#58d68d',hp:'5d10+10',ac:16,atk:6,dmg:'2d6+3',xp:400,gold:[20,70],breath:'4d6',breathType:'fire',resist:'fire',vuln:'frost',loot:'Health Potion',save:{dex:3,con:3},tier:3},
  mimic:{name:'Mimic',glyph:'🪤',col:'#c0392b',hp:'6d8+12',ac:13,atk:6,dmg:'2d6+3',xp:320,gold:[30,80],loot:'Greater Potion',save:{dex:1,con:3},tier:2},
  tgoblin:{name:'Treasure Goblin',glyph:'🤑',col:'#f0d472',hp:'4d8+8',ac:15,atk:2,dmg:'1d4',xp:250,gold:[80,200],save:{dex:4,con:1},flees:true,goblinLoot:true,tier:0},
  reddragon:{name:'Red Dragon',glyph:'🐉',col:'#e74c3c',hp:'14d10+56',ac:18,atk:10,dmg:'2d10+6',xp:1700,gold:[180,360],breath:'8d6',breathType:'fire',resist:'fire',vuln:'frost',loot:'Dragon Scale Mail',save:{dex:4,con:6},boss:true,tier:4},
  bluedragon:{name:'Blue Dragon',glyph:'🐉',col:'#3498db',hp:'14d10+56',ac:18,atk:10,dmg:'2d10+6',xp:1700,gold:[180,360],breath:'8d6',breathType:'lightning',resist:'lightning',vuln:'acid',loot:'Dragon Scale Mail',save:{dex:4,con:6},boss:true,tier:4},
  greendragon:{name:'Green Dragon',glyph:'🐉',col:'#27ae60',hp:'13d10+52',ac:18,atk:9,dmg:'2d10+5',xp:1600,gold:[170,340],breath:'7d6',breathType:'poison',resist:'poison',vuln:'radiant',loot:'Dragon Scale Mail',save:{dex:4,con:5},boss:true,tier:4},
  whitedragon:{name:'White Dragon',glyph:'🐉',col:'#aed6f1',hp:'12d10+48',ac:17,atk:9,dmg:'2d8+5',xp:1400,gold:[150,300],breath:'7d6',breathType:'frost',resist:'frost',vuln:'fire',loot:'Dragon Scale Mail',save:{dex:3,con:5},boss:true,tier:4},
  blackdragon:{name:'Black Dragon',glyph:'🐉',col:'#5d6d7e',hp:'13d10+52',ac:18,atk:9,dmg:'2d10+5',xp:1550,gold:[160,320],breath:'7d6',breathType:'acid',resist:'acid',vuln:'lightning',loot:'Dragon Scale Mail',save:{dex:4,con:5},boss:true,tier:4},
  golddragon:{name:'Gold Dragon',glyph:'🐉',col:'#f1c40f',hp:'16d10+60',ac:19,atk:11,dmg:'2d12+7',xp:2600,gold:[300,500],breath:'8d6',breathType:'radiant',resist:'radiant',vuln:'poison',regen:3,loot:'Dragon Scale Mail',save:{dex:5,con:7},boss:true,tier:5},
  lich:{name:"Vol'tharix the Dread Lich",glyph:'☠️',col:'#9b59b6',hp:'30d8+145',ac:19,atk:17,dmg:'3d8+5',xp:5000,gold:[500,500],boss:true,finalBoss:true,lifeSteal:true,save:{dex:5,con:6,int:9},cast:true,tier:5},
};

// boss dragons & the lich render LARGE with a boss health bar
for(const k in MONSTERS){if(MONSTERS[k].boss&&/dragon/i.test(MONSTERS[k].name))MONSTERS[k].big=true;}
MONSTERS.lich.big=true;

// ── ELITE AFFIXES: champion monsters with a twist and better loot ──
const AFFIXES={
  swift:{label:'Swift',col:'#5dade2',desc:'moves twice'},
  vampiric:{label:'Vampiric',col:'#c0392b',desc:'heals from its hits'},
  blazing:{label:'Blazing',col:'#e67e22',desc:'+1d4 fire on hit, fire resist'},
  frozen:{label:'Frostbound',col:'#aed6f1',desc:'+1d4 frost on hit'},
  regen:{label:'Regenerating',col:'#27ae60',desc:'regenerates 2/turn'},
  shielded:{label:'Shielded',col:'#f0d472',desc:'+3 AC'},
  explosive:{label:'Volatile',col:'#a04000',desc:'explodes on death'},
};
function makeElite(e){
  const keys=Object.keys(AFFIXES);
  const a=keys[rnd(keys.length)-1];
  e.elite=a;
  e.name=AFFIXES[a].label+' '+e.name;
  e.hp=Math.floor(e.hp*1.4);e.maxHp=e.hp;
  e.xp=Math.floor(e.xp*2);e.atk+=1;
  if(G.ng){const b=pick(keys.filter(k=>k!==a));e.elite2=b;e.name=AFFIXES[b].label+' '+e.name;} // two traits the second time round
  if(trait(e,'vampiric'))e.lifeSteal=true;
  if(trait(e,'regen'))e.regen=(e.regen||0)+2;
  if(trait(e,'shielded'))e.ac+=3;
  if(trait(e,'blazing'))e.fireResist=true;
}
const ELITE_GEAR=['Chain Shirt','Wooden Shield','Tower Shield','Iron Helm','Dragonbone Helm','Leather Boots','Elven Boots','Cloak of Bats','Ring of Protection','Ring of Regeneration','Amulet of Health','Flametongue','Frost Brand','Longbow +1','Greataxe +1'];

// floor → monster pool (ids) and counts
function floorPool(f){
  if(f<=1)return ['rat','bat','goblin'];
  if(f<=2)return ['goblin','skeleton','bat','zombie'];
  if(f<=3)return ['skeleton','orc','zombie','goblin'];
  if(f<=4)return ['orc','ogre','wraith','skeleton'];
  if(f<=5)return ['ogre','wraith','troll','orc'];
  if(f<=6)return ['wraith','troll','mindflayer','ogre','wyrmling'];
  if(f<=7)return ['troll','mindflayer','vampire','wraith','wyrmling','blackdragon'];
  if(f<=8)return ['mindflayer','vampire','troll','greendragon','whitedragon','blackdragon'];
  if(f<=9)return ['vampire','mindflayer','dragon','reddragon','bluedragon','greendragon','whitedragon','golddragon'];
  return ['lich'];
}

const ITEMS={
  'Health Potion':{sym:'🧪',col:'#e74c3c',type:'Potion',use:'heal',val:'2d4+2',desc:'Restore 2d4+2 HP.'},
  'Greater Potion':{sym:'🧪',col:'#c0392b',type:'Potion',use:'heal',val:'4d4+4',desc:'Restore 4d4+4 HP.'},
  'Potion of Giants':{sym:'⚗️',col:'#e67e22',type:'Potion',use:'buff',buff:'giant',desc:'+4 damage for 8 turns.'},
  'Antidote':{sym:'🟢',col:'#27ae60',type:'Potion',use:'cure',desc:'Cure poison & frighten.'},
  'Scroll of Fireball':{sym:'📜',col:'#e74c3c',type:'Scroll',use:'scroll',spell:'Fireball',desc:'Cast Fireball (8d6 fire).'},
  'Scroll of Healing':{sym:'📜',col:'#2ecc71',type:'Scroll',use:'heal',val:'3d8+4',desc:'Restore 3d8+4 HP.'},
  "Alchemist's Fire":{sym:'🧪',col:'#ff8a2e',type:'Flask',use:'throw',el:'fire',dmg:'2d6',desc:'Throw it: 2d6 fire in a small burst, and the ground burns.'},
  'Flask of Oil':{sym:'🧪',col:'#9a7440',type:'Flask',use:'throw',el:'oil',dmg:'0d6',desc:'Throw it: oil that slows whoever crosses it, until something sets it alight.'},
  'Flask of Frost':{sym:'🧪',col:'#9fdcff',type:'Flask',use:'throw',el:'frost',dmg:'1d8',desc:'Throw it: 1d8 cold in a small burst, and ice to slip on.'},
  'Scroll of Frost':{sym:'📜',col:'#aed6f1',type:'Scroll',use:'scroll',spell:'Frost Bolt',desc:'Frost Bolt, 3d8 cold. Shatters Red dragons.'},
  'Scroll of Lightning':{sym:'📜',col:'#5dade2',type:'Scroll',use:'scroll',spell:'Lightning Bolt',desc:'Lightning Bolt, 3d8. Devastates Black dragons.'},
  'Scroll of Acid':{sym:'📜',col:'#7d8b00',type:'Scroll',use:'scroll',spell:'Acid Bolt',desc:'Acid Bolt, 3d8. Melts Blue dragons.'},
  'Scroll of Venom':{sym:'📜',col:'#27ae60',type:'Scroll',use:'scroll',spell:'Poison Spray',desc:'Poison Spray, 3d8 (CON save). Withers Gold dragons.'},
  'Chain Shirt':{sym:'🦺',col:'#bdc3c7',type:'Armor',slot:'armor',ac:1,desc:'+1 AC.'},
  'Troll Hide':{sym:'🟫',col:'#27ae60',type:'Armor',slot:'armor',ac:2,regen:1,desc:'+2 AC, regenerate 1 HP/turn.'},
  'Dragon Scale Mail':{sym:'🐲',col:'#e67e22',type:'Armor',slot:'armor',ac:3,fireResist:true,desc:'+3 AC, fire resistance.'},
  'Cloak of Bats':{sym:'🦇',col:'#8e44ad',type:'Cloak',slot:'cloak',ac:1,dodge:0.15,desc:'+1 AC, +15% dodge.'},
  'Greataxe +1':{sym:'🪓',col:'#95a5a6',type:'Weapon',slot:'weapon',dmg:'1d12',atk:1,abil:'str',desc:'1d12, +1 to hit and damage.'},
  'Flametongue':{sym:'🗡️',col:'#e67e22',type:'Weapon',slot:'weapon',dmg:'1d8',bonus:'1d6',atk:1,abil:'str',desc:'1d8 +1d6 fire, +1 to hit and damage.'},
  'Frost Brand':{sym:'🗡️',col:'#aed6f1',type:'Weapon',slot:'weapon',dmg:'1d8',bonus:'1d6',atk:1,abil:'str',desc:'1d8 +1d6 frost, +1 to hit and damage.'},
  'Longbow +1':{sym:'🏹',col:'#27ae60',type:'Weapon',slot:'weapon',dmg:'1d8',abil:'dex',ranged:true,range:8,atk:1,desc:'1d8 ranged (click distant foes), +1 to hit and damage.'},
  'Wooden Shield':{sym:'🛡️',col:'#a1887f',type:'Shield',slot:'shield',ac:1,desc:'+1 AC.'},
  'Tower Shield':{sym:'🛡️',col:'#bdc3c7',type:'Shield',slot:'shield',ac:2,desc:'+2 AC.'},
  'Iron Helm':{sym:'🪖',col:'#95a5a6',type:'Helm',slot:'helm',ac:1,desc:'+1 AC.'},
  'Dragonbone Helm':{sym:'🪖',col:'#f0d472',type:'Helm',slot:'helm',ac:1,save:1,desc:'+1 AC, +1 all saves.'},
  'Leather Boots':{sym:'🥾',col:'#a1887f',type:'Boots',slot:'boots',ac:1,desc:'+1 AC.'},
  'Elven Boots':{sym:'🥾',col:'#2ecc71',type:'Boots',slot:'boots',dodge:0.1,desc:'+10% dodge.'},
  'Ring of Protection':{sym:'💍',col:'#f0d472',type:'Ring',slot:'ring',ac:1,save:1,desc:'+1 AC, +1 all saves.'},
  'Ring of Regeneration':{sym:'💍',col:'#2ecc71',type:'Ring',slot:'ring',regen:1,desc:'Regenerate 1 HP a turn in fights and on new ground.'},
  'Amulet of Health':{sym:'📿',col:'#e74c3c',type:'Amulet',slot:'amulet',maxhp:10,desc:'+10 max HP.'},
  'Small Key':{sym:'🔑',col:'#f0d472',type:'Key',use:'key',desc:'Opens a locked treasure room on this floor. It will not fit anything below.'},
  'Vial of Revive':{sym:'💖',col:'#ff6b9d',type:'Relic',use:'revive',desc:'Shatters when you fall — revive at half HP. Works automatically.'},
};
// register every class's starting weapon as real gear so it can be swapped & reforged
CLASSES.forEach(c=>{const w=c.weapon;if(!ITEMS[w.name])ITEMS[w.name]={sym:w.ranged?'🏹':'🗡️',col:'#c8bfae',type:'Weapon',slot:'weapon',dmg:w.dmg,abil:w.abil,ranged:w.ranged,range:w.range,atk:0,desc:`Standard-issue ${w.name.toLowerCase()} (${w.dmg}).`};});
// snapshot of built-in items — anything added later (rarity/reforge variants) gets saved with the run
// ⟦name⟧ is shown as that item's painting (see things.js)
for(const k in ITEMS)ITEMS[k].sym='⟦'+k+'⟧';
const BASE_ITEM_KEYS=new Set(Object.keys(ITEMS));

// ── RARITY: gear drops roll common / rare / legendary, scaling with depth ──
const RARITY={rare:{col:'#5dade2',pre:'Rare '},legendary:{col:'#f0d472',pre:'Legendary '}};
// what a piece of gear really gives, in words
function gearDesc(it,name){
  const L=[];
  if(it.slot==='weapon'){L.push(it.dmg+(it.ranged?' ranged':''));if(it.bonus)L.push(`+${it.bonus} ${/Flametongue/.test(name)?'fire':/Frost Brand/.test(name)?'frost':'damage'}`);if(it.atk)L.push(`+${it.atk} to hit and damage`);}
  else{
    if(it.ac)L.push(`+${it.ac} AC`);if(it.maxhp)L.push(`+${it.maxhp} max HP`);if(it.save)L.push(`+${it.save} to all saves`);if(it.dodge)L.push(`+${Math.round(it.dodge*100)}% dodge`);
    if(it.regen)L.push(`regenerate ${it.regen} HP a turn in fights and on new ground`);if(it.fireResist)L.push('half damage from fire');
  }
  const s=L.join(', ');return s?s[0].toUpperCase()+s.slice(1)+'.':it.desc;
}
function makeVariant(base,rarity){
  if(rarity==='common'||!RARITY[rarity])return base;
  const name=RARITY[rarity].pre+base;
  if(!ITEMS[name]){
    const b=ITEMS[base],m=rarity==='legendary'?2:1;
    const v={...b,col:RARITY[rarity].col,rarity,desc:b.desc+` [${rarity}]`};
    if(b.ac)v.ac=b.ac+m;
    if(b.slot==='weapon')v.atk=(b.atk||0)+m;
    if(b.maxhp)v.maxhp=b.maxhp+5*m;
    if(b.dodge)v.dodge=+(b.dodge+0.05*m).toFixed(2);
    if(b.regen&&rarity==='legendary')v.regen=b.regen+1;
    if(b.save&&rarity==='legendary')v.save=b.save+1;
    if(b.slot==='weapon'&&rarity==='legendary'&&!b.bonus)v.bonus='1d4';
    v.desc=gearDesc(v,name);
    ITEMS[name]=v;
  }
  return name;
}
function rollRarity(floor){
  const r=RAND()*100;
  const legend=2+floor*1.3,rare=12+floor*2.5;
  return r<legend?'legendary':r<legend+rare?'rare':'common';
}
function lootName(base,floor){
  if(base==='Vial of Revive'&&G.diff==='hard')return 'Greater Potion'; // no revives in Hardcore
  const it=ITEMS[base];
  if(!it||!it.slot)return base;      // only gear rolls rarity
  return makeVariant(base,rollRarity(floor||1));
}

// ── BLACKSMITH: reforge any item up to +3, each level adds power ──
function upgradedName(name){
  const m=name.match(/^(.*) \+(\d+)$/);
  const root=m?m[1]:name,lvl=m?+m[2]:0;
  if(lvl>=3)return null;
  const next=`${root} +${lvl+1}`;
  if(!ITEMS[next]){
    const b=ITEMS[name];if(!b)return null;
    const v={...b,desc:(b.desc||'').replace(/ \[\+\d\]$/,'')+` [+${lvl+1}]`};
    if(b.slot==='weapon'){v.atk=(b.atk||0)+1;if(lvl+1>=3&&!b.bonus)v.bonus='1d4';}
    else{
      if(b.ac)v.ac=b.ac+1;
      if(b.maxhp)v.maxhp=b.maxhp+5;
      if(b.dodge)v.dodge=+(b.dodge+0.05).toFixed(2);
      if(b.regen)v.regen=b.regen+1;
      if(!b.ac&&!b.maxhp&&!b.dodge&&!b.regen)v.ac=1;
    }
    v.desc=gearDesc(v,next);
    ITEMS[next]=v;
  }
  return next;
}
function smithLevel(name){const m=name.match(/ \+(\d+)$/);return m?+m[1]:0;}

// Spells. dmg dice, range, save ability/effect
const SPELLS={
  'Fire Bolt':{cost:0,range:7,vfx:'fire',col:'#e67e22',desc:'Ranged spell attack, 2d10 fire. Grows every three levels from 5.',
    cast:(c,e)=>spellAttack(c,e,cantrip('2d10'),'fire')},
  'Sacred Flame':{cost:0,range:6,vfx:'holy',col:'#f0d472',desc:'DEX save or 2d8 radiant. Grows every three levels from 5.',
    cast:(c,e)=>saveSpell(c,e,'dex',cantrip('2d8'),'radiant')},
  'Toll the Dead':{cost:0,range:6,vfx:'arcane',col:'#8fbf9a',desc:'CON save or 1d12 necrotic, for foes that shrug off holy light. Grows every three levels from 5.',
    cast:(c,e)=>saveSpell(c,e,'con',cantrip('1d12'),'necrotic')},
  'Magic Missile':{cost:1,range:8,vfx:'arcane',col:'#a569bd',desc:'Three darts, 1d4+1 force each, never miss. One more dart every 3 levels.',
    cast:(c,e)=>{let d=spellPower();for(let i=0;i<3+Math.floor(G.level/3);i++)d+=roll('1d4')+1;return dealSpell(c,e,d,'force','Magic Missile strikes');}},
  'Guiding Bolt':{cost:1,range:7,vfx:'holy',col:'#f0d472',desc:'Ranged attack, 4d6 radiant and growing; next hit on it has advantage.',
    cast:(c,e)=>{let r=spellAttack(c,e,grow('4d6',3),'radiant');if(r&&e.hp>0)e.guided=true;return r;}},
  'Hunter\'s Mark':{cost:1,range:8,vfx:'arcane',col:'#27ae60',desc:'Mark a foe; +1d6 damage to it from all your attacks.',
    cast:(c,e)=>{ENEMIES.forEach(x=>x.marked=false);e.marked=true;msg(`${c.name} marks the ${e.name} for death!`,'magic');spawnText(e.x,e.y,'MARKED','#27ae60');return true;}},
  'Shield Spell':{bonus:true,cost:1,range:0,vfx:'arcane',col:'#5dade2',desc:'+5 AC until the end of your next turn. A bonus action.',self:true,
    cast:(c)=>{c.shieldAC=5;c.shieldTurns=2;msg(`${c.name} conjures an arcane shield (+5 AC)!`,'magic');return true;}},
  'Bless':{cost:1,range:0,vfx:'holy',col:'#f0d472',desc:'+1d4 to your attacks & saves for 10 turns.',self:true,
    cast:(c)=>{c.blessTurns=10;msg(`${c.name} is blessed (+1d4 attacks/saves)!`,'magic');return true;}},
  'Cure Wounds':{cost:1,range:0,vfx:'heal',col:'#2ecc71',desc:'Heal 1d8 + casting mod, plus 1d8 every 2 levels.',self:true,
    cast:(c)=>{let h=roll(grow('1d8',2))+mod(c.stats[c.sAbil]);heal(c,h);msg(`Cure Wounds restores ${h} HP!`,'heal');return true;}},
  'Healing Word':{cost:1,range:0,vfx:'heal',col:'#2ecc71',desc:'Heal 1d4 + casting mod, plus 1d4 every 2 levels.',self:true,bonus:true,
    cast:(c)=>{let h=roll(grow('1d4',2))+mod(c.stats[c.sAbil]);heal(c,h);msg(`Healing Word restores ${h} HP!`,'heal');return true;}},
  'Sleep':{cost:1,range:7,vfx:'arcane',col:'#a569bd',desc:'5d8 HP of creatures fall asleep (lowest first).',
    cast:(c,e)=>{let pool=roll('5d8');if(e.hp<=pool&&!e.undead){e.asleep=true;e.sleepTurns=4;msg(`${e.name} falls into magical slumber!`,'magic');spawnText(e.x,e.y,'💤','#a569bd');}else msg(`${e.name} resists the Sleep!`,'magic');return true;}},
  'Fireball':{cost:3,range:8,vfx:'fire',col:'#e67e22',aoe:2,desc:'8d6 fire in a blast, growing with your level (DEX save halves).',
    cast:(c,e)=>{let dmg=roll(grow('7d6',4))+spellPower();let hit=ENEMIES.filter(x=>x.hp>0&&dist(x,e)<=reachOf(SPELLS.Fireball));hit.forEach(t=>{let d=dmg;if(rollSave(t,'dex',spellDC(c)))d=Math.floor(d/2);damageEnemy(t,d,'fire');});spawnExplosion(e.x,e.y,2,'#e67e22');msg(`Fireball erupts for ${dmg}! (${hit.length} caught)`,'magic');return true;}},
  'Frost Bolt':{cost:0,range:7,vfx:'frost',col:'#aed6f1',desc:'Ranged spell attack, 3d8 cold.',
    cast:(c,e)=>spellAttack(c,e,'3d8','frost')},
  'Lightning Bolt':{cost:0,range:7,vfx:'lightning',col:'#5dade2',desc:'Ranged spell attack, 3d8 lightning.',
    cast:(c,e)=>spellAttack(c,e,'3d8','lightning')},
  'Acid Bolt':{cost:0,range:7,vfx:'acid',col:'#7d8b00',desc:'Ranged spell attack, 3d8 acid.',
    cast:(c,e)=>spellAttack(c,e,'3d8','acid')},
  'Poison Spray':{cost:0,range:6,vfx:'poison',col:'#27ae60',desc:'CON save or 3d8 poison.',
    cast:(c,e)=>saveSpell(c,e,'con','3d8','poison')},
};

// ═══════════════════════════════════════════════════════════════
//  MAP
// ═══════════════════════════════════════════════════════════════
const MW=58,MH=42,TS=52;
const T={WALL:0,FLOOR:1,STAIR:2,DOOR:3};
// shared elemental colors for damage text, particles, projectiles & breath
const ELEM_COL={fire:'#e67e22',radiant:'#f0d472',force:'#a569bd',frost:'#aed6f1',lightning:'#5dade2',acid:'#7d8b00',poison:'#27ae60',physical:'#ff9b8d',necrotic:'#8fbf9a'};
// gear slots shown on the character sheet
const GEAR_SLOTS=['weapon','shield','armor','helm','cloak','boots','ring','amulet'];
const SLOT_ICONS={weapon:'⚔️',shield:'🛡️',armor:'🦺',helm:'🪖',cloak:'🧣',boots:'🥾',ring:'💍',amulet:'📿'};

// ═══════════════════════════════════════════════════════════════
//  PIXEL SPRITES — 0x72's Dungeon Tileset II (CC0), extended sheet
//  Emoji remain as automatic fallback for anything unmapped.
// ═══════════════════════════════════════════════════════════════
// visual themes — the dungeon changes character as you descend
const THEMES=[
  {name:'Stone Halls',  grade:'#c9c0ea',floor:'#1c1524',floorA:'#211a2b',floorB:'#171020',cap:'#3a2c50',capHi:'#503c6e',mortar:'#261c38',face:'#26193a',faceLo:'#0b0712',stair:'#f0d472',accent:null,
    amb:{col:'#ffd9a0',vy:-0.03,sway:0.18,r:1.0}},                       // golden dust, drifting up
  {name:'Fungal Depths',grade:'#b9e4bb',floor:'#151d15',floorA:'#1a231a',floorB:'#101810',cap:'#2f4431',capHi:'#446046',mortar:'#1e2e1f',face:'#22331f',faceLo:'#070d07',stair:'#7ee2a8',accent:'#3f9d5a',
    amb:{col:'#93e2a5',vy:0.05,sway:0.4,r:1.25}},                        // falling spores
  {name:'Ember Reaches',grade:'#eec3a4',floor:'#20130f',floorA:'#261813',floorB:'#190e0b',cap:'#4d2c20',capHi:'#6b3f2a',mortar:'#301a12',face:'#38200f',faceLo:'#0d0503',stair:'#ff9b4d',accent:'#e67e22',
    amb:{col:'#ffa64d',vy:-0.09,sway:0.25,r:1.1,glow:true}},             // rising embers
  {name:'Necropolis',   grade:'#cdb4f2',floor:'#161022',floorA:'#1b142a',floorB:'#110c1b',cap:'#40296b',capHi:'#5e3f96',mortar:'#2a1c46',face:'#301e52',faceLo:'#0a0614',stair:'#d7a8e8',accent:'#a569bd',
    amb:{col:'#c39be0',vy:-0.035,sway:0.6,r:1.35,glow:true}},            // drifting soul-wisps
];
let THEME=THEMES[0];
function themeFor(f){return f>=10?THEMES[3]:f>=7?THEMES[2]:f>=4?THEMES[1]:THEMES[0];}
function shade(hex,f){const n=parseInt(hex.slice(1),16);return `rgb(${Math.round((n>>16&255)*f)},${Math.round((n>>8&255)*f)},${Math.round((n&255)*f)})`;}
// deterministic per-tile hash → stable random variation (cracks, moss, shading)
function tileHash(x,y){let h=(x*73856093)^(y*19349663);h=(h^(h>>13))*1274126177;return ((h^(h>>16))>>>0)%1000/1000;}
// dungeon props — solid ones block movement; light ones glow; flat ones lie on the floor
const PROPS={
  brazier:{glyph:'🔥',solid:true,light:true,lcol:[255,170,70]},
  cauldron:{glyph:'⚗️',solid:true,light:true,lcol:[120,255,140],interact:'smash'},
  candle:{glyph:'🕯️',solid:false,light:true,lcol:[255,210,120]},
  barrel:{glyph:'🛢️',solid:true,interact:'smash'},
  crate:{glyph:'📦',solid:true,interact:'smash'},
  bookshelf:{glyph:'📚',solid:true,interact:'smash'},
  chest:{glyph:'🧰',solid:true,interact:'open'},
  statue:{glyph:'🗿',solid:true},
  pillar:{glyph:'🪨',solid:true},
  pot:{glyph:'🏺',solid:true,interact:'smash'},
  coffin:{glyph:'⚰️',solid:true,interact:'smash'},
  throne:{glyph:'🪑',solid:true},
  anvil:{glyph:'⚒️',solid:true},
  bones:{glyph:'🦴',solid:false,flat:true},
  skull:{glyph:'💀',solid:false,flat:true},
  web:{glyph:'🕸️',solid:false,flat:true},
  mushroom:{glyph:'🍄',solid:false,flat:true},
  banner:{glyph:'🚩',solid:false,flat:true},
  gem:{glyph:'💠',solid:false,flat:true},
};
const PROP_KEYS=Object.keys(PROPS);

function makeMap(floor){
  const map=Array.from({length:MH},()=>Array(MW).fill(T.WALL));
  const rooms=[];
  const target=9+floor;
  for(let a=0;a<400&&rooms.length<target;a++){
    const rw=5+rnd(8),rh=4+rnd(6);
    const rx=2+rnd(MW-rw-3),ry=2+rnd(MH-rh-3);
    const nr={x:rx,y:ry,w:rw,h:rh,cx:rx+(rw>>1),cy:ry+(rh>>1)};
    if(rooms.some(r=>nr.x<r.x+r.w+2&&nr.x+nr.w+2>r.x&&nr.y<r.y+r.h+2&&nr.y+nr.h+2>r.y))continue;
    for(let y=ry;y<ry+rh;y++)for(let x=rx;x<rx+rw;x++)map[y][x]=T.FLOOR;
    if(rooms.length){
      const prev=rooms[rooms.length-1];let cx=prev.cx,cy=prev.cy;
      while(cx!==nr.cx){map[cy][cx]=T.FLOOR;if(map[cy+1])map[cy+1][cx]=map[cy+1][cx]||T.FLOOR;cx+=Math.sign(nr.cx-cx);}
      while(cy!==nr.cy){map[cy][cx]=T.FLOOR;if(map[cy][cx+1]!==undefined)map[cy][cx+1]=map[cy][cx+1]||T.FLOOR;cy+=Math.sign(nr.cy-cy);}
    }
    rooms.push(nr);
  }
  // stairs in farthest room from first
  let last=rooms[rooms.length-1];
  if(floor<10) map[last.cy][last.cx]=T.STAIR;
  return {map,rooms};
}

// ═══════════════════════════════════════════════════════════════
//  FOV (shadowcast-lite via bresenham LOS)
// ═══════════════════════════════════════════════════════════════
function computeFOV(px,py){
  const vis=Array.from({length:MH},()=>Array(MW).fill(false));
  const R=sightRange();
  for(let dy=-9;dy<=9;dy++)for(let dx=-9;dx<=9;dx++){
    if(dx*dx+dy*dy>R*R)continue;
    const tx=px+dx,ty=py+dy;
    if(tx<0||ty<0||tx>=MW||ty>=MH)continue;
    if(los(px,py,tx,ty)){vis[ty][tx]=true;EXPLORED[ty][tx]=true;}
  }
  vis[py][px]=true;
  return vis;
}
function los(x0,y0,x1,y1){
  let dx=Math.abs(x1-x0),dy=Math.abs(y1-y0),sx=x0<x1?1:-1,sy=y0<y1?1:-1,err=dx-dy,x=x0,y=y0;
  while(true){
    if(x===x1&&y===y1)return true;
    if(MAP[y][x]===T.WALL)return false;
    if(doorClosedAt(x,y)&&!(x===x0&&y===y0))return false; // closed doors block sight
    let e2=2*err;
    if(e2>-dy){err-=dy;x+=sx;}
    if(e2<dx){err+=dx;y+=sy;}
  }
}

// ═══════════════════════════════════════════════════════════════
//  STATE
// ═══════════════════════════════════════════════════════════════
let G={};                 // player character
let MAP=[],ROOMS=[],EXPLORED=[],VIS=[];
let ENEMIES=[],ITEMS_ON=[],PARTICLES=[],FLOATERS=[],DECOR=[],STAINS=[],MOTES=[],TRAPS=[],GHOSTS=[];
let LAST_HIT='the dungeon'; // who/what last hurt the hero (for the epitaph)
let PET=null;      // loyal companion — fights at your side
let DOORS=[];      // heavy doors at corridor pinches — bump to open
let TORCHES=[];    // wall-mounted torches (light sources)
let FOGS=[];       // drifting fog clouds
let SECRETS=[];    // cracked walls hiding treasure vaults (or worse)
// hidden floor traps — spot them with Wisdom, disarm them with Dexterity
const TRAP_TYPES={
  spike:{glyph:'▲',col:'#c0392b',dmg:'2d6',dtype:'physical',msg:'Spikes burst from the floor'},
  flame:{glyph:'♨',col:'#e67e22',dmg:'2d8',dtype:'fire',msg:'A fire rune erupts'},
  frost:{glyph:'❄',col:'#aed6f1',dmg:'1d8',dtype:'frost',chill:true,msg:'Freezing mist blasts upward'},
  gas:{glyph:'☁',col:'#27ae60',dmg:'1d6',dtype:'poison',poison:true,msg:'Poison gas hisses from a vent'},
};
function trapAt(x,y){return TRAPS.find(t=>t.x===x&&t.y===y&&!t.disarmed);}
let canvas,ctx,mini,minic;
let camX=0,camY=0,tCamX=0,tCamY=0;
let busy=false;           // animating / locked input
let gameOver=false;
let shake=0;
let lastTime=0;

// ═══════════════════════════════════════════════════════════════
//  DICE / MATH
// ═══════════════════════════════════════════════════════════════
function rnd(n){return Math.floor(RAND()*n)+1;}
function mod(s){return Math.floor((s-10)/2);}
function dist(a,b){return Math.max(Math.abs(a.x-b.x),Math.abs(a.y-b.y));} // chebyshev (8-dir adjacency)
function mdist(a,b){return Math.abs(a.x-b.x)+Math.abs(a.y-b.y);}
function roll(str){
  const m=String(str).match(/(\d+)d(\d+)([+-]\d+)?/);
  if(!m)return parseInt(str)||0;
  let v=0;for(let i=0;i<+m[1];i++)v+=rnd(+m[2]);
  return Math.max(1,v+(m[3]?+m[3]:0));
}
function profBonus(lvl){return 2+Math.floor((lvl-1)/4);}

// ═══════════════════════════════════════════════════════════════
//  MESSAGES & FLOATERS
// ═══════════════════════════════════════════════════════════════
function msg(text,cls=''){
  text=text.replace(/\b[Tt]he Vol'tharix/g,"Vol'tharix");
  const el=document.createElement('div');
  el.className='msg '+(cls?'msg-'+cls:'msg-sys');
  el.textContent=text;
  const log=document.getElementById('msg-log');
  log.prepend(el);
  while(log.children.length>9)log.lastChild.remove();
}
// ═══════════════════════════════════════════════════════════════
//  DIALOGUE SYSTEM
// ═══════════════════════════════════════════════════════════════
let DLG=null;
function startDialogue(lines,cb){
  DLG={lines,i:0,cb};
  document.getElementById('dlg-box').style.display='flex';
  showDlgLine();
}
function showDlgLine(){
  const [name,emoji,text]=DLG.lines[DLG.i];
  document.getElementById('dlg-portrait').innerHTML=portraitHTML(name,emoji);
  document.getElementById('dlg-name').textContent=name;
  const el=document.getElementById('dlg-text');
  el.textContent='';let i=0;
  clearInterval(DLG.tw);
  DLG.tw=setInterval(()=>{el.textContent=text.slice(0,++i);if(i>=text.length)clearInterval(DLG.tw);},14);
  sfx('click');
}
function advanceDialogue(){
  if(!DLG)return;
  const el=document.getElementById('dlg-text'),full=DLG.lines[DLG.i][2];
  if(el.textContent.length<full.length){clearInterval(DLG.tw);el.textContent=full;return;} // skip typewriter
  DLG.i++;
  if(DLG.i>=DLG.lines.length){endDialogue();return;}
  showDlgLine();
}
function endDialogue(){
  if(DLG&&DLG.tw)clearInterval(DLG.tw);
  const cb=DLG&&DLG.cb;
  DLG=null;
  document.getElementById('dlg-box').style.display='none';
  if(cb)cb();
}
// several lines per element — repeat encounters hear new taunts
const DRAGON_LINES={
  fire:['"Another ember crawls to my stair. Your ashes will season my hoard, little one."',
        '"You again? Or another of your soft kind? No matter — kindling is kindling."',
        '"My siblings\' bones burn in my belly. Yours will barely make a snack."'],
  lightning:['"I have split castles with a single breath. You are barely a morsel of static."',
        '"I smell the storm on you… someone slew my kin. Come. CLOSER."',
        '"Thunder announces kings. For you, there will be only silence."'],
  poison:['"Breathe deep, meat. My garden of rot always has room for one more."',
        '"So the little weed survived the depths. I shall enjoy composting you."',
        '"Every hero rots the same. Sweetly. Slowly. Deliciously."'],
  frost:['"Winter comes for all things. For you… it comes NOW."',
        '"Warm blood again. It has been an age since I heard one scream steam."',
        '"I froze the last one mid-prayer. What will YOUR final word be?"'],
  acid:['"I shall melt the flesh from your bones and count the drippings into my hoard."',
        '"Back for more, surface-thing? My stomach remembers your kind."',
        '"Armor, steel, hope — all of it dissolves. Watch."'],
  radiant:['"Even a golden heart guards its gold. Turn back, or shine no more."',
        '"I gave the last thief a shining death. I can be generous twice."',
        '"You glitter with stolen trinkets, little magpie. Return them — with interest."'],
};
const HERO_REPLIES=[
  '"Stand aside, wyrm — or join your ancestors\' bones."',
  '"Big words for a lizard guarding a staircase."',
  '"I\'ve slain your kin, dragon. Do not make me repeat myself."',
  '"The stair is mine. The hoard too, come to think of it."',
];
function checkSpeakers(){
  checkDragonFright();
  checkBossIntros();
  if(DLG)return;
  ENEMIES.forEach(e=>{
    if(e.dead||e.spoke||!e.speech)return;
    if(VIS[e.y]&&VIS[e.y][e.x]&&dist(e,G)<=7){e.spoke=true;startDialogue(e.speech);}
  });
}
// ── TRAPS ──
// passive Perception: one WIS check per trap as you come near
function checkTraps(){
  TRAPS.forEach(t=>{
    if(t.revealed||t.checked||t.disarmed)return;
    if(Math.max(Math.abs(t.x-G.x),Math.abs(t.y-G.y))>2)return;
    if(!VIS[t.y]||!VIS[t.y][t.x])return;
    t.checked=true;
    const dc=11+Math.floor(G.floor/2);
    if(rnd(20)+mod(G.stats.wis)>=dc){
      t.revealed=true;sfx('click');
      spawnText(t.x,t.y,'TRAP!','#f5b041',14);
      msg(`${G.name}'s keen eyes spot a hidden ${t.type} trap!`,'warn');
    }
  });
}
// a made save halves the blow; Evasion halves a failed one and shrugs off the rest
function saveForHalf(d,saved){return hasFeat('evasion')?(saved?0:Math.floor(d/2)):saved?Math.floor(d/2):d;}
function triggerTrap(t){
  const def=TRAP_TYPES[t.type];
  t.revealed=true;t.disarmed=true; // single-use
  let d=roll(def.dmg);
  const twist=rollSavePlayer('dex',12+Math.floor(G.floor/2));d=saveForHalf(d,twist);
  if(twist){msg(`${def.msg} — you twist aside! ${d} damage.`,'warn');}
  else msg(`${def.msg} — ${d} damage!`,'warn');
  if(def.dtype==='fire'&&G.fireResist)d=Math.floor(d/2);
  sfx('hit');shake=Math.max(shake,7);
  spawnExplosion(t.x,t.y,1,def.col);
  LAST_HIT=`a ${t.type} trap`;
  if(d>0)damagePlayer(d);
  if(def.poison&&G.race.id!=='dwarf'&&G.hp>0){G.poisonT=3;addCond('Poisoned','#27ae60');msg('Poison seeps into your veins!','warn');}
  if(def.chill&&G.hp>0){G.stunnedT=1;msg('The cold locks your joints — you lose a turn!','warn');addCond('Stunned','#aed6f1');}
}
function disarmTrap(t){
  if(busy||gameOver||DLG||!spend('action'))return;
  busy=true;
  const d20=rnd(20),b=mod(G.stats.dex)+profBonus(G.level),tot=d20+b;
  const dc=12+Math.floor(G.floor/2);
  showDice([{sides:20,val:d20,label:'DEX',crit:d20===20,fail:d20===1}],
    `${d20} + ${b} = ${tot} vs DC ${dc} — ${tot>=dc?'Disarmed!':'Triggered!'}`,tot>=dc?'crit':'fail',()=>{
    if(tot>=dc){
      t.disarmed=true;G.xp+=25;
      msg('Trap carefully disarmed. +25 XP.','loot');sfx('gold');
      spawnText(t.x,t.y,'+25 XP','#f0d472',13);
      checkLevelUp();
    }else{
      triggerTrap(t); // fumbled it — right in your face
    }
    endPlayerTurn();
  });
}
// monsters blunder into traps too — lure them!
function enemyTrapCheck(e){
  const t=trapAt(e.x,e.y);
  if(!t)return;
  t.revealed=true;t.disarmed=true;
  const def=TRAP_TYPES[t.type];
  const d=t.mine?roll(t.mine)+G.level:roll(def.dmg);
  if(t.snare){e.pinned=2;e.stunnedT=e.boss||e.big?1:2;e.plan=null;spawnText(e.x,e.y-.7,'snared','#8fbf9a',17);}
  if(VIS[e.y]&&VIS[e.y][e.x]){
    msg(`The ${e.name} stumbles into a ${t.type} trap — ${d} damage!`,'loot');
    spawnExplosion(t.x,t.y,1,def.col);
  }
  damageEnemy(e,d,def.dtype);
}

// ── SECRET VAULTS ──
// passive Perception may spot the cracked wall as you pass
function checkSecrets(){
  SECRETS.forEach(s=>{
    if(s.revealed||s.checked||s.open)return;
    if(Math.max(Math.abs(s.x-G.x),Math.abs(s.y-G.y))>(hasTool('lantern')?4:2))return;
    if(!VIS[s.y]||!VIS[s.y][s.x])return;
    s.checked=true;
    if(rnd(20)+mod(G.stats.wis)>=11+Math.floor(G.floor/2)||hasTool('lantern')){
      s.revealed=true;sfx('click');
      spawnText(s.x,s.y,'CRACKED WALL!','#f0d472',13);
      msg('You notice a hairline crack in the wall… something is behind it!','loot');
    }
  });
}
function openSecret(s){
  s.open=true;
  MAP[s.y][s.x]=T.FLOOR;
  sfx('hit');shake=Math.max(shake,8);
  spawnExplosion(s.x,s.y,1,'#c8bfae');
  msg('You smash through the cracked wall!','loot');
  VIS=computeFOV(G.x,G.y);
  if(s.kind==='closet'){
    msg('…something was waiting in the dark.','warn');
  }else{
    setTimeout(()=>{
      sfx('whoop');
      spawnText(G.x,G.y-0.7,'HOLY S#!%','#f0d472',19);
      spawnText(G.x+0.5,G.y-1.4,'🤑','#fff',20);
      msg(`${G.name}: "HOLY S#!%! A hidden treasure room!"`,'loot');
    },250);
  }
  endPlayerTurn();
}

// ── BOSS INTRO SPLASH ──
function bossSplash(name){
  const el=document.getElementById('boss-splash');
  document.getElementById('bs-name').textContent=name.toUpperCase();
  el.classList.add('show');
  sfx('bosshorn');shake=Math.max(shake,9);hitStop=Math.max(hitStop,4);
  clearTimeout(el._t);el._t=setTimeout(()=>el.classList.remove('show'),2300);
}
function checkBossIntros(){
  ENEMIES.forEach(e=>{
    if(e.dead||!e.boss||e.introShown)return;
    if(VIS[e.y]&&VIS[e.y][e.x]){e.introShown=true;bossSplash(e.name);}
  });
}

// the hero is very brave. the hero screams anyway.
function checkDragonFright(){
  ENEMIES.forEach(e=>{
    if(e.dead||e.screamedAt||!/dragon/i.test(e.name))return;
    if(VIS[e.y]&&VIS[e.y][e.x]&&dist(e,G)<=8){
      e.screamedAt=true;
      G.screams=(G.screams||0)+1;
      if(statBump('screams')>=10)award('coward');
      sfx('scream');
      spawnText(G.x,G.y-0.5,'AIIIEEEE!!','#ff9b8d',18);
      spawnText(G.x+0.4,G.y-1,'😱','#fff',20);
      msg(`${G.name} lets out a distinctly heroic scream at the sight of the ${e.name}!`,'warn');
      shake=Math.max(shake,5);
    }
  });
}


// ═══════════════════════════════════════════════════════════════
//  DICE ANIMATION OVERLAY
// ═══════════════════════════════════════════════════════════════
// ordinary blows roll beside the fighters and keep the fight moving; the big dice are for big moments
function attackDice(rolls,text,cls,cb){
  if(OPTS.fullDice){showDice(rolls,text,cls,cb);return;}
  const d=rolls[0];sfx('dice');
  FLOATERS.push({die:d.val,cls,x:G.x*TS+TS/2,y:G.y*TS-TS*.62,vy:-.35,vx:0,life:.95,size:30,col:'#fff'});
  msg(text,'roll');
  setTimeout(cb,cls==='crit'?300:120);
}
function showDice(rolls,resultText,cls,cb){
  const box=document.getElementById('dice-box');
  const ov=document.getElementById('dice-overlay');
  box.innerHTML='';
  const wrap=document.createElement('div');wrap.style.cssText='display:flex;gap:14px;justify-content:center';
  const dieEls=rolls.map(r=>{
    const d=document.createElement('div');d.className='die';
    d.innerHTML=`<span class="dlabel">${r.label||'d20'}</span><span class="val">1</span>`;
    wrap.appendChild(d);return d;
  });
  box.appendChild(wrap);
  const res=document.createElement('div');res.className='dice-result';res.textContent='Rolling…';
  box.appendChild(res);
  ov.classList.add('open');
  sfx('dice');
  let ticks=0;const maxT=11;
  const iv=setInterval(()=>{
    ticks++;
    dieEls.forEach((d,i)=>{d.querySelector('.val').textContent=rnd(rolls[i].sides);});
    if(ticks>=maxT){
      clearInterval(iv);
      dieEls.forEach((d,i)=>{
        d.querySelector('.val').textContent=rolls[i].val;
        if(rolls[i].crit)d.classList.add('crit');
        if(rolls[i].fail)d.classList.add('fail');
      });
      res.textContent=resultText;
      if(cls==='crit')res.style.color='#7ee2a8';else if(cls==='fail')res.style.color='#ff9b8d';else res.style.color='';
      setTimeout(()=>{ov.classList.remove('open');cb&&cb();},780);
    }
  },55);
}

// ═══════════════════════════════════════════════════════════════
//  COMBAT
// ═══════════════════════════════════════════════════════════════
// set bonuses: wear 3+ pieces of one rarity for a passive perk
function setCount(r){
  let n=0;
  GEAR_SLOTS.forEach(s=>{
    const name=s==='weapon'?(G.weapon&&G.weapon.name):(G.equip&&G.equip[s]);
    if(name&&ITEMS[name]&&ITEMS[name].rarity===r)n++;
  });
  return n;
}
function setBonuses(){
  const rare=setCount('rare')>=3?1:0,leg=setCount('legendary')>=3?1:0;
  return {ac:rare+leg*2,save:rare+leg*2,atk:leg};
}
function rawAC(){
  let ac=G.armor+Math.min(mod(G.stats.dex),G.dexCap)+(G.bonusAC||0)+(G.shieldAC||0)+setBonuses().ac+(G.featWarding?1:0);
  if(G.raging&&G.cls.id==='barbarian')ac+=mod(G.stats.con); // unarmored defense flavor
  return ac;
}
// plate upon plate protects less and less: past 20, only every third point counts
function playerAC(){const a=rawAC();return a>20?20+Math.floor((a-20)/3):a;}
function spellDC(c){return 8+profBonus(c.level)+mod(c.stats[c.sAbil||c.prim])+(c.featArcane?1:0);}
function rollSave(target,abil,dc){
  const b=(target.save&&target.save[abil])||0;
  return rnd(20)+b>=dc;
}

// player bumps / attacks an enemy in melee
function playerMeleeAttack(e,extra){
  const w=G.weapon;
  let atkBonus=wMod(w)+profBonus(G.level)+(G.weaponAtk||0)+setBonuses().atk;
  if(G.blessTurns>0)atkBonus+=roll('1d4');
  let d20=rnd(20);
  // halfling lucky
  if(d20===1&&G.race.id==='halfling'){d20=rnd(20);}
  const adv=advantageOn(e,true);e.guided=false;G.advNow=adv||wolfFlanks(e);pTurn().struck=true;const first=firstBlow();if(FIGHT)FIGHT.opened=true;
  if(adv){const d2=rnd(20);d20=Math.max(d20,d2);}
  const crit=d20>=critOn()||first||sureCrit(e), fail=d20===1&&!crit;
  const total=d20+atkBonus;
  const hit=crit||(!fail&&total>=foeAC(e));

  attackDice([{sides:20,val:d20,label:w.abil.toUpperCase(),crit,fail}],
    crit?`Natural ${d20}: critical hit!`:fail?`NAT 1 — Miss!`:`${d20} + ${atkBonus} = ${total} vs AC ${foeAC(e)} — ${hit?'HIT':'Miss'}`,
    crit?'crit':fail?'fail':'',()=>{
    if(e.dead){endPlayerTurn();return;}
    G.swing={t:0,dx:Math.sign(e.x-G.x)||1,dy:Math.sign(e.y-G.y)};
    if(!hit){sfx('miss');msg(`${G.name} swings at the ${e.name} and misses.`,'sys');spawnText(e.x,e.y,'miss','#9b8870',14);finishPlayerAttack(e,extra);return;}
    resolvePlayerDamage(e,crit,w,extra);
  });
}

const critOn=()=>20-(hasFeat('improved_critical')?1:0)-(onPath('champion')?1:0)-(capped('champion')?1:0);
function resolvePlayerDamage(e,crit,w,extra){
  let dmg=roll(w.dmg);
  if(crit)dmg+=roll(w.dmg); // crit = roll dice twice
  if(crit&&hasFeat('brutal_critical'))dmg+=roll('2d'+w.dmg.split('d')[1]);
  if(crit&&G.race.id==='halforc')dmg+=rnd(parseInt(w.dmg.split('d')[1])); // savage crit extra die
  dmg+=wMod(w)+(G.weaponAtk||0)+blowBonus(e,crit);
  if(w.bonus){dmg+=roll(w.bonus);} // flametongue etc
  // rage
  if(G.raging)dmg+=G.level>=9?3:2;
  if(G.giantTurns>0)dmg+=4;
  if(G.blessTurns>0&&false){} // bless is to-hit
  // hunter's mark
  if(e.marked)dmg+=roll('1d6');
  if(hasFeat('colossus_slayer')&&e.hp<e.maxHp)dmg+=roll('1d8');
  if(hasFeat('improved_smite'))dmg+=roll('1d8');
  if(G.featBrute)dmg+=2;
  // sneak attack: scales with rogue level, doubled vs sleeping foes
  if(hasFeat('sneak_attack')&&G.advNow&&!(pw('Twin Strike')&&pTurn().sneaked)){pTurn().sneaked=true;
    const sd=Math.ceil(classLevel('rogue')/2)||1;
    let sneak=0;for(let i=0;i<sd;i++)sneak+=rnd(6);
    if(e.asleep)sneak*=2;
    dmg+=sneak;
    spawnText(e.x,e.y-0.4,`+${sneak} sneak`,'#2ecc71',13);
  }
  // divine smite (spend a slot if available)
  if(hasFeat('divine_smite')&&G.slots>0&&G.smiteArmed){
    let smite=roll(smiteDice());dmg+=smite;G.slots--;G.smiteArmed--;G.smote=true;
    spawnText(e.x,e.y-0.4,`+${smite} smite`,'#a569bd',13);
    msg(`Divine Smite sears the ${e.name} for ${smite}!`,'magic');
  }
  dmg=Math.max(1,dmg);
  if(crit){hitStop=6;critFlash=0.35;} // freeze-frame + screen flash on crits
  sfx(crit?'crit':'hit');
  if(e.asleep){e.asleep=false;} // waking on hit (unless sneak already doubled)
  msg(`${G.name} ${crit?'CRITICALLY ':''}hits the ${e.name} for ${dmg}!`,crit?'crit':'hit');
  // attack lunge anim
  lungePlayer(e);
  damageEnemy(e,dmg,'physical');afterHit(e,crit,false);
  // hellish rebuke / etc handled on enemy attacks
  finishPlayerAttack(e,extra);
}

function finishPlayerAttack(e,extra){
  extra+=takeMore();
  // extra attack (fighter/barb/ranger lvl5+ get one more; action surge etc handled elsewhere)
  if(extra>0&&e&&e.hp>0&&!gone(e)){
    setTimeout(()=>{busy=true;playerMeleeAttack(e,extra-1);},120);
    return;
  }
  if(extra>0&&FIGHT)FIGHT.strikes=extra; // the blow you still have, for another foe
  G.hidden=false;endPlayerTurn();
}

function damageEnemy(e,dmg,type){
  if(e.decoy){if(!e.dead)popCopy(e);return;}
  if(e.walled||(e.mist&&type==='physical')){spawnText(e.x,e.y-.4,'no effect','#a8998a',14);return;}
  // elemental resistance / vulnerability (dragons & others)
  if(e.resist&&e.resist===type){dmg=Math.floor(dmg/2);spawnText(e.x,e.y-0.6,'RESIST','#9b8870',12);}
  else if(e.vuln&&e.vuln===type){dmg=Math.ceil(dmg*1.5);spawnText(e.x,e.y-0.6,'WEAK!','#ffd34d',15);}
  if(type==='fire'&&e.fireResist)dmg=Math.floor(dmg/2);
  if(e.burnStops&&(type==='fire'||type==='acid'))e.scorched=true;
  dmg=opened(e,dmg);
  e.hp-=dmg;
  e.flash=1;e.hitShake=6;
  const tc=ELEM_COL[type]||'#ff9b8d';
  spawnText(e.x,e.y,`-${dmg}`,tc,20);
  spawnParticle(e.x,e.y,tc,10);
  if(e.hp<=0)killEnemy(e);else{takeWing(e);mistForm(e);splitLich(e);if(e.hoard)wakeHoard(e);}
}

function killEnemy(e){
  if(e.finalBoss&&souls().length){reviveLich(e);return;}
  if(fallTroll(e)||riseAgain(e))return;
  e.dead=true;
  G.kills=(G.kills||0)+1;
  award('first_blood');
  if(e.id==='goblin'&&statBump('goblinKills')>=25)award('goblin_bane');
  if(/dragon/i.test(e.name)&&statBump('dragonKills')>=5)award('dragonslayer');
  GHOSTS.push({e,glyph:e.glyph,x:e.x,y:e.y,t:1,big:e.big});
  spawnParticle(e.x,e.y,e.col,24,2.4);
  spawnText(e.x,e.y,'☠','#fff',26);
  // permanent blood stain where it fell
  STAINS.push({x:e.x,y:e.y,h:RAND()});
  if(STAINS.length>90)STAINS.shift();
  const gold=(e.gold[0]+rnd(Math.max(1,e.gold[1]-e.gold[0]+1))-1)*(cursed('restless')?2:1);
  G.gold+=gold;
  G.xp+=e.xp;
  sfx('gold');
  msg(`The ${e.name} is slain! +${e.xp} XP, +${gold} gold.`,'loot');
  if(e.goblinLoot){
    const pool=['Tower Shield','Dragonbone Helm','Elven Boots','Flametongue','Frost Brand','Longbow +1','Ring of Regeneration','Ring of Protection','Amulet of Health','Cloak of Bats','Dragon Scale Mail'];
    for(let i=0;i<2;i++)dropNear(e.x,e.y,makeVariant(pool[rnd(pool.length)-1],'legendary'));
    spawnExplosion(e.x,e.y,2,'#f0d472');
    msg('The Treasure Goblin bursts into a shower of riches!','loot');
  }
  // elite champions: death rattle + guaranteed quality drop
  if(e.elite){
    if(trait(e,'explosive')){
      const bd=roll('3d6');
      spawnExplosion(e.x,e.y,2,'#e67e22');sfx('fire');
      if(dist(e,G)<=2&&G.hp>0){msg(`The ${e.name} EXPLODES for ${bd}!`,'warn');LAST_HIT=`the ${e.name}'s death-blast`;damagePlayer(bd);}
      ENEMIES.forEach(o=>{if(o!==e&&!o.dead&&dist(o,e)<=2)damageEnemy(o,bd,'fire');});
    }
    dropNear(e.x,e.y,cursed('champions')?makeVariant(pick(ELITE_GEAR),'legendary'):lootName(ELITE_GEAR[rnd(ELITE_GEAR.length)-1],G.floor+3));
  }
  if(e.loot&&RAND()<.6){dropItem(e.x,e.y,lootName(e.loot,G.floor));}
  else if(RAND()<.25){dropItem(e.x,e.y,RAND()<.5?'Health Potion':'Scroll of Healing');}
  if(e.key){dropNear(e.x,e.y,'Small Key');msg('It was carrying a small key!','loot');}
  if(e.finalBoss){ENEMIES=ENEMIES.filter(q=>!q.decoy);setTimeout(()=>victory(),900);return;}
  if(e.mini)miniDown(e);if(G.ng)ngSpoils(e);
  ENEMIES=ENEMIES.filter(x=>!x.dead);
  checkLevelUp();
}

// ═══════════════════════════════════════════════════════════════
//  SPELLS
// ═══════════════════════════════════════════════════════════════
// cantrips gain a die at 5, 8, 11, 14 and 17, to keep up with a second strike; bigger spells grow steadily
const grow=(dice,every)=>{const [n,d]=dice.split('d').map(Number);return (n+Math.floor(G.level/every))+'d'+d;};
const cantrip=dice=>{const [n,d]=dice.split('d').map(Number);return (n+(G.level>=5)+(G.level>=8)+(G.level>=11)+(G.level>=14)+(G.level>=17))+'d'+d;};
// seasoned casters turn magic aside
const ward=d=>hasFeat('empowered_evocation')||hasFeat('potent_spellcasting')?Math.ceil(d/2):hasFeat('aura')?Math.ceil(d*.65):d;
const spellPower=()=>2*(G.soulPower||0)+(onPath('evoker')?Math.ceil(G.level*(capped('evoker')?1.5:.5)):0)+(hasFeat('empowered_evocation')?Math.max(0,mod(G.stats.int)):0)+(hasFeat('potent_spellcasting')?Math.max(0,mod(G.stats.wis)):0);
function spellAttack(c,e,dmgDice,type){
  let atk=mod(c.stats[c.sAbil])+profBonus(c.level);
  let d20=rnd(20);if(advantageOn(e,false)){d20=Math.max(d20,rnd(20));e.guided=false;}
  const crit=d20===20||firstBlow(),total=d20+atk;if(FIGHT)FIGHT.opened=true;
  if(!crit&&(d20===1||total<foeAC(e))){msg(`${c.name}'s spell misses the ${e.name}.`,'magic');spawnText(e.x,e.y,'miss','#9b8870',14);return true;}
  let d=roll(dmgDice)+spellPower();if(crit)d+=roll(dmgDice);
  if(e.marked)d+=roll('1d6');
  msg(`${c.name}'s spell ${crit?'CRITS':'hits'} the ${e.name} for ${d} ${type}!`,crit?'crit':'magic');
  damageEnemy(e,d,type);if(type==='radiant')kindle(e);return true;
}
function saveSpell(c,e,abil,dmgDice,type){
  let d=roll(dmgDice)+spellPower();if(firstBlow())d+=roll(dmgDice);if(FIGHT)FIGHT.opened=true;
  if(rollSave(e,abil,spellDC(c))){d=0;msg(`${e.name} dodges the ${type} flame!`,'magic');spawnText(e.x,e.y,'save','#9b8870',14);}
  else{msg(`${type[0].toUpperCase()+type.slice(1)} engulfs the ${e.name} for ${d}!`,'magic');damageEnemy(e,d,type);if(type==='radiant')kindle(e);}
  return true;
}
function dealSpell(c,e,d,type,label){
  if(e.marked)d+=roll('1d6');
  msg(`${label} for ${d} ${type}!`,'magic');damageEnemy(e,d,type);return true;
}

// ═══════════════════════════════════════════════════════════════
//  ENEMY AI
// ═══════════════════════════════════════════════════════════════

function enemyWander(e){
  const dirs=[[0,1],[0,-1],[1,0],[-1,0]];const d=dirs[rnd(4)-1];
  const nx=e.x+d[0],ny=e.y+d[1];
  if(passable(nx,ny)&&!enemyAt(nx,ny)&&!(nx===G.x&&ny===G.y)){e.x=nx;e.y=ny;enemyTrapCheck(e);}
}
// ── DREAD LICH BOSS AI ──
// Phase 1 (>66% HP): dread bolts & shadow blinks. Phase 2 (≤66%): raises undead servants.
// Phase 3 (≤33%): dread fury — bigger bolts and a life-drain aura.
function lichAct(e,cb){
  const frac=e.hp/e.maxHp;
  const phase=frac>0.66?1:frac>0.33?2:3;
  const seen=sees(e);
  if(phase>=2&&!e.p2){
    e.p2=true;
    msg('Vol\'tharix: "RISE, MY SERVANTS!"','warn');flashBanner('THE DEAD RISE','#a569bd');
    sfx('death');lichSummon(e,3);
  }
  if(phase>=3&&!e.p3){
    e.p3=true;
    msg('The Lich\'s form crackles with DREAD FURY!','warn');flashBanner('DREAD FURY','#e74c3c');
    sfx('crit');shake=Math.max(shake,12);
  }
  e.turnCount=(e.turnCount||0)+1;
  const d=dist(e,G);
  // phase 2+: keep raising the dead every few turns (max 4 servants up)
  if(phase>=2&&e.turnCount%4===0&&ENEMIES.filter(x=>!x.dead&&x.summoned).length<4){
    lichSummon(e,1);
    if(seen)msg('More dead claw up from the earth!','warn');
  }
  // phase 3: life-drain aura
  if(phase===3&&seen&&d<=3&&G.hp>0){
    const dr=roll('1d4');
    msg(`Vol'tharix's aura drains ${dr} life from ${G.name}!`,'hit');
    LAST_HIT="Vol'tharix's life-drain aura";
    damagePlayer(dr);
    e.hp=Math.min(e.maxHp,e.hp+dr);spawnText(e.x,e.y,'+'+dr,'#c0392b',13);
    if(G.hp<=0){cb();return;}
  }
  if(d<=1){
    // sometimes blinks out of melee rather than trading blows
    if(RAND()<0.3){
      lichBlink(e);
      if(seen)msg('Vol\'tharix blinks away in a swirl of shadow!','magic');
      cb();return;
    }
    enemyAttack(e,cb);return;
  }
  if(seen&&d<=8){lichBolt(e,cb,boltDice(e));return;}
  moveFoe(e,foeSpeed(e),cb);
}
function lichBolt(e,cb,dice){
  fireProjectile(e,{x:G.x,y:G.y},'#a569bd',()=>{
    if(turnedAway(e)){cb();return;}
    const ac=playerAC(),atk=rnd(20)+e.atk;
    if(atk<ac){
      msg(`Vol'tharix's dread bolt misses (${atk} vs AC ${ac}).`,'sys');
      spawnText(G.x,G.y,'miss','#9b8870',14);cb();return;
    }
    const d=soften(ward(roll(dice)+Math.floor((e.bonusDmg||0)/2)),e);
    msg(`A dread bolt sears ${G.name} for ${d} necrotic!`,'hit');
    spawnParticle(G.x,G.y,'#a569bd',14,2);
    LAST_HIT="Vol'tharix's dread bolt";
    damagePlayer(d);
    const drink=e.lit?0:Math.floor(d/2);
    e.hp=Math.min(e.maxHp,e.hp+drink);spawnText(e.x,e.y,'+'+drink,'#c0392b',13);
    cb();
  });
}
function lichSummon(e,n){
  const pool=['skeleton','zombie','wraith'];
  for(let i=0;i<n;i++){
    const spots=shuffle([[e.x+1,e.y],[e.x-1,e.y],[e.x,e.y+1],[e.x,e.y-1],[e.x+1,e.y+1],[e.x-1,e.y-1],[e.x+1,e.y-1],[e.x-1,e.y+1]]);
    const s=spots.find(([x,y])=>passable(x,y)&&!enemyAt(x,y)&&!(x===G.x&&y===G.y));
    if(!s)break;
    spawnMonster(pool[rnd(pool.length)-1],s[0],s[1]);
    const m=ENEMIES[ENEMIES.length-1];
    m.summoned=true;m.justSummoned=true;m.aware=true;m.xp=0;m.gold=[0,0]; // no farming the lich's servants
    spawnParticle(s[0],s[1],'#a569bd',14,1.8);
  }
}
function lichBlink(e){
  for(let t=0;t<40;t++){
    const nx=e.x+rnd(9)-5,ny=e.y+rnd(9)-5;
    if(passable(nx,ny)&&los(e.x,e.y,nx,ny)&&!enemyAt(nx,ny)&&!(nx===G.x&&ny===G.y)&&dist({x:nx,y:ny},G)>=3){ // line of sight: never into a sealed vault
      spawnParticle(e.x,e.y,'#a569bd',12,1.6);
      e.x=nx;e.y=ny;e.rx=nx;e.ry=ny; // blink = instant, no glide
      spawnParticle(nx,ny,'#a569bd',12,1.6);
      return;
    }
  }
}
function enemyAttack(e,cb){
  if(lag(e)>0){caughtUp(e,()=>enemyAttack(e,cb));return;} // walk up first, then strike
  if(G.hp<=0||e.dead){cb();return;}
  if(turnedAway(e)){lungeEnemy(e);setTimeout(cb,180*RUSH);return;}
  let atk=(G.reckless?Math.max(rnd(20),rnd(20)):rnd(20))+e.atk;
  const ac=playerAC();
  // dodge chances
  const crit=atk-e.atk===20;
  let dodged=false;
  if(G.race.id==='elf'&&RAND()<.18)dodged=true;
  if(G.dodge&&RAND()<G.dodge)dodged=true;
  if(dodged){msg(`${G.name} deftly dodges the ${e.name}!`,'sys');spawnText(G.x,G.y,'dodge','#5dade2',14);setTimeout(cb,180*RUSH);return;}
  if(!crit&&atk<ac){msg(`The ${e.name} attacks but misses (${atk} vs AC ${ac}).`,'sys');spawnText(G.x,G.y,'miss','#9b8870',14);lungeEnemy(e);parry(e);setTimeout(cb,180*RUSH);return;}
  let dmg=roll(e.dmg);if(crit)dmg+=roll(e.dmg);
  dmg+=e.bonusDmg||0; // New Game+ ferocity
  // barbarian rage resistance
  if(G.raging)dmg=Math.floor(dmg/2);
  if(hasFeat('uncanny_dodge')&&!G.dodgedHit){G.dodgedHit=true;dmg=Math.floor(dmg/2);}
  dmg=soften(dmg,e);
  lungeEnemy(e);
  msg(`The ${e.name} ${crit?'CRITS ':'hits '}${G.name} for ${dmg}!`,crit?'crit':'hit');
  LAST_HIT=e.finalBoss?e.name:'the '+e.name;
  damagePlayer(dmg);
  // elite elemental riders
  if(G.hp>0&&(trait(e,'blazing')||trait(e,'frozen'))){
    const el=trait(e,'blazing')?'fire':'frost';
    let x=roll('1d4');if(el==='fire'&&G.fireResist)x=Math.floor(x/2);
    if(x>0){msg(`${el==='fire'?'Searing heat':'Biting frost'} burns for ${x} more!`,'hit');spawnParticle(G.x,G.y,ELEM_COL[el],8);damagePlayer(x);}
  }
  if(e.lifeSteal&&!e.lit&&e.hp>0&&e.hp<e.maxHp){e.hp=Math.min(e.maxHp,e.hp+Math.floor(dmg/2));spawnText(e.x,e.y,`+${Math.floor(dmg/2)}`,'#c0392b',13);}
  if(e.stun&&RAND()<.3&&!rollSavePlayer('con',13)){G.stunnedT=1;msg(`${G.name} is STUNNED by psychic power!`,'warn');addCond('Stunned','#9b59b6');}
  // hellish rebuke
  if(G.race.id==='tiefling'&&G.hp>0&&e.hp>0){let r=roll('1d6');msg(`Hellish Rebuke burns the ${e.name} for ${r}!`,'magic');damageEnemy(e,r,'fire');}
  setTimeout(cb,200*RUSH);
}

function rollSavePlayer(abil,dc){
  let b=mod(G.stats[abil])+(G.saveBonus||0)+setBonuses().save+(G.featWarding?1:0);
  if(G.blessTurns>0)b+=roll('1d4');
  if(G.cls.feats&&G.cls.feats.includes('aura'))b+=2;
  if(G.race.id==='dwarf'&&abil==='con')b+=2;
  return rnd(20)+b>=dc;
}

function damagePlayer(dmg){
  dmg=Math.max(1,Math.round(dmg*(G.diff==='easy'?0.75:G.diff==='hard'?1.2:1)));
  if(G.tempHP>0){const a=Math.min(G.tempHP,dmg);G.tempHP-=a;dmg-=a;}
  G.hp-=dmg;shake=Math.max(shake,Math.min(12,dmg/2+3));
  G.floorDamaged=true; // spoils the Untouchable achievement for this floor
  G.hitT=1; // flinch animation
  sfx('enemyhit');
  spawnText(G.x,G.y,`-${dmg}`,'#ff5050',22);spawnParticle(G.x,G.y,'#e74c3c',8);
  if(G.hp<=0&&!cheatDeath()){
    if(G.diff!=='hard'&&(G.inv['Vial of Revive']||0)>0){
      G.inv['Vial of Revive']--;
      G.hp=Math.max(1,Math.ceil(G.maxHp/2));
      sfx('levelup');
      spawnExplosion(G.x,G.y,2,'#ff6b9d');
      flashBanner('✦ REVIVED ✦','#ff6b9d');
      msg('💖 Your Vial of Revive shatters — you rise again at half HP!','loot');
    }else{
      G.hp=0;G.diedTo=LAST_HIT;updateSidebar();setTimeout(()=>doom(),500);
    }
  }
  updateSidebar();
}
function heal(c,amt){
  c.hp=Math.min(c.maxHp,c.hp+amt);spawnText(c.x,c.y,`+${amt}`,'#2ecc71',20);spawnParticle(c.x,c.y,'#2ecc71',10);
  sfx('heal');updateSidebar();
}

// ═══════════════════════════════════════════════════════════════
//  TURN FLOW
// ═══════════════════════════════════════════════════════════════
function startPlayerTurn(){
  TURN_PENDING=false;tipTurn();
  if(gameOver)return;
  if(G.hp<=0){busy=true;return;} // the fallen take no turn, and nothing regenerates them
  G.dodgedHit=false;
  if(G.raging&&--G.rageTurns<=0){G.raging=false;msg(`${G.name}'s rage burns out.`,'sys');}
  // tick player statuses
  if(G.shieldTurns>0){G.shieldTurns--;if(G.shieldTurns<=0)G.shieldAC=0;}
  if(G.blessTurns>0)G.blessTurns--;
  if(G.giantTurns>0){G.giantTurns--;if(G.giantTurns<=0)removeCond('Giant');}
  if(G.poisonT>0){
    G.poisonT--;
    const p=rnd(4);
    if(G.race.id!=='dwarf'){
      G.hp-=p;spawnText(G.x,G.y,`-${p}`,'#27ae60',14);
      if(G.hp<=0){G.hp=0;G.diedTo='poison';updateSidebar();setTimeout(()=>doom(),400);return;}
    }
    if(G.poisonT<=0)removeCond('Poisoned');
  }
  let ground=0;for(const r of EXPLORED)for(const t of r)if(t)ground++;
  const fresh=ground>(G.ground||0);G.ground=ground; // no mending by standing about: it takes a fight, or new ground
  if(G.regenItem&&(FIGHT||fresh)&&G.hp<G.maxHp){G.hp=Math.min(G.maxHp,G.hp+G.regenItem);spawnText(G.x,G.y,'+'+G.regenItem,'#2ecc71',12);}
  fightRound();
  if(hasFeat('divine_smite'))G.smiteArmed=smites();
  G.actedBonus=false;
  busy=false;
  updateSidebar();
  if(G.hp<=0)return;
  saveGame(); // checkpoint once per full round
  if(G.stunnedT>0){ // the lost turn passes by itself
    G.stunnedT--;msg(`${G.name} is stunned and loses a turn!`,'warn');spawnText(G.x,G.y-0.4,'stunned','#aed6f1',15);
    removeCondIf('Stunned',G.stunnedT<=0);
    if(FIGHT)FIGHT.over=true;TURN_PENDING=true;busy=true;refreshView();setTimeout(enemiesAct,350);
  }
}
// One action, one answer: input stays locked from here until startPlayerTurn.
let TURN_PENDING=false,QUEUED=null;
const overlayOpen=()=>document.getElementById('generic-overlay').classList.contains('open');
const foesInSight=()=>ENEMIES.some(e=>!e.dead&&VIS[e.y]&&VIS[e.y][e.x]);
function endPlayerTurn(){
  if(FIGHT&&!FIGHT.over){settle();return;} // in a fight, only endTurn ends the turn
  if(TURN_PENDING)return;
  TURN_PENDING=true;busy=true;updateSidebar();
  setTimeout(enemiesAct,foesInSight()?90:25); // brisk when nobody is around
}
function waitTurn(){
  if(busy||gameOver)return;
  if(FIGHT){endTurn();return;}
  msg(`${G.name} holds position.`,'sys');
  // short rest heal a tiny bit if no enemies near
  endPlayerTurn();
}

// ═══════════════════════════════════════════════════════════════
//  MOVEMENT / INPUT
// ═══════════════════════════════════════════════════════════════
function decorAt(x,y){return DECOR.find(d=>d.x===x&&d.y===y);}
function doorClosedAt(x,y){return DOORS.find(d=>!d.open&&((d.x===x&&d.y===y)||(d.x2===x&&d.y2===y)));}
function solidAt(x,y){const d=decorAt(x,y);return (d&&d.solid)||pitAt(x,y);}
function passable(x,y){return x>=0&&y>=0&&x<MW&&y<MH&&MAP[y][x]!==T.WALL&&!solidAt(x,y)&&!doorClosedAt(x,y);}
function enemyAt(x,y){return ENEMIES.find(e=>!e.dead&&e.x===x&&e.y===y);}

// SHOVE: push an adjacent enemy a tile — into spikes, braziers, or a wall (slam!)
function tryShove(dx,dy){
  if(busy||gameOver||DLG)return;
  const e=enemyAt(G.x+dx,G.y+dy),d=decorAt(G.x+dx,G.y+dy);if(e&&gone(e))return;
  if(d&&d.type==='brazier'){
    if(!FIGHT){const w=ENEMIES.find(q=>!q.dead&&inView(q)&&dist(q,d)<=4);if(w)beginFight(!w.aware,w);}
    if(!spend('bonus'))return;busy=true;G.lunge={dx,dy,t:1};toppleBrazier(d,dx,dy);endPlayerTurn();return;
  }
  if(!e){msg('Nothing there to shove.','sys');return;}
  if(!FIGHT)beginFight(!e.aware,e);
  if(!spend('bonus'))return;
  busy=true;if(dx)G.face=dx>0?1:-1;G.lunge={dx,dy,t:1};
  const titan=onPath('titan')&&e.id!=='lich'&&!e.aloft;
  if((e.big||e.boss)&&!titan){msg(`${G.name} shoves the ${e.name}… it doesn't budge an inch.`,'sys');sfx('miss');endPlayerTurn();return;}
  did('shove');sfx('hit');let moved=0;const far=(1+(mod(G.stats.str)>=3?1:0))*(titan?2:1);
  while(moved<far){
    const tx=e.x+dx,ty=e.y+dy;
    if(pitAt(tx,ty)&&!enemyAt(tx,ty)){const bx=e.x,by=e.y;e.x=tx;e.y=ty;dropInPit(e,bx,by);moved=far;break;}
    if(!passable(tx,ty)||enemyAt(tx,ty)||(PET&&!PET.downed&&PET.x===tx&&PET.y===ty))break;
    e.x=tx;e.y=ty;moved++;enemyTrapCheck(e);if(e.dead||footing(e,true)||e.dead)break; // the fun part: spikes, flames, ice…
  }
  if(moved&&!e.fell){msg(`${G.name} shoves the ${e.name} back!`,'hit');if(!e.dead)spawnText(e.x,e.y,'shoved','#5dade2',14);}
  if(titan&&capped('titan')&&!e.dead)e.prone=true;
  if(moved<far&&!e.dead){
    const slam=roll('1d6')+Math.max(0,mod(G.stats.str))+(titan?roll(capped('titan')?'6d8':'2d8')+Math.floor(G.level/2):0),o=enemyAt(e.x+dx,e.y+dy);
    msg(`${G.name} slams the ${e.name} into ${o?`the ${o.name}`:'something hard'} for ${slam}!`,'hit');shake=Math.max(shake,5);damageEnemy(e,slam,'physical');if(o&&!o.dead)damageEnemy(o,Math.ceil(slam/2),'physical');
    const b=decorAt(e.x+dx,e.y+dy);if(b&&b.type==='oilbarrel')spillBarrel(b);
  }
  endPlayerTurn();
}
function tryMove(dx,dy,paid){
  if(busy||gameOver||DLG)return;
  const nx=G.x+dx,ny=G.y+dy;
  const e=enemyAt(nx,ny);
  if(e&&gone(e)){msg(e.walled?'It is inside the wall.':'Weapons pass through mist.','sys');return;}
  if(e&&e.aloft){msg(`The ${e.name} is in the air, out of reach.`,'sys');return;}
  if(e){const more=readyStrike(e);if(more<0)return;busy=true;playerMeleeAttack(e,more);return;}
  const dprop=decorAt(nx,ny);
  if(dprop&&dprop.interact){interactDecor(dprop);return;}
  // bump a revealed cracked wall to smash into the hidden vault
  const sec=SECRETS.find(s=>s.x===nx&&s.y===ny&&s.revealed&&!s.open);
  if(sec){busy=true;openSecret(sec);return;}
  // heavy doors: shoulder them open
  const dr=doorClosedAt(nx,ny);
  if(dr&&dr.pz&&tryDoor2(dr))return;
  if(dr){
    if(FIGHT){if(FIGHT.move<1){msg('No movement left.','sys');return;}FIGHT.move--;}
    dr.open=true;did('door');sfx('door');
    msg('You shove the heavy door open.','sys');
    shake=Math.max(shake,3);
    VIS=computeFOV(G.x,G.y);
    checkSpeakers();
    busy=true;endPlayerTurn();return;
  }
  if(!passable(nx,ny)){if(pitAt(nx,ny))spawnText(nx,ny,'a long way down','#a8998a',13);return;}
  if(FIGHT&&!paid){
    const c=stepCost(nx,ny);
    if(FIGHT.move<c){msg(FIGHT.move?'The oil is too slow to cross with what movement is left.':'No movement left. Space ends your turn.','sys');spawnText(G.x,G.y-.5,'no movement','#a8998a',13);return;}
    if(VIEW.tele.has(K(G.x,G.y))&&!VIEW.tele.has(K(nx,ny)))did('step');
    provoke(nx,ny,()=>{if(!FIGHT||FIGHT.over)return;FIGHT.move-=c;tryMove(dx,dy,true);});
    return;
  }
  if(dx)G.face=dx>0?1:-1; // hero faces the way they walk
  const _ox=G.x,_oy=G.y;
  G.x=nx;G.y=ny;sfx('step');
  dust(_ox,_oy);
  // pick up items
  const it=ITEMS_ON.find(i=>i.x===nx&&i.y===ny);
  if(it)pickup(it);
  // stairs
  if(MAP[ny][nx]===T.STAIR&&!FIGHT){VIS=computeFOV(G.x,G.y);updateCamera();stairPrompt();return;}
  if(MAP[ny][nx]===T.STAIR)msg('Not with foes at your heels. Finish this, or lose them first.','warn');
  VIS=computeFOV(G.x,G.y);
  updateCamera();
  // hidden traps: step on one and it fires; survive and keep moving
  const stepped=trapAt(G.x,G.y);
  if(stepped&&!stepped.mine){triggerTrap(stepped);if(G.hp<=0)return;}
  checkTraps();     // passive perception on nearby tiles
  checkSecrets();   // …and on suspicious walls
  checkSpeakers(); // newly-revealed bosses get their say
  footing(G,true);if(G.hp<=0)return;
  enterRooms();
  endPlayerTurn();
}

// ── UPGRADE ADVISOR: is this gear better than what's equipped in its slot? ──
function avgRoll(str){
  const m=String(str).match(/(\d+)d(\d+)([+-]\d+)?/);
  if(!m)return parseInt(str)||0;
  return +m[1]*(+m[2]+1)/2+(m[3]?+m[3]:0);
}
function gearScore(name){
  const it=ITEMS[name];if(!it||!it.slot)return 0;
  if(it.slot==='weapon')
    return avgRoll(it.dmg)+(it.bonus?avgRoll(it.bonus):0)+(it.atk||0)*1.5+(it.ranged?1:0);
  return (it.ac||0)*10+(it.maxhp||0)*0.8+(it.dodge||0)*60+(it.regen||0)*8+(it.save||0)*5+(it.fireResist?5:0);
}
function isUpgrade(name){
  const it=ITEMS[name];if(!it||!it.slot||!G.cls)return false;
  const cur=it.slot==='weapon'?(G.weapon&&G.weapon.name):(G.equip&&G.equip[it.slot]);
  if(!cur)return true; // anything beats an empty slot
  if(it.slot==='weapon'&&!!it.ranged!==(G.cls.id==='ranger'))return false; // a bow is no upgrade to a swordsman, nor a blade to an archer
  return gearScore(name)>gearScore(cur)+0.01;
}
function notifyIfUpgrade(name){
  if(!isUpgrade(name))return;
  const it=ITEMS[name];
  const cur=it.slot==='weapon'?(G.weapon&&G.weapon.name):(G.equip&&G.equip[it.slot]);
  spawnText(G.x,G.y-0.6,'⬆ UPGRADE!','#7ee2a8',15);
  sfx('click');
  msg(`⬆ ${name} beats your ${cur||'empty '+it.slot+' slot'} — open the Pack to equip!`,'heal');
}
function pickup(it){
  if(!canCarry(it.name)){msg(`You can carry only ${maxPotions()} healing potions. The ${it.name} stays here.`,'sys');spawnText(it.x,it.y,'pack full','#a8998a',13);return;}
  ITEMS_ON=ITEMS_ON.filter(i=>i!==it);
  if(it.hoard)ENEMIES.filter(e=>e.hoard).forEach(wakeHoard);
  sfx('gold');
  if(it.name==='__gold'){G.gold+=it.amt;msg(`Found ${it.amt} gold!`,'loot');return;}
  G.inv[it.name]=(G.inv[it.name]||0)+1;
  msg(`Picked up ${it.name}.`,'loot');spawnText(it.x,it.y,'+'+it.name,ITEMS[it.name].col,13);
  notifyIfUpgrade(it.name);
}
function dropItem(x,y,name){
  // find empty adjacent if occupied
  if(!(cursed('famine')&&mends(name)))ITEMS_ON.push({x,y,name});
}

// click-to-path
// one arrow already in flight lands (or doesn't)
function arrowHit(e){
  const w=G.weapon;
  let atk=wMod(w)+profBonus(G.level)+(G.weaponAtk||0)+setBonuses().atk;
  if(G.blessTurns>0)atk+=roll('1d4');
  let d20=rnd(20);if(d20===1&&G.race.id==='halfling')d20=rnd(20);
  if(advantageOn(e,false)){d20=Math.max(d20,rnd(20));e.guided=false;}
  pTurn().struck=true;const first=firstBlow();if(FIGHT)FIGHT.opened=true;const crit=d20>=critOn()||first||sureCrit(e),total=d20+atk;
  if(!crit&&(d20===1||total<foeAC(e))){msg(`${G.name}'s arrow misses the ${e.name} (${total} vs AC ${foeAC(e)}).`,'sys');spawnText(e.x,e.y,'miss','#9b8870',14);return;}
  let dmg=roll(w.dmg);if(crit)dmg+=roll(w.dmg);dmg+=wMod(w)+(G.weaponAtk||0)+blowBonus(e,crit);
  if(crit&&hasFeat('brutal_critical'))dmg+=roll('2d'+w.dmg.split('d')[1]);
  if(w.bonus)dmg+=roll(w.bonus);
  if(G.giantTurns>0)dmg+=4;
  if(e.marked)dmg+=roll('1d6');
  if(hasFeat('colossus_slayer')&&e.hp<e.maxHp)dmg+=roll('1d8');
  if(G.featBrute)dmg+=2;
  if(crit){hitStop=5;critFlash=0.3;}
  sfx(crit?'crit':'hit');e.asleep=false;
  msg(`${G.name}'s arrow ${crit?'CRITS ':'strikes '}the ${e.name} for ${dmg}!`,crit?'crit':'hit');
  damageEnemy(e,dmg,'physical');afterHit(e,crit,true);pierce(e);
}
function rangedAttack(e){
  const more=readyStrike(e);if(more<0)return;
  busy=true;let shots=1+more;
  const loose=()=>fireProjectile(G,e,'#d7d0c0',()=>{
    if(!e.dead)arrowHit(e);shots+=takeMore();
    if(--shots>0&&!e.dead&&!gameOver){loose();return;}
    if(shots>0&&FIGHT)FIGHT.strikes=shots;
    G.hidden=false;endPlayerTurn();
  });
  loose();
}

// ═══════════════════════════════════════════════════════════════
//  PROJECTILES / LUNGE ANIM
// ═══════════════════════════════════════════════════════════════
let ANIMS=[];
function fireProjectile(from,to,col,cb){
  busy=true;
  ANIMS.push({type:'proj',x:from.x,y:from.y,tx:to.x,ty:to.y,t:0,col,cb});
}
function lungePlayer(e){G.lunge={dx:Math.sign(e.x-G.x),dy:Math.sign(e.y-G.y),t:1};}
function lungeEnemy(e){e.lunge={dx:Math.sign(G.x-e.x),dy:Math.sign(G.y-e.y),t:1};}

// ═══════════════════════════════════════════════════════════════
//  FLOOR / LEVEL
// ═══════════════════════════════════════════════════════════════
function loadFloor(floor){
  dealDaily(floor);
  G.floor=floor;G.rests=restsPerFloor();G.ground=0;if(floor===10)G.jarsBroken=0;TURN_PENDING=false;QUEUED=null;FIGHT=null;AIM=null;WALK=null;SURF={};PITS=new Set();PZ=[];BOMBS=[];
  const m=makeMap(floor);
  MAP=m.map;ROOMS=m.rooms;
  EXPLORED=Array.from({length:MH},()=>Array(MW).fill(false));
  THEME=themeFor(floor);
  G.floorDamaged=false; // fresh Untouchable attempt
  if(floor===10)award('deep10');
  // place player in first room
  const r0=ROOMS[0];G.x=r0.cx;G.y=r0.cy;G.rx=G.x;G.ry=G.y;
  ENEMIES=[];ITEMS_ON=[];PARTICLES=[];FLOATERS=[];ANIMS=[];DECOR=[];STAINS=[];TRAPS=[];GHOSTS=[];
  initMotes();
  // lay hidden traps (never near the start)
  {
    const tkeys=Object.keys(TRAP_TYPES);
    const n=2+rnd(3)+Math.floor(floor/3);
    for(let i=0;i<n;i++){
      for(let t=0;t<30;t++){
        const r=ROOMS[rnd(ROOMS.length)-1];
        const x=r.x+rnd(Math.max(1,r.w-1))-1,y=r.y+rnd(Math.max(1,r.h-1))-1;
        if(!MAP[y]||MAP[y][x]!==T.FLOOR)continue;
        if(Math.abs(x-G.x)+Math.abs(y-G.y)<5)continue;
        if(trapAt(x,y))continue;
        TRAPS.push({x,y,type:tkeys[rnd(tkeys.length)-1],revealed:false,checked:false,disarmed:false});
        break;
      }
    }
  }
  // spawn monsters (skip first room)
  if(floor===10){
    // final boss room = last room, lich at center
    const lr=ROOMS[ROOMS.length-1];
    spawnMonster('lich',lr.cx,lr.cy);
    if(G.ng)lichAgain(ENEMIES[ENEMIES.length-1]);
    // a few guards
    for(let i=0;i<3;i++){const rr=ROOMS[1+rnd(ROOMS.length-2)-1];spawnMonster(RAND()<.5?'vampire':'wraith',rr.cx+rnd(3)-2,rr.cy+rnd(3)-2);}
  }else{
    const deepK=DEEP[floor]?layDeep(floor):0; // floors 6 to 9 are laid out in groups
    const pool=floorPool(floor);
    const count=deepK?0:Math.min(3+Math.ceil(floor*0.7),ROOMS.length-1+3); // fewer, and each one matters
    for(let i=0;i<count;i++){
      const r=ROOMS[1+rnd(ROOMS.length-1)-1];if(!r)continue;
      const id=pool[rnd(pool.length)-1];
      let x=r.x+rnd(r.w)-1,y=r.y+rnd(r.h)-1;
      if(passable(x,y)&&!enemyAt(x,y)&&!(x===G.x&&y===G.y)){
        spawnMonster(id,x,y);
        const m=ENEMIES[ENEMIES.length-1];
        if(!m.boss&&RAND()<0.15)makeElite(m); // ~15% champions
      }
    }
    // treasure
    const tcount=2+rnd(3);
    for(let i=0;i<tcount;i++){
      const r=ROOMS[rnd(ROOMS.length)-1];const x=r.x+rnd(r.w)-1,y=r.y+rnd(r.h)-1;
      if(passable(x,y)){
        const tbl=['Health Potion','Health Potion','Scroll of Fireball','Greater Potion','Antidote','Ring of Protection','Potion of Giants','Flametongue','Amulet of Health','Scroll of Frost','Scroll of Lightning','Scroll of Acid','Scroll of Venom','Wooden Shield','Iron Helm','Leather Boots','Elven Boots','Vial of Revive'];
        const w=floor>=4?tbl:tbl.slice(0,5);
        ITEMS_ON.push({x,y,name:lootName(w[rnd(w.length)-1],floor)});
      }
    }
    // gold piles
    for(let i=0;i<3;i++){const r=ROOMS[rnd(ROOMS.length)-1];ITEMS_ON.push({x:r.x+rnd(r.w)-1,y:r.y+rnd(r.h)-1,name:'__gold',amt:rnd(15)+floor*2});}
    // a dragon guards the descent on lair floors
    if(floor===7||floor===9){
      const lr=ROOMS[ROOMS.length-1];
      const pool=floor===9?['reddragon','bluedragon','greendragon','whitedragon','blackdragon','golddragon']:['blackdragon','greendragon','whitedragon'];
      const id=pool[rnd(pool.length)-1];
      const spots=[[lr.cx,lr.cy-1],[lr.cx-1,lr.cy],[lr.cx+1,lr.cy],[lr.cx,lr.cy+1]];
      const spot=spots.find(([x,y])=>passable(x,y)&&MAP[y][x]!==T.STAIR&&!enemyAt(x,y)&&!(x===G.x&&y===G.y))||[lr.cx,lr.cy-1];
      spawnMonster(id,spot[0],spot[1]);
      const gd=ENEMIES[ENEMIES.length-1];
      gd.guardian=true;gd.big=true;toughen(gd);
      gd.name='Elder '+gd.name;
      gd.hp=Math.floor(gd.hp*1.5);gd.maxHp=gd.hp;
      gd.xp=Math.floor(gd.xp*1.5*Math.max(1,deepK));
      G.dragonMet=G.dragonMet||{};
      const met=G.dragonMet[gd.breathType]||0;
      G.dragonMet[gd.breathType]=met+1;
      const linePool=DRAGON_LINES[gd.breathType]||DRAGON_LINES.fire;
      gd.speech=[[gd.name,gd.glyph,linePool[met%linePool.length]],
                 [G.name,(G.emoji||G.race.emoji),HERO_REPLIES[rnd(HERO_REPLIES.length)-1]]];
      setTimeout(()=>msg(`An ${gd.name} guards the stairs! Slay it to descend.`,'warn'),300);
    }
  }
  // rare treasure goblin sighting
  if(floor>=2&&floor<10&&RAND()<0.18){
    const r=ROOMS[1+rnd(ROOMS.length-1)-1];
    if(r&&passable(r.cx,r.cy)&&!enemyAt(r.cx,r.cy))spawnMonster('tgoblin',r.cx,r.cy);
  }
  placeDoors();
  placeDecor(floor);
  layCoffins();
  layPools();
  buildWallDeco();
  initFog();
  // a chained prisoner may be languishing somewhere (floors 2–9)
  if(floor>=2&&floor<10&&RAND()<0.25){
    for(let t=0;t<20;t++){
      const r=ROOMS[1+rnd(ROOMS.length-1)-1];if(!r)break;
      const x=r.x+rnd(Math.max(1,r.w-2)),y=r.y+rnd(Math.max(1,r.h-2));
      if(MAP[y]&&MAP[y][x]===T.FLOOR&&passable(x,y)&&!enemyAt(x,y)&&!decorAt(x,y)&&!(x===G.x&&y===G.y)&&!ITEMS_ON.some(i=>i.x===x&&i.y===y)){
        DECOR.push({x,y,type:'prisoner',glyph:'🧎',solid:true,interact:'rescue',light:true,lcol:[170,190,255]});
        break;
      }
    }
  }
  // companion comes down the stairs with you (downed friends limp back up at half HP)
  if(PET){
    if(PET.downed){PET.downed=false;PET.hp=Math.max(1,Math.floor(PET.maxHp/2));setTimeout(()=>msg(`${PET.name} limps after you, wounds half-mended.`,'heal'),400);}
    else PET.hp=Math.min(PET.maxHp,PET.hp+Math.ceil(PET.maxHp*0.25));
    const spots=[[G.x+1,G.y],[G.x-1,G.y],[G.x,G.y+1],[G.x,G.y-1]];
    const s=spots.find(([x,y])=>passable(x,y))||[G.x,G.y];
    PET.x=s[0];PET.y=s[1];PET.rx=PET.x;PET.ry=PET.y;
  }
  // a caged wolf, desperate for a friend (only if you don't have one)
  if((!PET||G.daily)&&floor<10&&RAND()<0.22){ // a daily deals the cage to everyone, then clears it for those with a wolf
    for(let t=0;t<20;t++){
      const r=ROOMS[1+rnd(ROOMS.length-1)-1];if(!r)break;
      const x=r.x+rnd(Math.max(1,r.w-2)),y=r.y+rnd(Math.max(1,r.h-2));
      if(MAP[y]&&MAP[y][x]===T.FLOOR&&passable(x,y)&&!enemyAt(x,y)&&!decorAt(x,y)&&!trapAt(x,y)&&!(x===G.x&&y===G.y)){
        DECOR.push({x,y,type:'wolfcage',glyph:'🐺',solid:true,interact:'wolfcage',light:true,lcol:[150,175,210]});
        break;
      }
    }
  }
  // secret vault: a hidden chamber behind a cracked wall (spot it with Perception)
  SECRETS=[];
  if(floor>=2&&RAND()<0.65){
    outer:
    for(let t=0;t<60;t++){
      const r=ROOMS[rnd(ROOMS.length)-1];
      const dir=rnd(4); // 1 E, 2 W, 3 S, 4 N
      let dx=0,dy=0,doorX,doorY;
      if(dir===1){dx=1;doorX=r.x+r.w;doorY=r.y+rnd(r.h)-1;}
      else if(dir===2){dx=-1;doorX=r.x-1;doorY=r.y+rnd(r.h)-1;}
      else if(dir===3){dy=1;doorX=r.x+rnd(r.w)-1;doorY=r.y+r.h;}
      else{dy=-1;doorX=r.x+rnd(r.w)-1;doorY=r.y-1;}
      const vw=dx?2+rnd(2):2,vh=dy?2+rnd(2):2; // vault size
      // interior cells + surrounding ring must all be solid wall (except the door)
      const cells=[];
      for(let ix=0;ix<(dx?vw:vw);ix++)for(let iy=0;iy<(dy?vh:vh);iy++){
        cells.push([doorX+dx+(dx?ix*dx:ix-((vw/2)|0)),doorY+dy+(dy?iy*dy:iy-((vh/2)|0))]);
      }
      for(const [cx,cy] of cells){
        if(cx<1||cy<1||cx>=MW-1||cy>=MH-1)continue outer;
        for(let ox=-1;ox<=1;ox++)for(let oy=-1;oy<=1;oy++){
          const nx=cx+ox,ny=cy+oy;
          if(nx===doorX&&ny===doorY)continue;
          if(cells.some(([a,b])=>a===nx&&b===ny))continue;
          if(!MAP[ny]||MAP[ny][nx]!==T.WALL)continue outer;
        }
      }
      if(MAP[doorY][doorX]!==T.WALL)continue;
      // carve the chamber (door stays walled until smashed)
      cells.forEach(([cx,cy])=>MAP[cy][cx]=T.FLOOR);
      const sec={x:doorX,y:doorY,revealed:false,checked:false,open:false,kind:'loot'};
      SECRETS.push(sec);
      if(RAND()<0.3){ // monster closet!
        sec.kind='closet';
        cells.slice(0,2).forEach(([cx,cy])=>{
          spawnMonster(floorPool(floor)[1]||'skeleton',cx,cy);
          makeElite(ENEMIES[ENEMIES.length-1]);
        });
        const [lx,ly]=cells[cells.length-1];
        ITEMS_ON.push({x:lx,y:ly,name:lootName(ELITE_GEAR[rnd(ELITE_GEAR.length)-1],floor+4)});
      }else{ // treasure vault
        cells.forEach(([cx,cy],i)=>{
          if(i===0)ITEMS_ON.push({x:cx,y:cy,name:'__gold',amt:30+rnd(30)+floor*5});
          else if(RAND()<0.7)ITEMS_ON.push({x:cx,y:cy,name:lootName(ELITE_GEAR[rnd(ELITE_GEAR.length)-1],floor+3)});
        });
      }
      break;
    }
  }
  // a shrine, blood altar, or golden idol may stand somewhere (one per floor, 60%)
  if(floor<10&&RAND()<0.6){
    const SHRINE_DEFS=[
      {type:'shrine',glyph:'⛩️',interact:'shrine',lcol:[190,160,255]},
      {type:'altar',glyph:'⚱️',interact:'altar',lcol:[255,90,90]},
      {type:'idol',glyph:'🛕',interact:'idol',lcol:[255,215,110]},
    ];
    const sd=SHRINE_DEFS[rnd(3)-1];
    for(let t=0;t<20;t++){
      const r=ROOMS[1+rnd(ROOMS.length-1)-1];if(!r)break;
      const x=r.x+rnd(Math.max(1,r.w-2)),y=r.y+rnd(Math.max(1,r.h-2));
      if(MAP[y]&&MAP[y][x]===T.FLOOR&&passable(x,y)&&!enemyAt(x,y)&&!decorAt(x,y)&&!trapAt(x,y)&&!(x===G.x&&y===G.y)&&!ITEMS_ON.some(i=>i.x===x&&i.y===y)){
        DECOR.push({x,y,...sd,solid:true,light:true});
        break;
      }
    }
  }
  if(PET)DECOR=DECOR.filter(d=>d.type!=='wolfcage');
  dealDaily(floor+100);layPuzzles(floor);if(G.ng)layCurses();dealDaily(floor+200);layPits(floor);freeDice();
  VIS=computeFOV(G.x,G.y);
  resizeCanvas();
  enterFloor();
  document.getElementById('floor-banner').textContent=floor===10?"⚜ The Lich's Sanctum ⚜":`Floor ${floor} of 10 · ${THEME.name}`;
  flashBanner(floor===10?"THE DREAD LICH AWAITS":`Floor ${floor}`,floor===10?'#9b59b6':'#c9a227');
  if(floor===10)setTimeout(()=>startDialogue([
    ["Vol'tharix the Dread Lich",'☠️','"So. The gnat that gnawed its way through my dungeon arrives at last."'],
    ["Vol'tharix the Dread Lich",'☠️','"I have devoured a thousand heroes. Your soul will fuel my phylactery for an AGE."'],
    [G.name,(G.emoji||G.race.emoji),'"Your reign of dread ends today, lich. For the realm!"'],
  ]),600);
  updateSidebar();
  busy=false;
  saveGame();
}
function spawnMonster(id,x,y){
  const def=MONSTERS[id];
  let hp=roll(def.hp);
  if(G.diff==='hard')hp=Math.floor(hp*1.2);
  if(/dragon$/.test(id))hp=Math.floor(hp*.9); // their tricks make up for it
  // the deeper you go, the hardier they breed
  const deep=Math.max(0,G.floor-2);
  hp=Math.floor(hp*(1+0.08*deep));
  const ng=G.ng||0;
  if(ng)hp=Math.floor(hp*(1+0.45*ng)); // New Game+ scaling
  ENEMIES.push({...def,id,x,y,aware:!!FIGHT,rx:x,ry:y,hp,maxHp:hp,flash:0,hitShake:0,gold:def.gold});
  {const m=ENEMIES[ENEMIES.length-1];m.atk+=Math.floor((G.floor+1)/3);m.bonusDmg=Math.floor(G.floor*G.floor*0.11+G.floor*0.9);m.xp=Math.floor(m.xp*1.2);} // few, but every blow counts
  if(ng){
    const m=ENEMIES[ENEMIES.length-1];
    m.atk+=ng;m.bonusDmg=(m.bonusDmg||0)+2*ng;
    m.xp=Math.floor(m.xp*(1+0.3*ng));
  }
}
// doors at corridor pinch-points (a floor tile squeezed between opposite walls)
function placeDoors(){
  DOORS=[];
  const flo=(x,y)=>MAP[y]&&MAP[y][x]===T.FLOOR;
  const wal=(x,y)=>!MAP[y]||MAP[y][x]===T.WALL;
  const tryDoor=(x,y,x2,y2)=>{
    if(Math.abs(x-G.x)+Math.abs(y-G.y)<4)return false;               // never box in the spawn
    if(MAP[y][x]===T.STAIR||trapAt(x,y)||(x2!=null&&trapAt(x2,y2)))return false;
    if(DOORS.some(d=>Math.abs(d.x-x)+Math.abs(d.y-y)<=2))return false; // spread them out
    if(RAND()<0.45){DOORS.push({x,y,x2,y2,open:false});return true;}
    return false;
  };
  for(let y=1;y<MH-2;y++)for(let x=1;x<MW-2;x++){
    if(DOORS.length>=10)return;
    if(!flo(x,y))continue;
    // 1-wide pinches
    if(wal(x,y-1)&&wal(x,y+1)&&flo(x-1,y)&&flo(x+1,y)){tryDoor(x,y,null,null);continue;}
    if(wal(x-1,y)&&wal(x+1,y)&&flo(x,y-1)&&flo(x,y+1)){tryDoor(x,y,null,null);continue;}
    // 2-wide horizontal corridor → vertical double-door pair
    if(flo(x,y+1)&&wal(x,y-1)&&wal(x,y+2)&&flo(x-1,y)&&flo(x-1,y+1)&&flo(x+1,y)&&flo(x+1,y+1)){tryDoor(x,y,x,y+1);continue;}
    // 2-wide vertical corridor → horizontal double-door pair
    if(flo(x+1,y)&&wal(x-1,y)&&wal(x+2,y)&&flo(x,y-1)&&flo(x+1,y-1)&&flo(x,y+1)&&flo(x+1,y+1))tryDoor(x,y,x+1,y);
  }
}
// deterministic wall dressing: find the torch positions once so their light can glow
function buildWallDeco(){
  TORCHES=[];
  for(let y=1;y<MH;y++)for(let x=0;x<MW;x++){
    if(MAP[y][x]!==T.WALL)continue;
    if(!(y+1<MH&&MAP[y+1][x]!==T.WALL))continue; // exposed faces only
    if(tileHash(x,y)>=0.94)TORCHES.push({x,y});
  }
}
function initMotes(){
  MOTES=[];
  for(let i=0;i<55;i++)MOTES.push({x:RAND()*MW*TS,y:RAND()*MH*TS,s:RAND()*1.4+0.4,ph:RAND()*Math.PI*2,sp:RAND()*0.09+0.02});
}
function initFog(){
  FOGS=[];
  const cfg={'Stone Halls':[6,0.05],'Fungal Depths':[8,0.09],'Ember Reaches':[5,0.05],'Necropolis':[10,0.13]}[THEME.name]||[6,0.06];
  for(let i=0;i<cfg[0];i++)FOGS.push({x:RAND()*MW*TS,y:RAND()*MH*TS,r:70+RAND()*90,vx:(RAND()<0.5?-1:1)*(0.06+RAND()*0.16),ph:RAND()*6,a:cfg[1]});
}

// scatter furniture & props through the rooms (interior tiles only, so corridors stay open)
function placeDecor(floor){
  DECOR=[];
  ROOMS.forEach((r,ri)=>{
    const n=ri===0?rnd(2)-1:2+rnd(4); // start room nearly bare
    for(let i=0;i<n;i++){
      const x=r.x+rnd(Math.max(1,r.w-2)),y=r.y+rnd(Math.max(1,r.h-2)); // interior only
      if(x<0||y<0||x>=MW||y>=MH)continue;
      if(MAP[y][x]!==T.FLOOR)continue;        // never on walls or stairs
      if(x===r.cx&&y===r.cy)continue;         // keep the corridor hub clear
      if(x===G.x&&y===G.y)continue;
      if(enemyAt(x,y)||decorAt(x,y))continue;
      if(ITEMS_ON.some(it=>it.x===x&&it.y===y))continue;
      const key=PROP_KEYS[rnd(PROP_KEYS.length)-1];
      DECOR.push({x,y,type:key,...PROPS[key]});
    }
  });
}
// drop an item on a tile (or the nearest free one) so multiple drops don't stack
function dropNear(x,y,name){
  const spots=[[x,y],[x+1,y],[x-1,y],[x,y+1],[x,y-1],[x+1,y+1],[x-1,y-1],[x+1,y-1],[x-1,y+1]];
  for(const [sx,sy] of spots){
    if(passable(sx,sy)&&!(sx===G.x&&sy===G.y)&&!ITEMS_ON.some(i=>i.x===sx&&i.y===sy)){ITEMS_ON.push({x:sx,y:sy,name});return;}
  }
  ITEMS_ON.push({x,y,name});
}
// ── THE COMPANION: a rescued wolf that fights at your side ──
function freeWolf(d){
  if(PET){msg('You already travel with a companion.','sys');return;}
  DECOR=DECOR.filter(p=>p!==d);
  const names=['Fang','Ghost','Ash','Luna','Grim','Biscuit','Shadow','Rex'];
  const nm=names[rnd(names.length)-1];
  PET={name:nm,glyph:'🐺',x:d.x,y:d.y,rx:d.x,ry:d.y,
    hp:10+G.floor*3,maxHp:10+G.floor*3,ac:12,
    atk:3+Math.floor(G.floor/2),dmg:'1d6+'+Math.max(1,Math.floor(G.floor/3)),downed:false};
  sfx('heal');spawnParticle(d.x,d.y,'#aed6f1',14,2);
  award('wolf_friend');
  startDialogue([
    [nm+' the Wolf','🐺','*The cage creaks open. The wolf noses your hand… then takes its place at your side.*'],
    [G.name,(G.emoji||G.race.emoji),'"Easy, friend. Let\'s hunt."'],
  ],()=>{msg(`🐺 ${nm} the wolf joins you! It fights at your side.`,'loot');updateSidebar();});
}
// the wolf takes its turn before the monsters move
function enemyAttackPet(e,cb){
  if(lag(e)>0){caughtUp(e,()=>enemyAttackPet(e,cb));return;}
  const ar=rnd(20)+e.atk;
  if(ar<PET.ac){
    if(VIS[e.y]&&VIS[e.y][e.x])msg(`The ${e.name} snaps at ${PET.name} and misses.`,'sys');
    setTimeout(cb,150);return;
  }
  const dm=roll(e.dmg);
  PET.hp-=dm;
  msg(`The ${e.name} hits ${PET.name} for ${dm}!`,'hit');
  spawnText(PET.x,PET.y,'-'+dm,'#ff9b8d',15);
  if(PET.hp<=0){
    PET.hp=0;PET.downed=true;
    msg(`${PET.name} collapses with a whimper!`,'warn');sfx('death');
    spawnText(PET.x,PET.y,'😢','#fff',20);
  }
  updateSidebar();
  setTimeout(cb,150);
}

// ── SHRINES, ALTARS & IDOLS: per-floor gambles ──
function shrinePrompt(d){
  busy=true;
  const ov=document.getElementById('generic-overlay'),p=document.getElementById('generic-panel');
  const sac=Math.max(1,Math.ceil(G.hp*0.25));
  const cfg={
    shrine:{title:'⛩️ Shrine of Fate',sub:'Ancient power hums in the stone. Pray… if you dare.',
      act:`🙏 Pray <span style="margin-left:auto;font-size:.75rem;color:var(--muted)">60% blessing · 40% curse</span>`,actP:'Kneel and accept whatever the fates decree.'},
    altar:{title:'⚱️ Blood Altar',sub:'The basin thirsts. Great gifts for great pain.',
      act:`🩸 Offer your blood <span style="margin-left:auto;color:#ff8b7d">−${sac} HP</span>`,actP:'Sacrifice a quarter of your life for a treasure of power.'},
    idol:{title:'🛕 Golden Idol',sub:'Its jeweled eyes follow your coin purse.',
      act:`🪙 Donate <span style="margin-left:auto;color:#f0d472">50g</span>`,actP:`Tribute buys favor: experience${G.gold<50?' (you cannot afford it)':''}.`},
  }[d.interact];
  p.innerHTML=`<h2>${cfg.title}</h2><div class="psub">${cfg.sub}</div><div class="choice-list">
    <div class="choice" data-sh="use" ${d.interact==='idol'&&G.gold<50?'style="opacity:.45;pointer-events:none"':''}><h4>${cfg.act}</h4><p>${cfg.actP}</p></div>
    <div class="choice" data-sh="leave"><h4>🚶 Leave it be</h4><p>Some powers are better left sleeping.</p></div>
  </div>`;
  ov.classList.add('open');
  p.querySelectorAll('[data-sh]').forEach(el=>el.onclick=()=>{
    closeGeneric();
    if(el.dataset.sh==='leave'){busy=false;return;}
    resolveShrine(d);
  });
}
function resolveShrine(d){
  DECOR=DECOR.filter(p2=>p2!==d); // one use, then it crumbles
  spawnParticle(d.x,d.y,'#d7a8e8',18,2.2);
  if(d.interact==='shrine'){
    if(RAND()<0.6){ // blessing
      const b=rnd(4);sfx('heal');
      if(b===1){G.hp=G.maxHp;msg('⛩️ Warm light knits your wounds — fully healed!','heal');}
      else if(b===2){G.blessTurns=Math.max(G.blessTurns,15);msg('⛩️ You are blessed! (+1d4 attacks & saves, 15 turns)','magic');}
      else if(b===3){const g=40+rnd(40)+G.floor*5;G.gold+=g;msg(`⛩️ Gold materializes at your feet: +${g}g!`,'loot');}
      else{G.slots=G.maxSlots;const xg=G.floor*25;G.xp+=xg;msg(`⛩️ Arcane clarity: spell slots restored, +${xg} XP!`,'magic');checkLevelUp();}
    }else{ // curse
      const c=rnd(3);sfx('death');shake=Math.max(shake,8);
      if(c===1){const lost=Math.floor(G.gold*0.2);G.gold-=lost;msg(`⛩️ The shrine CURSES you — ${lost}g crumbles to ash!`,'warn');}
      else if(c===2&&G.race.id!=='dwarf'){G.poisonT=3;addCond('Poisoned','#27ae60');msg('⛩️ Foul vapors pour out — you are poisoned!','warn');}
      else{spawnMonster('wraith',d.x,d.y);ENEMIES[ENEMIES.length-1].justSummoned=true;msg('⛩️ A wraith tears free of the shrine!','warn');}
    }
  }else if(d.interact==='altar'){
    const sac=Math.max(1,Math.ceil(G.hp*0.25));
    G.hp=Math.max(1,G.hp-sac);sfx('hit');shake=Math.max(shake,6);
    spawnText(G.x,G.y,`-${sac}`,'#ff5050',20);
    const gift=lootName(ELITE_GEAR[rnd(ELITE_GEAR.length)-1],G.floor+4);
    G.inv[gift]=(G.inv[gift]||0)+1;
    msg(`⚱️ The altar drinks deep (−${sac} HP)… and yields a ${gift}!`,'loot');sfx('gold');notifyIfUpgrade(gift);
  }else{ // idol
    G.gold-=50;sfx('buy');
    const xg=G.floor*40;G.xp+=xg;
    msg(`🛕 The idol's eyes glow — +${xg} XP!`,'loot');
    if(RAND()<0.3){G.blessTurns=Math.max(G.blessTurns,10);msg('It is pleased: you are blessed!','magic');}
    checkLevelUp();
  }
  updateSidebar();
  endPlayerTurn();
}

// ── THE CHAINED PRISONER: dialogue, a choice, and maybe a nasty surprise ──
function prisonerEncounter(d){
  startDialogue([
    ['Chained Prisoner','🧎','"P-please… goblins chained me here days ago. Cut these bonds, I beg you!"'],
  ],()=>rescueChoice(d));
}
function rescueChoice(d){
  const ov=document.getElementById('generic-overlay'),p=document.getElementById('generic-panel');
  p.innerHTML=`<h2>⛓️ The Prisoner</h2><div class="psub">Chains rattle. Eyes plead. What do you do?</div><div class="choice-list">
    <div class="choice" data-r="free"><h4>🗡 Cut the bonds</h4><p>Free them, no strings attached.</p></div>
    <div class="choice" data-r="pay"><h4>🪙 Demand a reward first</h4><p>Persuasion — Charisma check, DC 12. Success sweetens the pot; failure sours it.</p></div>
    <div class="choice" data-r="leave"><h4>🚶 Walk away</h4><p>Trust nothing in this dungeon.</p></div>
  </div>`;
  ov.classList.add('open');
  p.querySelectorAll('[data-r]').forEach(el=>el.onclick=()=>{closeGeneric();resolveRescue(d,el.dataset.r);});
}
function resolveRescue(d,choice){
  if(choice==='leave'){
    startDialogue([['Chained Prisoner','🧎','"No—please! Don\'t leave me in the dark!"']]);
    return;
  }
  // some "prisoners" are hungry things wearing a face (one in five)
  if(d.isDoppel===undefined)d.isDoppel=RAND()<0.2;
  if(d.isDoppel){
    DECOR=DECOR.filter(p2=>p2!==d);
    spawnMonster('wraith',d.x,d.y);
    const w=ENEMIES[ENEMIES.length-1];
    w.name='Doppelganger';w.glyph='🎭';w.col='#c39be0';
    startDialogue([
      ['The "Prisoner"','🎭','"How KIND of you… how warm… how DELICIOUS."'],
      [G.name,(G.emoji||G.race.emoji),'"A doppelganger! Defend yourself!"'],
    ],()=>{sfx('crit');shake=Math.max(shake,8);spawnParticle(d.x,d.y,'#c39be0',18,2.2);busy=true;endPlayerTurn();});
    return;
  }
  if(choice==='pay'){
    const rollv=rnd(20),chaMod=mod(G.stats.cha),tot=rollv+chaMod,ok=tot>=12;
    showDice([{sides:20,val:rollv,label:'CHA',crit:rollv===20,fail:rollv===1}],
      `${rollv} + ${chaMod} = ${tot} vs DC 12 — ${ok?'Persuaded!':'Refused!'}`,ok?'crit':'fail',()=>{
      if(ok)freePrisoner(d,true);
      else startDialogue([['Chained Prisoner','🧎','"You would EXTORT a chained wretch? Free me then — but you get NOTHING, brute."']],()=>freePrisoner(d,false,true));
    });
    return;
  }
  freePrisoner(d,false);
}
function freePrisoner(d,extorted,angry){
  DECOR=DECOR.filter(p2=>p2!==d);
  spawnParticle(d.x,d.y,'#aed6f1',16,2);
  if(angry){
    sfx('click');
    msg('The prisoner storms off into the dark, giving you nothing.','sys');
    return;
  }
  sfx('heal');
  let gold=30+rnd(50)+G.floor*4;
  if(extorted)gold=Math.floor(gold*1.6);
  G.gold+=gold;
  const gift=lootName(['Ring of Protection','Elven Boots','Amulet of Health','Scroll of Healing','Vial of Revive','Greater Potion'][rnd(6)-1],G.floor);
  give(gift);
  G.blessTurns=Math.max(G.blessTurns,10);
  startDialogue([['Freed Prisoner','🏃','"Bless you, hero! Take this — and may fortune guard your blade!"']],()=>{
    msg(`The prisoner rewards you: ${gold}g${extorted?' (persuasion bonus!)':''} and a ${gift}!`,'loot');
    notifyIfUpgrade(gift);
    msg('You feel blessed (+1d4 attacks & saves, 10 turns).','magic');
    updateSidebar();
  });
}

// smash or open an interactable prop (costs a turn, like an attack)
function interactDecor(d){
  if(busy||gameOver||DLG)return;
  if(d.interact==='pz'){puzzleUse(d);return;}
  if(FIGHT&&!/open|smash/.test(d.interact)){msg('Not while there are foes about.','sys');return;}
  if(!spend('action'))return;
  if(d.type==='oilbarrel'){busy=true;spillBarrel(d);endPlayerTurn();return;}
  if(d.interact==='rescue'){prisonerEncounter(d);return;}
  if(d.interact==='wolfcage'){freeWolf(d);return;}
  if(d.interact==='shrine'||d.interact==='altar'||d.interact==='idol'){shrinePrompt(d);return;}
  busy=true;
  const {x,y}=d;
  DECOR=DECOR.filter(p=>p!==d); // tile is now walkable
  if(d.interact==='open'){
    // chests: usually treasure, sometimes a lurking Mimic
    if(RAND()<0.15){
      spawnMonster('mimic',x,y);sfx('crit');shake=Math.max(shake,9);
      spawnParticle(x,y,'#c0392b',22,2.6);spawnText(x,y,'IT\'S A MIMIC!','#ff9b8d',15);
      msg('The chest lunges — it was a MIMIC!','warn');
      endPlayerTurn();return;
    }
    sfx('gold');
    spawnParticle(x,y,'#f0d472',24,2.6);spawnText(x,y,'✦ TREASURE','#f0d472',15);
    msg('You pry open the chest!','loot');
    const loot=['Greater Potion','Ring of Protection','Amulet of Health','Flametongue','Frost Brand','Longbow +1','Tower Shield','Dragonbone Helm','Ring of Regeneration','Vial of Revive','Scroll of Fireball','Scroll of Healing','Scroll of Frost','Scroll of Lightning','Scroll of Acid','Scroll of Venom','Potion of Giants'];
    const n=1+rnd(2);
    for(let i=0;i<n;i++)dropNear(x,y,lootName(loot[rnd(loot.length)-1],G.floor));
    const g=10+rnd(20)+G.floor*3;G.gold+=g;spawnText(x,y-0.6,'+'+g+'g','#c9a227',14);
    msg(`Inside: ${n} item${n>1?'s':''} and ${g} gold.`,'loot');
  }else{ // smash
    sfx('hit');shake=Math.max(shake,5);
    spawnParticle(x,y,'#9b8870',18,2.2);spawnText(x,y,'SMASH!','#ff9b8d',15);
    msg(`You smash the ${d.type}!`,'sys');
    // coffins sometimes disgorge undead
    if(d.lair){learn('coffin');msg('Grave dirt spills out. Something will not be going home.','loot');}
    else if(d.type==='coffin'&&RAND()<0.3){
      spawnMonster(RAND()<0.5?'skeleton':'zombie',x,y);sfx('enemyhit');
      spawnText(x,y,'☠ RISEN','#d7d0c0',14);msg('Something claws out of the coffin!','warn');
      endPlayerTurn();return;
    }
    if(RAND()<0.5){const g=rnd(8)+G.floor;G.gold+=g;spawnText(x,y-0.4,'+'+g+'g','#c9a227',13);}
    if(RAND()<0.4){const minor=['Health Potion','Health Potion',"Alchemist's Fire",'Flask of Oil','Flask of Frost','Antidote','Greater Potion','Scroll of Healing'];dropNear(x,y,minor[rnd(minor.length)-1]);}
  }
  updateSidebar();
  endPlayerTurn();
}
// standing on the stairs asks before descending — clear the floor at your leisure
function stairPrompt(){
  if(busy||gameOver||DLG)return;
  if(FIGHT){msg('Not with foes at your heels. Finish this, or lose them first.','warn');return;}
  const warden=ENEMIES.find(e=>e.guardian&&!e.dead);
  busy=true;
  const monsters=ENEMIES.filter(e=>!e.dead).length;
  const loot=ITEMS_ON.length;
  const chests=DECOR.filter(d=>d.interact&&!d.pz).length,rooms=PZ.filter(r=>!r.solved).length;
  const cleared=monsters===0&&loot===0&&chests===0;
  const ov=document.getElementById('generic-overlay'),p=document.getElementById('generic-panel');
  p.innerHTML=`<h2>🔻 The Stairs Down</h2><div class="psub">Floor ${G.floor} → Floor ${G.floor+1}</div>
    <div class="feat-line" style="text-align:center;margin-bottom:8px">${cleared
      ?'<b style="color:#7ee2a8">✦ Floor cleared!</b> Nothing of value remains.'
      :`Still here: <b style="color:#ff9b8d">${monsters}</b> monsters · <b style="color:#f0d472">${loot}</b> items on the ground · <b style="color:#e6a35c">${chests}</b> unopened containers`}${rooms?` · <b style="color:#8fe3b0">${rooms}</b> unfinished room${rooms>1?'s':''}`:''}</div>
    <div class="choice-list">
      <div class="choice" data-st="go" ${warden?'style="opacity:.45;pointer-events:none" aria-disabled="true"':''}><h4>⬇ Descend</h4><p>${warden?`The ${warden.name} holds these stairs. Slay it to go down.`:`Visit the merchant, then brave floor ${G.floor+1}. There is no coming back up.`}</p></div>
      <div class="choice" data-st="stay"><h4>🗺 Keep exploring</h4><p>Finish this floor first. Return to the stairs (or press ⏎ on them) when ready.</p></div>
    </div>`;
  ov.classList.add('open');
  p.querySelectorAll('[data-st]').forEach(el=>el.onclick=()=>{
    if(el.dataset.st==='go'&&warden)return;
    closeGeneric();
    if(el.dataset.st==='go'){busy=false;nextFloor();}
    else{busy=false;msg('You turn back to scour the floor. The stairs will wait.','sys');endPlayerTurn();}
  });
}
function nextFloor(){
  if(G.floor>=10)return;
  if(!G.floorDamaged&&ENEMIES.every(e=>e.dead))award('untouchable');
  busy=true;sfx('descend');
  const next=G.floor+1;
  showShop(()=>{flashBanner('Descending…','#c9a227');setTimeout(()=>loadFloor(next),350);});
}
const restCost=()=>20+10*G.floor,smithCost=lvl=>(lvl+1)*(50+10*G.floor);
function showShop(cb){
  if(!G.metMerchant){
    G.metMerchant=true;
    startDialogue([
      ['Wandering Merchant','🧙‍♂️','"Ho there, adventurer! Rare to meet a surface-dweller still breathing down here."'],
      ['Wandering Merchant','🧙‍♂️','"I deal in potions, steel, and second chances — and my blacksmith works miracles for coin."'],
    ],()=>showShop(cb));
    return;
  }
  sfx('shop');dealDaily(G.floor+300);
  // the merchant always carries a Vial of Revive plus 6 rotating wares (no vials in Hardcore)
  const stock=[...(G.diff==='hard'?[]:[{name:'Vial of Revive',price:90}]),...shuffle(SHOP_STOCK.map(s=>({...s}))).slice(0,6).sort((a,b)=>a.price-b.price)];
  // from floor 3 he unwraps two finer pieces: somewhere for a dragon's hoard to go
  if(G.floor>=3)shuffle([...ELITE_GEAR]).slice(0,2).forEach((n,i)=>{const leg=G.floor>=6&&i===0,v=makeVariant(n,leg?'legendary':'rare');stock.push({name:v,price:(leg?500:180)+30*G.floor});});
  if(inBlood())stock.splice(0,stock.length,...bloodStock(stock));
  freeDice();
  const ov=document.getElementById('generic-overlay'),p=document.getElementById('generic-panel');
  p.style.borderColor='#c9a227';
  let heard='';
  function render(){
    let html=`<h2>🪙 The Wandering Merchant</h2><div class="psub">"Wares for the brave, traveler. Your purse: <b style="color:#f0d472">${G.gold} gold</b>"${inBlood()?` He eyes your throat. You have <b style="color:#ff8b7d">${G.hp} health</b>.`:''}</div><div class="choice-list">`;
    const restAfford=G.gold>=restCost();
    if(!inBlood())html+=`<div class="choice ${restAfford?'':'disabled'}" data-buy="__rest" style="border-color:#2980b9;${restAfford?'':'opacity:.45;pointer-events:none'}">
      <h4 style="color:#9fd6f5">🏕 Full Rest <span style="margin-left:auto;color:#f0d472">${restCost()}g</span></h4>
      <p>Restore all HP, spell slots, and once-per-rest abilities.</p></div>`;
    // blacksmith: reforge equipped gear up to +3
    GEAR_SLOTS.forEach(slot=>{
      const cur=slot==='weapon'?(G.weapon&&G.weapon.name):(G.equip&&G.equip[slot]);
      if(!cur)return;
      const lvl=smithLevel(cur);
      if(lvl>=3){
        html+=`<div class="choice disabled" style="opacity:.45;pointer-events:none"><h4 style="color:#e67e22">⚒ ${cur} <span style="margin-left:auto;font-size:.75rem;color:var(--muted)">fully reforged</span></h4></div>`;
        return;
      }
      const cost=smithCost(lvl),afford=G.gold>=cost;
      html+=`<div class="choice ${afford?'':'disabled'}" data-smith="${slot}" style="border-color:#8a5a2a;${afford?'':'opacity:.45;pointer-events:none'}">
        <h4 style="color:#e6a35c">⚒ Reforge ${cur} → +${lvl+1} <span style="margin-left:auto;color:#f0d472">${cost}g</span></h4>
        <p>The blacksmith hones your ${SLOT_ICONS[slot]} ${slot}: ${slot==='weapon'?'+1 to hit and damage'+(lvl+1>=3?', adds 1d4 bonus damage':''):'improved bonuses'}.</p></div>`;
    });
    const rum=nextRumor(),rc=15+5*G.floor;
    if(rum)html+=`<div class="choice" data-rumor="${rum[0]}" style="${G.gold>=rc?'':'opacity:.45;pointer-events:none'}"><h4>👂 Hear a rumor <span style="margin-left:auto;color:#f0d472">${rc}g</span></h4><p>Something useful about what waits below.</p></div>`;
    if(heard)html+=`<div class="feat-line" style="font-style:italic;padding:4px 6px">${heard}</div>`;
    stock.forEach((s,i)=>{
      const it=ITEMS[s.name],full=!canCarry(s.name),afford=canPay(s.price)&&!full;
      html+=`<div class="choice ${afford?'':'disabled'}" data-buy="${i}" style="${afford?'':'opacity:.45;pointer-events:none'}">
        <h4 style="color:${it.col}">${it.sym} ${s.name} <span style="margin-left:auto;color:#f0d472">${priceTag(s.price)}</span></h4>
        <p>${full?`You already carry ${maxPotions()} healing potions, the most you can.`:it.desc} <span style="color:var(--muted)">(${it.type})</span></p></div>`;
    });
    // sell from your pack (merchant pays half value; rarity & reforges appraised)
    const sellables=Object.keys(G.inv).filter(k=>G.inv[k]>0&&ITEMS[k]);
    if(sellables.length){
      html+=`</div><div class="sb-sec-title" style="margin:14px 0 8px">💰 Sell from your pack</div><div class="choice-list" style="margin-top:0">`;
      sellables.forEach(n=>{
        const it=ITEMS[n];
        html+=`<div class="choice" data-sell="${n}" style="padding:7px 12px">
          <h4 style="color:${it.col};font-size:.88rem">${it.sym} ${n} ×${G.inv[n]} <span style="margin-left:auto;color:#7ee2a8">+${sellPrice(n)}g</span></h4></div>`;
      });
    }
    html+=`</div><div class="panel-actions"><button class="btn" id="shop-leave">Descend to Floor ${G.floor+1} →</button></div>`;
    p.innerHTML=html;ov.classList.add('open');
    document.getElementById('shop-leave').onclick=()=>{p.style.borderColor='';closeGeneric();cb();};
    p.querySelectorAll('[data-rumor]').forEach(el=>el.onclick=()=>{const q=RUMORS.find(z=>z[0]===el.dataset.rumor),c=15+5*G.floor;if(G.gold<c)return;G.gold-=c;G.known={...(G.known||{}),[q[0]]:true};heard=q[2];sfx('buy');updateSidebar();render();});
    p.querySelectorAll('[data-buy]').forEach(el=>el.onclick=()=>{
      const key=el.dataset.buy;
      if(key==='__rest'){
        if(G.gold<restCost())return;
        G.gold-=restCost();G.hp=G.maxHp;G.tempHP=0;G.slots=G.maxSlots;G.poisonT=0;G.raging=false;resetClassUses();G.conds=[];
        if(PET){PET.hp=PET.maxHp;PET.downed=false;}
        sfx('heal');msg("You rest at the merchant's camp — fully restored"+(PET?` (${PET.name} too)`:'')+".",'heal');
      }else{
        const s=stock[+key];if(!canPay(s.price)||!canCarry(s.name))return;
        const was=priceTag(s.price).replace(/<[^>]*>/g,'');pay(s.price);G.inv[s.name]=(G.inv[s.name]||0)+1;sfx('buy');
        msg(`Bought ${s.name} for ${was}. (Equip gear from your Pack.)`,'loot');
        notifyIfUpgrade(s.name);
      }
      updateSidebar();render();
    });
    p.querySelectorAll('[data-sell]').forEach(el=>el.onclick=()=>{
      const n=el.dataset.sell;
      if(!G.inv[n])return;
      const pay=sellPrice(n);
      G.inv[n]--;G.gold+=pay;
      sfx('gold');
      msg(`Sold ${n} for ${pay}g.`,'loot');
      updateSidebar();render();
    });
    p.querySelectorAll('[data-smith]').forEach(el=>el.onclick=()=>{
      const slot=el.dataset.smith;
      const cur=slot==='weapon'?G.weapon.name:G.equip[slot];
      const lvl=smithLevel(cur),cost=smithCost(lvl);
      if(G.gold<cost)return;
      const next=upgradedName(cur);if(!next)return;
      G.gold-=cost;
      if(slot==='weapon'){
        const it=ITEMS[next];
        G.weapon={name:next,dmg:it.dmg,abil:it.abil,bonus:it.bonus,ranged:it.ranged,range:it.range};
        G.weaponAtk=it.atk||0;G.equip.weapon=next;
      }else{
        applyGear(cur,-1);G.equip[slot]=next;applyGear(next,+1);
      }
      sfx('buy');msg(`⚒ The blacksmith reforges your gear: ${next}!`,'loot');
      updateSidebar();render();
    });
  }
  render();
}

function checkLevelUp(){
  if(G.xp>=lvlXP(G.level))openLevelUp();
  updateSidebar();
}
function nextFeatHint(id){
  const cl=CLASS_BY_ID[id],nl=classLevel(id)+1;
  const more=levelHint(id,nl),f=(cl.feats||[]).find(ft=>FEAT_REQ[ft]===nl);
  if(f)return ` Unlocks <b>${FEAT_NAMES[f]||f}</b>${FEAT_NOTE[f]?': '+FEAT_NOTE[f]:''}.`+more;
  return more;
}
function openLevelUp(){
  busy=true;sfx('levelup');
  flashBanner(`LEVEL ${G.level+1}!`,'#f0d472');spawnExplosion(G.x,G.y,2,'#f0d472');
  const ov=document.getElementById('generic-overlay'),p=document.getElementById('generic-panel');
  let html=`<h2>✦ Level ${G.level+1}</h2><div class="psub">Choose how ${G.name} grows in power</div><div class="choice-list">`;
  Object.keys(G.classLevels).forEach(id=>{
    const cl=CLASS_BY_ID[id];
    const hp=Math.max(1,Math.floor(cl.hd/2)+1+mod(G.stats.con));
    html+=`<div class="choice" data-pick="${id}"><h4>${cl.emoji} Advance ${cl.name} → ${classLevel(id)+1}<span style="margin-left:auto;font-size:.75rem;color:#5dade2">+${hp} HP</span></h4><p>${nextFeatHint(id)||'You grow tougher and surer.'}</p></div>`;
  });
  html+=`<button class="btn btn-sm" id="lv-other">Take a level in another class</button></div><div class="choice-list" id="lv-list" hidden>`;
  CLASSES.filter(c=>!G.classLevels[c.id]).forEach(c=>{
    html+=`<div class="choice" data-pick="${c.id}" style="border-color:#7d3c98"><h4 style="color:#d7a8e8">${c.emoji} Multiclass: ${c.name}</h4><p>${c.desc}</p></div>`;
  });
  html+=`</div>`;
  p.innerHTML=html;ov.classList.add('open');
  document.getElementById('lv-other').onclick=e=>{e.currentTarget.hidden=true;document.getElementById('lv-list').hidden=false;};
  p.querySelectorAll('[data-pick]').forEach(el=>el.onclick=()=>applyClassLevel(el.dataset.pick));
}
function applyClassLevel(id){
  closeGeneric();sfx('levelup');
  const cl=CLASS_BY_ID[id],isNew=!G.classLevels[id];
  G.classLevels[id]=(G.classLevels[id]||0)+1;
  G.level++;
  const hpGain=Math.max(1,Math.floor(cl.hd/2)+1+mod(G.stats.con)+(G.race.id==='dwarf'?2:0)+(G.featTough?2:0));
  G.maxHp+=hpGain;G.hp+=hpGain;
  if(cl.spells){
    if(!G.spells)G.spells=[];
    cl.spells.forEach(s=>{if(!G.spells.includes(s)&&!(s==='Fireball'&&id!==G.cls.id&&classLevel(id)<3))G.spells.push(s);}); // the great spells take study
    if(!G.sAbilLocked){G.sAbil=cl.sAbil;G.sAbilLocked=true;}
  }
  recalcFeats();
  G.maxSlots=spellSlotsFor(G);G.slots=G.maxSlots;
  resetClassUses();
  if(PET){PET.maxHp+=3;PET.hp+=3;if(G.level%3===0)PET.atk++;growWolf();} // the wolf grows with you
  msg(`✦ ${G.name} ${isNew?'multiclasses into '+cl.name:'gains a level of '+cl.name}! +${hpGain} max HP.`,'loot');
  if(isNew&&cl.spells)msg(`Learned: ${cl.spells.filter(s=>G.spells.includes(s)).join(', ')}.`,'magic');
  capNote(id);
  const next=()=>{
    if(owed().length){setTimeout(()=>openPower(next),250);return;}
    if(G.xp>=lvlXP(G.level))setTimeout(openLevelUp,250);
    else busy=TURN_PENDING; // the monsters may still owe a turn
    updateSidebar();
  };
  // every fourth level: Ability Score Improvement or a feat (5e style)
  if(G.level%4===0)setTimeout(()=>openASI(next),300);
  else next();
}

// ── ASI / FEATS ──
const HERO_FEATS={
  tough:{name:'Tough',emoji:'💪',desc:'+2 max HP per level, now and forever.'},
  brute:{name:'Brute',emoji:'⚔️',desc:'+2 damage on all weapon attacks.'},
  warding:{name:'Warding',emoji:'🛡️',desc:'+1 AC and +1 to all saving throws.'},
  arcane:{name:'Arcane Adept',emoji:'✨',desc:'+1 spell save DC & +1 max spell slot.'},
};
function openASI(cb){
  busy=true;
  const ov=document.getElementById('generic-overlay'),p=document.getElementById('generic-panel');
  let html=`<h2>✦ Level ${G.level}: Greater Power</h2><div class="psub">Raise an ability score, or take a feat</div><div class="choice-list">`;
  STAT_NAMES.forEach(s=>{
    const v=G.stats[s],maxed=v>=20;
    html+=`<div class="choice ${maxed?'disabled':''}" data-asi="${s}" style="padding:8px 14px;${maxed?'opacity:.4;pointer-events:none':''}">
      <h4 style="font-size:.92rem">+2 ${STAT_FULL[s]} <span style="margin-left:auto;color:#5dade2">${v} → ${Math.min(20,v+2)}</span></h4></div>`;
  });
  for(const k in HERO_FEATS){
    const f=HERO_FEATS[k];
    const taken=(G.featsTaken||[]).includes(f.name);
    html+=`<div class="choice ${taken?'disabled':''}" data-feat2="${k}" style="border-color:#7d3c98;${taken?'opacity:.4;pointer-events:none':''}">
      <h4 style="color:#d7a8e8">${f.emoji} ${f.name}${taken?' <span style="margin-left:auto;font-size:.7rem;color:var(--muted)">taken</span>':''}</h4><p>${f.desc}</p></div>`;
  }
  html+='</div>';
  p.innerHTML=html;ov.classList.add('open');
  p.querySelectorAll('[data-asi]').forEach(el=>el.onclick=()=>{
    const s=el.dataset.asi;
    G.stats[s]=Math.min(20,G.stats[s]+2);
    closeGeneric();sfx('levelup');
    msg(`✦ ${STAT_FULL[s]} increases to ${G.stats[s]}!`,'loot');
    if(s==='con'){const b=G.level;G.maxHp+=b;G.hp+=b;msg(`+${b} max HP from your hardier frame.`,'heal');}
    cb();
  });
  p.querySelectorAll('[data-feat2]').forEach(el=>el.onclick=()=>{
    const k=el.dataset.feat2,f=HERO_FEATS[k];
    G.featsTaken=(G.featsTaken||[]).concat(f.name);
    closeGeneric();sfx('levelup');
    if(k==='tough'){G.featTough=true;const b=2*G.level;G.maxHp+=b;G.hp+=b;msg(`💪 Tough: +${b} max HP now, +2 every level after.`,'heal');}
    if(k==='brute'){G.featBrute=true;msg('⚔️ Brute: your weapon strikes hit +2 harder.','loot');}
    if(k==='warding'){G.featWarding=true;msg('🛡️ Warding: +1 AC, +1 saves.','loot');}
    if(k==='arcane'){G.featArcane=true;G.maxSlots=spellSlotsFor(G);G.slots=Math.min(G.maxSlots,G.slots+1);msg('✨ Arcane Adept: +1 spell DC, +1 spell slot.','magic');}
    cb();
  });
}
function resetClassUses(){G.used={};G.secondWindUsed=false;G.actionSurgeUsed=false;G.layUsed=false;G.channelUsed=false;G.breathUsed=false;G.volleyUsed=false;G.turnUsed=false;G.ragesUsed=0;}
// steepens after level 3, so a full run ends in the high teens instead of the thirties
function lvlXP(l){return Math.floor(l*l*55+l*45+(l>3?15*(l-3)**3:0));}
function spellSlotsFor(c){
  let casterLevels=0;
  for(const id in c.classLevels){if(CLASS_BY_ID[id].spells)casterLevels+=c.classLevels[id];}
  if(!casterLevels)return 0;
  return Math.min(2+casterLevels+(c.featArcane?1:0),c.ng?17:13);
}

// ═══════════════════════════════════════════════════════════════
//  CONDITIONS UI
// ═══════════════════════════════════════════════════════════════
function addCond(name,col){if(!G.conds)G.conds=[];if(!G.conds.find(c=>c.name===name))G.conds.push({name,col});updateSidebar();}
function removeCond(name){if(G.conds)G.conds=G.conds.filter(c=>c.name!==name);updateSidebar();}
function removeCondIf(name,yes){if(yes)removeCond(name);}

// ═══════════════════════════════════════════════════════════════
//  RENDER
// ═══════════════════════════════════════════════════════════════

// ═══════════════════════════════════════════════════════════════
//  SIDEBAR UI
// ═══════════════════════════════════════════════════════════════


// ═══════════════════════════════════════════════════════════════
//  CLASS FEATURES
// ═══════════════════════════════════════════════════════════════
function featUsed(f){
  if(f==='second_wind')return G.secondWindUsed;
  if(f==='action_surge')return G.actionSurgeUsed;
  if(f==='lay_on_hands')return G.layUsed;
  if(f==='channel_heal')return G.channelUsed;
  if(f==='rage')return G.raging||(G.ragesUsed||0)>=2;
  if(f==='volley')return G.volleyUsed||!(G.weapon&&G.weapon.ranged);
  if(f==='turn_undead')return G.turnUsed;
  return false;
}
const FEAT_DESC={second_wind:'Recover 1d10 + level HP (once per rest).',action_surge:'Take another action this turn (once per rest).',rage:'+damage, halved incoming damage, +5 temp HP for 10 turns (twice per rest).',cunning_dash:'Slip into the shadows: 5 more tiles, no free hits against you, and your next attack is a Sneak Attack.',lay_on_hands:'Heal a large pool of HP (once per rest).',channel_heal:'Heal 2d8 + WIS and turn nearby undead (once per rest).',reckless:'Roll twice to hit in melee and keep the best, but foes do the same to you. Lasts until you turn it off.',volley:'Loose an arrow at every foe in sight and in range (once per rest). Needs a bow.',turn_undead:'Undead within 4 tiles cower for 3 turns (once per rest).'};
function openAbilities(){
  if(busy||gameOver)return;
  const abil=(G.activeFeats||[]).filter(f=>ACTIVATABLE.includes(f));
  if(!abil.length){msg('No activatable abilities yet.','sys');return;}
  const ov=document.getElementById('generic-overlay'),p=document.getElementById('generic-panel');
  let html='<h2>✦ Class Abilities</h2><div class="psub">Unleash a special action</div><div class="choice-list">';
  abil.forEach(f=>{
    const used=featUsed(f);
    html+=`<div class="choice ${used?'disabled':''}" data-feat="${f}" style="${used?'opacity:.45;pointer-events:none':''}">
      <h4>${ABIL_LABEL[f]}${used?' <span style="margin-left:auto;font-size:.7rem;color:var(--muted)">active / used</span>':''}</h4>
      <p>${FEAT_DESC[f]||''}</p></div>`;
  });
  html+='</div><div class="panel-actions"><button class="btn btn-sm btn-red" id="abil-close">Cancel</button></div>';
  p.innerHTML=html;ov.classList.add('open');
  document.getElementById('abil-close').onclick=closeGeneric;
  p.querySelectorAll('[data-feat]').forEach(el=>el.onclick=()=>{closeGeneric();useFeature(el.dataset.feat);});
}
function useFeature(feat){
  if(busy||gameOver)return;
  const cost=FEAT_COST[feat],pay=()=>{if(FIGHT&&cost)FIGHT[cost]=false;};
  if(FIGHT&&cost&&!FIGHT[cost]){spend(cost);return;}
  if(feat==='second_wind'){
    if(G.secondWindUsed)return;
    pay();let h=roll('1d10')+G.level;heal(G,h);G.secondWindUsed=true;msg(`Second Wind! ${G.name} recovers ${h} HP.`,'heal');endPlayerTurn();
  }else if(feat==='action_surge'){
    if(G.actionSurgeUsed)return;
    if(!FIGHT)return;
    G.actionSurgeUsed=true;FIGHT.action=true;sfx('crit');msg('Action Surge! You have your action again.','warn');spawnText(G.x,G.y-.5,'action surge','#f0d472',17);updateSidebar();
  }else if(feat==='rage'){
    if(G.raging){msg(`${G.name} is already raging.`,'sys');return;}
    if((G.ragesUsed||0)>=2)return;
    pay();G.ragesUsed=(G.ragesUsed||0)+1;G.raging=true;G.rageTurns=10;G.tempHP=Math.max(G.tempHP,5);sfx('crit');
    msg(`${G.name} flies into a RAGE! +damage, halved hits, +5 temp HP.`,'warn');spawnExplosion(G.x,G.y,1,'#e74c3c');updateSidebar();
  }else if(feat==='cunning_dash'){
    if(!FIGHT)return;
    pay();FIGHT.move+=SPEED;G.hidden=true;G.disengaged=true;msg('Cunning Action: into the shadows. 5 more tiles, no free hits against you, and your next attack is a Sneak Attack.','warn');spawnText(G.x,G.y-.5,'hidden','#8fe3b0',17);sfx('miss');settle();
  }else if(feat==='lay_on_hands'){
    if(G.layUsed)return;
    pay();let pool=G.level*5,h=Math.min(pool,G.maxHp-G.hp);if(h<=0)h=Math.min(pool,10);heal(G,h);G.layUsed=true;msg(`Lay on Hands restores ${h} HP.`,'heal');endPlayerTurn();
  }else if(feat==='reckless'){
    G.reckless=!G.reckless;
    if(G.reckless){addCond('Reckless','#e67e22');msg(`${G.name} fights recklessly: better aim, but foes hit more easily.`,'warn');}
    else{removeCond('Reckless');msg(`${G.name} fights with care again.`,'sys');}
    updateSidebar();
  }else if(feat==='volley'){
    if(G.volleyUsed||!G.weapon.ranged)return;
    const foes=ENEMIES.filter(e=>!e.dead&&VIS[e.y]&&VIS[e.y][e.x]&&dist(e,G)<=(G.weapon.range||8));
    if(!foes.length){msg('No foes in range for a volley.','sys');return;}
    if(FIGHT)pay();else{const seenYou=foes.some(e=>e.aware);beginFight(!seenYou,foes[0]);FIGHT.action=false;}
    G.volleyUsed=true;busy=true;let left=foes.length;
    msg(`${G.name} looses a volley at ${foes.length} foe${foes.length>1?'s':''}!`,'magic');
    foes.forEach(e=>fireProjectile(G,e,'#d7d0c0',()=>{if(!e.dead)arrowHit(e);if(--left===0)endPlayerTurn();}));
  }else if(feat==='turn_undead'){
    if(G.turnUsed)return;
    const dead=ENEMIES.filter(e=>!e.dead&&e.undead&&!e.finalBoss&&dist(e,G)<=4&&VIS[e.y]&&VIS[e.y][e.x]);
    if(!dead.length){msg('No undead close enough to turn.','sys');return;}
    pay();G.turnUsed=true;sfx('heal');dead.forEach(e=>{e.asleep=true;e.sleepTurns=3;spawnText(e.x,e.y,'TURNED','#f0d472');});
    msg(`${G.name} raises a holy symbol. ${dead.length} undead cower!`,'magic');spawnExplosion(G.x,G.y,2,'#f0d472');endPlayerTurn();
  }else if(feat==='channel_heal'){
    if(G.channelUsed)return;
    pay();G.channelUsed=true;let healed=roll('2d8')+mod(G.stats.wis);heal(G,healed);
    ENEMIES.forEach(e=>{if(e.undead&&dist(e,G)<=4){e.asleep=true;e.sleepTurns=2;spawnText(e.x,e.y,'TURNED','#f0d472');}});
    msg(`Channel Divinity! Heal ${healed} & turn nearby undead.`,'heal');spawnExplosion(G.x,G.y,2,'#f0d472');endPlayerTurn();
  }
}
function breathWeapon(){
  if(busy||gameOver)return;
  if(G.breathUsed){msg('Breath weapon needs a rest.','sys');return;}
  if(FIGHT&&!FIGHT.action){spend('action');return;}
  const targets=ENEMIES.filter(e=>!e.dead&&dist(e,G)<=3&&VIS[e.y]&&VIS[e.y][e.x]);
  if(!targets.length){msg('No foes within breath range.','sys');return;}
  if(!FIGHT)beginFight(!targets.some(e=>e.aware),targets[0]);FIGHT.action=false;
  G.breathUsed=true;busy=true;sfx('fire');targets.forEach(e=>elementAt(e.x,e.y,'fire'));
  let dmg=roll('2d6')+Math.floor(G.level/2);
  spawnExplosion(G.x+Math.sign(targets[0].x-G.x),G.y,2,'#e67e22');
  targets.forEach(e=>{let d=dmg;if(rollSave(e,'dex',8+profBonus(G.level)+mod(G.stats.con)))d=Math.floor(d/2);damageEnemy(e,d,'fire');});
  msg(`${G.name} breathes a cone of fire for ${dmg}! (${targets.length} hit)`,'magic');
  endPlayerTurn();
}

function shortRest(){
  if(busy||gameOver)return;
  if(FIGHT){msg('No rest in the middle of a fight.','warn');return;}
  if((G.rests??2)<=0){msg('You have rested all you can on this floor. The merchant camps by the stairs.','warn');return;}
  if(ENEMIES.some(e=>!e.dead&&VIS[e.y]&&VIS[e.y][e.x]&&dist(e,G)<=5)){msg('Too dangerous to rest — enemies near!','warn');return;}
  did('rest');
  if(G.hp>=G.maxHp&&G.slots>=G.maxSlots&&!(G.activeFeats||[]).some(f=>f==='rage'?G.ragesUsed:f==='volley'?G.volleyUsed:featUsed(f))&&!Object.keys(G.used||{}).length){msg('You are already rested.','sys');return;}
  G.rests=(G.rests??2)-1;
  let h=Math.max(1,roll('1d'+G.hd)+mod(G.stats.con)+Math.floor(G.maxHp*0.4));
  resetClassUses();heal(G,h);
  if(G.maxSlots)G.slots=Math.min(G.maxSlots,G.slots+Math.ceil(G.maxSlots*(hasFeat('arcane_recovery')?0.6:0.4)));
  msg(`${G.name} rests, recovering ${h} HP${G.maxSlots?' and some spell slots':''}. ${G.rests?'One rest left':'No rests left'} on this floor.`,'heal');spawnParticle(G.x,G.y,'#2ecc71',14);
  endPlayerTurn();
}

// ═══════════════════════════════════════════════════════════════
//  SPELL / INVENTORY MENUS
// ═══════════════════════════════════════════════════════════════
function openSpellMenu(target){
  if(busy||gameOver)return;
  const ov=document.getElementById('generic-overlay'),p=document.getElementById('generic-panel');
  let html='<h2>✦ Cast a Spell</h2><div class="psub">Choose your incantation</div><div class="choice-list">';
  allSpells().forEach(name=>{
    const sp=SPELLS[name];if(!sp)return;
    const free=spellCost(name)===0;
    const can=(free||G.slots>=spellCost(name))&&(!sp.limit||usesLeft(name)>0);
    html+=`<div class="choice ${can?'':'disabled'}" data-spell="${name}" style="${can?'':'opacity:.4;pointer-events:none'}">
      <h4 style="color:${sp.col}">${name} <span style="font-size:.78rem;color:var(--muted);margin-left:auto">${sp.limit?usesLeft(name)+' left':free?'Cantrip':spellCost(name)+' slot'+(spellCost(name)>1?'s':'')}</span></h4>
      <p>${sp.desc}${sp.range?` · range ${sp.range}`:''}</p></div>`;
  });
  html+='</div><div class="panel-actions"><button class="btn btn-sm btn-red" id="sp-close">Cancel</button></div>';
  p.innerHTML=html;ov.classList.add('open');
  document.getElementById('sp-close').onclick=closeGeneric;
  p.querySelectorAll('[data-spell]').forEach(el=>{
    el.onclick=()=>{const name=el.dataset.spell;closeGeneric();castSpell(name,target);};
  });
}
function castSpell(name,target){
  const sp=SPELLS[name],kind=sp.bonus?'bonus':'action';
  if(busy||gameOver)return;
  const cost=spellCost(name);
  if(cost>0&&G.slots<cost){msg('No spell slots left!','warn');return;}
  if(sp.limit&&usesLeft(name)<=0){msg(`${name} needs a rest.`,'sys');return;}
  if(sp.near&&!nearFoes(sp.near).length){msg('No foe close enough.','sys');return;}
  if(sp.near&&!FIGHT){const w=nearFoes(sp.near)[0];beginFight(!w.aware,w);}
  if(!sp.self&&!target){ // choose a target on the field
    if(!FIGHT&&!foesInSight()&&!sp.aoe&&!sp.tile){msg('No foe in sight.','sys');return;}
    setAim({kind:'spell',name});return;
  }
  if(!sp.self){
    if(dist(target,G)>(sp.range||8)){msg('Target out of range.','warn');return;}
    if(!los(G.x,G.y,target.x,target.y)){msg('No clear shot.','warn');return;}
    if(sp.tile==='open'){const no=landing(target);if(no){msg(no+'.','sys');return;}}
    if(!FIGHT&&sp.tile!=='open'){const w=target.hp!==undefined?target:ENEMIES.find(e=>!e.dead&&inView(e)&&dist(e,target)<=2);if(w)beginFight(!w.aware,w);}
    else if(target.hp!==undefined&&!target.aware){target.aware=true;planFor(target);}
  }
  if(!spend(kind))return;
  sfx(sp.vfx==='fire'?'fire':sp.vfx==='heal'?'heal':'spell');
  if(cost>0)G.slots-=cost;
  busy=true;AIM=null;
  if(sp.tile==='open'){AIM=null;sp.cast(G,target);castDone(name);updateSidebar();endPlayerTurn();return;}
  if(sp.self){castDone(name);sp.cast(G);spawnParticle(G.x,G.y,sp.col,14);updateSidebar();endPlayerTurn();return;}
  fireProjectile(G,target,sp.col,()=>{landSpell(name,sp,target);castDone(name);if(FIGHT)FIGHT.strikes+=takeMore();G.hidden=false;updateSidebar();endPlayerTurn();});
}

// who is speaking? show them
function portraitHTML(name,emoji){
  const fig=(f)=>`<span class="fig" data-fig="${f}" data-px="92" data-crop="face"></span>`;
  if(name===G.name)return fig('me');
  const e=ENEMIES.find(q=>q.name===name);
  if(e&&e.breathType)return fig('drake|'+e.breathType);
  const who={'☠️':'lich','🐺':'wolf','🧎':'prisoner','🏃':'prisoner','🎭':'doppel','🧙‍♂️':'merchant'}[emoji];
  return who?fig(who):emoji;
}
function openInventory(reopen){
  if((busy&&!reopen)||gameOver)return;
  const ov=document.getElementById('generic-overlay'),p=document.getElementById('generic-panel');
  p.classList.add('wide');
  // paper doll: character figure surrounded by gear slots
  const cells=['helm','FIG','armor','weapon','shield','cloak','boots','amulet','ring'];
  let doll='<div class="pdoll">';
  cells.forEach(cslot=>{
    if(cslot===null){doll+='<div></div>';return;}
    if(cslot==='FIG'){
      doll+='<div class="pd-fig"><span class="fig" data-fig="me" data-px="150"></span></div>';
      return;
    }
    const n=cslot==='weapon'?(G.weapon&&G.weapon.name):(G.equip&&G.equip[cslot]);
    const it=n?ITEMS[n]:null;
    const bcol=it?(it.rarity?it.col:(smithLevel(n)>0?'#e6a35c':'var(--border2)')):'var(--border)';
    const tip=n?`${n} — ${it&&it.desc||''}${cslot==='weapon'?'':' (click to unequip)'}`:`${cslot} — empty`;
    doll+=`<div class="pd-slot ${n?'':'empty'}" data-slot="${cslot}" style="border-color:${bcol}" title="${tip.replace(/"/g,'&quot;')}">
      <div class="ic">${n?(it&&it.sym||SLOT_ICONS[cslot]):SLOT_ICONS[cslot]}</div><div class="lb">${cslot}</div></div>`;
  });
  doll+='</div>';
  // set badges under the doll
  let badges='';
  if(setCount('rare')>=3)badges+=`<div class="cond" style="color:#5dade2;border-color:#5dade2;justify-content:center">💠 Rare Set</div>`;
  if(setCount('legendary')>=3)badges+=`<div class="cond" style="color:#f0d472;border-color:#f0d472;justify-content:center">🌟 Legendary Set</div>`;
  const dollCol=`<div style="display:flex;flex-direction:column;gap:8px;align-items:center">${doll}${badges?`<div style="display:flex;gap:6px">${badges}</div>`:''}
    <div style="font-size:.78rem;color:var(--muted)">AC <b style="color:#5dade2">${playerAC()}</b> · ⚔ ${G.weapon.dmg}+${mod(G.stats[G.weapon.abil])}</div></div>`;
  // pack list
  let list='<div style="flex:1;min-width:230px;max-height:52vh;overflow-y:auto;overflow-x:hidden;display:flex;flex-direction:column;gap:8px">';
  const keys=Object.keys(G.inv).filter(k=>G.inv[k]>0);
  if(!keys.length)list+='<p style="text-align:center;color:var(--muted);margin-top:20px">Your pack is empty.</p>';
  keys.forEach(name=>{
    const it=ITEMS[name];if(!it)return;
    list+=`<div class="choice" data-item="${name}" style="padding:9px 12px">
      <h4 style="color:${it.col};font-size:.92rem">${isUpgrade(name)?'<span style=\"color:#7ee2a8\">⬆</span> ':''}${it.sym} ${name} ×${G.inv[name]} <span style="font-size:.72rem;color:var(--muted);margin-left:auto">${it.slot?(isUpgrade(name)?'upgrade!':'equip'):it.type}</span></h4>
      <p style="font-size:.8rem">${it.desc}</p></div>`;
  });
  list+='</div>';
  p.innerHTML=`<h2>🎒 Pack & Equipment</h2><div class="psub">Click pack gear to equip · click a worn slot to unequip</div>
    <div style="display:flex;gap:20px;flex-wrap:wrap;justify-content:center">${dollCol}${list}</div>
    <div class="panel-actions"><button class="btn btn-sm btn-red" id="inv-close">Close</button></div>`;
  ov.classList.add('open');
  document.getElementById('inv-close').onclick=closeGeneric;
  p.querySelectorAll('[data-item]').forEach(el=>{el.onclick=()=>{useItem(el.dataset.item);};});
  p.querySelectorAll('[data-slot]').forEach(el=>{el.onclick=()=>{unequipSlot(el.dataset.slot);};});
}
function unequipSlot(slot){
  if(slot==='weapon'){msg('Swap weapons by equipping another from your pack.','sys');return;}
  const cur=G.equip&&G.equip[slot];
  if(!cur)return;
  applyGear(cur,-1);
  G.equip[slot]=null;
  G.inv[cur]=(G.inv[cur]||0)+1;
  sfx('click');
  msg(`Unequipped ${cur} → pack.`,'sys');
  updateSidebar();
  openInventory(true);
}
function useItem(name){
  const it=ITEMS[name];if(!it||!G.inv[name])return;
  if(it.slot){
    equipItem(name);updateSidebar();openInventory(true);return;
  }
  if(it.use==='key'){msg('Walk into the locked door on this floor to use it.','sys');closeGeneric();return;}
  if(it.use==='revive'){
    msg('The vial hums softly — it will shatter on its own if you fall.','magic');
    closeGeneric();return; // not consumed by hand
  }
  if(it.use==='scroll'||it.use==='throw'){closeGeneric();setAim({kind:'item',name});msg(`Choose where to ${it.use==='throw'?'throw':'aim'} the ${name}.`,'sys');return;}
  // consumable
  if(FIGHT&&!FIGHT.bonus){closeGeneric();spend('bonus');return;}
  if(FIGHT){FIGHT.bonus=false;if(it.use==='heal')did('potion');did('spare');}
  G.inv[name]--;closeGeneric();busy=true;
  if(it.use==='heal'){let h=roll(it.val)*(it.type==='Potion'&&cursed('famine')?2:1);heal(G,h);msg(`${name}: restored ${h} HP.`,'heal');}
  else if(it.use==='cure'){G.poisonT=0;removeCond('Poisoned');removeCond('Frightened');msg('Cured of ailments!','heal');spawnParticle(G.x,G.y,'#27ae60',12);}
  else if(it.use==='buff'&&it.buff==='giant'){G.giantTurns=8;addCond('Giant','#e67e22');msg('You swell with giant strength! +4 damage.','warn');}
  updateSidebar();endPlayerTurn();
}
// apply (+1) or remove (-1) a gear item's passive bonuses
function applyGear(name,sign){
  const it=ITEMS[name];if(!it)return;
  G.bonusAC=(G.bonusAC||0)+sign*(it.ac||0);
  G.saveBonus=(G.saveBonus||0)+sign*(it.save||0);
  if(it.dodge)G.dodge=Math.max(0,(G.dodge||0)+sign*it.dodge);
  if(it.regen)G.regenItem=Math.max(0,(G.regenItem||0)+sign*it.regen);
  if(it.maxhp){G.maxHp+=sign*it.maxhp;if(sign>0)G.hp+=it.maxhp;G.hp=Math.max(1,Math.min(G.hp,G.maxHp));}
  if(it.fireResist){G.fireResistN=Math.max(0,(G.fireResistN||0)+sign);G.fireResist=G.fireResistN>0;}
}
// slot-based equip with swap: the old piece returns to your pack
function equipItem(name){
  const it=ITEMS[name];if(!it||!it.slot)return;
  if(!G.equip)G.equip={};
  const slot=it.slot;
  G.inv[name]--;
  const old=G.equip[slot];
  if(old){
    if(slot!=='weapon')applyGear(old,-1);
    G.inv[old]=(G.inv[old]||0)+1;
    msg(`Unequipped ${old} → pack.`,'sys');
  }
  G.equip[slot]=name;
  if(slot==='weapon'){
    G.weapon={name,dmg:it.dmg,abil:it.abil,bonus:it.bonus,ranged:it.ranged,range:it.range};
    G.weaponAtk=it.atk||0;
  }else{
    applyGear(name,+1);
  }
  sfx('gold');
  msg(`Equipped ${name}.`,'loot');
}
function closeGeneric(){
  document.getElementById('generic-overlay').classList.remove('open');
  document.getElementById('generic-panel').classList.remove('wide');
}

// ═══════════════════════════════════════════════════════════════
//  BANNERS / END STATES
// ═══════════════════════════════════════════════════════════════
function flashBanner(text,col){
  const b=document.getElementById('turn-banner');
  b.textContent=text;b.style.color=col;b.style.textShadow=`0 0 30px ${col}`;
  b.style.opacity='1';
  clearTimeout(b._t);b._t=setTimeout(()=>{b.style.opacity='0';},1300);
}

// ── MID-RUN SAVE / CONTINUE (localStorage) ──
const SAVE_KEY='dreadlich_v2_save'; // v1 and v2 runs never touch each other
const WON_KEY='dreadlich_v2_won'; // the last hero to win waits here, apart from the run in progress
function saveGame(key=SAVE_KEY){
  if(gameOver||!G.cls)return;
  try{
    const extra={};
    for(const k in ITEMS)if(!BASE_ITEM_KEYS.has(k))extra[k]=ITEMS[k];
    const data={v:1,
      g:{...G,race:G.race.id,cls:G.cls.id,lunge:null},
      map:MAP,rooms:ROOMS,explored:EXPLORED,
      enemies:ENEMIES.filter(e=>!e.dead).map(e=>({...e,lunge:null,trail:null,trailEnd:0})),
      items:ITEMS_ON,decor:DECOR,stains:STAINS,traps:TRAPS,secrets:SECRETS,pet:PET,doors:DOORS,extraItems:extra,fight:FIGHT,surf:SURF,pz:PZ,pits:[...PITS],bombs:BOMBS};
    localStorage.setItem(key,JSON.stringify(data));
  }catch(e){}
}
function clearSave(){try{localStorage.removeItem(SAVE_KEY);}catch(e){}}
function loadGame(key=SAVE_KEY){
  try{
    const data=JSON.parse(localStorage.getItem(key)||'null');
    if(!data||!data.g)return false;
    Object.assign(ITEMS,data.extraItems||{});
    for(const k in data.extraItems||{})if(ITEMS[k].slot)ITEMS[k].desc=gearDesc(ITEMS[k],k); // older saves carried stale text
    G=data.g;
    G.race=RACES.find(r=>r.id===G.race);
    G.cls=CLASS_BY_ID[G.cls];
    if(!G.emoji)G.emoji=G.race.emoji; // saves from before gender existed
    MAP=data.map;ROOMS=data.rooms;EXPLORED=data.explored;
    ENEMIES=data.enemies||[];ITEMS_ON=data.items||[];DECOR=data.decor||[];STAINS=data.stains||[];TRAPS=data.traps||[];
    SECRETS=data.secrets||[];PET=data.pet||null;DOORS=data.doors||[];
    PARTICLES=[];FLOATERS=[];ANIMS=[];GHOSTS=[];
    THEME=themeFor(G.floor);initMotes();buildWallDeco();initFog();
    gameOver=false;busy=false;TURN_PENDING=false;QUEUED=null;AIM=null;WALK=null;FIGHT=data.fight||null;SURF=data.surf||{};PZ=data.pz||[];PITS=new Set(data.pits||[]);BOMBS=data.bombs||[];if(!G.tools)G.tools={};if(FIGHT)FIGHT.over=false;
    document.getElementById('s-title').style.display='none';
    document.getElementById('s-create').style.display='none';
    document.getElementById('s-game').style.display='flex';
    canvas=document.getElementById('game-canvas');ctx=canvas.getContext('2d');
      mini=document.getElementById('minimap');minic=mini.getContext('2d');
    VIS=computeFOV(G.x,G.y);
    resizeCanvas();
    G.rx=G.x;G.ry=G.y;
    enterFloor();
    document.getElementById('floor-banner').textContent=G.floor===10?"⚜ The Lich's Sanctum ⚜":`Floor ${G.floor} of 10 · ${THEME.name}`;
    updateSidebar();
    refreshView();
    if(key===SAVE_KEY&&G.floor===10&&!ENEMIES.some(e=>e.finalBoss)){setTimeout(victory,500);return true;} // he fell just as the page closed
    if(key===SAVE_KEY&&owed().length)setTimeout(askOwed,600);
    msg(`Welcome back, ${G.name}. The dungeon remembers…`,'loot');
    armHintAutoHide();if(!render._started){render._started=true;requestAnimationFrame(render);}
    return true;
  }catch(e){return false;}
}

// ── OPTIONS PANEL: volume sliders (persisted) ──
function openSettings(){
  if(busy||DLG)return;
  const ov=document.getElementById('generic-overlay'),p=document.getElementById('generic-panel');
  p.innerHTML=`<h2>⚙ Options</h2><div class="psub">Volumes are saved on this device</div>
    <div style="display:flex;flex-direction:column;gap:18px;margin:18px 4px">
      <label style="display:flex;align-items:center;gap:12px">🎵 <span style="width:64px">Music</span>
        <input id="opt-music" type="range" min="0" max="100" value="${Math.round(OPTS.music/0.4*100)}" style="flex:1"><span id="opt-music-v" style="width:38px;text-align:right">${Math.round(OPTS.music/0.4*100)}%</span></label>
      <label style="display:flex;align-items:center;gap:12px">🔊 <span style="width:64px">Effects</span>
        <input id="opt-sfx" type="range" min="0" max="100" value="${Math.round(OPTS.sfx/0.9*100)}" style="flex:1"><span id="opt-sfx-v" style="width:38px;text-align:right">${Math.round(OPTS.sfx/0.9*100)}%</span></label>
    </div>
    <label class="opt-low" style="margin-bottom:14px"><input id="opt-dice" type="checkbox" ${OPTS.fullDice?'checked':''}> <span><b>Big dice for every attack</b><br>Slower, but you see each roll. Off, they appear only for skill checks.</span></label>
    <label class="opt-low" style="margin-bottom:14px"><input id="opt-tips" type="checkbox" ${tipsOn()?'checked':''}> <span><b>Tips</b><br>Short notes the first time something useful comes up. <button class="btn-link" id="opt-tips-again" type="button">Show tips again</button></span></label>
    <label class="opt-low" style="margin-bottom:14px"><input id="opt-shake" type="checkbox" ${calm()?'':'checked'}> <span><b>Screen shake and flashes</b><br>Turn off if they bother you.</span></label>
    <label class="opt-low"><input id="opt-low" type="checkbox" ${OPTS.low?'checked':''}> <span><b>Low effects</b><br>Simpler light and fewer particles, for older phones.</span></label>
    <div class="panel-actions"><button class="btn btn-sm" id="opt-close">Done</button></div>`;
  ov.classList.add('open');
  const mu=document.getElementById('opt-music'),sf=document.getElementById('opt-sfx');
  mu.oninput=()=>{OPTS.music=mu.value/100*0.4;document.getElementById('opt-music-v').textContent=mu.value+'%';optsSave();applyVolumes();};
  sf.oninput=()=>{OPTS.sfx=sf.value/100*0.9;document.getElementById('opt-sfx-v').textContent=sf.value+'%';optsSave();applyVolumes();sfx('click');};
  document.getElementById('opt-dice').onchange=e=>{OPTS.fullDice=e.target.checked;optsSave();};
  document.getElementById('opt-tips').onchange=e=>{OPTS.tips=e.target.checked;optsSave();if(!OPTS.tips)hideTip();};
  document.getElementById('opt-tips-again').onclick=e=>{e.preventDefault();e.stopPropagation();resetTips();document.getElementById('opt-tips').checked=true;e.target.textContent='Done. They will start over.';};
  document.getElementById('opt-shake').onchange=e=>{OPTS.shake=e.target.checked;optsSave();};
  document.getElementById('opt-low').onchange=e=>{OPTS.low=e.target.checked;optsSave();if(canvas)resizeCanvas();};
  document.getElementById('opt-close').onclick=closeGeneric;
}

// ── ACHIEVEMENTS (localStorage, lifetime) ──
const ACHV=[
  {id:'first_blood',name:'First Blood',emoji:'🗡️',desc:'Slay your first monster.'},
  {id:'goblin_bane',name:"Goblin's Bane",emoji:'👺',desc:'Slay 25 goblins (lifetime).'},
  {id:'dragonslayer',name:'Dragonslayer',emoji:'🐉',desc:'Slay 5 dragons (lifetime).'},
  {id:'coward',name:'The Coward',emoji:'😱',desc:'Scream at 10 dragons (lifetime).'},
  {id:'untouchable',name:'Untouchable',emoji:'🛡️',desc:'Clear every monster on a floor without taking damage.'},
  {id:'rich',name:'Dragon Hoard',emoji:'🪙',desc:'Hold 500 gold at once.'},
  {id:'legend_set',name:'Golden Age',emoji:'🌟',desc:'Wear a full Legendary set.'},
  {id:'wolf_friend',name:'Pack Leader',emoji:'🐺',desc:'Rescue a wolf companion.'},
  {id:'deep10',name:'The Sanctum',emoji:'☠️',desc:'Set foot on floor 10.'},
  {id:'lichslayer',name:'Realm Saver',emoji:'⚜️',desc:"Slay Vol'tharix."},
  {id:'soulbreaker',name:'Soul Breaker',emoji:'🏺',desc:"Break all three of Vol'tharix's jars."},
  {id:'four_deaths',name:'Four Funerals',emoji:'☠️',desc:"Beat Vol'tharix without breaking a single jar."},
  {id:'hardcore_win',name:'Iron Legend',emoji:'💀',desc:'Win a Hardcore run.'},
  {id:'ng_plus',name:'Again!',emoji:'🔁',desc:'Begin a New Game+.'},
];
function achvLoad(){try{return JSON.parse(localStorage.getItem('dnd_achv')||'{}');}catch(e){return{};}}
function award(id){
  try{
    const earned=achvLoad();
    if(earned[id])return;
    earned[id]=new Date().toISOString().slice(0,10);
    localStorage.setItem('dnd_achv',JSON.stringify(earned));
    const a=ACHV.find(x=>x.id===id);
    if(a){sfx('levelup');flashBanner(`🏆 ${a.name}`,'#f0d472');msg(`🏆 Achievement unlocked: ${a.name} — ${a.desc}`,'loot');}
  }catch(e){}
}
// lifetime counters that feed achievements
function statsLoad(){try{return JSON.parse(localStorage.getItem('dnd_stats')||'{}');}catch(e){return {};}}
function statBump(k,n){
  try{
    const s=JSON.parse(localStorage.getItem('dnd_stats')||'{}');
    s[k]=(s[k]||0)+(n||1);
    localStorage.setItem('dnd_stats',JSON.stringify(s));
    return s[k];
  }catch(e){return 0;}
}

// ── NEW GAME+ : keep your hero, the dungeon reshapes itself deadlier ──
function startNewGamePlus(){
  gameOver=false;busy=true;openCurses(beginAgain);
}
function beginAgain(){
  award('ng_plus');
  gameOver=false;
  G.ng=(G.ng||0)+1;
  G.maxSlots=spellSlotsFor(G);G.hp=G.maxHp;G.tempHP=0;G.slots=G.maxSlots;G.poisonT=0;G.raging=false;G.conds=[];
  resetClassUses();
  if(PET){PET.hp=PET.maxHp;PET.downed=false;}
  closeGeneric();
  document.getElementById('generic-panel').style.borderColor='';
  msg(`↻ NEW GAME+${G.ng}: the dungeon reshapes itself, deadlier than before…`,'warn');
  flashBanner(`NEW GAME+${G.ng}`,'#d7a8e8');
  sfx('descend');busy=false;
  loadFloor(NG_START);clearWinner();saveGame();if(owed().length)setTimeout(askOwed,900);
}

// ── RUN HISTORY (localStorage) ──
function runsLoad(){try{return JSON.parse(localStorage.getItem('dnd_runs')||'[]');}catch(e){return [];}}
function saveRun(result){
  try{
    const runs=runsLoad();
    const clsStr=Object.keys(G.classLevels).map(id=>`${CLASS_BY_ID[id].name} ${G.classLevels[id]}`).join('/');
    runs.unshift({n:G.name,race:G.race.name,cls:clsStr,lvl:G.level,floor:G.floor,xp:G.xp,gold:G.gold,kills:G.kills||0,result,cause:result==='died'?(G.diedTo||LAST_HIT):'',diff:G.diff||'normal',daily:!!G.daily,date:new Date().toISOString().slice(0,10)});
    localStorage.setItem('dnd_runs',JSON.stringify(runs.slice(0,20)));
  }catch(e){}
}
function bestStats(){
  const runs=runsLoad();
  if(!runs.length)return null;
  return {depth:Math.max(...runs.map(r=>r.floor)),kills:Math.max(...runs.map(r=>r.kills||0)),
    gold:Math.max(...runs.map(r=>r.gold||0)),wins:runs.filter(r=>r.result==='won').length,total:runs.length};
}
function bestLine(){const b=bestStats();return b?`<span style="color:#5dade2">Personal best: Floor ${b.depth} · ${b.kills} kills · ${b.gold}g</span><br>`:'';}
// ── SHARE CARD: a copyable emoji summary of the run (great for Daily comparisons) ──
function runShareText(result){
  const s=G.daily?dailyDay():todaySeed(),d=new Date(Math.floor(s/10000),Math.floor(s/100)%100-1,s%100); // the day it was begun
  const dayN=Math.round((d-new Date(d.getFullYear(),0,1))/864e5)+1;
  const head=G.daily?`📅 Dread Lich Daily #${String(d.getFullYear()).slice(2)}${String(dayN).padStart(3,'0')}`:'🐉 Depths of the Dread Lich';
  const clsStr=Object.keys(G.classLevels).map(id=>`${CLASS_BY_ID[id].name} ${G.classLevels[id]}`).join('/');
  const diffTag=(G.diff==='hard'?' 💀':G.diff==='easy'?' 🌿':'')+(G.ng?` 🔁NG+${G.ng}`:'');
  return `${head}${diffTag}\n`+
    `${result==='won'?'⚜ SLEW THE DREAD LICH':'☠ Fell on Floor '+G.floor+' of 10'}\n`+
    `${G.emoji||'🧙'} Lv ${G.level} ${G.race.name} ${clsStr}${PET?` + 🐺 ${PET.name}`:''}\n`+
    `⚔ ${G.kills||0} kills · 🪙 ${G.gold}g · 😱 ${G.screams||0} screams\n`+
    `https://ev1lcr0w.github.io/dungeongame/`;
}
function wireShareBtn(id,result){
  const b=document.getElementById(id);if(!b)return;
  b.onclick=()=>{
    const txt=runShareText(result);
    const done=()=>{b.textContent='✓ Copied!';setTimeout(()=>b.textContent='📋 Share',1600);};
    if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(txt).then(done,()=>fallbackCopy(txt,done));
    else fallbackCopy(txt,done);
  };
}
function fallbackCopy(txt,done){
  const ta=document.createElement('textarea');
  ta.value=txt;ta.style.cssText='position:fixed;opacity:0';
  document.body.appendChild(ta);ta.select();
  try{document.execCommand('copy');}catch(e){}
  ta.remove();done();
}
function openHall(){
  const runs=runsLoad(),b=bestStats();
  const ov=document.getElementById('generic-overlay'),p=document.getElementById('generic-panel');
  let html='<h2>🏆 Hall of Legends</h2><div class="psub">Deeds of heroes past</div>';
  if(!runs.length){
    html+='<p style="text-align:center;color:var(--muted);margin:14px 0">No runs yet. Forge a hero and descend!</p>';
  }else{
    html+=`<div class="feat-line" style="text-align:center;margin-bottom:10px">Deepest: <b>Floor ${b.depth}</b> · Most kills: <b>${b.kills}</b> · Richest: <b>${b.gold}g</b> · Victories: <b style="color:#f0d472">${b.wins}</b> of ${b.total}</div><div class="choice-list">`;
    runs.slice(0,10).forEach(r=>{
      html+=`<div class="choice" style="pointer-events:none">
        <h4 style="color:${r.result==='won'?'#f0d472':'#ff8b7d'}">${r.result==='won'?'⚜':'☠'} ${r.daily?'📅 ':''}${r.diff==='hard'?'💀 ':''}${r.n} <span style="margin-left:auto;font-size:.72rem;color:var(--muted);font-family:'Crimson Text',serif">${r.date}</span></h4>
        <p>${r.race} ${r.cls} · Lv ${r.lvl} · Floor ${r.floor} · ${r.kills||0} kills · ${r.gold}g${r.cause?` · slain by ${r.cause}`:''}</p></div>`;
    });
    html+='</div>';
  }
  // trophy case
  const earned=achvLoad();
  const got=ACHV.filter(a=>earned[a.id]).length;
  html+=`<div class="sb-sec-title" style="margin-top:14px">🏆 Achievements <span style="font-weight:400;color:var(--muted)">${got}/${ACHV.length}</span></div>
    <div class="deeds">`;
  const so=statsLoad(),COUNT={goblin_bane:['goblinKills',25],dragonslayer:['dragonKills',5],coward:['screams',10]};
  [...ACHV].sort((a,b)=>!!earned[b.id]-!!earned[a.id]).forEach(a=>{
    const has=!!earned[a.id],c=!has&&COUNT[a.id];
    html+=`<div class="deed${has?' has':''}"><span class="de">${has?a.emoji:'🔒'}</span><div><b>${a.name}</b><p>${a.desc}${c?` <i>${Math.min(c[1],so[c[0]]||0)} of ${c[1]}</i>`:''}</p></div></div>`;
  });
  html+='</div>';
  html+='<div class="panel-actions"><button class="btn btn-sm" id="hall-close">Close</button></div>';
  p.innerHTML=html;ov.classList.add('open');
  document.getElementById('hall-close').onclick=closeGeneric;
}

// ── CHARACTER SHEET (C key / click your name) ──
function openCharSheet(){
  if(gameOver||busy||!G.cls)return; // busy guard: never overwrite an open decision panel
  const ov=document.getElementById('generic-overlay'),p=document.getElementById('generic-panel');
  const clsStr=Object.keys(G.classLevels).map(id=>`${CLASS_BY_ID[id].emoji} ${CLASS_BY_ID[id].name} ${G.classLevels[id]}`).join(' / ');
  const sb=setBonuses();
  let html=`<h2>📜 ${G.name}</h2><div class="psub">${(G.emoji||G.race.emoji)} ${G.race.name} · ${clsStr} · Level ${G.level}</div>`;
  html+='<div class="stat-row" style="margin-bottom:12px">';
  STAT_NAMES.forEach(s=>{const v=G.stats[s],m=mod(v);html+=`<div class="sbox"><div class="sn">${s}</div><div class="sv">${v}</div><div class="sm">${m>=0?'+':''}${m}</div></div>`;});
  html+='</div>';
  const toHit=wMod()+profBonus(G.level)+(G.weaponAtk||0)+sb.atk;
  html+=`<div class="feat-line">🛡 AC <b>${playerAC()}</b>${rawAC()>20?' <span style="color:var(--muted)">(past 20, armor counts a third)</span>':''} · ⚔ To hit <b>+${toHit}</b> · Damage <b>${G.weapon.dmg}+${mod(G.stats[G.weapon.abil])}${G.weapon.bonus?' +'+G.weapon.bonus:''}</b> · Prof <b>+${profBonus(G.level)}</b>${G.spells?` · Spell DC <b>${spellDC(G)}</b>`:''}</div>`;
  html+=`<div class="feat-line">❤ HP <b>${G.hp}/${G.maxHp}</b>${G.tempHP?` (+${G.tempHP} temp)`:''} · 🪙 <b>${G.gold}g</b> · ☠ Kills <b>${G.kills||0}</b> · Floor <b>${G.floor}</b>${G.maxSlots?` · ✦ Slots <b>${G.slots}/${G.maxSlots}</b>`:''}</div>`;
  const defs=[];
  if(G.fireResist)defs.push('fire resistance');
  if(G.dodge)defs.push(Math.round(G.dodge*100)+'% dodge');
  if(G.race.id==='elf')defs.push('18% Fey Step dodge');
  if(G.regenItem)defs.push(`regenerate ${G.regenItem} a turn in fights and on new ground`);
  if((G.saveBonus||0)+sb.save>0)defs.push('+'+((G.saveBonus||0)+sb.save)+' saves');
  if(G.raging)defs.push('rage: half damage');
  if(G.race.id==='dwarf')defs.push('poison resist, +2 CON saves');
  html+=`<div class="feat-line">🛡 Defenses: ${defs.length?defs.join(', '):'—'}</div>`;
  html+=`<div class="feat-line">✦ Features: <b>${(G.activeFeats||[]).map(f=>FEAT_NAMES[f]||f).concat(G.featsTaken||[]).join(', ')||'—'}</b></div>`;
  html+=`<div class="feat-line">🩸 ${G.race.trait}</div>`;
  if(G.ng)html+=`<div class="feat-line">🔁 New Game+${G.ng}${(G.curses||[]).length?`: <b>${G.curses.map(c=>`${CURSES[c][0]}</b> (${CURSES[c][2]} ${CURSES[c][3]})`).join('<br><b>')}`:''}</div>`;
  if(Object.keys(G.path||{}).length||(G.powers||[]).length)html+=`<div class="feat-line">🎯 Path: <b>${Object.keys(G.path||{}).map(c=>PATHS[c].find(q=>q[0]===G.path[c])[1]).join(', ')||'—'}</b>${(G.powers||[]).length?` · Powers: <b>${G.powers.join(', ')}</b>`:''}</div>`;
  if(G.spells&&G.spells.length)html+=`<div class="feat-line">📖 Spells: ${G.spells.join(', ')}</div>`;
  if(PET)html+=`<div class="feat-line">🐺 ${PET.name}: <b>${PET.downed?'down':PET.hp+'/'+PET.maxHp+' HP'}</b></div>`;
  html+='<div class="sb-sec-title" style="margin-top:10px">Equipment</div>';
  GEAR_SLOTS.forEach(s=>{
    const n=s==='weapon'?G.weapon.name:(G.equip&&G.equip[s]);
    const col=n?((ITEMS[n]&&ITEMS[n].rarity)?ITEMS[n].col:'var(--gold2)'):'#4a3f30';
    html+=`<div class="feat-line">${SLOT_ICONS[s]} ${s}: <b style="color:${col}">${n||'—'}</b></div>`;
  });
  html+=`<div class="feat-line" style="margin-top:6px">💠 Rare set <b>${setCount('rare')}/3</b> · 🌟 Legendary set <b>${setCount('legendary')}/3</b>${sb.ac?` — active: +${sb.ac} AC, +${sb.save} saves${sb.atk?', +'+sb.atk+' to hit':''}`:''}</div>`;
  html+='<div class="panel-actions"><button class="btn btn-sm" id="cs-close">Close</button></div>';
  p.innerHTML=html;ov.classList.add('open');
  document.getElementById('cs-close').onclick=closeGeneric;
}

function doom(){
  if(gameOver)return;gameOver=true;sfx('death');
  saveRun('died');clearSave();
  const ov=document.getElementById('generic-overlay'),p=document.getElementById('generic-panel');
  p.innerHTML=`<h2 style="color:#e74c3c">☠ You Have Fallen ☠</h2>
    <div class="psub">${G.name} the ${G.race.name} ${G.cls.name} was slain by ${G.diedTo||LAST_HIT} on Floor ${G.floor}.</div>
    <div style="text-align:center;color:var(--muted);line-height:1.9;margin:10px 0">
      Reached Level ${G.level}<br>Slew ${G.kills||0} foes for ${G.xp} XP<br>Hoarded ${G.gold} gold<br>
      ${bestLine()}
      <span style="color:#9b8870;font-style:italic">The dungeon claims another soul…</span>
    </div>
    <div class="panel-actions"><button class="btn btn-sm btn-blue" id="dm-share">📋 Share</button><button class="btn btn-red" id="dm-again">⚰ Try Again</button></div>`;
  ov.classList.add('open');
  document.getElementById('dm-again').onclick=()=>location.reload();
  wireShareBtn('dm-share','died');
}
function victory(){
  if(gameOver)return;G.offer=null;saveGame(WON_KEY);gameOver=true;sfx('victory');
  award('lichslayer');if(!G.jarsBroken)award('four_deaths');
  if(G.diff==='hard')award('hardcore_win');
  saveRun('won');clearSave();
  spawnExplosion(G.x,G.y,3,'#f0d472');
  const ov=document.getElementById('generic-overlay'),p=document.getElementById('generic-panel');
  p.style.borderColor='#f0d472';
  p.innerHTML=`<h2 style="color:#f0d472;font-size:2rem">⚜ VICTORY ⚜</h2>
    <div class="psub">The Dread Lich Vol'tharix crumbles to dust!</div>
    <div style="text-align:center;color:var(--text);line-height:1.9;margin:10px 0">
      ${G.name} the ${G.race.name} ${G.cls.name} has saved the realm!<br><br>
      <span style="color:#f0d472">Final Level ${G.level}</span> · ${G.kills||0} kills · ${G.xp} XP · ${G.gold} gold<br>
      ${bestLine()}
      <span style="color:var(--muted);font-style:italic">Bards will sing of this deed for a thousand years.</span>
    </div>
    <div class="panel-actions"><button class="btn btn-sm btn-blue" id="vic-share">📋 Share</button><button class="btn btn-purple" id="vic-ng">↻ New Game+${(G.ng||0)+1}</button><button class="btn" id="vic-again">⚔ Play Again</button></div>`;
  ov.classList.add('open');
  document.getElementById('vic-again').onclick=()=>location.reload();
  document.getElementById('vic-ng').onclick=startNewGamePlus;
  wireShareBtn('vic-share','won');
}

// ═══════════════════════════════════════════════════════════════
//  CHARACTER CREATION
// ═══════════════════════════════════════════════════════════════
let sel={race:null,cls:null,stats:null,gender:null,diff:'normal'};
const DIFFS=[
  {id:'easy',label:'Easy',emoji:'🌿',desc:'Enemies hit 25% softer. Extra potions. A gentle descent.'},
  {id:'normal',label:'Normal',emoji:'⚔️',desc:'The dungeon as intended.'},
  {id:'hard',label:'Hardcore',emoji:'💀',desc:'Enemies +20% damage & HP. Vials of Revive do not work. One life.'},
];
// card icon: pixel sprite when the sheet is up, emoji otherwise
function buildCreate(){
  const g=()=>sel.gender==='f'?'f':'m';
  const dg=document.getElementById('diff-grid');
  dg.innerHTML='';
  DIFFS.forEach(d0=>{
    const d=document.createElement('div');d.className='pcard'+(d0.id===sel.diff?' sel':'');
    d.innerHTML=`<div class="pemo">${d0.emoji}</div><h4>${d0.label}</h4><p>${d0.desc}</p>`;
    d.onclick=()=>{sel.diff=d0.id;dg.querySelectorAll('.pcard').forEach(x=>x.classList.remove('sel'));d.classList.add('sel');};
    dg.appendChild(d);
  });
  const gg=document.getElementById('gender-grid');
  function renderGenders(){
    gg.innerHTML='';
    [{id:'m',label:'Male',emoji:'♂',face:'👨'},{id:'f',label:'Female',emoji:'♀',face:'👩'}].forEach(gd=>{
      const d=document.createElement('div');d.className='pcard'+(sel.gender===gd.id?' sel':'');
      d.innerHTML=`<span class="fig" data-fig="hero|${sel.race?sel.race.id:'human'}|${sel.cls?sel.cls.id:'fighter'}|${gd.id}" data-px="104" data-crop="face"></span><h4>${gd.label} ${gd.emoji}</h4><p>Choose your hero's look.</p>`;
      d.onclick=()=>{sel.gender=gd.id;gg.querySelectorAll('.pcard').forEach(x=>x.classList.remove('sel'));d.classList.add('sel');renderRaces();renderClasses();updateSummary();};
      gg.appendChild(d);
    });
  }
  const rg=document.getElementById('race-grid');
  function renderRaces(){
    rg.innerHTML='';
    RACES.forEach(r=>{
      const d=document.createElement('div');d.className='pcard'+(sel.race===r?' sel':'');
      d.innerHTML=`<span class="fig" data-fig="hero|${r.id}|fighter|${g()}" data-px="104" data-crop="face"></span><h4>${r.name}</h4><p>${r.desc}</p>`;
      d.onclick=()=>{sel.race=r;renderGenders();renderClasses();rg.querySelectorAll('.pcard').forEach(x=>x.classList.remove('sel'));d.classList.add('sel');updateSummary();};
      rg.appendChild(d);
    });
  }
  const cg=document.getElementById('class-grid');
  function renderClasses(){
    cg.innerHTML='';
    CLASSES.forEach(c=>{
      const d=document.createElement('div');d.className='pcard'+(sel.cls===c?' sel':'');
      d.innerHTML=`<span class="fig" data-fig="hero|${sel.race?sel.race.id:'human'}|${c.id}|${g()}" data-px="132"></span><h4>${c.name}</h4><p>${c.desc}</p>`;
      d.onclick=()=>{sel.cls=c;cg.querySelectorAll('.pcard').forEach(x=>x.classList.remove('sel'));d.classList.add('sel');renderRaces();renderGenders();updateSummary();};
      cg.appendChild(d);
    });
  }
  renderGenders();renderRaces();renderClasses();
  rollStats();
}
function rollStats(){
  // 4d6 drop lowest, ordered by class priority later — assign roughly
  const rolls=[];
  for(let i=0;i<6;i++){
    const d=[rnd(6),rnd(6),rnd(6),rnd(6)].sort((a,b)=>a-b);
    rolls.push(d[1]+d[2]+d[3]);
  }
  rolls.sort((a,b)=>b-a); // best first
  sel.rawRolls=rolls;
  updateSummary();
}
function applyStats(){
  // assign rolls smartly to class primary, then standard order
  const base={};const order=sel.cls?[sel.cls.prim,...STAT_NAMES.filter(s=>s!==sel.cls.prim)]:STAT_NAMES;
  const rolls=[...(sel.rawRolls||[15,14,13,12,10,8])];
  order.forEach((s,i)=>base[s]=rolls[i]);
  // apply race mods
  const stats={};
  STAT_NAMES.forEach(s=>{stats[s]=base[s]+(sel.race?(sel.race.mods[s]||0):0);});
  sel.stats=stats;
  return stats;
}
function updateSummary(){
  const stats=applyStats();
  const sr=document.getElementById('stat-row');
  sr.innerHTML='';
  STAT_NAMES.forEach(s=>{
    const v=stats[s],m=mod(v);
    const hl=sel.cls&&sel.cls.prim===s?'hl':'';
    sr.innerHTML+=`<div class="sbox ${hl}"><div class="sn">${s}</div><div class="sv">${v}</div><div class="sm">${m>=0?'+':''}${m}</div></div>`;
  });
  const sum=document.getElementById('summary');
  if(sel.race&&sel.cls){
    const hp=sel.cls.hd+mod(stats.con)+(sel.race.id==='dwarf'?2:0);
    let feats=sel.cls.feats.map(f=>FEAT_NAMES[f]||f).join(', ');
    const portrait=`<div id="hero-prev-box"><span class="fig" data-fig="hero|${sel.race.id}|${sel.cls.id}|${sel.gender==='f'?'f':'m'}" data-px="230"></span></div>`;
    sum.innerHTML=`<div id="hero-prev-wrap">${portrait}<div style="flex:1;min-width:230px">
      <div class="feat-line"><b>${document.getElementById('hero-name').value||'Your hero'}</b> — ${sel.race.name} ${sel.cls.name}</div>
      <div class="feat-line">❤ Starting HP: <b>${hp}</b> · 🛡 AC: <b>${sel.cls.armor+Math.min(mod(stats.dex),sel.cls.dexCap)}</b> · ⟦${sel.cls.weapon.name}⟧ ${sel.cls.weapon.name} (${sel.cls.weapon.dmg})</div>
      <div class="feat-line">🩸 Lineage: ${sel.race.trait}</div>
      <div class="feat-line">✦ Features: <b>${feats}</b></div>
      ${sel.cls.spells?`<div class="feat-line">📖 Spells: ${sel.cls.spells.join(', ')}</div>`:''}
    </div></div>`;
  }else{
    sum.innerHTML='<div class="feat-line" style="color:var(--muted)">Pick a lineage and class to preview your hero — their portrait appears here.</div>';
  }
}
const FEAT_NAMES={second_wind:'Second Wind',action_surge:'Action Surge',extra_attack:'Extra Attack',rage:'Rage',reckless:'Reckless Attack',sneak_attack:'Sneak Attack',cunning_dash:'Cunning Action',evasion:'Evasion',hunters_mark:"Hunter's Mark",volley:'Volley',arcane_recovery:'Arcane Recovery',turn_undead:'Turn Undead',channel_heal:'Channel Divinity',divine_smite:'Divine Smite',lay_on_hands:'Lay on Hands',aura:'Aura of Protection',improved_critical:'Improved Critical',brutal_critical:'Brutal Critical',uncanny_dodge:'Uncanny Dodge',colossus_slayer:'Colossus Slayer',empowered_evocation:'Empowered Evocation',potent_spellcasting:'Potent Spellcasting',improved_smite:'Improved Smite'};
// shown when a level unlocks something
const FEAT_NOTE={extra_attack:'attack twice, with blade or bow',evasion:'dodging a trap or dragon breath now avoids it all',volley:'once per rest, shoot every foe in range',reckless:'trade safety for accuracy, at will',aura:'+2 to all saves, and a third less from magic and breath',improved_critical:'critical hits on 19 and 20',brutal_critical:'two extra weapon dice on critical hits',uncanny_dodge:'halve the first hit you take each round',colossus_slayer:'+1d8 damage to wounded foes',empowered_evocation:'add INT to spell damage, and take half from magic and breath',potent_spellcasting:'add WIS to spell damage, and take half from magic and breath',improved_smite:'+1d8 radiant on every melee hit',action_surge:'a second action, once per rest',cunning_dash:'dash, slip away and hide as a bonus action',divine_smite:'spend a spell slot to burn a foe on hit',channel_heal:'heal and turn undead, once per rest'};

// quick start: a random hero, straight into the dungeon. Keeps a typed name, the chosen difficulty and the scores already rolled.
// Picks with Math.random, not RAND, so the daily dungeon stays the same for everyone.
const QUICK_NAMES=['Alder','Ash','Briar','Corin','Darrow','Ember','Fenn','Galen','Hollis','Isen','Jory','Kestrel','Linden','Marrow','Nyx','Orrin','Perrin','Quill','Rowan','Sable','Tamsin','Vesper','Wren','Yarrow'];
function quickStart(){
  const any=a=>a[Math.floor(Math.random()*a.length)],name=document.getElementById('hero-name');
  sel.gender=any(['m','f']);sel.race=any(RACES);sel.cls=any(CLASSES);
  if(!name.value.trim())name.value=any(QUICK_NAMES);
  startGame();
}
function startGame(){
  if(!sel.gender){alert('Choose male or female!');return;}
  if(!sel.race){alert('Choose a lineage!');return;}
  if(!sel.cls){alert('Choose a class!');return;}
  const stats=applyStats();
  const name=document.getElementById('hero-name').value.trim()||'Adventurer';
  const maxHp=sel.cls.hd+mod(stats.con)+(sel.race.id==='dwarf'?2:0);
  G={
    name,race:sel.race,cls:sel.cls,stats,
    gender:sel.gender,face:1,
    diff:sel.diff||'normal',daily:DAILY_PENDING&&todaySeed(),
    emoji:sel.gender==='f'?(sel.race.f||sel.race.emoji):(sel.race.m||sel.race.emoji),
    level:1,xp:0,gold:rnd(10)+5,
    classLevels:{[sel.cls.id]:1},
    hd:sel.cls.hd,prim:sel.cls.prim,
    weapon:{...sel.cls.weapon},weaponAtk:0,
    armor:sel.cls.armor,dexCap:sel.cls.dexCap,bonusAC:0,saveBonus:0,
    maxHp,hp:maxHp,tempHP:0,
    spells:sel.cls.spells?[...sel.cls.spells]:null,sAbil:sel.cls.sAbil||sel.cls.prim,sAbilLocked:!!sel.cls.spells,
    inv:{'Health Potion':2,'Vial of Revive':1,"Alchemist's Fire":1,'Flask of Oil':1},
    equip:{},kills:0,
    conds:[],floor:1,
    poisonT:0,blessTurns:0,giantTurns:0,stunnedT:0,shieldAC:0,shieldTurns:0,
    raging:false,secondWindUsed:false,actionSurgeUsed:false,layUsed:false,channelUsed:false,breathUsed:false,
  };
  PET=null; // fresh runs start friendless
  if(sel.race.id==='human')G.inv['Health Potion']=3;
  if(G.diff==='easy')G.inv['Health Potion']+=2;
  if(G.diff==='hard')delete G.inv['Vial of Revive']; // no second chances
  G.equip.weapon=G.weapon.name; // class weapon occupies the weapon slot (registered in ITEMS)
  recalcFeats();
  G.maxSlots=spellSlotsFor(G);G.slots=G.maxSlots;
  // init canvas
  document.getElementById('s-create').style.display='none';
  document.getElementById('s-game').style.display='flex';
  canvas=document.getElementById('game-canvas');ctx=canvas.getContext('2d');
  mini=document.getElementById('minimap');minic=mini.getContext('2d');
  loadFloor(1);
  msg(`${G.name} the ${G.race.name} ${G.cls.name} enters the dungeon. Find the stairs 🔻 to descend.`,'loot');
  armHintAutoHide();if(!render._started){render._started=true;requestAnimationFrame(render);}
}

// ═══════════════════════════════════════════════════════════════
//  INPUT BINDINGS
// ═══════════════════════════════════════════════════════════════
document.addEventListener('keydown',e=>{
  // don't hijack keys while typing in a text field
  const ae=document.activeElement;
  if(ae&&(ae.tagName==='INPUT'||ae.tagName==='TEXTAREA'||ae.isContentEditable))return;
  // only act when the game screen is actually visible (computed, not inline)
  if(getComputedStyle(document.getElementById('s-game')).display==='none')return;
  if(gameOver)return;
  if(DLG){ // dialogue captures input: space/enter advances
    const kk=e.key.toLowerCase();
    if(kk===' '||kk==='enter'){advanceDialogue();}
    e.preventDefault();return;
  }
  if(overlayOpen()){ // an open panel owns the keyboard; Escape closes it if it can be closed
    if(e.key==='Escape'||e.key.toLowerCase()==='e'){const c=document.querySelector('#generic-panel [id$="-close"]');if(c)c.click();}
    return;
  }
  const k=e.key.toLowerCase();
  if(k!=='x')AUTO=false; // any manual input stops auto-explore
  let handled=true;
  // Shift+direction = shove. A press that lands mid-turn waits for the turn to finish
  const act=e.shiftKey?tryShove:tryMove,mv=(dx,dy)=>{WALK=null;KEYFOE=null;if(busy&&!DLG)QUEUED={act,dx,dy,at:performance.now()};else act(dx,dy);};
  if(k==='w'||k==='arrowup')mv(0,-1);
  else if(k==='s'||k==='arrowdown')mv(0,1);
  else if(k==='a'||k==='arrowleft')mv(-1,0);
  else if(k==='d'||k==='arrowright')mv(1,0);
  else if(k===' ')endTurn();
  else if(k==='tab')cycleFoe(e.shiftKey);
  else if(k==='escape'){if(closeTray());else if(AIM)setAim(null);else KEYFOE=null;WALK=null;}
  else if(k==='enter'&&NOW&&(KEYFOE||AIM))act(NOW);
  else if(k>='0'&&k<='9')pressKey(k==='0'?9:+k-1);
  else if(k==='v')toggleTray();
  else if(k==='q'&&allSpells().length)openSpellMenu(null);
  else if(k==='e')openInventory();
  else if(k==='r')shortRest();
  else if(k==='f')openAbilities();
  else if(k==='c')openCharSheet();
  else if((k==='enter'||k==='>')&&MAP[G.y]&&MAP[G.y][G.x]===T.STAIR)stairPrompt();
  else if(k==='x')autoExplore();
  else if(k==='o')openSettings();
  else if(k==='m'){soundOn=!soundOn;msg('Sound '+(soundOn?'on 🔊':'off 🔇'),'sys');handled=true;}
  else if(k==='b'&&G.race.id==='dragonborn')breathWeapon();
  else handled=false;
  if(handled)e.preventDefault();
});

window.addEventListener('resize',()=>{if(canvas){resizeCanvas();updateCamera();}});

// canvas click
function bindCanvas(){
  document.getElementById('stage').addEventListener('click',e=>{
    if(e.composedPath().some(n=>n.id==='hud'||n.id==='hud-tray'))return; // the bar's own taps, even when the tapped button has since been redrawn
    const rect=canvas.getBoundingClientRect();
    handleClick(e.clientX-rect.left,e.clientY-rect.top);
  });
  const st=document.getElementById('stage');
  st.addEventListener('pointermove',e=>{if(e.pointerType==='touch')return;if(e.target.closest('#hud,#hud-tray')){POINT=null;return;}const b=canvas&&canvas.getBoundingClientRect();if(b){POINT=[e.clientX-b.left,e.clientY-b.top];KEYFOE=null;}});
  st.addEventListener('pointerleave',()=>{POINT=null;});
  st.addEventListener('contextmenu',e=>{e.preventDefault();if(AIM)setAim(null);});
  document.getElementById('hud-acts').addEventListener('click',e=>{const g=e.target.closest('[data-g]');if(g){initAudio();pressGroup(g.dataset.g);return;}if(e.target.closest('[data-more]')){initAudio();toggleTray();return;}const b=e.target.closest('[data-i]');if(b){initAudio();showTip(null);pressSlot(+b.dataset.i);b.blur();}});
  document.getElementById('hud-tray').addEventListener('click',e=>{const pin=e.target.closest('[data-pin]');if(pin){initAudio();togglePin(pin.dataset.pin);return;}if(e.target.closest('[data-unpin]')){G.bar=null;sfx('click');renderActions();return;}
    const b=e.target.closest('[data-i]');if(!b)return;initAudio();const i=+b.dataset.i;TRAY=null;pressSlot(i);renderActions();});
  for(const [on,off] of [['pointerover','pointerout'],['focusin','focusout']]){document.getElementById('hud-acts').addEventListener(on,e=>{if(!MOBILE)showTip(e.target.closest('[data-i]'));});document.getElementById('hud-acts').addEventListener(off,()=>showTip(null));}
  document.getElementById('btn-end').addEventListener('click',e=>{initAudio();endTurn();e.currentTarget.blur();});
  document.getElementById('hud-face').addEventListener('click',()=>openCharSheet());
}

// ── AUTO-EXPLORE: walk to the nearest unexplored ground or loot, stop at danger ──
function autoExplore(){
  if(busy||gameOver||DLG)return;
  AUTO=!AUTO;
  msg(AUTO?'Auto-exploring… (any key stops)':'Auto-explore stopped.','sys');
}
function autoNextStepCalc(){
  const key=(x,y)=>x+','+y;
  const start=key(G.x,G.y);
  const q=[[G.x,G.y]];const par=new Map();par.set(start,null);
  while(q.length){
    const [x,y]=q.shift();
    if(!(x===G.x&&y===G.y)){
      let frontier=false;
      for(const[dx,dy]of[[0,1],[0,-1],[1,0],[-1,0]]){
        const nx=x+dx,ny=y+dy;
        if(nx>=0&&ny>=0&&nx<MW&&ny<MH&&!EXPLORED[ny][nx]&&MAP[ny][nx]!==T.WALL){frontier=true;break;}
      }
      const itemHere=ITEMS_ON.some(i=>i.x===x&&i.y===y&&tempting(i));
      if(frontier||itemHere){
        let cur=key(x,y);
        while(par.get(cur)!==start&&par.get(cur)!==null)cur=par.get(cur);
        const [fx,fy]=cur.split(',').map(Number);
        return [Math.sign(fx-G.x),Math.sign(fy-G.y)];
      }
    }
    for(const[dx,dy]of[[0,1],[0,-1],[1,0],[-1,0]]){
      const nx=x+dx,ny=y+dy,k2=key(nx,ny);
      if(nx<0||ny<0||nx>=MW||ny>=MH||par.has(k2))continue;
      if(MAP[ny][nx]===T.WALL||solidAt(nx,ny))continue;
      if(DOORS.some(d=>d.pz&&!d.open&&d.x===nx&&d.y===ny))continue; // puzzle rooms are yours to open
      if(!EXPLORED[ny][nx])continue; // never path blind; frontier detection covers the edge
      par.set(k2,key(x,y));q.push([nx,ny]);
    }
  }
  return null;
}
function autoStep(){
  if(ENEMIES.some(e=>!e.dead&&VIS[e.y]&&VIS[e.y][e.x])){AUTO=false;msg('Enemy sighted — auto-explore halts!','warn');return;}
  const s=autoNextStepCalc();
  if(!s){AUTO=false;msg('Nothing left to explore here. The stairs await.','sys');return;}
  tryMove(s[0],s[1]);
}

// ── MOBILE / TOUCH CONTROLS ──
let MOBILE=false;
function detectMobile(){
  MOBILE=window.matchMedia('(pointer:coarse)').matches||window.innerWidth<=820;
  document.body.classList.toggle('mobile',MOBILE);
  if(canvas){resizeCanvas();updateCamera();updateSidebar();}
}
// build the mobile action cluster to match the current hero (mirrors the sidebar act-bar)
function setupMobile(){
  detectMobile();
  window.addEventListener('resize',detectMobile);
  window.addEventListener('orientationchange',detectMobile);
  bindStick();
}

// ═══════════════════════════════════════════════════════════════
//  TITLE BACKGROUND
// ═══════════════════════════════════════════════════════════════

// ═══════════════════════════════════════════════════════════════
//  WIRE UP
// ═══════════════════════════════════════════════════════════════
let DAILY_PENDING=false;
document.getElementById('btn-begin').onclick=()=>{
  DAILY_PENDING=false;
  srand((Date.now()%2147483647)>>>0);
  document.getElementById('s-title').style.display='none';
  document.getElementById('s-create').style.display='block';
  buildCreate();
};
document.getElementById('btn-daily').onclick=()=>{
  DAILY_PENDING=true;
  srand(todaySeed()); // everyone gets today's dungeon
  document.getElementById('s-title').style.display='none';
  document.getElementById('s-create').style.display='block';
  buildCreate();
};
document.getElementById('btn-back').onclick=()=>{
  document.getElementById('s-create').style.display='none';
  document.getElementById('s-title').style.display='flex';
  titleBG();
  startMusic();
};
document.getElementById('btn-roll').onclick=()=>{rollStats();
  document.querySelectorAll('#stat-row .sbox').forEach(b=>{b.style.transform='scale(1.12)';setTimeout(()=>b.style.transform='',180);});};
document.getElementById('btn-start').onclick=startGame;
document.getElementById('btn-quick').onclick=quickStart;
document.getElementById('hero-name').addEventListener('input',updateSummary);

document.getElementById('btn-hall').onclick=openHall;
document.getElementById('btn-opts').onclick=()=>{initAudio();openSettings();};
document.getElementById('dlg-box').addEventListener('click',ev=>{ev.stopPropagation();advanceDialogue();});
// the list of keys, behind its button
const hintBox=document.getElementById('hint-box');
document.getElementById('hint-chip').addEventListener('click',ev=>{ev.stopPropagation();hintBox.classList.toggle('hidden');});
function armHintAutoHide(){
  hintBox.classList.add('hidden'); // the tips do the telling now; the list waits behind its button
}
const contBtn=document.getElementById('btn-continue');
(function refreshContinue(){
  try{
    const d=JSON.parse(localStorage.getItem(SAVE_KEY)||'null');
    if(d&&d.g){contBtn.style.display='';contBtn.textContent=`▶ Continue — ${d.g.name} · Floor ${d.g.floor} · Lv ${d.g.level}`;}
  }catch(e){}
})();
contBtn.onclick=()=>{if(!loadGame()){clearSave();contBtn.style.display='none';alert('That save could not be loaded.');}};

bindCanvas();
setupMobile();
// installable app + offline play
if('serviceWorker' in navigator&&(location.protocol==='https:'||location.hostname==='localhost'))
  navigator.serviceWorker.register('sw.js').catch(()=>{});
titleBG();

// paint every icon, now and as the page changes
paintInterface();
watchIcons();
