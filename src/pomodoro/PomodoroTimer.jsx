import React,{useEffect,useRef,useState} from 'react';
import {bidiElement} from '../bidi-react.js';
import {STORAGE_KEY,LIMITS,DEFAULT_SETTINGS,SOUND_KINDS,AMBIENT_SCENES,createState,start,pause,reset,skip,tick,remaining,setSettings,parseStored,serialize,formatClock} from './logic.js';
import {playCue} from './sound.js';
import {startAmbient} from './ambient.js';
import './pomodoro.css';

const SOUND_LABELS={bell:'פעמון',tap:'נקישה',tone:'צליל רך'};
const AMBIENT_LABELS={off:'כבוי',rain:'גשם',spring:'מעיין מבעבע',shore:'חוף ים'};
const LABELS={focus:'ריכוז',rest:'הפסקה',long:'הפסקה ארוכה'};
const load=()=>{try{const raw=localStorage.getItem(STORAGE_KEY);return raw?parseStored(raw,Date.now()):createState(Date.now())}catch{return createState(Date.now())}};
const save=s=>{try{localStorage.setItem(STORAGE_KEY,serialize(s))}catch{}};

function NumberField({id,label,value,range,onCommit}){
 const [draft,setDraft]=useState(String(value));
 useEffect(()=>setDraft(String(value)),[value]);
 const commit=text=>{const n=Math.round(Number(text));if(text!==''&&Number.isFinite(n)&&n>=range[0]&&n<=range[1])onCommit(n)};
 return <label className="pomo-field" htmlFor={id}><span>{label}</span><input id={id} type="number" inputMode="numeric" min={range[0]} max={range[1]} value={draft} onChange={e=>{setDraft(e.target.value);commit(e.target.value)}} onBlur={()=>setDraft(String(value))}/></label>;
}

export function PomodoroTimer(){
 const [s,setS]=useState(load);
 const [now,setNow]=useState(Date.now);
 const [open,setOpen]=useState(false);
 const [notice,setNotice]=useState('');
 const ref=useRef(s);ref.current=s;

 const commit=next=>{ref.current=next;setS(next);save(next)};
 const run=(fn)=>{const t=Date.now();commit(fn(ref.current,t));setNow(t)};

 // One check that handles the 1-second tick, a returning tab and a locked phone.
 const check=()=>{
  const t=Date.now();setNow(t);
  const {state,event}=tick(ref.current,t);
  if(event){
   commit(state);
   setNotice(event==='focus-done'?`סבב ריכוז הסתיים. הגיע זמן ל${LABELS[state.mode]}.`:'ההפסקה הסתיימה. מוכנים לסבב ריכוז הבא?');
   if(state.settings.sound)playCue(state.settings.soundKind,event==='focus-done'?'break':'focus',state.settings.volume);
  }
 };
 useEffect(()=>{
  if(!s.running)return;
  const id=setInterval(check,1000);
  return()=>clearInterval(id);
 },[s.running]);
 useEffect(()=>{
  const wake=()=>{if(!document.hidden)check()};
  const sync=e=>{if(e.key===STORAGE_KEY&&e.newValue){const next=parseStored(e.newValue,Date.now());ref.current=next;setS(next)}};
  const external=()=>{const next=load();ref.current=next;setS(next)};
  document.addEventListener('visibilitychange',wake);addEventListener('focus',wake);addEventListener('storage',sync);addEventListener('pomodoro-sync',external);
  check();
  return()=>{document.removeEventListener('visibilitychange',wake);removeEventListener('focus',wake);removeEventListener('storage',sync);removeEventListener('pomodoro-sync',external)};
 },[]);

 // Ambient plays only while a focus round is running and a scene is chosen. It fades out when the round
 // ends, pauses or is reset, and stays silent in breaks. Changing scene restarts it; volume moves live.
 const amb=useRef(null),ambKind=useRef('off'),[ambOn,setAmbOn]=useState('');
 const stopAmb=(fade=1.2)=>{if(amb.current){amb.current.stop(fade);amb.current=null}ambKind.current='off';setAmbOn('')};
 const wantAmb=s.running&&s.mode==='focus'?s.settings.ambient:'off';
 useEffect(()=>{
  if(wantAmb==='off'){stopAmb();return}
  if(amb.current&&ambKind.current===wantAmb)return;
  stopAmb(0.4);
  const c=startAmbient(wantAmb,ref.current.settings.ambientVolume);
  if(c){amb.current=c;ambKind.current=wantAmb;setAmbOn(wantAmb)}
 },[wantAmb]);
 useEffect(()=>{if(amb.current)amb.current.setVolume(s.settings.ambientVolume)},[s.settings.ambientVolume]);
 useEffect(()=>()=>{if(amb.current){amb.current.stop(0.3);amb.current=null}},[]);
 const preview=useRef(null);
 const previewAmbient=()=>{if(preview.current){preview.current.stop(0.3);preview.current=null}const k=ref.current.settings.ambient;if(k==='off')return;const c=startAmbient(k,ref.current.settings.ambientVolume);if(c){preview.current=c;setTimeout(()=>{if(preview.current===c){c.stop(1);preview.current=null}},4500)}};

 const left=remaining(s,now);
 const clock=formatClock(left);
 const setting=key=>n=>run((cur,t)=>setSettings(cur,{...cur.settings,[key]:n},t));
 return <div className="pomo" data-mode={s.mode} data-running={s.running?'true':'false'} data-ambient={ambOn}>
  <div className="pomo-toast" role="status" aria-live="polite">{notice&&<><span>{notice}</span><button className="pomo-x" onClick={()=>setNotice('')} aria-label="סגירת ההודעה">×</button></>}</div>
  {open&&<section className="pomo-panel panel" aria-label="טיימר לימוד">
   <div className="pomo-head"><strong>{LABELS[s.mode]}</strong><span className="pomo-count">היום: <bdi>{s.today.count}</bdi> סבבים</span></div>
   <div className="pomo-clock" dir="ltr" aria-hidden="true">{clock}</div>
   <div className="pomo-actions">
    {s.running?<button className="secondary" onClick={()=>run(pause)}>השהיה</button>:<button className="primary" onClick={()=>{setNotice('');run(start)}}>{left<modeFull(s)?'המשך':'התחלה'}</button>}
    <button className="secondary" onClick={()=>run(reset)}>איפוס</button>
    <button className="secondary" onClick={()=>{setNotice('');run(skip)}}>דילוג</button>
   </div>
   <details className="pomo-settings">
    <summary>הגדרות</summary>
    <NumberField id="pomo-focus" label="ריכוז (דקות)" value={s.settings.focus} range={LIMITS.focus} onCommit={setting('focus')}/>
    <NumberField id="pomo-rest" label="הפסקה (דקות)" value={s.settings.rest} range={LIMITS.rest} onCommit={setting('rest')}/>
    <NumberField id="pomo-long" label="הפסקה ארוכה (דקות)" value={s.settings.long} range={LIMITS.long} onCommit={setting('long')}/>
    <NumberField id="pomo-every" label="הפסקה ארוכה אחרי כמה סבבים" value={s.settings.every} range={LIMITS.every} onCommit={setting('every')}/>
    <label className="pomo-check"><input type="checkbox" checked={s.settings.sound} onChange={e=>{const on=e.target.checked;run((cur,t)=>setSettings(cur,{...cur.settings,sound:on},t));if(on)playCue(s.settings.soundKind,'break',s.settings.volume)}}/> צליל בסיום סבב</label>
    {s.settings.sound&&<>
     <label className="pomo-field" htmlFor="pomo-kind"><span>סוג הצליל</span><select id="pomo-kind" value={s.settings.soundKind} onChange={e=>{const k=e.target.value;run((cur,t)=>setSettings(cur,{...cur.settings,soundKind:k},t));playCue(k,'break',s.settings.volume)}}>{SOUND_KINDS.map(k=><option key={k} value={k}>{SOUND_LABELS[k]}</option>)}</select></label>
     <label className="pomo-field" htmlFor="pomo-vol"><span>עוצמה</span><input id="pomo-vol" type="range" min="0" max="100" step="5" value={s.settings.volume} onChange={e=>{const v=Number(e.target.value);run((cur,t)=>setSettings(cur,{...cur.settings,volume:v},t))}}/></label>
     <button className="secondary" onClick={()=>{playCue(s.settings.soundKind,'break',s.settings.volume);setTimeout(()=>playCue(s.settings.soundKind,'focus',s.settings.volume),900)}}>השמעה לדוגמה</button>
     <p className="pomo-note">לדוגמה: צליל עולה מסמן הפסקה, צליל יורד מסמן חזרה לריכוז.</p>
    </>}
    <label className="pomo-field" htmlFor="pomo-amb"><span>צליל רקע בזמן ריכוז</span><select id="pomo-amb" value={s.settings.ambient} onChange={e=>{const k=e.target.value;run((cur,t)=>setSettings(cur,{...cur.settings,ambient:k},t))}}>{AMBIENT_SCENES.map(k=><option key={k} value={k}>{AMBIENT_LABELS[k]}</option>)}</select></label>
    {s.settings.ambient!=='off'&&<>
     <label className="pomo-field" htmlFor="pomo-ambvol"><span>עוצמת הרקע</span><input id="pomo-ambvol" type="range" min="0" max="100" step="5" value={s.settings.ambientVolume} onChange={e=>{const v=Number(e.target.value);run((cur,t)=>setSettings(cur,{...cur.settings,ambientVolume:v},t))}}/></label>
     <button className="secondary" onClick={previewAmbient}>נסו את הצליל</button>
     <p className="pomo-note">הצליל מתנגן רק בסבבי ריכוז, נעלם בהדרגה בסופם, ושותק בהפסקות.</p>
    </>}
    <button className="quiet" onClick={()=>run((cur,t)=>setSettings(cur,{...DEFAULT_SETTINGS,sound:cur.settings.sound,soundKind:cur.settings.soundKind,volume:cur.settings.volume,ambient:cur.settings.ambient,ambientVolume:cur.settings.ambientVolume},t))}>החזרה לברירת מחדל (25/5)</button>
    <p className="pomo-note">הטיימר נשמר בדפדפן הזה בלבד. אין חשבון, שרת או איסוף נתונים. מכשיר נעול עלול לעכב את הצליל, אבל זמן הסיום נשאר מדויק.</p>
   </details>
  </section>}
  <button className="pomo-chip" onClick={()=>setOpen(!open)} aria-expanded={open} aria-label={`טיימר לימוד, ${LABELS[s.mode]}, ${clock}${s.running?'':', מושהה'}`}>
   <i aria-hidden="true"/><span>{LABELS[s.mode]}</span><bdi dir="ltr">{clock}</bdi>
  </button>
 </div>;
}
function modeFull(s){return (s.mode==='focus'?s.settings.focus:s.mode==='long'?s.settings.long:s.settings.rest)*60000}
