// Timer sounds, made live by the browser (Web Audio). No audio files, no network.
// A round-end cue rises (break starts), a break-end cue falls (focus starts).
const VOICES={
 bell:{base:659.25,type:'sine',decay:1.1,partials:[[1,1],[2.76,0.25],[5.4,0.08]]},
 tap:{base:392,type:'triangle',decay:0.18,partials:[[1,1]]},
 tone:{base:523.25,type:'sine',decay:0.6,partials:[[1,1],[2,0.15]]},
};
// Pure: the notes of a cue, as [frequencyHz, startSeconds]. Rising for 'break', falling for 'focus'.
export function cueNotes(kind,cue){
 const v=VOICES[kind]||VOICES.bell;
 const lo=v.base,hi=v.base*1.5;
 return cue==='break'?[[lo,0],[hi,0.34]]:[[hi,0],[lo,0.34]];
}
// Gain is squared so the slider feels even, and capped so 100 is still gentle.
export const gainFor=volume=>{const n=Math.min(100,Math.max(0,Number(volume)||0))/100;return n*n*0.35};
export function alarmAudio(){
 try{const Ctx=window.AudioContext||window.webkitAudioContext;return Ctx?new Ctx():null;}catch{return null;}
}
export function playCue(kind,cue,volume,shared){
 try{
  const peak=gainFor(volume);if(peak<=0)return;
  const v=VOICES[kind]||VOICES.bell;
  const ctx=shared||alarmAudio();if(!ctx||shared&&ctx.state!=='running')return;
  const out=ctx.createGain();out.gain.value=1;out.connect(ctx.destination);
  let timer,stopped=false;
  const stop=()=>{
   if(stopped)return;
   stopped=true;clearTimeout(timer);ctx.removeEventListener?.('statechange',changed);out.disconnect();
   if(!shared)ctx.close().catch(()=>{});
  };
  const changed=()=>{if(ctx.state!=='running')stop()};
  if(shared)ctx.addEventListener?.('statechange',changed);
  let end=0;
  for(const [freq,at] of cueNotes(kind,cue)){
   const t=ctx.currentTime+at;
   for(const [mult,amp] of v.partials){
    const o=ctx.createOscillator(),g=ctx.createGain();
    o.type=v.type;o.frequency.value=freq*mult;o.connect(g);g.connect(out);
    g.gain.setValueAtTime(0.0001,t);g.gain.exponentialRampToValueAtTime(Math.max(0.0001,peak*amp),t+0.02);g.gain.exponentialRampToValueAtTime(0.0001,t+v.decay);
    o.start(t);o.stop(t+v.decay+0.05);
   }
   end=Math.max(end,at+v.decay+0.1);
  }
  timer=setTimeout(stop,Math.ceil(end*1000)+150);
  return stop;
 }catch{}
}
