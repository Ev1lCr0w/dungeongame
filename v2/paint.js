"use strict";
// ═══════════════════════════════════════════════════════════════
//  PAINT — the brush toolkit everything in v2 is drawn with.
//  Art is painted once onto an offscreen canvas, then reused.
//  Light always falls from the upper left; a cool rim catches the right edge.
// ═══════════════════════════════════════════════════════════════
const PX={
  seed:1,
  rnd(){PX.seed=(PX.seed*16807)%2147483647;return (PX.seed-1)/2147483646;}, // art-only RNG
  reseed(s){PX.seed=((Math.abs(s|0)*7919+13)%2147483646)+1;},
};
function hexRGB(h){const n=parseInt(h.slice(1),16);return [n>>16&255,n>>8&255,n&255];}
function rgba(h,a){const [r,g,b]=hexRGB(h);return `rgba(${r},${g},${b},${a})`;}
function mix(a,b,t){const A=hexRGB(a),B=hexRGB(b);
  return '#'+A.map((v,i)=>Math.max(0,Math.min(255,Math.round(v+(B[i]-v)*t))).toString(16).padStart(2,'0')).join('');}
const dark=(c,t=0.4)=>mix(c,'#0c0714',t),light=(c,t=0.35)=>mix(c,'#fff0d2',t);
function newCanvas(w,h){const c=document.createElement('canvas');c.width=Math.max(1,Math.ceil(w));c.height=Math.max(1,Math.ceil(h));return c;}

// smooth closed or open curve through points
function curve(pts,closed=true){
  const p=new Path2D(),n=pts.length;
  if(closed){
    const m=(a,b)=>[(a[0]+b[0])/2,(a[1]+b[1])/2];
    let s=m(pts[n-1],pts[0]);p.moveTo(s[0],s[1]);
    for(let i=0;i<n;i++){const e=m(pts[i],pts[(i+1)%n]);p.quadraticCurveTo(pts[i][0],pts[i][1],e[0],e[1]);}
    p.closePath();
  }else{
    p.moveTo(pts[0][0],pts[0][1]);
    for(let i=1;i<n-1;i++){const ex=(pts[i][0]+pts[i+1][0])/2,ey=(pts[i][1]+pts[i+1][1])/2;p.quadraticCurveTo(pts[i][0],pts[i][1],ex,ey);}
    p.lineTo(pts[n-1][0],pts[n-1][1]);
  }
  return p;
}
function poly(pts){const p=new Path2D();pts.forEach((q,i)=>i?p.lineTo(q[0],q[1]):p.moveTo(q[0],q[1]));p.closePath();return p;}
function oval(x,y,rx,ry=rx,rot=0){const p=new Path2D();p.ellipse(x,y,rx,ry,rot,0,Math.PI*2);return p;}
function box(x,y,w,h,r=1){const p=new Path2D();r=Math.min(r,w/2,h/2);
  p.moveTo(x+r,y);p.arcTo(x+w,y,x+w,y+h,r);p.arcTo(x+w,y+h,x,y+h,r);p.arcTo(x,y+h,x,y,r);p.arcTo(x,y,x+w,y,r);p.closePath();return p;}
// a tapered limb through joints: [x,y,halfWidth]…
function limb(j){
  const L=[],R=[];
  for(let i=0;i<j.length;i++){
    const a=j[Math.max(0,i-1)],b=j[Math.min(j.length-1,i+1)];
    const dx=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dx,dy)||1,nx=-dy/l,ny=dx/l,w=j[i][2];
    L.push([j[i][0]+nx*w,j[i][1]+ny*w]);R.push([j[i][0]-nx*w,j[i][1]-ny*w]);
  }
  const a=j[0],a1=j[1],z=j[j.length-1],y1=j[j.length-2];
  const cap=(e,f)=>{const dx=e[0]-f[0],dy=e[1]-f[1],l=Math.hypot(dx,dy)||1;return [e[0]+dx/l*e[2],e[1]+dy/l*e[2]];};
  return curve([cap(a,a1),...L,cap(z,y1),...R.reverse()]);
}

class Brush{
  // w,h in art units; ox,oy = where art (0,0) sits; s = pixels per unit
  constructor(w,h,ox,oy,s){
    this.w=w;this.h=h;this.ox=ox;this.oy=oy;this.s=s;
    this.c=newCanvas(w*s,h*s);this.x=this.c.getContext('2d',{willReadFrequently:true});
    this.x.scale(s,s);this.x.translate(ox,oy);this.x.lineJoin='round';this.x.lineCap='round';
    this.glows=[];this.zoom=1;
  }
  at(x,y,rot,sc,fn){const c=this.x;c.save();c.translate(x,y);if(rot)c.rotate(rot);
    let z=1;if(sc!==1){if(Array.isArray(sc)){c.scale(sc[0],sc[1]);z=Math.min(Math.abs(sc[0]),Math.abs(sc[1]));}else{c.scale(sc,sc);z=Math.abs(sc);}}
    const o=this.zoom;this.zoom*=z;fn();this.zoom=o;c.restore();}
  // the core stroke: a filled shape modelled with soft shadow and light
  part(path,col,o={}){
    const c=this.x,s=this.s*this.zoom,v=o.vol===undefined?3:o.vol;
    c.save();
    if(o.a!==undefined)c.globalAlpha=o.a;
    if(o.line!==0){c.strokeStyle=o.lineCol||rgba(dark(col,0.85),.55);c.lineWidth=(o.line||1)*.85;c.stroke(path);}
    if(o.g){const g=c.createLinearGradient(...o.g);g.addColorStop(0,o.c1||light(col,.18));g.addColorStop(1,o.c2||dark(col,.35));c.fillStyle=g;}
    else c.fillStyle=col;
    c.fill(path);
    if(v>0){
      c.clip(path);
      const inv=new Path2D();inv.rect(-400,-400,800,800);inv.addPath(path);
      // far-side shadow
      c.shadowColor=rgba(dark(col,0.78),o.sh===undefined?.95:o.sh);c.shadowBlur=v*2.1*s;c.shadowOffsetX=-v*.75*s;c.shadowOffsetY=-v*.85*s;
      c.fillStyle='#000';c.fill(inv,'evenodd');
      // near-side light
      c.shadowColor=rgba(o.hi||light(col,.5),o.li===undefined?.62:o.li);c.shadowBlur=v*.95*s;c.shadowOffsetX=v*.42*s;c.shadowOffsetY=v*.5*s;
      c.fill(inv,'evenodd');
    }
    c.restore();
  }
  // a plain accent stroke
  line(path,col,w=1,a=1){const c=this.x;c.save();c.globalAlpha=a;c.strokeStyle=col;c.lineWidth=w;c.stroke(path);c.restore();}
  fill(path,col,a=1){const c=this.x;c.save();c.globalAlpha=a;c.fillStyle=col;c.fill(path);c.restore();}
  within(path,fn){const c=this.x;c.save();c.clip(path);fn();c.restore();}
  soft(x,y,r,col,a=1){const c=this.x,g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,rgba(col,a));g.addColorStop(1,rgba(col,0));
    c.save();c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2);c.restore();}
  // a point that keeps shining in the dark (eyes, runes, embers); drawn again after lighting
  glow(x,y,r,col,a=1){
    const m=this.x.getTransform(),X=(m.a*x+m.c*y+m.e)/this.s-this.ox,Y=(m.b*x+m.d*y+m.f)/this.s-this.oy;
    this.glows.push({x:X,y:Y,r:r*this.zoom,col,a});
    if(this.x.globalAlpha===0)return;
    this.soft(x,y,r,col,a*.55);if(r<=7)this.fill(oval(x,y,r*.2),light(col,.75));
  }
  // a halo that is only drawn live, never baked into the paint
  halo(x,y,r,col,a){const n=this.glows.length;const c=this.x;c.save();c.globalAlpha=0;this.glow(x,y,r,col,a);c.restore();this.glows[n].halo=1;}
  // finishing pass: one light over the whole figure, brush grain, grounded feet, cool rim, inked edge
  finish(o={}){
    const W=this.c.width,H=this.c.height,x=this.x,s=this.s;
    const im=x.getImageData(0,0,W,H),d=im.data,n=W*H,al=new Uint8Array(n);
    for(let i=0;i<n;i++)al[i]=d[i*4+3];
    // the silhouette, blurred, stands in for the form's roundness
    const form=boxBlur(boxBlur(al,W,H,Math.max(1,Math.round((o.round||4.5)*s))),W,H,Math.max(1,Math.round((o.round||4.5)*s*.6)));
    const rim=hexRGB(o.rim||'#8fb4dc'),ra=o.rimA===undefined?.5:o.rimA,k=Math.max(1,Math.round(s*.9)),grain=o.grain===undefined?.34:o.grain;
    const foot=o.foot===undefined?.42:o.foot,baseY=this.oy*s,top=baseY-(o.h||60)*s,gs=1.9/s,fk=Math.max(1,Math.round(s*2.2)),fs=o.form===undefined?1.15:o.form;
    for(let y=0;y<H;y++){
      const f=1-foot*Math.max(0,Math.min(1,(y-top)/(baseY-top)))**1.7;
      for(let q=0;q<W;q++){
        const i=y*W+q,a=al[i];if(a<8)continue;
        const j=i*4;
        const u=q*gs,v=y*gs;
        // strokes drag along the diagonal; a second, coarser field mottles the pigment
        const g1=NOISE.at((u+v)*2.1,(v-u)*.36)-.5,g2=NOISE.at(u*1.1+31,v*1.1)-.5;
        const xa=Math.max(0,q-fk),xb=Math.min(W-1,q+fk),ya=Math.max(0,y-fk),yb=Math.min(H-1,y+fk);
        let L=((form[y*W+xb]-form[y*W+xa])*.9+(form[yb*W+q]-form[ya*W+q])*1.1)/255; // + faces the light
        L=Math.max(-.55,Math.min(.45,L*fs*1.6));
        const m=f*(1+(g1*1.2+g2)*grain)*(1+L)*.98;
        const e1=(q+k<W&&y-k>=0)?al[(y-k)*W+q+k]:0,e2=(q+k*2<W)?al[i+k*2]:0;
        const r=a>200?ra*(Math.max(0,1-e1/255)*.8+Math.max(0,1-e2/255)*.35):0;
        const lum=(d[j]*.3+d[j+1]*.59+d[j+2]*.11),shade=Math.max(0,1-m); // shadows drain colour and turn cool
        const tint=[1-shade*.16,1-shade*.1,1+shade*.12],warm=Math.max(0,L)*26;
        for(let c=0;c<3;c++){
          let vv=d[j+c]*.82+lum*.18;vv=vv*m*tint[c]+(c===0?warm:c===1?warm*.7:warm*.2);
          d[j+c]=Math.max(0,Math.min(255,vv*(1-r*.35)+rim[c]*r));
        }
      }
    }
    x.putImageData(im,0,0);
    if(o.ink!==0){ // soft ink bleed around the silhouette
      const c2=newCanvas(W,H),y2=c2.getContext('2d');y2.shadowColor='rgba(6,3,10,.95)';y2.shadowBlur=1.7*s;
      y2.drawImage(this.c,0,0);y2.drawImage(this.c,0,0);y2.shadowBlur=0;
      x.save();x.setTransform(1,0,0,1,0,0);x.clearRect(0,0,W,H);x.drawImage(c2,0,0);x.restore();
    }
    return this;
  }
}
function boxBlur(src,W,H,r){
  const t=new Float32Array(W*H),o=new Float32Array(W*H),k=1/(2*r+1),D=new Float64Array(W);
  for(let y=0;y<H;y++){let a=0;const w=y*W,e=Math.min(r,W-1);for(let x=0;x<=e;x++)a+=src[w+x];
    for(let x=0;x<W;x++){t[w+x]=a*k;a+=(x+r+1<W?src[w+x+r+1]:0)-(x-r>=0?src[w+x-r]:0);}}
  for(let y=0,e=Math.min(r,H-1);y<=e;y++)for(let x=0,w=y*W;x<W;x++)D[x]+=t[w+x]; // every column at once, row by row: memory is read in order
  for(let y=0;y<H;y++){const w=y*W,p=y+r+1<H?(y+r+1)*W:-1,q=y-r>=0?(y-r)*W:-1;
    for(let x=0;x<W;x++){const a=D[x];o[w+x]=a*k;D[x]=a+((p<0?0:t[p+x])-(q<0?0:t[q+x]));}}
  return o;
}

// tileable value noise, precomputed
const NOISE=(()=>{
  const N=256,a=new Float32Array(N*N);PX.reseed(77);
  let amp=1,tot=0;
  for(let f=8;f<=128;f*=2){
    const g=new Float32Array(f*f);for(let i=0;i<g.length;i++)g[i]=PX.rnd();
    for(let y=0;y<N;y++)for(let x=0;x<N;x++){
      const u=x/N*f,v=y/N*f,i=u|0,j=v|0,fx=u-i,fy=v-j,sx=fx*fx*(3-2*fx),sy=fy*fy*(3-2*fy),i1=(i+1)%f,j1=(j+1)%f;
      a[y*N+x]+=amp*((g[j*f+i]*(1-sx)+g[j*f+i1]*sx)*(1-sy)+(g[j1*f+i]*(1-sx)+g[j1*f+i1]*sx)*sy);
    }
    tot+=amp;amp*=.55;
  }
  let lo=9,hi=-9;for(const v of a){lo=Math.min(lo,v);hi=Math.max(hi,v);}
  for(let i=0;i<a.length;i++)a[i]=(a[i]-lo)/(hi-lo);
  return {N,a,at(x,y){return a[((y|0)&255)*N+((x|0)&255)];},
    // smooth sample; period 256 in both axes
    s(x,y){const i=Math.floor(x),j=Math.floor(y),fx=x-i,fy=y-j,q=(p,r)=>a[(r&255)*N+(p&255)];
      return (q(i,j)*(1-fx)+q(i+1,j)*fx)*(1-fy)+(q(i,j+1)*(1-fx)+q(i+1,j+1)*fx)*fy;}};
})();

// bake cache: key → {c, ox, oy, s, glows}
const BAKED=new Map();
let ART_SCALE=2; // pixels per world unit; follows the screen
function bake(key,w,h,ox,oy,paint,o={}){
  const s=o.s||ART_SCALE,k=key+'@'+s.toFixed(2);
  let b=BAKED.get(k);
  if(b){BAKED.delete(k);BAKED.set(k,b);return b;} // refresh: oldest entries are evicted first
  const P=new Brush(w,h,ox,oy,s);
  let hs=7;for(const ch of (o.seed||key))hs=(hs*31+ch.charCodeAt(0))|0;
  PX.reseed(hs);paint(P);
  if(!o.raw)P.finish(o);
  // copy to a plain canvas so the browser can keep it on the GPU
  const c=newCanvas(P.c.width,P.c.height);c.getContext('2d').drawImage(P.c,0,0);
  b={c,ox,oy,s,w,h,glows:P.glows};BAKED.set(k,b);
  if(BAKED.size>560)BAKED.delete(BAKED.keys().next().value);
  return b;
}
