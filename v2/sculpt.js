"use strict";
// ═══════════════════════════════════════════════════════════════
//  SCULPT — a second brush: shapes are modelled in relief, then lit.
//  Every part leaves colour, slope and material behind; one pass of light turns
//  them into paint, and into four spare layers of torchlight (left, right, behind,
//  before) that the game can add on the side of a figure a flame is really on.
//  Units as in paint.js. Nothing here touches the seeded dungeon dice.
// ═══════════════════════════════════════════════════════════════
// material: k shine, p tightness of the shine, m metal, w softness of the shadow edge, n tooth of the surface
const MAT={
  cloth:{k:.03,p:6,m:0,w:.34,n:.5},wool:{k:0,p:4,m:0,w:.4,n:.95},skin:{k:.13,p:12,m:0,w:.42,n:.2,s:1},hide:{k:.17,p:11,m:0,w:.36,n:.45,s:.6},
  leather:{k:.22,p:15,m:0,w:.22,n:.55},steel:{k:.75,p:44,m:1,w:.2,n:.26},iron:{k:.36,p:18,m:.72,w:.22,n:.75},gold:{k:.6,p:28,m:.85,w:.2,n:.3},
  bone:{k:.12,p:14,m:0,w:.28,n:.5},hair:{k:.24,p:20,m:0,w:.3,n:.25},wood:{k:.1,p:12,m:0,w:.25,n:.6},wet:{k:.9,p:60,m:0,w:.3,n:0},
};
const MATS=Object.values(MAT);MATS.forEach((m,i)=>m.i=i);

// shapes carry their own bounds so each part only visits the pixels it covers
const S_={
  of(p,pts,w=0){let a=1e9,b=1e9,c=-1e9,d=-1e9;for(const q of pts){a=Math.min(a,q[0]);b=Math.min(b,q[1]);c=Math.max(c,q[0]);d=Math.max(d,q[1]);}return {p,b:[a-w,b-w,c+w,d+w],w:0};},
  blob:(...pts)=>S_.of(curve(pts),pts),
  poly:(...pts)=>S_.of(poly(pts),pts),
  oval:(x,y,a,b=a,r=0)=>{const m=Math.max(a,b);return S_.of(oval(x,y,a,b,r),r?[[x-m,y-m],[x+m,y+m]]:[[x-a,y-b],[x+a,y+b]]);},
  box:(x,y,w,h,r=1)=>S_.of(box(x,y,w,h,r),[[x,y],[x+w,y+h]]),
  limb:(...j)=>{const w=Math.max(...j.map(q=>q[2]));return S_.of(limb(j),j,w*1.6);},
  tube:(w,...pts)=>{const s=S_.of(curve(pts,false),pts,w);s.w=w;return s;},
};

class Sculpt{
  constructor(w,h,ox,oy,s){
    this.w=w;this.h=h;this.ox=ox;this.oy=oy;this.s=s;this.W=Math.ceil(w*s);this.H=Math.ceil(h*s);
    const n=this.W*this.H,F=()=>new Float32Array(n);
    this.A=F();this.R=F();this.G=F();this.B=F();this.X=F();this.Y=F();this.O=F();this.M=new Uint8Array(n);
    this.c=newCanvas(this.W,this.H);this.x=this.c.getContext('2d',{willReadFrequently:true});
    this.x.scale(s,s);this.x.translate(ox,oy);this.x.lineJoin='round';this.x.lineCap='round';this.x.fillStyle='#fff';this.x.strokeStyle='#fff';
    this.glows=[];this.zoom=1;this.cuts=null;this.db=[1e9,1e9,-1,-1];
  }
  at(x,y,rot,sc,fn){const c=this.x,o=this.zoom;c.save();c.translate(x,y);if(rot)c.rotate(rot);if(sc!==1){if(Array.isArray(sc)){c.scale(sc[0],sc[1]);this.zoom*=Math.sqrt(Math.abs(sc[0]*sc[1]));}else{c.scale(sc,sc);this.zoom*=Math.abs(sc);}}fn();this.zoom=o;c.restore();}
  // work in a bone's own space: joint a at the origin, joint b straight down
  bone(a,b,fn,flip=1){const dx=b[0]-a[0],dy=b[1]-a[1];this.at(a[0],a[1],Math.atan2(dy,dx)-Math.PI/2,flip===1?1:[flip,1],()=>fn(Math.hypot(dx,dy)));}
  within(sh,fn){const c=this.x;c.save();c.clip(sh.p);fn();c.restore();}
  // coverage of a shape over a padded box, optionally softened; {m,x,y,w,h}
  mask(sh,pad=0){
    const t=this.x.getTransform(),b=sh.b;let a=1e9,c=1e9,d=-1e9,e=-1e9;
    for(const [x,y] of[[b[0],b[1]],[b[2],b[1]],[b[0],b[3]],[b[2],b[3]]]){const X=t.a*x+t.c*y+t.e,Y=t.b*x+t.d*y+t.f;a=Math.min(a,X);c=Math.min(c,Y);d=Math.max(d,X);e=Math.max(e,Y);}
    pad=Math.ceil(pad)+2;const x0=Math.max(0,Math.floor(a)-pad),y0=Math.max(0,Math.floor(c)-pad),x1=Math.min(this.W,Math.ceil(d)+pad),y1=Math.min(this.H,Math.ceil(e)+pad),w=x1-x0,h=y1-y0;
    if(w<1||h<1)return null;
    const q=this.db;if(x0<q[0])q[0]=x0;if(y0<q[1])q[1]=y0;if(x1>q[2])q[2]=x1;if(y1>q[3])q[3]=y1;
    const g=this.x;if(sh.w){g.lineWidth=sh.w;g.stroke(sh.p);}else g.fill(sh.p);
    const D=g.getImageData(x0,y0,w,h).data,m=new Float32Array(w*h);for(let i=0;i<m.length;i++)m[i]=D[i*4+3]/255;
    g.save();g.setTransform(1,0,0,1,0,0);g.clearRect(x0,y0,w,h);g.restore();
    return {m,x:x0,y:y0,w,h};
  }
  // a modelled part. o: r roundness, sh shadow it drops, c2 colour at its lower end, flat [sx,sy] a tilted facet, edge ink, bulge, a
  part(sh,col,mat,o={}){
    const S=this.s*this.zoom,r=Math.max(.7,(o.r===undefined?2.4:o.r)*S),sd=(o.sh===undefined?1.5:o.sh)*S;
    const q=this.mask(sh,sd*2);if(!q)return;
    const {m,x:x0,y:y0,w,h}=q,W=this.W,{A,R,G,B,X,Y,O,M}=this,id=mat.i;
    // what lies beneath falls into shade, down and to the right
    if(sd>.6){const f=softBlur(m,w,h,sd*.62),dx=Math.round(sd*.42),dy=Math.round(sd*.6),k=o.sk===undefined?.66:o.sk;let FS=null;if(o.fade){const t=this.x.getTransform(),f=o.fade,ax=t.a*f[0]+t.c*f[1]+t.e,ay=t.b*f[0]+t.d*f[1]+t.f,bx=t.a*f[2]+t.c*f[3]+t.e-ax,by=t.b*f[2]+t.d*f[3]+t.f-ay,l=bx*bx+by*by||1;FS=(x,y)=>sstep(0,1,((x+x0-ax)*bx+(y+y0-ay)*by)/l);}
      for(let y=0;y<h;y++)for(let x=0;x<w;x++){const u=x-dx,v=y-dy;if(u<0||v<0)continue;const a=f[v*w+u];if(a<.01)continue;const i=(y+y0)*W+x+x0;if(A[i]>.02)O[i]*=1-k*a*(1-m[y*w+x])*(FS?FS(x,y):1);}}
    // a dome over the shape
    const e=softBlur(m,w,h,r*.55),H=new Float32Array(w*h);
    for(let i=0;i<H.length;i++){let d=(e[i]-.5)*2;d=d<0?0:d>1?1:d;H[i]=Math.sqrt(d*(2-d));}
    const [cr,cg,cb]=hexRGB(col),c2=o.c2?hexRGB(o.c2):null,ed=o.edge===undefined?.5:o.edge,bu=(o.bulge===undefined?1:o.bulge)*r;
    let fx=0,fy=0;if(o.flat){const t=this.x.getTransform(),z=Math.hypot(t.a,t.b)||1;fx=(t.a*o.flat[0]+t.c*o.flat[1])/z;fy=(t.b*o.flat[0]+t.d*o.flat[1])/z;}
    let gx=0,gy=1,g0=0,g1=1;if(c2){const t=this.x.getTransform(),ln=o.along||[sh.b[0],sh.b[1],sh.b[0],sh.b[3]],p=(a,b)=>[t.a*a+t.c*b+t.e,t.b*a+t.d*b+t.f],a=p(ln[0],ln[1]),b=p(ln[2],ln[3]);gx=b[0]-a[0];gy=b[1]-a[1];const l=gx*gx+gy*gy||1;gx/=l;gy/=l;g0=a[0]*gx+a[1]*gy;g1=1;}
    const al=o.a===undefined?1:o.a;let F=null;if(o.fade){const t=this.x.getTransform(),f=o.fade,ax=t.a*f[0]+t.c*f[1]+t.e,ay=t.b*f[0]+t.d*f[1]+t.f,bx=t.a*f[2]+t.c*f[3]+t.e-ax,by=t.b*f[2]+t.d*f[3]+t.f-ay,l=bx*bx+by*by||1;F=(x,y)=>sstep(0,1,((x+x0-ax)*bx+(y+y0-ay)*by)/l);} // melts into what is under it
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){
      const j=y*w+x;let a=m[j]*al;if(a<.004)continue;if(F){a*=F(x,y);if(a<.004)continue;}
      const i=(y+y0)*W+x+x0,xa=x?H[j-1]:0,xb=x<w-1?H[j+1]:0,ya=y?H[j-w]:0,yb=y<h-1?H[j+w]:0;
      let sx=(xa-xb)*.5*bu+fx,sy=(ya-yb)*.5*bu+fy;const l=Math.hypot(sx,sy);if(l>1.9){sx*=1.9/l;sy*=1.9/l;}
      let kr=cr,kg=cg,kb=cb;if(c2){let t=((x+x0)*gx+(y+y0)*gy-g0)/g1;t=t<0?0:t>1?1:t;kr+=(c2[0]-cr)*t;kg+=(c2[1]-cg)*t;kb+=(c2[2]-cb)*t;}
      const oc=1-(ed*Math.pow(1-H[j],3)+(ed>.05?.4*Math.max(0,1-H[j]*2):0))*(F?F(x,y):1);
      const b=1-a;R[i]=R[i]*b+kr*a;G[i]=G[i]*b+kg*a;B[i]=B[i]*b+kb*a;X[i]=X[i]*b+sx*a;Y[i]=Y[i]*b+sy*a;O[i]=A[i]>.02?O[i]*b+oc*a:oc;A[i]=A[i]+(1-A[i])*a;if(a>.45)M[i]=id;
    }
  }
  // cut a groove along a line (d>0) or raise a ridge (d<0)
  carve(sh,d=.5,o={}){
    const S=this.s*this.zoom,wd=(sh.w||1)*S,q=this.mask(sh,wd);if(!q)return;
    const {x:x0,y:y0,w,h}=q,m=softBlur(q.m,w,h,Math.max(.55,wd*.3)),W=this.W,k=d*S,ao=o.ao===undefined?(d>0?.6:0):o.ao,li=d<0?(o.li||0):0;
    for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){const j=y*w+x,i=(y+y0)*W+x+x0;if(this.A[i]<.05)continue;const v=m[j];if(v<.004)continue;
      this.X[i]+=(m[j+1]-m[j-1])*.5*k;this.Y[i]+=(m[j+w]-m[j-w])*.5*k;this.O[i]*=1-ao*v;if(li){this.R[i]*=1+li*v;this.G[i]*=1+li*v;this.B[i]*=1+li*v;}}
  }
  // stain what is already there; soft in units
  tint(sh,col,a=.5,soft=0,mat){
    const S=this.s*this.zoom,q=this.mask(sh,soft*S*2);if(!q)return;
    const {x:x0,y:y0,w,h}=q,m=soft?softBlur(q.m,w,h,soft*S*.6):q.m,W=this.W,[r,g,b]=hexRGB(col);
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){const v=m[y*w+x]*a;if(v<.004)continue;const i=(y+y0)*W+x+x0;if(this.A[i]<.05)continue;
      this.R[i]+=(r-this.R[i])*v;this.G[i]+=(g-this.G[i])*v;this.B[i]+=(b-this.B[i])*v;if(mat&&v>.45)this.M[i]=mat.i;}
  }
  // darken only, for hollows
  hollow(sh,a=.6,soft=1){
    const S=this.s*this.zoom,q=this.mask(sh,soft*S*2);if(!q)return;const {x:x0,y:y0,w,h}=q,m=softBlur(q.m,w,h,Math.max(.5,soft*S*.6)),W=this.W;
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){const v=m[y*w+x]*a;if(v>.004)this.O[(y+y0)*W+x+x0]*=1-v;}
  }
  glow(x,y,r,col,a=1,o={}){const m=this.x.getTransform(),X=(m.a*x+m.c*y+m.e)/this.s-this.ox,Y=(m.b*x+m.d*y+m.f)/this.s-this.oy;this.glows.push({x:X,y:Y,r:r*this.zoom,col,a,...o});}

  // ── LAYERS ── a moving part, painted at rest and lifted off the board with its own colour, slope and glows
  on(name,f,fn,o={}){if(this.queue)this.queue.push([name,f,fn,o]);else this.lay(name,f,fn,o);}
  lay(name,f,fn,o){
    this.laid=(this.laid||0)+1;PX.reseed(this.seed+(this.grain?this.laid-1:this.cuts?this.cuts.length:0)*977); // on a smaller board, parts out of the picture still count
    this.at(f[0],f[1],f[2]||0,o.sc||1,fn);if(!this.cuts)return;
    let [a,b,c,d]=this.db;const {A,W}=this;
    // tighten to what was really painted
    let x0=1e9,y0=1e9,x1=-1,y1=-1;for(let y=b;y<d;y++)for(let x=a;x<c;x++)if(A[y*W+x]>.02){if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y;}
    if(x1>=0){const w=x1-x0+1,h=y1-y0+1,L={name,f0:[f[0],f[1],f[2]||0],x:x0,y:y0,w,h,o,glows:this.glows};
      for(const k of['A','R','G','B','X','Y','O','M']){const S=this[k],D=new S.constructor(w*h);for(let y=0;y<h;y++)D.set(S.subarray((y+y0)*W+x0,(y+y0)*W+x0+w),y*w);L[k]=D;}
      this.cuts.push(L);}
    if(c>a)for(const k of['A','R','G','B','X','Y','O','M'])for(let y=b;y<d;y++)this[k].fill(0,y*W+a,y*W+c);
    this.glows=[];this.db=[1e9,1e9,-1,-1];
  }
  // light every layer as part of the one figure they make together
  outline(o={}){
    const {W,H,s}=this,al=new Float32Array(W*H);
    for(const c of this.cuts)for(let y=0;y<c.h;y++)for(let x=0,i=(y+c.y)*W+c.x,j=y*c.w;x<c.w;x++,i++,j++)al[i]+=(1-al[i])*c.A[j];
    return softBlur(al,W,H,(o.round||5)*s*.7);
  }
  light(C,form,o){
    const [N0,N1]=this.grain||[0,0]; // where this board lies on the whole figure's, so the grain falls in the same places
    const {W,H,s}=this,{A,R,G,B,X,Y,O,M,w,h}=C,k=Math.max(1,Math.round(s*1.6)),fs=o.form===undefined?1.7:o.form,co=C.o,fire=o.fire||[255,176,96];
    const out=new ImageData(w,h),d=out.data,lit=[0,1,2,3].map(()=>new ImageData(w,h)),[LE,LW,LN,LF]=lit.map(i=>i.data);
    const base=this.oy*s,top=base-(o.h||66)*s,foot=o.foot===undefined?.24:o.foot,ex=(o.expose||1.17)*(co.expose||1),gs=1.9/s;
    const LX=-.52,LY=-.62,LZ=.59,hx=-.29,hy=-.35,hz=.89,rim=hexRGB(o.rim||'#86a9d6'),ra=o.rimA===undefined?.95:o.rimA;
    for(let y=0;y<h;y++){
      const gy=y+C.y,fy=ex*(1-foot*Math.max(0,Math.min(1,(gy-top)/(base-top)))**1.8);
      for(let x=0;x<w;x++){
        const i=y*w+x,a=A[i];if(a<.01)continue;const gx=x+C.x,I=gy*W+gx;
        const m=MATS[M[i]],u=(gx+N0)*gs,v=(gy+N1)*gs,g1=NOISE.at((u+v)*2.3,(v-u)*.42)-.5,g2=NOISE.at(u*1.2+31,v*1.2)-.5,g3=NOISE.at(u*3.1+90,v*3.1+17)-.5;
        const xa=gx>=k?form[I-k]:0,xb=gx+k<W?form[I+k]:0,ya=gy>=k?form[I-k*W]:0,yb=gy+k<H?form[I+k*W]:0;
        const nz0=NOISE.at(u*3.1+93,v*3.1+17)-NOISE.at(u*3.1+87,v*3.1+17),nz1=NOISE.at(u*3.1+90,v*3.1+20)-NOISE.at(u*3.1+90,v*3.1+14);
        const sx=X[i]+(xa-xb)*fs+nz0*m.n*.34,sy=Y[i]+(ya-yb)*fs+nz1*m.n*.34;
        const q=1/Math.sqrt(sx*sx+sy*sy+1),nx=sx*q,ny=sy*q,nz=q,oc=O[i];
        const wr=m.w,df=Math.max(0,(nx*LX+ny*LY+nz*LZ+wr)/(1+wr)),amb=.6+.4*Math.max(0,-ny)-.18*Math.max(0,ny);
        const sp=m.k?Math.pow(Math.max(0,nx*hx+ny*hy+nz*hz),m.p)*m.k:0;
        const fr=(1-nz)*(1-nz),back=Math.max(0,nx*.86-ny*.34+.04),out1=1-form[I],rm=fr*back*ra*2.4*(.35+.65*oc)*Math.min(1,out1*out1*5);
        const tooth=1+(g1*1.2+g2)*.36+g3*m.n*.26;
        const sh=oc*fy,kd=sh*(.35+.65*oc);
        let lr=.25*amb*sh+.92*df*kd,lg=.245*amb*sh+.84*df*kd,lb=.36*amb*sh+.73*df*kd;
        if(m.s){const t=Math.exp(-((df-.36)*(df-.36))*26)*.13*m.s*sh;lr+=t*1.25;lg+=t*.16;}
        if(m.e){lr+=m.e*(1-lr);lg+=m.e*(1-lg);lb+=m.e*(1-lb);}
        let r=R[i],g=G[i],b=B[i];
        if(m.m){ // polished metal mirrors the hall: pale vault above, a dark band, warm floor below
          let up=-2*nz*ny-nx*nz*.55+(g1+g2)*.3;
          const e=up>.1?.4+.66*sstep(.1,1,up):up>-.25?.16+.24*sstep(-.25,.1,up):.16+.24*sstep(-.25,-1,up);
          const z=m.m*(.35+.65*oc),f=e*fy*1.08*(.4+.6*oc);
          lr=lr*(1-z)+z*f*(up<-.22?1.16:1);lg=lg*(1-z)+z*f;lb=lb*(1-z)+z*f*(up<-.22?.82:1.05);
        }
        r*=tooth;g*=tooth;b*=tooth;
        const L=(r*.3+g*.59+b*.11),deep=Math.max(0,.42-df)*.2;r+=(L-r)*deep;g+=(L-g)*deep;b+=(L*1.1-b)*deep;
        const S1=sp*255*sh*(.4+.6*df),mc=m.m*.75,j=i*4;
        d[j]=r*lr+S1*(1-mc+mc*r/255)+rim[0]*rm;d[j+1]=g*lg+S1*(1-mc+mc*g/255)*.95+rim[1]*rm;d[j+2]=b*lb+S1*(1-mc+mc*b/255)*.86+rim[2]*rm;d[j+3]=a*255;
        // torchlight layers: colour already warmed by the flame, strength in the alpha
        const kr=(r+26+m.k*70)/255*fire[0],kg=(g+20+m.k*60)/255*fire[1],kb=(b+14+m.k*50)/255*fire[2],oq=(.3+.7*oc)*a,z=Math.max(kr,kg,kb,1);
        const put=(D,v)=>{if(v<=.01)return;v=v>1?1:v;D[j]=kr/z*255;D[j+1]=kg/z*255;D[j+2]=kb/z*255;D[j+3]=Math.min(255,v*z);};
        const e1=Math.max(0,nx-.12),w1=Math.max(0,-nx-.12),n1=Math.max(0,-ny-.22),shn=m.k*.9,f1=Math.max(0,nz*.72+ny*.5-.3);
        put(LE,(e1*1.15+e1**4*shn*2)*oq);put(LW,(w1*1.15+w1**4*shn*2)*oq);put(LN,(n1*1.1+n1**3*shn*2)*oq);
        put(LF,(f1*.75+f1**6*shn*2)*oq*(1-.35*Math.max(0,1-(gy-top)/(base-top))));
      }
    }
    // soft ink around the part, lighter where a joint has to look like one limb
    const m=Math.ceil(3*s),CW=w+2*m+1&~1,CH=h+2*m+1&~1,raw=im=>{const c=newCanvas(w,h);c.getContext('2d').putImageData(im,0,0);return c;},body=raw(out),c=newCanvas(CW,CH),x=c.getContext('2d'),ink=co.ink===undefined?.95:co.ink;
    if(ink>0){x.shadowColor=`rgba(5,2,9,${ink})`;x.shadowBlur=1.25*s;x.drawImage(body,m,m);x.drawImage(body,m,m);x.shadowBlur=0;x.shadowColor='transparent';}
    x.drawImage(body,m,m);
    const left=(C.x-m)/s-this.ox,upp=(C.y-m)/s-this.oy;
    // light spilling from a gem or an eye falls only on what is painted; the air around it glows in the world
    const lamps=C.glows.filter(g=>!g.halo);
    if(lamps.length){const c2=newCanvas(CW,CH),y=c2.getContext('2d');y.scale(s,s);y.translate(-left,-upp);y.globalCompositeOperation='lighter';
      for(const g of lamps){const f=y.createRadialGradient(g.x,g.y,0,g.x,g.y,g.r);f.addColorStop(0,rgba(g.col,g.a*.6));f.addColorStop(1,rgba(g.col,0));y.fillStyle=f;y.fillRect(g.x-g.r,g.y-g.r,g.r*2,g.r*2);if(g.core){y.fillStyle=light(g.col,.7);y.beginPath();y.arc(g.x,g.y,g.core,0,7);y.fill();}}
      y.setTransform(1,0,0,1,0,0);y.globalCompositeOperation='destination-in';y.drawImage(body,m,m);x.save();x.globalCompositeOperation='lighter';x.drawImage(c2,0,0);x.restore();}
    const half=im=>{const o=newCanvas(CW/2,CH/2),x=o.getContext('2d');x.imageSmoothingQuality='high';x.drawImage(raw(im),m/2,m/2,w/2,h/2);return o;};
    return {name:C.name,f0:C.f0,o:co,c,lit:lit.map(half),x:left,y:upp,w:CW/s,h:CH/s,glows:C.glows};
  }
}
// two quick box passes, close enough to a gaussian of the given radius
function softBlur(src,w,h,r){
  if(r<.45)return src;
  if(r<1.3){const k=Math.min(.25,r*.22);return triBlur(src,w,h,k);}
  const f=Math.max(1,Math.round(r));return boxBlur(boxBlur(src,w,h,f),w,h,Math.max(1,Math.round(r*.62)));
}
// a three-tap pass each way, for the finest softening
function triBlur(a,w,h,k){
  const t=new Float32Array(w*h),o=new Float32Array(w*h),c=1-2*k;
  for(let y=0,i=0;y<h;y++)for(let x=0;x<w;x++,i++)t[i]=a[i]*c+((x?a[i-1]:0)+(x<w-1?a[i+1]:0))*k;
  for(let y=0,i=0;y<h;y++)for(let x=0;x<w;x++,i++)o[i]=t[i]*c+((y?t[i-w]:0)+(y<h-1?t[i+w]:0))*k;
  return o;
}
