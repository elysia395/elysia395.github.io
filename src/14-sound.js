/* =========================================================================
 * 14. SOUND DESIGN
 * ========================================================================= */
/* 14. AUDIO · 复用附件音轨。电影、车辆与一次性提示分别混音，经过总控输出。 */
const bgm=$('bgm'), storedMix='dsh.10k.cinema.mix.2';
const restrained=matchMedia('(prefers-reduced-motion: reduce)').matches;
let mix={music:.52,fx:.74,muted:false, light:restrained?0:.24, comments:true};
try {
  const saved=JSON.parse(localStorage.getItem(storedMix));
  if (saved && ['music','fx'].every(k=>Number.isFinite(saved[k]))) {
    mix={...mix,comments:saved.comments!==false,light:Number.isFinite(saved.light)?clamp(saved.light,0,1):mix.light,music:clamp(saved.music,0,1),fx:clamp(saved.fx,0,1),muted:saved.muted===true};
  }
} catch {}
const remember=()=>{try{localStorage.setItem(storedMix,JSON.stringify(mix))}catch{}};
let actx=null, eng=null, bus=null, noiseBuf=null, audioOn=!mix.muted;
let soundUnlocked=false, fallback=false, streamingBgm=false, musicSource=null, scoreStart=0, scoreBuffer=null, audioError=false;
const isRemoteAudio=src=>typeof src==='string' && !!src && !src.startsWith('data:');
let preloadedBgmBuf=null, bgmPrefetch=null;
function fetchAudioBytes(src, priority){
  if (!src) return Promise.reject(new Error('empty audio src'));
  if (!isRemoteAudio(src)) return Promise.resolve(Uint8Array.from(atob(src.split(',')[1]), c=>c.charCodeAt(0)).buffer);
  const opts=priority?{priority}:{};
  return fetch(src, opts).then(res=>{if(!res.ok)throw new Error('HTTP '+res.status);return res.arrayBuffer()});
}
function startBgmPrefetch(){
  if (bgmPrefetch || !isRemoteAudio(BGM_SRC)) return bgmPrefetch;
  // 开屏期间静默高优先级预取 BGM，不触发自动播放；首次点击即可秒解或流式衔接。
  bgmPrefetch=fetchAudioBytes(BGM_SRC,'high').then(buf=>(preloadedBgmBuf=buf)).catch(()=>null);
  return bgmPrefetch;
}
const lightKnob=$('lightGain');
const musicKnob=$('musicGain'), fxKnob=$('fxGain');
const liveSounds=new Set();
let previousSpeed=0, prevGear=0, nextBrake=0, nextPop=0, nextJet=0, duckUntil=0;
const readyFX=()=>audioOn && actx && actx.state==='running' && !document.hidden && mix.fx>.001;
const listen=(param,value,t=.045)=>param.setTargetAtTime(value,actx.currentTime,t);
function paintAudio() {
  const waiting=audioOn && !soundUnlocked;
  const muted=!audioOn || (mix.fx===0 && mix.music===0);
  const label=waiting?'开启声音':muted?'打开声音':'静音';
  el.btnAudio.title=label+' (M)';
  el.btnAudio.setAttribute('aria-label',label);
  el.btnAudio.setAttribute('aria-pressed',String(!muted&&!waiting));
  el.btnAudio.classList.toggle('waiting',waiting);
  el.btnAudio.classList.toggle('active',!muted&&!waiting);
  el.btnAudio.classList.toggle('muted',muted||waiting);
  $('soundPrompt').textContent=waiting?'开启声音':'';
  $('soundStatus').textContent=audioError?'音乐加载失败':waiting?'点击启用':muted?'已静音':'播放中';
  $('comments').setAttribute('aria-checked',String(mix.comments));
  lightKnob.value=Math.round(mix.light*100);
  musicKnob.value=Math.round(mix.music*100); fxKnob.value=Math.round(mix.fx*100);
  for(const slider of [lightKnob,musicKnob,fxKnob]){
    slider.nextElementSibling.textContent=slider.value+'%';
    slider.style.setProperty('--gain',slider.value+'%');
  }
}
function applyMix() {
  if (bus) {
    listen(bus.master.gain,audioOn?.94:0,.008);
    listen(bus.music.gain,mix.music,.065);
    listen(bus.fx.gain,mix.fx,.025);
  }
  if (fallback || streamingBgm) {
    bgm.volume=mix.music;
    bgm.muted=!audioOn;
    if(!audioOn || document.hidden) bgm.pause();
  }
  paintAudio();
}
function volumeNode(output, gain) {
  const g=actx.createGain(); g.gain.value=gain; g.connect(output); return g;
}
function getNoiseBuf(){
  if(noiseBuf) return noiseBuf;
  const n=Math.floor(actx.sampleRate*3.4), b=actx.createBuffer(1,n,actx.sampleRate);
  const d=b.getChannelData(0);
  for(let i=0;i<n;i++) d[i]=Math.random()*2-1;
  return noiseBuf=b;
}
function noiseSource(){
  const n=actx.createBufferSource(); n.buffer=getNoiseBuf(); n.loop=true; return n;
}
function filterNode(type,freq,q,output) {
  const f=actx.createBiquadFilter();f.type=type; f.frequency.value=freq; f.Q.value=q; f.connect(output);return f;
}
function startEngine(){
  // 对置谐波随转速变化，风声和胎噪分开跟随实际车速。
  const motor=volumeNode(bus.fx,0), filter=filterNode('lowpass',260,.25,motor);
  const waves=['triangle','sawtooth','sine'].map((type,i)=>{
    const o=actx.createOscillator();o.type=type;o.frequency.value=40*(i+1);
    o.connect(volumeNode(filter,[.76,.24,.38][i]));o.start();return o;
  });
  const air=volumeNode(bus.fx,0), road=volumeNode(bus.fx,0);
  const wind=filterNode('bandpass',760,.78,air), rubber=filterNode('lowpass',180,.35,road);
  const a=noiseSource(),r=noiseSource();
  a.connect(wind);r.connect(rubber);a.start();r.start(0,1.1);
  return {waves,motor,filter,wind,air,road};
}
function initAudio() {
  if (actx || fallback) return;
  const AC=window.AudioContext||window.webkitAudioContext;
  if (!AC) {useMedia();return}
  try { actx=new AC({latencyHint:'interactive'}); }
  catch { useMedia(); return; }
  const limiter=actx.createDynamicsCompressor();
  limiter.threshold.value=-7; limiter.ratio.value=8; limiter.knee.value=5;
  limiter.attack.value=.003; limiter.release.value=.18;
  limiter.connect(actx.destination);
  const master=volumeNode(limiter,0), duck=volumeNode(master,1);
  bus={master,duck,fx:volumeNode(master,mix.fx),music:volumeNode(duck,mix.music)};
  eng=startEngine();
  actx.onstatechange=()=>{
    soundUnlocked=actx.state==='running'||((fallback||streamingBgm) && !bgm.paused);
    paintAudio();
  };
  // 循环接缝用等功率交叉淡化，首次播放仍从原曲的第一个采样开始。
  const buildScore=buf=>{
    if(!buf) throw new Error('missing bgm buffer');
    return actx.decodeAudioData(buf.slice(0)).then(buffer=>{
      const n=Math.min(Math.floor(buffer.length/4),Math.round(.78*buffer.sampleRate));
      for(let ch=0;ch<buffer.numberOfChannels;ch++){
        const data=buffer.getChannelData(ch);
        for(let i=0;i<n;i++) {
          const k=buffer.length-n+i, angle=i/(n-1)*Math.PI*.5;
          data[k]=data[k]*Math.cos(angle)+data[i]*Math.sin(angle);
        }
      }
      const src=actx.createBufferSource();
      src.buffer=scoreBuffer=buffer;src.loop=true;src.loopStart=n/buffer.sampleRate;
      src.loopEnd=buffer.duration;
      src.connect(bus.music);
      const handingOff=streamingBgm && !bgm.paused && Number.isFinite(bgm.currentTime);
      const offset=handingOff?Math.max(0,Math.min(buffer.duration-.12,bgm.currentTime%buffer.duration)):0;
      const now=actx.currentTime;
      if(handingOff && audioOn && !document.hidden && actx.state==='running'){
        bus.music.gain.cancelScheduledValues(now);
        bus.music.gain.setValueAtTime(0,now);
        bus.music.gain.linearRampToValueAtTime(mix.music,now+.12);
        musicSource=src; scoreStart=now-offset; src.start(now,offset);
        setTimeout(()=>{if(musicSource===src){streamingBgm=false;try{bgm.pause()}catch{}}},140);
      } else {
        musicSource=src; scoreStart=now-offset; src.start(now,offset);
        if(streamingBgm && (!audioOn || document.hidden || actx.state==='running')){streamingBgm=false;try{bgm.pause()}catch{}}
      }
    });
  };
  const bgmJob=preloadedBgmBuf
    ? buildScore(preloadedBgmBuf)
    : isRemoteAudio(BGM_SRC)
      ? (()=>{
          // 弱网下 BGM 字节尚未拉完：立刻用 <audio> 流式起播（首帧即响），解码完成后平滑切入无缝循环。
          startBgmStreaming();
          return (startBgmPrefetch()||fetchAudioBytes(BGM_SRC,'high')).then(buildScore);
        })()
      : fetchAudioBytes(BGM_SRC).then(buildScore);
  const loadFx=()=>{
    fetchAudioBytes(ICON_FX_SRC).then(buf=>actx.decodeAudioData(buf.slice(0))).then(b=>{iconFxBuf=b}).catch(()=>{});
    fetchAudioBytes(SMALL_FX_SRC).then(buf=>actx.decodeAudioData(buf.slice(0))).then(b=>{smallFxBuf=b}).catch(()=>{});
  };
  bgmJob.then(loadFx).catch(()=>{useMedia(); playMedia(); loadFx()});
  applyMix();
}
function startBgmStreaming(){
  if (fallback || streamingBgm || musicSource || !isRemoteAudio(BGM_SRC)) return;
  streamingBgm=true;
  if(!bgm.getAttribute('src')){bgm.src=BGM_SRC; bgm.preload='auto';}
  bgm.loop=true; bgm.volume=mix.music; bgm.muted=!audioOn;
  bgm.addEventListener('error',()=>{if(!musicSource){audioError=true;paintAudio()}},{once:true});
}
function useMedia(){
  if(fallback)return;
  fallback=true; streamingBgm=false;
  if(!bgm.getAttribute('src')) bgm.src=BGM_SRC;
  bgm.loop=true; bgm.volume=mix.music;
  bgm.addEventListener('error',()=>{audioError=true;paintAudio()});
}
function playMedia(){
  if (graphicsPaused || !audioOn || document.hidden || (!fallback && !streamingBgm) || !bgm.paused) return;
  bgm.muted=false; bgm.volume=mix.music;
  bgm.play().then(()=>{soundUnlocked=true;paintAudio()}).catch(()=>{soundUnlocked=!!(actx&&actx.state==='running');paintAudio()});
}
function unlockAudio(gesture=false) {
  if(graphicsPaused || !audioOn || document.hidden || (!gesture && !actx && !fallback))return;
  initAudio();
  const first=!soundUnlocked;
  const running=()=>{
    if(!audioOn||document.hidden)return;
    soundUnlocked=true; paintAudio();
    if(first && drive.started && !previousSpeed) ignition();
  };
  if (actx && actx.state!=='running') actx.resume().then(running).catch(paintAudio);
  else if(actx && first) running();
  playMedia();
}
function replayScore(){
  previousSpeed=prevGear=0;
  if((fallback||streamingBgm)&&bgm.readyState>0){try{bgm.currentTime=0}catch{}}
  if(!musicSource||!actx||!scoreBuffer)return;
  const old=musicSource, src=actx.createBufferSource(),t=actx.currentTime, p=bus.music.gain;
  src.buffer=scoreBuffer;src.loop=true;src.loopStart=old.loopStart;src.loopEnd=old.loopEnd;
  src.connect(bus.music);
  p.cancelScheduledValues(t);p.setValueAtTime(p.value,t);
  p.linearRampToValueAtTime(0,t+.074);
  p.linearRampToValueAtTime(mix.music,t+.238);
  old.onended=()=>old.disconnect();try{old.stop(t+.074)}catch{}
  musicSource=src;scoreStart=t+.074;src.start(scoreStart);
}
function stopOneShots(){
  if (!actx) return;
  for (const s of liveSounds) {try{s.stop(actx.currentTime+.014)}catch{}}
  liveSounds.clear();
  bus.duck.gain.cancelScheduledValues(actx.currentTime);
  listen(bus.duck.gain,1,.045);
  duckUntil=nextBrake=nextJet=nextPop=0;
}
function toggleAudio(){
  if (!audioOn||!soundUnlocked||(!mix.music&&!mix.fx)) {
    if(!mix.music&&!mix.fx){mix.music=.52;mix.fx=.74}
    audioOn=true;unlockAudio(true);
  } else {
    audioOn=false;stopOneShots();
    if(actx) actx.suspend().catch(()=>{});
  }
  mix.muted=!audioOn;applyMix();remember();
}
function setLevel(e){
  mix[e.target===musicKnob?'music':'fx']=Number(e.target.value)/100;
  if(e.target===fxKnob&&mix.fx===0&&bus)stopOneShots();
  if (+e.target.value>0 && !audioOn) {audioOn=true;mix.muted=false}
  if(audioOn)unlockAudio(true);
  applyMix();remember();
}
musicKnob.addEventListener('input',setLevel);
lightKnob.addEventListener('input',()=>{mix.light=+lightKnob.value/100;paintAudio();remember()});
$('comments').addEventListener('click',()=>{mix.comments=!mix.comments;clearDanmaku();paintAudio();remember()});
fxKnob.addEventListener('input',setLevel);
fxKnob.addEventListener('change',()=>tone(660,.22,'triangle',.064,880));
function tryGesture(e){
  if(e.code==='KeyM'||e.target.closest?.('#btnAudio') || !audioOn || e.repeat) return;
  if(!soundUnlocked || ((fallback||streamingBgm)&&bgm.paused)) unlockAudio(true);
}
window.addEventListener('pointerdown',tryGesture,true);
window.addEventListener('keydown',tryGesture,true);
function pageActivity() {
  if(document.hidden){
    pauseControls();
    bgm.pause();
    if(actx)actx.suspend().catch(()=>{});
  } else if(audioOn && (actx||fallback||streamingBgm)) unlockAudio();
}
document.addEventListener('visibilitychange',pageActivity);
window.addEventListener('pagehide',()=>{bgm.pause(); if(actx)actx.suspend().catch(()=>{});});
window.addEventListener('pageshow',pageActivity);
window.addEventListener('blur',pauseControls);
if(audioOn) startBgmPrefetch();
paintAudio();

function movieAudioState(){
  let time=bgm.currentTime;
  if(musicSource){
    const t=Math.max(0,actx.currentTime-scoreStart), d=scoreBuffer.duration;
    time=t<d?t:musicSource.loopStart+(t-d)%(d-musicSource.loopStart);
  }
  return {on:audioOn,unlocked:soundUnlocked,music:mix.music,fx:mix.fx,
    bgmPaused:musicSource?actx.state!=='running'||!audioOn:bgm.paused,
    bgmTime:time,bgmDur:scoreBuffer?.duration||bgm.duration,ctx:actx?.state||null,
    musicLoop:musicSource?.loop||bgm.loop, live:liveSounds.size};
}
function updateAudio(sp) {
  if (!eng || !audioOn || actx.state!=='running') return;
  const t=actx.currentTime, v=Math.min(1,sp/65);
  const gear=Math.max(0,pilot.gear-1);
  const rev=pilot.rpm;
  const load=clamp(.61*Math.abs(pilot.throttle)+drive.accel*Math.sign(drive.vel)*1.7,0,1);
  const rpm=34+rev*58+load*6+Math.sin(t*5.1)*.6;
  eng.waves.forEach((o,i)=>listen(o.frequency,rpm*[1,2.009,3][i],.082));
  listen(eng.filter.frequency,180+rev*430+load*110,.085);
  listen(eng.motor.gain,drive.started?.012+.045*v+.023*load:0,.11);
  listen(eng.air.gain,.083*v*v,.22);
  listen(eng.road.gain,.124*v,.145);
  listen(eng.wind.frequency,420+v*1020,.32);
  if (gear>prevGear && t>nextPop && previousSpeed>0) {
    noiseHit(.115,'lowpass',350,.8,.12,0,64);
    tone(106,.17,'triangle',.059,55); nextPop=t+.28;
  }
  if (pilot.stop>.17 && drive.accel*Math.sign(drive.vel)<-.14 && sp>12 && sp<previousSpeed && t>nextBrake) {
    noiseHit(.46,'bandpass',1800,1.8,.048,0,540,.18);
    noiseHit(.35,'bandpass',760,.7,.05,.06,240,-.22);
    nextBrake=t+1.7;
  }
  previousSpeed=sp;prevGear=gear;
}
function shortSound(src,stage,dur,vol,delay,pan,attack) {
  const start=actx.currentTime+delay, g=actx.createGain();
  const level=Math.max(.0001,vol);
  g.gain.setValueAtTime(.00001,start);
  g.gain.linearRampToValueAtTime(level,start+Math.min(attack,dur*.42));
  g.gain.exponentialRampToValueAtTime(.00008,start+dur);
  stage.connect(g);
  if(pan && actx.createStereoPanner) {
    const side=actx.createStereoPanner(); side.pan.value=clamp(pan,-1,1);
    g.connect(side); side.connect(bus.fx);
  } else g.connect(bus.fx);
  liveSounds.add(src);src.onended=()=>{liveSounds.delete(src);src.disconnect();g.disconnect()};
  if(src.buffer) src.start(start,Math.random()*1.34);
  else src.start(start);
  src.stop(start+dur+.012);
}
function tone(freq,dur,type='sine',vol=.05,slide=0,delay=0,pan=0,attack=.012) {
  if(!readyFX())return;
  const o=actx.createOscillator(), t=actx.currentTime+delay;
  o.type=type;o.frequency.setValueAtTime(freq,t);
  if(slide) o.frequency.exponentialRampToValueAtTime(slide,t+dur);
  shortSound(o,o,dur,vol,delay,pan,attack);
}
function noiseHit(dur,type,freq,q,vol,delay=0,sweepTo=0,pan=0,attack=.007) {
  if(!readyFX())return;
  const src=noiseSource(), f=actx.createBiquadFilter(), t=actx.currentTime+delay;
  f.type=type; f.frequency.setValueAtTime(freq,t); f.Q.value=q;
  if (sweepTo)f.frequency.exponentialRampToValueAtTime(sweepTo,t+dur);
  src.connect(f); shortSound(src,f,dur,vol,delay,pan,attack);
}
function duckMusic(depth=.68, dur=.26){
  if(!readyFX())return;
  const p=bus.duck.gain,t=actx.currentTime;
  if(duckUntil>t && depth>.65)return;
  p.cancelScheduledValues(t);p.setTargetAtTime(depth,t,.027);
  p.setTargetAtTime(1,t+dur,.19);duckUntil=t+dur;
}
function ignition(){
  noiseHit(.26,'lowpass',560,.5,.092,0,110);
  tone(38,.56,'triangle',.081,104,.08,0,.15);
  tone(110,.88,'sine',.073,36,.31);
}
function chime(finale) {
  const notes=finale?[523.25,659.25,783.99,1046.5,1568]:[587.33,880];
  notes.forEach((f,i)=>{
    tone(f,finale?1.38:.65,'sine',finale?.085:.061,0,.12*i,i%2?.18:-.18);
    tone(f*2.002,.29,'sine',.016,0,.12*i);
  });
}
function honkSound(){
  duckMusic(.64);
  for(const d of [0,.17]){
    for(const f of [392,493.88]){
      tone(f,d?.32:.17,'triangle',.105,f*.987,d);
      tone(f*2,d?.25:.12,'sine',.034,f*1.95,d);
    }
  }
}
function jetSound(e) {
  if (!readyFX() || e.side<0 || actx.currentTime<nextJet) return;
  nextJet=actx.currentTime+.16;
  const p=e.persistent?.76:1;
  for (const side of [-.83,.83]){
    noiseHit(.24,'lowpass',750,.72,.136*p,0,175,side);
    noiseHit(1.56,'bandpass',2450,.82,.071*p,Math.random()*.04,8400,side,.2);
    for (let n=0;n<5;n++) noiseHit(.042,'highpass',2600+Math.random()*2200,.76,.051*p,.045+n*.146+Math.random()*.12,0,side,.002);
  }
}
let cpIR=null;
function cpReverbIR(){
  if(cpIR)return cpIR;
  const sr=actx.sampleRate, seconds=1.6, len=Math.floor(sr*seconds);
  const buf=actx.createBuffer(2,len,sr);
  for(let ch=0;ch<2;ch++){
    const d=buf.getChannelData(ch); let lp=0;
    for(let i=0;i<len;i++){
      const t=i/sr, env=Math.pow(Math.max(0,1-t/seconds),2.2)*Math.exp(-t*2.6);
      const n=Math.random()*2-1; lp+=.28*(n-lp);
      d[i]=t<.022?0:lp*env;
    }
  }
  return cpIR=buf;
}
function cpImpactSound(){
  /* 过检查点：钟琴冲线（候选 I）——FM 钟琴 E5–G#5–B5–E6 上行分解 + 电钢五度垫底 + 轻低频与卷积混响 */
  if(!readyFX())return;
  duckMusic(.52,.6);
  const ctx=actx, t0=ctx.currentTime;
  const trim=ctx.createGain(); trim.gain.value=1.65; trim.connect(bus.fx);
  const conv=ctx.createConvolver(); conv.buffer=cpReverbIR();
  const wet=ctx.createGain(); wet.gain.value=.9;
  conv.connect(wet); wet.connect(trim);
  const dead=[];
  const route=(g,pan,rev)=>{
    let node=g;
    if(pan&&ctx.createStereoPanner){const p=ctx.createStereoPanner();p.pan.value=clamp(pan,-1,1);g.connect(p);node=p;}
    node.connect(trim);
    if(rev>0){const send=ctx.createGain();send.gain.value=rev;g.connect(send);send.connect(conv);dead.push(send);}
    dead.push(node);
  };
  const envelope=(src,stage,dur,vol,delay,pan,attack,rev)=>{
    const start=t0+delay, g=ctx.createGain(), level=Math.max(.0001,vol);
    g.gain.setValueAtTime(.00001,start);
    g.gain.linearRampToValueAtTime(level,start+Math.min(attack,dur*.42));
    g.gain.exponentialRampToValueAtTime(.00008,start+dur);
    stage.connect(g);
    route(g,pan,rev||0);
    liveSounds.add(src);
    src.onended=()=>{liveSounds.delete(src);try{src.disconnect();g.disconnect()}catch{}};
    if(src.buffer)src.start(start,Math.random()*1.34);else src.start(start);
    src.stop(start+dur+.012);
    dead.push(g);
  };
  const tone=(freq,dur,type,vol,slide,delay,pan,attack,rev)=>{
    const o=ctx.createOscillator(), t=t0+delay;
    o.type=type;o.frequency.setValueAtTime(freq,t);
    if(slide)o.frequency.exponentialRampToValueAtTime(slide,t+dur);
    envelope(o,o,dur,vol,delay,pan,attack,rev);
  };
  const noiseHit=(dur,type,freq,q,vol,delay,pan,attack,rev)=>{
    const src=ctx.createBufferSource(), f=ctx.createBiquadFilter(), t=t0+delay;
    src.buffer=getNoiseBuf();
    f.type=type;f.frequency.setValueAtTime(freq,t);f.Q.value=q;
    src.connect(f); envelope(src,f,dur,vol,delay,pan,attack,rev);
  };
  const fm=(freq,ratio,index,dur,vol,delay,pan,attack,rev)=>{
    const t=t0+delay;
    const car=ctx.createOscillator(); car.type='sine'; car.frequency.setValueAtTime(freq,t);
    const mod=ctx.createOscillator(); mod.type='sine'; mod.frequency.setValueAtTime(freq*ratio,t);
    const modGain=ctx.createGain();
    modGain.gain.setValueAtTime(Math.max(.001,freq*index),t);
    modGain.gain.exponentialRampToValueAtTime(Math.max(.01,freq*index*.045),t+Math.min(dur*.5,.32));
    mod.connect(modGain); modGain.connect(car.frequency);
    envelope(car,car,dur,vol,delay,pan,attack,rev);
    liveSounds.add(mod);
    mod.onended=()=>{liveSounds.delete(mod);try{mod.disconnect();modGain.disconnect()}catch{}};
    mod.start(t); mod.stop(t+dur+.02);
    dead.push(modGain);
  };
  const epiano=(freq,dur,vol,delay,pan,rev)=>{
    fm(freq,1.0,1.15,dur,vol,delay,pan,.004,rev);
    fm(freq,3.5,.85,Math.min(dur*.6,.32),vol*.48,delay,pan,.002,rev*.8);
  };
  const bell=(freq,dur,vol,delay,pan,rev)=>{
    fm(freq,3.5,1.25,dur,vol,delay,pan,.003,rev);
    fm(freq*2,1.0,.45,dur*.62,vol*.16,delay,pan,.003,rev*.8);
    tone(freq,dur*.82,'sine',vol*.22,0,delay,pan,.004,rev*.6);
  };
  // 轻低频落地 + 极短木槌触点
  tone(104,.26,'sine',.17,44,0,0,.008,.04);
  noiseHit(.018,'bandpass',2600,.8,.045,0,0,.002,.1);
  // E4+B4 电钢五度垫底
  epiano(329.63,.7,.055,.01,0,.3);
  epiano(493.88,.7,.042,.01,0,.3);
  // 钟琴 E5–G#5–B5–E6 上行分解
  bell(659.25,.5,.085,.02,-.1,.42);
  bell(830.61,.52,.078,.075,.05,.42);
  bell(987.77,.58,.08,.13,.1,.44);
  bell(1318.51,.62,.06,.19,-.05,.46);
  setTimeout(()=>{try{conv.disconnect();wet.disconnect();trim.disconnect();for(const n of dead){try{n.disconnect()}catch{}}}catch{}},2800);
}
function launchWhoosh() {
  duckMusic(.6,.61);
  noiseHit(1.45,'bandpass',370,1.9,.19,0,3600,0,.31);
  tone(214,1.41,'sine',.049,1080,0,0,.36);
  tone(318,1.56,'triangle',.032,1510,.11,0,.31);
}
/* 终章巨幅 icon 烟花：素材二原声（升空嘶鸣 → 4.08s 绽放爆响），起播与火箭升空同帧，爆响正点命中展开 */
function cueIconFirework(){
  if(!readyFX()||!iconFxBuf)return;
  if(iconCueSrc){try{iconCueSrc.stop()}catch{}iconCueSrc=null}
  duckMusic(.3,5.7);
  const src=actx.createBufferSource(), g=actx.createGain();
  src.buffer=iconFxBuf; g.gain.value=1.04;
  src.connect(g); g.connect(bus.fx);
  liveSounds.add(src);
  src.onended=()=>{if(iconCueSrc===src)iconCueSrc=null;liveSounds.delete(src);src.disconnect();g.disconnect()};
  iconCueSrc=src;
  src.start(actx.currentTime);
}
function stopIconFireworkCue(){
  if(!iconCueSrc)return;
  const s=iconCueSrc; iconCueSrc=null;
  try{s.stop()}catch{}
}
/* 小烟花齐放：素材三原声（7.65s 连续爆点），随舞台切换起播，离场平滑淡出 */
function cueSmallFireworks(){
  if(!readyFX()||!smallFxBuf)return;
  if(smallCueSrc){try{smallCueSrc.stop()}catch{}smallCueSrc=null;smallCueSrcGain=null}
  duckMusic(.4,7.4);
  const src=actx.createBufferSource(), g=actx.createGain();
  src.buffer=smallFxBuf; g.gain.value=1.24;
  src.connect(g); g.connect(bus.fx);
  liveSounds.add(src);
  src.onended=()=>{if(smallCueSrc===src){smallCueSrc=null;smallCueSrcGain=null}liveSounds.delete(src);src.disconnect();g.disconnect()};
  smallCueSrc=src; smallCueSrcGain=g;
  src.start(actx.currentTime);
}
function stopSmallFireworkCue(fade=.22){
  if(!smallCueSrc)return;
  const s=smallCueSrc, g=smallCueSrcGain; smallCueSrc=null; smallCueSrcGain=null;
  if(!actx){try{s.stop()}catch{}return}
  const t=actx.currentTime;
  try{
    if(g){g.gain.cancelScheduledValues(t);g.gain.setValueAtTime(g.gain.value,t);g.gain.linearRampToValueAtTime(0,t+fade)}
    s.stop(t+fade+.02);
  }catch{}
}
function fwBoom(power=1,delay=0,pan=0) {
  if(!readyFX())return;
  if(power>1)duckMusic(.6,.39);
  tone(88,.77,'sine',.207*power,29,delay,pan*.45);
  tone(159,.18,'triangle',.115*power,57,delay,pan);
  noiseHit(.76,'lowpass',740,.93,.32*power,delay,104,pan);
  noiseHit(.9,'bandpass',3650,.64,.098*power,delay+.028,690,pan);
  noiseHit(1.5,'lowpass',520,.7,.146*power,delay+.125,130,-pan,.065);
  for(let i=0;i<(power<.75?4:9);i++){
    const d=delay+.12+Math.random()*.73;
    noiseHit(.044+Math.random()*.052,'highpass',2100+Math.random()*2600,.83,.051*power,d,0,pan+(Math.random()-.5)*.7,.002);
  }
}
function shutter(){
  noiseHit(.1,'bandpass',2200,.95,.26);tone(812,.065,'triangle',.077,315);
  noiseHit(.115,'highpass',1280,.72,.12,.092);tone(641,.088,'triangle',.065,220,.098);
}
function cutSound(){
  if (!readyFX() || album.open) return;
  noiseHit(.092,'bandpass',1340,1.18,.031,0,720);
  noiseHit(.18,'lowpass',380,.86,.043,.015,100);
}
