"use strict";
// ═══════════════════════════════════════════════════════════════
//  GEAR — what the figures carry, lent out to the loot, the furniture and the icons
// ═══════════════════════════════════════════════════════════════
const POSES={i0:{},i1:{},i2:{},w0:{},w1:{},w2:{},w3:{},at:{}}; // names the older code still passes; a still is a still
const IRON='#7d8792',GOLD='#d9a93f';
const WEAPON_ART={Longsword:'sword',Greataxe:'axe',Rapier:'rapier',Longbow:'bow',Quarterstaff:'staff',Mace:'mace',Warhammer:'hammer',Flametongue:'flame','Frost Brand':'frost'};
function gearRoot(n){return n?n.replace(/^(Rare|Legendary) /,'').replace(/( \+\d+)+$/,''):null;}
// carve something in relief and lay it into a flat painting, at the size it will be seen
function relief(P,key,[w,h,ox,oy],fn){
  const m=P.x.getTransform(),z=Math.max(1,Math.min(8,Math.ceil(Math.hypot(m.a,m.b)*2)/2)),D={key:'relief|'+key,box:[w,h,ox,oy],rig:()=>({it:[0,0,0]}),rest:{},paint:(R,F)=>R.on('it',F.it,()=>fn(R)),light:{h:h*1.4,foot:.05,round:3,expose:1.24}},q=puppetOf(D,z,[255,176,96]).parts[0];forget(D);
  if(!q)return;P.x.drawImage(q.c,q.x,q.y,q.w,q.h);for(const g of q.glows)if(g.a>.1)P.halo(g.x,g.y,g.r,g.col,g.a);
}
const ARM_OF={sword:'longsword',axe:'greataxe'};
function drawWeapon(P,kind){const a=ARM_OF[kind]||kind;relief(P,a,[70,110,35,72],R=>ARMS[a](R));}
function drawShield(P,kind){const t=kind==='Tower Shield';relief(P,t?'tower':'round',[40,56,20,28],R=>(t?towerShield:roundShield)(R));}
function drawHelm(P,kind){relief(P,kind,[52,48,28,28],R=>{R.part(S_.blob([-5.6,-3],[6,-3],[6.4,4],[3,8.6],[-3,8.6],[-6,5]),'#0d0a10',MAT.wool,{r:1,sh:0});kind==='Dragonbone Helm'?COVER.dragonbone(R):COVER.iron(R);});}
function skull(P,col,gl,o={}){relief(P,'skull'+col+gl,[26,28,13,15],R=>{skullHead(R,col,gl==='#000000'?'#1a1018':gl);});}
function tunic(P,c,k){const art={mail:'mail',hide:'hide',scale:'scale'}[k];P.at(0,10,0,.94,()=>relief(P,'tunic'+k,[44,44,22,30],R=>{
  for(const s of[-1,1]){R.part(S_.limb([s*8,-18,4.6],[s*12.6,-13,4.2],[s*14,-9,3.8]),c,k==='hide'?MAT.hide:MAT.iron,{r:3,sh:1.2});R.part(S_.tube(1.5,[s*11.4,-7.4],[s*16.6,-9.6]),k==='mail'?GOLD:dark(c,.35),MAT.leather,{r:.8,sh:.4});}
  BODYART[art](c)(R);R.part(S_.blob([-4.4,-22.4],[0,-20],[5,-22.4],[3.4,-18.6],[.4,-16.8],[-3,-18.6]),'#120c12',MAT.wool,{r:.8,sh:0});}));}
// any creature standing still, for portraits, emoji and the test that everything has a painting
function bakeCreature(id,pose='i0',o={}){const D=creatureFigure(id,o);return D?stillOf(D,undefined,'rest',o.s):null;}
// where a figure's face is: [x, y] in its own units, and how much of it to show
const FACE_AT={dragon:[9,0,50],wyrmling:[14,2,66],wolf:[5,1,34],rat:[5,0,32],bat:[0,-1,30],wraith:[1,-3,32],doppel:[1,-3,32],mimic:[18,-3,52],lich:[1,-4,38],mindflayer:[0,-1,36],goblin:[2,-1,32],tgoblin:[1,-3,36],troll:[2,1,34],ogre:[1,0,28],orc:[1,0,28]};
function faceSpot(D,id){const at=D.rig(D.rest),h=at.head||at.lid,q=FACE_AT[id]||[1,0,26];return [h[0]+q[0],h[1]+q[1],q[2]];}
