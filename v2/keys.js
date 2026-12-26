"use strict";
// ═══════════════════════════════════════════════════════════════
//  KEYS — cards and choices for those who play without a mouse
//  Tab or the arrows move, Enter or Space picks, a number picks that choice.
// ═══════════════════════════════════════════════════════════════
const PICKS='.pcard,.choice';
const canPick=el=>el.offsetParent!==null&&!el.disabled&&getComputedStyle(el).visibility!=='hidden'&&!el.classList.contains('disabled')&&el.getAttribute('aria-disabled')!=='true'&&getComputedStyle(el).pointerEvents!=='none';
function markPicks(root){root.querySelectorAll(PICKS).forEach(el=>{
  const ok=!el.classList.contains('disabled')&&el.style.pointerEvents!=='none';el.setAttribute('role','button');el.tabIndex=ok?0:-1;if(!ok)el.setAttribute('aria-disabled','true');
  if(el.classList.contains('pcard'))el.setAttribute('aria-pressed',el.classList.contains('sel'));});}
function pickKeys(e){
  if(STALE)return;
  const panel=document.getElementById('generic-panel'),open=overlayOpen(),make=document.getElementById('s-create');
  const root=open?panel:make.offsetParent!==null||getComputedStyle(make).display!=='none'?make:null;if(!root)return;
  const a=document.activeElement;if(a&&/^(INPUT|TEXTAREA)$/.test(a.tagName))return;
  if(open&&e.repeat&&(e.key==='Enter'||e.key===' ')){e.preventDefault();e.stopPropagation();return;} // a key held down does a thing once
  const L=[...root.querySelectorAll(PICKS+',button')].filter(canPick);if(!L.length)return;
  const read=open&&panel.querySelector('.scr[data-read]');if(read&&(e.key==='ArrowDown'||e.key==='ArrowUp')){read.scrollTop+=e.key==='ArrowDown'?60:-60;e.preventDefault();e.stopPropagation();return;} // a page to read, not to pick from
  const i=L.indexOf(a),k=e.key,go=n=>{L[(n+L.length)%L.length].focus();e.preventDefault();e.stopPropagation();};
  if((k==='ArrowDown'||k==='ArrowUp')&&a&&a.matches('.pk-item')){ // the pack is a grid: up and down go by rows, and leave it at the edges
    const I=[...a.parentElement.children],w=I.filter(q=>q.offsetTop===I[0].offsetTop).length,to=I[I.indexOf(a)+(k==='ArrowDown'?w:-w)];go(to?L.indexOf(to):k==='ArrowDown'?L.indexOf(I.at(-1))+1:L.indexOf(I[0])-1);
  }
  else if(k==='ArrowDown'||k==='ArrowRight')go(i+1);
  else if(k==='ArrowUp'||k==='ArrowLeft')go(i<0?L.length-1:i-1);
  else if((k==='Enter'||k===' ')&&i>=0&&a.matches(PICKS)){e.preventDefault();e.stopPropagation();choose(a,root);}
  else if(open&&/^[1-9]$/.test(k)&&!e.repeat){const c=L.filter(q=>q.matches('.choice,.pk-item'))[+k-1];if(c){e.preventDefault();e.stopPropagation();c.click();}}
}
function choose(el,root){ // cards are redrawn when one is picked, so find our place again
  const grid=el.parentElement&&el.parentElement.id,n=[...el.parentElement.children].indexOf(el);el.click();
  if(root.id==='s-create'&&grid){const g=document.getElementById(grid),b=g&&g.children[n];if(b)b.focus();}
}
document.addEventListener('keydown',pickKeys,true);
for(const id of ['generic-panel','s-create']){const r=document.getElementById(id);new MutationObserver(()=>markPicks(r)).observe(r,{childList:true,subtree:true,attributes:true,attributeFilter:['class']});markPicks(r);}
