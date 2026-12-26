"use strict";
// ═══════════════════════════════════════════════════════════════
//  WYRMS — the six dragons, the wyrmling, and the Dread Lich
// ═══════════════════════════════════════════════════════════════
const DRAKES={
  fire:{c:'#a83022',b:'#e3a660',w:'#7a2220',h:'#3f2c28',g:'#ffb02e',style:'swept'},
  lightning:{c:'#2c66ac',b:'#c9d8e0',w:'#234a8c',h:'#d8d2c0',g:'#8fe6ff',style:'nose'},
  poison:{c:'#3f7d3c',b:'#bdbb6a',w:'#2e5e38',h:'#4a5a34',g:'#c9ff5a',style:'crest'},
  frost:{c:'#a9bfd2',b:'#eef4f6',w:'#7f9fbc',h:'#8fd2ee',g:'#9ff0ff',style:'ice'},
  acid:{c:'#474758',b:'#8b887c',w:'#352c46',h:'#cfc6a8',g:'#b8f03a',style:'gaunt'},
  radiant:{c:'#c9952f',b:'#f4dfa0',w:'#96652a',h:'#f1e6c4',g:'#fff2a8',style:'royal'},
};
const DRAKE_MOVE=(()=>{
  const b={b:[0,0],r:0,bd:0,n:[.72,.2,.3,.74],hd:.02,jw:.05,wg:0,ws:0,tl:[-.32,-.6,.16,.62,.9],f1:[15,0,0],f2:[23,0,0],b1:[-21,0,0],b2:[-14,0,0]},wave=(t,k)=>b.tl.map((a,i)=>a+Math.sin(t-i*.85)*k*(.3+i*.28));
  const nk=(d)=>b.n.map((a,i)=>a+d[i]);
  return prowl(b,{pace:.42,lunge:20,len:34,
    idle:t=>{const s=.5-.5*Math.cos(t*.9),q=Math.sin(t*.45);return {b:[q*.4,s*.7],bd:s*.014,n:nk([s*.03,-s*.05+q*.03,q*.05,-q*.05]),hd:.02+Math.sin(t*.38)*.07,jw:.05+s*.04,wg:s*.1,ws:s*.05,tl:wave(t*.8,.16)};},
    sleep:t=>({b:[0,7],n:[1.25,1.5,1.9,1.7],hd:.35,jw:0,wg:-.75,ws:-.2,tl:[-.2,-.25,.06,.2,.5]}),
    walk:u=>{const w=u*2*Math.PI;return {...trot(u,b,12,7),b:[0,1+Math.sin(w*2)*1.4],r:Math.sin(w*2+.5)*.018,bd:Math.sin(w)*.03,n:nk([.12+Math.sin(w*2)*.04,.06,-.02,-.02]),hd:-.04-Math.sin(w*2)*.04,jw:.08,wg:.12+Math.sin(w*2)*.12,ws:.04,tl:wave(w,.2)};},
    fly:u=>{const w=u*2*Math.PI,f=Math.sin(w)+.2*Math.sin(w*2+.5);return {...b,fl:0,b:[0,-Math.sin(w-.5)*-3.4],r:-.06,n:nk([.2,.1,-.05,.02]),hd:.1,jw:.12+.06*Math.sin(w),wg:f*.95,ws:.06,tl:wave(w,.16).map((v,i)=>v-.25+i*.12),f1:[16,-4,.7],f2:[24,-7,.8],b1:[-24,-3,1],b2:[-18,-6,1.05]};},
    atk:[[0,{}],[.28,{b:[-7,1],r:-.1,bd:-.05,n:[.24,-.42,.12,1.1],hd:-.1,jw:.12,wg:.75,ws:.1,tl:[-.1,-.2,.4,.9,1.2],f1:[17,-6,-.3]}],[.48,{b:[8,2],r:.05,bd:.05,n:[1.02,1.1,1.25,1.45],hd:.06,jw:.62,wg:-.25,ws:0,tl:[-.5,-.8,-.2,.1,.4],f1:[25,0,0],f2:[31,0,0]}],[.62,{b:[8,2],r:.05,n:[1.0,1.06,1.2,1.5],hd:.14,jw:.04,wg:-.1,tl:[-.5,-.75,-.1,.3,.6],f1:[25,0,0],f2:[31,0,0]}],[1,{}]]});
})();
function drakeFigure(type,young){
  const D=DRAKES[type]||DRAKES.fire,{c,b,h,g,style}=D,wc=D.w,far=dark(c,.36),gaunt=style==='gaunt',stout=style==='ice',M=DRAKE_MOVE,hs=young?1.5:1.04,NL=young?[14,9,8,8]:[18,14.4,12.6,9.6],ns=gaunt?.84:stout?1.1:1,SC=MAT.scale;
  const NW=[[13.4,10.8],[10.8,9],[9,7.9],[7.9,7]].map(q=>q.map(v=>v*ns)),TL=[21,18,16,14,11],TW=[[11.4,9],[9,6.8],[6.8,4.6],[4.6,2.8],[2.8,.7]];
  const C={f:[17,-35,16,14.4,-1.6,-4.4],b:[-17,-33,18,14,-6.4,-9.6],off:3};
  const scales=(P,x0,x1,y0,y1,n,k=1)=>{const L=[];for(let i=0;i<n;i++){const x=lerp(x0,x1,PX.rnd()),y=lerp(y0,y1,PX.rnd());L.push([[x-1.7*k,y-1*k],[x,y+1*k],[x+1.7*k,y-1*k]]);}P.carve(grooves(.5*k,L),.42,{ao:.4});};
  const spike=(P,x,y,a,l)=>{const u=light(c,.06);P.at(x,y,a,1,()=>{
    if(style==='crest')P.part(S_.blob([-4,1.6],[-4.6,-l*.5],[-1.6,-l*1.15],[2.4,-l*.7],[4,1.6]),'#86b440',MAT.skin,{r:1,sh:.8,c2:'#557f2c',along:[0,-l,0,1]});
    else if(style==='ice')P.part(S_.poly([-2.6,1.4],[-1,-l*1.2],[2.6,1.4]),h,MAT.wet,{r:1,flat:[-.3,0],sh:.8});
    else P.part(S_.limb([0,1.2,2.4],[-1,-l*.5,1.5],[-2.6,-l,.15]),h,MAT.bone,{r:1.6,sh:.8});});};
  const SP=style==='ice'?8:style==='crest'?9.6:style==='royal'?6:6.8;
  const wing=(P,f)=>{const m=f?dark(wc,.34):wc,bone=f?far:c,T=[[-60,-46],[-71,-22],[-60,2],[-39,14]],W=[-20,-47],
      sh=S_.blob([3,-3],[-9,-24],W,[-34,-51],T[0],[-60,-34],T[1],[-60,-12],T[2],[-48,2],T[3],[-28,3],[-15,8],[0,10]);
      P.part(sh,m,MAT.skin,{r:1.8,sh:1.6,c2:dark(m,.25),along:[-20,-50,-30,12]});P.within(sh,()=>{P.tint(S_.blob([-20,-40],[-44,-36],[-58,-20],[-46,-4],[-24,-2],[-8,-6]),light(mix(m,g,.18),.12),.55,6);
        P.carve(grooves(2.2,[[[-26,-44],[-44,-34],[-62,-30]],[[-24,-40],[-42,-20],[-58,-10]],[[-21,-38],[-33,-14],[-46,4]],[[-14,-26],[-20,-6],[-24,6]]]),.6,{ao:.4});
        const V=[];for(let i=0;i<16;i++){const a=PX.rnd(),k=.35+PX.rnd()*.5,q=T[i&3],x=W[0]+(q[0]-W[0])*k,y=W[1]+(q[1]-W[1])*k;V.push([[x,y],[x+3+a*4,y+4],[x+5+a*6,y+10+a*4]]);}P.carve(grooves(.4,V),.35,{ao:.35});});
      if(gaunt)for(const [x,y,r] of[[-44,-18,3.6],[-32,0,3],[-54,-32,2.6]])P.tint(S_.blob([x-r,y],[x,y-r*1.5],[x+r,y-1],[x+1,y+r*1.4]),'#07060a',.92,.4);
      T.forEach((t,i)=>{const q=[(W[0]+t[0])/2-3+i*1.4,(W[1]+t[1])/2-4+i*2];P.part(S_.limb([...W,1.9],[...q,1.4],[...t,.35]),light(bone,.05),SC,{r:1.3,sh:1});});
      P.part(S_.limb([0,2,5],[-5,-11,4.2],[-9,-24,3.2]),bone,SC,{r:3,sh:1.5});P.part(S_.limb([-9,-24,3.3],[-15,-36,2.6],[...W,2.5]),bone,SC,{r:2.2,sh:1.3});scales(P,-8,0,-22,0,14);
      P.part(S_.limb([-20,-46,2],[-20,-54,1.2],[-15,-59,.2]),h,MAT.bone,{r:1.2,sh:.9});P.part(S_.oval(-9,-24,3.4),light(bone,.06),SC,{r:2.4,sh:.6,edge:.3});};
  const horns=(P,f)=>{const H=f?dark(h,.4):h,k=f?1:0,x=k*3.4;
    if(style==='swept')horn(P,[[-3+x,-6,3.2],[-12+x,-12.4,2.8],[-24+x,-13.6,1.9],[-35+x,-9,.25]],H);
    if(style==='gaunt')horn(P,[[-4+x,-6,3.1],[-11+x,-15,2.7],[-4+x,-24,1.9],[8+x,-23,.25]],H);
    if(style==='royal'){horn(P,[[-3+x,-6,2.9],[-11+x,-15,2.3],[-13+x,-28,.25]],H);horn(P,[[-9+x,-13,1.8],[-16+x,-16,1.3],[-23+x,-20,.2]],H);}
    if(style==='nose'||style==='crest')horn(P,[[-4+x,-6,2.4],[-12+x,-10,1.8],[-19+x,-9,.2]],H);};
  const fin=(P,col,pts)=>{P.part(S_.blob(...pts),col,MAT.skin,{r:1.3,sh:1.2,c2:dark(col,.35),along:[-2,0,-22,0]});};
  return beast({key:'drake'+type+(young?'y':''),seed:'drake'+type,box:[232,162,118,146],move:M,light:{h:96,round:6.5,foot:.3},
    rig(p){const F={},hu=p.hurt||0,at=add2([0,-34],add2(p.b,[-3.4*hu,hu])),r=p.r-.07*hu,rr=r+p.bd,rc=r-p.bd,ru=q=>add2(at,spin(q[0],q[1]+34,rr)),ch=q=>add2(at,spin(q[0],q[1]+34,rc));
      legs4(F,p,C,ru,ch);F.body=[...at,r,1,1+p.bd*.6];
      let q=ch([15,-41]);const e=[q];p.n.forEach((a,i)=>{const A=a+rc-hu*.12*(i+1);F['n'+i]=[...q,A];q=add2(q,spin(0,-NL[i],A));e.push(q);});const ha=(p.n[3]-.74)*.55+p.hd+rc-hu*.25;F.head=[...q,ha];F.jaw=[...add2(q,spin(-1*hs,2.4*hs,ha)),ha+p.jw+hu*.25];
      let t=ru([-23,-33]);p.tl.forEach((a,i)=>{const A=a+rr;F['t'+i]=[...t,A];t=add2(t,spin(-TL[i],0,A));});
      const W=(n,x,y,k)=>{const j=ch([x,y]),g=p.wg,up=Math.max(0,g),dn=Math.max(0,-g);F[n]=[...j,r+up*.34-dn*.5,k*(1+p.ws-dn*.12),k*(1+up*.1-dn*1.16)];};W('w1',9,-49,.86);W('w0',2,-47,1);
      return F;},
    paint(P,F,on){const J={ink:.32},J2={ink:.14};
      on('w1',()=>P.at(0,0,0,1/.86,()=>{P.at(0,0,0,.86,()=>wing(P,1));}));
      for(let i=4;i>=0;i--)on('t'+i,()=>{const [a,z]=TW[i],L=TL[i];
        if(i===4){if(style==='swept'||style==='royal')P.part(S_.blob([-7,0],[-13,-6],[-24,-7],[-17,0],[-24,7],[-13,5]),h,MAT.bone,{r:1.6,sh:.8});else if(style==='ice')for(const [x,k] of[[-3,-.5],[-6,.4],[-9,-.2]])P.at(x,0,k,1,()=>P.part(S_.poly([-2.6,0],[-1,-12],[2.6,0]),h,MAT.wet,{r:1,sh:.6}));else P.part(S_.blob([-7,-1],[-14,-9],[-20,-4],[-15,0],[-19,5],[-12,4]),style==='crest'?'#86b440':h,MAT.bone,{r:1.3,sh:.7});}
        P.part(S_.limb([i?a*.9:0,0,a*1.02],[-L*.5,0,(a+z)/2],[-L-(i<4?z*.8:0),0,i<4?z*.94:z]),c,SC,{r:Math.max(1.4,a*.8),sh:.3,edge:.14,fade:i<4?[-L-z*1.5,0,-L+z*.2,0]:undefined});P.tint(S_.blob([1,a*.25],[-L,z*.2],[-L,z+1],[1,a+1]),b,.75,1.2);P.carve(grooves(.7,Array.from({length:Math.ceil(L/3.6)},(_,k)=>[[-k*3.6,a*.25],[-k*3.6-1,a*.95]])),.5);scales(P,-L,0,-a*.7,a*.2,Math.round(a*2.2),i>2?.7:1);
        for(let k=0;k<2;k++){const x=-L*(.22+k*.5),w=lerp(a,z,.22+k*.5);if(i<4||k<1)spike(P,x,-w+.6,-.15,SP*(1-i*.15));}},J2);
      const leg=(n,f)=>{const q=f?far:c,k=C[n[0]],hind=n[0]==='b';
        on('u'+n,()=>{P.part(hind?S_.blob([-9,-6],[0,-11],[9.4,-7],[10.4,3],[5,k[2]+2.4],[-3.4,k[2]+2.6],[-9.6,6]):S_.blob([-7,-5],[0,-9],[7,-5],[7.4,5],[4.4,k[2]+2],[-4,k[2]+2],[-7.6,5]),q,SC,{r:6,sh:f?.8:1.2,edge:.2,fade:f?undefined:[0,-10,0,-1]});P.carve(S_.tube(1.6,[2,2],[1.6,k[2]-2]),.35,{ao:.25});scales(P,-6,6,2,k[2],hind?34:22);},f?J:J2);
        on('l'+n,()=>{P.part(S_.blob([-4.6,-2],[0,-4.6],[4.8,-1.6],[3.8,k[3]*.5],[3.2,k[3]+1],[-3.2,k[3]+1],[-3.8,k[3]*.5]),q,SC,{r:3.4,sh:1,edge:.35});scales(P,-3,3,1,k[3],12,.8);if(!hind)P.part(S_.limb([-3.6,0,1.6],[-7.6,-3.4,.2]),f?dark(h,.4):h,MAT.bone,{r:1,sh:.5});},J);
        on('p'+n,()=>{P.part(hind?S_.limb([-6.4,-9.6,3.6],[-3.6,-4.4,3.2],[1,-2.4,3]):S_.limb([-1.6,-4.8,3.2],[1,-2.4,3]),q,SC,{r:2.6,sh:.9,edge:.35});for(let i=0;i<3;i++){const x=i*2.7,y=-1.1+i*.5;P.part(S_.limb([x-1,y-1.8,2.1],[x+4,y-.7,1.8]),light(q,.03*i),SC,{r:1.6,sh:.7,edge:.6});P.part(S_.limb([x+4.6,y-1.4,1.2],[x+7.6,y-.4,.8],[x+9.4,y+1.4,.15]),f?dark(h,.35):h,MAT.bone,{r:.9,sh:.4});}P.part(S_.limb([-3.4,-2.4,1],[-6.6,.2,.15]),h,MAT.bone,{r:.7,sh:.3});},J);};
      leg('b2',1);leg('f2',1);
      on('body',()=>{const B=S_.blob([-33,1],[-30,-10],[-18,-16.4],[-4,-18],[10,-20],[22,-15],[28,-6],[26,5],[17,15],[2,18],[-13,17],[-27,13]);P.part(B,c,SC,{r:11,sh:2,bulge:1.1,edge:.45});
        P.within(B,()=>{P.tint(S_.blob([-30,18],[-16,11],[0,11],[14,7],[24,-4],[30,-14],[36,4],[20,22],[-10,24]),b,.92,1);P.carve(grooves(1,Array.from({length:11},(_,i)=>{const x=-22+i*4.7,k=Math.max(0,i-5);return [[x-1.6,20-k*2],[x+1,14-k*2.2],[x+4.4,10.6-k*2.9]];})),.75,{ao:.6});P.carve(S_.tube(1.2,[-29,15],[-15,11],[0,10.6],[14,6.6],[24,-4.6],[29,-15]),.5);
          scales(P,-29,20,-16,9,150);P.tint(S_.blob([-30,-10],[-6,-20],[14,-21],[18,-14],[-4,-12],[-24,-5]),dark(c,.4),.5,3);P.carve(grooves(1.6,[[[-14,-8],[-12,2],[-15,8]],[[-6,-9],[-4,1],[-7,8]],[[2,-9],[4,0],[2,7]]]),gaunt?1.2:.4,{ao:gaunt?.6:.25});});
        for(const [x,y,a] of[[-26,-12.4,-.5],[-18,-15.8,-.35],[-10,-17,-.25],[-2,-17.8,-.2],[6,-19,-.15]])spike(P,x,y,a,SP*1.15);});
      leg('b1',0);
      for(let i=0;i<4;i++)on('n'+i,()=>{const [a,z]=NW[i],L=NL[i],B=S_.limb([0,i?a*.8:4,a],[.6,-L*.5,(a+z)/2],[0,-L-z*.7,z*.96]);P.part(B,c,SC,{r:a*.8,sh:.3,edge:.2,fade:i?[0,a*1.5,0,-a*.1]:undefined});
        P.within(B,()=>{P.tint(S_.blob([a*.2,4],[z*.3,-L-3],[z+4,-L-3],[a+4,4]),b,.92,.8);P.carve(grooves(.9,Array.from({length:Math.ceil(L/3.2)+1},(_,k)=>[[a*.16,1.6-k*3.2],[a*.6,2.8-k*3.2],[a+1,1.2-k*3.2]])),.7,{ao:.55});P.carve(S_.tube(.9,[a*.2,4],[z*.22,-L-3]),.45);scales(P,-a,a*.2,-L,3,Math.round(L*1.7));P.tint(S_.blob([-a-1,4],[-z-1,-L-2],[-z*.4,-L-2],[-a*.4,4]),dark(c,.4),.5,2);});
        const n=2;for(let k=0;k<n;k++){const t=(k+.45)/n;spike(P,-lerp(a,z,t)+.6,-L*t,-.75-.12*i,SP*(1.05-i*.08));}},J2);
      on('w0',()=>wing(P,0));leg('f1',0);
      on('jaw',()=>P.at(0,0,.12,hs,()=>{P.part(S_.blob([-3,-1.6],[8,.2],[20,-.4],[25,1.6],[22,4.6],[9,6.6],[-3,6]),dark(c,.12),SC,{r:2.6,sh:1.1});P.tint(S_.blob([0,4],[10,4.6],[22,2.6],[20,7],[4,8]),b,.7,.8);P.part(S_.blob([2,.2],[10,-1.6],[19,-.6],[18,1],[4,2]),'#b8404e',MAT.wet2,{r:1,sh:.2});for(let i=0;i<6;i++){const x=6+i*3,l=i===5?5.4:3.2+(i&1);P.part(S_.poly([x-1,1.2],[x+.3,1-l],[x+1.3,1.2]),'#f0e7cd',MAT.bone,{r:.6,sh:.3});}
        if(style==='swept'||style==='crest')horn(P,[[3,6,1.6],[-1,9,1.1],[-6,10.4,.2]],h);if(style==='royal')for(const [x,l] of[[6,11],[11,9]])P.part(S_.limb([x,5.6,1.2],[x-1.4,5.6+l*.5,.9],[x-4,5.6+l,.15]),'#fff0c0',MAT.hair,{r:.9,sh:.5});P.glow(8,-1,13,g,.42);}),{ink:.6});
      on('head',()=>P.at(0,0,0,hs,()=>{horns(P,1);
        if(style==='nose'){fin(P,light(wc,.18),[[-4,8],[-18,6],[-26,-6],[-20,-19],[-8,-15],[0,-4]]);for(const [x,y] of[[-25,-7],[-19,-17],[-19,5]])P.part(S_.limb([-3,-2,1.6],[x,y,.4]),dark(c,.1),SC,{r:1,sh:.7});}
        if(style==='crest'){fin(P,'#86b440',[[1,-6],[-5,-24],[-17,-26],[-14,-17],[-25,-13],[-16,-6],[-23,2],[-8,5]]);for(const [x,y] of[[-15,-24],[-22,-12],[-20,1]])P.part(S_.limb([-2,-3,1.4],[x,y,.4]),'#5f8c30',SC,{r:1,sh:.6});}
        if(style==='ice')for(let i=0;i<6;i++)P.at(-6+i*1.7,-6+i*.1,-1.3+i*.24,1,()=>P.part(S_.poly([-2.8,1],[-.6,-14+i],[2.8,1]),i&1?light(h,.2):h,MAT.wet,{r:1.1,flat:[-.3,0],sh:.9}));
        P.part(S_.blob([-9,3.4],[-9.4,-5],[-3,-10.6],[5,-10],[12,-7],[20,-5.4],[27,-4],[29.6,-.6],[28,2.6],[21,3.6],[9,3.4],[2,7],[-5,7.4]),c,SC,{r:5,sh:1.7,bulge:1.1});
        if(gaunt)P.part(S_.blob([4,-8.6],[14,-6.4],[25,-4],[28,-1.6],[24,.6],[12,-1],[5,-3]),'#bdb498',MAT.bone,{r:2,sh:.7});
        P.part(S_.blob([12,-6.6],[20,-5.8],[27,-4.4],[28.6,-1.6],[24,-2.6],[14,-3.6]),light(gaunt?'#bdb498':c,.1),SC,{r:1.6,sh:.4,edge:.2});scales(P,-7,8,-8,5,26,.8);scales(P,12,24,-5,2,12,.6);
        P.part(S_.oval(25.4,-3.4,2.6,1.9,.2),light(c,.05),SC,{r:1.4,sh:.7});P.hollow(S_.oval(26.2,-3.2,1.3,.9,.3),.95,.3);P.carve(S_.tube(.8,[28.4,2],[20,2.6],[10,2.4],[3,5]),.7,{ao:.7});P.part(S_.blob([-4,1],[1,-.4],[4,2],[2,6],[-3,6.4]),light(c,.05),SC,{r:2,sh:1});
        for(let i=0;i<6;i++){const x=9+i*3.4,l=i===4?6.4:i===0?3:4+(i&1);P.part(S_.poly([x-1.2,2.4],[x+.2,2.4+l],[x+1.4,2.4]),'#f0e7cd',MAT.bone,{r:.7,sh:.5});}
        P.tint(S_.oval(7.4,-3.6,4,2.7,.15),'#120a0c',.95,.5);P.part(S_.blob([4,-3.4],[7.4,-6],[10.8,-3.8],[7.6,-2]),g,MAT.wet,{r:1.6,sh:0,edge:.6});P.tint(S_.oval(7.8,-3.9,.55,1.9),'#120808',1,0);P.tint(S_.oval(6.7,-4.6,.5,.4),'#fff',.9,0);P.glow(7.5,-3.9,6,g,.8);
        P.part(S_.blob([-1,-7],[4,-9.4],[9.6,-8],[14,-4.4],[10,-5.6],[4,-6.2]),dark(c,.12),SC,{r:1.6,sh:1.2});for(const [x,y,l] of[[2,-8.4,4],[6,-8.6,3.6],[-5,2,4.4],[-5.4,5.6,4]])P.part(S_.limb([x,y,1.4],[x-l*.7,y-l*(y<0?.6:-.1),.2]),h,MAT.bone,{r:.9,sh:.5});
        if(style==='nose')horn(P,[[17,-5,2.6],[20,-13,1.8],[25,-21,.2]],h);if(style==='royal')for(const s of[0,1])P.part(S_.limb([25,1.6,.8],[31,6+s*3,.7],[28+s*5,17,.15]),'#fff0c0',MAT.hair,{r:.6,sh:.3});horns(P,0);
        if(type==='acid'||type==='poison')for(const x of[12.4,19])P.part(S_.limb([x,5,.5],[x+.2,9,.6],[x,12,1]),g,MAT.wet,{r:.8,sh:0});}),{ink:.7});
    }});
}
function lichFigure(ph=1){
  const fire=ph===3?'#ff4d5e':ph===2?'#c38bff':'#7dffb0',cloth=ph===3?'#54183a':ph===2?'#43246a':'#38285e',trim=ph===3?'#d1553a':'#b8924e',bo='#d3c7a6',B={...body({leg:1.1,bulk:1.1,torso:1.14,arm:1.2}),head:[1.4,-8],hs:1.14};
  const lift=q=>({...q,fN:[-4,-6,.9],fF:[4,-5,.9]}),K0={...MOVE.staff.rest,wa:-.03,hN:[-17,-40],hF:[17,-46]},b=K0;
  const st=MOVE.staff,M={...st,rest:b,pace:.3,lunge:15,len:32,idle:t=>{const p=st.idle(t),s=Math.sin(t*.7);return {...p,hN:[b.hN[0]+s*.6,b.hN[1]+Math.sin(t*.7+1)*1],hF:[b.hF[0]+Math.sin(t*.6)*1.4,b.hF[1]-2+Math.sin(t*.9)*2.4],wa:b.wa+Math.sin(t*.7+.5)*.035,fl:s*1.8};},
    walk:u=>{const w=u*9;return {...b,br:.4,hip:[2,-35],lean:.14,head:-.08,hN:[-16,-41+Math.sin(w)*.8],hF:[20,-47+Math.sin(w+1)*1.4],wa:.1,fl:6};},sleep:t=>st.idle(t),
    atk:t=>keyed([[0,b],[.28,{...b,hip:[-3,-37],lean:-.16,head:.1,hN:[-19,-58],hF:[10,-68],wa:-.42,fl:-3}],[.5,{...b,hip:[5,-34],lean:.24,head:-.16,hN:[20,-54],hF:[30,-52],wa:.8,fl:8}],[.68,{...b,hip:[5,-34],lean:.22,head:-.12,hN:[18,-52],hF:[31,-54],wa:.72,fl:5}],[1,b]],t)};
  const bone=(P,L,f)=>boneOf(P,L,1.3,f?mix(bo,'#3a3046',.4):bo,{two:1});
  const A={...LEGS.soft('#1c1426','#1c1426'),...ARMSET.robe(cloth,trim,bo,{mat:MAT.bone,claw:bo,long:2.4}),palm:(P,f)=>{const q=f?mix(bo,'#3a3046',.28):bo;openHand(P,q,MAT.bone,{claw:q,long:2.4});if(f){P.glow(1,9,ph*2+9,fire,.8);for(const [x,l] of[[-2,9],[1.2,14],[4,8]])P.part(S_.limb([x,4,2],[x-.8,4+l*.5,1.5],[x+.8,4+l,.15]),fire,MAT.wet,{r:1.4,sh:0,edge:0,a:.6});}},grip:P=>boneHand(P,light(bo,.05)),
    robe:(P,L)=>{const l=L+3;P.part(S_.blob([-8,-3],[0,-4],[8,-3],[10,l*.4],[15,l-6],[11,l-3],[9,l+4],[5.6,l-4],[2,l+6],[-2,l-3],[-5.6,l+5],[-9,l-4],[-14,l+2],[-15,l-8],[-10.4,l*.4]),cloth,MAT.cloth,{r:4.6,sh:2,c2:dark(cloth,.55)});P.carve(grooves(1.7,[[[-5,0],[-7,l*.5],[-10,l]],[[-2.6,0],[-3,l*.5],[-4.6,l]],[[5.4,0],[6.4,l*.5],[8,l]]]),1,{ao:.55});
      P.part(S_.blob([-3.6,-2],[4.4,-2],[5.6,l*.5],[4.4,l*.72],[1,l*.84],[-3.4,l*.72],[-4.4,l*.5]),dark(cloth,.4),MAT.cloth,{r:1.8,sh:1.3});P.part(S_.tube(1,[-3.6,0],[-4.4,l*.5],[-3.4,l*.72],[1,l*.84],[4.4,l*.72],[5.6,l*.5],[4.4,0]),trim,MAT.gold,{r:.6,sh:.4});
      for(let i=0;i<4;i++){const y=4+i*l*.17;P.part(S_.poly([.6,y-3],[2.8,y],[.6,y+3],[-1.6,y]),fire,MAT.wet,{r:1,sh:.4});P.glow(.6,y,4,fire,.6);}for(const [x,y,r] of[[-9,l*.7,1.6],[8.6,l*.8,1.3]])P.tint(S_.oval(x,y,r,r*1.6),'#08050c',.95,.3);},
    torso:P=>{P.part(TORSO,dark(cloth,.15),MAT.cloth,{r:4.8,sh:1.8});P.tint(S_.blob([-4.6,-20],[6.6,-20.4],[6,-10],[4,-4.4],[-2,-4.4],[-4.4,-10]),'#07050b',1,.6);P.part(S_.tube(1.6,[.9,-20],[.8,-12],[.6,-4.6]),dark(bo,.1),MAT.bone,{r:.9,sh:.5});for(let i=0;i<5;i++){const y=-18.6+i*2.7,w=5.6-i*.35;for(const s of[-1,1])P.part(S_.tube(1.25,[.8+s*.8,y],[.8+s*w*.7,y-.6],[.8+s*w,y+1.4],[.8+s*w*.6,y+2.8]),light(bo,.03),MAT.bone,{r:.75,sh:.7,edge:.7});}
      P.part(S_.oval(.9,-11.6,2.6,2.9),fire,MAT.wet,{r:2,sh:.3,edge:.2});P.glow(.9,-11.6,ph===3?13:8,fire,.9,{core:.8});P.part(S_.blob([-9,-20],[-4.6,-21],[-4,-12],[-1.8,-3],[-7.6,-2],[-8.6,-10]),cloth,MAT.cloth,{r:2.4,sh:1.4});P.part(S_.blob([9,-20],[6.6,-21],[6,-12],[3.8,-3],[7.6,-2],[8.6,-10]),cloth,MAT.cloth,{r:2,sh:1.2});P.part(S_.tube(1,[-4.4,-20.6],[-3.8,-12],[-1.6,-3]),trim,MAT.gold,{r:.6,sh:.4});P.part(S_.tube(1,[6.4,-20.6],[5.8,-12],[3.8,-3]),trim,MAT.gold,{r:.6,sh:.4});
      P.part(S_.blob([-8,-4],[0,-2.4],[8,-4],[8.2,-.6],[0,1.2],[-8.2,-.6]),mix(trim,'#3b2f3a',.4),MAT.gold,{r:1.2,sh:1});P.at(.6,-1.4,0,.42,()=>skullHead(P,bo,fire));},
    neck:P=>{for(let i=0;i<3;i++)P.part(S_.blob([-1.8,1-i*2.4],[2,.8-i*2.4],[2.2,2.4-i*2.4],[-2,2.6-i*2.4]),bo,MAT.bone,{r:.9,sh:.7});for(const s of[-1,1])P.part(S_.blob([s*2,3],[s*9,0],[s*11.4,-12],[s*13.4,-22],[s*8,-13],[s*5,-4]),dark(cloth,.1),MAT.cloth,{r:1.8,sh:1.3});for(const s of[-1,1])P.part(S_.tube(1.1,[s*8.8,1],[s*12,-12],[s*13.4,-21.6]),trim,MAT.gold,{r:.6,sh:.4});},
    shoulder:(P,f)=>{const m=mix(trim,'#3b2f3a',f?.62:.42),q=f?mix(bo,'#3a3046',.35):bo;for(const [x,y,a,l] of[[-5,-3,-.7,9],[-1.6,-5,-.25,13],[2.4,-4.6,.2,10]])P.at(x,y,a,1,()=>P.part(S_.limb([0,1,1.9],[-.6,-l*.5,1.3],[.6,-l,.15]),q,MAT.bone,{r:1.3,sh:.8}));P.part(S_.blob([-8.6,3],[-7,-3.4],[0,-6.4],[7,-3.8],[8.4,2],[5,7],[0,8.4],[-5.6,7]),m,MAT.iron,{r:3.4,sh:1.6});P.part(S_.tube(1.2,[-8,3.6],[-4,7],[0,8.2],[4.8,6.8],[8,2.6]),trim,MAT.gold,{r:.7,sh:.5});P.at(-.6,.6,0,.5,()=>skullHead(P,q,fire));},
    head:P=>{const cr=ph===3?'#a8402c':trim;P.part(S_.blob([-11,10],[-12.4,-4],[-7,-12.6],[2,-13],[-1,2],[-3,13]),dark(cloth,.35),MAT.cloth,{r:3,sh:1.4});P.carve(grooves(1,[[[-9,-7],[-10,1],[-8,9]],[[-6,-9],[-7,0],[-5,10]]]),.7);skullHead(P,bo,fire);if(ph===3){P.glow(.9,-1.3,7,fire,.8);P.glow(4.95,-1.4,6,fire,.7);P.carve(S_.tube(.5,[-4,-6],[-2,-3],[-3,0],[-1.4,2.6]),.9,{ao:.95});}
      [[-6.6,-8],[-3.6,-12],[.4,-16.4],[4,-12],[6.4,-8]].forEach(([x,y],i)=>{if(ph>=2&&i===1){P.part(S_.poly([x-1.7,-6],[x-1,-9],[x,-7.8],[x+.8,-9.4],[x+1.7,-6]),cr,MAT.gold,{r:.7,sh:.7});return;}P.part(S_.poly([x-1.9,-5.6],[x+(x*.12),y-3],[x+1.9,-5.6]),cr,MAT.gold,{r:1,sh:.9});P.part(S_.oval(x+x*.12,y-3,.9),fire,MAT.wet,{r:.7,sh:.2});});
      P.part(S_.blob([-7,-3.6],[-6.8,-6.8],[0,-8.8],[6.6,-7],[6.8,-4.2],[0,-6]),cr,MAT.gold,{r:1.4,sh:1.1});P.part(S_.oval(1,-7.6,1.7,1.9),fire,MAT.wet,{r:1.3,sh:.5});P.glow(1,-7.6,5,fire,.85);for(const x of[-4.6,4.6])rivet(P,x,-6,'#e9d8a4',.7);},
    cape:P=>{const c=dark(cloth,.4);P.part(S_.blob([-9,-3],[0,-5],[10,-3],[17,14],[20,34],[24,54],[18,50],[14,63],[8,52],[2,64],[-5,53],[-11,64],[-17,52],[-24,60],[-24,44],[-20,24],[-15,8]),c,MAT.cloth,{r:4.6,sh:1.6,c2:'#0b0610'});P.carve(grooves(1.8,[[[-6,-1],[-12,24],[-18,54]],[[-2,-1],[-5,26],[-8,54]],[[3,-1],[4,26],[4,54]],[[7,-1],[12,24],[17,52]]]),1,{ao:.55});},
  };
  const N=ph>=2?5:0,D=person({key:'lich'+ph,B,A,M,grip:'near',box:[190,176,92,160],capeL:62,armsOver:0,joint:.5,light:{h:104,rim:ph===3?'#ff8d7a':'#9fd8c8',rimA:1.15,round:6},weapon:P=>P.at(0,-6,0,1.2,()=>ARMS.lichstaff(P,fire)),
    places(F,K,p,t){for(let i=0;i<N;i++){const a=t*.5+i*6.283/N;F['so'+i]=[Math.cos(a)*33,-62+Math.sin(a)*13+Math.sin(t*.9+i)*3,Math.sin(t+i)*.2,1,1];F['so'+i].a=.55+.35*Math.sin(a);}if(ph===3)for(let i=0;i<4;i++)F['fl'+i]=Object.assign(spin(-5+i*3.6,-8,F.head[2]).map((v,k)=>v*1.14+F.head[k]).concat(F.head[2]*.4),{warp:q=>[Math.sin(t*5+i*1.9-q*4)*2.6*q,1-.2*Math.sin(t*4+i)*q,0],len:16});},
    extra(P,F,on){for(let i=0;i<N;i++)on('so'+i,()=>{P.part(S_.limb([0,0,2.6],[-3,4,1.6],[-8,7,.2]),fire,MAT.ghost,{r:1.8,sh:0,edge:.2,a:.5});P.at(0,0,0,.52,()=>skullHead(P,mix(light(fire,.45),bo,.4),fire));P.glow(0,0,9,fire,.5);},{ink:.3});if(ph===3)for(let i=0;i<4;i++)on('fl'+i,()=>{const l=11+(i%2)*4;P.part(S_.blob([-2.4,0],[-2.6,-l*.4],[.4,-l],[2.4,-l*.4],[2.2,0]),i&1?'#ffb35c':fire,MAT.ghost,{r:1.6,sh:0,edge:0,a:.7});P.glow(0,-4,7,fire,.4);},{ink:0});}});
  return D;
}
WILD.dragon=o=>drakeFigure(o.breath||'fire');WILD.wyrmling=o=>drakeFigure(o.breath||'poison',1);WILD.lich=o=>lichFigure(o.phase||1);
