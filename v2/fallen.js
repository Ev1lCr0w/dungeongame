"use strict";
// ═══════════════════════════════════════════════════════════════
//  FALLEN — heroes who died, and wait where they fell for the next one
// ═══════════════════════════════════════════════════════════════
const FALLEN_KEY='dreadlich_v2_fallen'; // {floor: who waits there}
const WORN_LOOK=['weapon','shield','armor','helm','cloak','boots'];

// ── WHO IS DOWN THERE ──
function whole(f){ // a record that can be stood up and fought
  return !!(f&&f.id&&typeof f.name==='string'&&f.name&&f.look&&WORN_LOOK.every(s=>!f.look[s]||typeof f.look[s]==='string')&&RACES.some(r=>r.id===f.race)&&CLASS_BY_ID[f.cls]&&Array.isArray(f.prizes)&&f.items&&f.prizes.every(n=>ITEMS[n]||(f.items[n]&&f.items[n].slot)));
}
function fallenAll(){
  try{const d=JSON.parse(localStorage.getItem(FALLEN_KEY)||'{}'),out={};for(let n=1;n<=9;n++)if(d&&whole(d[n]))out[n]=d[n];return out;}catch(e){return {};}
}
const fallenOn=floor=>fallenAll()[floor]||null;
function keepFallen(all){try{localStorage.setItem(FALLEN_KEY,JSON.stringify(all));return true;}catch(e){return false;}}
function stillThere(){ // time turned back: whoever stands here again is on the list again
  const e=ENEMIES.find(q=>q.risen&&!q.dead),n=Math.min(9,G.floor),all=fallenAll();if(!e||all[n])return;all[n]=e.risen;keepFallen(all);
}
function layToRest(id){const all=fallenAll();for(const n in all)if(all[n].id===id)delete all[n];keepFallen(all);}

const worth=(n,def)=>(({legendary:2,rare:1})[def.rarity]||0)*10+(+(n.match(/\+(\d+)$/)||[0,0])[1]);
function rememberFallen(){ // as the hero dies. Null if nothing could be kept
  if(STALE||!G.cls)return null; // they live on in the other tab
  const floor=Math.min(9,G.floor),all=fallenAll(),was=all[floor],items=was?{...was.items}:{},eq=G.equip||{},won=G.spoils?G.spoils.prizes:[]; // won, but not yet chosen
  const worn=Object.keys(eq).map(s=>eq[s]).filter(n=>n&&ITEMS[n]&&n!==G.cls.weapon.name);
  worn.forEach(n=>items[n]={...ITEMS[n]});
  const prizes=[...new Set([...worn,...won,...(was?was.prizes:[])])].filter(n=>items[n]||ITEMS[n]).map(n=>[n,items[n]||ITEMS[n]]).sort((a,b)=>worth(...b)-worth(...a)).slice(0,3);
  const look={};WORN_LOOK.forEach(s=>look[s]=s==='weapon'?G.weapon.name:eq[s]||null);
  const f={id:Date.now().toString(36)+Math.random().toString(36).slice(2,7),name:G.name,race:G.race.id,cls:G.cls.id,sex:G.gender==='f'?'f':'m',diff:G.diff||'normal',floor,by:G.diedTo||LAST_HIT,look,prizes:prizes.map(p=>p[0]),items:Object.fromEntries(prizes)};
  all[floor]=f;return keepFallen(all)?f:null;
}

const lookOfFallen=f=>f?{race:f.race,cls:f.cls,sex:f.sex,...f.look}:{race:'human',cls:'fighter',sex:'m',weapon:'Longsword'};

// ── THE RISEN ── one waits on its floor, kneeling, until you come close
const RISEN_HP=[23,43,116,172,218,258,218,264,238]; // floors 1 to 9. Its strength is this run's, never the old hero's
MONSTERS.risen={name:'Risen Hero',glyph:'🧟',col:'#8dffb8',hp:'1d1',ac:12,atk:4,dmg:'1d6',xp:90,gold:[10,20],save:{dex:2,con:2},undead:true,boss:true,tier:9};
BEAST.risen='zombie';
function spawnRisen(f,x,y){
  for(const n in f.items)if(!ITEMS[n])ITEMS[n]=f.items[n]; // so that a save carries them
  spawnMonster('risen',x,y);const e=ENEMIES[ENEMIES.length-1],n=G.floor,hp=Math.floor(RISEN_HP[n-1]*(G.diff==='hard'?1.2:1)*(1+.45*climb()));
  return Object.assign(e,{risen:f,name:'Risen '+plain(f.name),hp,maxHp:hp,ac:12+Math.floor(n/2),atk:6+n+climb(),dmg:n<4?'1d6':n<7?'1d10':'2d8',xp:90*n,gold:[10*n,20*n],loot:null,kneel:true,asleep:true,sleepTurns:1e9,screamedAt:true});
}
function layFallen(floor){ // nobody can be missed: a room of their own, or a quiet corner
  const f=!G.daily&&fallenOn(floor);if(!f)return;
  let sx=G.x,sy=G.y;for(let y=0;y<MH;y++)for(let x=0;x<MW;x++)if(MAP[y][x]===T.STAIR){sx=x;sy=y;}
  const reach=shut=>{const S=new Set([K(G.x,G.y)]),q=[[G.x,G.y]];while(q.length){const [x,y]=q.pop();for(const [a,b] of N4){const X=x+a,Y=y+b,k=K(X,Y),d=decorAt(X,Y);if(!S.has(k)&&floorTile(X,Y)&&!(d&&d.solid)&&!(shut&&shut(X,Y))){S.add(k);q.push([X,Y]);}}}return S;},out=K(sx,sy); // foes and doors can be got past
  for(let t=0;t<6;t++){
    const was=DECOR.length,r=addRoom('risen',{fallen:f});if(!r)break;
    if(reach().has(K(...r.door)))return;
    DECOR.length=was;ENEMIES=ENEMIES.filter(e=>!e.risen);DOORS.pop();PZ.pop();fillIn(r); // hung off a hidden vault: try elsewhere
  }
  const known=reach(),far=([x,y])=>Math.min(dist({x,y},G),dist({x,y},{x:sx,y:sy}));
  const L=ROOMS.slice(1).flatMap(roomTiles).filter(([x,y])=>known.has(K(x,y))&&!trapAt(x,y)&&dist({x,y},G)>2).sort((a,b)=>far(b)-far(a));
  const at=L.find(([x,y])=>reach((a,b)=>dist({x,y},{x:a,y:b})<=2).has(out))||L.find(([x,y])=>reach((a,b)=>a===x&&b===y).has(out))||L[0];
  if(at)spawnRisen(f,...at);
}
SIZE.risen=[5,5];SIGN.risen='🛐';
LAYOUT.risen=r=>{ // at the far end, facing the door
  [[0,0],[0,r.N-1]].forEach(p=>{if(Math.abs(p[1]-r.eb)>1)prop(r.at(...p),'pillar');});
  spawnRisen(r.fallen,...r.at(r.D-2,r.N>>1));delete r.fallen;return true;
};
ICON_OF['🛐']=P=>{P.part(limb([[-9,13,3],[-1,9,3.4],[4,13,2.6],[11,13,2.4]]),'#8dffb8',{vol:1.4});P.part(limb([[-1,9,3.8],[1,-1,4.6]]),'#8dffb8',{vol:1.6});P.part(oval(5,-7,4.4),'#c9ffdd',{vol:1.6});P.line(curve([[12,-6],[12,14]],false),'#8dffb8',2.2);P.glow(0,2,15,'#8dffb8',.5);};
function wakeRisen(e){
  if(e.dead||!e.kneel)return;
  e.kneel=e.asleep=e.surprised=false;e.sleepTurns=0;e.aware=true;e.planned=undefined;say(e,'notice',{wait:.2});spawnText(e.x,e.y-1,'RISES','#8dffb8',22);
  msg(`The ${e.name} lifts its head. It knows you.`,'warn');
  if(!FIGHT)beginFight(false,e);else{planFor(e);refreshView();}
}
function risenNotice(){const e=ENEMIES.find(q=>q.kneel&&!q.dead&&dist(q,G)<=2&&sees(q));if(e)wakeRisen(e);}

// ── SEVEN TRICKS ── one for each class, shown a turn ahead, and each with an answer
const TRICK_DMG={barbarian:['3d6','3d10','5d8'],rogue:['2d6','2d10','4d8'],ranger:['2d6','2d10','4d8'],wizard:['1d8','2d8','3d8']}; // on floors 1, 4 and 7
const trick=(e,k,tiles,o)=>({k,tiles,dmg:TRICK_DMG[e.risen.cls][G.floor<4?0:G.floor<7?1:2],...o});
const winding=e=>!!(e.risen&&e.plan&&/^(twice|sweep|smite)$/.test(e.plan.k));
const readied=e=>!!(e.risen&&e.plan&&(e.plan.tiles||winding(e))); // too busy to punish you for stepping away
const block=t=>{const o=[];for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++)if(floorTile(t.x+i,t.y+j))o.push(K(t.x+i,t.y+j));return o;}; // corners too: a blade reaches them
const besideOf=e=>block(e).filter(k=>k!==K(e.x,e.y));
function volleyLine(e){
  const n=Math.max(1,dist(e,G)),out=[];
  for(let i=1;i<=8;i++){const x=Math.round(e.x+(G.x-e.x)*i/n),y=Math.round(e.y+(G.y-e.y)*i/n);if(!floorTile(x,y))break;out.push(K(x,y));}
  return out.includes(K(G.x,G.y))?out:null;
}
const EVERY={fighter:3,barbarian:4,paladin:3,rogue:4,ranger:2,wizard:3}; // a wind-up you step away from costs them the turn. The first comes on their second turn
function risenPlan(e){ // its trick, when one is due; otherwise a plain blow
  if(e.veiled)return trick(e,'ambush',block(G));
  const c=e.risen.cls,d=dist(e,G),see=los(e.x,e.y,G.x,G.y);
  e.planned=(e.planned??(EVERY[c]||2)-2)+1;if(e.prayWait>0)e.prayWait--;
  if(c==='cleric'){if(e.hp<e.maxHp*.6&&!(e.prayWait>0)){e.prayWait=3;return{k:'pray'};}return null;}
  if(e.planned%EVERY[c]===0){
    if(d<=1){if(c==='fighter')return {k:'twice'};if(c==='paladin')return{k:'smite'};if(c==='barbarian')return trick(e,'sweep',besideOf(e));}
    if(see&&d<=8){
      if(c==='rogue')return{k:'vanish'};if(c==='wizard')return trick(e,'blaze',block(G),{el:'fire'});
      if(c==='ranger'&&d>1){const tiles=volleyLine(e);if(tiles)return trick(e,'volley',tiles);}
    }
  }
  return (c==='ranger'||c==='wizard')&&see&&d>1&&d<=7?{k:'shoot'}:null;
}
function risenTag(e){
  const p=canAct(e)&&e.plan;if(!p)return null;
  const [a,b]=span(p.dmg||e.dmg,e.bonusDmg||0),n=`${a}–${b}`,hot='#e0533a';
  return {twice:['⚔',`strikes twice, ${n}`,hot],smite:['⚔',`winds up a smite, ${a*2}–${b*2}`,hot],sweep:['🪓',`sweeps around, ${n}`,hot],vanish:['💨','about to vanish','#d9a24a'],
    volley:['🏹',`looses a volley, ${n}`,hot],blaze:['🔥',`calls down fire, ${n}`,hot],pray:['✨','prays to heal: strike it','#d9a24a'],broken:['✨','prayer broken','#8dffb8'],shoot:['🏹',`shoots, ${n}`,hot]}[p.k]||null;
}
function risenAct(e,p,cb){ // true if this was its own
  if(e.veiled){
    if(!p.tiles)p=risenPlan(e);
    areaAttack(e,p,()=>{unveil(e,p.tiles);cb();});return true;
  }
  if(p.k==='twice'||p.k==='smite'){
    if(dist(e,G)>1){lungeEnemy(e);hear('miss',e);spawnText(G.x,G.y-.4,'dodged','#8dffb8',16);msg(`The ${e.name} strikes at empty air.`,'loot');setTimeout(cb,200*RUSH);return true;}
    if(p.k==='twice')enemyAttack(e,()=>enemyAttack(e,cb));
    else{e.smiting=true;spawnParticle(G.x,G.y,'#ffe08a',18,1.8);enemyAttack(e,()=>{e.smiting=false;cb();});}
    return true;
  }
  if(p.k==='blaze'){areaAttack(e,p,()=>{if(G.floor>1)/* it would burn a new hero to death */p.tiles.map(XY).forEach(([x,y])=>pour(x,y,'fire',2));cb();});return true;}
  if(p.k==='vanish'){
    e.from=[e.x,e.y];spawnParticle(e.x,e.y,'#8a7d9a',30,2);sfx('spell',{id:'teleport',at:e});if(inView(e))msg(`The ${e.name} is gone. Leave the marked tiles!`,'warn');
    e.x=e.y=e.rx=e.ry=-9;e.trail=null;e.trailEnd=0;e.pinned=0;e.veiled=true;setTimeout(cb,220*RUSH);return true; // off the map: nothing can see, reach or hit it
  }
  if(p.k==='pray'){const h=Math.ceil(e.maxHp*.2);e.hp=Math.min(e.maxHp,e.hp+h);sfx('heal',{id:'holy-cast',at:e});spawnParticle(e.x,e.y,'#8dffb8',24,1.8);spawnText(e.x,e.y-.6,`+${h}`,'#8dffb8',20);msg(`The ${e.name}'s prayer is heard.`,'warn');setTimeout(cb,220*RUSH);return true;}
  if(p.k==='broken'){setTimeout(cb,120*RUSH);return true;}
  return false;
}
function unveil(e,L=[]){
  if(!e.veiled)return;
  e.veiled=false;e.planned=0;[e.x,e.y]=[G.x,G.y];comeOut(e,L);if(e.x===G.x&&e.y===G.y)[e.x,e.y]=e.from;
  e.rx=e.x;e.ry=e.y;VIS=computeFOV(G.x,G.y);spawnParticle(e.x,e.y,'#8a7d9a',24,1.8);
}
function breakPrayer(e){if(e.risen&&e.plan&&e.plan.k==='pray'){e.plan={k:'broken'};spawnText(e.x,e.y-.8,'prayer broken','#8dffb8',18);}}

// ── SPOILS ── choose one thing they wore. Kept with the run until you do
function risenDown(e){
  const f=e.risen,r=PZ.find(q=>q.kind==='risen');if(r)r.solved=true;layToRest(f.id);
  G.spoils={name:f.name,prizes:f.prizes};msg(`${plain(f.name)} is at rest.`,'loot');flashBanner('At rest','#8dffb8');setTimeout(offerSpoils,700);
}
function offerSpoils(){
  if(!G.spoils||gameOver)return;if(busy||DLG||overlayOpen()||TURN_PENDING){setTimeout(offerSpoils,300);return;}
  const {name,prizes}=G.spoils,take=n=>{G.inv[n]=(G.inv[n]||0)+1;G.spoils=null;sfx('gold',{id:'equip'});msg(`You take the ${n}.`,'loot');notifyIfUpgrade(n);updateSidebar();saveGame();};
  if(!prizes.length){take(makeVariant(pick(ELITE_GEAR),'rare'));return;}
  saveGame();busy=true;const shown=performance.now(),ov=document.getElementById('generic-overlay'),p=document.getElementById('generic-panel');p.style.borderColor='';
  p.innerHTML=`<h2>What ${plain(name)} carried</h2><div class="psub">One of these goes on with you.</div><div class="choice-list">${prizes.map((n,i)=>`<div class="choice" data-spoil="${i}"><h4>${ITEMS[n].sym||''} <span style="color:${ITEMS[n].col}">${n}</span></h4><p>${ITEMS[n].desc||''}</p>${wearWords(n)}</div>`).join('')}</div>`;
  ov.classList.add('open');p.querySelectorAll('[data-spoil]').forEach(el=>el.onclick=ev=>{if(ev.detail===0&&performance.now()-shown<600)return;/* a key meant for the fight */closeGeneric();busy=false;take(prizes[+el.dataset.spoil]);});
}

// ── GOING BACK ── the page starts afresh, as it does after any run. The address carries who comes next, so it works even when nothing can be saved
function fallenLine(f){
  if(!f)return '';
  const best=f.prizes[0],on=Object.values(G.equip||{}).includes(best);
  return `<p class="dm-wait">${plain(f.name)} will not lie still. They wait on floor ${f.floor}${best?`, ${on?'wearing':'with'} your ${best}`:''}.</p>`;
}
function comeBack(what){location.hash=what;location.reload();}
const goAgain=()=>comeBack('again='+[G.race.id,G.cls.id,G.gender==='f'?'f':'m',G.diff||'normal',encodeURIComponent(G.name)].join('/'));
function goAfter({race,cls,sex,diff,name}){
  askFirst(SAVE_KEY,()=>{
    DAILY_PENDING=false;srand((Date.now()%2147483647)>>>0);sel={...sel,race:RACES.find(r=>r.id===race),cls:CLASS_BY_ID[cls],gender:sex,diff};
    const L=QUICK_NAMES.filter(n=>n!==name);document.getElementById('hero-name').value=L[Math.floor(Math.random()*L.length)];
    document.getElementById('s-title').style.display='none';rollStats();startGame();
  });
}
document.addEventListener('DOMContentLoaded',()=>{ // once every script is in
  const h=location.hash,m=h.match(/^#again=(\w+)\/(\w+)\/([mf])\/(easy|normal|hard)\/(.*)$/);if(!m&&h!=='#new')return;
  history.replaceState(null,'',location.pathname+location.search);
  if(!m){document.getElementById('btn-begin').click();return;}
  let name='';try{name=decodeURIComponent(m[5]);}catch(e){}
  if(RACES.some(r=>r.id===m[1])&&CLASS_BY_ID[m[2]])goAfter({race:m[1],cls:m[2],sex:m[3],diff:m[4],name});
});
