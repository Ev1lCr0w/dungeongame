"use strict";
// ═══════════════════════════════════════════════════════════════
//  GROUND — flagstones, cobbles, basalt and marble, and the masonry that rises from them.
//  Each surface is worked out as a height map of single stones and lit from the upper left,
//  the same light the figures are painted by. One set of surfaces is made per kind of dungeon.
// ═══════════════════════════════════════════════════════════════
const TT=8;                        // surfaces repeat every 8 tiles
const FACE_H=98,LEDGE=46;          // a tall wall: how high its painting is, and how far it stands over the tile behind
const STONEWORK={
  slab:{ // cool flagstones, worn pale where feet have gone
    a:'#565664',b:'#7d7a86',c:'#4a4b5c',warm:'#7a6a58',joint:'#14121b',soil:'#2c2723',gloss:.10,bev:3.2,tilt:.13,rough:1,vary:.34,
    wa:'#6a6872',wb:'#8b8790',wc:'#56566a',trim:'#918c94',cap:'#191722'},
  cobble:{ // river stones sunk in moss
    a:'#4b544d',b:'#707867',c:'#39463f',warm:'#6c6a4a',joint:'#0f1710',soil:'#2f4424',gloss:.16,bev:7,tilt:.16,rough:1.1,vary:.42,
    wa:'#4d5a51',wb:'#6d7868',wc:'#3b4a44',trim:'#69705f',cap:'#101812'},
  basalt:{ // six-sided columns, broken off level with the floor
    a:'#4a403e',b:'#6d5d56',c:'#352d2f',warm:'#7c4a38',joint:'#080405',soil:'#1c1110',gloss:.22,bev:3.4,tilt:.2,rough:.8,vary:.5,
    wa:'#4e4240',wb:'#705d52',wc:'#372e2f',trim:'#5d4f4a',cap:'#140d0e'},
  marble:{ // polished squares, dark and darker
    a:'#353049',b:'#665d82',c:'#2a243d',warm:'#4b3560',joint:'#07050c',soil:'#0f0b18',gloss:.5,bev:1.5,tilt:.03,rough:.25,vary:.16,
    wa:'#3f3956',wb:'#5d5578',wc:'#302a46',trim:'#7a7290',cap:'#0f0c18'},
};
// ── LAYING STONES ── every pattern gives, for each pixel, the distance to the nearest joint and which stone it is on
// (distances are in world units, 52 to a tile; everything wraps)
function* flagstones(N,n){ // a floor of mixed rectangles on an n×n grid
  const own=new Int16Array(n*n).fill(-1),R=[];
  const put=(x,y,w,h)=>{for(let j=0;j<h;j++)for(let i=0;i<w;i++)if(own[((y+j)%n)*n+(x+i)%n]>=0)return false;for(let j=0;j<h;j++)for(let i=0;i<w;i++)own[((y+j)%n)*n+(x+i)%n]=R.length;R.push([x,y,w,h]);return true;};
  for(let i=0;i<n*n*1.1;i++){const q=PX.rnd();put(PX.rnd()*n|0,PX.rnd()*n|0,...(q<.3?[3,2]:q<.5?[2,3]:q<.75?[2,2]:q<.88?[2,1]:[1,2]));}
  for(let y=0;y<n;y++)for(let x=0;x<n;x++)if(own[y*n+x]<0&&!put(x,y,2,1))put(x,y,1,1);
  const u=TS*TT/n,e=new Float32Array(N*N),id=new Int16Array(N*N),k=n/N;
  for(let y=0;y<N;y++){if(!(y&7))yield;for(let x=0;x<N;x++){
    const wx=(NOISE.s(x/N*256,y/N*256)-.5)*.2+(NOISE.s(x/N*768+9,y/N*768)-.5)*.05,wy=(NOISE.s(x/N*256+90,y/N*256+40)-.5)*.2+(NOISE.s(x/N*768,y/N*768+50)-.5)*.05;
    const X=((x*k+wx)%n+n)%n,Y=((y*k+wy)%n+n)%n,s=own[(Y|0)*n+(X|0)],r=R[s];
    let l=X-r[0];if(l<0)l+=n;let t=Y-r[1];if(t<0)t+=n;const dx=Math.min(l,r[2]-l)*u,dy=Math.min(t,r[3]-t)*u,c=5;
    e[y*N+x]=dx<c&&dy<c?Math.max(0,c-Math.hypot(c-dx,c-dy)):Math.min(dx,dy);id[y*N+x]=s;
  }}
  return {e,id,n:R.length};
}
function* pebbles(W,H,nx,ny,o={}){ // cells around scattered points; o.hex staggers the rows
  const q=nx*ny,px=new Float32Array(q),py=new Float32Array(q),J=o.jit===undefined?.8:o.jit;
  for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){px[j*nx+i]=.5+(o.hex&&j&1?.5:0)+(PX.rnd()-.5)*J;py[j*nx+i]=.5+(PX.rnd()-.5)*J;}
  const e=new Float32Array(W*H),id=new Int16Array(W*H),ux=TS*TT/nx,uy=ux*(H/W)*nx/ny,wob=o.wob||0;
  for(let y=0;y<H;y++){if(!(y&7))yield;for(let x=0;x<W;x++){
    const u=x/W*nx+(wob?(NOISE.s(x/W*512,y/H*512)-.5)*wob:0),v=y/H*ny+(wob?(NOISE.s(x/W*512+90,y/H*512+40)-.5)*wob:0),cx=Math.floor(u),cy=Math.floor(v);
    let d1=1e9,d2=1e9,s=0,ax=0,ay=0,bx=0,by=0;
    for(let j=-1;j<=1;j++)for(let i=o.hex?-2:-1;i<=1;i++){const a=((cx+i)%nx+nx)%nx,b=((cy+j)%ny+ny)%ny,k=b*nx+a,dx=(cx+i+px[k]-u)*ux,dy=(cy+j+py[k]-v)*uy,dd=dx*dx+dy*dy;
      if(dd<d1){d2=d1;bx=ax;by=ay;d1=dd;ax=dx;ay=dy;s=k;}else if(dd<d2){d2=dd;bx=dx;by=dy;}}
    e[y*W+x]=(d2-d1)/(2*(Math.hypot(ax-bx,ay-by)||1));id[y*W+x]=s; // true distance to the line between the two
  }}
  return {e,id,n:q};
}
function* rowsOf(W,H,rows,per,wob,o={}){ // walling: courses of cut stone
  const u=TS*TT,hh=u*H/W,R=[];let y0=0,n=0;const hs=[...Array(rows)].map(()=>1+(PX.rnd()-.5)*(o.vary||0)),sum=hs.reduce((a,b)=>a+b,0);
  for(let r=0;r<rows;r++){const J=[],m=per+(o.even?0:PX.rnd()*3|0),off=o.even?(r&1)*.5:PX.rnd();for(let i=0;i<m;i++)J.push([(i+off+(o.even?0:(PX.rnd()-.5)*.5))/m*u,n++]);R.push({y:y0,h:hs[r]/sum*hh,J});y0+=hs[r]/sum*hh;}
  const e=new Float32Array(W*H),id=new Int16Array(W*H);
  for(let y=0;y<H;y++){if(!(y&7))yield;for(let x=0;x<W;x++){
    const X=((x/W*u+(NOISE.s(x/W*512,y/W*512)-.5)*wob)%u+u)%u,Y=Math.max(0,Math.min(hh-.01,y/H*hh+(NOISE.s(x/W*512+80,y/W*512+30)-.5)*wob));
    let r=R[rows-1];for(const q of R)if(Y>=q.y&&Y<q.y+q.h){r=q;break;}
    let k=r.J.length-1;for(let i=0;i<r.J.length;i++)if(X>=r.J[i][0])k=i;if(X<r.J[0][0])k=r.J.length-1;
    let l=X-r.J[k][0];if(l<0)l+=u;let z=r.J[(k+1)%r.J.length][0]-X;if(z<0)z+=u;
    const dx=Math.min(l,z),dy=Math.min(Y-r.y,r.y+r.h-Y),c=3.4;
    e[y*W+x]=dx<c&&dy<c?Math.max(0,c-Math.hypot(c-dx,c-dy)):Math.min(dx,dy);id[y*W+x]=r.J[k][1];
  }}
  return {e,id,n};
}
function* columnsOf(W,H,n){ // a cliff of upright basalt
  const u=TS*TT,hh=u*H/W,X0=[];let at=0;const ws=[...Array(n)].map(()=>.7+PX.rnd()*.7),sum=ws.reduce((a,b)=>a+b,0);for(const w of ws){X0.push(at);at+=w/sum*u;}
  const brk=X0.map(()=>[PX.rnd()*hh*.6,hh*.5+PX.rnd()*hh*.5]),e=new Float32Array(W*H),id=new Int16Array(W*H),cu=new Float32Array(W*H);
  for(let y=0;y<H;y++){if(!(y&7))yield;for(let x=0;x<W;x++){
    const X=((x/W*u+(NOISE.s(x/W*512,y/W*256)-.5)*3)%u+u)%u,Y=y/H*hh;let k=n-1;for(let i=0;i<n;i++)if(X>=X0[i])k=i;
    const w=(k+1<n?X0[k+1]:u)-X0[k],l=X-X0[k];let s=k*3,d=99;for(const b of brk[k]){const q=Y-b-(l/w-.5)*3;if(q>0)s++;d=Math.min(d,Math.abs(q)*1.6+.5);}
    e[y*W+x]=Math.min(l,w-l,d);id[y*W+x]=s;cu[y*W+x]=(l/w-.5)*2;
  }}
  return {e,id,n:n*3,cu};
}
// ── LIGHTING THEM ── → a canvas, and a second one of what glows if o.em is given
// (every pattern of grain below fits a whole number of times into 8 tiles, so the edges meet)
function* workStone(W,H,F,p,o={}){
  const n=W*H,U=TS*TT/W,h=new Float32Array(n),{e,id}=F,bev=o.bev||p.bev,rough=(o.rough===undefined?p.rough:o.rough);
  const tone=[],tx=[],ty=[],hue=[],lift=[],crk=[];for(let i=0;i<F.n;i++){tone.push(PX.rnd()-.5);hue.push(PX.rnd());tx.push((PX.rnd()-.5)*2*p.tilt);ty.push((PX.rnd()-.5)*2*p.tilt);lift.push(PX.rnd());crk.push(PX.rnd()<(o.crack===undefined?.2:o.crack)?PX.rnd()*200+20:0);}
  const prof=o.profile;
  for(let y=0,i=0;y<H;y++){if(!(y&7))yield;for(let x=0;x<W;x++,i++){
    const d=e[i],s=id[i],q=d<.5?0:d>bev+.5?1:Math.sqrt(1-Math.pow(1-(d-.5)/bev,2));
    let v=q*bev*.62*(1+lift[s]*.35)+(NOISE.s(x*U*2.4615,y*U*2.4615)-.5)*1.5*rough+(NOISE.s(x*U*6.1538+40,y*U*6.1538)-.5)*.62*rough;
    const pit=NOISE.s(x*U*3.6923+130,y*U*3.6923+70);if(pit>.74)v-=(pit-.74)*4.2*rough; // chips
    if(crk[s]){const c=Math.abs(NOISE.s(x*U*1.2308+crk[s],y*U*1.2308+crk[s]*.7)-.5);if(c<.022)v-=(1-c/.022)*1.5;}
    if(prof)v+=prof(x*U,y*U);
    if(F.cu)v+=Math.sqrt(Math.max(0,1-F.cu[i]*F.cu[i]*.96))*4.6;
    h[i]=v;
  }}
  const c=newCanvas(W,H),g=c.getContext('2d'),im=g.createImageData(W,H),D=im.data,wall=o.wall;
  const A=hexRGB(wall?p.wa:p.a),Bc=hexRGB(wall?p.wb:p.b),C=hexRGB(wall?p.wc:p.c),Wm=hexRGB(p.warm),Jn=hexRGB(p.joint),So=hexRGB(p.soil),k=1/(2*U),em=o.em;let E=null,ec=null;if(em){ec=newCanvas(W,H);E=ec.getContext('2d').createImageData(W,H);}
  const wy=o.flat?0:H; // walls do not repeat downward
  for(let y=0,i=0;y<H;y++){if(!(y&7))yield;for(let x=0;x<W;x++,i++){
    const s=id[i],xa=x?i-1:i+W-1,xb=x<W-1?i+1:i-W+1,ya=y?i-W:wall?i:i+(H-1)*W,yb=y<H-1?i+W:wall?i:i-(H-1)*W;
    const gx=(h[xa]-h[xb])*k+tx[s],gy=(h[ya]-h[yb])*k+ty[s],q=1/Math.sqrt(gx*gx+gy*gy+1);
    const nx=gx*q,ny=gy*q,dif=Math.max(0,-.52*nx-.62*ny+.59*q),sp=Math.pow(Math.max(0,-.29*nx-.35*ny+.89*q),18);
    const u=x*U,v=y*U,m=NOISE.s(u*.61538,v*.61538),m2=NOISE.s(u*1.8462+60,v*1.8462+20),dirt=1-clamp01((e[i]-.4)/(bev*.95+1)),
      t=clamp01(.5+tone[s]*p.vary*2+(m-.5)*.7+(m2-.5)*.36),grit=1+(NOISE.at(u*7.3846,v*7.3846)-.5)*.3*(.4+rough*.6);
    const wm=clamp01((hue[s]-.62)*2.2)*.4+clamp01((m2-.56)*2)*.24,occ=.36+.64*clamp01(e[i]/(bev*.7+.8)),L=(.3+1.16*dif)*occ*grit,S=sp*sp*p.gloss*150*occ,j=i*4,sl=dirt*dirt*clamp01((m-.3)*2.6);
    for(let z=0;z<3;z++){
      let r=t<.5?C[z]+(A[z]-C[z])*t*2:A[z]+(Bc[z]-A[z])*(t-.5)*2;r+=(Wm[z]-r)*wm;r+=(So[z]-r)*sl*.8;if(e[i]<1)r+=(Jn[z]-r)*(1-e[i])*.85;
      D[j+z]=r*L+S*(z===2?1:.92);
    }
    D[j+3]=255;
    if(em){const a=em(u,v,e[i],s,h[i]);if(a>0){const f=a>1?1:a,d=E.data;const cl=o.emc||[255,96,24];d[j]=cl[0];d[j+1]=cl[1]*(.45+f*.75);d[j+2]=cl[2]*(.3+f*.9);d[j+3]=255*f;const w=f*.92;D[j]+=(Math.min(255,cl[0]*1.02)-D[j])*w;D[j+1]+=(cl[1]*(.35+f*1.25)-D[j+1])*w;D[j+2]+=(cl[2]*(.2+f*2)-D[j+2])*w;}}
  }}
  g.putImageData(im,0,0);if(em)ec.getContext('2d').putImageData(E,0,0);
  return {c,e:ec};
}

// ── ONE SET OF SURFACES PER KIND OF DUNGEON ──
// floor: 8×8 tiles. face: 8 tiles of tall wall, moulding to plinth. ledge: the dressed edge of a wall top. cap: rough rock behind it.
function* layTextures(name){
  const b=BIOMES[name],p=STONEWORK[b.kind],k=b.kind,N=LOW()?512:768,U=TS*TT/N,H=Math.round(FACE_H/U);PX.reseed(name.length*131+7);
  const F=k==='slab'?(yield* flagstones(N,14)):k==='cobble'?(yield* pebbles(N,N,13,13,{jit:.85,wob:.34})):k==='basalt'?(yield* pebbles(N,N,12,14,{hex:1,jit:.16,wob:.1})):(yield* rowsOf(N,N,8,8,.25,{even:0}));
  if(k==='marble'){for(let y=0,i=0;y<N;y++)for(let x=0;x<N;x++,i++){const X=x*U%TS,Y=y*U%TS;F.e[i]=Math.min(X,TS-X,Y,TS-Y);F.id[i]=(y*U/TS|0)*TT+(x*U/TS|0);}F.n=64;}
  // embers sleep in a few of the joints between columns; the rest of the floor is cold
  const hot=k==='basalt'?(u,v,e)=>{const m=sstep(.6,.8,NOISE.s(u*.61538+20,v*.61538+70));return m*(1-sstep(.2,1.5+m*2.6,e))*1.05;}:null;
  const floor=(yield* workStone(N,N,F,p,{em:hot,emc:[255,92,22],crack:k==='marble'?.12:.22,bev:p.bev}));
  if(k==='marble')veined(floor.c,N,F,U);
  // the wall, all of a piece: moulding, face and plinth
  const W=k==='basalt'?(yield* columnsOf(N,H,38)):k==='cobble'?(yield* pebbles(N,H,17,6,{jit:.8,wob:.3})):k==='marble'?(yield* rowsOf(N,H,3,8,.2,{even:1})):(yield* rowsOf(N,H,6,15,1.2,{vary:.35}));
  const seam=k==='basalt'?(u,v,e)=>{const m=sstep(.62,.78,NOISE.s(u*.61538+140,v*.61538+30));return m*(1-sstep(.2,1.4+m,e));}:null;
  const face=(yield* workStone(N,H,W,p,{wall:1,em:seam,emc:[255,92,22],crack:.12,bev:k==='cobble'?6:k==='basalt'?1.6:3}));
  const band=function*(h,per,prof,o={}){return (yield* workStone(N,Math.round(h/U),(yield* rowsOf(N,Math.round(h/U),1,per,.5,{even:k==='marble'})),{...p,wa:p.trim,wb:light(p.trim,.22),wc:dark(p.trim,.25)},{wall:1,profile:prof,bev:2.4,crack:.1,rough:p.rough*.7,...o})).c;};
  const cor=yield* band(15,9,(u,v)=>-Math.pow(Math.max(0,v-5)/10,1.5)*7+(v>5&&v<6.6?-2.4:0)+(v>10.4&&v<11.6?-1.6:0)),pli=yield* band(17,10,(u,v)=>v<4?v*1.5:6+(v>5&&v<6.2?-1.6:0)),ledge=yield* band(17,11,(u,v)=>(v<2.4?v*.8:v>14.4?(17-v)*.8:2));
  // the border laid round a room, and the stud at its corners
  const bc={slab:['#35344a','#4a4860','#26253a','#a07c3c'],basalt:['#3d3437','#51474a','#2a2225','#7a4a2c'],marble:['#15102a','#251c40','#0c0818','#b08f4c']}[k];let strip=null,stud=null;
  if(bc){const q=1/U,h=Math.round(12/U);strip=(yield* workStone(N,h,(yield* rowsOf(N,h,1,k==='basalt'?16:12,.3,{even:k!=='slab'})),{...p,wa:bc[0],wb:bc[1],wc:bc[2]},{wall:1,bev:1.6,crack:.08,rough:p.rough*.6})).c;const g=strip.getContext('2d');g.save();g.scale(q,q);
    if(k==='basalt')for(let i=0;i<32;i++){g.fillStyle='#120c0e';g.beginPath();g.arc(13*i+6.5,6.6,2.1,0,7);g.fill();g.fillStyle='#94868a';g.beginPath();g.arc(13*i+6.1,6,1.5,0,7);g.fill();}
    else{g.fillStyle=rgba(bc[3],.85);g.fillRect(0,2.4,TS*TT,1.1);g.fillRect(0,8.6,TS*TT,1.1);g.fillStyle='rgba(0,0,0,.4)';g.fillRect(0,3.5,TS*TT,.6);g.fillRect(0,9.7,TS*TT,.6);if(k==='marble')for(let i=0;i<32;i++){g.fillStyle=bc[3];g.beginPath();g.moveTo(13*i+6.5,4.2);g.lineTo(13*i+8.6,6.1);g.lineTo(13*i+6.5,8);g.lineTo(13*i+4.4,6.1);g.fill();}}g.restore();
    stud=sculptStud(bc);}
  const g=face.c.getContext('2d'),q=1/U;g.save();g.scale(q,q);
  const gr=(y0,y1,...s)=>{const l=g.createLinearGradient(0,y0,0,y1);s.forEach(([t,c])=>l.addColorStop(t,c));g.fillStyle=l;g.fillRect(0,y0,TS*TT,y1-y0);};
  gr(13,44,[0,'rgba(3,1,8,.72)'],[.3,'rgba(3,1,8,.3)'],[1,'rgba(3,1,8,0)']);gr(50,FACE_H,[0,'rgba(3,1,8,0)'],[1,'rgba(3,1,8,.42)']);
  g.drawImage(cor,0,0,TS*TT,15);gr(FACE_H-19,FACE_H-16,[0,'rgba(3,1,8,0)'],[1,'rgba(3,1,8,.5)']);g.drawImage(pli,0,FACE_H-17,TS*TT,17);gr(FACE_H-9,FACE_H,[0,'rgba(3,1,8,0)'],[1,'rgba(3,1,8,.6)']);
  streaks(g,k,p);g.restore();
  const cap=(yield* workStone(N,N,(yield* pebbles(N,N,9,9,{jit:.9,wob:.5})),{...p,a:p.cap,b:light(p.cap,.1),c:dark(p.cap,.5),gloss:0,warm:p.cap,soil:'#040307',rough:1.3},{crack:0,bev:6})).c;
  return {floor:floor.c,lava:floor.e,face:face.c,faceLava:face.e,ledge,cap,band:strip,stud,q:N/(TS*TT)};
}
// laid a few rows at a time, so the next kind of dungeon can be got ready while this one is played. Its dice are its own.
const LAYING=new Map();
function layAhead(name,ms){ // → true once it is there
  if(TEXES[name])return true;
  let q=LAYING.get(name);if(!q)LAYING.set(name,q={it:layTextures(name),seed:1});
  const t=performance.now(),was=PX.seed;PX.seed=q.seed;let r;
  do r=q.it.next();while(!r.done&&performance.now()-t<ms);
  q.seed=PX.seed;PX.seed=was;if(!r.done)return false;
  TEXES[name]=r.value;LAYING.delete(name);return true;
}
function buildTextures(name){layAhead(name,Infinity);return TEXES[name];}
function sculptStud(bc){const P=new Brush(16,16,8,8,3);P.part(box(-7.4,-7.4,14.8,14.8,1.6),bc[1],{vol:2});P.part(poly([[0,-5.4],[5.4,0],[0,5.4],[-5.4,0]]),bc[3],{vol:1.4});P.part(oval(0,0,1.8),light(bc[3],.3),{vol:.8});return P.c;}
function veined(c,N,F,U){ // marble: pale veins, every other square darker, a thread of inlay between them
  const g=c.getContext('2d'),im=g.getImageData(0,0,N,N),D=im.data,gold=[150,118,74];
  for(let y=0,i=0;y<N;y++)for(let x=0;x<N;x++,i++){
    const s=F.id[i],od=((s/TT|0)+s)&1,u=x*U,v=y*U,w=NOISE.s(u*.61538+s*37,v*.61538)*46,a=Math.abs(NOISE.s(u*1.2308+w+s*19,v*1.2308+w*.6)-.5),b2=Math.abs(NOISE.s(u*2.4615+s*7,v*2.4615+w)-.5),j=i*4;
    const vn=clamp01(1-a/.018)*.42+clamp01(1-b2/.012)*.16,k=od?.62:1.22,e=F.e[i],rim=e>2.4&&e<3.5?.55:0;
    D[j]=D[j]*k+vn*92;D[j+1]=D[j+1]*k+vn*82;D[j+2]=D[j+2]*k*(od?1:.98)+vn*112;
    if(rim){D[j]+=(gold[0]-D[j])*rim;D[j+1]+=(gold[1]-D[j+1])*rim;D[j+2]+=(gold[2]-D[j+2])*rim;}
  }
  g.putImageData(im,0,0);
}
function streaks(g,k,p){ // what runs down a wall over the years
  const run=(n,col,l0,l1,a,y0=14)=>{for(let i=0;i<n;i++){const X=PX.rnd()*TS*TT,w=1.2+PX.rnd()*4,l=l0+PX.rnd()*(l1-l0),f=g.createLinearGradient(0,y0,0,y0+l);f.addColorStop(0,rgba(col,a));f.addColorStop(.6,rgba(col,a*.6));f.addColorStop(1,rgba(col,0));g.fillStyle=f;for(const o of[0,-TS*TT,TS*TT]){g.beginPath();g.moveTo(X-w+o,y0);g.quadraticCurveTo(X-w*.4+o,y0+l*.6,X+o,y0+l);g.quadraticCurveTo(X+w*.5+o,y0+l*.5,X+w+o,y0);g.fill();}}};
  if(k==='slab'){run(26,'#0a0910',20,70,.34);run(9,'#8a8a86',10,34,.16);}
  else if(k==='cobble'){run(40,'#0a130c',20,70,.4);run(46,'#3f6a2c',10,44,.5,0);run(30,'#6f9a3c',4,20,.4,0);}
  else if(k==='basalt'){run(30,'#050203',20,80,.5);run(12,'#7a3a22',10,40,.2);}
  else{run(20,'#05030a',20,80,.42);run(14,'#7d6f9c',14,50,.12);}
}
