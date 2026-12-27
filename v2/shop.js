"use strict";
// ═══════════════════════════════════════════════════════════════
//  SHOP — the merchant on one screen
//  A tap shows what a thing does and how it compares. Gold changes hands only on the button at the foot.
//  He trades by the stairs, then waits at the start of the next floor with the same wares.
//  What he stocks is dealt in showShop (game.js); prices come from restCost, smithCost, sellPrice and priceTag.
// ═══════════════════════════════════════════════════════════════
const SHOP={tab:'buy',pick:null,said:'',heard:'',dealt:0}; // pick: the key of a thing below. said: what just happened. heard: the rumor bought. dealt: when the last deal was struck
const goldTag=n=>`${n}g`,shortBy=price=>inBlood()?'It costs more health than you can give.':`You need ${price-G.gold} more gold.`;

const freshAlready=()=>G.hp>=G.maxHp&&G.slots>=G.maxSlots&&!(G.poisonT>0)&&!(G.conds||[]).length&&!(G.activeFeats||[]).some(f=>f==='rage'?G.ragesUsed:f==='volley'?G.volleyUsed:featUsed(f))&&!Object.keys(G.used||{}).length&&!G.breathUsed&&!(PET&&(PET.downed||PET.hp<PET.maxHp));

// ── WHAT HE OFFERS ── each: key, attr (for the page), sym, name, cost, can, up, badge, about, verb, run → words to say
function shopWares(stock){
  const L=[];
  if(!inBlood()){const c=restCost();L.push({key:'rest',attr:'data-buy="__rest"',sym:'🏕',name:'Full rest',cost:goldTag(c),can:G.gold>=c,verb:`Rest ${goldTag(c)}`,
    about:()=>heading('🏕','Full rest',"At the merchant's camp")+`<p>Restores all your health, spell slots and once-per-rest abilities. You have ${G.hp} of ${G.maxHp} health${G.maxSlots?` and ${G.slots} of ${G.maxSlots} slots`:''}.${freshAlready()?' <b>There is nothing to restore right now.</b>':''}${G.gold>=c?'':` <b class="down">${shortBy(c)}</b>`}</p>`,
    run(){
      G.gold-=c;G.hp=G.maxHp;G.tempHP=0;G.slots=G.maxSlots;G.poisonT=0;G.raging=false;resetClassUses();G.conds=[];
      if(PET){PET.hp=PET.maxHp;PET.downed=false;}
      sfx('heal');msg("You rest at the merchant's camp — fully restored"+(PET?` (${PET.name} too)`:'')+".",'heal');return `You are fully rested${PET?`, and so is ${PET.name}`:''}.`;
    }});}
  stock.forEach((s,i)=>{const it=ITEMS[s.name],full=!canCarry(s.name),can=canPay(s.price)&&!full,tag=priceTag(s.price);
    L.push({key:'buy'+i,attr:`data-buy="${i}"`,sym:it.sym,name:s.name,col:it.rarity&&it.col,cost:tag,can,up:isUpgrade(s.name),verb:`Buy ${tag.replace(/<[^>]*>/g,'')}`,
      about:()=>thingWords(s.name,G.inv[s.name]?`you have ${G.inv[s.name]}`:isUpgrade(s.name)?'an upgrade':'',can?'':`<b class="down">${full?`You already carry ${maxPotions()} healing potions, the most you can.`:shortBy(s.price)}</b>`,wearWords(s.name),true),
      run(){
        const was=tag.replace(/<[^>]*>/g,'');pay(s.price);G.inv[s.name]=(G.inv[s.name]||0)+1;sfx('buy');
        msg(`Bought ${s.name} for ${was}. (Equip gear from your Pack.)`,'loot');notifyIfUpgrade(s.name);return `Bought for ${was}.${it.slot?' Put it on from your pack.':''}`;
      }});});
  const rum=nextRumor(),rc=15+5*G.floor;
  if(rum)L.push({key:'rumor',attr:`data-rumor="${rum[0]}"`,sym:'👂',name:'Rumor',cost:goldTag(rc),can:G.gold>=rc,verb:`Listen ${goldTag(rc)}`,
    about:()=>heading('👂','Hear a rumor','He leans in')+`<p>Something useful about what waits below.${G.gold>=rc?'':` <b class="down">${shortBy2(rc)}</b>`}</p>`,
    run(){G.gold-=rc;G.known={...(G.known||{}),[rum[0]]:true};sfx('buy');SHOP.pick=null;SHOP.heard=rum[2];msg(rum[2],'loot');return rum[2];}});
  return L;
}
function reforged(slot){ // what the smith would hand back, looked at without making it
  const cur=wornIn(slot),before=new Set(Object.keys(ITEMS)),next=upgradedName(cur),change=gearChange(slot,next);
  if(!before.has(next))delete ITEMS[next];return {next,change};
}
function shopSmith(){ // worn gear, honed up to +3
  return GEAR_SLOTS.filter(wornIn).map(slot=>{
    const cur=wornIn(slot),it=ITEMS[cur]||{},lvl=smithLevel(cur),base={key:'smith'+slot,attr:`data-smith="${slot}"`,sym:it.sym||SLOT_ICONS[slot],name:cur,col:it.rarity&&it.col,badge:lvl?`+${lvl}`:'',plain:plainName(cur).replace(/ \+\d+$/,'')};
    if(lvl>=3)return {...base,cost:'finished',can:false,about:()=>thingWords(cur,'worn','It is reforged as far as it will go.')};
    const cost=smithCost(lvl),can=G.gold>=cost;
    return {...base,cost:goldTag(cost),can,verb:`Reforge ${goldTag(cost)}`,
      about(){const {next,change}=reforged(slot);return heading(base.sym,cur,`${itemKind(it)}, worn`,base.col)+`<p>The smith can hone it to +${lvl+1}.${can?'':` <b class="down">${shortBy2(cost)}</b>`}</p><p class="pk-diff"><i>As ${next}:</i> ${change}</p>`;},
      run(){
        const next=upgradedName(cur);if(!next)return '';G.gold-=cost;
        if(slot==='weapon'){
          const w=ITEMS[next];
          G.weapon={name:next,dmg:w.dmg,abil:w.abil,bonus:w.bonus,ranged:w.ranged,range:w.range};
          G.weaponAtk=w.atk||0;G.equip.weapon=next;
        }else{applyGear(cur,-1);G.equip[slot]=next;applyGear(next,+1);}
        sfx('buy',{id:'anvil'});msg(`⚒ The blacksmith reforges your gear: ${next}!`,'loot');return `It is ${next} now.`;
      }};
  });
}
const shortBy2=price=>`You need ${price-G.gold} more gold.`; // the smith takes gold, whatever the merchant takes
const shopSell=()=>[...packItems('gear'),...packItems('supplies')].map(n=>{const it=ITEMS[n],p=sellPrice(n);
  return {key:'sell'+n,attr:`data-sell="${attr(n)}"`,sym:it.sym,name:n,col:it.rarity&&it.col,cost:'+'+goldTag(p),can:true,up:isUpgrade(n),badge:G.inv[n]>1?`×${G.inv[n]}`:'',verb:`Sell ${goldTag(p)}`,
    about:()=>thingWords(n,G.inv[n]>1?`you have ${G.inv[n]}`:isUpgrade(n)?'better than what you wear':'','',wearWords(n),true),
    run(){G.inv[n]--;G.gold+=p;sfx('gold');msg(`Sold ${n} for ${p}g.`,'loot');if(!G.inv[n]){SHOP.pick=null;return `You sold ${n} for ${p}g.`;}return `Sold one for ${p}g.`;}};});

// ── DRAWING IT ──
const priceTile=(q,on)=>`<button class="pk-item priced${q.can?'':' poor'}${on?' sel':''}" ${q.attr} data-key="${attr(q.key)}" style="${q.col?`border-color:${q.col}`:''}" aria-label="${attr(q.name+(q.badge&&q.badge[0]==='×'?', '+q.badge.slice(1):'')+', '+q.cost.replace(/<[^>]*>/g,'')+(q.up?', upgrade':''))}"><span class="ic">${q.sym}</span><span class="nm">${q.plain||plainName(q.name)}</span><span class="cost-tag">${q.cost}</span>${q.badge?`<span class="pk-n">${q.badge}</span>`:''}${q.up?'<span class="pk-up">⬆</span>':''}</button>`;
function drawShop(stock,cb,again){
  const ov=document.getElementById('generic-overlay'),p=document.getElementById('generic-panel');
  Object.assign(SHOP,{tab:'buy',pick:null,said:'',heard:'',dealt:0});p.className='panel fit shop';
  p.innerHTML=`<div class="pk-head"><h2>Merchant</h2><div class="pk-stats"></div></div><div class="pk-tabs ${G.ng?'four':'three'}" role="tablist"></div><div class="pk-list scr"></div><div class="pk-info" aria-live="polite"></div>
    <div class="pk-acts"><button class="btn" id="pk-do"></button><button class="btn" id="shop-leave">${again?'Leave':`Go to floor ${G.floor+1}`}</button></div>`;
  ov.classList.add('open');
  const $=q=>p.querySelector(q),list=$('.pk-list'),b=$('#pk-do'),wares=()=>SHOP.tab==='buy'?shopWares(stock):SHOP.tab==='smith'?shopSmith():SHOP.tab==='relics'?shopRelics():shopSell();let L=[];
  const words=()=>{ // the words and the button; the things stay where they are
    const q=L.find(z=>z.key===SHOP.pick);
    $('.pk-info').innerHTML=q?q.about()+(SHOP.said?`<p class="up">${SHOP.said}</p>`:''):`<p class="pk-hush">${SHOP.said||(SHOP.tab==='buy'?SHOP.heard||`"Wares for the brave, traveler."${inBlood()?' He eyes your throat.':''} ${MOBILE?'Tap':'Choose'} anything to see what it does.`:SHOP.tab==='smith'?'The blacksmith can improve what you wear, up to +3.':SHOP.tab==='relics'?(L.length?'"I do not show these to everyone." Relics are yours for good. Wear '+countWord(relicsMax())+' at a time.':'You have every relic he ever found.'):L.length?'He pays about half of what a thing is worth.':'You have nothing to sell.')}</p>`;
    b.style.visibility=q&&q.verb?'':'hidden';b.textContent=q&&q.verb||'';b.disabled=!!q&&!q.can;
    list.querySelectorAll('.pk-item').forEach(el=>el.classList.toggle('sel',el.dataset.key===SHOP.pick));packFade(list);
  };
  const draw=()=>{
    const top=list.scrollTop;L=wares();
    $('.pk-stats').innerHTML=`<span><b class="gold">${G.gold}</b> gold</span><span><b>${G.hp}/${G.maxHp}</b> health</span>`;
    $('.pk-tabs').innerHTML=[['buy','Buy'],['smith','Reforge'],...(G.ng?[['relics','Relics']]:[]),['sell','Sell']].map(([id,name])=>`<button role="tab" class="pk-tab" data-tab="${id}" aria-selected="${SHOP.tab===id}">${name}${id==='buy'&&stock.some(s=>isUpgrade(s.name))?' <span class="up">⬆</span>':''}</button>`).join('');
    p.querySelectorAll('.pk-tab').forEach(el=>el.onclick=e=>{if(SHOP.tab===el.dataset.tab)return;Object.assign(SHOP,{tab:el.dataset.tab,pick:null,said:''});sfx('click');draw();list.scrollTop=0;packFade(list);if(e.detail===0)$('[aria-selected=true]').focus();});
    list.classList.toggle('grand',SHOP.tab==='relics');list.innerHTML=L.map(q=>priceTile(q)).join('');
    list.querySelectorAll('.pk-item').forEach(el=>el.onclick=e=>{SHOP.pick=el.dataset.key;SHOP.said='';SHOP.dealt=0;sfx('click');words();if(el.scrollIntoView)el.scrollIntoView({block:'nearest'});packReach(e);});
    list.scrollTop=top;words();
  };
  list.onscroll=()=>packFade(list);
  b.onclick=e=>{const i=L.findIndex(z=>z.key===SHOP.pick),q=L[i];if(!q||!q.can||!q.run||performance.now()-SHOP.dealt<400)return;SHOP.dealt=performance.now();SHOP.said=q.run()||'';updateSidebar();draw();
    if(e.detail===0&&(b.disabled||b.style.visibility==='hidden')){const T=list.querySelectorAll('.pk-item');(T[Math.min(i,T.length-1)]||$('#shop-leave')).focus();}};
  $('#shop-leave').onclick=()=>{if(performance.now()-SHOP.dealt<400)return;closeGeneric();cb();}; // a double tap neither pays twice nor walks out
  draw();
}

// ── WAITING BELOW ── he stands near where you arrive, in plain sight and never in the way
function placeMerchant(floor){ // rolls no dice, so a daily stays the same for everyone
  if(floor<2)return;const at=nearbySpot();if(!at)return;
  DECOR.push({x:at[0],y:at[1],type:'merchant',solid:true,interact:'merchant',light:true,lcol:[255,205,130]});
}
function nearbySpot(){ // close to where you arrive, in sight, and in nobody's way → [x,y]
  const open=(x,y)=>x>=0&&y>=0&&x<MW&&y<MH&&MAP[y][x]!==T.WALL&&!solidAt(x,y);
  const walk=skip=>{const D=new Map([[K(G.x,G.y),0]]),q=[[G.x,G.y]];for(const [x,y] of q)for(const [a,b] of N4){const X=x+a,Y=y+b,k=K(X,Y);if(k!==skip&&!D.has(k)&&open(X,Y)){D.set(k,D.get(K(x,y))+1);q.push([X,Y]);}}return D;};
  const all=walk(),sight=computeFOV(G.x,G.y),L=[];
  for(const [k,steps] of all){
    const [x,y]=XY(k),d=mdist({x,y},G);
    if(d<2||d>8||steps>12||MAP[y][x]!==T.FLOOR||!sight[y][x]||enemyAt(x,y)||trapAt(x,y)||doorClosedAt(x,y)||decorAt(x,y)||ITEMS_ON.some(i=>i.x===x&&i.y===y))continue; // on top of bones, the game would find the bones
    if(N4.some(([a,b])=>DOORS.some(q=>(q.x===x+a&&q.y===y+b)||(q.x2===x+a&&q.y2===y+b))||SECRETS.some(q=>q.x===x+a&&q.y===y+b)||(decorAt(x+a,y+b)||{}).interact))continue;
    L.push([Math.abs(d-3)+(MAP[y-1][x]===T.WALL?0:1.5),x,y]); // his back to a wall, if he can
  }
  L.sort((a,b)=>a[0]-b[0]||a[2]-b[2]||a[1]-b[1]);
  const at=L.find(([,x,y])=>walk(K(x,y)).size===all.size-1);return at?[at[1],at[2]]:null;
}
function visitMerchant(){busy=true;showShop(()=>{busy=false;updateSidebar();saveGame();},true);}
