"use strict";
// ═══════════════════════════════════════════════════════════════
//  PUZZLES — tools, and the rooms that ask for them
//  Rooms are laid out in door-relative terms: d = how deep, b = across.
// ═══════════════════════════════════════════════════════════════
let PZ=[];        // this floor's rooms: {kind, cells…, solved}
let PITS=new Set(),BOMBS=[],CHAIN=null;
const TOOLS={
  lantern:{name:'Lantern',icon:'🏮',floor:2,cost:'bonus',range:4,tip:'Light torches and oil, or set a foe aglow: your next attack on it has advantage. Its light also shows hidden cracks and bridges.',
    got:'"Cold torches will take its flame, and what is hidden will show itself."'},
  bombs:{name:'Bombs',icon:'💣',floor:4,cost:'action',range:5,tip:'Three per floor. Each goes off after your foes have moved, and breaks boulders and cracked walls.',
    got:'"Set one down and step away. Boulders and cracked walls will not argue."'},
  hook:{name:'Hookshot',icon:'🪝',floor:7,cost:'bonus',range:6,tip:'Drag small foes to you, or yourself to big ones and to iron posts. Pulls loot across pits.',
    got:'"It bites into iron posts and into flesh. One of you will move."'},
};
const hasTool=t=>!!(G.tools&&G.tools[t]);
const pitAt=(x,y)=>PITS.has(K(x,y));
const roomOf=(x,y)=>PZ.find(r=>x>=r.x&&x<r.x+r.w&&y>=r.y&&y<r.y+r.h);
const pick=a=>a[rnd(a.length)-1];

// ── CARVING ── a closed room of depth D and breadth N hung off an existing one
function carveRoom(D,N){
  const wallAt=(x,y)=>MAP[y]&&MAP[y][x]===T.WALL,C=[];
  for(let y=1;y<MH-1;y++)for(let x=1;x<MW-1;x++)if(MAP[y][x]===T.FLOOR&&!roomOf(x,y)&&dist({x,y},G)>1)for(const [dx,dy] of N4)if(wallAt(x+dx,y+dy)&&wallAt(x+dx*2,y+dy*2)&&wallAt(x+dx+dy,y+dy+dx)&&wallAt(x+dx-dy,y+dy-dx))C.push([x,y,dx,dy]);
  shuffle(C);
  for(const [ox,oy,dx,dy] of C)for(const eb of shuffle([...Array(Math.max(1,N-2)).keys()].map(i=>N>2?i+1:i))){ // never opening on a corner
    const gx=ox+dx,gy=oy+dy;
    const at=(d,b)=>[gx+dx*(d+1)+(dx?0:b-eb),gy+dy*(d+1)+(dy?0:b-eb)];
    const [ax,ay]=at(0,0),[bx,by]=at(D-1,N-1),x=Math.min(ax,bx),y=Math.min(ay,by),w=Math.abs(ax-bx)+1,h=Math.abs(ay-by)+1;
    if(x<2||y<2||x+w>MW-2||y+h>MH-2||MAP[oy][ox]!==T.FLOOR||MAP[gy][gx]!==T.WALL)continue;
    let ok=true;
    for(let j=y-1;ok&&j<=y+h;j++)for(let i=x-1;i<=x+w;i++)if(!(i===gx&&j===gy)&&MAP[j][i]!==T.WALL){ok=false;break;}
    if(!ok||decorAt(ox,oy)||PITS.has(K(ox,oy))||DOORS.some(d=>dist(d,{x:gx,y:gy})<=1||(d.x2!=null&&dist({x:d.x2,y:d.y2},{x:gx,y:gy})<=1))||SECRETS.some(s=>s.x>=x-2&&s.x<=x+w+1&&s.y>=y-2&&s.y<=y+h+1))continue;
    for(let j=y;j<y+h;j++)for(let i=x;i<x+w;i++)MAP[j][i]=T.FLOOR;
    MAP[gy][gx]=T.FLOOR;
    return {x,y,w,h,D,N,eb,door:[gx,gy],at,cells:null};
  }
  return null;
}
function fillIn(r){for(let j=r.y;j<r.y+r.h;j++)for(let i=r.x;i<r.x+r.w;i++)MAP[j][i]=T.WALL;MAP[r.door[1]][r.door[0]]=T.WALL;}
const prop=(p,type,o={})=>{const d={x:p[0],y:p[1],type,...(PROPS[type]||{}),solid:true,...o};DECOR.push(d);return d;};

// ── EACH KIND: lay out, then prove it can be done ──
// Sokoban by breadth-first search over pushes. Returns the pushes, or null.
function solveBlocks(D,N,wall,blocks,plates,start,most=24){
  const id=(d,b)=>d*N+b,free=(d,b)=>d>=0&&b>=0&&d<D&&b<N&&!wall.has(id(d,b)),goal=new Set(plates.map(p=>id(...p)));
  const reach=(bs,s)=>{const S=new Set([s]),q=[s];while(q.length){const c=q.pop(),d=c/N|0,b=c%N;for(const [x,y] of N4){const n=id(d+x,b+y);if(free(d+x,b+y)&&!bs.includes(n)&&!S.has(n)){S.add(n);q.push(n);}}}return S;};
  const s0=blocks.map(p=>id(...p)).sort((a,b)=>a-b),seenS=new Set(),q=[{bs:s0,at:id(...start),path:null,n:0}];
  for(let h=0;h<q.length&&h<9000;h++){
    const s=q[h],R=reach(s.bs,s.at);if(!R.has(id(...start)))continue; // cut off from the door: the game would reset here
    if(s.bs.every(b=>goal.has(b))){const out=[];for(let p=s.path;p;p=p.prev)out.unshift(p.push);return out;}
    if(s.n>=most)continue;
    const key=s.bs.join()+'|'+Math.min(...R);if(seenS.has(key))continue;seenS.add(key);
    s.bs.forEach((c,i)=>{const d=c/N|0,b=c%N;for(const [x,y] of N4){
      if(!free(d-x,b-y)||!R.has(id(d-x,b-y))||!free(d+x,b+y)||s.bs.includes(id(d+x,b+y)))continue;
      const bs=[...s.bs];bs[i]=id(d+x,b+y);bs.sort((a,b)=>a-b);q.push({bs,at:c,n:s.n+1,path:{prev:s.path,push:[d,b,x,y]}});}});
  }
  return null;
}
function spots(D,N,n,bad){const out=[];for(let t=0;t<200&&out.length<n;t++){const d=rnd(D)-1,b=rnd(N)-1;if(!bad(d,b)&&!out.some(o=>o[0]===d&&o[1]===b))out.push([d,b]);}return out.length===n?out:null;}
const LAYOUT={
  blocks(r){
    const {D,N,eb}=r,lever=eb+1<N?eb+1:eb-1,near=(d,b)=>(d<=1&&Math.abs(b-eb)<=1);
    const want=4+Math.floor(G.floor/3);
    for(let t=0;t<70;t++){
      const posts=spots(D,N,1+rnd(4),near);if(!posts)continue;const P=new Set(posts.map(([d,b])=>d*N+b));P.add(lever);
      const bad=(d,b)=>near(d,b)||P.has(d*N+b),blocks=spots(D,N,2,(d,b)=>bad(d,b)||d===0||b===0||d===D-1||b===N-1);if(!blocks)continue;
      const plates=spots(D,N,2,(d,b)=>bad(d,b)||blocks.some(q=>q[0]===d&&q[1]===b));if(!plates)continue;
      const way=solveBlocks(D,N,P,blocks,plates,[0,eb]);if(!way||way.length<want)continue;
      posts.forEach(p=>prop(r.at(...p),'pillar'));prop(r.at(0,lever),'reset',{interact:'pz',pz:1});
      r.start=blocks.map(p=>r.at(...p));r.start.forEach((p,i)=>prop(p,'block',{interact:'pz',pz:1,n:i}));
      r.plates=plates.map(p=>r.at(...p));r.way=way.map(([d,b,x,y])=>{const [px,py]=r.at(d,b),[qx,qy]=r.at(d+x,b+y);return [px,py,qx-px,qy-py];});r.moves=way.length;
      return true;
    }
    return false;
  },
  torches(r){
    const {D,N,eb}=r;
    for(let t=0;t<60;t++){
      const n=G.floor>=5?4:3,bad=(d,b)=>d<=1&&Math.abs(b-eb)<=1,T4=spots(D,N,n,bad);if(!T4)continue;
      const posts=spots(D,N,2+rnd(3),(d,b)=>bad(d,b)||T4.some(q=>q[0]===d&&q[1]===b))||[];
      const W=new Set([...T4,...posts].map(([d,b])=>d*N+b)),walk=s=>{const M=new Map([[s,0]]),q=[s];for(let i=0;i<q.length;i++){const c=q[i],d=c/N|0,b=c%N;for(const [x,y] of N4){const a=d+x,e=b+y,k=a*N+e;if(a>=0&&e>=0&&a<D&&e<N&&!W.has(k)&&!M.has(k)){M.set(k,M.get(c)+1);q.push(k);}}}return M;};
      const sides=T4.map(([d,b])=>N4.map(([x,y])=>[d+x,b+y]).filter(([a,e])=>a>=0&&e>=0&&a<D&&e<N&&!W.has(a*N+e)).map(([a,e])=>a*N+e)),home=walk(eb);
      if(sides.some(s=>!s.some(c=>home.has(c))))continue;
      let best=1e9;const maps=new Map(),far=c=>{if(!maps.has(c))maps.set(c,walk(c));return maps.get(c);};
      const go=(at,left,c)=>{if(c>=best)return;if(!left.length){best=c;return;}left.forEach(i=>sides[i].forEach(s=>{const m=far(at).get(s);if(m!==undefined)go(s,left.filter(j=>j!==i),c+m+1);}));};
      T4.forEach((_,i)=>sides[i].forEach(s=>{if(home.has(s))go(s,T4.map((_,j)=>j).filter(j=>j!==i),0);}));
      if(best<8||best>30)continue;
      T4.forEach(p=>prop(r.at(...p),'torch',{interact:'pz',pz:1,t:0,lcol:[255,180,90]}));posts.forEach(p=>prop(r.at(...p),'pillar'));
      r.best=best;r.limit=Math.ceil(best*1.25)+2;return true;
    }
    return false;
  },
  bridge(r){
    const {D,N,eb}=r;let b=eb,d=1;const way=[[1,b]];
    while(d<D-2){const side=rnd(3);if(side<3&&RAND()<.6){const s=RAND()<.5?-1:1,len=rnd(3);for(let i=0;i<len;i++)if(b+s>=0&&b+s<N){b+=s;way.push([d,b]);}}d++;way.push([d,b]);}
    const W=new Set(way.map(p=>K(...p)));
    r.bridge=way.map(p=>K(...r.at(...p)));
    for(let i=1;i<D-1;i++)for(let j=0;j<N;j++)if(!W.has(K(i,j)))PITS.add(K(...r.at(i,j)));
    r.prizeAt=r.at(D-1,b===0?1:b-1);return true;
  },
  boulders(r){
    const {D,N,eb}=r;
    for(let t=0;t<80;t++){
      const S=new Set();for(let d=2;d<D-1;d++)for(let b=0;b<N;b++)if(RAND()<.62)S.add(d*N+b);
      const goal=(D-1)*N+(rnd(N)-1),reach=W=>{const R=new Set([eb]),q=[eb];while(q.length){const c=q.pop(),d=c/N|0,b=c%N;for(const [x,y] of N4){const a=d+x,e=b+y,k=a*N+e;if(a>=0&&e>=0&&a<D&&e<N&&!W.has(k)&&!R.has(k)){R.add(k);q.push(k);}}}return R;};
      const blast=(W,c)=>{const o=new Set(W),d=c/N|0,b=c%N;for(let x=-1;x<=1;x++)for(let y=-1;y<=1;y++)if(b+y>=0&&b+y<N)o.delete((d+x)*N+b+y);return o;};
      if(reach(S).has(goal))continue;
      let need=0;for(const a of reach(S)){const W=blast(S,a),R=reach(W);if(R.has(goal)){need=1;break;}if(!need)for(const c of R)if(reach(blast(W,c)).has(goal)){need=2;break;}}
      if(!need||(need===1&&t<50))continue; // two well-placed bombs, of your three
      S.forEach(k=>prop(r.at(k/N|0,k%N),'boulder'));r.prizeAt=r.at(goal/N|0,goal%N);r.need=need;return true;
    }
    return false;
  },
  pits(r){ // near bank, an island with a post, far bank with another
    const {D,N,eb}=r;
    for(let t=0;t<60;t++){
      const b1=rnd(N)-1,b2=rnd(N)-1,b3=rnd(N)-1;if(b1===b2||b3===eb)continue;
      const lo=Math.min(b1,b2,b3),hi=Math.max(b1,b2,b3),keep=new Set();
      for(let b=0;b<N;b++){keep.add(K(0,b));keep.add(K(1,b));keep.add(K(D-1,b));keep.add(K(D-2,b));if(b>=lo&&b<=hi)keep.add(K(4,b));}
      keep.add(K(5,b1));
      const posts=[[5,b1],[D-1,b2],[0,b3]];
      const lure=spots(D,N,1,(d,b)=>d<6||d>D-3||b===b1||b===b2||b===b3);
      r.posts=[];for(let d=0;d<D;d++)for(let b=0;b<N;b++)if(!keep.has(K(d,b)))PITS.add(K(...r.at(d,b)));
      posts.forEach(p=>{prop(r.at(...p),'post');r.posts.push(r.at(...p));});
      if(lure&&RAND()<.6){const p=r.at(...lure[0]);PITS.delete(K(...p));prop(p,'post');r.posts.push(p);} // a post with nowhere to land
      let pb=rnd(N)-1;if(pb===b2)pb=(pb+1)%N;r.prizeAt=r.at(D-1,pb);
      if(solveHooks(r))return true;
      r.posts.forEach(p=>DECOR=DECOR.filter(d=>d.x!==p[0]||d.y!==p[1]));for(let d=0;d<D;d++)for(let b=0;b<N;b++)PITS.delete(K(...r.at(d,b)));
    }
    return false;
  },
  treasure(r){r.prizeAt=r.at(r.D-1,r.N>>1);[[r.D-1,0],[r.D-1,r.N-1]].forEach((p,i)=>ITEMS_ON.push(i?{x:r.at(...p)[0],y:r.at(...p)[1],name:'__gold',amt:25+rnd(25)+G.floor*8}:{x:r.at(...p)[0],y:r.at(...p)[1],name:pick(['Greater Potion','Scroll of Fireball',"Alchemist's Fire",'Flask of Frost'])}));return true;},
  tool(r){
    const {D,N}=r;[[2,1],[2,N-2],[D-3,1],[D-3,N-2]].forEach(p=>prop(r.at(...p),r.tool==='bombs'?'boulder':'pillar'));
    if(r.tool==='hook')[[0,0],[0,N-1],[D-1,0],[D-1,N-1]].forEach(p=>{if(Math.abs(p[1]-r.eb)>1||p[0])PITS.add(K(...r.at(...p)));});
    const [x,y]=r.at(D-3,N>>1);spawnMini(r.tool,x,y);r.prizeAt=r.at(D>>1,N>>1);return true;
  },
};
// every tile from which the hero can get somewhere by walking or by chain
function hookMoves(x,y,posts){const out=[];for(const [px,py] of posts){if((px!==x)===(py!==y))continue;const n=Math.abs(px-x)+Math.abs(py-y);if(n<2||n>TOOLS.hook.range+1)continue;const sx=Math.sign(px-x),sy=Math.sign(py-y);let ok=true;for(let i=1;i<n;i++){const a=x+sx*i,b=y+sy*i;if(!floorTile(a,b)||(decorAt(a,b)&&decorAt(a,b).solid))ok=false;}if(ok&&!pitAt(px-sx,py-sy))out.push([px-sx,py-sy]);}return out;}
function solveHooks(r){
  const s=r.at(0,r.eb),S=new Set([K(...s)]),q=[s],to=new Map();
  const goal=(x,y)=>dist({x,y},{x:r.prizeAt[0],y:r.prizeAt[1]})<=1&&(x===r.prizeAt[0]||y===r.prizeAt[1]);
  while(q.length){const [x,y]=q.pop(),L=[...N4.map(([a,b])=>[x+a,y+b]).filter(([a,b])=>roomOf2(r,a,b)&&!pitAt(a,b)&&!(decorAt(a,b)||{}).solid&&K(a,b)!==K(...r.prizeAt)),...hookMoves(x,y,r.posts)];to.set(K(x,y),L.map(p=>K(...p)));L.forEach(p=>{if(!S.has(K(...p))){S.add(K(...p));q.push(p);}});}
  const wins=[...S].filter(k=>goal(...XY(k)));if(!wins.length)return false;
  // and from wherever you can stand, the prize must still be in reach
  const back=new Set(wins);let more=true;while(more){more=false;for(const [k,L] of to)if(!back.has(k)&&L.some(n=>back.has(n))){back.add(k);more=true;}}
  return back.size===S.size;
}
const roomOf2=(r,x,y)=>x>=r.x&&x<r.x+r.w&&y>=r.y&&y<r.y+r.h;
const SIZE={blocks:[6,7],torches:[6,8],bridge:[8,6],boulders:[7,5],pits:[10,5],treasure:[3,3],tool:[8,9]};
function addRoom(kind,o={}){
  const r=[SIZE[kind],...(kind==='tool'?[[7,8],[7,7],[6,7]]:[])].reduce((a,[D,N])=>a||carveRoom(D,N),null);if(!r)return null;
  Object.assign(r,{kind,solved:false},o);
  const n=DECOR.length;if(!LAYOUT[kind](r)){DECOR.length=n;fillIn(r);return null;}
  DOORS.push({x:r.door[0],y:r.door[1],x2:null,y2:null,open:false,pz:kind,tool:o.tool,locked:kind==='treasure'});
  if(/treasure|bridge|boulders|pits/.test(kind))prize(r); // in plain sight, out of reach
  r.inside=[r.at(0,r.eb)];delete r.at;PZ.push(r);return r;
}
function layPuzzles(floor){
  PZ=[];BOMBS=[];
  if(!G.tools)G.tools={};
  delete G.inv['Small Key'];G.bombs=capped('trickster')?6:3;
  if(floor===10){layJars();return;}
  if(floor<2||floor>9)return;
  const due=Object.keys(TOOLS).find(t=>!G.tools[t]&&floor>=TOOLS[t].floor);
  if(due)addRoom('tool',{tool:due});
  const kinds=['blocks',...(hasTool('lantern')?['torches','bridge']:[]),...(hasTool('bombs')?['boulders']:[]),...(hasTool('hook')?['pits','pits']:[])];
  const L=shuffle(kinds.filter(k=>k!==G.lastPz||kinds.length===1));
  for(const k of L)if(addRoom(k)){G.lastPz=k;break;}
  if(!due&&RAND()<.35){const k=L.find(q=>!PZ.some(r=>r.kind===q));if(k)addRoom(k);}
  if(RAND()<.45&&addRoom('treasure')){ // its key lies somewhere, or some monster has it
    const foes=ENEMIES.filter(e=>!e.mini&&!e.guardian&&!e.flees&&!e.hoard);
    if(foes.length&&RAND()<.5)pick(foes).key=true;
    else for(let t=0;t<60;t++){const r=ROOMS[rnd(ROOMS.length-1)],x=r.x+rnd(r.w)-1,y=r.y+rnd(r.h)-1;if(passable(x,y)&&MAP[y][x]===T.FLOOR&&!ITEMS_ON.some(i=>i.x===x&&i.y===y)){ITEMS_ON.push({x,y,name:'Small Key'});break;}if(t===59&&foes.length)foes[0].key=true;}
  }
}
// holes in ordinary rooms: never where they could cut the floor in two
function layPits(floor){
  if(floor<3||floor>9)return;
  const cut=()=>{const S=new Set([K(G.x,G.y)]),q=[[G.x,G.y]];while(q.length){const [x,y]=q.pop();for(const [a,b] of N4){const k=K(x+a,y+b),d=decorAt(x+a,y+b);if(S.has(k)||!floorTile(x+a,y+b)||PITS.has(k)||(d&&d.solid))continue;S.add(k);q.push([x+a,y+b]);}}return S;};
  const before=cut();
  ROOMS.forEach((r,i)=>{if(!i||r.w<7||r.h<6||RAND()<.62)return;
    const x=r.x+1+rnd(r.w-4),y=r.y+1+rnd(r.h-4),add=[];
    for(const [a,b] of [[0,0],[1,0],[0,1],[1,1],[2,0],[2,1]].slice(0,3+rnd(3))){const X=x+a,Y=y+b;if(MAP[Y][X]===T.FLOOR&&!decorAt(X,Y)&&!enemyAt(X,Y)&&!trapAt(X,Y)&&!ITEMS_ON.some(q=>q.x===X&&q.y===Y)&&!(PET&&PET.x===X&&PET.y===Y)&&!(X===G.x&&Y===G.y)&&!DOORS.some(d=>dist(d,{x:X,y:Y})<=1))add.push(K(X,Y));}
    add.forEach(k=>PITS.add(k));const now=cut();
    if([...before].some(k=>!now.has(k)&&!PITS.has(k)))add.forEach(k=>PITS.delete(k));else add.forEach(k=>delete SURF[k]);
  });
}

// ── MINI-BOSSES ──
const MINI={
  lantern:{id:'wraith',name:'Snuffer',hp:36,ac:12,atk:4,dmg:'1d6+1',col:'#8fb0d0'},
  bombs:{id:'ogre',name:'Powderkeg',hp:78,ac:12,atk:5,dmg:'1d10+2',col:'#e0862c'},
  hook:{id:'orc',name:'Chainwarden',hp:150,ac:15,atk:7,dmg:'2d6+3',col:'#a9b4c0'},
};
function spawnMini(tool,x,y){
  const m=MINI[tool],late=G.floor-TOOLS[tool].floor;spawnMonster(m.id,x,y);const e=ENEMIES[ENEMIES.length-1];
  const hp=Math.floor(m.hp*(1+.13*late)*(G.diff==='hard'?1.2:1)*(1+.45*(G.ng||0)));
  Object.assign(e,{name:m.name,hp,maxHp:hp,ac:m.ac,dmg:m.dmg,atk:m.atk+Math.floor((G.floor+1)/3)+(G.ng||0),col:m.col,boss:true,mini:tool,elite:undefined,loot:null,lifeSteal:false,undead:false,xp:90*G.floor,gold:[10*G.floor,20*G.floor]});
}
function miniPlan(e){ // each fights with the tool you are about to win
  const see=los(e.x,e.y,G.x,G.y),d=dist(e,G);e.planned=(e.planned||0)+1;
  if(e.mini==='lantern'&&see&&e.planned%2===0)return{k:'storm',el:'frost',dmg:'2d6',tiles:around(G,1)};
  if(e.mini==='bombs'&&see&&e.planned%2===1)return{k:'bomb',at:[G.x,G.y]};
  if(e.mini==='hook'&&see&&d>1&&d<=7)return{k:'hook'};
  return null;
}
function drag(a,toX,toY,stop){ // pull an actor tile by tile; it meets whatever the floor holds
  let n=0;while(n++<12){
    const dx=toX-a.x,dy=toY-a.y;if(Math.max(Math.abs(dx),Math.abs(dy))<=stop)break;
    const L=(Math.abs(dx)>=Math.abs(dy)?[[Math.sign(dx),0],[0,Math.sign(dy)]]:[[0,Math.sign(dy)],[Math.sign(dx),0]]).filter(([p,q])=>p||q);
    const s=L.find(([p,q])=>{const x=a.x+p,y=a.y+q;return floorTile(x,y)&&!(decorAt(x,y)||{}).solid&&!doorClosedAt(x,y)&&!enemyAt(x,y)&&!(x===G.x&&y===G.y);});
    if(!s)break;a.x+=s[0];a.y+=s[1];
    if(a!==G){if(pitAt(a.x,a.y)){dropInPit(a,a.x-s[0],a.y-s[1]);return;}enemyTrapCheck(a);if(a.dead)return;if(footing(a,true)||a.dead)return;}
    else if(surfAt(a.x,a.y)==='fire'){footing(G,false);if(G.hp<=0)return;}
  }
}
function dropInPit(e,backX,backY){
  msg(`The ${e.name} falls into the dark!`,'loot');spawnText(e.x,e.y,'falls!','#ffd36b',19);sfx('death');
  e.x=backX;e.y=backY;e.hp=0;e.fell=true;killEnemy(e);
}
function miniAct(e,p,cb){ // plans only the mini-bosses have; true if handled
  if(p.k==='bomb'){msg('The Powderkeg lobs a bomb!','warn');fireProjectile(e,{x:p.at[0],y:p.at[1]},'#ffb04a',()=>{BOMBS.push({x:p.at[0],y:p.at[1],t:2});moveFoe(e,2,cb);});return true;}
  if(p.k==='hook'){
    if(!los(e.x,e.y,G.x,G.y)||dist(e,G)>7){moveFoe(e,foeSpeed(e),()=>dist(e,G)<=1?enemyAttack(e,cb):cb());return true;}
    chainFx(e,G);sfx('bosshorn');msg('The Chainwarden drags you in!','warn');drag(G,e.x,e.y,1);VIS=computeFOV(G.x,G.y);updateCamera();
    setTimeout(()=>{if(G.hp<=0||gameOver)return;dist(e,G)<=1?enemyAttack(e,cb):cb();},260);return true;
  }
  return false;
}

// ── BOMBS ──
const inBlast=(x,y)=>BOMBS.some(b=>Math.max(Math.abs(b.x-x),Math.abs(b.y-y))<=1);
function tickBombs(){
  if(!BOMBS.length)return;
  const due=BOMBS.filter(b=>--b.t<=0);BOMBS=BOMBS.filter(b=>b.t>0);due.forEach(blowUp);
}
function blowUp(b){
  spawnExplosion(b.x,b.y,2,'#ffb04a');sfx('fire');shake=Math.max(shake,14);
  const dmg=(roll('3d6')+G.floor*2)*flaskX();
  [...ENEMIES].forEach(e=>{if(!e.dead&&dist(e,b)<=1)damageEnemy(e,e.mini==='bombs'?dmg*2:dmg,'physical');});
  if(dist(G,b)<=1&&G.hp>0){LAST_HIT='a bomb';const d=saveForHalf(dmg,rollSavePlayer('dex',13));if(d>0)damagePlayer(d);}
  const n=DECOR.length;DECOR=DECOR.filter(d=>!(d.type==='boulder'&&dist(d,b)<=1));if(DECOR.length<n)msg('Stone bursts apart.','loot');
  DECOR.filter(d=>d.interact==='smash'&&d.type!=='oilbarrel'&&dist(d,b)<=1).forEach(d=>{DECOR=DECOR.filter(q=>q!==d);if(RAND()<.5)dropNear(d.x,d.y,pick(['Health Potion','Antidote',"Alchemist's Fire",'Flask of Oil']));});
  DECOR.filter(d=>(d.jar||d.sealed)&&dist(d,b)<=1).forEach(breakJar);
  SECRETS.forEach(s=>{if(!s.open&&dist(s,b)<=1){s.open=s.revealed=true;MAP[s.y][s.x]=T.FLOOR;msg('The blast tears open a hidden room!','loot');}});
  elementAt(b.x,b.y,'fire',1);VIS=computeFOV(G.x,G.y);
}
// foes with any sense step out of a blast before doing anything else
function dodgeBlast(e,cb){
  if(!inBlast(e.x,e.y)||e.id==='zombie'||e.finalBoss)return false;
  let best=null,bc=1e9;for(const [k,v] of flood(e,foeSpeed(e))){const [x,y]=XY(k);if(inBlast(x,y))continue;const c=v.c+dist({x,y},G)*.6;if(c<bc){bc=c;best=k;}}
  if(!best)return false;
  const [x,y]=XY(best);if(inView(e))msg(`The ${e.name} scrambles clear of the bomb.`,'sys');
  e.x=x;e.y=y;enemyTrapCheck(e);if(!e.dead)footing(e,true);
  setTimeout(()=>{if(!e.dead&&!e.prone&&dist(e,G)<=1&&G.hp>0)enemyAttack(e,cb);else cb();},160);return true;
}

// ── USING TOOLS ──
function chainFx(a,b){CHAIN={a,b:{x:b.x,y:b.y},t:1};}
function toolIntent(t,foe,I){
  const id=AIM.name,Q=TOOLS[id],d=decorAt(t.x,t.y),straight=(t.x===G.x)!==(t.y===G.y);I.kind='tool';I.using=Q.name;
  if(!foe&&!floorTile(t.x,t.y)&&!SECRETS.some(s=>s.x===t.x&&s.y===t.y))return null;
  const qc=id==='bombs'?flaskCost():Q.cost;
  if(FIGHT&&!FIGHT[qc]){I.ok=false;I.why=`No ${qc==='action'?'action':'bonus action'} left`;}
  else if(dist(t,G)>Q.range+(id==='hook'?1:0)){I.ok=false;I.why='Out of range';}
  else if(!los(G.x,G.y,t.x,t.y)){I.ok=false;I.why='Something is in the way';}
  if(id==='bombs'){I.radius=1;if(!(G.bombs>0)){I.ok=false;I.why='No bombs left on this floor';}else if(I.ok&&!foe&&(!floorTile(t.x,t.y)||(d&&d.solid)||pitAt(t.x,t.y))){I.ok=false;I.why='It needs open floor';}
    const [a,b]=span('3d6',G.floor*2),n=ENEMIES.filter(e=>!e.dead&&inView(e)&&dist(e,t)<=1).length;I.notes.push(`${a}–${b} to all beside it, after your foes move.`);if(n)I.notes.push(`${n} in the blast now.`);if(foe&&isDrake(foe)&&foe.plan&&foe.plan.k==='breath'){const [p,q]=span('6d6',G.floor*3);I.notes=[knows('choke')?`Down its throat: ${p}–${q}, and it loses its breath.`:'Its jaws are wide open…'];}if(dist(G,t)<=1)I.warn='You are standing in the blast.';}
  if(id==='lantern'){if(foe)I.notes.push('Burns 1–6. Your next attack on it has advantage.');else if(d&&d.type==='oilbarrel')I.notes.push('The barrel will explode.');else if(surfAt(t.x,t.y)==='oil')I.notes.push('The oil will catch fire.');else if(d&&d.type==='torch')I.notes.push('Lights the torch.');else return null;}
  if(id==='hook'){
    const it=ITEMS_ON.find(q=>q.x===t.x&&q.y===t.y);
    if(foe){I.notes.push(foe.aloft?(knows('ground')?'Hauls it out of the sky, stunned.':'It is up there. The chain might just reach…'):foe.big||foe.boss?'Too heavy: the chain pulls you to it.':'Drags it to you, through whatever lies between.');}
    else if(d&&d.type==='post'){I.notes.push('Pulls you across.');if(I.ok&&!straight){I.ok=false;I.why='The chain needs a straight line to a post';}else if(I.ok&&!hookMoves(G.x,G.y,[[t.x,t.y]]).length){I.ok=false;I.why='Nowhere to land';}}
    else if(it)I.notes.push('Brings it to you.');else return null;
  }
  if(foe)bossNotes(I,foe,id);
  I.go=()=>useTool(id,t,foe);return I;
}
function useTool(id,t,foe){
  const Q=TOOLS[id];AIM=null;TAPPED=null;KEYFOE=null;
  const hostile=foe||(id==='bombs'&&ENEMIES.find(e=>!e.dead&&inView(e)&&dist(e,t)<=1));
  if(!FIGHT&&hostile)beginFight(!hostile.aware,hostile);
  if(!spend(id==='bombs'?flaskCost():Q.cost))return;busy=true;
  if(id==='bombs'&&foe&&isDrake(foe)&&foe.plan&&foe.plan.k==='breath'){G.bombs--;sfx('miss');fireProjectile(G,foe,'#ffb04a',()=>{chokeOnBomb(foe);endPlayerTurn();});return;}
  if(id==='bombs'){G.bombs--;sfx('miss');fireProjectile(G,t,'#ffb04a',()=>{BOMBS.push({x:t.x,y:t.y,t:FIGHT?1:3});if(!FIGHT)msg('Hiss… three steps to get clear.','warn');endPlayerTurn();});return;}
  if(id==='lantern'){
    sfx('fire');fireProjectile(G,t,'#ffc25a',()=>{const d=decorAt(t.x,t.y);
      if(d&&d.type==='torch')lightTorch(d);
      if(foe&&(foe.decoy||foe.finalBoss)&&dispelCopies()){if(foe.decoy)foe=null;}
      if(foe&&!foe.dead){damageEnemy(foe,roll('1d6'),'fire');foe.guided=true;if(!foe.dead&&!lightFoe(foe))spawnText(foe.x,foe.y-.5,'exposed','#ffd36b',15);}
      elementAt(t.x,t.y,'fire');endPlayerTurn();});return;
  }
  sfx('bosshorn');chainFx(G,t);const d=decorAt(t.x,t.y);
  if(foe&&foe.walled)flushOut(foe);
  if(foe&&foe.aloft)groundDrake(foe);
  else if(foe){
    if(foe.big||foe.boss){drag(G,foe.x,foe.y,1);msg(`The chain hauls you to the ${foe.name}.`,'loot');}
    else{drag(foe,G.x,G.y,1);if(!foe.dead){msg(`You drag the ${foe.name} to you!`,'loot');}}
  }else if(d&&d.type==='post'){const L=hookMoves(G.x,G.y,[[t.x,t.y]])[0];if(L){G.x=L[0];G.y=L[1];}}
  else{const it=ITEMS_ON.find(q=>q.x===t.x&&q.y===t.y);if(it)pickup(it);}
  VIS=computeFOV(G.x,G.y);updateCamera();
  const it=ITEMS_ON.find(i=>i.x===G.x&&i.y===G.y);if(it)pickup(it);
  setTimeout(()=>{enterRooms();endPlayerTurn();},240);
}

// ── INSIDE THE ROOMS ──
const doorOf=r=>DOORS.find(d=>d.x===r.door[0]&&d.y===r.door[1]);
function puzzleUse(d){ // bumping a block, a switch, a torch, a prize
  const r=roomOf(d.x,d.y),dx=d.x-G.x,dy=d.y-G.y;
  if(d.type==='block'){
    const nx=d.x+dx,ny=d.y+dy;
    if((dx&&dy)||!roomOf2(r,nx,ny)||enemyAt(nx,ny)||((decorAt(nx,ny)||{}).solid&&!pitAt(nx,ny))||(PET&&!PET.downed&&PET.x===nx&&PET.y===ny)){sfx('miss');spawnText(d.x,d.y,'it will not budge','#a8998a',13);return;}
    if(!spend('action'))return;
    d.x=nx;d.y=ny;G.x+=dx;G.y+=dy;if(dx)G.face=dx;sfx('door');shake=Math.max(shake,2);dust(nx,ny);
    VIS=computeFOV(G.x,G.y);updateCamera();busy=true;
    const B=DECOR.filter(q=>q.type==='block'&&roomOf2(r,q.x,q.y)),on=r.plates.filter(p=>B.some(b=>b.x===p[0]&&b.y===p[1])).length;
    if(r.plates.some(p=>p[0]===nx&&p[1]===ny)){sfx('click');spawnText(nx,ny,'click','#8fe3b0',16);}
    if(on===r.plates.length&&!r.solved)solved(r);
    else if(!r.solved){const D=flood(G,60);if(!D.has(K(...r.inside[0]))&&K(G.x,G.y)!==K(...r.inside[0])){msg('Walled in. The stones grind back to where they began.','warn');resetBlocks(r);}}
    endPlayerTurn();return;
  }
  if(d.type==='reset'){if(!spend('action'))return;sfx('click');if(r.solved){msg('The switch has nothing left to do.','sys');return;}resetBlocks(r);msg('The stones grind back to where they began.','sys');busy=true;endPlayerTurn();return;}
  if(d.type==='torch'){
    if(!hasTool('lantern')){msg('A cold torch. It wants a flame that will not blow out.','sys');return;}
    if(d.t>0&&r.solved)return;if(!spend('bonus'))return;busy=true;lightTorch(d);endPlayerTurn();return;
  }
  if(d.jar||d.sealed){useJar(d);return;}
  if(d.prize){openPrize(d,r);return;}
  if(d.type==='pedestal'){takeTool(d,r);}
}
function resetBlocks(r){DECOR.filter(q=>q.type==='block'&&roomOf2(r,q.x,q.y)).forEach(b=>{[b.x,b.y]=r.start[b.n];});
  const on=r.start.find(p=>p[0]===G.x&&p[1]===G.y);if(on){[G.x,G.y]=r.inside[0];VIS=computeFOV(G.x,G.y);updateCamera();}sfx('door');shake=Math.max(shake,4);}
function lightTorch(d){
  const r=roomOf(d.x,d.y);d.t=r.solved?1e6:r.limit+1;d.light=true;sfx('fire');spawnParticle(d.x,d.y,'#ffb04a',10,1.4);
  const A=DECOR.filter(q=>q.type==='torch'&&roomOf2(r,q.x,q.y));
  if(!r.solved&&A.every(q=>q.t>0)){A.forEach(q=>q.t=1e6);solved(r);}
}
function solved(r){
  r.solved=true;sfx('levelup');flashBanner('Solved!','#8fe3b0');msg('Something heavy unlocks.','loot');G.solved=(G.solved||0)+1;
  if(r.kind==='blocks'||r.kind==='torches'){ // the prize rises on the free tile nearest the middle
    let best=null,bd=1e9;for(let y=r.y;y<r.y+r.h;y++)for(let x=r.x;x<r.x+r.w;x++){const m=Math.abs(x-(r.x+r.w/2))+Math.abs(y-(r.y+r.h/2));if(m<bd&&!decorAt(x,y)&&!(x===G.x&&y===G.y)&&!enemyAt(x,y)&&K(x,y)!==K(...r.inside[0])&&flood(G,60).has(K(x,y))){bd=m;best=[x,y];}}
    r.prizeAt=best||r.inside[0];prize(r);
  }
  G.xp+=30*G.floor;spawnText(G.x,G.y-.6,`+${30*G.floor} XP`,'#f0d472',16);checkLevelUp();
}
function prize(r){prop(r.prizeAt,'chest',{interact:'pz',pz:1,prize:true,light:true,lcol:[255,214,120]});flash(r.prizeAt[0],r.prizeAt[1],'#ffd66a',4,1);spawnParticle(r.prizeAt[0],r.prizeAt[1],'#ffd66a',20,2);}
function openPrize(d,r){
  if(FIGHT&&!spend('action'))return;busy=true;
  DECOR=DECOR.filter(q=>q!==d);sfx('gold');spawnParticle(d.x,d.y,'#f0d472',30,2.8);
  const n=makeVariant(pick(ELITE_GEAR),RAND()<.12+.05*G.floor?'legendary':'rare'),gold=20+rnd(20)+G.floor*8;
  dropNear(d.x,d.y,n);if(RAND()<.6)dropNear(d.x,d.y,pick(['Greater Potion','Scroll of Healing','Scroll of Fireball',"Alchemist's Fire",'Potion of Giants']));
  G.gold+=gold;spawnText(d.x,d.y-.6,`+${gold}g`,'#c9a227',15);msg(`A ${n}, and ${gold} gold!`,'loot');
  if((r.kind==='pits'||r.kind==='bridge')&&!r.solved){r.solved=true;G.solved=(G.solved||0)+1;for(let y=r.y;y<r.y+r.h;y++)for(let x=r.x;x<r.x+r.w;x++)PITS.delete(K(x,y));msg('Stone slides over the pits. The way back is easy.','loot');flashBanner('Solved!','#8fe3b0');}
  else if(!r.solved){r.solved=true;G.solved=(G.solved||0)+1;}
  updateSidebar();endPlayerTurn();
}
function takeTool(d,r){
  const Q=TOOLS[r.tool];G.tools[r.tool]=true;DECOR=DECOR.filter(q=>q!==d);G.hold={icon:Q.icon,t:2600};
  sfx('victory');flashBanner(`The ${Q.name}!`,'#ffd66a');spawnParticle(G.x,G.y-1,'#ffd66a',30,2.4);if(r.tool==='bombs')G.bombs=3;
  updateSidebar();setTimeout(()=>startDialogue([[`You found the ${Q.name}`,Q.icon,Q.got],[`You found the ${Q.name}`,Q.icon,Q.tip+' You will find it on the bar below.']],()=>{if(!FIGHT)endPlayerTurn();}),700);
}
// called after every step the hero takes
function enterRooms(){
  const r=roomOf(G.x,G.y);if(!r)return;
  if(!r.entered){r.entered=true;msg({blocks:'Two heavy stones, two worn plates in the floor. A switch by the door puts things back.',torches:`Cold torches. Light them all before the first burns out: you have ${r.limit} steps.`,bridge:'A chasm. Your lantern catches the edge of something that is not quite there.',boulders:'Boulders choke the room. Something glints beyond.',pits:'Pits, and iron posts beyond them. The chain needs a straight line.',treasure:'A quiet, locked-away little room.',tool:'The door slams shut behind you!',jarfalse:hasTool('lantern')?'Five jars. In your lantern\'s light, one of them is looking back.':'Five jars, all alike. One of them hums.',jarstone:'A jar, sealed in living stone. It hums with his voice.',jarpit:'A jar on an island in the dark. An arrow, a spell or a flask would reach it.'}[r.kind],r.kind==='tool'?'warn':'magic');}
  if(r.kind==='tool'&&!r.solved){const d=doorOf(r),e=ENEMIES.find(q=>q.mini===r.tool&&!q.dead&&!q.roam);if(e&&d.open){d.open=false;d.sealed=true;sfx('door');shake=Math.max(shake,8);if(PET&&!PET.downed&&!roomOf2(r,PET.x,PET.y)){const s=N4.map(([a,b])=>[G.x+a,G.y+b]).find(([a,b])=>passable(a,b)&&!enemyAt(a,b));if(s)[PET.x,PET.y]=s;}VIS=computeFOV(G.x,G.y);e.aware=true;if(!FIGHT)beginFight(false,e);}}
}
function tickPuzzles(){ // once a turn
  tickBombs();
  PZ.forEach(r=>{
    if(r.kind==='torches'&&!r.solved)DECOR.forEach(d=>{if(d.type==='torch'&&d.t>0&&roomOf2(r,d.x,d.y)&&--d.t<=0){d.light=false;sfx('miss');if(inView(d))spawnText(d.x,d.y,'goes out','#a8998a',13);}});
  });
}
function miniDown(e){if(e.roam)return;const r=PZ.find(q=>q.tool===e.mini);if(!r)return;r.solved=true;const d=doorOf(r);d.sealed=false;d.open=true;
  if(decorAt(...r.prizeAt)||enemyAt(...r.prizeAt)||(G.x===r.prizeAt[0]&&G.y===r.prizeAt[1])){const s=[...flood(G,8)].map(([k])=>XY(k)).find(([x,y])=>roomOf2(r,x,y)&&!(x===G.x&&y===G.y)&&!enemyAt(x,y));if(s)r.prizeAt=s;}
  prop(r.prizeAt,'pedestal',{interact:'pz',pz:1,light:true,lcol:[255,220,140],tool:e.mini});msg('The door grinds open. Something waits on a pedestal.','loot');}
function tryDoor2(d){ // true if this door will not simply open
  if(d.sealed){msg('Sealed. Not while its master stands.','warn');sfx('miss');return true;}
  if(d.locked){if(G.inv['Small Key']>0){delete G.inv['Small Key'];d.locked=false;sfx('gold');msg('The small key turns.','loot');return false;}msg('Locked. A small key would fit, and it is somewhere on this floor.','sys');sfx('miss');return true;}
  return false;
}

// ── PAINTING ──
Object.assign(PROP_ART,{
  block:P=>{const c=mix(B.wall,'#8a7f78',.4);P.part(box(-22,-40,44,41,3),dark(c,.1),{vol:4});P.part(box(-22,-46,44,34,3),c,{vol:3.4});P.line(box(-16,-41,32,24,2),dark(c,.5),1.6,.8);P.part(poly([[0,-38],[10,-29],[0,-20],[-10,-29]]),mix(c,GOLD,.45),{vol:1.6});},
  reset:P=>{P.part(box(-12,-9,24,10,2),'#5b5764',{vol:2});P.part(limb([[0,-8,1.8],[8,-26,1.5]]),'#8a8f98',{vol:.9});P.part(oval(9,-28,4.2),'#b5443a',{vol:1.6});},
  torch:P=>{P.part(box(-10,-6,20,7,1.6),'#4c4853',{vol:1.6});P.part(limb([[0,-5,2.6],[0,-34,2.2]]),'#5f5a66',{vol:1.4});P.part(curve([[-10,-42],[10,-42],[6,-31],[-6,-31]]),'#77717e',{vol:2});P.part(oval(0,-42,10,3),'#241c1e',{vol:.9});},
  boulder:P=>{const c=mix(B.wall,'#7a7068',.4);P.part(curve([[-21,-3],[-23,-19],[-12,-35],[6,-38],[20,-27],[23,-9],[14,2],[-10,3]]),c,{vol:6});P.line(curve([[-6,-35],[-1,-24],[-8,-15],[1,-6]],false),'#0d0a10',2,.85);P.line(curve([[-1,-24],[10,-20],[14,-10]],false),'#0d0a10',1.5,.75);},
  post:P=>{P.part(box(-11,-7,22,8,2),'#4d4a55',{vol:1.8});P.part(limb([[0,-5,5],[0,-38,4.4]]),'#737986',{vol:2.4});P.part(oval(0,-41,7,5),'#8d94a2',{vol:2});for(const y of[-14,-26])P.line(poly([[-6,y],[6,y]]),'#2a2830',2);P.line(oval(0,-33,8.6,3.4),GOLD,2);},
  pedestal:P=>{const c='#8a8494';P.part(box(-17,-7,34,8,2),dark(c,.12),{vol:2});P.part(curve([[-9,-7],[-7,-24],[7,-24],[9,-7]]),c,{vol:2.6});P.part(box(-14,-29,28,6,2),light(c,.1),{vol:1.6});P.glow(0,-42,26,'#ffd66a',.6);},
});
ITEM_ART['Small Key']=P=>{const r=oval(-6,-6,5.4);P.line(r,'#2a1a08',5.4);P.line(r,'#e0b64a',3.4);P.part(poly([[-3,-1],[-1,-3],[12,10],[10,12]]),'#e0b64a',{vol:1});P.part(poly([[6,8],[9,5],[12,8],[9,11]]),'#e0b64a',{vol:.8});P.glow(0,0,12,'#ffe08a',.5);};
Object.assign(ICON_OF,{
  '🏮':P=>{P.line(curve([[-5,-9],[0,-16],[5,-9]],false),'#c9a55a',2);P.part(box(-7,-10,14,4,1),'#8d6c36',{vol:1});P.part(box(-8,-6,16,16,2),'#ffcf6a',{vol:2.4,hi:'#fff'});P.part(curve([[0,-4],[3.6,2],[2.6,7],[-2.6,7],[-3.6,2]]),'#ff8a2e',{vol:1});for(const x of[-8,-1,6])P.fill(box(x,-6,2,16,.4),'#6d4d22');P.part(box(-9,10,18,4,1),'#8d6c36',{vol:1});P.glow(0,2,14,'#ffb84a',.5);},
  '💣':P=>{P.part(oval(-1,3,10.6),'#3a3946',{vol:3.4,hi:'#cfd6e6'});P.part(box(2,-10,7,6,1),'#5b5a68',{vol:1});P.line(curve([[6,-10],[8,-15],[13,-14]],false),'#a9855a',2.2);P.glow(13,-14,7,'#ff9a3a',1);},
  '🪝':P=>{P.line(curve([[-13,13],[-7,7],[-3,3]],false),'#14111a',5);P.line(curve([[-13,13],[-7,7],[-3,3]],false),'#8d94a2',2.8);P.part(limb([[-4,4,2.4],[6,-6,2.2]]),'#a9b2c0',{vol:1.2});P.part(curve([[4,-4],[3,-13],[13,-14],[14,-4],[10,-1],[11,-9],[7,-9]]),'#b9c4cf',{vol:1.6});},
  '🧩':P=>{P.part(box(-11,-11,22,22,2.4),'#8a7f78',{vol:3});P.part(poly([[0,-7],[7,0],[0,7],[-7,0]]),GOLD,{vol:1.4});},
  '🔑':P=>ITEM_ART['Small Key'](P),
});
const SIGN={blocks:'🧩',torches:'🔥',bridge:'🏮',boulders:'💣',pits:'🪝',treasure:'🔑',tool:'💀'};
function drawPits(){
  const lamp=hasTool('lantern'),S=[];
  PITS.forEach(k=>{const [x,y]=XY(k);if(seen(x,y))S.push([x,y,false]);});
  PZ.forEach(r=>{if(r.kind==='bridge'&&!r.solved)r.bridge.forEach(k=>{const [x,y]=XY(k);if(seen(x,y))S.push([x,y,true]);});});
  if(!S.length)return;const dark2=new Set(S.map(([x,y])=>K(x,y)));
  S.forEach(([x,y,b])=>{const X=x*TS,Y=y*TS;ctx.fillStyle='#030206';ctx.fillRect(X,Y,TS+.6,TS+.6);
    if(!dark2.has(K(x,y-1))){const t=TEX.t;ctx.drawImage(TEX.wall,(x%TT)*t,0,t,TEX.wh,X,Y,TS+.6,TS*.86);const g=ctx.createLinearGradient(0,Y,0,Y+TS*.9);g.addColorStop(0,'rgba(3,2,6,.12)');g.addColorStop(.45,'rgba(3,2,6,.62)');g.addColorStop(1,'#030206');ctx.fillStyle=g;ctx.fillRect(X,Y,TS+.6,TS*.9);}
    ctx.fillStyle=rgba(light(B.wall,.4),.9);if(!dark2.has(K(x,y-1)))ctx.fillRect(X,Y-1,TS+.6,2.4);if(!dark2.has(K(x-1,y)))ctx.fillRect(X-1,Y,2.4,TS);if(!dark2.has(K(x+1,y)))ctx.fillRect(X+TS-1,Y,2.4,TS);if(!dark2.has(K(x,y+1)))ctx.fillRect(X,Y+TS-1.4,TS+.6,2.8);
    if(b&&lamp){const d=Math.hypot(x-(G.rx??G.x),y-(G.ry??G.y)),a=Math.max(0,Math.min(1,2.9-d));if(a>0){ctx.globalAlpha=a*(.72+.14*Math.sin(torchPhase*2+x));ctx.fillStyle='#5f86a8';ctx.fillRect(X+3,Y+3,TS-6,TS-6);ctx.strokeStyle='#cfeaff';ctx.lineWidth=1.6;ctx.strokeRect(X+3,Y+3,TS-6,TS-6);ctx.beginPath();ctx.moveTo(X+3,Y+TS/2);ctx.lineTo(X+TS-3,Y+TS/2);ctx.stroke();ctx.globalAlpha=1;}}
  });
}
function drawPuzzleFloor(){
  drawPits();
  PZ.forEach(r=>{if(r.plates)r.plates.forEach(([x,y])=>{if(!seen(x,y))return;const on=DECOR.some(d=>d.type==='block'&&d.x===x&&d.y===y),X=x*TS,Y=y*TS;ctx.fillStyle='rgba(10,6,12,.6)';ctx.fillRect(X+5,Y+5,TS-10,TS-10);ctx.strokeStyle=on?'#8fe3b0':'#d9a94a';ctx.lineWidth=3;ctx.strokeRect(X+8,Y+8,TS-16,TS-16);ctx.beginPath();ctx.moveTo(X+TS/2,Y+15);ctx.lineTo(X+TS-15,Y+TS/2);ctx.lineTo(X+TS/2,Y+TS-15);ctx.lineTo(X+15,Y+TS/2);ctx.closePath();ctx.stroke();});});
  BOMBS.forEach(b=>{const p=.5+.5*Math.sin(torchPhase*(b.t<=1?9:4)),X=(b.x-1)*TS,Y=(b.y-1)*TS;ctx.save();ctx.beginPath();for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++)if(floorTile(b.x+i,b.y+j))ctx.rect((b.x+i)*TS,(b.y+j)*TS,TS,TS);ctx.fillStyle=`rgba(210,120,20,${.2+.14*p})`;ctx.fill();ctx.clip();ctx.strokeStyle=`rgba(255,186,80,${.4+.3*p})`;ctx.lineWidth=5;ctx.beginPath();for(let i=X-TS*3;i<X+TS*3;i+=19){ctx.moveTo(i,Y+TS*3);ctx.lineTo(i+TS*3,Y);}ctx.stroke();ctx.restore();});
}
function drawPuzzleTop(){ // signs over doors, bombs, the chain, a trophy held high
  DOORS.forEach(d=>{if(!d.pz||d.open||!seen(d.x,d.y))return;const y=d.y*TS-(isWall(d.x-1,d.y)?34:44),x=d.x*TS+TS/2;ctx.fillStyle='rgba(14,8,16,.88)';ctx.strokeStyle=d.pz==='tool'?'#e0533a':'#c9a55a';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(x-15,y-15);ctx.lineTo(x+15,y-15);ctx.lineTo(x+15,y+6);ctx.lineTo(x,y+17);ctx.lineTo(x-15,y+6);ctx.closePath();ctx.fill();ctx.stroke();drawIconAt(SIGN[d.pz],x,y-2,24);});
  BOMBS.forEach(b=>{const x=b.x*TS+TS/2,y=b.y*TS+TS/2;drawIconAt('💣',x,y,34*(1+.08*Math.sin(torchPhase*9)));ctx.font='700 20px "Grenze Gotisch",serif';ctx.textAlign='center';ctx.lineWidth=4;ctx.strokeStyle='#14080a';ctx.strokeText(b.t,x,y-22);ctx.fillStyle='#ffd36b';ctx.fillText(b.t,x,y-22);});
  if(CHAIN){const a=CHAIN.a,x0=(a.rx??a.x)*TS+TS/2,y0=(a.ry??a.y)*TS+TS*.35,x1=CHAIN.b.x*TS+TS/2,y1=CHAIN.b.y*TS+TS*.35,n=Math.max(2,Math.hypot(x1-x0,y1-y0)/11|0);CHAIN.t-=.035;ctx.globalAlpha=Math.max(0,Math.min(1,CHAIN.t*2));for(let i=0;i<=n;i++){const x=x0+(x1-x0)*i/n,y=y0+(y1-y0)*i/n;ctx.strokeStyle='#14111a';ctx.lineWidth=5;ctx.beginPath();ctx.ellipse(x,y,i&1?5:2.6,3.4,Math.atan2(y1-y0,x1-x0),0,6.3);ctx.stroke();ctx.strokeStyle='#c3ccd8';ctx.lineWidth=2.4;ctx.stroke();}ctx.globalAlpha=1;if(CHAIN.t<=0)CHAIN=null;}
  if(G.hold&&G.hold.t>0){G.hold.t-=16;const x=(G.rx??G.x)*TS+TS/2,y=(G.ry??G.y)*TS-62;glowAt(x,y,60,'#ffd66a',.5);ctx.globalAlpha=1;drawIconAt(G.hold.icon,x,y,46);}
}
