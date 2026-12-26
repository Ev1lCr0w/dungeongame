"use strict";
// ═══════════════════════════════════════════════════════════════
//  THE DEEP — floors 6 to 9: who waits there, and the tricks of trolls, wraiths and vampires
// ═══════════════════════════════════════════════════════════════
const DEEP={ // groups to draw from, how many, and what the whole floor is worth
  6:{n:4,xp:3150,groups:[['troll','wraith'],['ogre','troll'],['wyrmling','wyrmling'],['mindflayer','wraith'],['ogre','wraith','wraith']]},
  7:{n:3,xp:7500,groups:[['vampire','wraith'],['troll','troll'],['mindflayer','ogre'],['wyrmling','wyrmling','wraith'],['troll','wraith']]},
  8:{n:3,xp:9300,groups:[['vampire','wraith'],['troll','mindflayer'],['vampire','ogre'],['wraith','wraith','mindflayer'],['troll','wyrmling','wyrmling']],lone:['greendragon','whitedragon','blackdragon']},
  9:{n:2,xp:17500,groups:[['vampire','troll'],['mindflayer','wraith','wraith'],['vampire','mindflayer'],['troll','troll','wraith']],hoard:['reddragon','bluedragon','dragon','greendragon','whitedragon']},
};
const roomTiles=r=>{const L=[];for(let y=r.y;y<r.y+r.h;y++)for(let x=r.x;x<r.x+r.w;x++)if(passable(x,y)&&MAP[y][x]===T.FLOOR&&!enemyAt(x,y)&&!(x===G.x&&y===G.y)&&!ITEMS_ON.some(i=>i.x===x&&i.y===y))L.push([x,y]);return shuffle(L);};
function settleIn(ids,r){ // put a group down together
  const L=roomTiles(r);if(L.length<ids.length)return [];
  const c={x:L[0][0],y:L[0][1]};L.sort((a,b)=>mdist({x:a[0],y:a[1]},c)-mdist({x:b[0],y:b[1]},c));
  return ids.map((id,i)=>{spawnAny(id,...L[i]);return ENEMIES[ENEMIES.length-1];});
}
// armour is heavy by now: foes down here hit truer, and fall sooner
function toughen(e){e.hp=e.maxHp=Math.ceil(e.maxHp*.9);e.atk+=G.floor-2;e.bonusDmg+=[3,9,17,25][G.floor-6];if(G.ng)again(e);}
function layDeep(floor){
  const D=DEEP[floor],last=ROOMS[ROOMS.length-1],guard=floor===7||floor===9,shut=guard||(floor===8&&harder(2)&&!!G.past);
  const rooms=shuffle(ROOMS.slice(1).filter(r=>!(shut&&r===last))),want=G.ng?ngGroups(D):shuffle([...D.groups]).slice(0,D.n),mine=[];
  if(D.hoard)layHoard(rooms.sort((a,b)=>b.w*b.h-a.w*a.h).splice(0,1)[0],pick(D.hoard));
  if(D.hoard)shuffle(rooms);
  if(D.lone)want.push([pick(D.lone)]);
  for(const g of want)while(rooms.length){const got=settleIn(g,rooms.shift());if(got.length){mine.push(...got);const m=pick(got);if(cursed('champions')){const c=got.filter(e=>!isDrake(e)&&!e.mini);if(c.length)makeElite(pick(c));}else if(!m.boss&&RAND()<.3)makeElite(m);break;}}
  // each foe is worth more, so that the floor as a whole is worth the same
  const worth=mine.reduce((s,e)=>s+MONSTERS[e.id].xp,0)+(guard?2500:0),k=Math.max(1,D.xp/Math.max(1,worth));
  mine.forEach(e=>{toughen(e);e.xp=Math.round(e.xp*k);e.gold=e.gold.map(v=>Math.round(v*(1+(k-1)*.6)));});
  return k;
}
function layHoard(r,id){
  const L=settleIn([id],r);if(!L.length)return;
  const e=L[0];toughen(e);e.hoard=e.asleep=true;e.sleepTurns=1e9;e.key=false;
  const S=roomTiles(r).sort((a,b)=>mdist({x:a[0],y:a[1]},e)-mdist({x:b[0],y:b[1]},e)),gear=()=>pick(['Ring of Protection','Amulet of Health','Flametongue','Frost Brand','Dragonbone Helm','Elven Boots','Dragon Scale Mail','Longbow +1']);
  [makeVariant(gear(),'legendary'),makeVariant(gear(),'rare'),'__gold','__gold','__gold'].forEach((name,i)=>{const p=S[i];if(p)ITEMS_ON.push({x:p[0],y:p[1],name,amt:60+rnd(60),hoard:true});});
}
function wakeHoard(e){
  if(!e||e.dead||!e.asleep)return;
  e.asleep=false;e.aware=true;sfx('bosshorn',{id:'boss'});say(e,'notice',{wait:.3});shake=Math.max(shake,12);msg(`The ${e.name} opens one eye.`,'warn');spawnText(e.x,e.y-1,'IT WAKES','#ffb52e',24);
  if(!FIGHT)beginFight(false,e);else planFor(e);
}

// ── SIX POTIONS ──
const MAX_POTIONS=6;
const mends=n=>!!ITEMS[n]&&ITEMS[n].type==='Potion'&&ITEMS[n].use==='heal';
const potions=()=>Object.keys(G.inv).reduce((s,n)=>s+(mends(n)?G.inv[n]:0),0);
const canCarry=n=>!mends(n)||potions()<maxPotions();
const tempting=i=>canCarry(i.name)&&!i.hoard; // what auto-explore will walk to
function give(name){ // a gift goes in the pack, or to your feet if there is no room
  if(canCarry(name)){G.inv[name]=(G.inv[name]||0)+1;return;}
  dropNear(G.x,G.y,name);msg(`You can carry only ${maxPotions()} healing potions. The ${name} is at your feet.`,'sys');
}

// ── TROLLS, WRAITHS, VAMPIRES ──
const gone=e=>!!(e.walled||e.mist||e.veiled); // no blade will find it
const coffinOf=e=>DECOR.filter(d=>d.lair&&mdist(d,e)<=22).sort((a,b)=>mdist(a,e)-mdist(b,e))[0];
// a coffin for each vampire, where it blocks nobody's way
function layCoffins(){
  if(G.floor<6)return;
  ENEMIES.filter(e=>e.id==='vampire').forEach(e=>{
    const r=ROOMS.find(r=>e.x>=r.x&&e.x<r.x+r.w&&e.y>=r.y&&e.y<r.y+r.h);if(!r)return;
    if(G.ng&&DECOR.some(d=>d.lair&&d.x>=r.x&&d.x<r.x+r.w&&d.y>=r.y&&d.y<r.y+r.h))return; // a pair shares one
    const ring=[[-1,-1],[0,-1],[1,-1],[1,0],[1,1],[0,1],[-1,1],[-1,0]];
    const ok=([x,y])=>{if(trapAt(x,y)||(x===r.cx&&y===r.cy)||dist({x,y},G)<3)return false;const o=ring.map(([a,b])=>floorTile(x+a,y+b)&&!(decorAt(x+a,y+b)||{}).solid);let turns=0;o.forEach((v,i)=>{if(v!==o[(i+1)%8])turns++;});return turns<=2&&N4.some(([a,b])=>passable(x+a,y+b));};
    const L=roomTiles(r).filter(ok).sort((a,b)=>Math.abs(dist({x:a[0],y:a[1]},e)-5)-Math.abs(dist({x:b[0],y:b[1]},e)-5));
    if(L.length)DECOR.push({x:L[0][0],y:L[0][1],type:'coffin',...PROPS.coffin,lair:true});
  });
}
function fallTroll(e){ // struck down, but not finished
  if(e.id!=='troll'||G.floor<6||e.fell||e.scorched||!FIGHT)return false;
  e.fell=true;e.downT=2;e.hp=1;e.boulder=false;e.plan=null;sfx('hit',{id:'troll-die',at:e});shake=Math.max(shake,8);
  spawnText(e.x,e.y-.6,'still breathing','#c9a2e8',18);msg(`The ${e.name} falls, but its wounds are closing. Finish it!`,'warn');learn('troll');return true;
}
function mistForm(e){
  if(e.id!=='vampire'||e.misted||e.lit||e.stunnedT>0||!FIGHT||e.dead||e.hp<=0||e.hp>e.maxHp/2||!coffinOf(e))return;
  e.misted=true;e.mist=1;e.plan={k:'mist'};sfx('spell',{id:'necrotic-cast',at:e});spawnParticle(e.x,e.y,'#c9b8d8',30,2);spawnText(e.x,e.y-.8,'turns to mist','#d8c8ea',18);
  msg(`The ${e.name} comes apart into mist and makes for its coffin. Break it, or stand beside it!`,'warn');learn('coffin');
}
function reform(e,caught){
  e.mist=0;e.plan=null;spawnParticle(e.x,e.y,'#c9b8d8',24,1.8);
  if(caught){e.stunnedT=1;spawnText(e.x,e.y-.8,'nowhere to go','#8dffb8',18);msg(`The ${e.name} has nowhere to go. It takes shape again, reeling.`,'loot');}
}
// a wall by open floor, two to four tiles from you → {at:the wall, mouth:the floor before it}
function wallNear(e){
  const L=[];for(let y=G.y-4;y<=G.y+4;y++)for(let x=G.x-4;x<=G.x+4;x++){
    const d=dist({x,y},G);if(d<2||!passable(x,y)||(enemyAt(x,y)&&enemyAt(x,y)!==e)||MAP[y][x]===T.STAIR||doorClosedAt(x,y)||!los(x,y,G.x,G.y))continue;
    for(const [a,b] of N4){const X=x+a,Y=y+b;if(X>0&&Y>0&&X<MW-1&&Y<MH-1&&MAP[Y][X]===T.WALL&&!enemyAt(X,Y)&&!SECRETS.some(s=>s.x===X&&s.y===Y))L.push({at:[X,Y],mouth:[x,y]});}
  }
  return L.length?pick(L):null;
}
function lungeTiles(m){ // from the mouth of the wall through where you stand, and one beyond
  const n=Math.max(1,dist({x:m[0],y:m[1]},G)),out=[];
  for(let i=0;i<=n+1;i++){const x=Math.round(m[0]+(G.x-m[0])*i/n),y=Math.round(m[1]+(G.y-m[1])*i/n);if(!floorTile(x,y))break;out.push(K(x,y));}
  return out;
}
function comeOut(e,L=[]){ // back onto the floor, as near to `L`'s end as it can stand
  const free=(x,y)=>passable(x,y)&&!enemyAt(x,y)&&!(x===G.x&&y===G.y)&&!(PET&&PET.x===x&&PET.y===y);
  let to=L.map(XY).filter(([x,y])=>free(x,y)).sort((a,b)=>dist({x:a[0],y:a[1]},G)-dist({x:b[0],y:b[1]},G))[0];
  for(let r=1;!to&&r<9;r++)for(let j=-r;!to&&j<=r;j++)for(let i=-r;i<=r;i++)if(free(e.x+i,e.y+j)){to=[e.x+i,e.y+j];break;}
  e.walled=0;e.seepWait=4;e.plan=null;if(to)[e.x,e.y]=to;
}
function deepPlan(e){ // → a plan, or null to let the ordinary choice stand
  if(e.mini||G.floor<6)return null;
  const d=dist(e,G);
  if(e.downT>0)return{k:'down'};
  if(e.mist)return{k:'mist'};
  if(e.walled)return{k:'lunge',dmg:'4d6+4',tiles:lungeTiles(e.mouth)};
  if(e.id==='troll'){
    const see=los(e.x,e.y,G.x,G.y);
    if(e.boulder)return see&&d<=9?{k:'hurl',dmg:'3d10+4',tiles:around(G,1)}:null;
    if(!(e.liftWait>0)&&see&&d>=3&&d<=8&&RAND()<.65)return{k:'lift'};
  }
  if(e.id==='wraith'&&!e.lit&&!(e.seepWait>0)&&sees(e)&&d<=7&&RAND()<.5){const w=wallNear(e);if(w)return{k:'seep',...w};}
  return null;
}
// at the very start of a foe's turn. True if that is all it does.
function deepTick(e){
  if(e.liftWait>0)e.liftWait--;if(e.seepWait>0)e.seepWait--;
  if(!(e.downT>0))return false;
  if(--e.downT>0)return true;
  e.hp=Math.ceil(e.maxHp*.4);e.plan=null;sfx('enemyhit',{id:'troll-notice',at:e});spawnText(e.x,e.y-.8,'GETS UP','#c9a2e8',22);msg(`The ${e.name} heaves itself back to its feet.`,'warn');return true;
}
function deepAct(e,p,cb){ // true if this was one of its tricks
  if(e.mist){mistTurn(e,cb);return true;}
  if(e.walled){
    if(!p.tiles)p=deepPlan(e);
    areaAttack(e,p,()=>{if(!e.dead){comeOut(e,p.tiles);e.guided=true;if(inView(e))spawnText(e.x,e.y-.7,'exposed','#8dffb8',16);}cb();});return true;
  }
  if(p.k==='lift'){e.boulder=true;sfx('door',{id:'stone-slide',at:e});if(inView(e)){spawnText(e.x,e.y-1,'heaves up a boulder','#d9a24a',16);msg(`The ${e.name} tears a boulder out of the floor.`,'warn');}spawnParticle(e.x,e.y,'#8a7a66',16,1.6);setTimeout(cb,220);return true;}
  if(p.k==='hurl'){e.boulder=false;e.liftWait=3;const c=XY(p.tiles[p.tiles.length>>1]);fireProjectile(e,{x:c[0],y:c[1]},'#a89a88',()=>areaAttack(e,p,cb));return true;}
  if(p.k==='seep'){
    if(enemyAt(...p.at)||e.lit)return false;
    spawnParticle(e.x,e.y,'#80cbc4',22,1.8);[e.x,e.y]=p.at;e.mouth=p.mouth;e.walled=1;e.prone=false;sfx('spell',{id:'wraith-notice',at:e});learn('wall');setTimeout(cb,220);return true;
  }
  return false;
}
function mistTurn(e,cb){
  const c=coffinOf(e);e.mist++;
  if(!c||e.mist>5){reform(e,true);setTimeout(cb,220);return;}
  if(dist(e,c)<=1&&e.mist>2){
    if(dist(G,c)<=1){spawnText(c.x,c.y-.6,'barred','#8dffb8',18);reform(e,true);setTimeout(cb,260);return;}
    DECOR=DECOR.filter(d=>d!==c);e.hp=Math.max(e.hp,Math.ceil(e.maxHp*.75));reform(e,false);sfx('heal',{id:'vampire-notice',at:e});spawnParticle(c.x,c.y,'#c0392b',30,2);spawnText(e.x,e.y-.8,'MENDED','#ff6b5a',22);
    msg(`The ${e.name} rises from its coffin, whole again. The wood crumbles.`,'warn');setTimeout(cb,260);return;
  }
  moveFoe(e,4,cb,c);
}
function flushOut(e){ // light or a hook finds what a blade cannot
  if(e.walled){comeOut(e);e.stunnedT=1;msg(`The ${e.name} is torn out of the stone!`,'loot');return true;}
  if(e.mist){reform(e,true);return true;}
  return false;
}
const DEEP_TAG={lift:['⬆','lifts a boulder','#d9a24a'],seep:['👻','slips into the wall','#d9a24a'],mist:['🦇','drifts to its coffin','#d9a24a']};
function deepTag(e){
  if(e.downT>0)return['💤',e.downT>1?'rises in 2 turns':'rises next turn','#e0533a'];
  if(e.asleep&&e.hoard)return['💤','asleep','#8dffb8'];
  return canAct(e)&&e.plan&&DEEP_TAG[e.plan.k]?[...DEEP_TAG[e.plan.k]]:null;
}
function deepNotes(I,e){
  if(e.downT>0)I.notes.push('Any blow will finish it.');
  if(e.walled&&I.using!=='Lantern'&&I.using!=='Hookshot'){I.ok=false;I.why='It is inside the wall';}
  if(e.mist&&/^(attack|shoot|shove)$/.test(I.kind)){I.ok=false;I.why='Weapons pass through mist';}
  if(gone(e)&&(I.using==='Lantern'||(e.walled&&I.using==='Hookshot')))I.notes.push(e.walled?'Drives it out, stunned.':'Forces it back into shape, stunned.');
  if(!I.ok&&gone(e)){I.pct=I.dmg=undefined;I.notes=[];} // no odds on what cannot be hit
  if(e.id==='vampire'&&!e.misted&&knows('coffin')&&coffinOf(e))I.notes.push('Its coffin is still whole.');
  shadeNotes(I,e);
  if(e.id==='troll'&&!e.fell&&knows('troll'))I.notes.push('Fire would keep it down.');
}

// ── PAINT ──
function drawWalled(e){ // only its eyes, in the stone
  const x=(e.rx??e.x)*TS+TS/2,y=(e.ry??e.y)*TS+TS*.55,p=.6+.4*Math.sin(torchPhase*4);
  GLOWQ.push({x,y,r:44,col:'#5fd8c8',a:.22*p},{x:x-10,y,r:8,col:'#c8fff4',a:p},{x:x+10,y,r:8,col:'#c8fff4',a:p});
  if(R0()<.3)PARTICLES.push({x:x+(R0()-.5)*34,y:y+(R0()-.5)*30,vx:0,vy:-.3,life:.8,col:'#80cbc4',r:3,k:'mote'});
}
function drawDeep(e,x,y,top){
  if(e.boulder){const b=bakeProp('boulder');blit(b,x,top+16+Math.sin(torchPhase*3)*2,{s:.8});}
  if(e.mist&&R0()<.7)PARTICLES.push({x:x+(R0()-.5)*54,y:y-R0()*62,vx:(R0()-.5)*.6,vy:-.15,life:1,col:'#cfc3dc',r:9+R0()*8,k:'dust'});
}
function drawLair(d,x,y){const hot=ENEMIES.some(e=>e.mist);GLOWQ.push({x,y:y-26,r:hot?64:40,col:'#ff4a3a',a:hot?.6+.3*Math.sin(torchPhase*5):.32});}
