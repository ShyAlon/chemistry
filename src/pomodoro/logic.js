// Pomodoro study timer: pure state machine. The end time is stored as a wall-clock
// timestamp, so a locked phone, a throttled background tab or a reload never loses
// time. Nothing here touches the network or an account.
export const STORAGE_KEY='spectra-pomodoro-v1';
export const DEFAULT_SETTINGS={focus:25,rest:5,long:15,every:4,sound:false,soundKind:'bell',volume:60,alarmPlays:4,alarmGap:5,ambient:'off',ambientVolume:30};
export const ALARM_GAPS=[3,5,10];
export const SOUND_KINDS=['bell','tap','tone'];
export const AMBIENT_SCENES=['off','rain','spring','shore'];
export const LIMITS={focus:[1,180],rest:[1,60],long:[1,90],every:[2,10],alarmPlays:[1,6]};
const MIN=60000;

const clampInt=(v,[lo,hi],fallback)=>{
 const n=Math.round(Number(v));
 return Number.isFinite(n)?Math.min(hi,Math.max(lo,n)):fallback;
};
export function sanitizeSettings(s={}){
 return {
  focus:clampInt(s.focus,LIMITS.focus,DEFAULT_SETTINGS.focus),
  rest:clampInt(s.rest,LIMITS.rest,DEFAULT_SETTINGS.rest),
  long:clampInt(s.long,LIMITS.long,DEFAULT_SETTINGS.long),
  every:clampInt(s.every,LIMITS.every,DEFAULT_SETTINGS.every),
  sound:s.sound===true,
  soundKind:SOUND_KINDS.includes(s.soundKind)?s.soundKind:DEFAULT_SETTINGS.soundKind,
  volume:clampInt(s.volume,[0,100],DEFAULT_SETTINGS.volume),
  alarmPlays:clampInt(s.alarmPlays,LIMITS.alarmPlays,DEFAULT_SETTINGS.alarmPlays),
  alarmGap:ALARM_GAPS.includes(s.alarmGap)?s.alarmGap:DEFAULT_SETTINGS.alarmGap,
  ambient:AMBIENT_SCENES.includes(s.ambient)?s.ambient:'off',
  ambientVolume:clampInt(s.ambientVolume,[0,100],DEFAULT_SETTINGS.ambientVolume),
 };
}
export const dayKey=(now)=>{const d=new Date(now);return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`};
export const modeMs=(mode,settings)=>(mode==='focus'?settings.focus:mode==='long'?settings.long:settings.rest)*MIN;

// mode: 'focus' | 'rest' | 'long'. While paused, remainingMs holds the time left.
// cycle counts focus rounds finished since the last long break.
export function createState(now=Date.now(),settings=DEFAULT_SETTINGS){
 const st=sanitizeSettings(settings);
 return {settings:st,mode:'focus',running:false,endsAt:null,remainingMs:modeMs('focus',st),cycle:0,today:{day:dayKey(now),count:0}};
}
const rollDay=(s,now)=>s.today.day===dayKey(now)?s:{...s,today:{day:dayKey(now),count:0}};
export function remaining(s,now){
 return s.running?Math.max(0,s.endsAt-now):s.remainingMs;
}
export function start(s,now){
 if(s.running)return s;
 const left=s.remainingMs>0?s.remainingMs:modeMs(s.mode,s.settings);
 return rollDay({...s,running:true,endsAt:now+left,remainingMs:left,completion:null},now);
}
export function pause(s,now){
 if(!s.running)return s;
 return {...s,running:false,endsAt:null,remainingMs:Math.max(0,s.endsAt-now)};
}
export function reset(s){
 return {...s,running:false,endsAt:null,remainingMs:modeMs(s.mode,s.settings),completion:null};
}
// Move to the next phase without counting it (user pressed skip) or after completion.
function advance(s,completedFocus,now){
 let cycle=s.cycle,mode;
 if(s.mode==='focus'){
  cycle=completedFocus?s.cycle+1:s.cycle;
  mode=cycle>=s.settings.every?'long':'rest';
  if(mode==='long')cycle=0;
 }else mode='focus';
 return {...s,mode,cycle,running:false,endsAt:null,remainingMs:modeMs(mode,s.settings)};
}
export function skip(s,now){return {...advance(rollDay(s,now),false,now),completion:null}}
// Call on every tick and on visibility/focus. Returns {state,event} where event is
// 'focus-done' | 'rest-done' | null. A finished phase stops and waits for the user
// to press start, so nothing runs on its own while he is away.
export function tick(s,now){
 if(!s.running||now<s.endsAt)return {state:s,event:null};
 const wasFocus=s.mode==='focus';
 let n=rollDay(s,now);
 if(wasFocus)n={...n,today:{...n.today,count:n.today.count+1}};
 n=advance(n,wasFocus,now);
 // A completion marker travels with the state so every open tab can announce
 // this natural finish exactly once. Skip/reset/start clear it.
 n.completion={end:s.endsAt,event:wasFocus?'focus-done':'rest-done'};
 return {state:n,event:wasFocus?'focus-done':'rest-done'};
}
export function setSettings(s,next,now){
 const st=sanitizeSettings(next);
 const out={...s,settings:st};
 // Changing lengths re-arms only an idle (not running, untouched or reset) phase.
 if(!s.running&&s.remainingMs===modeMs(s.mode,s.settings))out.remainingMs=modeMs(s.mode,st);
 return out;
}
export function parseStored(raw,now=Date.now()){
 try{
  const o=JSON.parse(raw);
  const settings=sanitizeSettings(o.settings);
  const base=createState(now,settings);
  if(!['focus','rest','long'].includes(o.mode))return base;
  const s={...base,mode:o.mode,cycle:Math.max(0,Math.min(settings.every-1,Math.floor(Number(o.cycle))||0)),
   today:o.today&&typeof o.today.day==='string'&&Number.isFinite(o.today.count)?{day:o.today.day,count:Math.max(0,Math.floor(o.today.count))}:base.today,
   completion:o.completion&&Number.isFinite(o.completion.end)&&['focus-done','rest-done'].includes(o.completion.event)?{end:o.completion.end,event:o.completion.event}:null};
  const total=modeMs(s.mode,settings);
  if(o.running&&Number.isFinite(o.endsAt)){return rollDay({...s,running:true,endsAt:o.endsAt,remainingMs:total},now)}
  const left=Number.isFinite(o.remainingMs)?Math.min(total,Math.max(0,o.remainingMs)):total;
  return rollDay({...s,remainingMs:left||total},now);
 }catch{return createState(now)}
}
export const serialize=s=>JSON.stringify({settings:s.settings,mode:s.mode,running:s.running,endsAt:s.endsAt,remainingMs:s.remainingMs,cycle:s.cycle,today:s.today,completion:s.completion||null});
export function formatClock(ms){
 const total=Math.ceil(ms/1000),m=Math.floor(total/60),sec=total%60;
 return `${String(m).padStart(2,'0')}:${String(sec).padStart(2,'0')}`;
}
