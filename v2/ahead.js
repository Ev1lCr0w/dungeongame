"use strict";
// ═══════════════════════════════════════════════════════════════
//  AHEAD — what is about to be seen is painted a few milliseconds at a time, in the quiet.
//  On the title: the portraits of the first screen, then the first halls. While a floor is
//  played: the halls below it. Anything still missing when it is needed is finished on the spot.
//  Nothing here touches the seeded dungeon dice.
// ═══════════════════════════════════════════════════════════════
// ── PORTRAITS ── the page is laid out at once; each picture arrives when it is done
let SITTERS=[];
function sitFor(cv,D,s,draw){
  if(BAKED.has('still|'+D.key+'|rest@'+s.toFixed(2))){draw();return;}
  SITTERS.push({cv,D,s,draw});
}
const sitting=q=>q.cv.getClientRects().length>0; // on a screen that is showing; the rest wait until it is opened again
function sitStep(ms){ // whoever is on screen first; whoever has left the page is let go
  const t=performance.now(),gone=SITTERS.filter(q=>!q.cv.isConnected);
  if(gone.length){SITTERS=SITTERS.filter(q=>q.cv.isConnected);for(const q of gone){const j=job(q.D,q.s,fireNow());if(!j.parts&&!SITTERS.some(o=>o.D===q.D&&o.s===q.s))JOBS.delete(j.k);}}
  while(SITTERS.some(sitting)){
    let i=SITTERS.findIndex(q=>{const r=q.cv.getBoundingClientRect();return r.width&&r.bottom>0&&r.top<innerHeight;});if(i<0)i=SITTERS.findIndex(sitting);
    const q=SITTERS[i],j=job(q.D,q.s,fireNow());
    while(!j.parts&&!j.step())if(performance.now()-t>ms)return;
    SITTERS.splice(i,1);q.draw();if(performance.now()-t>ms)return;
  }
}
// ── THE NEXT HALLS ──
const inHalls=(name,scale,fn)=>{const b=B,th=THEME,s=ART_SCALE;try{B=BIOMES[name];THEME=THEMES.find(q=>q.name===name);ART_SCALE=scale;return fn();}finally{B=b;THEME=th;ART_SCALE=s;}};
let COMING=null; // {name, scale, L: what is left to carve}
function hallsStep(name,ms){
  const t=performance.now(),scale=G&&canvas?ART_SCALE:scaleFor(innerWidth,innerHeight)[2];
  if(!layAhead(name,ms))return;
  if(!COMING||COMING.name!==name||COMING.scale!==scale)COMING={name,scale,L:inHalls(name,scale,()=>[
    bakeColumn,()=>bakeWall('sconce'),...Object.keys(WALLS[B.kind]).map(k=>()=>bakeWall(k)),
    ...[...new Set(GROUNDS[B.kind].litter)].flatMap(k=>[0,1,2].map(v=>()=>litterBake(k,v))),bakeStairs,...Object.keys(INLAY[B.kind]).map(k=>()=>inlayBake(k))])};
  while(COMING.L.length&&performance.now()-t<ms)inHalls(name,scale,COMING.L.shift());
  if(!COMING.L.length&&G&&canvas&&performance.now()-t<ms)inHalls(name,scale,()=>{const j=job(heroFigure(heroNow()),scale,fireNow());while(!j.parts&&!j.step()&&performance.now()-t<ms);}); // the hero by the light of those halls
}
// ── WHEN ──
const shows=id=>document.getElementById(id).style.display!=='none';
let FIRSTFACES=null,FACE=null; // FACE: the one being painted
function firstFaces(){ // the cards of the first screen, asked for before it opens
  const L=[...['m','f'].map(g=>['human','fighter',g,104]),...RACES.map(r=>[r.id,'fighter','m',104]),...CLASSES.map(c=>['human',c.id,'m',132])];
  return L.map(([r,c,g,px])=>()=>figureCanvas(`hero|${r}|${c}|${g}`,px,px===104?'face':undefined));
}
let lastTick=0;
function aheadTick(ts){
  requestAnimationFrame(aheadTick);const gap=ts-lastTick;lastTick=ts;if(document.hidden)return;if(gap>0&&gap<1000)GAP+=(Math.min(250,gap)-GAP)*.25;
  const title=shows('s-title'),playing=!!(canvas&&G&&shows('s-game')),quiet=!playing||!!DLG||overlayOpen()||gameOver,ms=quiet?timeFor(LOW()?6:9,title?.3:.55):timeFor(3,.1); // on the title, the two in the picture have theirs already
  if(!title&&SITTERS.some(sitting)){sitStep(playing?quiet?timeFor(12,.6):ms:timeFor(24,.7));return;} // nothing moves on the screen where a hero is made, so painting may have most of it
  if(title){
    if(!titleBG.done)return; // the two on the title come first
    if(!FIRSTFACES)FIRSTFACES=firstFaces();
    if(FACE){const j=job(FACE.D,FACE.s,fireNow());const t=performance.now();while(!j.parts)if(j.step())break;else if(performance.now()-t>ms)return;FACE.draw();FACE=null;return;}
    if(FIRSTFACES.length){const n=SITTERS.length;FIRSTFACES.shift()();if(SITTERS.length>n)FACE=SITTERS.pop();return;}
  }
  if(!playing){hallsStep(THEMES[0].name,ms);return;}
  if(WARM.length||TOCARVE.length&&!quiet||G.floor>=10)return; // this floor first
  const next=themeFor(G.floor+1);if(next!==THEME)hallsStep(next.name,ms);
}
requestAnimationFrame(aheadTick);
