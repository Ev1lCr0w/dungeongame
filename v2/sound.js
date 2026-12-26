// ═══════════════════════════════════════════════════════════════
//  SOUND: recordings, where they happen, in the room they happen in
//  Knows nothing about the game. SOUNDS (v2/sounds.js) lists the files.
//  Uses Math.random only: the seeded numbers belong to the dungeon.
// ═══════════════════════════════════════════════════════════════
const SND=(()=>{
  const LAP=3,VOICES=24;                             // seconds a loop overlaps itself; sounds at once
  const ROOMS={stone:[1.5,2600,.24],fungal:[1.0,1300,.17],ember:[1.9,1900,.26],sanctum:[3.4,2300,.34]}; // tail, brightness, how much
  const lvl={music:.5,fx:1,bed:.5};
  let ctx=null,out,roof,fxBus,wet,echo,musBus,duck,bedBus,base='v2/audio/',muted=false,live=0,room='',theme=null,home=null,bedOn=null;
  const bytes=new Map(),bufs=new Map(),last={},spot={},failed=new Set();
  const gain=(v,to)=>{const g=ctx.createGain();g.gain.value=v;g.connect(to);return g;};
  const glide=(p,v,t=.05)=>{const n=ctx.currentTime;p.cancelScheduledValues(n);p.setValueAtTime(p.value,n);p.setTargetAtTime(v,n,t);};

  // fetched once; a file that will not come is remembered, and simply does not sound
  function fetched(f){
    if(!bytes.has(f))bytes.set(f,fetch(base+f+'.mp3').then(r=>{if(!r.ok)throw Error(r.status);return r.arrayBuffer();}).catch(()=>{failed.add(f);bytes.delete(f);return null;}));
    return bytes.get(f);
  }
  function decoded(f){
    if(!ctx)return Promise.resolve(null);
    if(!bufs.has(f)){
      const p=fetched(f).then(b=>b&&new Promise((ok,no)=>{const q=ctx.decodeAudioData(b.slice(0),ok,no);if(q&&q.catch)q.catch(no);})).catch(()=>{failed.add(f);return null;})
        .then(b=>{p.buf=b;if(!b)bufs.delete(f);return b;});
      bufs.set(f,p);
    }
    return bufs.get(f);
  }
  const SOON=/^(click|step|door|hero-.-hurt|rat|bat|goblin|swing|blade|miss|gold|page|alarm)/;                       // what the first minute needs
  const files=()=>Object.entries(SOUNDS.fx).flatMap(([id,n])=>Array.from({length:n},(_,i)=>id+'-'+i)).sort((a,b)=>SOON.test(b)-SOON.test(a));
  async function loadAll(){const q=files();await Promise.all(Array.from({length:6},async()=>{while(q.length)await decoded(q.shift());}));}

  function impulse([secs,bright]){
    const n=Math.floor(ctx.sampleRate*secs),b=ctx.createBuffer(2,n,ctx.sampleRate);
    for(let c=0;c<2;c++){const d=b.getChannelData(c);let y=0;
      for(let i=0;i<n;i++){const t=i/n,k=1-Math.exp(-6.283*bright*(1-.75*t)/ctx.sampleRate);y+=k*(Math.random()*2-1-y);d[i]=y*Math.pow(1-t,2.6);}
      for(let j=1;j<6;j++)d[Math.floor(ctx.sampleRate*(.011*j+.004*Math.random()))]+=.5/j;}
    return b;
  }
  function start(){
    if(ctx){if(ctx.state!=='running'&&ctx.state!=='closed')ctx.resume().catch(()=>{});return true;}
    const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return false;
    try{ctx=new AC();}catch(e){ctx=null;return false;}
    const lim=ctx.createDynamicsCompressor();lim.threshold.value=-9;lim.knee.value=6;lim.ratio.value=14;lim.attack.value=.002;lim.release.value=.18;
    roof=ctx.createWaveShaper();const c=new Float32Array(1025);for(let i=0;i<1025;i++){const x=i/512-1,a=Math.abs(x);c[i]=Math.sign(x)*(a<.7?a:.7+.25*Math.tanh((a-.7)/.25));}
    roof.curve=c;lim.connect(roof);roof.connect(ctx.destination);   // whatever gets past the limiter stops here
    out=gain(muted?0:1,lim);fxBus=gain(lvl.fx,out);duck=gain(1,out);musBus=gain(lvl.music,duck);bedBus=gain(lvl.bed,out);
    echo=ctx.createConvolver();wet=gain(.2,fxBus);echo.connect(wet);
    const r=room||'stone';room='';setRoom(r);
    if(ctx.state!=='running')ctx.resume().catch(()=>{});
    loadAll();
    if(theme){const t=theme.id;theme=null;music(t);}
    if(bedOn){const b=bedOn.id;bedOn=null;bed(b);}
    return true;
  }
  function setRoom(r){if(!ROOMS[r]||r===room)return;room=r;if(!ctx)return;echo.buffer=impulse(ROOMS[r]);glide(wet.gain,ROOMS[r][2],.2);}

  // pan −1…1, far 0…1. False means it could not sound, so the caller may use something else.
  function play(id,{pan=0,far=0,vol=1,rate=1,wait=0}={}){
    const n=SOUNDS.fx[id];if(!n||!ctx)return false;if(muted)return true;
    const ready=[];for(let i=0;i<n;i++){const p=bufs.get(id+'-'+i);if(p&&p.buf)ready.push(i);}
    if(!ready.length)return false;
    if(live>=VOICES)return true;
    const fresh=ready.filter(i=>i!==last[id]),pickOf=fresh.length?fresh:ready,i=pickOf[Math.floor(Math.random()*pickOf.length)];last[id]=i;
    const t=ctx.currentTime+wait,s=ctx.createBufferSource(),g=ctx.createGain();
    far=Math.max(0,Math.min(1,far));s.buffer=bufs.get(id+'-'+i).buf;s.playbackRate.value=rate*(.955+Math.random()*.09);
    g.gain.value=vol*(1-.72*far)*(.9+Math.random()*.2);
    let end=s;if(far>.05){const f=ctx.createBiquadFilter();f.type='lowpass';f.frequency.value=14000*Math.pow(.1,far);s.connect(f);end=f;}
    end.connect(g);let o=g;
    if(pan&&ctx.createStereoPanner){o=ctx.createStereoPanner();o.pan.value=Math.max(-.85,Math.min(.85,pan));g.connect(o);}
    o.connect(fxBus);const send=ctx.createGain();send.gain.value=.5+far;o.connect(send);send.connect(echo);
    live++;s.onended=()=>{live--;o.disconnect();send.disconnect();};s.start(t);
    if(vol*(1-far)>.5&&!/^(step|click|page|gold|pickup|equip|refuse|dice)/.test(id)){const d=duck.gain,at=ctx.currentTime+wait;d.cancelScheduledValues(at);d.setTargetAtTime(.55,at,.02);d.setTargetAtTime(1,at+.3,.35);}
    return true;
  }

  // a loop plays over its own tail, so a cut in the recording is never heard
  function looper(file,bus,from,fade){
    const L={file,at:from,stopped:false,parts:[],g:gain(0,bus)};
    const lap=(b,off,first)=>{
      if(L.stopped)return;
      if(!first&&L.next-ctx.currentTime>LAP){L.timer=setTimeout(()=>lap(b,0,false),2000);return;}   // the page was asleep: the clock out there ran on
      const t=Math.max(ctx.currentTime,L.next||0),s=ctx.createBufferSource(),g=ctx.createGain(),len=b.duration-off;
      s.buffer=b;s.connect(g);g.connect(L.g);
      g.gain.setValueAtTime(first?1:0,t);if(!first)g.gain.linearRampToValueAtTime(1,t+LAP);
      g.gain.setValueAtTime(1,t+Math.max(len-LAP,first?0:LAP));g.gain.linearRampToValueAtTime(0,t+len);
      s.start(t,off);L.t0=t-off;L.len=b.duration;L.next=t+len-LAP;L.parts.push(s);s.onended=()=>{L.parts=L.parts.filter(q=>q!==s);g.disconnect();};
      L.timer=setTimeout(()=>lap(b,0,false),Math.max(0,(L.next-ctx.currentTime-1)*1000));
    };
    decoded(file).then(b=>{if(!b||L.stopped)return;L.g.gain.setValueAtTime(0,ctx.currentTime);L.g.gain.linearRampToValueAtTime(1,ctx.currentTime+fade);L.playing=true;lap(b,from<b.duration-LAP*3?from:0,true);});
    L.stop=f=>{
      if(L.stopped)return 0;L.stopped=true;clearTimeout(L.timer);if(!L.playing){L.g.disconnect();return L.at;}
      const n=ctx.currentTime,p=L.g.gain;p.cancelScheduledValues(n);p.setValueAtTime(p.value,n);p.linearRampToValueAtTime(0,n+f);L.parts.forEach(s=>{try{s.stop(n+f+.05);}catch(e){}});
      setTimeout(()=>L.g.disconnect(),(f+.3)*1000);return Math.max(0,(n-L.t0)%L.len);
    };
    return L;
  }
  // loops are long and heavy once decoded: hold the one that plays and the one most likely to follow
  const holdOnly=(kind,...ids)=>{for(const k of [...bufs.keys()])if(k.startsWith(kind+'-')&&!ids.includes(k.slice(kind.length+1)))bufs.delete(k);};
  function music(id){
    if((theme?theme.id:null)===(id||null))return;
    const hot=id==='combat'||id==='boss'||id==='lich',fade=hot?1.1:2.6;
    if(theme&&theme.loop)spot[theme.id]=theme.loop.stop(fade);
    if(!id||!SOUNDS.music.includes(id)){theme=null;return;}
    theme={id};if(!ctx)return;
    if(hot)spot[id]=0;                                // a fight starts at the top; a place picks up where it left off
    theme.loop=looper('music-'+id,musBus,spot[id]||0,fade);
    const away=hot||id==='shop';if(!away)home=id;holdOnly('music',id,away?home:'combat'); // from a fight or the merchant you go back to the place
  }
  function bed(id){
    if((bedOn?bedOn.id:null)===(id||null))return;
    if(bedOn&&bedOn.loop)bedOn.loop.stop(2.5);
    if(!id||!SOUNDS.beds.includes(id)){bedOn=null;return;}
    bedOn={id};holdOnly('bed',id);if(ctx)bedOn.loop=looper('bed-'+id,bedBus,0,2.5);
  }
  function level(v){Object.assign(lvl,v);if(ctx){glide(musBus.gain,lvl.music);glide(fxBus.gain,lvl.fx);glide(bedBus.gain,lvl.bed);}}
  function mute(on){muted=!!on;if(ctx)glide(out.gain,muted?0:1,.03);}
  return{start,play,music,bed,room:setRoom,level,mute,loaded:loadAll,
    from(b){base=b;},get on(){return !!ctx;},get themeLost(){return !!theme&&failed.has('music-'+theme.id);},sleep(yes){if(ctx&&ctx.state!=='closed')(yes?ctx.suspend():ctx.resume()).catch(()=>{});},
    state:()=>({on:!!ctx,running:!!ctx&&ctx.state==='running',muted,live,room,theme:theme&&theme.id,themePlaying:!!(theme&&theme.loop&&theme.loop.playing),bed:bedOn&&bedOn.id,level:{...lvl},
      ready:[...bufs].filter(([k,p])=>p.buf&&!/^(music|bed)-/.test(k)).length,themesHeld:[...bufs.keys()].filter(k=>k.startsWith('music-')).length,bedsHeld:[...bufs.keys()].filter(k=>k.startsWith('bed-')).length,failed:[...failed]}),
    tap(node){roof.connect(node);},get ctx(){return ctx;}};
})();
