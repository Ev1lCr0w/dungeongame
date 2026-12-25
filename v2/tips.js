"use strict";
// ═══════════════════════════════════════════════════════════════
//  TIPS — one short thing, said once, when it is right in front of you
//  Tips only watch. They never pause the game, take a tap or change a rule.
// ═══════════════════════════════════════════════════════════════
let TIP=null;          // {id, at:{x,y}|a foe|G, turn, t: when shown, off:[x,y] from its subject}
let tipTurnN=0,tipLast=-99,tipCheckT=0,tipFloor={f:0,n:0};
const TIPS_A_FLOOR=2,URGENT=/^(step|potion)$/,TREAT=/^(shove|flask|oil|water)$/; // treats are the best of the game, and never crowded out
const tipTurn=()=>{tipTurnN++;};
const tipsOn=()=>OPTS.tips===true||(OPTS.tips===undefined&&!achvLoad().lichslayer);
const tipSeen=id=>(OPTS.tipsDone||{})[id]||0; // 1: shown once and let go, 2: learned, or let go twice
function tipMark(id,n){OPTS.tipsDone={...(OPTS.tipsDone||{}),[id]:n};optsSave();}
function did(id){ // you just did this, so there is no need to say it
  if(tipSeen(id)<2)tipMark(id,2);if(TIP&&TIP.id===id)hideTip();
}
function hideTip(){TIP=null;const el=document.getElementById('tip-note');if(el)el.classList.remove('on');}
function resetTips(){OPTS.tips=true;OPTS.tipsDone={};optsSave();tipLast=-99;}

// ── WHAT IS IN FRONT OF YOU ──
const tipFoes=()=>ENEMIES.filter(e=>!e.dead&&!e.flees&&!gone(e)&&inView(e));
const canHit=(e,n)=>dist(e,G)<=n&&los(G.x,G.y,e.x,e.y);
const holding=el=>Object.keys(G.inv).find(n=>G.inv[n]>0&&ITEMS[n]&&((ITEMS[n].use==='throw'&&ITEMS[n].el===el)||(ITEMS[n].use==='scroll'&&(SPELLS[ITEMS[n].spell]||{}).vfx===el)));
const casting=el=>allSpells().find(n=>SPELLS[n].vfx===el&&!SPELLS[n].self&&spellCost(n)<=(G.slots||0)&&!(SPELLS[n].limit&&usesLeft(n)<=0));
const means=el=>{const c=casting(el),h=holding(el);return c||h;};
const freeAct=()=>FIGHT&&FIGHT.action&&!FIGHT.over;
const beside=e=>mdist(e,G)===1;
function oilNear(e){ // the oil a foe stands in or next to, but not oil that you stand in too
  if(surfAt(G.x,G.y)==='oil')return null;
  for(const [a,b] of [[0,0],...N4]){const x=e.x+a,y=e.y+b,d=decorAt(x,y);if((surfAt(x,y)==='oil'&&dist({x,y},G)>1)||(d&&d.type==='oilbarrel'&&dist(d,G)>2))return{x,y};}
  return null;
}
const TIPS=[ // soonest wanted first. when() gives what the tip is about, or nothing
  {id:'step',text:'This is about to be hit. Step off.',when:()=>FIGHT&&!FIGHT.over&&FIGHT.move>0&&VIEW.tele.has(K(G.x,G.y))&&G},
  {id:'potion',text:()=>`You are badly hurt. A potion${MOBILE?', in Items,':''} takes only a bonus action.`,when:()=>FIGHT&&FIGHT.bonus&&G.hp<G.maxHp*.5&&quickPotion()&&G},
  {id:'shove',text:()=>`Shove it${MOBILE?', from Skills':': hold Shift and move into it'}. That costs only a bonus action.`,when:()=>FIGHT&&FIGHT.bonus&&tipFoes().find(e=>alert(e)&&beside(e)&&!e.big&&!e.boss&&!e.aloft&&!/^Pushes/.test(shoveNote(e)))},
  {id:'flask',text:()=>`One ${flaskFor()||'flask'} would catch them both.${MOBILE?' Look in Items.':''}`,when:()=>{
    if(!FIGHT||!FIGHT[flaskCost()]||!flaskFor())return null;const F=tipFoes();return F.find(e=>canHit(e,6)&&dist(e,G)>1&&F.some(o=>o!==e&&dist(o,e)<=1));}},
  {id:'oil',text:'Fire would light that oil.',when:()=>{if(!freeAct()||!means('fire'))return null;for(const e of tipFoes())if(canHit(e,6)){const o=oilNear(e);if(o)return o;}return null;}},
  {id:'water',text:'Lightning runs through water.',when:()=>freeAct()&&means('lightning')&&surfAt(G.x,G.y)!=='water'&&tipFoes().find(e=>canHit(e,7)&&surfAt(e.x,e.y)==='water')},
  {id:'plan',text:'Its next move is shown above its head.',when:()=>FIGHT&&tipFoes().find(e=>alert(e)&&e.plan&&canAct(e))},
  {id:'leave',text:'Leaving its reach gives it a free hit.',when:()=>FIGHT&&!FIGHT.over&&!FIGHT.action&&!FIGHT.strikes&&FIGHT.move>0&&!G.disengaged&&!pw('Slippery')&&tipFoes().find(e=>alert(e)&&canAct(e)&&!e.reacted&&dist(e,G)<=1)},
  {id:'spare',text:'You can still move, and you have a bonus action.',when:()=>FIGHT&&!FIGHT.over&&!FIGHT.action&&!FIGHT.strikes&&FIGHT.move>0&&FIGHT.bonus&&G},
  {id:'ambush',text:'It has not noticed you. Strike first and it loses a turn.',when:()=>!FIGHT&&!ENEMIES.some(alert)&&tipFoes().find(e=>!e.asleep&&dist(e,G)<=7)},
  {id:'rest',text:()=>`You can rest here, ${restsPerFloor()>1?'twice':'once'} a floor.`,when:()=>!FIGHT&&G.hp<G.maxHp*.6&&(G.rests??2)>0&&!tipFoes().length&&G},
  {id:'door',text:()=>MOBILE?'Walk into a door to open it.':'Click to walk, or use WASD. Walk into a door to open it.',when:()=>!FIGHT&&G.floor<=2&&(DOORS.filter(d=>!d.open&&!d.pz&&VIS[d.y]&&VIS[d.y][d.x]).sort((a,b)=>dist(a,G)-dist(b,G))[0]||(!MOBILE&&tipTurnN<3?G:null))},
];
const flaskFor=()=>["Alchemist's Fire",'Flask of Frost'].find(n=>G.inv[n]>0);

function tipCheck(now){
  if(!tipsOn()){if(TIP)hideTip();return;}
  if(busy||DLG||gameOver||overlayOpen()||!G.cls)return;
  if(TIP){
    const T=TIPS.find(t=>t.id===TIP.id),at=T.when(),old=now-TIP.t>5000&&tipTurnN-TIP.turn>=2;
    if(at&&!old){if(at!==TIP.at){TIP.at=at;TIP.off=null;}return;}
    // gone before it could be read: say it again another time
    if(now-TIP.t>1500)tipMark(TIP.id,Math.min(2,tipSeen(TIP.id)+1));
    tipLast=tipTurnN;hideTip();return;
  }
  const gap=tipTurnN-tipLast,f=G.floor+'/'+(G.ng||0);if(gap<1)return;if(tipFloor.f!==f)tipFloor={f,n:0};
  for(const T of TIPS){
    if(tipSeen(T.id)>=2||(!URGENT.test(T.id)&&(gap<(FIGHT?2:12)||(!TREAT.test(T.id)&&tipFloor.n>=TIPS_A_FLOOR))))continue;const at=T.when();if(!at)continue;
    if(!TREAT.test(T.id))tipFloor.n++;TIP={id:T.id,at,turn:tipTurnN,t:now,off:null};const el=document.getElementById('tip-note');el.textContent=typeof T.text==='function'?T.text():T.text;el.classList.add('on');return;
  }
}
function drawTip(now){ // every frame: keep the note by its subject, and light that up
  if(now-tipCheckT>200){tipCheckT=now;tipCheck(now);}
  if(!TIP)return;
  if(overlayOpen()||DLG){document.getElementById('tip-note').classList.remove('on');return;}
  const el=document.getElementById('tip-note'),a=TIP.at,x=(a.rx??a.x),y=(a.ry??a.y),X=((x+.5)*TS-camX)*ZOOM,Y=((y+.4)*TS-camY)*ZOOM;el.classList.add('on');
  if(!TIP.off||TIP.offTurn!==tipTurnN){const f=document.getElementById('forecast'),r=f.style.display==='block'&&f.getBoundingClientRect(),s=canvas.getBoundingClientRect(),[bx,by]=besideSpot(el,{x,y},/dragon$/.test(a.id||''),r?[[r.left-s.left,r.top-s.top,r.width,r.height]]:[]);TIP.off=[bx-X,by-Y];TIP.offTurn=tipTurnN;}
  const w=el.offsetWidth,h=el.offsetHeight,[top,foot]=clearView();
  el.style.transform=`translate(${Math.round(Math.max(8,Math.min(VW*ZOOM-w-8,X+TIP.off[0])))}px,${Math.round(Math.max(top,Math.min(foot-h,Y+TIP.off[1])))}px)`;
  const p=.5+.5*Math.sin(now/320);GLOWQ.push({x:(x+.5)*TS,y:(y+.45)*TS,r:46+6*p,col:'#ffd66a',a:.28+.22*p});
}
