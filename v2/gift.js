"use strict";
// ═══════════════════════════════════════════════════════════════
//  GIFT — a chest left by one hero for the next new one: bought in New Game+, found on floor 1
//  One waits at a time, across runs, until it is opened. Never in a daily.
// ═══════════════════════════════════════════════════════════════
const GIFT_KEY='dreadlich_v2_gift',GIFT_COST=10000; // {base: what is in it, from: who left it, ng: how far they had climbed}
function giftWaiting(){
  try{const g=JSON.parse(localStorage.getItem(GIFT_KEY)||'null');return g&&ELITE_GEAR.includes(g.base)&&typeof g.from==='string'?g:null;}catch(e){return null;}
}
function leaveGift(){ // false if this browser would not keep it. Looks' dice: the dungeon's are not touched
  try{localStorage.setItem(GIFT_KEY,JSON.stringify({base:ELITE_GEAR[Math.floor(Math.random()*ELITE_GEAR.length)],from:plain(G.name),ng:G.ng||0}));return !!giftWaiting();}catch(e){return false;}
}
function giftWare(){ // on the merchant's table, beside the relics
  const there=giftWaiting(),can=!there&&G.gold>=GIFT_COST;
  return {key:'gift',attr:'data-gift',sym:'🧰',name:'Leave a chest',col:'#a98a44',cost:there?'waiting':goldTag(GIFT_COST),can,verb:there?'':`Leave it ${goldTag(GIFT_COST)}`,
    about:()=>heading('🧰','Leave a chest','For your next new hero','#e2c27a')+`<p>${there?`One is waiting on floor 1 already, from ${plain(there.from)}. It stays until a new hero opens it.`:`He will carry a chest up to floor 1, with one piece of Rare gear and a Vial of Revive in it. Your next new hero will find it.${can?'':` <b class="down">${shortBy2(GIFT_COST)}</b>`}`}</p>`,
    run(){if(giftWaiting()||G.gold<GIFT_COST)return '';if(!leaveGift()){saveFailed();return 'This browser is not letting the game save, so the chest would be lost. Keep your gold.';}
      G.gold-=GIFT_COST;sfx('buy');msg('The merchant shoulders the chest. "Somebody will be glad of this."','loot');return 'It will be waiting on floor 1.';}};
}
function placeGift(floor){ // rolls no dice
  if(floor!==1||G.daily||G.ng)return;const g=giftWaiting();if(!g)return;
  const at=nearbySpot();if(at)DECOR.push({x:at[0],y:at[1],type:'chest',solid:true,interact:'gift',light:true,lcol:[255,214,120],gift:g});
}
function openGift(d){
  const g=d.gift,name=makeVariant(g.base,'rare'),also=G.diff==='hard'?'Health Potion':'Vial of Revive';DECOR=DECOR.filter(q=>q!==d);
  try{localStorage.removeItem(GIFT_KEY);}catch(e){}
  G.inv[name]=(G.inv[name]||0)+1;give(also);sfx('gold',{id:'chest'});hear('levelup',null,{wait:.3});spawnParticle(d.x,d.y,'#f0d472',28,2.6);flashBanner('A gift','#f0d472');
  msg(`Inside: ${name}, and a ${also}.`,'loot');notifyIfUpgrade(name);updateSidebar();saveGame();
  startDialogue([['A note, under the lid','📜',`"For whoever comes next. Go further than I did." It is signed ${plain(g.from)}, New Game+${+g.ng||1}.`]]);
}
