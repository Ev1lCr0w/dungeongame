// ═══════════════════════════════════════════════════════════════
//  THUMB STICK: touch the map and drag to walk. Exploring only; fights are played by tapping tiles.
// ═══════════════════════════════════════════════════════════════
const STICK_DEAD=14,STICK_REACH=52,STICK_PACE=120,STICK_FIRST=230; // px, px, ms between steps, ms after the first step from rest (so a flick is one tile)
let STICK=null;       // {id, x, y: centre, dir, halted, steps, seen, hp, dragged}
let stickLift=-1e9;   // when a drag last ended, so that lifting the thumb is not also a tap
let stickNextT=0,stickHintT=0;
const stickFree=()=>!FIGHT&&!DLG&&!gameOver&&!overlayOpen();

// which way the thumb leans. Near a diagonal, hold the heading already taken
function stickDir(dx,dy,was){
  if(Math.hypot(dx,dy)<STICK_DEAD)return null;
  const ax=Math.abs(dx),ay=Math.abs(dy);
  if(was&&Math.max(ax,ay)<Math.min(ax,ay)*1.35&&dx*was[0]+dy*was[1]>0)return was;
  return ax>=ay?[Math.sign(dx),0]:[0,Math.sign(dy)];
}
function stickEnd(){
  if(!STICK)return;
  if(STICK.dragged)stickLift=performance.now();
  STICK=null;document.getElementById('m-stick').style.display='none';
}
function stickMove(e){
  const s=STICK,b=canvas.getBoundingClientRect(),px=e.clientX-b.left,py=e.clientY-b.top;
  let dx=px-s.x,dy=py-s.y;const d=Math.hypot(dx,dy),dir=stickDir(dx,dy,s.dir);
  if(d>STICK_REACH){const k=1-STICK_REACH/d;s.x+=dx*k;s.y+=dy*k;dx=px-s.x;dy=py-s.y;} // the ring trails a long drag, so turning back is quick
  if(!dir){s.dir=null;}
  else if(!s.dir||dir[0]!==s.dir[0]||dir[1]!==s.dir[1]){ // a new push
    Object.assign(s,{rest:!s.dir,dir,halted:false,steps:0,hp:G.hp,seen:new Set(ENEMIES.filter(inView))});
    if(!s.dragged){s.dragged=true;AUTO=false;WALK=null;TAPPED=null;KEYFOE=null;if(!OPTS.stick){OPTS.stick=true;optsSave();}}
    stickTick(performance.now());
  }
  if(!STICK||!s.dragged)return;
  const el=document.getElementById('m-stick');el.style.display='block';el.style.transform=`translate(${s.x}px,${s.y}px)`;
  el.firstElementChild.style.transform=`translate(${dx}px,${dy}px)`;
}
function stickTick(now){ // called every frame
  const hint=document.getElementById('stick-hint'),show=MOBILE&&!OPTS.stick&&stickFree()&&stickHintT<8000;
  if(show)stickHintT+=16;
  if(hint.classList.contains('on')!==show)hint.classList.toggle('on',show);
  const s=STICK;if(!s)return;
  if(!stickFree()){stickEnd();return;}
  if(!s.dir||s.halted)return;
  const fresh=ENEMIES.filter(e=>!e.dead&&inView(e)&&!s.seen.has(e));
  if(fresh.length||G.hp<s.hp){s.halted=true;return;}
  s.hp=G.hp;
  if(busy||now<stickNextT)return;
  const [dx,dy]=s.dir,x=G.x+dx,y=G.y+dy,d=decorAt(x,y);
  if(enemyAt(x,y)||(d&&d.interact)||SECRETS.some(q=>q.x===x&&q.y===y&&q.revealed&&!q.open))s.halted=true; // use it once, not over and over
  stickNextT=now+(s.rest&&!s.steps?STICK_FIRST:STICK_PACE);s.steps++;
  const door=doorClosedAt(x,y),ox=G.x,oy=G.y;
  tryMove(dx,dy);
  if(G.x===ox&&G.y===oy&&!(door&&door.open))s.halted=true; // a wall, a pit, a locked door: say so once
}
function bindStick(){
  const st=document.getElementById('stage');
  st.addEventListener('pointerdown',e=>{
    stickLift=-1e9;
    if(e.pointerType==='mouse'||STICK||e.target!==canvas||!stickFree())return;
    const b=canvas.getBoundingClientRect();
    STICK={id:e.pointerId,x:e.clientX-b.left,y:e.clientY-b.top,dir:null,dragged:false};
  });
  st.addEventListener('pointermove',e=>{if(STICK&&e.pointerId===STICK.id){if(stickFree())stickMove(e);else stickEnd();}});
  st.addEventListener('pointerup',e=>{
    const s=STICK;if(!s||e.pointerId!==s.id)return;
    if(s.dir&&!s.halted&&!s.steps)QUEUED={act:tryMove,dx:s.dir[0],dy:s.dir[1],at:performance.now()}; // a flick made mid-turn still counts
    stickEnd();
  });
  st.addEventListener('pointercancel',e=>{if(STICK&&e.pointerId===STICK.id)stickEnd();});
  st.addEventListener('click',e=>{if(performance.now()-stickLift<350&&e.target===canvas)e.stopImmediatePropagation();},true);
  addEventListener('blur',stickEnd);document.addEventListener('visibilitychange',stickEnd);
}
