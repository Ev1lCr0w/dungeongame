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
