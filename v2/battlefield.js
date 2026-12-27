"use strict";
// ═══════════════════════════════════════════════════════════════
//  BATTLEFIELD — a fight you can read: reach, danger, plans and odds.
//  Marks mean one thing each: blue is where you may go, dotted orange is where foes can reach,
//  stripes are about to be hit. Colour is never the only sign, and the pair suits colour-blind eyes.
// ═══════════════════════════════════════════════════════════════
const SAFE='#8fc8ff',HURT='#e0533a',GILT='#ffe3a0';
let NOW=null,NOWKEY='',VIEWN=0; // the intent under the pointer, and what it was worked out from

// ── ON THE FLOOR (painted before anyone stands on it) ──
function surfPath(keys,r){ // one soft shape for a whole pool
  ctx.beginPath();for(const k of keys){const [x,y]=XY(k),X=x*TS+TS/2,Y=y*TS+TS/2;ctx.moveTo(X+r,Y);ctx.arc(X,Y,r,0,6.29);for(let i=0;i<3;i++){const h=tileHash(x*3+i,y*5+i)*6.28,q=r*.5;ctx.moveTo(X+Math.cos(h)*r*.66+q,Y+Math.sin(h)*r*.66);ctx.arc(X+Math.cos(h)*r*.66,Y+Math.sin(h)*r*.66,q,0,6.29);}for(const [a,b] of[[1,0],[0,1]])if(keys.has(K(x+a,y+b)))a?ctx.rect(X,Y-r*.86,TS,r*1.72):ctx.rect(X-r*.86,Y,r*1.72,TS);if(keys.has(K(x+1,y))&&keys.has(K(x,y+1))&&keys.has(K(x+1,y+1)))ctx.rect(X,Y,TS,TS);}
}
function drawSurfaces(){
  const S={oil:new Set(),ice:new Set(),water:new Set(),fire:new Set()};
  for(const k in SURF){const [x,y]=XY(k);if(seen(x,y)&&S[SURF[k].k])S[SURF[k].k].add(k);}
  const t=torchPhase;
  if(S.water.size)drawPool(S.water,'water');
  if(S.oil.size){drawPool(S.oil,'oil');ctx.globalCompositeOperation='lighter'; // a slick of colour, and a wet shine: the signs of oil
    S.oil.forEach(k=>{const [x,y]=XY(k),h=tileHash(x,y),X=x*TS+TS/2,Y=y*TS+TS/2;[['#c98a3a',-9,-3],['#7a4ab0',5,3],['#2f7f8a',12,-5]].forEach(([c,a,b],i)=>{ctx.globalAlpha=.46+.1*Math.sin(t*.5+h*9+i*2);ctx.save();ctx.translate(X+a+h*10-5,Y+b+h*14-7);ctx.rotate(-.5+h);ctx.drawImage(stamp(c),-20,-8,40,16);ctx.restore();});ctx.globalAlpha=.5;ctx.drawImage(stamp('#fff0d8'),X-14+h*16,Y-13+h*8,15,4.6);});ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';}
  if(S.ice.size){surfPath(S.ice,TS*.55);ctx.fillStyle='rgba(236,250,255,.75)';ctx.fill();surfPath(S.ice,TS*.5);ctx.fillStyle='rgba(132,190,220,.92)';ctx.fill();
    S.ice.forEach(k=>{const [x,y]=XY(k),h=tileHash(x,y),X=x*TS,Y=y*TS;ctx.fillStyle='rgba(240,252,255,.45)';ctx.beginPath();ctx.moveTo(X+6+h*10,Y+30);ctx.lineTo(X+22+h*10,Y+8);ctx.lineTo(X+30+h*10,Y+8);ctx.lineTo(X+14+h*10,Y+30);ctx.fill();
      ctx.strokeStyle='rgba(255,255,255,.85)';ctx.lineWidth=1.3;ctx.beginPath();ctx.moveTo(X+8,Y+38-h*18);ctx.lineTo(X+24,Y+28);ctx.lineTo(X+44,Y+36-h*14);ctx.moveTo(X+24,Y+28);ctx.lineTo(X+20+h*12,Y+46);ctx.stroke();});}
  if(S.fire.size){surfPath(S.fire,TS*.56);ctx.fillStyle='rgba(18,6,3,.72)';ctx.fill();S.fire.forEach(k=>{const [x,y]=XY(k),h=tileHash(x,y);ctx.fillStyle='rgba(255,120,30,.55)';for(let i=0;i<4;i++){ctx.beginPath();ctx.arc(x*TS+8+((h*97+i*13)%36),y*TS+10+((h*61+i*17)%34),1.8,0,6.29);ctx.fill();}});}
}
function edgeOf(set,has){ctx.beginPath();for(const k of set){const [x,y]=XY(k),X=x*TS,Y=y*TS;if(!has(K(x,y-1))){ctx.moveTo(X,Y);ctx.lineTo(X+TS,Y);}if(!has(K(x,y+1))){ctx.moveTo(X,Y+TS);ctx.lineTo(X+TS,Y+TS);}if(!has(K(x-1,y))){ctx.moveTo(X,Y);ctx.lineTo(X,Y+TS);}if(!has(K(x+1,y))){ctx.moveTo(X+TS,Y);ctx.lineTo(X+TS,Y+TS);}}}
function drawBattleFloor(){
  drawPuzzleFloor();drawSurfaces();
  if(!FIGHT)return;
  const mine=!busy&&!FIGHT.over,p=.5+.5*Math.sin(torchPhase*2.4);
  // tiles about to be struck: hatched, so colour is not the only sign
  if(VIEW.tele.size){
    ctx.save();ctx.beginPath();for(const k of VIEW.tele.keys()){const [x,y]=XY(k);ctx.rect(x*TS,y*TS,TS,TS);}
    ctx.fillStyle=`rgba(190,30,16,${.34+.16*p})`;ctx.fill();ctx.clip();
    ctx.strokeStyle=`rgba(255,150,110,${.65+.25*p})`;ctx.lineWidth=5;ctx.beginPath();
    const xs=[...VIEW.tele.keys()].map(XY),x0=Math.min(...xs.map(a=>a[0]))*TS,x1=(Math.max(...xs.map(a=>a[0]))+1)*TS,y0=Math.min(...xs.map(a=>a[1]))*TS,y1=(Math.max(...xs.map(a=>a[1]))+1)*TS;
    for(let i=x0-(y1-y0);i<x1;i+=19){ctx.moveTo(i,y1);ctx.lineTo(i+(y1-y0),y0);}ctx.stroke();ctx.restore();
    ctx.strokeStyle='#ffb090';ctx.lineWidth=3.4;edgeOf(VIEW.tele.keys(),k=>VIEW.tele.has(k));ctx.stroke();
  }
  if(mine){
    for(const k of VIEW.reach.keys()){if(VIEW.tele.has(k))continue;const [x,y]=XY(k),bad=VIEW.danger.has(k);ctx.fillStyle=bad?'rgba(240,135,30,.27)':'rgba(50,115,225,.19)';ctx.fillRect(x*TS+2,y*TS+2,TS-4,TS-4);}
    ctx.fillStyle='rgba(255,214,140,.5)';ctx.beginPath();for(const k of VIEW.reach.keys()){if(VIEW.tele.has(k)||!VIEW.danger.has(k))continue;const [x,y]=XY(k);for(const [a,b] of [[.25,.25],[.75,.25],[.5,.5],[.25,.75],[.75,.75]]){ctx.moveTo((x+a)*TS+2,(y+b)*TS);ctx.arc((x+a)*TS,(y+b)*TS,2,0,6.29);}}ctx.fill();
    ctx.strokeStyle=SAFE;ctx.lineWidth=2.4;ctx.globalAlpha=.9;edgeOf(VIEW.reach.keys(),k=>VIEW.reach.has(k));ctx.stroke();ctx.globalAlpha=1;
  }
}
function lightBattle(x){ // called while the light map is painted: the marked floor glows on whoever stands there
  let n=0;for(const k in SURF)if(SURF[k].k==='fire'&&n++<16){const [a,b]=XY(k);if(!VIS[b]||!VIS[b][a])continue;const X=a*TS+TS/2,Y=b*TS+TS/2,R=TS*(2.3+.15*Math.sin(torchPhase*4+a)),g=x.createRadialGradient(X,Y,0,X,Y,R);g.addColorStop(0,'rgb(210,104,34)');g.addColorStop(.5,'rgb(76,32,10)');g.addColorStop(1,'rgb(0,0,0)');x.fillStyle=g;x.fillRect(X-R,Y-R,R*2,R*2);}
  if(!FIGHT)return;
  for(const k of VIEW.tele.keys()){const [a,b]=XY(k);x.fillStyle='rgb(120,34,20)';x.fillRect(a*TS,b*TS,TS,TS);}
  if(!busy&&!FIGHT.over)for(const k of VIEW.reach.keys()){const [a,b]=XY(k);x.fillStyle=VIEW.danger.has(k)?'rgb(46,25,7)':'rgb(8,19,36)';x.fillRect(a*TS,b*TS,TS,TS);}
}
function fireRows(add){for(const k in SURF)if(SURF[k].k==='fire'){const [x,y]=XY(k);if(!VIS[y]||!VIS[y][x])continue;const h=tileHash(x,y);add(y-.35,()=>drawFlame(x*TS+15+h*8,y*TS+30,.95,'#ff8a2e',x*3+y));add(y+.05,()=>drawFlame(x*TS+36-h*8,y*TS+47,.8,'#ff8a2e',x*5+y*2));}}

// ── ABOVE THE FLOOR ──
let TAGS=[];
function drawBattleMarks(){ // in the shining pass
  const I=NOW;if(!I||busy)return;
  ctx.globalCompositeOperation='lighter';
  if(I.ok&&I.path.length){let px=G.x,py=G.y;I.path.forEach(([x,y],i)=>{for(let j=1;j<=3;j++){const t=j/3;glowAt((px+(x-px)*t+.5)*TS,(py+(y-py)*t+.62)*TS,j===3?9:6,GILT,.9);}px=x;py=y;});}
  if(I.kind==='spell'||I.kind==='item'||I.kind==='shoot'||I.kind==='tool'){const n=8;for(let i=1;i<n;i++)glowAt((G.x+(I.tile.x-G.x)*i/n+.5)*TS,(G.y+(I.tile.y-G.y)*i/n+.4)*TS,5,I.ok?GILT:HURT,.7);}
  ctx.globalCompositeOperation='source-over';
  if(I.radius||I.using==='Wall of Fire'){const S=new Set(coverOf(I));
    ctx.strokeStyle='#fff4d2';ctx.lineWidth=3.4;ctx.setLineDash([11,7]);edgeOf(S,k=>S.has(k));ctx.stroke();ctx.setLineDash([]);ctx.fillStyle='rgba(255,248,225,.17)';S.forEach(k=>{const [x,y]=XY(k);ctx.fillRect(x*TS,y*TS,TS,TS);});}
  if(I.kind!=='move'){ // a turning ring around whatever is chosen
    const x=(I.foe?I.foe.rx??I.tile.x:I.tile.x)*TS+TS/2,y=(I.foe?I.foe.ry??I.tile.y:I.tile.y)*TS+TS*.84,r=I.foe&&/dragon$/.test(I.foe.id)?66:32;ctx.strokeStyle=I.ok?GILT:'#c9584a';ctx.lineWidth=3;
    for(let i=0;i<4;i++){const a=torchPhase*.5+i*Math.PI/2;ctx.beginPath();ctx.ellipse(x,y,r,r*.46,0,a+.25,a+1.3);ctx.stroke();}}
  else if(I.path.length){const [x,y]=I.path[I.path.length-1];ctx.strokeStyle=I.warn?'#ff8a5a':GILT;ctx.lineWidth=2.6;ctx.strokeRect(x*TS+5,y*TS+5,TS-10,TS-10);}
}
function drawPlanTags(){
  TAGS=[];
  if(!FIGHT){ // unaware foes: a quiet sign that you still have the drop on them
    ENEMIES.forEach(e=>{if(!e.dead&&!e.aware&&!e.asleep&&!e.flees&&inView(e)){const t=foeTop(e);ctx.globalAlpha=.8;ctx.fillStyle='#cfc3ae';for(let i=-1;i<=1;i++){ctx.beginPath();ctx.arc(t[0]+i*7,t[1]-6+Math.sin(torchPhase*2+i)*1.4,2.1,0,6.29);ctx.fill();}ctx.globalAlpha=1;}});
    return;
  }
  const s=Math.max(1,1/ZOOM*.95)*textSize();
  [...ENEMIES].filter(e=>!e.dead&&inView(e)).sort((a,b)=>a.y-b.y).forEach(e=>{
    if(!e.aware)return;
    const [icon,txt,col]=planTag(e);let [x,y]=foeTop(e);y-=14;
    ctx.font=`700 ${16*s}px Alegreya,serif`;const w=ctx.measureText(txt).width+34*s,h=24*s;
    if(x>camX-TS&&x<camX+VW+TS)x=Math.max(camX+w/2+6,Math.min(camX+VW-w/2-6,x));y=Math.max(camY+(ENEMIES.some(q=>q.finalBoss&&alert(q)&&inView(q))?(MOBILE?178:118):ENEMIES.some(q=>q.boss&&alert(q)&&inView(q))?(MOBILE?160:88):MOBILE?98:44)/ZOOM,y); // stay on screen
    for(let n=0;n<6;n++){const hit=TAGS.find(t=>Math.abs(t.x-x)<(t.w+w)/2+3&&Math.abs(t.y-y)<h+2);if(!hit)break;y=hit.y-h-4;} // never let two plans cover each other
    TAGS.push({x,y,w,h});
    ctx.fillStyle='rgba(12,7,14,.9)';ctx.strokeStyle=col;ctx.lineWidth=1.7;ctx.beginPath();ctx.moveTo(x-w/2,y-h/2);ctx.lineTo(x+w/2,y-h/2);ctx.lineTo(x+w/2,y+h/2);ctx.lineTo(x+6,y+h/2);ctx.lineTo(x,y+h/2+7);ctx.lineTo(x-6,y+h/2);ctx.lineTo(x-w/2,y+h/2);ctx.closePath();ctx.fill();ctx.stroke();
    drawIconAt(icon,x-w/2+15*s,y,20*s);ctx.fillStyle='#f6ecd8';ctx.textAlign='left';ctx.textBaseline='middle';ctx.fillText(txt,x-w/2+27*s,y+1);
  });
}
function foeTop(e){const [id,,sc]=monArt(e),big=id==='dragon';return [(e.rx??e.x)*TS+TS/2,(e.ry??e.y)*TS+TS*.86-(e.air||0)-(big?112*sc:(HEAD_H[id]||70)*sc)-16];}

// ── POINTER → INTENT ──
function pointTile(mx,my){
  const wx=mx/ZOOM+camX,wy=my/ZOOM+camY;let foe=null;
  ENEMIES.forEach(e=>{if(e.dead||!inView(e))return;const [id,,sc]=monArt(e),x=(e.rx??e.x)*TS+TS/2,y=(e.ry??e.y)*TS+TS*.95-(e.air||0),w=id==='dragon'?52*sc:id==='lich'?34:22,h=id==='dragon'?90*sc:(HEAD_H[id]||70)*sc;if(Math.abs(wx-x)<w&&wy<y&&wy>y-h&&(!foe||e.y>foe.y))foe=e;});
  return {x:Math.floor(wx/TS),y:Math.floor(wy/TS),foe};
}
function lookAt(){ // once a frame; cheap unless something changed
  let I=null,key='';if(TAPPED&&TAPPED.at.foe&&(TAPPED.at.foe.dead||!ENEMIES.includes(TAPPED.at.foe)))TAPPED=null; // nothing left to choose
  const p=KEYFOE&&!KEYFOE.dead?{x:KEYFOE.x,y:KEYFOE.y,foe:KEYFOE}:MOBILE?TAPPED&&TAPPED.at:POINT&&pointTile(POINT[0],POINT[1]);
  if(p&&!busy&&!DLG&&!overlayOpen()&&!gameOver&&(FIGHT||AIM||p.foe||KEYFOE)){
    key=[p.x,p.y,p.foe?ENEMIES.indexOf(p.foe):'',VIEWN,G.x,G.y,G.hp].join();
    if(key===NOWKEY)return;
    I=intentAt(p.foe?p.foe.x:p.x,p.foe?p.foe.y:p.y,p.foe);
  }
  if(key===NOWKEY)return;NOWKEY=key;NOW=I;showForecast();
}
function showForecast(){
  const el=document.getElementById('forecast'),I=NOW;
  if(!I||(I.kind==='move'&&I.ok&&!I.warn)){el.style.display='none';return;}
  const name=I.foe?I.foe.name:'',word={attack:'to hit',shoot:'to hit',spell:'',item:'',shove:''}[I.kind];
  const what=I.kind==='spell'||I.kind==='item'||I.kind==='tool'?I.using:I.kind==='shove'?'Shove':'';
  let h='';
  if(!I.ok)h+=`<p class="no">${I.why}.</p>`;
  if(I.pct!==undefined)h+=`<p class="odds"><b>${I.pct}%</b> ${what?`${what} on`:word} ${name}</p>`;
  else if(I.kind!=='move')h+=`<p class="odds">${what}${name?`${what?' on ':''}${I.foe.id==='lich'?'':what?'the ':''}${name}`:''}</p>`;
  if(I.dmg&&I.foe)h+=`<p>Deals ${I.dmg[0]}–${I.dmg[1]}. It has ${I.foe.hp} hit points.</p>`;
  if(I.notes.length)h+=`<p>${I.notes.join(' ')}</p>`;
  if(I.warn)h+=`<p class="warn">${I.warn}</p>`;
  if(MOBILE&&I.ok)h+='<p class="tap">Tap again to confirm</p>';
  el.innerHTML=h;el.style.display='block';placeForecast();
}
function placeForecast(){
  const el=document.getElementById('forecast'),I=NOW;if(!I||el.style.display==='none')return;
  const [x,y]=besideSpot(el,I.tile,I.foe&&/dragon$/.test(I.foe.id));el.style.transform=`translate(${Math.round(x)}px,${Math.round(y)}px)`;
}
// the part of the screen a note may use: below the phone's clock and the floor's name, above the bar
function clearView(){const $=id=>document.getElementById(id);return MOBILE?[$('floor-banner').offsetTop+38,$('hud').offsetTop+24]:[46,VH*ZOOM-110];}
function besideSpot(el,tile,large,more=[]){ // beside a tile, wherever a note hides the least
  const S=v=>v*ZOOM,w=el.offsetWidth,h=el.offsetHeight,cx=S((tile.x+.5)*TS-camX),cy=S((tile.y+.4)*TS-camY),W=VW*ZOOM,[top,H]=clearView(),g=S(large?84:44);
  const boxes=TAGS.map(t=>[S(t.x-t.w/2-camX),S(t.y-t.h/2-camY),S(t.w),S(t.h)]).concat(ENEMIES.filter(e=>!e.dead&&inView(e)).map(e=>[S(e.x*TS-camX),S(e.y*TS-40-camY),S(TS),S(TS+40)]),[[S(G.x*TS-camX),S(G.y*TS-40-camY),S(TS),S(TS+40)]],more);
  let best=null,bs=1e9;
  for(const [x,y] of[[cx+g,cy-h/2],[cx-g-w,cy-h/2],[cx-w/2,cy+g],[cx-w/2,cy-g*1.6-h],[cx+g,cy+g*.6],[cx-g-w,cy+g*.6],[cx+g,cy-h-g],[cx-g-w,cy-h-g]]){
    const X=Math.max(8,Math.min(W-w-8,x)),Y=Math.max(top,Math.min(H-h,y));let s=(Math.abs(X-x)+Math.abs(Y-y))*2;
    for(const b of boxes)s+=Math.max(0,Math.min(X+w,b[0]+b[2])-Math.max(X,b[0]))*Math.max(0,Math.min(Y+h,b[1]+b[3])-Math.max(Y,b[1]));
    if(s<bs-1){bs=s;best=[X,Y];}
  }
  return best;
}
function handleClick(mx,my){
  if(DLG){advanceDialogue();return;}
  if(closeTray())return; // a tap outside just puts the tray away
  if(busy||gameOver||overlayOpen())return;
  if(WALK){WALK=null;return;}
  const p=pointTile(mx,my),I=intentAt(p.foe?p.foe.x:p.x,p.foe?p.foe.y:p.y,p.foe);KEYFOE=null;
  if(!I){if(MOBILE)TAPPED=null;return;}
  if(MOBILE&&(FIGHT||AIM||p.foe)&&!(TAPPED&&TAPPED.id===I.id)){TAPPED={id:I.id,at:p};return;}
  act(I);
}
function act(I){
  if(!I.ok){msg(I.why+'.','sys');spawnText(G.x,G.y-.5,I.why.toLowerCase(),'#a8998a',13);sfx('miss',{id:'refuse'});return;}
  TAPPED=null;NOWKEY='';NOW=null;showForecast();I.go(); // the choice is made: its odds come down
}
function cycleFoe(back){
  const L=ENEMIES.filter(e=>!e.dead&&inView(e)).sort((a,b)=>dist(a,G)-dist(b,G)||a.x-b.x);if(!L.length)return;
  const i=L.indexOf(KEYFOE);KEYFOE=L[(i+(back?-1:1)+L.length)%L.length];
}

// ── THE BAR ── everything you can do, with what it costs
const SPELL_ICON={'Fire Bolt':'🔥','Magic Missile':'🌟','Sleep':'💤','Fireball':'💥','Shield Spell':'🛡','Sacred Flame':'☀','Toll the Dead':'🔔','Cure Wounds':'❤','Bless':'✨','Guiding Bolt':'🌟','Healing Word':'💚',"Hunter's Mark":'🎯'};
const FEAT_COST={second_wind:'bonus',rage:'bonus',cunning_dash:'bonus',lay_on_hands:'action',channel_heal:'action',turn_undead:'action',volley:'action'};
const quickPotion=()=>['Health Potion','Greater Potion','Scroll of Healing'].find(n=>G.inv[n]>0);
const powerIcon=n=>{for(const c in POWERS)if(POWERS[c][n])return POWERS[c][n][0];return '✨';};
function slots(){
  const L=[],can=c=>!FIGHT||!c||FIGHT[c]||(c==='action'&&FIGHT.strikes>0);
  const add=(id,icon,name,cost,on,run,tip,off,n)=>L.push({id,icon,name,cost,on,run,tip,off:off||!can(cost),n,group:/^sp-/.test(id)?'Spells':/^(it-|potion|pack)/.test(id)?'Items':id==='weapon'?'Attack':id==='rest'?'Rest':'Skills'});
  add('weapon',`⟦${G.weapon.name}⟧`,G.weapon.name,'action',AIM?AIM.kind==='weapon':!casterDefault(),()=>setAim(casterDefault()||AIM?{kind:'weapon',name:G.weapon.name}:null),`${G.weapon.dmg} damage`);
  allSpells().forEach(n=>{const s=SPELLS[n];if(!s)return;const d=casterDefault(),c=spellCost(n);
    add((s.skill?'sk-':'sp-')+n,SPELL_ICON[n]||powerIcon(n),n,s.bonus?'bonus':'action',AIM?AIM.kind==='spell'&&AIM.name===n:!!d&&d.name===n,()=>s.self?castSpell(n):setAim({kind:'spell',name:n}),s.desc+(c?` Uses ${c} spell slot${c>1?'s':''}.`:''),c>G.slots||(s.limit&&usesLeft(n)<=0)||(FIGHT&&!s.bonus&&!FIGHT.action),s.skill?usesLeft(n):c||'');});
  (G.activeFeats||[]).filter(f=>ACTIVATABLE.includes(f)).forEach(f=>add('ft-'+f,ABIL_LABEL[f].split(' ')[0],FEAT_NAMES[f],FEAT_COST[f],f==='reckless'&&G.reckless,()=>useFeature(f),FEAT_DESC[f],featUsed(f)||(!FIGHT&&/action_surge|cunning_dash/.test(f))));
  if(G.race.id==='dragonborn')add('breath','🔥','Breath weapon','action',false,breathWeapon,'2d6 fire to every foe within 3 tiles. Once per rest.',G.breathUsed);
  add('shove','🤜','Shove','bonus',!!AIM&&AIM.kind==='shove',()=>setAim({kind:'shove',name:'shove'}),'Push a foe back, off balance or into something worse. Tip over a brazier.');
  Object.keys(G.inv).filter(n=>G.inv[n]>0&&ITEMS[n]&&(ITEMS[n].use==='throw'||ITEMS[n].use==='scroll')).forEach(n=>add('it-'+n,`⟦${n}⟧`,n,ITEMS[n].use==='throw'?flaskCost():'action',!!AIM&&AIM.name===n,()=>useItem(n),ITEMS[n].desc,false,G.inv[n]));
  const q=quickPotion();if(q)add('potion',`⟦${q}⟧`,q,'bonus',false,()=>useItem(q),ITEMS[q].desc,G.hp>=G.maxHp,G.inv[q]);
  for(const t in TOOLS)if(hasTool(t)){const Q=TOOLS[t];add('tl-'+t,Q.icon,Q.name,toolCost(t),!!AIM&&AIM.kind==='tool'&&AIM.name===t,()=>setAim({kind:'tool',name:t}),Q.tip,t==='bombs'&&!(G.bombs>0),t==='bombs'?G.bombs:'');}
  if(relic('hourglass'))add('rl-glass','⟦Drowned Hourglass⟧','Hourglass','',false,turnGlass,glassSpent()?'Its sand is spent on this floor.':`Take back your whole last turn, and everything that followed. ${awake('hourglass')?'Twice':'Once'} a floor, in a fight.`,!FIGHT||glassSpent()||!PAST.length,(awake('hourglass')?2:1)-glassTurns());
  add('pack','🎒','Pack','',false,()=>openInventory(),'Everything you carry (E)'+(packUpgrade()?'. Something in it beats what you wear.':''));L.at(-1).up=packUpgrade();
  if(!FIGHT)add('rest','🏕','Rest','',false,shortRest,'Heal and recover abilities. '+(restsPerFloor()>1?'Two':'One')+' per floor.',(G.rests??2)<=0,G.rests??2);
  return L;
}
let SLOTS=[];
function renderActions(){
  SLOTS=slots();const bar=document.getElementById('hud-acts');
  if(MOBILE){renderGroups(bar);return;}
  BAR=barSlots();const own=SLOTS.map((s,i)=>i).filter(i=>OWN_PLACE.includes(SLOTS[i].id)),more=BAR.length<SLOTS.length-own.length,lost=more&&SLOTS.find((s,i)=>s.on&&!BAR.includes(i));
  bar.innerHTML=[...BAR,...own].map((i,n)=>{const s=SLOTS[i];return `<button class="slot2${s.on?' on':''}${s.off?' off':''}" data-i="${i}" aria-label="${s.name.replace(/"/g,'&quot;')}${s.up?', upgrade inside':''}"><span class="si">${s.icon}</span>${s.up?BAG_UP:''}${s.n!==undefined&&s.n!==''?`<span class="sn2">${s.n}</span>`:''}${FIGHT&&s.cost?`<span class="cost ${s.cost}"></span>`:''}${s.id==='pack'?'<span class="sk">E</span>':n<Math.min(10,BAR.length)?`<span class="sk">${(n+1)%10}</span>`:''}</button>`;}).join('')+(more?`<button class="slot2 more${lost?' on':''}${TRAY==='all'?' open':''}" data-more="1" aria-expanded="${TRAY==='all'}" title="Everything you can do (V)">${lost?`<span class="si">${lost.icon}</span>`:''}<span class="ml">More</span></button>`:'');
  if(!more||TRAY!=='all')TRAY=null; // no More button, or a phone's group left open: nothing to show
  const t=showTray(),at=t.scrollTop;if(!TRAY)return;
  t.innerHTML=`<div class="trh">Pin what you want on the bar. It holds ${BAR_MAX}.${G.bar&&Object.keys(G.bar).length?' <button class="btn-link" data-unpin="1">Back to the usual</button>':''}</div>`+SLOTS.map((s,i)=>own.includes(i)?'':`<div class="trw">${trayButton(s,i)}<button class="pin${BAR.includes(i)?' in':''}" data-pin="${s.id.replace(/"/g,'&quot;')}" aria-pressed="${BAR.includes(i)}" aria-label="${BAR.includes(i)?'Take off the bar':'Put on the bar'}: ${s.name.replace(/"/g,'&quot;')}"></button></div>`).join('');t.scrollTop=at;
}
// ── TEN PLACES ── one for each number key. The rest wait in the tray
const BAR_MAX=10,OWN_PLACE=['pack','rest'];let BAR=[]; // the pack and rest are always on the bar, outside the ten
function barRank(s,d){ // lower is kept first
  if(d&&s.id==='sp-'+d.name)return 0;if(s.id==='weapon')return d?6:0;if(s.id==='potion')return 1;
  const n=s.id.slice(3);if((G.powers||[]).includes(n))return 2;if(/^ft-|^breath/.test(s.id))return 3;if(/^sp-/.test(s.id))return /^(Toll the Dead|Bless|Sleep)$/.test(n)?4.5:4;if(/^tl-/.test(s.id))return 5;if(s.id==='rl-glass')return 1.5;if(s.id==='shove')return 5.5;return 7;
}
function barSlots(){ // → places in SLOTS, in their usual order
  const L=SLOTS.map((s,i)=>i).filter(i=>!OWN_PLACE.includes(SLOTS[i].id)),{pack,...P}=G.bar||{}; // older saves may have sent the pack away
  if(L.length<=BAR_MAX+1&&!Object.keys(P).length)return L;
  const d=casterDefault(),r=i=>{const p=P[SLOTS[i].id];return p===true?-1:barRank(SLOTS[i],d);};
  return L.filter(i=>P[SLOTS[i].id]!==false).sort((a,b)=>r(a)-r(b)||a-b).slice(0,BAR_MAX).sort((a,b)=>a-b);
}
function togglePin(id){
  const P={...(G.bar||{})},i=SLOTS.findIndex(s=>s.id===id);
  if(BAR.includes(i))P[id]=false;
  else{if(SLOTS.filter(s=>P[s.id]===true).length>=BAR_MAX){msg(`The bar holds ${BAR_MAX}. Take something off first.`,'sys');sfx('miss',{id:'refuse'});return;}P[id]=true;}
  G.bar=P;sfx('click');renderActions();saveGame();
}
function toggleTray(){if(MOBILE)return;if(TRAY){closeTray();return;}if(!document.querySelector('#hud-acts [data-more]')||overlayOpen()||DLG)return;TRAY='all';showTip(null);sfx('click');renderActions();}
const pressKey=n=>pressSlot(BAR[n]);
const trayButton=(s,i)=>`<button class="tr${s.on?' on':''}${s.off?' off':''}" data-i="${i}"><span class="si">${s.icon}</span><span class="tn">${s.name}</span>${s.up?BAG_UP:''}${s.n!==undefined&&s.n!==''?`<span class="tc">${s.group==='Spells'?`${s.n} slot${s.n>1?'s':''}`:'×'+s.n}</span>`:''}${FIGHT&&s.cost?`<span class="cost ${s.cost}"></span>`:''}</button>`;
// ── ON A PHONE ── four groups, each opening a tray where everything has its name
let TRAY=null;
function showTray(){const t=document.getElementById('hud-tray');t.style.display=TRAY?'grid':'none';t.classList.toggle('all',TRAY==='all');return t;} // what is on screen always follows TRAY
const GROUP_ICON={Spells:'✨',Skills:'🤜',Items:'🎒',Rest:'🏕'};
function renderGroups(bar){
  const G4=FIGHT?['Attack','Spells','Skills','Items']:['Rest','Spells','Skills','Items'];
  bar.innerHTML=G4.map(g=>{
    const L=SLOTS.filter(s=>s.group===g);if(!L.length)return '';
    const on=L.find(s=>s.on),one=g==='Attack'||g==='Rest',s=one?L[0]:on||null;
    return `<button class="slot2 grp${on?' on':''}${TRAY===g?' open':''}${L.every(q=>q.off)?' off':''}" data-g="${g}" aria-expanded="${TRAY===g}"${L.some(q=>q.up)?` aria-label="${g}, upgrade inside"`:''}>${L.some(q=>q.up)?BAG_UP:''}<span class="si">${s?s.icon:GROUP_ICON[g]}</span>${g==='Rest'?`<span class="sn2">${L[0].n}</span>`:''}<span class="gl">${g}</span></button>`;}).join('');
  if(TRAY&&!SLOTS.some(s=>s.group===TRAY))TRAY=null;
  const t=showTray();
  if(TRAY)t.innerHTML=SLOTS.map((s,i)=>s.group!==TRAY?'':trayButton(s,i)).join('');
}
function closeTray(){if(!TRAY)return false;TRAY=null;showTray();if(G.cls)renderActions();return true;}
function pressGroup(g){
  if(g==='Attack'||g==='Rest'){TRAY=null;pressSlot(SLOTS.findIndex(s=>s.group===g));renderActions();return;}
  TRAY=TRAY===g?null:g;sfx('click');renderActions();
}
// on a desktop, names appear the moment you point
function showTip(b){
  const t=document.getElementById('tip'),s=b&&SLOTS[+b.dataset.i];if(!s){t.style.display='none';return;}
  t.innerHTML=`<b>${s.name}</b>${s.cost?` <span>${s.cost==='action'?'action':'bonus action'}</span>`:''}<br>${s.tip||''}`;t.style.display='block';
  const r=b.getBoundingClientRect();t.style.left=Math.max(8,Math.min(innerWidth-t.offsetWidth-8,r.left+r.width/2-t.offsetWidth/2))+'px';t.style.top=r.top-t.offsetHeight-10+'px';
}
function pressSlot(i){const s=SLOTS[i];if(!s||busy||DLG||gameOver||overlayOpen())return;if(s.off&&FIGHT&&s.cost&&!FIGHT[s.cost]){spend(s.cost);return;}if(s.off){msg(`${s.name} is not ready.`,'sys');return;}s.run();}
function updateSidebar(){ // the bar at the foot of the screen
  if(!G.cls)return;
  VIEWN++;
  if(G.gold>=500)award('rich');
  if(setCount('legendary')>=3)award('legend_set');
  const $=id=>document.getElementById(id);
  {const k=heroKey(heroNow()),f=$('sb-face');if(f.dataset.k!==k){f.dataset.k=k;f.innerHTML='<span class="fig" data-fig="me" data-px="70" data-crop="face"></span>';}}
  const need=lvlXP(G.level),prev=lvlXP(G.level-1)||0,hp=Math.max(0,G.hp/G.maxHp*100);
  $('hud-name').innerHTML=`<b>${G.name.replace(/[<&]/g,'')}</b> <span>${MOBILE?`Lv ${G.level}`:`level ${G.level}`}${MOBILE&&FIGHT?'':`, ${G.gold}g`}</span>`;
  $('hud-hp').innerHTML=`<div class="fill" style="width:${hp}%"></div>${G.tempHP?`<div class="tmp" style="left:${hp}%;width:${Math.min(100-hp,G.tempHP/G.maxHp*100)}%"></div>`:''}<span>${G.hp}/${G.maxHp}${G.tempHP?` +${G.tempHP}`:''}</span>`;
  $('hud-xp').firstElementChild.style.width=Math.max(0,Math.min(100,(G.xp-prev)/(need-prev)*100))+'%';
  const C=[];(G.conds||[]).forEach(c=>C.push([c.name,c.col]));if(G.blessTurns>0)C.push([`Blessed ${G.blessTurns}`,'#f0d472']);if(G.raging)C.push([`Raging ${G.rageTurns}`,'#e8705a']);if(G.giantTurns>0&&!(G.conds||[]).some(c=>c.name==='Giant'))C.push(['Giant','#e67e22']);if(G.hidden)C.push(['Hidden','#8fe3b0']);if(G.shieldAC)C.push(['Shielded','#7fb3d6']);if(G.inv['Small Key']>0)C.push(['Small key','#f0d472']);if((G.inv['Vial of Revive']||0)>0)C.push(['Revive ready','#ff9bbd']);
  $('hud-conds').innerHTML=C.map(([n,c])=>`<span style="color:${c}">${n}</span>`).join('');
  $('hud-slots').innerHTML=G.maxSlots?Array.from({length:G.maxSlots},(_,i)=>`<i class="${i<G.slots?'full':''}"></i>`).join(''):'';$('hud-slots').title=`Spell slots: ${G.slots} of ${G.maxSlots}`;
  $('hud').classList.toggle('fighting',!!FIGHT);document.body.classList.toggle('infight',!!FIGHT);
  if(FIGHT){const m=Math.max(0,FIGHT.move);$('hud-res').innerHTML=`<div><span class="pips">${Array.from({length:Math.max(5,m)},(_,i)=>`<i class="${i<m?'':'off'}"></i>`).join('')}</span>Move ${m}</div><div class="${FIGHT.action||FIGHT.strikes?'':'gone'}"><span class="cost action"></span>${FIGHT.strikes&&!FIGHT.action?'Strike left':'Action'}</div><div class="${FIGHT.bonus?'':'gone'}"><span class="cost bonus"></span>Bonus</div>`;}
  $('btn-end').textContent=FIGHT?'End turn':'Wait';$('btn-end').disabled=!!(FIGHT&&FIGHT.over);
  renderActions();
}
