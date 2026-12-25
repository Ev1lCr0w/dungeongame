"use strict";
// ═══════════════════════════════════════════════════════════════
//  BOSSES — soul jars, and the openings dragons and the undead leave
// ═══════════════════════════════════════════════════════════════
const isDrake=e=>/dragon$/.test(e.id);
const knows=k=>!!(G.known&&G.known[k]);
function learn(k){if(!G.known)G.known={};if(G.known[k])return;G.known[k]=true;msg('You will remember that.','magic');}
const RUMORS=[ // what the merchant has heard, soonest use first
  ['lit',4,'"Things that drink life hate a lantern in the face. They cannot mend while they burn."'],
  ['choke',5,'"A dragon swells before it breathes. My cousin threw a bomb in there once. ONCE."'],
  ['throat',5,'"When the breath is spent the throat glows, soft as butter. One moment, no more."'],
  ['ground',6,'"Half dead, they take wing. A bow will reach. A good hook will bring them down hard."'],
  ['water',6,'"Fire dragons sulk in water. The blue ones do worse: they cook themselves."'],
  ['troll',5,'"Trolls don\'t stay down. Burn them, or hit them again while they\'re on the floor."'],
  ['wall',5,'"A wraith goes into the wall and comes out swinging. Step off its line, then hit it. A lantern keeps it out."'],
  ['coffin',6,'"Every vampire down there has a coffin. Smash it first, or stand by it, and there\'s nowhere to run."'],
  ['jars',7,'"The lich keeps his soul in three jars, in rooms marked with a jar. Leave one whole and he gets back up."'],
];
const nextRumor=()=>RUMORS.find(([k,f])=>!knows(k)&&G.floor>=f);

const boltDice=e=>e.p3?'8d8':e.p2?'7d8':'5d8';

// ── SOUL JARS ──
const souls=()=>DECOR.filter(d=>d.soul);
Object.assign(SIZE,{jarfalse:[4,6],jarstone:[4,4],jarpit:[7,4]});
const JAR={interact:'pz',pz:1,light:true,lcol:[150,255,190]};
Object.assign(LAYOUT,{
  jarfalse(r){ // five alike; only one holds anything
    const {D,N,eb}=r;let at=null;
    for(let t=0;t<60&&!at;t++){
      const L=spots(D,N,5,(d,b)=>d===0||(d===1&&b===eb));if(!L)continue;
      const J=new Set(L.map(p=>K(...p))),S=new Set([K(0,eb)]),q=[[0,eb]];while(q.length){const [d,b]=q.pop();for(const [x,y] of N4){const a=d+x,c=b+y,k=K(a,c);if(a>=0&&c>=0&&a<D&&c<N&&!J.has(k)&&!S.has(k)){S.add(k);q.push([a,c]);}}}
      if(L.every(([d,b])=>N4.some(([x,y])=>S.has(K(d+x,b+y)))))at=L; // every one can be walked up to
    }
    if(!at)return false;
    const true1=rnd(5)-1;at.forEach((p,i)=>prop(r.at(...p),'jar',{...JAR,light:false,jar:true,soul:i===true1}));return true;
  },
  jarstone(r){prop(r.at(r.D-1,r.N>>1),'jarstone',{...JAR,soul:true,sealed:3});return true;},
  jarpit(r){ // an island with a post to land by, and one to come back to
    const {D,N,eb}=r,b=eb===1?2:1,s=b===1?2:1,keep=new Set([K(4,b),K(4,s),K(5,b)]);
    for(let d=2;d<D;d++)for(let j=0;j<N;j++)if(!keep.has(K(d,j)))PITS.add(K(...r.at(d,j)));
    prop(r.at(5,b),'post');prop(r.at(4,s),'jar',{...JAR,jar:true,soul:true});r.posts=[r.at(5,b)];
    const f=r.at(0,eb===0?1:eb-1);ITEMS_ON.push({x:f[0],y:f[1],name:"Alchemist's Fire"});return true; // so nobody is ever without a way
  },
});
function layJars(){
  ['jarpit','jarfalse','jarstone',...(cursed('fourth')?['jarstone']:[])].forEach(k=>{
    if(addRoom(k))return;
    for(let t=0;t<400;t++){ // no wall will take a room: set the jar in stone out in the open
      const r=ROOMS[rnd(ROOMS.length-1)],x=r.x+rnd(Math.max(1,r.w-2)),y=r.y+rnd(Math.max(1,r.h-2));
      if(MAP[y][x]===T.FLOOR&&passable(x,y)&&!enemyAt(x,y)&&!trapAt(x,y)&&dist({x,y},G)>2&&!(x===r.cx&&y===r.cy)&&!ITEMS_ON.some(i=>i.x===x&&i.y===y)){prop([x,y],'jarstone',{...JAR,soul:true,sealed:3});return;}
    }
  });
}
function useJar(d){
  if(!spend('action'))return;busy=true;G.lunge={dx:Math.sign(d.x-G.x),dy:Math.sign(d.y-G.y),t:1};
  if(d.sealed){
    d.sealed--;sfx('hit');shake=Math.max(shake,5);spawnParticle(d.x,d.y,'#a9a2b4',14,2);
    if(d.sealed>0){spawnText(d.x,d.y,`${d.sealed} more`,'#e8dcc4',15);msg('Stone flakes away. Something in the dark has heard you.','warn');raiseDead(1,d);endPlayerTurn();return;}
  }
  breakJar(d);endPlayerTurn();
}
function breakJar(d){
  if(!DECOR.includes(d))return;
  DECOR=DECOR.filter(q=>q!==d);sfx('crit');shake=Math.max(shake,9);
  if(!d.soul){spawnParticle(d.x,d.y,'#8a7f94',20,2.2);msg('Only dust, and something that was sleeping in it.','warn');raiseDead(2,d);return;}
  freeSoul(d);
  const n=souls().length,L=ENEMIES.find(e=>e.finalBoss&&!e.dead);
  if(!L)return;
  G.jarsBroken=(G.jarsBroken||0)+1;learn('jars');jarStrength();
  msg(n>=2?'Vol\'tharix: "…What was that? What have you TOUCHED?"':n===1?'Vol\'tharix: "Thief! I will wear your skin!"':'Vol\'tharix screams. You hear, for the first time, that he is afraid.','warn');
  flashBanner(n?`${n} jar${n>1?'s':''} left`:'He can die',n?'#8dffb8':'#ffd66a');
  if(!n)award('soulbreaker');
  raiseDead(2,G);
}
function freeSoul(d){ // the jar's light goes out, and its room with it
  spawnExplosion(d.x,d.y,2,'#8dffb8');for(let i=0;i<14;i++)PARTICLES.push({x:d.x*TS+TS/2,y:d.y*TS,vx:(R0()-.5)*1.6,vy:-1-R0()*1.6,life:1.4,col:'#8dffb8',r:3+R0()*3,k:'mote'});
  const r=roomOf(d.x,d.y);if(r){r.solved=true;for(let y=r.y;y<r.y+r.h;y++)for(let x=r.x;x<r.x+r.w;x++)PITS.delete(K(x,y));}
}
function raiseDead(n,c){
  const S=[];for(let j=-3;j<=3;j++)for(let i=-3;i<=3;i++){const x=c.x+i,y=c.y+j,m=Math.max(Math.abs(i),Math.abs(j));if(m&&passable(x,y)&&!enemyAt(x,y)&&!(x===G.x&&y===G.y)&&!(PET&&PET.x===x&&PET.y===y)&&los(G.x,G.y,x,y))S.push([m,x,y]);}
  shuffle(S);S.sort((a,b)=>b[0]-a[0]);let e=null;
  for(let i=0;i<n&&S.length;i++){const [,x,y]=S.shift();spawnMonster(pick(['skeleton','zombie','skeleton','wraith']),x,y);e=ENEMIES[ENEMIES.length-1];e.aware=true;e.summoned=true;e.xp=Math.floor(e.xp/3);e.hp=e.maxHp=Math.ceil(e.maxHp*.7);spawnParticle(x,y,'#8dffb8',12,1.6);if(FIGHT)planFor(e);}
  if(e&&!FIGHT)beginFight(false,e);
}
// Killed, but not finished: a jar empties to bring him back.
function reviveLich(e){
  const d=pick(souls());DECOR=DECOR.filter(q=>q!==d);freeSoul(d);const n=souls().length;
  e.deaths=(e.deaths||0)+1;e.hp=Math.ceil(e.maxHp/3);e.atk+=1;e.bonusDmg=(e.bonusDmg||0)+3;e.p2=e.p3=true;e.prone=e.asleep=e.surprised=false;e.stunnedT=0;e.plan=null;
  learn('jars');spawnExplosion(e.x,e.y,3,'#8dffb8');spawnText(e.x,e.y-1,'HE RISES','#8dffb8',26);flashBanner('He rises again','#8dffb8');sfx('bosshorn');hitStop=6;shake=16;
  msg(`Somewhere, a jar goes dark. Vol'tharix stands up. ${n?`${n} jar${n>1?'s':''} still hold${n>1?'':'s'} him here.`:'There are no jars left.'}`,'warn');
  lichBlink(e);if(FIGHT)planFor(e);
}

// ── OPENINGS ──
// hits on a bare throat land half again as hard
const opened=(e,d)=>e.throat?Math.ceil(d*1.5):d;
function chokeOnBomb(e){ // a bomb thrown at a dragon that is drawing breath
  const d=roll('6d6')+G.floor*3;e.plan=null;e.breathWait=3;e.stunnedT=1;e.throat=false;
  spawnExplosion(e.x,e.y-1,2,'#ffb04a');sfx('fire');shake=Math.max(shake,16);hitStop=5;spawnText(e.x,e.y-1.2,'SWALLOWED','#ffd36b',22);
  msg(`The ${e.name} swallows the bomb!`,'loot');damageEnemy(e,d,'physical');e.throat=!e.dead;learn('choke');
}
function takeWing(e){
  if(!isDrake(e)||e.flown||e.stunnedT>0||!FIGHT||e.dead||e.hp>e.maxHp/2||e.hp<=0)return;
  e.flown=true;e.aloft=2;e.throat=false;sfx('bosshorn');shake=Math.max(shake,10);msg(`The ${e.name} takes to the air!`,'warn');spawnText(e.x,e.y-1,'takes wing','#e8dcc4',18);
  if(FIGHT)planFor(e);
}
function groundDrake(e){
  e.aloft=0;e.stunnedT=1;e.plan=null;e.throat=false;chainFx(G,e);const d=roll('4d6')+G.floor*2;
  spawnExplosion(e.x,e.y,2,'#c8bfae');shake=Math.max(shake,18);spawnText(e.x,e.y-1,'CRASH','#ffd36b',24);msg(`You haul the ${e.name} out of the sky!`,'loot');damageEnemy(e,d,'physical');e.throat=!e.dead;learn('ground');
}
function drakePlan(e){ // returns a plan, or null to let the ordinary choice stand
  const see=los(e.x,e.y,G.x,G.y);
  if(!e.aloft)return null;
  if(e.aloft===2&&see&&dist(e,G)<=7)return{k:'breath',el:e.breathType||'fire',dmg:e.breath,tiles:cone(e,G,e.big?7:5,.5)};
  return{k:'dive',dmg:'3d10+8',tiles:around(G,1)};
}
function drakeAct(e,p,cb){ // the two turns in the air
  if(p.k==='dive'){
    const c=XY(p.tiles[p.tiles.length>>1]);let b=null,bd=1e9;
    for(let y=c[1]-2;y<=c[1]+2;y++)for(let x=c[0]-2;x<=c[0]+2;x++){const d=Math.max(Math.abs(x-c[0]),Math.abs(y-c[1]))+(dist({x,y},G)?0:9);if(d<bd&&passable(x,y)&&(!enemyAt(x,y)||enemyAt(x,y)===e)&&!(x===G.x&&y===G.y)){bd=d;b=[x,y];}}
    e.aloft=0;if(b){[e.x,e.y]=b;}areaAttack(e,p,cb);return;
  }
  e.aloft=1;areaAttack(e,p,cb);
}
const breathless=e=>!e.aloft&&e.breathType==='fire'&&surfAt(e.x,e.y)==='water';
function lightFoe(e){ // a lantern held on something that feeds on life
  if(!e.lifeSteal||e.finalBoss)return false;
  flushOut(e);
  e.lit=3;spawnText(e.x,e.y-.6,'burns in the light','#ffe08a',16);msg(`The ${e.name} shrinks from the light. It cannot heal.`,'loot');learn('lit');return true;
}
// at the start of any foe's turn. True if that finished it.
function bossTick(e){
  if(e.throat&&!(e.stunnedT>0))e.throat=false;
  if(e.lit>0){e.lit--;spawnParticle(e.x,e.y,'#ffe08a',8,1.2);damageEnemy(e,(roll('1d6')+Math.floor(G.floor/2))*litHeat(),'radiant');}
  return e.dead;
}
function bossNotes(I,e,how){ // what the preview may say about an opening
  if(e.throat)I.notes.push('Its throat is bare: every hit lands half again as hard.');
  if(isDrake(e)&&e.plan&&e.plan.k==='breath'&&!e.aloft&&knows('choke')&&hasTool('bombs')&&G.bombs>0&&how!=='bombs')I.notes.push('It is drawing breath. A bomb would choke it.');
  if(e.aloft&&knows('ground')&&hasTool('hook')&&how!=='hook')I.notes.push('The hookshot would bring it down.');
  if(e.lifeSteal&&e.id!=='lich'&&!e.lit&&knows('lit')&&hasTool('lantern')&&how!=='lantern')I.notes.push('Your lantern would stop it healing.');
  if(e.id==='lich'&&knows('jars')&&souls().length)I.notes.push(`${souls().length} jar${souls().length>1?'s':''} will bring him back.`);
}

// ── PAINT ──
const jarArt=(P,k=1,glow=true)=>{P.part(curve([[-7,-40],[-14,-30],[-13,-12],[-8,-1],[8,-1],[13,-12],[14,-30],[7,-40]]),'#4b3a5e',{vol:4});P.line(curve([[-13,-26],[0,-22],[13,-26]],false),GOLD,2);P.line(curve([[-13,-13],[0,-9],[13,-13]],false),GOLD,2);
  P.part(curve([[-9,-40],[-10,-47],[-4,-54],[4,-54],[10,-47],[9,-40]]),'#6a5680',{vol:2.4});P.fill(oval(-3.4,-47,1.8,2.2),'#0c0712');P.fill(oval(3.4,-47,1.8,2.2),'#0c0712');
  if(glow){P.glow(-3.4,-47,4,'#8dffb8',.9);P.glow(3.4,-47,4,'#8dffb8',.9);}};
Object.assign(PROP_ART,{
  jar:P=>jarArt(P,1,false),
  jarstone:P=>{const c=mix(B.wall,'#7a7068',.35);P.part(curve([[-25,-2],[-27,-22],[-16,-46],[6,-52],[23,-34],[27,-10],[17,2],[-12,3]]),c,{vol:6});P.fill(curve([[-10,-8],[-13,-26],[-5,-44],[8,-40],[13,-20],[7,-6]]),'#0b0710',.9);P.at(0,-4,0,.72,()=>jarArt(P));P.line(curve([[-20,-30],[-13,-22],[-17,-10]],false),'#0d0a10',2,.8);P.glow(0,-26,24,'#8dffb8',.5);},
});
ICON_OF['🏺']=P=>P.at(0,15,0,.56,()=>jarArt(P));
Object.assign(SIGN,{jarfalse:'🏺',jarstone:'🏺',jarpit:'🏺'});
function drawJarLight(d,x,y){ // only a lantern tells a true jar from a false one
  if(!d.soul||!(d.type==='jarstone'||hasTool('lantern')||(roomOf(d.x,d.y)||{}).kind==='jarpit'))return;
  const p=.55+.3*Math.sin(torchPhase*2.2);GLOWQ.push({x,y:y-28,r:46,col:'#8dffb8',a:p},{x:x-3.4,y:y-47,r:7,col:'#8dffb8',a:.9},{x:x+3.4,y:y-47,r:7,col:'#8dffb8',a:.9});
  if(R0()<.12)PARTICLES.push({x:x+(R0()-.5)*22,y:y-30,vx:0,vy:-.5,life:.9,col:'#8dffb8',r:2.4,k:'mote'});
}
