"use strict";
// ═══════════════════════════════════════════════════════════════
//  FALLEN — heroes who died, and wait where they fell for the next one
// ═══════════════════════════════════════════════════════════════
const FALLEN_KEY='dreadlich_v2_fallen'; // {floor: who waits there}
const WORN_LOOK=['weapon','shield','armor','helm','cloak','boots'];

// ── WHO IS DOWN THERE ──
function whole(f){ // a record that can be stood up and fought
  return !!(f&&f.id&&typeof f.name==='string'&&f.name&&f.look&&RACES.some(r=>r.id===f.race)&&CLASS_BY_ID[f.cls]&&Array.isArray(f.prizes)&&f.items&&f.prizes.every(n=>ITEMS[n]||(f.items[n]&&f.items[n].slot)));
}
function fallenAll(){
  try{const d=JSON.parse(localStorage.getItem(FALLEN_KEY)||'{}'),out={};for(let n=1;n<=9;n++)if(d&&whole(d[n]))out[n]=d[n];return out;}catch(e){return {};}
}
const fallenOn=floor=>fallenAll()[floor]||null;
function keepFallen(all){try{localStorage.setItem(FALLEN_KEY,JSON.stringify(all));return true;}catch(e){return false;}}
function layToRest(id){const all=fallenAll();for(const n in all)if(all[n].id===id)delete all[n];keepFallen(all);}

const worth=(n,def)=>(({legendary:2,rare:1})[def.rarity]||0)*10+(+(n.match(/\+(\d+)$/)||[0,0])[1]);
function rememberFallen(){ // as the hero dies. Null if nothing could be kept
  if(STALE||!G.cls)return null; // they live on in the other tab
  const floor=Math.min(9,G.floor),all=fallenAll(),was=all[floor],items=was?{...was.items}:{},eq=G.equip||{};
  const worn=Object.keys(eq).map(s=>eq[s]).filter(n=>n&&ITEMS[n]&&n!==G.cls.weapon.name);
  worn.forEach(n=>items[n]={...ITEMS[n]});
  const prizes=[...new Set([...worn,...(was?was.prizes:[])])].filter(n=>items[n]||ITEMS[n]).map(n=>[n,items[n]||ITEMS[n]]).sort((a,b)=>worth(...b)-worth(...a)).slice(0,3);
  const look={};WORN_LOOK.forEach(s=>look[s]=s==='weapon'?G.weapon.name:eq[s]||null);
  const f={id:Date.now().toString(36)+Math.random().toString(36).slice(2,7),name:G.name,race:G.race.id,cls:G.cls.id,sex:G.gender==='f'?'f':'m',diff:G.diff||'normal',floor,by:G.diedTo||LAST_HIT,look,prizes:prizes.map(p=>p[0]),items:Object.fromEntries(prizes)};
  all[floor]=f;return keepFallen(all)?f:null;
}

const lookOfFallen=f=>f?{race:f.race,cls:f.cls,sex:f.sex,...f.look}:{race:'human',cls:'fighter',sex:'m',weapon:'Longsword'};

// ── THE RISEN ── one waits on its floor, kneeling, until you come close
const RISEN_HP=[22,34,48,66,88,115,150,180,215]; // floors 1 to 9. Its strength is this run's, never the old hero's
MONSTERS.risen={name:'Risen Hero',glyph:'🧟',col:'#8dffb8',hp:'1d1',ac:12,atk:4,dmg:'1d6',xp:90,gold:[10,20],save:{dex:2,con:2},undead:true,boss:true,tier:9};
BEAST.risen='zombie';
function spawnRisen(f,x,y){
  for(const n in f.items)if(!ITEMS[n])ITEMS[n]=f.items[n]; // so that a save carries them
  spawnMonster('risen',x,y);const e=ENEMIES[ENEMIES.length-1],n=G.floor,hp=Math.floor(RISEN_HP[n-1]*(G.diff==='hard'?1.2:1)*(1+.45*(G.ng||0)));
  return Object.assign(e,{risen:f,name:'Risen '+plain(f.name),hp,maxHp:hp,ac:12+Math.floor(n/2),atk:3+n+(G.ng||0),dmg:n<4?'1d6':n<7?'1d10':'2d8',xp:90*n,gold:[10*n,20*n],loot:null,kneel:true,asleep:true,sleepTurns:1e9,screamedAt:true});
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
  e.kneel=e.asleep=e.surprised=false;e.sleepTurns=0;e.aware=true;say(e,'notice',{wait:.2});spawnText(e.x,e.y-1,'RISES','#8dffb8',22);
  msg(`The ${e.name} lifts its head. It knows you.`,'warn');
  if(!FIGHT)beginFight(false,e);else{planFor(e);refreshView();}
}
function risenNotice(){const e=ENEMIES.find(q=>q.kneel&&!q.dead&&dist(q,G)<=2&&sees(q));if(e)wakeRisen(e);}
