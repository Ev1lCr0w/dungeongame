"use strict";
// ═══════════════════════════════════════════════════════════════
//  FIGURES — one rig poses every two-legged thing in the dungeon.
//  Units: feet at (0,0), a human stands about 64 tall, facing right.
// ═══════════════════════════════════════════════════════════════
const POSES={
  i0:{sw:0,br:0},i1:{sw:0,br:.5},i2:{sw:0,br:1},
  w0:{sw:1,br:.2,up:0},w1:{sw:0,br:.6,up:1.6},w2:{sw:-1,br:.2,up:0},w3:{sw:0,br:.6,up:1.6},
  at:{sw:.7,br:.4,atk:1},
};

// ── WEAPONS: grip at origin, business end toward -y ──
const STEEL='#b9c4cf',IRON='#7d8792',WOOD='#7a5230',LEATHER='#6b4329',GOLD='#d9a93f';
function drawWeapon(P,kind,glowCol){
  const blade=(len,w,col,tip=5)=>{
    P.part(poly([[-w,-6],[-w*.86,-len+tip],[0,-len],[w*.86,-len+tip],[w,-6]]),col,{vol:1.3,line:1});
    P.line(poly([[0,-8],[0,-len+tip]]),dark(col,.45),.8,.7);
  };
  const hilt=(gw,col)=>{
    P.part(box(-1.2,-5,2.4,9,1),LEATHER,{vol:.8});P.part(oval(0,5,1.9),col,{vol:.9});
    P.part(curve([[-gw,-6.8],[-gw*.5,-5],[0,-7.4],[gw*.5,-5],[gw,-6.8],[gw,-4.4],[0,-4.2],[-gw,-4.4]]),col,{vol:.9});
  };
  const haft=(a,b,w=1.35)=>P.part(limb([[0,a,w],[0,(a+b)/2,w*.92],[0,b,w]]),WOOD,{vol:.9});
  switch(kind){
    case 'sword':blade(34,2.6,STEEL);hilt(6.5,GOLD);break;
    case 'flame':blade(35,3,'#e8803a',7);hilt(7,'#8c2f1c');
      P.fill(curve([[-1,-9],[-2,-20],[0,-31],[1.6,-20],[1,-9]]),'#ffe08a',.75);P.glow(0,-21,9,'#ff8a2e',.6);break;
    case 'frost':blade(35,3,'#9fd8f2',8);hilt(7,'#4b6f9c');
      P.fill(curve([[-1,-9],[-1.6,-20],[0,-32],[1.4,-20],[1,-9]]),'#f1fcff',.8);P.glow(0,-21,9,'#7fd0ff',.5);break;
    case 'rapier':P.part(poly([[-.9,-6],[0,-39],[.9,-6]]),'#d5dde4',{vol:.7});
      P.part(box(-1,-4,2,8,1),'#2e2430',{vol:.6});P.line(curve([[-4,-6],[-5,0],[0,5]],false),GOLD,1.2);P.part(oval(0,-5.5,4.2,1.7),GOLD,{vol:.9});break;
    case 'axe':haft(12,-34,1.5);
      for(const f of[1,-1])P.part(curve([[f*1,-32],[f*7,-37],[f*13,-37],[f*14.5,-28],[f*13,-19],[f*7,-22],[f*1,-25]]),IRON,{vol:2.1});
      for(const f of[1,-1])P.line(curve([[f*12.6,-36],[f*14,-28],[f*12.6,-20]],false),'#e6edf3',1.1,.85);
      P.part(oval(0,-28.5,2.7,4.6),'#5b4632',{vol:1});break;
    case 'hatchet':haft(6,-20,1.2);P.part(curve([[.5,-20],[7,-23],[10,-17],[8,-11],[.5,-13]]),IRON,{vol:1.5});break;
    case 'bow':{
      const b=curve([[-1,-23],[5,-17],[8,-7],[6.5,0],[8,7],[5,17],[-1,23]],false);
      P.line(b,dark(WOOD,.7),4.2);P.line(b,'#9a6a3a',2.8);P.line(b,'#d5a261',.8,.8);
      P.line(poly([[-1,-23],[-1,23]]),'#e9e1cd',.55,.8);P.part(box(5.2,-4,3.6,8,1.4),LEATHER,{vol:.9});break;}
    case 'staff':haft(24,-32,1.5);
      P.line(curve([[0,-30],[-5,-35],[-4,-42],[2,-44],[6,-40]],false),dark(WOOD,.6),4);P.line(curve([[0,-30],[-5,-35],[-4,-42],[2,-44],[6,-40]],false),WOOD,2.6);
      P.part(oval(1,-37.6,3.1),'#69c8ec',{vol:1.4,hi:'#ffffff'});P.glow(1,-37.6,9,'#6fd0ff',.7);break;
    case 'mace':haft(6,-19,1.4);P.part(oval(0,-25,5.2,6),'#a9925a',{vol:2});
      for(const f of[-1,-.45,.45,1])P.part(curve([[f*3.4,-31],[f*8.6,-28],[f*8.8,-23],[f*3.4,-19.4]]),mix(GOLD,IRON,.4),{vol:1});
      P.part(poly([[-1.6,-30],[0,-35.5],[1.6,-30]]),GOLD,{vol:.7});P.part(oval(0,-18.4,3.4,1.5),GOLD,{vol:.8});break;
    case 'hammer':haft(8,-25,1.5);P.part(box(-8.5,-33,17,9.5,1.6),IRON,{vol:2});P.part(box(-2.6,-34,5.2,11.5,1),GOLD,{vol:1});break;
    case 'club':P.part(limb([[0,6,1.8],[0,-8,2.6],[.6,-24,5],[0,-31,3.6]]),'#6a4a30',{vol:2});
      for(const [x,y] of[[-4,-22],[4.6,-25],[0,-29],[4,-17]])P.part(poly([[x-1.4,y+1],[x*1.6,y-1],[x+1,y-2]]),'#c9c2b0',{vol:.5});break;
    case 'dagger':blade(17,1.8,STEEL,4);hilt(3.6,IRON);break;
    case 'cleaver':P.part(curve([[-1.5,-5],[-2,-24],[4,-27],[8,-20],[6.5,-6]]),'#8b8d86',{vol:1.6});P.line(curve([[4.6,-26],[7.6,-20],[6.4,-8]],false),'#d9dcd2',.9,.8);P.part(box(-1.3,-5,2.6,10,1),LEATHER,{vol:.8});break;
    case 'bone':P.part(limb([[0,5,1.6],[0,-8,1.3],[0,-20,1.7]]),'#cfc4a4',{vol:.9});P.part(oval(-1.5,-21,2),'#cfc4a4',{vol:.8});P.part(oval(1.6,-21,2),'#cfc4a4',{vol:.8});break;
    case 'lichstaff':P.part(limb([[0,34,1.6],[.7,0,1.9],[0,-42,1.7]]),'#3a2c44',{vol:1.1});
      for(const f of[1,-1])P.part(limb([[0,-42,1.6],[f*8,-48,1.5],[f*7,-57,1.1],[f*2.6,-62,.4]]),'#c9bd9b',{vol:1.1});
      P.part(oval(0,-51,4),glowCol||'#7dffb0',{vol:1.6,hi:'#fff'});P.glow(0,-51,17,glowCol||'#7dffb0',.75);break;
  }
}
const WEAPON_ART={Longsword:'sword',Greataxe:'axe',Rapier:'rapier',Longbow:'bow',Quarterstaff:'staff',Mace:'mace',Warhammer:'hammer',Flametongue:'flame','Frost Brand':'frost'};
function gearRoot(n){return n?n.replace(/^(Rare|Legendary) /,'').replace(/( \+\d+)+$/,''):null;}

// ── SHIELDS: centre at origin ──
function drawShield(P,kind){
  if(kind==='Tower Shield'){
    P.part(curve([[-8,-14],[0,-16],[8,-14],[9,0],[8,13],[0,17],[-8,13],[-9,0]]),'#8d99a6',{vol:2.6});
    P.part(curve([[-5.4,-10.5],[0,-12],[5.4,-10.5],[6,0],[5.4,10],[0,13],[-5.4,10],[-6,0]]),'#6b2430',{vol:1.2});
    P.part(box(-1.2,-12,2.4,24,1),GOLD,{vol:.7});P.part(box(-5.6,-2.4,11.2,2.6,1),GOLD,{vol:.7});P.part(oval(0,-1,2.6),GOLD,{vol:1});
  }else{
    P.part(oval(0,0,9.4,10.4),'#5a3c26',{vol:2.2});
    P.within(oval(0,0,9.4,10.4),()=>{for(let i=-2;i<=2;i++)P.line(poly([[i*3.6,-11],[i*3.6,11]]),'#2a180d',.7,.8);});
    P.line(oval(0,0,8.8,9.8),'#8b8f96',1.7);P.line(oval(0,0,9,10),'#d7dade',.5,.6);P.part(oval(0,0,3),IRON,{vol:1.3});
  }
}

// ── FACES: head centre at origin, turned a little to the right ──
function eyes(P,o={}){
  const y=o.y??-.4,x=o.x??2.1,g=o.gap??2.7,c=o.col||'#2a1a18';
  if(o.glow){P.glow(x-g,y,o.r||4.2,o.glow,.85);P.glow(x+g,y,o.r||4.2,o.glow,.85);return;}
  for(const s of[-1,1]){
    P.fill(oval(x+s*g,y,1.45,.95),'#cfc3b0');P.fill(oval(x+s*g+.3,y+.05,.85,.95),dark(c,.35));
    P.line(curve([[x+s*g-1.9,y-1.5+(s<0?0:.0)-(o.angry&&s<0?.5:0)],[x+s*g,y-2.1],[x+s*g+1.9,y-1.5-(o.angry&&s>0?.5:0)]],false),o.brow||'#2a1712',1,.9);
  }
}
const SKIN={human:'#d9a27c',elf:'#ecd0b4',dwarf:'#d4916c',halfling:'#e0ac82',halforc:'#74855a',dragonborn:'#b0633a',tiefling:'#a34a48'};
const HAIR={human:'#5a3420',elf:'#e4d29a',dwarf:'#b5521f',halfling:'#7d4a25',halforc:'#1d1a20',dragonborn:'#5b2a1b',tiefling:'#22141f'};
function heroHead(P,race,sex,cover){
  const sk=SKIN[race]||SKIN.human,hr=HAIR[race]||HAIR.human,f=sex==='f';
  if(race==='dragonborn'){
    for(const s of[0,1])P.part(limb([[-3+s*2.4,-5,2.2],[-9+s*2,-9,1.6],[-14+s*2.6,-8.4,.4]]),'#d9c69a',{vol:1});
    P.part(curve([[-7.5,-3],[-4,-8.6],[3,-8],[7,-3.6],[13.5,-.6],[14,3.4],[7,5.2],[1,8],[-6,6]]),sk,{vol:2.6});
    P.part(curve([[4,3],[13,2.6],[12.4,4.8],[5,7],[0,7.6]]),mix(sk,'#f0d6a4',.4),{vol:1.1});
    P.line(curve([[3.4,2.9],[8,3.4],[13.6,2.2]],false),dark(sk,.7),.8);P.fill(oval(12,.2,.8,.5),'#1a0d0a');
    for(let i=0;i<4;i++)P.part(poly([[-6+i*3,-6.8-i*.4],[-5.4+i*3,-10.4-i*.2],[-3.4+i*3,-7.2-i*.4]]),dark(sk,.25),{vol:.6});
    P.fill(oval(4.4,-2.2,1.9,1.5),'#ffd45a');P.fill(oval(4.8,-2.2,.55,1.4),'#1a0d0a');P.line(curve([[1.6,-3.8],[4.4,-4.6],[7.4,-2.8]],false),dark(sk,.6),1.2);
    return;
  }
  if(!cover&&(f||race==='elf'))P.part(curve([[-8,-6],[0,-10],[7,-6],[6,1],[1,4],[-2,8],[-5,15],[-10.4,13],[-10.6,6],[-9.4,0]]),hr,{vol:2.4}); // long hair behind
  if(race==='tiefling')for(const s of[-1,1])P.part(limb([[s*4+.6,-6,2],[s*7.4+.6,-11,1.6],[s*6+.6,-16,.4]]),'#4a3038',{vol:1});
  const jaw=f?6.2:7.2;
  P.part(curve([[-6.8,-5],[-3.5,-8.6],[3,-8.8],[7,-5],[7.6,.6],[jaw-.6,5],[2.6,8.6],[-2,8],[-6,4]]),sk,{vol:2.3});
  // ears
  if(race==='elf')P.part(curve([[-5.2,-.6],[-9,-4],[-14.4,-6.6],[-10,1],[-5.4,3]]),sk,{vol:1});
  else if(race==='halforc'||race==='tiefling')P.part(curve([[-5.2,-1],[-8.5,-3],[-11.6,-3],[-8.6,1.6],[-5.2,2.6]]),sk,{vol:1});
  else P.part(oval(-5.8,.8,1.7,2.4),sk,{vol:.9});
  // cheek warmth, nose, mouth
  P.soft(5.4,2.6,3.4,'#c04a3a',.28);P.soft(-1.6,3,3,'#c04a3a',.2);
  eyes(P,{col:race==='tiefling'?'#d9a11c':race==='elf'?'#2e6b57':'#2b3a4a',brow:dark(hr,.3)});
  P.line(curve([[3.2,-.6],[4.8,2.1],[3.2,2.7]],false),dark(sk,.45),.9,.8);
  P.line(curve([[.9,4.9],[3,5.4],[4.9,4.6]],false),f?'#8c2f34':dark(sk,.6),f?1.3:1);
  if(race==='halforc')for(const x of[1.1,4.7])P.part(poly([[x-.7,5.6],[x,2.7],[x+.7,5.6]]),'#efe6cf',{vol:.4,line:.6});
  if(race==='dwarf'&&!f){
    P.part(curve([[-6.6,.5],[-3,3.4],[2.6,3],[7,1],[7.6,7],[5,13],[1.6,18.4],[-2.6,14],[-6.6,8]]),hr,{vol:2.2});
    for(const [a,b] of[[-3,13],[0,16],[3.4,14]])P.line(curve([[a*.8,5],[a,9],[a*.6+.6,b]],false),dark(hr,.45),.8,.7);
    P.line(curve([[.6,5],[3,5.6],[5.2,4.8]],false),'#5a1d18',1.1);
  }else if(!f&&race==='human')P.fill(curve([[-4,4],[0,6.6],[3,7],[6.6,3.6],[5.4,7.2],[2.4,9],[-2,8.2]]),dark(hr,.1),.5);
  if(cover)return;
  // hair on top
  if(race==='halforc'&&!f)P.part(curve([[-7,-3],[-6,-8],[0,-13],[5,-9],[2,-7],[-3,-6]]),hr,{vol:1.4});
  else if(race==='halfling')for(const [x,y,r] of[[-6,-3,3.4],[-5,-7,3.6],[-.6,-9,3.8],[4,-8,3.4],[7,-5,2.5]])P.part(oval(x,y,r),hr,{vol:1.3});
  else P.part(curve([[-8.2,2],[-8.6,-5],[-4,-10.6],[3,-11],[7.8,-7],[7.6,-3.6],[4,-6],[-.6,-5.4],[-4,-2],[-5.6,2.6]]),hr,{vol:1.9});
  if(race==='dwarf'&&f)for(const s of[-7,7.6])P.part(limb([[s,2,2],[s*1.12,8,2.1],[s*1.04,14,1.3]]),hr,{vol:1.1});
}
function drawHelm(P,kind){
  const db=kind==='Dragonbone Helm',c=db?'#d8caa2':'#8a95a1';
  if(db)for(const s of[-1,1])P.part(limb([[s*6,-6,2.4],[s*12,-10,2],[s*13.4,-18,.4]]),'#efe3c2',{vol:1.1});
  P.part(curve([[-8.8,3],[-9.2,-5],[-4.4,-11.6],[3.4,-11.8],[8.8,-6],[9,-1.8],[4.6,-2.8],[-1.4,-2.8],[-4.2,0],[-4.6,6],[-7.6,7]]),c,{vol:2.3});
  P.part(poly([[2.2,-9],[4.2,-9],[4.8,2.6],[3.2,3.4]]),light(c,.2),{vol:.8});
  if(!db){P.part(curve([[-3,-11],[-9,-17],[-15,-14],[-15,-6],[-11,-9],[-6,-10]]),'#9c2b2b',{vol:1.6});P.line(curve([[-8.8,-1],[-4,-3.6],[8.6,-2.6]],false),GOLD,1.1);}
  else for(let i=0;i<4;i++)P.part(poly([[-5+i*3.2,-3],[-4+i*3.2,.2],[-3+i*3.2,-3]]),'#fff6dc',{vol:.4,line:.6});
}

// ── THE RIG ──
function humanoid(P,o,p){
  const b=o.bulk||1,lg=(o.leg||1)*1.17,sw=p.sw||0,br=p.br||0,up=p.up||0,atk=p.atk||0;
  const hipY=-23*lg-up,tl=(o.torsoLen||20),shY=hipY-tl-br*.7,shW=(o.sh||8.6)*b,hx=(o.hunch??1.2)+atk*4,wst=(o.waist||6)*b;
  const g={hipY,shY,shW,wst,b,br,sw,hx,p};
  if(o.back)o.back(P,g);
  if(o.cape){
    const c=o.cape,l=c.len||1,fl=-sw*2-br*1.6-atk*5,by=-3*(2-l)-up*.4-(1-l)*24;
    P.part(curve([[-shW*.7+hx,shY-2],[shW*.8+hx,shY-1],[shW*1.05,hipY],[shW*1.02+fl*.3,by],[-2+fl,by+1.4],[-shW-8+fl,by-1],[-shW-6.4+fl*.6,hipY+4],[-shW-1.6,shY+6]]),c.col,{vol:3.2});
    for(const k of[.2,.55,.85])P.line(curve([[-shW*.7*k+hx,shY+4],[-shW*k-1+fl*.4,hipY],[-(shW+7)*k+fl,by]],false),dark(c.col,.5),1,.7);
    if(c.trim)P.line(curve([[shW*.7+fl*.3,by-1],[-2+fl,by+.4],[-shW-7.4+fl,by-2]],false),c.trim,1.3);
    if(c.ragged)for(let i=0;i<5;i++){const x=-shW-3+fl+i*(shW*1.8)/5;P.part(poly([[x,by-2],[x+1.8,by+4.5],[x+4,by-2]]),c.col,{vol:.8});}
  }
  // the far arm carries the weapon, out ahead
  const al=o.arm||1,aw=(o.armW||2.9)*b;
  const farS=[shW*.82+hx,shY+3],ang=atk?-.35:.55+sw*.22,
    fe=[farS[0]+Math.sin(ang+.25)*9*al,farS[1]+Math.cos(ang+.25)*9*al],ha=ang+(atk?.95:.95),
    fh=[fe[0]+Math.sin(ha)*8.6*al,fe[1]+Math.cos(ha)*8.6*al];
  const wrot=o.wrot!==undefined?o.wrot:.22;
  const farArm=()=>{
    P.part(limb([[...farS,aw*1.12],[...fe,aw*.95],[...fh,aw*.72]]),o.sleeve||o.skin,{vol:1.7});
    if(o.bracer)P.part(limb([[fe[0]*.6+fh[0]*.4,fe[1]*.6+fh[1]*.4,aw*1.05],[fe[0]*.1+fh[0]*.9,fe[1]*.1+fh[1]*.9,aw*.95]]),o.bracer,{vol:1});
    if(o.weapon)P.at(fh[0]+.6,fh[1],wrot+(atk?1.15:0)+sw*.06,o.wscale||1,()=>drawWeapon(P,o.weapon,o.wglow));
    P.part(oval(fh[0]+.5,fh[1],aw*.92),o.glove||o.skin,{vol:1.1});
    if(o.claw)claws(P,fh[0]+1,fh[1]+1,o.claw,aw);
  };
  if(!o.armsOver)farArm();
  // legs
  if(!o.robe){
    const lw=(o.legW||3.5)*b,sp=(o.stance||4)*b;
    for(const s of[1,-1]){
      const q=s*sw,fx=s*sp*(s>0?1.45:1.15)+q*5.5+(s>0?1.2:-.6),fy=-(q>0?0:Math.abs(q)*1.6)-(p.up&&s>0?2.6:0),kx=s*sp*1.2+q*2.8+(s>0?2.6:.6),ky=hipY*.52;
      P.part(limb([[s*sp*.8,hipY+1,lw*1.15],[kx,ky,lw*.95],[fx,fy-3.4,lw*.74]]),s>0?dark(o.legCol,.18):o.legCol,{vol:1.8});
      if(o.boot!==null){const bc=o.boot||'#4a3022';
        P.part(limb([[kx*.35+fx*.65,ky*.35+(fy-3)*.65,lw*1.02],[fx,fy-3,lw*.92]]),bc,{vol:1.3});
        P.part(curve([[fx-lw*1.05,fy-4],[fx+lw*.6,fy-4.4],[fx+lw*1.9,fy-1.8],[fx+lw*1.9,fy],[fx-lw*1.1,fy]]),bc,{vol:1.2});
      }else P.part(curve([[fx-lw,fy-3.4],[fx+lw*.8,fy-3.8],[fx+lw*2.2,fy-1.2],[fx+lw*2,fy],[fx-lw*1.1,fy]]),o.skin,{vol:1.1});
    }
  }else{
    const c=o.robe,k=sw*2.4,w=(o.robeW||11)*b;
    if(!o.floaty)for(const s of[1,-1])P.part(oval(s*4+s*sw*3+1.6,-1.4,4,1.9),o.boot||'#33231c',{vol:.9});
    P.part(curve([[-wst,hipY-3],[wst,hipY-3],[w*.86,hipY*.5],[w+k*.6,-2.4-up*.4],[w*.3+k,-.6],[-w*.4+k,-.4],[-w+k*.4,-2.2],[-w*.88,hipY*.5]]),c,{vol:3.1});
    for(const f of[-.6,-.15,.4,.75])P.line(curve([[wst*f,hipY],[w*.75*f+k*.2,hipY*.5],[w*f+k,-2]],false),dark(c,.55),1,.75);
    if(o.hem)P.line(curve([[-w+k*.4+.8,-3.4],[-w*.4+k,-1.8],[w*.3+k,-2],[w+k*.6-.8,-3.6]],false),o.hem,1.7);
  }
  // torso
  const T=curve([[-shW+hx,shY+1],[-shW*.5+hx,shY-2.2],[shW*.5+hx,shY-2.2],[shW+hx,shY+1],[shW*.96+hx*.6,shY+8],[wst*1.02,hipY-3],[wst*1.08,hipY+3],[-wst*1.08,hipY+3],[-wst*1.02,hipY-3],[-shW*.98+hx*.6,shY+8]]);
  g.T=T;P.part(T,o.chest||o.skin,{vol:3});
  if(o.torso)P.within(T,()=>o.torso(P,g));
  if(o.over)o.over(P,g);
  if(o.belt){P.part(box(-wst*1.12,hipY-3.2,wst*2.24,3.6,1.2),o.belt,{vol:.9});P.part(box(-.6,hipY-3.8,4,4.6,1),o.buckle||GOLD,{vol:.8});}
  if(o.armsOver)farArm();
  // head
  const hs=(o.headS||1)*.93;
  P.part(limb([[hx*.9,shY+1,3.2*b],[hx*1.1+.4,shY-4,3]]),dark(o.neck||o.skin,.25),{vol:1});
  P.at(hx*1.35+.8+(o.headX||0),shY-9.6*hs*(o.neckL||1)-br*.3,(o.tilt||0)+atk*.06,hs,()=>o.head(P,g));
  // near arm
  const nS=[-shW*.88+hx,shY+3],na=(atk?.5:-.28)-sw*.42,
    ne=[nS[0]+Math.sin(na)*9*al,nS[1]+Math.cos(na)*9*al],nb=na+(o.shield?1.35:.5)+atk*.5,
    nh=[ne[0]+Math.sin(nb)*8.4*al,ne[1]+Math.cos(nb)*8.4*al];
  P.part(limb([[...nS,aw*1.22],[...ne,aw],[...nh,aw*.76]]),o.sleeve||o.skin,{vol:1.8});
  if(o.wide){ // hanging sleeve
    P.part(curve([[ne[0]-aw*.8,ne[1]-3],[nh[0]+aw*1.2,nh[1]-3],[nh[0]+aw*1.4,nh[1]+4],[nh[0]-2,nh[1]+9.5],[ne[0]-aw*1.5,ne[1]+5]]),o.sleeve,{vol:1.7});}
  if(o.bracer)P.part(limb([[ne[0]*.6+nh[0]*.4,ne[1]*.6+nh[1]*.4,aw*1.1],[ne[0]*.1+nh[0]*.9,ne[1]*.1+nh[1]*.9,aw]]),o.bracer,{vol:1.1});
  P.part(oval(nh[0],nh[1]+.4,aw*.96),o.glove||o.skin,{vol:1.1});
  if(o.claw)claws(P,nh[0],nh[1]+1,o.claw,aw);
  if(o.pauldron){
    P.part(curve([[nS[0]-5*b,nS[1]+2.6],[nS[0]-4*b,nS[1]-4.4],[nS[0]+2*b,nS[1]-6],[nS[0]+5.4*b,nS[1]-1.6],[nS[0]+4*b,nS[1]+3.6]]),o.pauldron,{vol:1.8});
    P.part(curve([[farS[0]-3.4*b,farS[1]-1],[farS[0]-1,farS[1]-5.4],[farS[0]+4.6*b,farS[1]-3.4],[farS[0]+5*b,farS[1]+2],[farS[0],farS[1]+2.6]]),o.pauldron,{vol:1.5});
  }
  if(o.shield)P.at(nh[0]-1.4,nh[1]+1,-.06,1,()=>drawShield(P,o.shield));
  if(o.near)o.near(P,g,nh);
}
function claws(P,x,y,c,w){for(let i=-1;i<=1;i++)P.part(poly([[x+i*w*.7-.8,y],[x+i*w*.95+.7,y+w*1.9],[x+i*w*.7+.9,y]]),c,{vol:.4,line:.6});}
// torso dressings
const DRESS={
  plate(c,trim){return(P,g)=>{const y=g.shY,h=g.hipY,x=g.hx;
    P.line(curve([[x+1.6,y-2],[x*.6+2,(y+h)/2],[1.4,h]],false),dark(c,.6),1);P.line(curve([[x+2.6,y-1],[x*.6+3,(y+h)/2],[2.4,h]],false),light(c,.6),.6,.7);
    P.line(curve([[-g.shW+x,y+9],[-3+x*.7,y+12],[1,y+10.5],[5+x*.7,y+12],[g.shW+x,y+9]],false),dark(c,.6),1.1);
    for(let i=0;i<2;i++)P.line(curve([[-g.shW,h-3-i*4],[1,h-1.6-i*4],[g.shW,h-3-i*4]],false),dark(c,.55),.9);
    if(trim)P.line(curve([[-g.shW*.8+x,y],[x+1.6,y+4.4],[g.shW*.8+x,y]],false),trim,1.7);};},
  mail(c){return(P,g)=>{for(let r=0,y=g.shY-2;y<g.hipY+4;y+=2.1,r++)for(let x=-g.shW-2;x<g.shW+3;x+=2.4)P.line(curve([[x+(r&1)*1.2,y],[x+1.2+(r&1)*1.2,y+1.5],[x+2.4+(r&1)*1.2,y]],false),dark(c,.62),.7,.85);};},
  scale(c){return(P,g)=>{for(let r=0,y=g.shY-2;y<g.hipY+4;y+=3.4,r++)for(let x=-g.shW-3;x<g.shW+4;x+=4)P.part(curve([[x+(r&1)*2,y],[x+4+(r&1)*2,y],[x+3.4+(r&1)*2,y+3.4],[x+2+(r&1)*2,y+5],[x+.6+(r&1)*2,y+3.4]]),mix(c,'#ffb35c',PX.rnd()*.22),{vol:.8,line:.6});};},
  hide(c){return(P,g)=>{for(let i=0;i<34;i++){const x=(PX.rnd()*2-1)*g.shW,y=g.shY+PX.rnd()*(g.hipY-g.shY);P.line(poly([[x,y],[x-1.2,y+3.2]]),PX.rnd()<.5?dark(c,.5):light(c,.3),.8,.8);}};},
  jerkin(c){return(P,g)=>{P.line(curve([[g.hx+1.8,g.shY-1],[2,g.hipY]],false),dark(c,.65),1);
    for(let i=0;i<4;i++){const y=g.shY+4+i*4;P.line(poly([[g.hx*.6-.4,y],[g.hx*.6+3.8,y+1.6]]),light(c,.45),.7);}
    P.line(curve([[-g.shW,g.shY+2],[2,g.hipY-6],[g.wst+1,g.hipY-1]],false),dark(LEATHER,.2),2.1);};},
  chestbare(sk){return(P,g)=>{const x=g.hx,y=g.shY;P.line(curve([[-g.shW*.72+x,y+5],[-2.6+x,y+8.4],[1.4+x,y+6]],false),dark(sk,.45),1,.8);P.line(curve([[1.4+x,y+6],[4.6+x,y+8.2],[g.shW*.8+x,y+5]],false),dark(sk,.45),1,.8);
    P.line(poly([[1.2+x*.6,y+8],[1.2,g.hipY-1]]),dark(sk,.45),.9,.7);for(let i=0;i<2;i++)P.line(curve([[-3,y+11.5+i*3],[1,y+12.4+i*3],[5,y+11.5+i*3]],false),dark(sk,.4),.7,.6);};},
  robe(c,trim){return(P,g)=>{P.line(curve([[g.hx-4,g.shY-2],[g.hx+1.6,g.shY+6],[1.8,g.hipY+3]],false),trim,1.7);P.line(curve([[g.hx+6,g.shY-2],[g.hx+1.6,g.shY+6]],false),trim,1.7);
    for(const k of[-.6,.6])P.line(curve([[g.shW*k+g.hx,g.shY+4],[g.wst*k,g.hipY]],false),dark(c,.5),.9,.7);};},
};
const ARMOR_ART={'Chain Shirt':['#98a3ad','mail'],'Troll Hide':['#54683a','hide'],'Dragon Scale Mail':['#a8391f','scale']};
const BUILD={human:{},elf:{leg:1.1,bulk:.92},dwarf:{leg:.68,bulk:1.2,torsoLen:18},halfling:{leg:.66,bulk:.88,torsoLen:16,headS:.98},halforc:{bulk:1.2,leg:1.03},dragonborn:{bulk:1.16,leg:1.03},tiefling:{leg:1.05,bulk:.97}};

// ── HEROES ──
function heroPaint(h){ // h: {race,cls,sex,weapon,shield,armor,helm,cloak,boots}
  const sk=SKIN[h.race]||SKIN.human,f=h.sex==='f',bd=BUILD[h.race]||{};
  const o={skin:sk,legCol:'#4b3a3a',belt:LEATHER,...bd};
  o.bulk=(bd.bulk||1)*(f?.9:1);if(f)o.waist=5.1;
  let hood=null;
  switch(h.cls){
    case 'fighter':Object.assign(o,{chest:'#8895a4',torso:DRESS.plate('#8895a4',GOLD),sleeve:'#5d6874',bracer:'#8895a4',glove:'#59483a',legCol:'#5d6874',boot:'#717d8a',pauldron:'#9aa7b5',cape:{col:'#8e2a2d',len:.86}});break;
    case 'barbarian':Object.assign(o,{chest:f?'#6e4a30':sk,torso:f?DRESS.hide('#6e4a30'):DRESS.chestbare(sk),sleeve:sk,bracer:'#6e4a30',legCol:'#5c4630',boot:'#6d5138',belt:'#8d6a42',bulk:o.bulk*1.14,wscale:1.08});
      o.over=(P,g)=>{for(let i=0;i<9;i++){const x=-g.shW-3+i*(g.shW*2+6)/8;P.part(oval(x+g.hx,g.shY-.5+Math.sin(i*2)*1,3.4,3),i&1?'#8a6a48':'#755637',{vol:1.2});}
        P.line(curve([[-g.shW*.6+g.hx,g.shY+3],[0,g.hipY-5]],false),'#3b2416',2.4);
        P.part(curve([[-6,g.hipY],[6,g.hipY],[5,g.hipY+9],[0,g.hipY+12],[-5,g.hipY+9]]),'#7a5c3c',{vol:1.6});};break;
    case 'rogue':Object.assign(o,{chest:'#39423c',torso:DRESS.jerkin('#39423c'),sleeve:'#2c3230',bracer:'#4c3626',glove:'#2b211c',legCol:'#2b2e33',boot:'#3c2b21',cape:{col:'#26352e',len:.92}});hood='#2c3d34';break;
    case 'ranger':Object.assign(o,{chest:'#5b4a2c',torso:DRESS.jerkin('#5b4a2c'),sleeve:'#3f5a35',bracer:'#5f3f25',legCol:'#4a412e',boot:'#5a3c25',cape:{col:'#37562f',len:1},wrot:.05});hood='#40633a';
      o.back=(P,g)=>{P.at(-g.shW-1,g.shY+4,-.45,1,()=>{P.part(box(-3,-6,6,20,2),LEATHER,{vol:1.3});for(let i=-1;i<=1;i++){P.line(poly([[i*1.7,-6],[i*1.7,-12]]),'#c9b48a',.8);P.part(poly([[i*1.7-1.3,-14.5],[i*1.7,-11],[i*1.7+1.3,-14.5]]),'#d8d2c0',{vol:.4,line:.5});}});};break;
    case 'wizard':Object.assign(o,{chest:'#2e4a86',torso:DRESS.robe('#2e4a86','#c9b06a'),robe:'#2a4279',hem:'#c9b06a',sleeve:'#34528f',wide:1,belt:'#8d6a34',wrot:.04});hood='hat';break;
    case 'cleric':Object.assign(o,{chest:'#d8cdb4',torso:DRESS.robe('#d8cdb4','#b98a2e'),robe:'#cfc3a8',hem:'#b98a2e',sleeve:'#d8cdb4',wide:1,belt:'#b98a2e',robeW:9.6});hood='#e6dcc2';
      o.over=(P,g)=>{P.part(curve([[-1.4,g.shY+1],[4.4,g.shY+1],[4.8,g.hipY+13],[1.6,g.hipY+15],[-1.6,g.hipY+13]]),'#a3322f',{vol:1.2});
        P.part(box(.6,g.shY+5,1.9,8,.6),GOLD,{vol:.6});P.part(box(-1.2,g.shY+7,5.6,1.9,.6),GOLD,{vol:.6});P.glow(1.6,g.shY+8,5,'#ffe08a',.35);};break;
    case 'paladin':Object.assign(o,{chest:'#d3d6dc',torso:DRESS.plate('#d3d6dc',GOLD),sleeve:'#9aa1ad',bracer:'#d9b04e',glove:'#c9ced6',legCol:'#a9afba',boot:'#c9ced6',pauldron:'#dcc06a',cape:{col:'#4d3a86',len:1,trim:GOLD}});
      o.over=(P,g)=>{P.part(curve([[-3.4,g.hipY-1],[5.4,g.hipY-1],[5,g.hipY+13],[1,g.hipY+15.6],[-3.2,g.hipY+13]]),'#4d3a86',{vol:1.4});P.line(poly([[1,g.hipY+2],[1,g.hipY+11]]),GOLD,1.4);P.line(poly([[-1.6,g.hipY+5],[3.6,g.hipY+5]]),GOLD,1.4);};break;
  }
  const arm=ARMOR_ART[gearRoot(h.armor)];
  if(arm){o.chest=arm[0];o.torso=DRESS[arm[1]](arm[0]);if(o.sleeve!==sk&&!o.wide)o.sleeve=dark(arm[0],.25);
    if(arm[1]==='scale')o.pauldron=light(arm[0],.1);if(arm[1]==='hide')o.pauldron=dark(arm[0],.15);}
  const cl=gearRoot(h.cloak);if(cl)o.cape={col:'#4c2a62',len:1,trim:'#a06ac0',ragged:1};
  const bt=gearRoot(h.boots);if(bt==='Leather Boots')o.boot='#8a5a33';if(bt==='Elven Boots')o.boot='#3f8a5c';
  o.weapon=h.weapon==='none'?null:WEAPON_ART[gearRoot(h.weapon)]||'sword';if(o.weapon==='staff'||o.weapon==='bow')o.wrot=.04;
  const sh=gearRoot(h.shield);if(sh)o.shield=sh;
  const helm=gearRoot(h.helm);
  o.head=P=>{
    const covered=helm||(hood&&h.race!=='dragonborn');
    if(helm){heroHead(P,h.race,h.sex,true);P.at(0,0,0,h.race==='dragonborn'?1.02:1,()=>drawHelm(P,helm));return;}
    if(hood&&hood!=='hat')P.part(curve([[-9.6,5],[-10.4,-5],[-5,-12.4],[3,-12.6],[8.6,-7],[8.4,2],[5,9],[-3,11.4],[-9,10]]),dark(hood,.45),{vol:1.6});
    heroHead(P,h.race,h.sex,covered&&hood!=='hat');
    if(hood==='hat'){
      if(h.race==='human'&&!f)P.part(curve([[-5,3],[0,5],[6.4,2.6],[6,9],[2,17],[-3,10]]),'#cfc8ba',{vol:1.8});
      P.part(curve([[-6.4,-6],[-5,-13],[-8,-22],[-15,-27],[-6,-27],[2,-21],[6.4,-12],[8,-6]]),'#2e4a86',{vol:2.4});
      P.part(curve([[-14,-3],[-6,-7.6],[5,-8],[15,-5],[9,-3.4],[0,-2.8],[-7,-2]]),'#34528f',{vol:1.6});
      P.line(curve([[-7,-7.4],[0,-8.8],[7.6,-7.6]],false),'#c9b06a',1.8);P.glow(3,-10.6,4,'#ffe9a0',.6);
    }else if(hood){
      P.part(curve([[-9.6,8],[-10.6,-4],[-5.4,-12.6],[3,-13.2],[8.8,-8],[8.9,-3.6],[4.4,-7.4],[-1,-7],[-4.4,-2.4],[-4.4,5],[-6.4,11]]),hood,{vol:2.1});
      if(h.cls==='ranger')P.part(curve([[-6,-10],[-13,-17],[-18,-17],[-13,-11],[-7,-7]]),'#c4593a',{vol:1});
      if(h.cls==='cleric')P.line(curve([[8.6,-4.6],[4,-8],[-1,-7.6],[-4.6,-3],[-4.8,5]],false),'#b98a2e',1.5);
      if(h.cls==='rogue')P.part(curve([[-3.6,2.6],[2,3.4],[7.4,1.6],[6,6],[2.6,8.8],[-2,8.2]]),'#1e2624',{vol:1.1});
    }else if(h.cls==='paladin'){
      P.line(curve([[-8,-2],[-2,-5],[8,-4]],false),dark(GOLD,.5),3);P.line(curve([[-8,-2],[-2,-5],[8,-4]],false),GOLD,1.9);
      for(let i=0;i<3;i++)P.part(curve([[-6,-3+i],[-11-i*1.4,-9+i*2.6],[-15+i*1.4,-9.6+i*4],[-10,-2+i*1.4]]),'#f0ead8',{vol:.9});P.glow(3,-4.8,3.4,'#fff0b0',.6);
    }else if(h.cls==='barbarian'&&h.race!=='dragonborn'){
      P.fill(curve([[-1.4,.6],[4,1.4],[7.6,0],[7.4,1.8],[4,3],[-1.4,2.2]]),'#a3262a',.8);
      if(!f&&h.race==='human')P.part(curve([[-4,4.6],[0,6.6],[3,6.4],[7,3.6],[6,8.4],[2.6,12],[-2.4,9.4]]),HAIR.human,{vol:1.4});
    }
  };
  if(h.race==='tiefling'){const bk=o.back;o.back=(P,g)=>{P.part(limb([[-3,g.hipY,1.8],[-12-g.br,g.hipY+9,1.5],[-15,g.hipY+17-g.br*2,1.1],[-20,g.hipY+13-g.br*2,.8]]),sk,{vol:1});P.part(poly([[-19,g.hipY+15],[-25,g.hipY+9],[-18.6,g.hipY+9.6]]),dark(sk,.3),{vol:.6});bk&&bk(P,g);};}
  return(P,p)=>humanoid(P,o,p);
}
function heroKey(h){return ['hero',h.race,h.cls,h.sex,gearRoot(h.weapon),gearRoot(h.shield),gearRoot(h.armor),gearRoot(h.helm),gearRoot(h.cloak),gearRoot(h.boots)].join('|');}
function heroNow(){const e=G.equip||{};return {race:G.race.id,cls:G.cls.id,sex:G.gender==='f'?'f':'m',weapon:G.weapon.name,shield:e.shield,armor:e.armor,helm:e.helm,cloak:e.cloak,boots:e.boots};}
function bakeHero(h,pose='i0',s){const k=heroKey(h),fn=heroPaint(h);return bake(k+pose,112,112,46,98,P=>fn(P,POSES[pose]),{seed:k,s});}

// ── HUMANOID MONSTERS ──
const FOLK={
  goblin(){const sk='#7f9c3f';return{skin:sk,leg:.62,torsoLen:15,bulk:.86,hunch:3,arm:1.02,headS:1.06,legCol:'#4a3a26',boot:null,chest:'#5c4229',torso:DRESS.jerkin('#5c4229'),belt:'#3b2718',bracer:'#4a3320',weapon:'dagger',claw:'#d8cfa8',
    head:P=>{for(const s of[-1,1])P.part(curve([[s*5+1,-2],[s*13+1,-8],[s*19+1,-8.4],[s*13+1,-.6],[s*6+1,3]]),sk,{vol:1.2});
      P.part(curve([[-7,-4],[-3,-8],[4,-8],[8,-3],[8,3],[4.4,8],[-1,8.4],[-6,4]]),sk,{vol:2.3});P.part(curve([[4,-1.4],[8,.8],[13,4.4],[7,4.6],[3,3]]),light(sk,.12),{vol:1.1});
      eyes(P,{x:2.6,y:-1.8,glow:'#ffcf3a',r:4.2});P.line(curve([[-1.6,-4.6],[1,-3]],false),dark(sk,.7),1.4);P.line(curve([[4,-3],[7.6,-4.6]],false),dark(sk,.7),1.4);
      P.fill(curve([[-2.6,4.4],[3,5.4],[8,4],[5,7.4],[0,7.4]]),'#2a0f12');for(const x of[-.6,2,4.8])P.fill(poly([[x,5],[x+.8,7],[x+1.6,5]]),'#e9e0c2');}};},
  tgoblin(){const o=FOLK.goblin();const sk='#c0a03c';Object.assign(o,{skin:sk,chest:'#6b2f6e',torso:DRESS.jerkin('#6b2f6e'),weapon:null});const h=o.head;
    o.back=(P,g)=>{P.part(curve([[-6,g.hipY+4],[-22,g.hipY+4],[-27,g.shY+2],[-20,g.shY-12],[-9,g.shY-9],[-3,g.shY]]),'#8a6238',{vol:4});P.line(curve([[-19,g.shY-8],[-13,g.shY-7]],false),'#d9b04e',2);
      for(const [x,y] of[[-18,-13],[-14,-14.6],[-10,-11],[-21,-10]])P.part(oval(x,g.shY+y,3),'#f2c64a',{vol:1.1});P.glow(-15,g.shY-13,11,'#ffd75a',.5);};
    o.head=(P,g)=>{h(P,g);P.part(curve([[-7,-5],[0,-9],[8,-5],[6,-13],[-1,-19],[-9,-21],[-5,-13]]),'#3e7a4a',{vol:1.7});P.part(oval(-9.5,-21,2),GOLD,{vol:.8});};return o;},
  orc(){const sk='#5f7d43';return{skin:sk,bulk:1.22,hunch:2.4,headS:1.02,legCol:'#4a3a2c',boot:'#3d2c20',chest:sk,torso:DRESS.chestbare(sk),belt:'#4e3524',bracer:'#4d4a4a',pauldron:'#5d5a5c',weapon:'axe',wscale:.92,
    over:(P,g)=>{P.line(curve([[-g.shW*.6+g.hx,g.shY],[1,g.shY+9],[g.wst,g.hipY-3]],false),'#3a271a',3);P.part(oval(1,g.shY+8,2.8),IRON,{vol:1});P.part(curve([[-6,g.hipY],[7,g.hipY],[5.6,g.hipY+10],[-4.6,g.hipY+10]]),'#6b3a28',{vol:1.5});},
    head:P=>{for(const s of[-1,1])P.part(curve([[s*6+.6,-2],[s*12+.6,-4.6],[s*7+.6,3]]),sk,{vol:.9});P.part(curve([[-7.4,-3],[-4,-8.4],[4,-8.4],[8,-3],[9,3],[6,9],[-2,9.4],[-7,5]]),sk,{vol:2.5});
      P.part(curve([[-6,-5],[-2,-9],[-3,-15],[2,-16],[4.6,-9],[2,-8]]),'#17131a',{vol:1.2});P.part(curve([[-4,-3.6],[1,-4.4],[8.6,-3.6],[8,-1.6],[2.6,-2.4],[-3.6,-1.4]]),dark(sk,.15),{vol:.8});
      eyes(P,{x:2.6,y:-.8,glow:'#ff5a2a',r:3.4});P.line(curve([[-2,5],[3,4],[8,5]],false),'#1e2a12',1.4);for(const x of[-.8,6])P.part(poly([[x-1.2,6.2],[x+.2,.6],[x+1.4,6.2]]),'#efe6c8',{vol:.6});}};},
  ogre(){const sk='#a98a6c';return{skin:sk,bulk:1.72,leg:.98,torsoLen:25,arm:1.38,hunch:5,headS:1.12,waist:9.4,legW:3.7,armW:3,legCol:'#5b4431',boot:null,chest:sk,belt:'#4e3524',weapon:'club',wscale:1.35,neckL:.8,
    torso:(P,g)=>{P.soft(1,g.hipY-8,15,light(sk,.4),.5);P.line(curve([[-8,g.shY+9],[0,g.shY+12],[9,g.shY+9]],false),dark(sk,.45),1.2,.7);P.fill(oval(3,g.hipY-6,1.1,1.6),dark(sk,.6));},
    over:(P,g)=>P.part(curve([[-13,g.hipY-1],[14,g.hipY-1],[11,g.hipY+13],[3,g.hipY+10],[-3,g.hipY+15],[-11,g.hipY+11]]),'#6d4a2d',{vol:2.4}),
    head:P=>{P.part(curve([[-7,-3],[-4,-8],[4,-8.4],[8,-3],[10,4],[6,10],[-3,10],[-8,5]]),sk,{vol:2.6});for(const s of[-1,1])P.part(oval(s*7.4+.6,0,2,2.6),sk,{vol:.9});P.part(oval(4.4,1.8,2.8,2.2),light(sk,.12),{vol:1});
      eyes(P,{x:2.6,y:-2,gap:2.5,col:'#3a1a10',angry:1});P.line(curve([[-2,6.6],[3,5.4],[8,6.6]],false),'#3a1c14',1.6);for(const x of[-1,6.6])P.part(poly([[x-1,7],[x,3],[x+1.2,7]]),'#e9dfc0',{vol:.5});P.part(poly([[0,-8],[1.4,-14],[3.6,-8]]),'#d9c69a',{vol:.8});}};},
  troll(){const sk='#4e6a66';return{skin:sk,bulk:1.5,leg:1.12,torsoLen:25,arm:1.62,hunch:8,headS:1.06,legCol:sk,boot:null,chest:sk,torso:DRESS.chestbare(sk),claw:'#d8d0b4',legW:3,belt:'#3e2c22',neckL:.72,wrot:0,
    back:(P,g)=>{for(let i=0;i<8;i++){const t=i/7;P.part(poly([[-g.shW*(1-t*.2)-1+g.hx*(1-t),g.shY+t*20],[-g.shW-9+g.hx*(1-t),g.shY-4+t*22],[-g.shW*(1-t*.2)+3+g.hx*(1-t),g.shY+6+t*20]]),'#2e2433',{vol:.9});}},
    over:(P,g)=>{for(let i=0;i<9;i++)P.fill(oval((PX.rnd()*2-1)*g.shW*.8,g.shY+PX.rnd()*22,1.2+PX.rnd()*1.6),i&1?'#78a05a':'#33484a',.7);P.part(curve([[-9,g.hipY],[10,g.hipY],[8,g.hipY+11],[-7,g.hipY+12]]),'#4b3626',{vol:1.8});},
    head:P=>{P.part(curve([[-8,-6],[-2,-12],[3,-9],[-2,-4],[-6,5],[-12,9]]),'#3a2340',{vol:1.8});P.part(curve([[-6,-4],[-2,-8.4],[4,-7.6],[8,-2],[8,4],[5,9.6],[-2,9],[-6.4,4]]),sk,{vol:2.4});
      P.part(curve([[3,-2],[7,0],[15,6.6],[11.6,9],[5,5]]),light(sk,.1),{vol:1.3});for(const s of[-1])P.part(curve([[-4.6,-1],[-13,-7],[-17,-5],[-11,2],[-5,3]]),sk,{vol:1});
      eyes(P,{x:2,y:-1.6,gap:2.3,glow:'#ffe14a',r:3.8});P.line(curve([[-2,6.4],[3,7.4],[6.6,6.6]],false),'#16201f',1.4);for(const x of[-.6,3.6])P.part(poly([[x-1,7.4],[x,2.8],[x+1,7.4]]),'#efe6c8',{vol:.5});}};},
  zombie(){const sk='#8a9a68';return{skin:sk,bulk:1.04,hunch:3,chest:'#5a5348',legCol:'#3f3a3c',boot:'#2f2622',sleeve:sk,tilt:.2,belt:'#33261d',claw:'#c9c19a',armsOver:1,
    torso:(P,g)=>{for(let i=0;i<5;i++)P.line(curve([[-6+i*3,g.shY+PX.rnd()*6],[-5+i*3,g.shY+12],[-7+i*3.4,g.hipY]],false),'#2b2620',1.1,.8);P.fill(curve([[2,g.shY+9],[7,g.shY+8],[6.4,g.shY+16],[2.6,g.shY+15]]),'#5c1f22');for(let i=0;i<3;i++)P.line(poly([[2.6,g.shY+10+i*2],[6.6,g.shY+9.6+i*2]]),'#d9cfb0',.9);},
    over:(P,g)=>{for(let i=0;i<6;i++){const x=-7+i*2.7;P.part(poly([[x,g.hipY],[x+1.4,g.hipY+5+PX.rnd()*4],[x+3,g.hipY]]),'#4b453c',{vol:.7});}},
    head:P=>{P.part(curve([[-6.6,-4],[-3,-8.6],[3.6,-8.4],[7,-4],[7,2],[4.6,8.6],[-1,8],[-6,4]]),sk,{vol:2.2});P.part(curve([[-8,2],[-8,-5],[-3,-10],[2,-9.4],[0,-6],[-4,-5],[-5.4,3]]),'#3a332c',{vol:1.2});P.fill(curve([[3,-8],[6.4,-6],[5,-4],[2.4,-5.6]]),'#7c2b2f');
      P.fill(oval(-.8,-.8,1.9,1.7),'#1a1712');P.fill(oval(4.6,-.8,2,1.9),'#1a1712');P.glow(-.6,-.8,3,'#d9ff9a',.6);P.glow(4.7,-.8,3,'#d9ff9a',.6);P.fill(curve([[-.6,4],[3,3.4],[5.6,4],[4.6,7.4],[1,7.4]]),'#2a1012');for(const x of[.4,2.6,4.4])P.fill(box(x,4,1,1.4,.2),'#d5cba4');}};},
  skeleton(){const b='#d6cbb0';return{skin:b,bulk:.94,chest:'#241c22',torsoLen:20,legCol:b,legW:1.6,armW:1.6,boot:null,sleeve:b,weapon:'sword',shield:'Wooden Shield',waist:3.4,neck:b,
    torso:(P,g)=>{P.fill(oval(0,g.shY+10,20),'#17111a');P.line(poly([[1,g.shY],[1,g.hipY+2]]),b,2.4);for(let i=0;i<4;i++){const y=g.shY+3+i*3.4,w=g.shW*(1-i*.11);P.line(curve([[-w,y+1],[-w*.4,y+3.4],[1,y+1]],false),dark(b,.5),2.5);P.line(curve([[-w,y+.6],[-w*.4,y+3],[1,y+.6]],false),b,1.7);P.line(curve([[1,y+.6],[w*.5,y+3],[w,y+.6]],false),b,1.7);}},
    over:(P,g)=>{P.part(curve([[-6,g.hipY-2],[0,g.hipY],[6,g.hipY-2],[5,g.hipY+4],[0,g.hipY+6],[-5,g.hipY+4]]),b,{vol:1.2});P.part(curve([[-6,g.hipY+2],[-2,g.hipY+3],[-3,g.hipY+13],[-7,g.hipY+11]]),'#5e2a2c',{vol:1});},pauldron:'#6f6a68',
    head:P=>skull(P,b,'#7fd8ff')};},
  vampire(){const sk='#d9cbd0';return{skin:sk,leg:1.12,bulk:.98,chest:'#2a1a26',torso:DRESS.robe('#2a1a26','#a32636'),sleeve:'#241722',legCol:'#1f1820',boot:'#17121a',belt:'#7c1d2b',claw:'#efe6e6',cape:{col:'#5c1020',len:1},
    over:(P,g)=>{for(const s of[-1,1])P.part(curve([[s*3+g.hx,g.shY+2],[s*13+g.hx,g.shY-2],[s*13+g.hx,g.shY-14],[s*6+g.hx,g.shY-6]]),'#7d1729',{vol:1.6});P.part(poly([[g.hx-1.6,g.shY-1],[g.hx+4,g.shY-1],[g.hx+1.2,g.shY+7]]),'#efe8e4',{vol:.8});P.part(oval(g.hx+1.2,g.shY+.6,1.6),'#d1203a',{vol:.7});},
    head:P=>{P.part(curve([[-6.2,-4],[-3,-8.4],[3.4,-8.4],[7,-4],[7,1],[3.4,9],[-1,7.6],[-5.6,3]]),sk,{vol:2.1});P.part(curve([[-5,-.6],[-10,-5],[-8,2],[-5,3]]),sk,{vol:.8});P.part(curve([[-7.6,2],[-8.2,-5],[-3,-10.4],[4,-10],[7.6,-5],[5,-6.4],[3,-3],[.6,-6.6],[-4,-4],[-5.8,3]]),'#15101a',{vol:1.5});
      eyes(P,{x:2.2,y:-.6,glow:'#ff2a3c',r:3.8});P.line(curve([[-1.4,-3],[1,-2.2]],false),'#15101a',1.1);P.line(curve([[3.6,-2.2],[6.4,-3.2]],false),'#15101a',1.1);P.line(curve([[.2,4.8],[2.8,5.4],[5,4.6]],false),'#7c1424',1.4);for(const x of[1,3.8])P.fill(poly([[x,5],[x+.5,7.4],[x+1.1,5]]),'#fff');}};},
  mindflayer(){const sk='#8d6aa8';return{skin:sk,leg:1.08,bulk:1,chest:'#2b2144',torso:DRESS.robe('#2b2144','#6ee0d0'),robe:'#271d3f',hem:'#4aa79c',sleeve:'#322750',wide:1,belt:'#4aa79c',buckle:'#bff5ea',claw:'#4a3560',
    back:(P,g)=>{P.part(curve([[-9+g.hx,g.shY+4],[-14+g.hx,g.shY-14],[0+g.hx,g.shY-7],[15+g.hx,g.shY-14],[10+g.hx,g.shY+4]]),'#3a2c5e',{vol:2});},
    head:(P,g)=>{P.part(curve([[-6,2],[-9,-5],[-8,-13],[0,-17],[8,-12],[8.6,-4],[6,3],[0,5]]),sk,{vol:3});for(const q of[-4,0,4])P.line(curve([[q,-14],[q*1.3,-9],[q,-5]],false),dark(sk,.4),1,.6);
      [[-3.4,-9],[-.8,-3],[2.2,3],[5,9]].forEach(([x,k],i)=>P.part(limb([[x,2,1.9],[x+k*.2+Math.sin(g.br*3+i)*1.4,9,1.6],[x+k*.45-Math.sin(g.br*3+i)*1.6,15+(i&1)*2,.6]]),light(sk,.08*i),{vol:1.1}));
      eyes(P,{x:1.6,y:-2.6,gap:3.4,glow:'#aefff0',r:4.4});}};},
  prisoner(){const sk='#cfa184';return{skin:sk,leg:.92,bulk:.86,hunch:3,tilt:.16,chest:'#8b7a5c',torso:DRESS.hide('#8b7a5c'),legCol:'#6d6048',boot:null,belt:'#4c3a26',sleeve:sk,bracer:'#6c7078',
    head:P=>{heroHead(P,'human','m');P.part(curve([[-5,3],[0,5],[6.6,2.6],[6,8],[2,13],[-4,8]]),'#6d4c33',{vol:1.6});}};},
  merchant(){const sk='#c98f6c';return{skin:sk,bulk:1.14,leg:.9,chest:'#7a3c4e',torso:DRESS.robe('#7a3c4e','#d9b04e'),robe:'#6b3446',hem:'#d9b04e',sleeve:'#7a3c4e',wide:1,belt:'#d9b04e',cape:{col:'#33455c',len:.9},
    back:(P,g)=>{P.part(curve([[-4,g.hipY+4],[-21,g.hipY],[-24,g.shY-8],[-15,g.shY-17],[-4,g.shY-8]]),'#7d5c3a',{vol:3});P.part(box(-22,g.shY-20,15,6,2.6),'#a5836a',{vol:1.4});},
    head:P=>{heroHead(P,'human','m',true);P.part(curve([[-6,2],[0,5],[7,2],[7,9],[1,17],[-5,10]]),'#a9a093',{vol:1.8});P.part(curve([[-9,-2],[-8,-10],[0,-14],[8,-10],[9,-3],[4,-5],[-4,-4.6]]),'#33455c',{vol:2});P.line(curve([[-8.6,-3.6],[0,-7],[8.8,-4.4]],false),'#d9b04e',2);}};},
};
function skull(P,b,gl,o={}){
  P.part(curve([[-7,-2],[-6.4,-7],[-1,-10],[5,-8.6],[8,-4],[7.4,1],[5.6,4],[-1,4.6],[-6,2.4]]),b,{vol:2.4});
  P.at(0,o.jaw||0,0,1,()=>{P.part(curve([[-2.6,4],[2,5],[6.4,3.4],[6,8],[2.4,9.6],[-1.6,8.2]]),dark(b,.08),{vol:1.2});});
  P.fill(oval(-.6,-1.6,2.3,2.2),'#120b14');P.fill(oval(5,-1.6,2.1,2.2),'#120b14');P.fill(poly([[2.4,3],[3.3,.6],[4.2,3]]),'#120b14');
  P.fill(box(-.6,3.9,6.4,1.2,.4),'#1c1218');for(let i=0;i<5;i++)P.fill(box(-.2+i*1.25,3.4,.85,2.4,.2),light(b,.3));
  P.line(curve([[-4,-7],[-2,-5],[-3.4,-3]],false),dark(b,.55),.7,.7);
  P.glow(-.4,-1.6,o.r||4,gl,.95);P.glow(5,-1.6,o.r||4,gl,.95);
}
// ── VOL'THARIX ── phase 1 cold and regal · 2 the crown splits, souls gather · 3 burning with dread fury
function lichPaint(ph){
  const fire=ph===3?'#ff4d5e':ph===2?'#c38bff':'#7dffb0',cloth=ph===3?'#3c1024':ph===2?'#33194d':'#2b1b45',trim=ph===3?'#d1553a':'#b08a4a',b='#cfc3a2';
  return(P,p)=>{
    const br=p.br||0;
    P.halo(0,-44,70,fire,.2+ph*.07);
    // ragged mantle spreading behind
    P.part(curve([[-10,-78],[12,-78],[24,-62],[29+br*2,-34],[36+br*3,-4],[24,-9],[17,1],[6,-5],[-5,2],[-15,-5],[-25,1],[-37-br*3,-5],[-30-br*2,-34],[-24,-62]]),dark(cloth,.35),{vol:6});
    for(let i=0;i<9;i++){const x=-30+i*7.4;P.line(curve([[x*.4,-70],[x*.8,-36],[x+Math.sin(i*2+br*2)*2,-4]],false),'#0d0714',1.4,.6);}
    if(ph>=2)for(let i=0;i<5;i++){const a=i*1.26+br*.5,x=Math.cos(a)*34,y=-52+Math.sin(a)*30;P.soft(x,y,8,fire,.5);skullWisp(P,x,y,fire);}
    humanoid(P,{skin:b,bulk:1.28,leg:1.36,torsoLen:27,armW:1.7,arm:1.32,chest:cloth,robe:cloth,robeW:15,hem:trim,sleeve:dark(cloth,.1),wide:1,floaty:1,belt:trim,buckle:fire,claw:b,weapon:'lichstaff',wglow:fire,wrot:.03,neckL:.94,hunch:2,
      torso:(P,g)=>{P.fill(curve([[-4+g.hx,g.shY],[7+g.hx,g.shY],[5,g.hipY-6],[-2,g.hipY-6]]),'#0f0914');P.line(poly([[1.4+g.hx*.6,g.shY],[1.4,g.hipY-5]]),b,2);for(let i=0;i<4;i++){const y=g.shY+3+i*4;P.line(curve([[-4+g.hx*.7,y],[1.6,y+2.6],[6.6+g.hx*.5,y]],false),b,1.6);}
        P.glow(1.6,g.shY+10,ph===3?15:9,fire,.8);},
      over:(P,g)=>{for(const s of[-1,1]){P.part(curve([[s*4+g.hx,g.shY+3],[s*g.shW*1.1+g.hx,g.shY-5],[s*(g.shW+9)+g.hx,g.shY-3],[s*(g.shW+6)+g.hx,g.shY+7],[s*8+g.hx,g.shY+9]]),mix(trim,'#3b2f3a',.45),{vol:2.4});
        for(let k=0;k<3;k++)P.part(poly([[s*(g.shW-2+k*3.6)+g.hx,g.shY-3],[s*(g.shW+k*5.4)+g.hx,g.shY-15+k*3.4],[s*(g.shW+2+k*3.6)+g.hx,g.shY-2]]),b,{vol:.9});}
        P.part(curve([[-3,g.hipY-2],[6,g.hipY-2],[7,g.hipY+22],[1.6,g.hipY+29],[-4,g.hipY+22]]),dark(cloth,.3),{vol:1.6});for(let i=0;i<4;i++)P.glow(1.6,g.hipY+4+i*5.4,3.2,fire,.7);},
      head:P=>{
        P.part(curve([[-12,9],[-13,-6],[-6,-15],[4,-15.4],[11,-8],[9.6,4],[5,13],[-6,14]]),dark(cloth,.5),{vol:2.4});
        P.at(.4,-.4,0,1.06,()=>skull(P,b,fire,{r:ph===3?8:5.6,jaw:ph===3?1.6:0}));
        const cr=ph===3?'#8c3a2c':trim;P.part(curve([[-8.4,-5],[-1,-8.6],[9,-6.4],[9,-9.6],[-1,-12],[-8.6,-8.6]]),cr,{vol:1.3});
        [[-7.6,-17],[-4,-21],[.6,-25],[5,-21],[8.6,-17]].forEach(([x,y],i)=>{if(ph>=2&&i===1)return;P.part(poly([[x-1.7,-8.8-(i%4?1.6:0)],[x+(x-.6)*.2,y],[x+1.7,-8.8-(i%4?1.6:0)]]),cr,{vol:.9});});
        P.glow(.8,-10,5,fire,.9);
        if(ph===3)for(let i=0;i<6;i++)P.fill(curve([[-7+i*2.8,-8],[-9+i*3,-17-PX.rnd()*9],[-4.6+i*2.8,-8]]),i&1?'#ffb35c':fire,.45);
      },
      near:(P,g,h)=>{P.glow(h[0]-1,h[1]-7,ph*3+8,fire,.7);P.fill(curve([[h[0]-4,h[1]-2],[h[0]-5,h[1]-9],[h[0]-1,h[1]-17-br*3],[h[0]+2.6,h[1]-9],[h[0]+2,h[1]-2]]),fire,.55);},
    },p);
  };
}
function skullWisp(P,x,y,c){P.fill(oval(x,y,3,3.4),light(c,.4),.55);P.fill(oval(x-1.1,y-.2,.8,1),'#120b14',.8);P.fill(oval(x+1.2,y-.2,.8,1),'#120b14',.8);}
