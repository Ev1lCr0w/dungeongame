"use strict";
// ═══════════════════════════════════════════════════════════════
//  BEASTS — everything that does not walk on two legs
// ═══════════════════════════════════════════════════════════════
const DRAKES={
  fire:{c:'#a62a1e',b:'#e0a05a',w:'#6e1a1c',h:'#3a2723',g:'#ffb02e',style:'swept'},
  lightning:{c:'#2a64a8',b:'#c9d8e0',w:'#1f3f7c',h:'#d8d2c0',g:'#8fe6ff',style:'nose'},
  poison:{c:'#3c7a3a',b:'#b9b866',w:'#27512f',h:'#2f3b26',g:'#c9ff5a',style:'crest'},
  frost:{c:'#b5c8d8',b:'#eef4f6',w:'#7f9fbc',h:'#8fd2ee',g:'#9ff0ff',style:'ice'},
  acid:{c:'#3a3a48',b:'#7c7a70',w:'#241f30',h:'#cfc6a8',g:'#b8f03a',style:'gaunt'},
  radiant:{c:'#c9952f',b:'#f4dfa0',w:'#8f5f22',h:'#f1e6c4',g:'#fff2a8',style:'royal'},
};
function dragonPaint(type,young){
  const D=DRAKES[type]||DRAKES.fire,{c,b,w,h,g,style}=D;
  return(P,p)=>{
    const sw=p.sw||0,br=p.br||0,atk=p.atk||0,up=p.up||0,fl=br*5+Math.abs(sw)*4+atk*7;
    const gaunt=style==='gaunt',stout=style==='ice';
    const wing=(ox,oy,k,col,a)=>P.at(ox,oy,a,k,()=>{
      const T=[[0,0],[-9,-26],[-22,-46-fl]],tips=[[-62,-52-fl*1.4],[-70,-25-fl*.6],[-58,-4],[-38,8]];
      const m=new Path2D();m.moveTo(0,2);m.lineTo(-9,-26);m.lineTo(-22,-46-fl);
      let prev=T[2];tips.forEach(t=>{m.quadraticCurveTo((prev[0]+t[0])/2+9,(prev[1]+t[1])/2+7,t[0],t[1]);prev=t;});
      m.quadraticCurveTo(-18,2,0,10);m.closePath();
      P.part(m,col,{vol:4,g:[-20,-50,-30,8],c1:light(col,.22),c2:dark(col,.45)});
      tips.forEach(t=>{P.line(curve([T[2],[(T[2][0]+t[0])/2-4,(T[2][1]+t[1])/2+2],t],false),dark(col,.5),2.4);P.line(curve([T[2],[(T[2][0]+t[0])/2-4,(T[2][1]+t[1])/2+2],t],false),light(c,.1),1.1);});
      if(gaunt)for(const [x,y] of[[-44,-22],[-34,-6],[-50,-36]])P.x.save(),P.x.globalCompositeOperation='destination-out',P.x.fill(oval(x,y,3.6,5,.5)),P.x.restore();
      P.part(limb([[0,2,4],[-9,-26,3],[-22,-46-fl,2.2]]),c,{vol:1.6});P.part(poly([[-24,-45-fl],[-20,-56-fl],[-18,-45-fl]]),h,{vol:.8});
    });
    if(type==='radiant')P.halo(10,-64,72,'#ffe79a',.26);
    wing(8,-50,.86,dark(w,.3),.95);
    // tail
    const tl=[[-22,-30,10],[-44,-22,7.5],[-62,-10-br,5],[-76,-14+br*2,3],[-86,-26+br*3,1.4]];
    P.part(limb(tl),c,{vol:3});
    if(style==='ice'||style==='crest')for(let i=0;i<5;i++){const t=tl[Math.min(4,i)];P.part(poly([[t[0]-4,t[1]-t[2]+1],[t[0]-5,t[1]-t[2]-8],[t[0]+4,t[1]-t[2]+1]]),style==='ice'?h:'#6a9a3a',{vol:.8});}
    P.part(style==='swept'||style==='royal'?poly([[-83,-24+br*3],[-99,-30+br*3],[-91,-37+br*3],[-94,-46+br*3],[-80,-33+br*3]]):poly([[-85,-23+br*3],[-94,-38+br*3],[-82,-31+br*3]]),h,{vol:1.2});
    // legs
    const leg=(x,s,col,front)=>{const q=s*sw*7,ly=q>0?-2.4:0;
      if(front)P.part(limb([[x,-34,8.4],[x+3+q*.4,-19,6],[x+q,-5+ly,4.4]]),col,{vol:2.4});
      else P.part(limb([[x,-32,12],[x-7+q*.4,-17,7],[x-1+q,-5+ly,4.6]]),col,{vol:2.8});
      P.part(curve([[x-5+q,-6+ly],[x+4+q,-7+ly],[x+12+q,-2.6+ly],[x+12+q,ly],[x-5+q,ly]]),col,{vol:1.6});
      for(let i=0;i<3;i++)P.part(poly([[x+6+i*3.2+q,-3+ly],[x+10+i*3.2+q,.6+ly],[x+5.6+i*3.2+q,.4+ly]]),h,{vol:.5});};
    leg(-16,-1,dark(c,.32));leg(17,1,dark(c,.32),true);
    // body
    const B=curve([[-34,-28],[-28,-46],[-8,-51-br],[14,-53-br],[27,-44],[27,-28],[16,-17],[-6,-15],[-26,-17]]);
    P.part(B,c,{vol:5.5});
    P.within(B,()=>{P.fill(curve([[-26,-15],[-4,-21],[14,-24],[29,-36],[34,-20],[12,-10],[-14,-9]]),b,.85);
      for(let i=0;i<9;i++)P.line(curve([[-20+i*5.5,-10],[-17+i*5.5,-17-i*.9],[-13+i*5.6,-21-i*1.4]],false),dark(b,.55),1,.7);
      for(let i=0;i<46;i++){const x=-30+PX.rnd()*54,y=-50+PX.rnd()*24;P.line(curve([[x,y],[x+2.4,y+2],[x+4.8,y]],false),i&1?dark(c,.45):light(c,.28),.9,.75);}});
    // neck
    const hx=40+atk*13+br,hy=-83+atk*17-br*1.4,ns=gaunt?.82:stout?1.12:1;
    const N=limb([[14,-40,14*ns],[27,-54,10.4*ns],[25,-70,8.4*ns],[31,-81,7.4*ns],[hx-1,hy,6.8]]);
    P.part(N,c,{vol:3.4});
    P.within(N,()=>{P.fill(curve([[24,-34],[36,-52],[34,-66],[38,-76],[46,-70],[44,-48],[34,-32]]),b,.85);for(let i=0;i<9;i++)P.line(curve([[27+Math.sin(i*.5)*4,-38-i*4.6],[33,-37-i*4.6],[40,-40-i*4.6]],false),dark(b,.5),1,.75);
      for(let i=0;i<16;i++){const y=-46-PX.rnd()*36,x=16+PX.rnd()*12;P.line(curve([[x,y],[x+2,y+1.8],[x+4,y]],false),dark(c,.45),.9,.7);}});
    // spine
    const sp=[[-26,-44],[-17,-49],[-7,-52],[3,-55],[11,-60],[15,-68],[18,-77],[23,-86]];
    sp.forEach(([x,y],i)=>{const k=style==='ice'?12:style==='crest'?13:style==='royal'?8:9,a=style==='crest'?'#7fae3c':h;
      P.part(style==='crest'?curve([[x-4,y+3],[x-9,y-k],[x+1,y-k*.6],[x+5,y+3]]):poly([[x-3.6,y+3],[x-6-(i>4?3:0),y-k*.8],[x+3.6,y+2]]),a,{vol:1});});
    leg(-20,1,c);leg(13,-1,c,true);
    // head
    P.at(hx,hy,atk*.18-.04,1,()=>{
      if(style==='swept')for(const s of[0,1])P.part(limb([[-3+s*3,-5,3.4],[-14+s*3,-12,2.8],[-27+s*3,-13,1.8],[-36+s*3,-9,.4]]),h,{vol:1.4});
      if(style==='gaunt')for(const s of[0,1])P.part(limb([[-4+s*4,-5,3.4],[-11+s*4,-15,2.9],[-3+s*4,-24,2],[8+s*4,-23,.5]]),h,{vol:1.4});
      if(style==='royal')for(const s of[0,1]){P.part(limb([[-3+s*4,-5,3],[-12+s*4,-15,2.4],[-14+s*4,-28,.5]]),h,{vol:1.2});P.part(limb([[-11+s*4,-14,1.8],[-22+s*4,-19,.4]]),h,{vol:.8});}
      if(style==='nose'){P.part(curve([[-6,8],[-20,4],[-26,-8],[-20,-20],[-6,-15],[0,-4]]),light(w,.2),{vol:2});for(const [x,y] of[[-25,-7],[-20,-18],[-21,4]])P.line(poly([[-3,-2],[x,y]]),dark(c,.3),1.7);}
      if(style==='crest')P.part(curve([[-1,-6],[-6,-24],[-17,-27],[-14,-18],[-24,-14],[-16,-8],[-24,0],[-8,4]]),'#7fae3c',{vol:1.8});
      if(style==='ice')for(let i=0;i<5;i++)P.part(poly([[-6+i*1.4,-6+i*.4],[-20+i*5.4,-17-i*2.4],[1+i*1.4,-6]]),h,{vol:1,hi:'#ffffff'});
      // lower jaw, mouth fire, upper skull
      P.at(0,2,.2+atk*.3,1,()=>{P.part(curve([[-4,0],[8,2],[22,1.4],[25,4.4],[10,8.6],[-3,8]]),dark(c,.14),{vol:1.6});for(let i=0;i<5;i++)P.part(poly([[7+i*3.6,2.6],[8.6+i*3.6,-2.2],[10.2+i*3.6,2.6]]),'#efe6cc',{vol:.3,line:.6});});
      P.glow(10,3.4,14,g,.45+atk*.5);
      P.part(curve([[-9,3],[-8,-6],[0,-10.4],[9,-8.4],[18,-5],[27,-3.4],[29,1.4],[22,3.4],[8,3],[-2,7]]),c,{vol:2.8});
      if(gaunt)P.part(curve([[2,-8],[14,-5.6],[26,-3],[27,0],[12,-1],[3,-3]]),'#bdb498',{vol:1});
      for(let i=0;i<5;i++)P.part(poly([[8+i*4,2.4],[9.8+i*4,7-i*.3],[11.6+i*4,2.4]]),'#efe6cc',{vol:.3,line:.6});
      P.fill(oval(25.6,-1.6,1.3,.9),'#150a0a');
      if(style==='nose')P.part(poly([[15,-5],[24,-22],[22,-4]]),h,{vol:1.2});
      if(style==='royal')for(const s of[0,1])P.line(curve([[24,2],[32,8+s*3],[28+s*5,18+br*2]],false),'#fff0c0',1.4);
      P.part(curve([[1,-7.6],[7,-9.6],[13,-6.4],[7,-5.6]]),dark(c,.2),{vol:1});
      P.fill(oval(7.6,-4,2.8,1.7,.1),dark(g,.1));P.glow(7.6,-4,7,g,1);P.fill(oval(8,-4,.6,1.7),'#120808');
      if(type==='acid'||type==='poison')for(const x of[12,19])P.fill(curve([[x-1,7],[x,13+br*4],[x+1,7]]),g,.8);
      if(type==='frost')P.soft(32,4,15,'#dff6ff',.5);
    });
    wing(2,-48,1.02,w,0);
    if(type==='lightning')for(let i=0;i<4;i++){let x=-24+i*14,y=-50-PX.rnd()*24;const q=[[x,y]];for(let k=0;k<4;k++)q.push([x+=PX.rnd()*12-5,y+=PX.rnd()*9-5]);const l=new Path2D();q.forEach((e,k)=>k?l.lineTo(e[0],e[1]):l.moveTo(e[0],e[1]));P.line(l,'#e6fbff',1.1,.9);P.glow(q[2][0],q[2][1],9,g,.5);}
  };
}
const BEAST={
  rat(P,p){const c='#6d5a4c',sw=p.sw||0,br=p.br||0,a=(p.atk||0)*5;
    P.line(curve([[-15,-7],[-26,-3],[-33,-9-br*2],[-41,-5+br*3]],false),'#3a2523',3.4);P.line(curve([[-15,-7],[-26,-3],[-33,-9-br*2],[-41,-5+br*3]],false),'#b57f78',2);
    for(const [x,s] of[[-10,1],[9,-1]])P.part(limb([[x,-7,3],[x+s*sw*4,-1.6,1.7]]),dark(c,.3),{vol:.9});
    P.part(curve([[-18,-5],[-16,-16],[-4,-21-br],[9,-17],[15,-9],[11,-3],[-10,-2]]),c,{vol:3.6});
    for(let i=0;i<22;i++){const x=-14+PX.rnd()*24,y=-17+PX.rnd()*12;P.line(poly([[x,y],[x-2.6,y+1.6]]),i&1?dark(c,.5):light(c,.3),.8,.8);}
    P.part(curve([[8,-16],[14,-19],[25+a,-11],[29+a,-7],[22+a,-4.6],[10,-5]]),c,{vol:2.3});P.part(oval(11,-19,4.2,4.8),'#a8766c',{vol:1.3});P.part(oval(16,-18.4,3,3.8),dark(c,.1),{vol:1});
    P.part(oval(29+a,-7.4,1.6),'#d98c88',{vol:.5});P.glow(19+a,-11.6,3.6,'#ff4a34',.95);for(const x of[24,26])P.fill(poly([[x+a,-5.4],[x+.7+a,-1.6],[x+1.5+a,-5.4]]),'#f1e8cc');
    for(const [x,s] of[[-13,-1],[6,1]])P.part(limb([[x,-7,3.4],[x+2+s*sw*4,-1.4,1.8]]),c,{vol:1});},
  bat(P,p){const c='#4c3a58',f=[-1,.1,1][Math.round((p.br||0)*2)]+(p.sw||0)*.6,a=(p.atk||0)*4,y=-36;
    for(const s of[-1,1]){const t=y-16-f*12;
      const m=new Path2D();m.moveTo(s*4,y-4);m.quadraticCurveTo(s*14,t-6,s*25,t);m.quadraticCurveTo(s*36,t+6,s*41,t+17+f*5);m.quadraticCurveTo(s*32,t+15,s*29,t+25+f*3);m.quadraticCurveTo(s*22,t+18,s*17,y+9);m.quadraticCurveTo(s*11,y+1,s*4,y+7);m.closePath();
      P.part(m,s<0?c:dark(c,.18),{vol:2.6});for(const e of[[41,t+17+f*5],[29,t+25+f*3],[17,y+9]])P.line(poly([[s*25,t],[s*e[0],e[1]]]),light(c,.25),1.1,.8);}
    P.part(curve([[-6.6,y-6],[0,y-11],[7,y-6],[7,y+6],[1,y+13],[-6,y+6]]),'#5e4560',{vol:2.4});
    for(const s of[-1,1])P.part(poly([[s*2+1,y-10],[s*7+1,y-20],[s*7.6+1,y-7]]),'#6d4d68',{vol:1});
    P.part(oval(1.4+a*.4,y-6,6,5.6),'#6b5070',{vol:1.8});P.glow(-.8+a*.4,y-7,3.6,'#ffb238',.95);P.glow(4+a*.4,y-7,3.6,'#ffb238',.95);
    P.fill(curve([[-1+a*.4,y-3],[1.6+a*.4,y-2],[4.6+a*.4,y-3],[1.8+a*.4,y]]),'#240c12');for(const x of[-.2,2.6])P.fill(poly([[x+a*.4,y-2.8],[x+.6+a*.4,y+.8],[x+1.4+a*.4,y-2.8]]),'#fff4dc');},
  wraith(P,p,col='#8fe6da'){const br=p.br||0,sw=p.sw||0,a=(p.atk||0)*7,b=mix(col,'#1b2634',.72);
    P.halo(0,-34,40,col,.3);
    P.part(curve([[-11,-52],[0,-66],[12,-54],[15,-34],[13+sw*2,-14],[8+br*3,-3],[4,-13],[-1-br*3,1],[-6,-12],[-15-br*4,-2],[-14,-22],[-14,-38]]),b,{vol:4,a:.86});
    for(const k of[-8,-2,5])P.line(curve([[k*.6,-46],[k,-26],[k*1.2-br*3,-8]],false),col,1.1,.35);
    for(const s of[-1,1])P.part(limb([[s*9,-47,4.6],[s*16+a*.6,-37-br*2,3.6],[s*15+10+a,-31-br*3-a*.8,1.8]]),mix(b,col,.12),{vol:1.5,a:.9});
    for(const s of[-1,1])for(let i=-1;i<=1;i++)P.line(curve([[s*15+9+a,-31-br*3-a*.8],[s*15+14+a,-31+i*2-br*3-a*.8],[s*15+17+a,-29+i*3-br*3-a*.8]],false),light(col,.4),1.2);
    P.part(curve([[-8,-48],[-9,-58],[-2,-67],[7,-64],[11,-56],[8,-47],[1,-43]]),dark(b,.1),{vol:2.2});P.fill(curve([[-4,-48],[-4.6,-57],[2,-62],[8.6,-57],[7,-49],[2,-45.6]]),'#05080d');
    P.glow(-.4,-55,4.6,col,1);P.glow(5.6,-55,4.6,col,1);P.fill(curve([[0,-50],[2.8,-51.4],[5.4,-50],[3,-46.8]]),col,.55);},
  mimic(P,p){const br=p.br||0,o=6+br*3+(p.atk||0)*9,w='#7a4a28',up=p.up||0;
    for(const s of[-1,1])P.part(limb([[s*13,-6,4],[s*19,-7-up,3],[s*20,-1,2.4]]),'#8a3040',{vol:1.2});
    P.fill(box(-17,-30-o,36,22+o,4),'#2a0812');P.soft(2,-22,20,'#ff3a50',.5);
    P.at(0,-20,-.05,1,()=>{P.part(curve([[-3,2],[9,-2],[24,3+br*3],[33,12+br*2],[27,16],[16,9],[2,9]]),'#c2415a',{vol:2});P.line(curve([[3,4],[16,4],[28,12]],false),'#7a1f34',1.1);});
    P.part(box(-19,-19,39,19,2.4),w,{vol:3});for(const x of[-13,11])P.part(box(x,-19.6,5,20,1),'#8d8f94',{vol:1.1});for(const y of[-13,-7])P.line(poly([[-18,y],[19,y]]),dark(w,.55),.9);
    P.at(-18,-19,-.12-o*.022,1,()=>{P.part(curve([[-1,0],[0,-13],[10,-18],[27,-18],[38,-13],[39,0]]),w,{vol:3.4});for(const x of[5,29])P.part(box(x,-17,5,17,1),'#8d8f94',{vol:1.1});
      for(let i=0;i<9;i++)P.part(poly([[1+i*4.2,-1],[3+i*4.2,7+(i&1)*2.6],[5+i*4.2,-1]]),'#efe6c8',{vol:.5,line:.7});P.glow(12,-8.6,6,'#ffd23a',1);P.glow(25,-8.6,6,'#ffd23a',1);P.fill(oval(12.4,-8.6,.7,2.2),'#160a06');P.fill(oval(25.4,-8.6,.7,2.2),'#160a06');});
    for(let i=0;i<9;i++)P.part(poly([[-18+i*4.2,-18],[-16+i*4.2,-26-(i&1)*2],[-14+i*4.2,-18]]),'#efe6c8',{vol:.5,line:.7});},
  wolf(P,p){const c='#7c8794',sw=p.sw||0,br=p.br||0,a=(p.atk||0)*6,d=p.down;
    const Y=d?9:0;
    P.part(curve([[-17,-21+Y],[-27,-25+Y-br*2],[-37,-19+Y-br*3],[-34,-13+Y],[-24,-14+Y]]),dark(c,.1),{vol:2});
    const L=(x,s,col)=>P.part(limb(d?[[x,-9,4],[x+7,-3,2.6],[x+13,-2,1.8]]:[[x,-17,4.6],[x-1+s*sw*3,-9,2.7],[x+1+s*sw*6,-1.6,2.3]]),col,{vol:1.3});
    L(-12,-1,dark(c,.35));L(11,1,dark(c,.35));
    P.part(curve([[-20,-16+Y],[-18,-27+Y],[-4,-30-br+Y],[11,-32+Y],[18,-24+Y],[14,-13+Y],[-4,-12+Y]]),c,{vol:4});
    P.part(curve([[5,-31+Y],[14,-39+Y],[22,-30+Y],[20,-17+Y],[10,-12+Y]]),light(c,.18),{vol:2.4});
    for(let i=0;i<30;i++){const x=-16+PX.rnd()*36,y=-30+PX.rnd()*17+Y;P.line(poly([[x,y],[x-3,y+2.4]]),i&1?dark(c,.45):light(c,.5),.9,.75);}
    L(-15,1,c);L(8,-1,c);
    P.at(20+a,-35+Y+(d?6:0),d?.4:0,1,()=>{for(const x of[-5,1])P.part(poly([[x-3,-5],[x-1,-15],[x+4,-6]]),dark(c,.12),{vol:1});
      P.part(curve([[-8,-2],[-4,-8],[4,-7],[9,-3],[18,0],[18,4],[9,6],[0,8],[-7,5]]),c,{vol:2.3});P.part(curve([[4,2],[17,2],[15,5],[6,7],[-2,8]]),'#d5d8d6',{vol:.9});P.fill(oval(18,.4,1.9,1.5),'#15131a');
      if(d)P.line(curve([[3,-2],[5,-1],[7,-2]],false),'#1a1720',1.1);else P.glow(5.4,-2.4,3.2,'#8fd8ff',.9);});},
};

// ── one door for every creature: figureFor(id, pose) → baked sprite ──
const BEAST_SIZE={rat:[92,46,48,40],bat:[100,84,50,76],wraith:[92,88,44,80],mimic:[96,92,42,84],wolf:[96,66,48,58]};
const TWO_LEGGED={goblin:1,skeleton:1,zombie:1,orc:1,ogre:1,troll:1,vampire:1,mindflayer:1,tgoblin:1,prisoner:1,merchant:1};
function bakeCreature(id,pose='i0',o={}){
  const p=POSES[pose]||POSES.i0,s=o.s;
  if(id==='lich'){const ph=o.phase||1;return bake('lich'+ph+pose,150,150,70,132,P=>lichPaint(ph)(P,p),{seed:'lich'+ph,h:100,rim:ph===3?'#ff8d7a':'#9fd8c8',s});}
  if(/dragon$/.test(id)||id==='wyrmling'){const t=o.breath||'fire';return bake('drake'+t+pose,216,160,108,146,P=>dragonPaint(t)(P,p),{seed:'drake'+t,h:100,s});}
  if(id==='doppel')return bake('doppel'+pose,...BEAST_SIZE.wraith,P=>BEAST.wraith(P,p,'#d3a0ff'),{seed:'dop',s});
  if(id==='wolfdown')return bake('wolfdown',...BEAST_SIZE.wolf,P=>BEAST.wolf(P,{down:1}),{seed:'wolf',s});
  if(BEAST[id])return bake(id+pose,...BEAST_SIZE[id],P=>BEAST[id](P,p),{seed:id,h:40,s});
  if(FOLK[id]){const big=id==='ogre'||id==='troll';return bake(id+pose,big?144:112,big?126:112,big?66:46,big?112:98,P=>humanoid(P,FOLK[id](),p),{seed:id,h:big?80:60,s});}
  return null;
}
