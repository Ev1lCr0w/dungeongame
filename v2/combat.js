"use strict";
// ═══════════════════════════════════════════════════════════════
//  COMBAT — turns, foes' plans, surfaces and aiming
//  Out of a fight every step is a turn. In one, FIGHT holds what is left of yours.
// ═══════════════════════════════════════════════════════════════
const SPEED=5;
let FIGHT=null;   // {move, action, bonus, strikes, round, lost} while foes are on to you
let AIM=null;     // {kind:'spell'|'item'|'shove', name}: what the next click will do; null = weapon
let WALK=null;    // {path, then}: tiles still to walk, one per frame that is free
let SURF={};      // 'x,y' → {k:'oil'|'fire'|'ice'|'water', t?}: t counts down, no t lasts
let VIEW={reach:new Map(),danger:new Set(),tele:new Map(),can:new Map()}; // what the floor shows; rebuilt after every change
const K=(x,y)=>x+','+y,XY=k=>k.split(',').map(Number);
const N4=[[1,0],[-1,0],[0,1],[0,-1]];
const inView=e=>!!(VIS[e.y]&&VIS[e.y][e.x]);
const alert=e=>!e.dead&&e.aware;
const canAct=e=>!e.dead&&!e.asleep&&!(e.stunnedT>0)&&!(e.downT>0)&&!e.surprised;
const foeSpeed=e=>e.pinned>0||e.held?0:(({rat:6,bat:7,zombie:3,ogre:4,wraith:6,tgoblin:7,lich:3})[e.id]||5)+(trait(e,'swift')?3:0)+(e.plan&&e.plan.k==='charge'?3:0);
const floats=e=>e!==G&&(/^(bat|wraith|lich)$/.test(e.id)||/dragon$/.test(e.id));
const foeAC=e=>e.ac+(e.guard||0);

// ── FINDING THE WAY ── cheapest routes from a tile; oil is slow, fire is a last resort
function flood(a,max,o={}){
  const D=new Map([[K(a.x,a.y),{c:0,from:null}]]),q=[[0,a.x,a.y]],air=floats(a);
  while(q.length){
    let b=0;for(let i=1;i<q.length;i++)if(q[i][0]<q[b][0])b=i;
    const [c,x,y]=q.splice(b,1)[0];if(c>D.get(K(x,y)).c)continue;
    for(const [dx,dy] of N4){
      const nx=x+dx,ny=y+dy,k=K(nx,ny),door=doorClosedAt(nx,ny);
      if(nx<0||ny<0||nx>=MW||ny>=MH||MAP[ny][nx]===T.WALL||solidAt(nx,ny))continue;
      if(door&&(door.pz||(a===G&&!o.doors)))continue;
      const who=enemyAt(nx,ny),thru=!!who&&a===G&&ghosting();if((who&&who!==a&&!thru)||(a!==G&&nx===G.x&&ny===G.y)||(a!==G&&PET&&!PET.downed&&PET.x===nx&&PET.y===ny))continue;
      if(o.known&&!EXPLORED[ny][nx])continue;
      const s=SURF[k],trap=a===G&&TRAPS.some(t=>t.x===nx&&t.y===ny&&t.revealed&&!t.disarmed);
      const step=(s&&s.k==='oil'&&!air?2:1)+(door?1:0),fear=(s&&s.k==='fire'&&!(a===G?fireproof():a.resist==='fire')?6:0)+(s&&s.k==='ice'&&!air?1.5:0)+(trap?9:0)+(a!==G&&BOMBS.length&&inBlast(nx,ny)?7:0);
      const real=D.get(K(x,y)).r||0,r=real+step,cost=c+step+fear;
      if(r>max)continue;
      const old=D.get(k);if(!old||cost<old.c){D.set(k,thru?{c:cost,r,from:K(x,y),thru}:{c:cost,r,from:K(x,y)});q.push([cost,nx,ny]);}
    }
  }
  return D;
}
function routeTo(D,k){const p=[];while(k&&D.get(k)&&D.get(k).from){p.unshift(XY(k));k=D.get(k).from;}return p;}
// the cheapest reachable tile from which `t` can be struck
function besideTile(D,t,from){let best=null,bc=1e9;for(const [k,v] of D){const [x,y]=XY(k);if(dist({x,y},t)===1&&v.c<bc&&!v.thru){bc=v.c;best=k;}}return best;}

// ── SURFACES ──
const surfAt=(x,y)=>{const s=SURF[K(x,y)];return s&&s.k;};
const floorTile=(x,y)=>MAP[y]&&MAP[y][x]!==undefined&&MAP[y][x]!==T.WALL;
function within(x,y,r,f){for(let j=-r;j<=r;j++)for(let i=-r;i<=r;i++)if(Math.abs(i)+Math.abs(j)<=r+(r>1?1:0)&&floorTile(x+i,y+j))f(x+i,y+j);}
function pour(x,y,k,t){
  if(!floorTile(x,y)||MAP[y][x]===T.STAIR||pitAt(x,y))return;
  const s=surfAt(x,y),key=K(x,y);
  if(k==='fire'){if(s==='water'){spawnParticle(x,y,'#c8d4dc',5,1);return;}if(s==='ice'){SURF[key]={k:'water',t:6};return;}SURF[key]={k:'fire',t:s==='oil'?4:(t||3)};}
  else if(k==='oil'&&s==='fire')SURF[key]={k:'fire',t:4};
  else if(k==='ice'&&s==='fire')delete SURF[key];
  else SURF[key]=t?{k,t}:{k};
}
function pool(x,y,k){ // every tile of surface k joined to this one
  if(surfAt(x,y)!==k)return [];
  const out=[],q=[[x,y]],seenK=new Set([K(x,y)]);
  while(q.length){const [a,b]=q.pop();out.push([a,b]);for(const [dx,dy] of N4){const n=K(a+dx,b+dy);if(!seenK.has(n)&&surfAt(a+dx,b+dy)===k){seenK.add(n);q.push([a+dx,b+dy]);}}}
  return out;
}
const hurtBySurface=()=>roll('1d6')+Math.floor(G.floor/2);
// fire, frost and lightning meet whatever lies on the floor. make: also leave the element behind
function elementAt(x,y,type,r=0,make=false){
  const lit=[],zapped=new Set();
  within(x,y,r,(a,b)=>{
    const d=decorAt(a,b),s=surfAt(a,b);
    if(type==='fire'){if(s==='oil')lit.push(...pool(a,b,'oil'));if(make||s==='ice')pour(a,b,'fire');if(d&&d.type==='oilbarrel')explodeBarrel(d);}
    else if(type==='frost'){if(make||s==='water'||s==='fire')pour(a,b,'ice',5);}
    else if(type==='lightning'&&s==='water'&&!zapped.has(K(a,b)))pool(a,b,'water').forEach(([p,q])=>zapped.add(K(p,q)));
  });
  lit.forEach(([a,b])=>{pour(a,b,'fire');spawnParticle(a,b,'#ff8a2e',3,1.2);});
  if(lit.length){did('oil');sfx('fire',{id:'ignite',at:{x,y}});const L=new Set(lit.map(([a,b])=>K(a,b)));DECOR.filter(d=>d.type==='oilbarrel'&&[...L].some(k=>dist({x:XY(k)[0],y:XY(k)[1]},d)<=1)).forEach(explodeBarrel);burnThose(L);}
  if(zapped.size){
    did('water');
    msg('Lightning leaps through the water!','magic');sfx('spell',{id:'lightning-hit',at:{x,y}});
    zapped.forEach(k=>{const [a,b]=XY(k);spawnParticle(a,b,'#8fd8ff',4,1.6);const e=enemyAt(a,b);if(e)damageEnemy(e,roll('2d8')+G.floor,'lightning');if(G.x===a&&G.y===b){LAST_HIT='lightning in the water';damagePlayer(roll('2d8')+Math.floor(G.floor/2));}});
  }
}
function burnThose(keys){ENEMIES.filter(e=>!e.dead&&keys.has(K(e.x,e.y))&&!floats(e)).forEach(e=>damageEnemy(e,hurtBySurface(),'fire'));if(keys.has(K(G.x,G.y))&&!fireproof()){LAST_HIT='burning oil';damagePlayer(hurtBySurface());}}
function explodeBarrel(d){
  if(!DECOR.includes(d))return;
  DECOR=DECOR.filter(q=>q!==d);
  spawnExplosion(d.x,d.y,2,'#ff8a2e');sfx('fire',{id:'explosion',at:d});msg('A barrel of oil explodes!','warn');
  const dmg=roll('3d6')+G.floor;
  ENEMIES.filter(e=>!e.dead&&dist(e,d)<=1).forEach(e=>damageEnemy(e,dmg,'fire'));
  if(dist(G,d)<=1&&G.hp>0&&!fireproof()){LAST_HIT='an exploding barrel';let h=saveForHalf(dmg,rollSavePlayer('dex',13));if(G.fireResist)h=Math.floor(h/2);if(h>0)damagePlayer(h);}
  within(d.x,d.y,1,(x,y)=>pour(x,y,'fire'));
  elementAt(d.x,d.y,'fire',2);
}
function spillBarrel(d){DECOR=DECOR.filter(q=>q!==d);sfx('hit',{id:'smash',at:d});hear('splash',d,{wait:.12});spawnParticle(d.x,d.y,'#6d4326',14,2);within(d.x,d.y,1,(x,y)=>pour(x,y,'oil'));msg('Oil spreads across the floor.','loot');}
// what the floor does to someone who steps on it, or starts a turn there. Returns true if they fall.
function footing(a,entering){
  const s=surfAt(a.x,a.y),me=a===G;if(!s||floats(a))return false;
  if(s==='fire'&&me&&!entering)bask();
  if(s==='fire'&&!(me&&fireproof())){const d=hurtBySurface();if(me){LAST_HIT='the flames';damagePlayer(G.fireResist?Math.ceil(d/2):d);}else damageEnemy(a,d,'fire');}
  if(s==='ice'&&entering&&(me?!rollSavePlayer('dex',11):rnd(20)+(a.save.dex||0)<13)){
    spawnText(a.x,a.y,'slips','#bfe6ff',15);sfx('miss',{id:'fist',at:a});
    if(me){if(FIGHT)FIGHT.move=0;msg(`${G.name} slips on the ice!`,'warn');}else{a.prone=true;if(inView(a))msg(`The ${a.name} falls on the ice!`,'loot');}
    return true;
  }
  return false;
}
function fadeSurfaces(){for(const k in SURF){const s=SURF[k];if(s.t&&--s.t<=0)delete SURF[k];}}
// pools of water and oil lie about; some barrels hold oil
function layPools(){
  SURF={};
  const mix={'Stone Halls':['water','oil'],'Fungal Depths':['water','water','oil'],'Ember Reaches':['oil'],'Necropolis':['water','oil']}[THEME.name];
  ROOMS.forEach((r,i)=>{if(!i||RAND()<.52)return;
    const k=mix[rnd(mix.length)-1],n=4+rnd(5);let x=r.x+rnd(r.w)-1,y=r.y+rnd(r.h)-1;
    for(let j=0;j<n*2;j++){if(MAP[y]&&MAP[y][x]===T.FLOOR&&dist({x,y},G)>3)SURF[K(x,y)]={k};const [a,b]=N4[rnd(4)-1];if(floorTile(x+a,y+b)){x+=a;y+=b;}}});
  DECOR.forEach(d=>{if(d.type==='barrel'&&RAND()<.55){d.type='oilbarrel';d.oil=true;}});
}

// ── NOTICING, AND THE SHAPE OF A FIGHT ──
const noticeRange=e=>e.boss?8:Math.max(2,5-Math.max(-1,Math.floor(mod(G.stats.dex)/2))-(G.cls.id==='rogue'?1:0)+(G.cls.id==='paladin'?1:0));
function noticeCheck(){
  if(gameOver||G.hp<=0)return;
  risenNotice();
  const n=ENEMIES.filter(e=>!e.dead&&!e.aware&&!e.asleep&&!e.flees&&sees(e)&&dist(e,G)<=noticeRange(e)+(FIGHT?2:0));
  if(!n.length)return;
  n.forEach(e=>{e.aware=true;spawnText(e.x,e.y-.6,'!','#ffb02e',24);});
  n.slice(0,3).forEach((e,i)=>say(e,'notice',{wait:.1+i*.35}));
  if(!FIGHT)beginFight(false);else{rouse();n.forEach(planFor);}
}
function rouse(){let more=true;while(more){more=false;ENEMIES.forEach(e=>{if(!e.dead&&!e.aware&&!e.asleep&&!e.flees&&inView(e)&&ENEMIES.some(a=>alert(a)&&dist(a,e)<=5&&los(a.x,a.y,e.x,e.y))){e.aware=true;more=true;}});}}
function beginFight(surprise,victim){
  if(FIGHT||gameOver)return;
  if(victim&&victim.kneel)surprise=false; // they have been waiting for you
  if(victim)victim.aware=true;
  else if(!ENEMIES.some(alert)){const n=ENEMIES.filter(e=>!e.dead&&inView(e)).sort((a,b)=>dist(a,G)-dist(b,G))[0];if(!n)return;n.aware=true;}
  FIGHT={move:SPEED,action:true,bonus:true,strikes:0,round:1,lost:0};
  AUTO=false;WALK=null;QUEUED=null;rouse();G.turnT={};
  if(surprise){did('ambush');ENEMIES.forEach(e=>{if(alert(e))e.surprised=true;});}
  ENEMIES.forEach(e=>{e.reacted=false;if(alert(e))planFor(e);});relicsReady();
  flashBanner(surprise?'Ambush!':'To arms!',surprise?'#8dffb8':'#e8a05a');
  msg(surprise?'They never saw you coming: your foes lose their first turn.':'You have been noticed. Your move.','warn');
  if(!OPTS.fought){OPTS.fought=true;optsSave();armHintAutoHide();msg('Blue floor is where you can go. Dotted orange is where foes can reach you. Striped tiles are about to be hit.','magic');}
  sfx(surprise?'crit':'bosshorn',{id:'alarm'});refreshView();updateSidebar();
}
function endFight(text){
  if(!FIGHT)return;FIGHT=null;AIM=null;WALK=null;G.hidden=G.disengaged=false;
  ENEMIES.forEach(e=>{if(e.walled)comeOut(e);unveil(e);e.mist=0;e.boulder=false;e.held=false;});powersRest();
  ENEMIES.forEach(e=>{e.plan=null;e.surprised=false;e.guard=0;});
  if(text)msg(text,'loot');refreshView();updateSidebar();
}
// foes who matter: alert, and seen lately
function fightOver(){
  if(!ENEMIES.some(e=>alert(e)&&!e.flees)){endFight('The fight is over.');return true;}
  return false;
}
function spend(kind,quiet){
  if(!FIGHT)return true;
  if(FIGHT[kind]){FIGHT[kind]=false;if(kind==='bonus')did('spare');if(kind==='action'&&G.again>0){G.again--;FIGHT.action=true;}return true;}
  if(!quiet){msg(`No ${kind==='action'?'action':'bonus action'} left this turn. Space ends it.`,'sys');spawnText(G.x,G.y-.5,kind==='action'?'no action':'no bonus action','#a8998a',13);sfx('miss',{id:'refuse'});}
  return false;
}
// after anything you do in a fight: look again, and move on by itself when nothing is left
function settle(){
  busy=false;updateSidebar();
  if(gameOver||G.hp<=0||!FIGHT)return;
  noticeCheck();
  if(fightOver())return;
  refreshView();saveGame();
  if(FIGHT.action||FIGHT.strikes>0||WALK)return;
  const near=ENEMIES.some(e=>alert(e)&&dist(e,G)<=1);
  if(FIGHT.move<=0&&!(FIGHT.bonus&&(near||bonusChoices())))endTurn();
}
const bonusChoices=()=>Object.keys(G.inv).some(n=>G.inv[n]>0&&ITEMS[n]&&ITEMS[n].type==='Potion'&&ITEMS[n].use==='heal'&&G.hp<G.maxHp*.7)||(G.activeFeats||[]).some(f=>BONUS_FEATS.includes(f)&&!featUsed(f))||warReady()||allSpells().some(n=>SPELLS[n].bonus&&!SPELLS[n].tile&&n!=='Healing Word'&&n!=='Shield Spell'&&(SPELLS[n].limit?usesLeft(n)>0:G.slots>=spellCost(n)));
const BONUS_FEATS=['second_wind','rage','cunning_dash'];
function endTurn(){
  if(busy||gameOver||DLG||overlayOpen())return;
  AIM=null;WALK=null;
  if(!FIGHT){waitTurn();return;}
  G.braced=pw('Shield Wall')&&FIGHT.move>=SPEED;TURN_PENDING=true;busy=true;FIGHT.over=true;refreshView();updateSidebar();setTimeout(enemiesAct,60);
}

// ── FOES' PLANS ── chosen as your turn begins, so you can answer them
const PLAN_WORDS={rat:'bites',bat:'swoops',wraith:'drains',vampire:'drains',mimic:'bites',zombie:'claws'};
function cone(from,to,len,half){
  const out=[],a=Math.atan2(to.y-from.y,to.x-from.x);
  for(let y=-len;y<=len;y++)for(let x=-len;x<=len;x++){
    const d=Math.hypot(x,y);if(d<.5||d>len+.3)continue;
    let da=Math.abs(Math.atan2(y,x)-a);if(da>Math.PI)da=Math.PI*2-da;if(da>half+(d<1.6?.25:0))continue;
    const X=from.x+x,Y=from.y+y;if(floorTile(X,Y)&&los(from.x,from.y,X,Y))out.push(K(X,Y));
  }
  return out;
}
function around(t,r){const o=[];within(t.x,t.y,r,(x,y)=>o.push(K(x,y)));return o;}
function planFor(e){
  e.held=false;
  const d=dist(e,G),see=sees(e),r=RAND();
  e.plan={k:'melee'};
  if(e.finalBoss)thieve(e);if(e.shade){e.plan=shadePlan(e);return;}
  if(isDrake(e)){const m=drakePlan(e);if(m){e.plan=m;breathIn(e);return;}}
  {const m=deepPlan(e);if(m){e.plan=m;return;}}
  if(e.risen){e.plan=risenPlan(e)||e.plan;return;}
  if(e.mini){const m=miniPlan(e);if(m)e.plan=m;return;}
  if(e.flees){e.plan={k:'flee'};return;}
  if(e.decoy){e.plan=copyPlan(e);return;}
  if(e.finalBoss){
    const ph=e.hp/e.maxHp>.66?1:e.hp/e.maxHp>.33?2:3;e.planned=(e.planned||0)+1;
    if(see&&e.planned%3===0&&!copies().length)e.plan={k:'storm',el:'necrotic',dmg:ph===3?'7d8':ph===2?'6d8':'5d8',tiles:around(G,2)};
    else e.plan={k:d<=1?'melee':'bolt'};return;
  }
  if(e.breath&&!(e.breathWait>0)&&d<=5&&see&&r<.6&&!breathless(e)){e.plan={k:'breath',el:e.breathType||'fire',dmg:e.breath,tiles:cone(e,G,e.big?6:4,.5)};breathIn(e);return;}
  if(e.id==='ogre'&&d<=2&&r<.45){e.plan={k:'smash',dmg:'3d8+6',tiles:around(G,1)};return;}
  if(e.id==='mindflayer'&&!(e.blastWait>0)&&d<=4&&see&&r<.55){e.plan={k:'blast',el:'force',dmg:'4d8',stun:true,tiles:cone(e,G,4,.55)};return;}
  if(e.id==='goblin'&&d>1&&d<=6&&see&&r<.5){e.plan={k:'shoot'};return;}
  if(e.id==='orc'&&d>4&&r<.7){e.plan={k:'charge'};return;}
  if(e.id==='skeleton'&&d>1&&r<.3){e.plan={k:'guard'};return;}
}
const span=(dice,plus=0)=>{const m=String(dice).match(/^(\d+)d(\d+)([+-]\d+)?$/);if(!m)return[plus,plus];const f=+(m[3]||0)+plus;return[+m[1]+f,m[1]*m[2]+f];};
function planTag(e){const t=planTag0(e);if(e.throat)t[1]+=', throat bare';else if(e.lit)t[1]+=', burning';else if(breathless(e))t[1]+=', too wet to breathe';return t;}
function planTag0(e){ // → [icon, words, colour]
  const own=deepTag(e)||(e.risen&&risenTag(e));if(own)return own;
  if(!canAct(e))return e.surprised?['💤','surprised','#8dffb8']:['💤','helpless','#8dffb8'];
  const p=e.plan||{k:'melee'},hot='#e0533a',warm='#d9a24a',cool='#8fb0d0',[a,b]=span(e.dmg,e.bonusDmg||0),n=`${a}–${b}`;
  if(p.tiles){const [x,y]=span(p.dmg,e.bonusDmg||0);return [{breath:p.el==='frost'?'❄i':p.el==='lightning'?'⚡':p.el==='fire'?'🔥':'💨',smash:'🔨i',dive:'🦇',blast:'🌟',storm:'💀',hurl:'🔨i',lunge:'👻'}[p.k],`${{hurl:'boulder',lunge:'lunges',breath:'breath',smash:'smash',dive:'dive',blast:'mind blast',storm:'soul storm'}[p.k]} ${x}–${y}`,hot];}
  if(p.k==='bomb')return['💣','throws a bomb',hot];
  if(p.k==='hook')return['🪝',`drags you in, ${n}`,hot];
  if(p.k==='flee')return['🏃','flees',warm];
  if(p.k==='guard')return['🛡','guards',cool];
  if(p.k==='shoot'&&e.shade)return['🏹',`shoots ${n}, twice`,hot];
  if(p.k==='shoot')return['🗡',`throws ${n}`,hot];
  if(p.k==='bolt')return['💀',`bolt ${span(boltDice(e),Math.floor((e.bonusDmg||0)/2)).join('–')}`,hot];
  if(VIEW.can.get(e))return[e.lifeSteal?'🩸':e.id==='orc'?'🪓':'⚔',`${PLAN_WORDS[e.id]||(p.k==='charge'?'charges':'hits')} ${n}`,hot];
  return['🚶','closes in',warm];
}
// everything the floor shows, worked out once per change
function refreshView(){
  VIEW={reach:new Map(),danger:new Set(),tele:new Map(),can:new Map()};
  updateCamera();
  if(!FIGHT||gameOver)return;
  if(!FIGHT.over)VIEW.reach=flood(G,FIGHT.move);
  ENEMIES.forEach(e=>{
    if(!alert(e)||!canAct(e))return;
    const p=e.plan||{k:'melee'};
    if(p.tiles){p.tiles.forEach(k=>VIEW.tele.set(k,e));return;}
    if(winding(e)){besideOf(e).forEach(k=>VIEW.tele.set(k,e));return;}
    if(e.aloft||/^(flee|mist|lift|seep|down|vanish|pray|broken)$/.test(p.k)||p.k==='guard'||p.k==='shoot'||p.k==='bolt'||p.k==='bomb'||p.k==='hook')return;
    let hits=false;
    for(const [k] of flood(e,foeSpeed(e))){const [x,y]=XY(k);for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++){if(x+i===G.x&&y+j===G.y)hits=true;if(floorTile(x+i,y+j))VIEW.danger.add(K(x+i,y+j));}}
    VIEW.can.set(e,hits);
  });
  BOMBS.forEach(b=>{if(b.t<=1)for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++)if(floorTile(b.x+i,b.y+j))VIEW.tele.set(K(b.x+i,b.y+j),b);});
  const L=ENEMIES.find(e=>e.finalBoss&&alert(e)&&e.p3);
  if(L)for(let y=-3;y<=3;y++)for(let x=-3;x<=3;x++)if(floorTile(L.x+x,L.y+y))VIEW.danger.add(K(L.x+x,L.y+y));
}

// ── FOES' TURN ──
// ── PACE ── The rules take foes strictly in turn. On screen their walks overlap, and only the blows wait for one another.
const TILE_MS=80;let RUSH=1; // RUSH: the larger the crowd, the brisker each of them is
const lag=e=>Math.max(0,(e.trailEnd||0)-performance.now()); // how far the picture is behind the rules
function trailTo(e,x,y){ // e has just stepped to x,y: let the eye follow, tile by tile
  const now=performance.now(),t0=Math.max(now,e.trailEnd||0);if(!e.trail||!e.trail.length)e.trail=[];
  e.trail.push({x,y,t0,t1:t0+TILE_MS*(.5+RUSH/2)});e.trailEnd=t0+TILE_MS*(.5+RUSH/2);
}
function caughtUp(e,then){ // run `then` once the picture has caught up
  const w=lag(e);if(w<=0){then();return;}setTimeout(()=>{e.trailEnd=0;then();},w);
}
function followTrail(e,now){ // called every frame. True while it is still walking on screen
  if(!e.trail)return false;
  while(e.trail.length&&now>=e.trail[0].t1){const p=e.trail.shift();e.rx=p.x;e.ry=p.y;}
  if(!e.trail.length){e.trail=null;return false;}
  const p=e.trail[0];if(now>=p.t0){if(p.fx===undefined){p.fx=e.rx;p.fy=e.ry;}const k=(now-p.t0)/(p.t1-p.t0);e.rx=p.fx+(p.x-p.fx)*k;e.ry=p.fy+(p.y-p.fy)*k;}
  return true;
}
function enemiesAct(){
  if(gameOver)return;
  if(DLG||overlayOpen()){setTimeout(enemiesAct,150);return;} // the dungeon waits for drama, and for level-up choices
  busy=true;petAct();
  const line=[...ENEMIES],crowd=line.filter(e=>alert(e)&&inView(e)).length;let i=0;RUSH=Math.max(.5,Math.min(1,1.25-crowd*.125));
  const step=()=>{
    if(gameOver)return;
    if(DLG||overlayOpen()){setTimeout(step,150);return;}
    if(i>=line.length||G.hp<=0){ // the last of them reach their places, then it is your turn
      const last=line.reduce((a,e)=>e.dead||lag(e)<=lag(a)?a:e,{});if(lag(last)>0){caughtUp(last,()=>{line.forEach(e=>{e.trailEnd=0;});step();});return;}
      line.forEach(e=>{e.trailEnd=0;});busy=false;startPlayerTurn();return;}
    const e=line[i++];
    if(e.dead||e.hp<=0||!ENEMIES.includes(e)){step();return;}
    foeTurn(e,step);
  };
  step();
}
function foeTurn(e,cb){
  if(deepTick(e)){cb();return;}
  if(powerTick(e)){cb();return;}
  if(SURF[K(e.x,e.y)]){footing(e,false);if(e.dead){cb();return;}}
  if(e.scorched){e.scorched=false;if(e.regen&&inView(e))spawnText(e.x,e.y,'cannot heal','#e67e22',13);}
  else if(e.regen&&!e.lit&&e.hp<e.maxHp){e.hp=Math.min(e.maxHp,e.hp+e.regen);if(inView(e))spawnText(e.x,e.y,`+${e.regen}`,'#2ecc71',13);}
  if(e.breathWait>0)e.breathWait--;if(e.blastWait>0)e.blastWait--;
  if(e.asleep){if(!e.kneel&&--e.sleepTurns<=0)e.asleep=false;cb();return;}
  if(e.stunnedT>0){e.stunnedT--;cb();return;}
  if(e.justSummoned){e.justSummoned=false;cb();return;}
  if(e.surprised){e.surprised=false;cb();return;}
  if(bossTick(e)){cb();return;}
  e.guard=0;
  if(e.flees&&(e.aware||inView(e))){fleeTurn(e,cb);return;}
  if(e.decoy){copyAct(e,cb);return;}
  if(!FIGHT&&e.hunter){stalk(e,cb);return;}
  if(!FIGHT||!e.aware){if(RAND()<(inView(e)?.25:.4))enemyWander(e);cb();return;}
  const p=e.plan||{k:'melee'};e.plan=null;
  if(shadeAct(e,p,cb)||deepAct(e,p,cb)||(e.risen&&risenAct(e,p,cb)))return;
  if(BOMBS.length&&dodgeBlast(e,cb))return;
  if(e.aloft){drakeAct(e,p.tiles?p:drakePlan(e)||{k:'dive',dmg:'3d10+8',tiles:around(G,1)},cb);return;}
  if(p.tiles){areaAttack(e,p,cb);return;}
  if(e.mini&&miniAct(e,p,cb))return;
  if(e.finalBoss){lichAct(e,()=>{ // from his second phase he strikes again before your turn
    if(e.p2&&!e.dead&&G.hp>0&&!gameOver&&dist(e,G)<=8&&los(e.x,e.y,G.x,G.y))setTimeout(()=>lichBolt(e,cb,'2d8'),220);else cb();});return;}
  let speed=foeSpeed({...e,plan:p});if(e.prone){e.prone=false;speed=Math.floor(speed/2);if(inView(e))spawnText(e.x,e.y,'gets up','#bfe6ff',12);}
  if(p.k==='guard'){e.guard=4;if(inView(e)){msg(`The ${e.name} raises its guard (+4 AC).`,'sys');spawnText(e.x,e.y,'guard','#8fb0d0',14);}moveFoe(e,2,cb);return;}
  if(p.k==='shoot'&&dist(e,G)>1&&dist(e,G)<=7&&los(e.x,e.y,G.x,G.y)){fireProjectile(e,{x:G.x,y:G.y},'#d7d0c0',()=>enemyAttack(e,cb,true));return;}
  // a standing wolf in reach draws some attacks away from you
  if(PET&&!PET.downed&&dist(e,PET)<=1&&(dist(e,G)>1||RAND()<.4)){enemyAttackPet(e,cb);return;}
  const strike=()=>{if(e.dead||e.prone||G.hp<=0){cb();return;}if(dist(e,G)<=1)enemyAttack(e,cb);else if(PET&&!PET.downed&&dist(e,PET)<=1)enemyAttackPet(e,cb);else cb();};
  if(dist(e,G)<=1)strike();else moveFoe(e,speed,strike);
}
// the wolf goes first: it runs down the nearest foe in a fight, and heels otherwise
function petAct(){petTurn();if(capped('beastmaster')&&FIGHT)petTurn();}
function petTurn(){
  if(!PET||PET.downed)return;
  const near=()=>ENEMIES.filter(e=>!e.dead&&!e.decoy&&!gone(e)&&inView(e)&&(e.aware||e.flees)).sort((a,b)=>dist(a,PET)-dist(b,PET))[0];
  const t=FIGHT&&near(),goal=t&&dist(t,PET)<=8?t:G;
  if(dist(goal,PET)>1){const D=flood(PET,60),k=besideTile(D,goal);if(k)for(const [x,y] of routeTo(D,k).slice(0,FIGHT?6:2)){if(surfAt(x,y)==='fire'||enemyAt(x,y))break;PET.x=x;PET.y=y;}}
  const e=near();if(!FIGHT||!e||dist(e,PET)>1)return;
  const a=rnd(20),b=e.prone?Math.max(a,rnd(20)):a;
  if(b!==1&&(b===20||b+PET.atk>=foeAC(e))){let d=roll(PET.dmg);if(b===20)d+=roll(PET.dmg);msg(`${PET.name} savages the ${e.name} for ${d}!`,'hit');hear('wolf-attack',PET);hear('bite',e,{wait:.1});damageEnemy(e,d,'physical');}
  else msg(`${PET.name} snaps at the ${e.name} and misses.`,'sys'),hear('wolf-attack',PET);
}
// walk a foe toward you, tile by tile
function moveFoe(e,speed,cb,goal=G){
  const D=flood(e,60),k=besideTile(D,goal);
  let path=k?routeTo(D,k):[];
  if(!path.length){ // blocked in: at least shuffle closer
    let best=null,bd=mdist(e,goal);const S=flood(e,speed);for(const [q] of S){const [x,y]=XY(q),m=Math.abs(x-goal.x)+Math.abs(y-goal.y);if(m<bd){bd=m;best=q;}}
    if(best)path=routeTo(S,best);
  }
  let left=speed;
  const go=()=>{
   for(;;){
    if(!path.length||e.dead||gameOver){cb();return;}
    const [x,y]=path[0],door=doorClosedAt(x,y),c=(surfAt(x,y)==='oil'&&!floats(e)?2:1)+(door?1:0);
    if(c>left||enemyAt(x,y)||(x===G.x&&y===G.y)){cb();return;}
    // something will happen on that tile: be seen to get there first
    if((door||trapAt(x,y)||(surfAt(x,y)&&surfAt(x,y)!=='water'&&!floats(e)))&&lag(e)>0){caughtUp(e,go);return;}
    left-=c;path.shift();
    if(door){door.open=true;if(VIS[y]&&VIS[y][x]||dist(e,G)<=8){sfx('door',{at:door});msg('A door bursts open!','warn');VIS=computeFOV(G.x,G.y);}}
    const was=inView(e);e.x=x;e.y=y;if(was||inView(e))trailTo(e,x,y);enemyTrapCheck(e);
    if(!e.dead&&footing(e,true))left=0;
   }
  };
  go();
}
function fleeTurn(e,cb){
  if(e.escapeT===undefined){e.escapeT=6;e.aware=true;msg('A Treasure Goblin! Catch it before it escapes!','warn');sfx('gold',{at:e});say(e,'notice');cb();return;}
  if(--e.escapeT<=0){if(inView(e))msg('The Treasure Goblin vanishes in a puff of gold dust!','warn');spawnParticle(e.x,e.y,'#f0d472',22,2.2);e.dead=true;ENEMIES=ENEMIES.filter(q=>q!==e);cb();return;}
  const D=flood(e,FIGHT?4:2);let best=null,bd=dist(e,G);for(const [k] of D){const [x,y]=XY(k),d=dist({x,y},G);if(d>bd||(d===bd&&RAND()<.2)){bd=d;best=k;}}
  if(best){[e.x,e.y]=XY(best);}cb();
}
// an attack on tiles, not on people: anyone standing there takes it
function areaAttack(e,p,cb){
  const S=new Set(p.tiles),col=ELEM_COL[p.el]||'#c8a070',word=p.word||{breath:`breathes ${p.el}`,smash:'brings its club down',dive:'falls out of the sky',blast:'lashes out with its mind',hurl:'hurls the boulder',lunge:'bursts from the wall',storm:'calls down a storm of souls',sweep:'swings at everything around it',ambush:'strikes out of the dark',volley:'looses a volley',blaze:'calls down fire'}[p.k];
  if(p.k==='breath')e.breathWait=3;if(p.k==='blast')e.blastWait=3;
  if(p.k==='smash'){e.lunge={dx:Math.sign(G.x-e.x),dy:Math.sign(G.y-e.y),t:1};}
  msg(`The ${e.name} ${word}!`.replace("The Vol'","Vol'"),'warn');sfx(p.k==='smash'||p.k==='hurl'?'hit':p.el==='fire'?'fire':'spell',areaSound(e,p));shake=Math.max(shake,9);
  let n=0;S.forEach(k=>{const [x,y]=XY(k);if(n++<26)spawnParticle(x,y,col,5,1.5);});
  const c=XY(p.tiles[p.tiles.length>>1]);flash(c[0],c[1],col,6,1.2);
  const base=roll(p.dmg)+(e.bonusDmg||0);
  [...ENEMIES].forEach(o=>{if(o!==e&&!o.dead&&S.has(K(o.x,o.y))){msg(`The ${o.name} is caught in it!`,'loot');damageEnemy(o,Math.floor(base*.7),p.el||'physical');}});
  if(S.has(K(G.x,G.y))&&G.hp>0){
    LAST_HIT=`the ${e.name}'s ${p.hit||{breath:p.el+' breath',smash:'smash',dive:'dive',blast:'mind blast',storm:'soul storm',hurl:'boulder',lunge:'lunge',sweep:'sweep',ambush:'ambush',volley:'volley',blaze:'fire'}[p.k]}`.replace("the Vol'","Vol'");
    const saved=rollSavePlayer(p.k==='blast'||p.k==='storm'?'con':'dex',10+(e.save.con||3));
    let d=p.k==='smash'||p.k==='breath'||p.k==='dive'||p.k==='hurl'||p.k==='lunge'?saveForHalf(base,saved):saved?Math.floor(base/2):base;
    if(p.el)d=ward(d);
    if(p.el==='fire')d=fireproof()?0:G.fireResist?Math.floor(d/2):d;if(G.raging&&/^(smash|hurl|lunge|sweep|ambush|volley)$/.test(p.k))d=Math.floor(d/2);
    if(d>0){d=soften(d,e);if(/^(breath|blast|storm|blaze)$/.test(p.k))d=mirror(e,d,base);damagePlayer(d);}else spawnText(G.x,G.y,'evaded','#5dade2',16);
    if(p.stun&&!saved&&G.hp>0){G.stunnedT=1;addCond('Stunned','#9b59b6');}
  }else spawnText(G.x,G.y-.4,'dodged','#8dffb8',16);
  if(p.k==='breath'&&isDrake(e)){
    e.throat=true;if(!e.aloft&&inView(e)){spawnText(e.x,e.y-1,'throat bare','#ffd36b',17);learn('throat');}
    if(p.el==='lightning'&&!e.aloft&&surfAt(e.x,e.y)==='water'){msg(`The ${e.name} cooks itself in the water!`,'loot');learn('water');damageEnemy(e,roll('5d8'),'physical');}
  }
  const el={fire:'fire',frost:'frost',lightning:'lightning'}[p.el];
  if(el){const done=new Set();S.forEach(k=>{const [x,y]=XY(k);if(el==='lightning'){if(done.size)return;if(surfAt(x,y)==='water'){done.add(1);elementAt(x,y,el);}}else elementAt(x,y,el,0,el==='frost'&&RAND()<.6);});}
  sendBack();setTimeout(cb,320*RUSH);
}
// what happens as a new turn of yours begins (called by startPlayerTurn)
function fightRound(){
  fadeSurfaces();tickPuzzles();if(G.hp<=0)return;
  if(SURF[K(G.x,G.y)]&&surfAt(G.x,G.y)==='fire'){footing(G,false);if(G.hp<=0)return;}
  if(!FIGHT){noticeCheck();return;}
  Object.assign(FIGHT,{move:SPEED,action:true,bonus:true,strikes:0,over:false,ghost:false});FIGHT.round++;powerRound();stepOut();
  G.hidden=G.disengaged=false;
  noticeCheck();
  callPack();
  FIGHT.lost=ENEMIES.some(e=>alert(e)&&sees(e))?0:FIGHT.lost+1;
  if(fightOver())return;
  if(FIGHT.lost>=3){ENEMIES.forEach(e=>e.aware=false);endFight('You have slipped away. They lose your trail.');return;}
  ENEMIES.forEach(e=>{e.reacted=false;if(alert(e))planFor(e);});
  refreshView();
}

// ── YOUR SIDE ──
const advantageOn=(e,melee)=>!!((melee&&G.reckless)||e.guided||e.prone||e.asleep||!e.aware||e.surprised||e.throat||e.stunnedT>0||e.downT>0||G.hidden||edge(e,melee));
const wolfFlanks=e=>!!(PET&&!PET.downed&&dist(PET,e)<=1);
// Before a strike: start the fight if need be and pay for it. Returns how many extra strikes follow, or -1.
function readyStrike(e){
  const extra=hasFeat('extra_attack')?1:0;
  if(!FIGHT){const unseen=!e.aware;beginFight(unseen,e);}
  else if(!e.aware){e.aware=true;e.ambushed=true;planFor(e);}
  else e.ambushed=false;
  if(FIGHT.strikes>0){const n=FIGHT.strikes-1;FIGHT.strikes=0;return n;}
  if(!FIGHT.action&&warReady()){FIGHT.bonus=false;FIGHT.war=false;G.warNow=true;return 0;}
  return spend('action')?extra+moreSwings():-1;
}
// stepping out of a foe's reach invites a blow. Runs `then` if you are still able to go.
function provoke(nx,ny,then){
  const L=G.disengaged||ghosting()||pw('Slippery')?[]:ENEMIES.filter(e=>alert(e)&&canAct(e)&&!e.prone&&!e.aloft&&!gone(e)&&!readied(e)&&!e.reacted&&dist(e,G)<=1&&dist(e,{x:nx,y:ny})>1);
  if(!L.length){then();return;}
  did('leave');
  busy=true;
  const next=()=>{const e=L.shift();if(G.hp<=0||gameOver){busy=false;return;}if(!e){busy=false;then();return;}e.reacted=true;msg(`The ${e.name} lashes out as you turn away.`,'warn');enemyAttack(e,next);};
  next();
}
const stepCost=(x,y)=>surfAt(x,y)==='oil'?2:1;
function walkTick(){ // one step of a planned walk
  if(!WALK)return;
  const w=WALK;
  if(!w.path.length){WALK=null;standClear();if(w.then)w.then();else if(FIGHT)settle();return;}
  const [x,y]=w.path[0],hp=G.hp,ox=G.x,oy=G.y,foes=foesInSight(),f=FIGHT;
  if((enemyAt(x,y)&&!(ghosting()&&w.path.length>1))||Math.abs(x-G.x)+Math.abs(y-G.y)!==1){WALK=null;standClear();return;}
  w.path.shift();tryMove(x-G.x,y-G.y);
  if(WALK===w&&((G.x===ox&&G.y===oy&&!busy)||(!f&&(FIGHT||(!foes&&foesInSight())))||G.hp<hp)){WALK=null;standClear();}
}

// ── AIMING ── one description of "what would a click here do", used for the preview, the click and the keyboard
function setAim(a){AIM=AIM&&a&&AIM.name===a.name&&AIM.kind===a.kind?null:a;TAPPED=null;KEYFOE=null;updateSidebar();}
let TAPPED=null,KEYFOE=null,POINT=null;
const aimSpell=()=>AIM&&(AIM.kind==='spell'?AIM.name:AIM.kind==='item'?ITEMS[AIM.name].spell:null);
const aimRange=()=>{const s=aimSpell();return s?SPELLS[s].range:AIM&&AIM.kind==='item'?6:AIM&&AIM.kind==='shove'?1:G.weapon.ranged?G.weapon.range||8:1;};
const aimRadius=()=>{const s=aimSpell();return s?reachOf(SPELLS[s]):AIM&&AIM.kind==='item'?1:0;};
function chance(bonus,ac,adv,critAt=20){const p=n=>Math.max(.05,Math.min(.95,n));let h=p((21-(ac-bonus))/20);if(G.blessTurns>0)h=p(h+.125);if(adv)h=1-(1-h)*(1-h);return Math.round(h*100);}
const addSpan=(a,b)=>[a[0]+b[0],a[1]+b[1]];
function weaponSpan(e,melee){
  const w=G.weapon;let s=span(w.dmg,wMod(w)+(G.weaponAtk||0)+(G.featBrute?2:0)+(G.giantTurns>0?4:0)+(melee&&G.raging?(G.level>=9?3:2):0));
  if(w.bonus)s=addSpan(s,span(w.bonus));if(e.marked)s=addSpan(s,[1,6]);
  if(hasFeat('colossus_slayer')&&e.hp<e.maxHp)s=addSpan(s,[1,8]);if(melee&&hasFeat('improved_smite'))s=addSpan(s,[1,8]);
  if(melee&&hasFeat('divine_smite')&&G.slots>0)s=addSpan(s,span(smiteDice()));s=addSpan(s,powerSpan(e));
  if(melee&&hasFeat('sneak_attack')&&(advantageOn(e,true)||wolfFlanks(e))){const n=Math.ceil(classLevel('rogue')/2)||1;s=addSpan(s,[n,n*6]);}
  return s.map(v=>opened(e,Math.max(1,v)));
}
const weaponBonus=()=>wMod()+profBonus(G.level)+(G.weaponAtk||0)+setBonuses().atk;
// → null, or {id, kind, foe?, tile, path, pct?, dmg?, notes[], ok, why?, go()}
// casters reach for a cantrip unless told otherwise
function casterDefault(foe){
  if(foe&&FIGHT&&!FIGHT.action&&warReady()&&dist(foe,G)<=1)return null; // the mace comes next
  const n={wizard:'Fire Bolt',cleric:foe&&foe.resist==='radiant'?'Toll the Dead':'Sacred Flame'}[G.cls.id];
  return n&&G.spells&&G.spells.includes(n)?{kind:'spell',name:n}:null;
}
function intentAt(x,y,foe){
  foe=foe||enemyAt(x,y);
  const was=AIM,use=AIM?(AIM.kind==='weapon'?null:AIM):foe&&inView(foe)?casterDefault(foe):(decorAt(x,y)||{}).jar&&dist({x,y},G)>1?casterDefault():null;
  AIM=use;const I=findIntent(x,y,foe);AIM=was;
  if(I){const go=I.go;I.using=I.using||(use&&use.name);if(foe&&inView(foe))deepNotes(I,foe);I.id+=use?use.name:'';I.go=()=>{if(I.kind!=='attack'&&I.kind!=='move')AIM=use;go();};}
  return I;
}
function findIntent(x,y,foe){
  if(busy||DLG||gameOver||x<0||y<0||x>=MW||y>=MH)return null;
  foe=foe||enemyAt(x,y);if(foe&&(!inView(foe)||foe.dead))foe=null;
  const t=foe||{x,y},prop=decorAt(t.x,t.y),far=aimRange(),rad=aimRadius(),sp=aimSpell(),barrel=prop&&(prop.type==='oilbarrel'||prop.jar)&&inView(prop);
  const I={id:(AIM?AIM.kind+AIM.name:'w')+K(t.x,t.y),foe,tile:t,path:[],notes:[],ok:true};
  if(AIM&&AIM.kind==='tool')return toolIntent(t,foe,I);
  // ranged things: spells, scrolls, flasks, bows
  if((AIM&&AIM.kind!=='shove')||(!AIM&&G.weapon.ranged&&foe&&(dist(foe,G)>1))||(barrel&&!AIM&&G.weapon.ranged&&dist(prop,G)>1)){
    const place=sp&&SPELLS[sp].tile;
    if(!foe&&!barrel&&!rad&&!place)return AIM?null:moveIntent(t,I);
    if((rad||place)&&!foe&&(!floorTile(t.x,t.y)||!EXPLORED[t.y][t.x]))return null;
    I.kind=AIM?AIM.kind:'shoot';I.radius=rad;
    if(sp&&AIM.kind==='spell'&&SPELLS[sp].limit&&usesLeft(sp)<=0){I.ok=false;I.why='It needs a rest';}
    else if(place==='open'&&landing(t)){I.ok=false;I.why=landing(t);}
    else if(FIGHT&&((sp&&SPELLS[sp].bonus)||(AIM&&AIM.kind==='item'&&ITEMS[AIM.name].use==='throw'&&flaskCost()==='bonus'))){if(!FIGHT.bonus){I.ok=false;I.why='No bonus action left';}}
    else if(FIGHT&&!FIGHT.action&&!(I.kind==='shoot'&&FIGHT.strikes>0)&&!(sp&&SPELLS[sp].bonus)){I.ok=false;I.why='No action left';}
    if(!I.ok);else if(dist(t,G)>far){I.ok=false;I.why='Out of range';}
    else if(!los(G.x,G.y,t.x,t.y)){I.ok=false;I.why='No clear shot';}
    if(foe&&sp)spellForecast(I,sp,foe);
    if(foe&&I.kind==='shoot'){I.pct=chance(weaponBonus(),foeAC(foe),advantageOn(foe,false),critOn());I.dmg=weaponSpan(foe,false);if(hasFeat('extra_attack'))I.notes.push('Two arrows.');}
    if(rad){const hit=ENEMIES.filter(e=>!e.dead&&inView(e)&&dist(e,t)<=rad);if(hit.length)I.notes.push(`Catches ${hit.length} foe${hit.length>1?'s':''}.`);if(!(sp&&/^(Fireball|Flame Strike|Rain of Arrows)$/.test(sp))&&dist(G,t)<=rad)I.notes.push('Catches you too!');}
    if(foe)bossNotes(I,foe,'');
    if(barrel&&prop.jar)I.notes.push('The jar will break.');else if(barrel)I.notes.push((sp&&SPELLS[sp].vfx==='fire')||(AIM&&ITEMS[AIM.name]&&ITEMS[AIM.name].el==='fire')?'The barrel will explode.':'The barrel will spill oil.');
    surfaceNote(I,t,sp);
    I.go=()=>fireAt(t,foe,barrel?prop:null);
    return I;
  }
  if(AIM&&AIM.kind==='shove'){
    const br=prop&&prop.type==='brazier';if(!foe&&!br)return null;I.kind='shove';
    if(FIGHT&&!FIGHT.bonus){I.ok=false;I.why='No bonus action left';}else if(dist(t,G)>1||(t.x!==G.x&&t.y!==G.y)){I.ok=false;I.why='Stand beside it, not at a corner';}
    else if(foe&&(foe.big||foe.boss)&&!(onPath('titan')&&foe.id!=='lich'&&!foe.aloft)){I.ok=false;I.why='Too big to budge';}
    if(foe)I.notes.push(shoveNote(foe));else I.notes.push('Spills burning coals.');
    I.go=()=>{setAim(null);tryShove(Math.sign(t.x-G.x),Math.sign(t.y-G.y));};return I;
  }
  if(foe){ // walk up and strike
    I.kind='attack';
    if(dist(foe,G)>1){const D=FIGHT?VIEW.reach:flood(G,60,{known:true}),k=besideTile(D,foe);if(k)I.path=routeTo(D,k);else if(FIGHT&&onPath('vengeance')&&FIGHT.action&&!pTurn().charged&&chargePath(foe)){I.path=chargePath(foe);I.charge=true;I.notes.push('You charge. No free hits.');}else{I.ok=false;I.why=FIGHT?'Too far to reach this turn':'No way there';}}
    if(FIGHT&&!canStrike()){I.ok=false;I.why='No action left';}
    I.pct=chance(weaponBonus(),foeAC(foe),advantageOn(foe,true),critOn());I.dmg=weaponSpan(foe,true);
    if(hasFeat('extra_attack')&&!(FIGHT&&FIGHT.strikes))I.notes.push('Two strikes.');
    if(!foe.aware)I.notes.push('It has not seen you.');bossNotes(I,foe,'');
    if(foe.aloft){I.ok=false;I.why='It is in the air, out of reach';}
    if(FIGHT&&I.path.length){const [a,b]=I.path[I.path.length-1],n=ENEMIES.filter(e=>e!==foe&&alert(e)&&canAct(e)&&dist(e,{x:a,y:b})<=1).length;if(n)I.warn=`Leaves you beside ${n+1} foes.`;pathWarnings(I);}
    I.go=()=>{const hit=()=>{if(!foe.dead&&dist(foe,G)<=1)tryMove(foe.x-G.x,foe.y-G.y);else if(FIGHT)settle();};if(I.charge){Object.assign(pTurn(),{charged:true,charge:true});FIGHT.move+=7;G.disengaged=true;}if(I.path.length){WALK={path:[...I.path],then:hit};walkTick();}else hit();};
    return I;
  }
  return moveIntent(t,I);
}
const chargePath=foe=>{const D=flood(G,FIGHT.move+7),k=besideTile(D,foe);return k?routeTo(D,k):null;};
function moveIntent(t,I){
  if(t.x===G.x&&t.y===G.y)return null;
  I.kind='move';
  const thing=(decorAt(t.x,t.y)||{}).interact||doorClosedAt(t.x,t.y)||(MAP[t.y][t.x]===T.WALL&&SECRETS.some(s=>s.x===t.x&&s.y===t.y&&s.revealed&&!s.open))||TRAPS.some(q=>q.x===t.x&&q.y===t.y&&q.revealed&&!q.disarmed);
  if(!EXPLORED[t.y][t.x]||(!thing&&!passable(t.x,t.y)))return null;
  const D=FIGHT?VIEW.reach:flood(G,80,{known:true});
  if(thing){ // go beside it, then use it
    let k=null,bc=1e9;for(const [a,b] of N4){const q=K(t.x+a,t.y+b),v=D.get(q);if(v&&v.c<bc){bc=v.c;k=q;}}
    if(!k){I.ok=false;I.why='Too far to reach this turn';return FIGHT?I:null;}
    I.path=routeTo(D,k);const use=()=>{const tr=TRAPS.find(q=>q.x===t.x&&q.y===t.y&&q.revealed&&!q.disarmed);if(tr)disarmTrap(tr);else tryMove(t.x-G.x,t.y-G.y);};
    if((decorAt(t.x,t.y)||{}).type==='block'&&I.path.length){I.go=()=>{WALK={path:[...I.path]};walkTick();};return I;} // walk up to a block; push it deliberately
    I.go=()=>{if(I.path.length){WALK={path:[...I.path],then:use};walkTick();}else use();};return I;
  }
  if(!D.has(K(t.x,t.y))){if(!FIGHT)return null;I.ok=false;I.why='Too far to reach this turn';return I;}
  I.path=routeTo(D,K(t.x,t.y));if(FIGHT)pathWarnings(I);
  I.go=()=>{WALK={path:[...I.path]};walkTick();};return I;
}
function pathWarnings(I){
  let x=G.x,y=G.y,n=0;const hit=new Set();
  if(!G.disengaged&&!ghosting()&&!pw('Slippery'))for(const [a,b] of I.path){ENEMIES.forEach(e=>{if(alert(e)&&canAct(e)&&!e.prone&&!gone(e)&&!readied(e)&&!e.reacted&&dist(e,{x,y})<=1&&dist(e,{x:a,y:b})>1&&!hit.has(e)){hit.add(e);n++;}});x=a;y=b;}
  if(n)I.warn=`${n===1?'A foe gets':n+' foes get'} a free hit as you leave.`;
  if(!fireproof()&&I.path.some(([a,b])=>surfAt(a,b)==='fire'))I.warn='Your path runs through fire.';
  const end=I.path.length?K(...I.path[I.path.length-1]):K(G.x,G.y);
  if(VIEW.tele.has(end))I.warn='That tile is about to be hit.';
}
function spellForecast(I,sp,e){
  const c=G,S=SPELLS[sp],at=mod(c.stats[c.sAbil])+profBonus(c.level),pw=spellPower(),save=(ab)=>Math.round(100*(1-Math.max(.05,Math.min(.95,(21-(spellDC(c)-((e.save||{})[ab]||0)))/20))));
  const F={'Fire Bolt':['a',cantrip('2d10')],'Guiding Bolt':['a',grow('4d6',3)],'Frost Bolt':['a','3d8'],'Lightning Bolt':['a','3d8'],'Acid Bolt':['a','3d8'],'Sacred Flame':['dex',cantrip('2d8')],'Toll the Dead':['con',cantrip('1d12')],'Poison Spray':['con','3d8'],Fireball:['half',grow('7d6',4)]}[sp];
  if(sp==='Magic Missile'){const n=3+Math.floor(c.level/3);I.pct=100;I.dmg=[n*2+pw,n*5+pw];}
  else if(sp==='Sleep'){I.notes.push(e.undead?'The undead do not sleep.':`Works if it has 5–40 HP or less left (it has ${e.hp}).`);}
  else if(F){I.pct=F[0]==='a'?chance(at,foeAC(e),advantageOn(e,false)):F[0]==='half'?100:save(F[0]);I.dmg=span(F[1],pw).map(v=>opened(e,v));if(F[0]==='half')I.notes.push('Half damage if it dodges.');}
  else I.notes.push(S.desc);
  const type={'Fire Bolt':'fire',Fireball:'fire','Frost Bolt':'frost','Lightning Bolt':'lightning','Acid Bolt':'acid','Poison Spray':'poison','Sacred Flame':'radiant','Guiding Bolt':'radiant'}[sp];
  if(type&&e.resist===type)I.warn='It resists this.';else if(type&&e.vuln===type)I.notes.push('Weak to this!');
}
function surfaceNote(I,t,sp){const v=sp?SPELLS[sp].vfx:AIM&&ITEMS[AIM.name]&&ITEMS[AIM.name].el,s=surfAt(t.x,t.y);
  if(v==='fire'&&s==='oil')I.notes.push('The oil will catch fire.');if(v==='lightning'&&s==='water')I.notes.push('The water will carry it.');if(v==='frost'&&s==='water')I.notes.push('The water will freeze.');}
function shoveNote(e){
  const far=(1+(mod(G.stats.str)>=3?1:0))*(onPath('titan')?2:1),dx=Math.sign(e.x-G.x),dy=Math.sign(e.y-G.y);let x=e.x,y=e.y;
  for(let i=0;i<far;i++){if(!passable(x+dx,y+dy)||enemyAt(x+dx,y+dy)){if(pitAt(x+dx,y+dy))return 'Into the pit!';return 'Slams it for damage.';}x+=dx;y+=dy;const s=surfAt(x,y);if(s==='fire')return 'Into the fire!';if(s==='ice')return 'Onto the ice.';if(TRAPS.some(t=>t.x===x&&t.y===y&&!t.disarmed&&t.revealed))return 'Into the trap!';}
  return `Pushes it back ${far} tile${far>1?'s':''}.`;
}
// loose whatever is aimed
function fireAt(t,foe,barrel){
  const a=AIM;AIM=null;TAPPED=null;KEYFOE=null;
  if(!a){if(foe){rangedAttack(foe);return;}
    if(FIGHT&&!spend('action'))return;fireProjectile(G,t,'#d7d0c0',()=>{barrel.jar?breakJar(barrel):spillBarrel(barrel);endPlayerTurn();});return;}
  if(a.kind==='spell')castSpell(a.name,foe||t);else throwItem(a.name,foe||t);
}
function throwItem(name,t){
  const it=ITEMS[name];if(!it||!(G.inv[name]>0))return;
  if(it.use==='scroll'&&!SPELLS[it.spell].aoe&&!t.hp&&!decorAt(t.x,t.y))return;
  if(!FIGHT){const w=enemyAt(t.x,t.y)||ENEMIES.find(e=>!e.dead&&inView(e)&&dist(e,t)<=2);if(w)beginFight(!w.aware,w);}
  if(!spend(it.use==='throw'?flaskCost():'action'))return;
  G.inv[name]--;busy=true;
  if(it.use==='scroll'){
    const sp=SPELLS[it.spell];msg(`You read the ${name}!`,'magic');sfx(sp.vfx==='fire'?'fire':'spell',castSound(it.spell,sp));hear('page');
    fireProjectile(G,t,sp.col,()=>{landSpell(it.spell,sp,t);updateSidebar();endPlayerTurn();});return;
  }
  did('flask');sfx('miss',{id:'swing-light'});msg(`${G.name} throws a ${name.toLowerCase()}.`,'loot');
  fireProjectile(G,t,it.col,()=>{
    sfx('hit',{id:'glass',at:t});if(it.el!=='oil')hear((elementOf(it.el)||'acid')+'-hit',t);else hear('splash',t);spawnParticle(t.x,t.y,it.col,16,2);
    if(it.el==='oil')within(t.x,t.y,1,(x,y)=>{pour(x,y,'oil');const d=decorAt(x,y);if(d&&d.type==='brazier')elementAt(x,y,'fire',1);});
    else{
      const dmg=(roll(it.dmg)+Math.floor(G.level/2))*flaskX();
      ENEMIES.filter(e=>!e.dead&&dist(e,t)<=1).forEach(e=>damageEnemy(e,dmg,it.el));
      if(dist(G,t)<=1&&!(it.el==='fire'&&fireproof())){LAST_HIT='your own flask';damagePlayer(Math.ceil(dmg/2));}
      elementAt(t.x,t.y,it.el,1,true);DECOR.filter(d=>d.jar&&dist(d,t)<=1).forEach(breakJar);
    }
    updateSidebar();endPlayerTurn();
  });
}
// a spell arrives: its own effect, then whatever it does to the floor
function landSpell(name,sp,t){
  landSound(name,sp,t);
  const barrel=decorAt(t.x,t.y);
  if(t.hp!==undefined||sp.aoe||sp.tile){if(!(t.dead))sp.cast(G,t);}
  const el={fire:'fire',frost:'frost',lightning:'lightning'}[sp.vfx];
  if(el)elementAt(t.x,t.y,el,reachOf(sp),el==='frost');
  else if(barrel&&barrel.type==='oilbarrel')spillBarrel(barrel);
  if(barrel&&barrel.jar)breakJar(barrel);
}
// an overturned brazier throws its coals across the floor
function toppleBrazier(d,dx,dy){
  DECOR=DECOR.filter(q=>q!==d);sfx('hit',{id:'smash',at:d});hear('ignite',d,{wait:.1});shake=Math.max(shake,5);msg('The brazier crashes over. Burning coals scatter!','loot');
  [[1,0],[2,0],[2,1],[2,-1],[3,0]].forEach(([f,s])=>{const x=G.x+dx*(f)+(dx?0:s),y=G.y+dy*(f)+(dy?0:s);if(floorTile(x,y)){spawnParticle(x,y,'#ff8a2e',6,1.6);const e=enemyAt(x,y);pour(x,y,'fire',4);elementAt(x,y,'fire');if(e&&!e.dead){e.aware=true;damageEnemy(e,hurtBySurface()+roll('1d6'),'fire');}}});
}
