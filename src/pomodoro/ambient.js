// Ambient focus sounds (rain, spring, shore), generated live with Web Audio.
// No audio files, no network. Nothing starts unless the user chose a scene and a focus round is running.
export const AMBIENT_KINDS=['off','rain','spring','shore'];
// Even-feeling slider, gentle cap.
export const ambientGain=volume=>{const n=Math.min(100,Math.max(0,Number(volume)||0))/100;return n*n*0.6};
// Pure plan for each scene, so the sound design is testable without audio hardware.
export const SCENES={
 rain:{bed:{type:'bandpass',freq:2600,q:0.35,gain:0.55},dropMs:[35,140],dropFreq:[2500,6500],dropGain:0.22,swell:null},
 spring:{bed:{type:'lowpass',freq:1500,q:0.6,gain:0.45},dropMs:[70,320],dropFreq:[500,1500],dropGain:0.3,swell:{hz:0.23,depth:0.12}},
 shore:{bed:{type:'lowpass',freq:900,q:0.5,gain:0.5},dropMs:null,dropFreq:null,dropGain:0,swell:{hz:0.1,depth:0.42}},
};
const noiseBuffer=(ctx,seconds=6)=>{
 const len=Math.floor(ctx.sampleRate*seconds),buf=ctx.createBuffer(1,len,ctx.sampleRate),d=buf.getChannelData(0);
 let last=0;
 for(let i=0;i<len;i++){const w=Math.random()*2-1;last=(last+0.04*w)/1.04;d[i]=(w*0.5+last*8)*0.5} // white plus a soft low tilt
 // Cross-fade the loop seam so it never clicks.
 const f=Math.floor(ctx.sampleRate*0.25);
 for(let i=0;i<f;i++){const k=i/f;d[i]=d[i]*k+d[len-f+i]*(1-k)}
 return buf;
};
const rnd=(a,b)=>a+Math.random()*(b-a);
// Returns {setVolume(v), stop(fadeSeconds)}; null when audio is unavailable or the scene is off.
export function startAmbient(kind,volume){
 const plan=SCENES[kind];if(!plan)return null;
 try{
  const Ctx=window.AudioContext||window.webkitAudioContext;if(!Ctx)return null;
  const ctx=new Ctx();ctx.resume&&ctx.resume().catch(()=>{});
  const master=ctx.createGain();master.gain.value=0.0001;master.connect(ctx.destination);
  const t0=ctx.currentTime;master.gain.exponentialRampToValueAtTime(Math.max(0.0001,ambientGain(volume)),t0+1.5);
  const src=ctx.createBufferSource();src.buffer=noiseBuffer(ctx);src.loop=true;
  const filt=ctx.createBiquadFilter();filt.type=plan.bed.type;filt.frequency.value=plan.bed.freq;filt.Q.value=plan.bed.q;
  const bed=ctx.createGain();bed.gain.value=plan.bed.gain;
  src.connect(filt);filt.connect(bed);bed.connect(master);src.start();
  const nodes=[src];
  if(plan.swell){
   // Slow swell: an oscillator moves the bed level up and down (waves / flowing water).
   const lfo=ctx.createOscillator(),depth=ctx.createGain();lfo.frequency.value=plan.swell.hz;depth.gain.value=plan.bed.gain*plan.swell.depth/0.5*0.5;
   lfo.connect(depth);depth.connect(bed.gain);lfo.start();nodes.push(lfo);
  }
  let timer=0,alive=true;
  const drop=()=>{
   if(!alive||!plan.dropMs)return;
   try{
    const t=ctx.currentTime,o=ctx.createOscillator(),g=ctx.createGain(),f=rnd(...plan.dropFreq);
    if(kind==='spring'){o.type='sine';o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(f*1.8,t+0.07)}
    else{o.type='triangle';o.frequency.value=f}
    const dur=kind==='spring'?0.09:0.025;
    g.gain.setValueAtTime(0.0001,t);g.gain.exponentialRampToValueAtTime(plan.dropGain*rnd(0.3,1),t+0.005);g.gain.exponentialRampToValueAtTime(0.0001,t+dur);
    o.connect(g);g.connect(master);o.start(t);o.stop(t+dur+0.02);
   }catch{}
   timer=setTimeout(drop,rnd(...plan.dropMs));
  };
  if(plan.dropMs)drop();
  return {
   setVolume(v){try{master.gain.cancelScheduledValues(ctx.currentTime);master.gain.setTargetAtTime(Math.max(0.0001,ambientGain(v)),ctx.currentTime,0.1)}catch{}},
   stop(fade=1.2){
    alive=false;clearTimeout(timer);
    try{master.gain.cancelScheduledValues(ctx.currentTime);master.gain.setValueAtTime(Math.max(0.0001,master.gain.value),ctx.currentTime);master.gain.exponentialRampToValueAtTime(0.0001,ctx.currentTime+fade)}catch{}
    setTimeout(()=>{try{nodes.forEach(n=>n.stop())}catch{}ctx.close().catch(()=>{})},Math.ceil(fade*1000)+150);
   },
  };
 }catch{return null}
}
