import React,{useEffect,useRef,useState} from 'react';
import {bidiElement} from '../bidi-react.js';
import {STORAGE_KEY,LIMITS,DEFAULT_SETTINGS,createState,start,pause,reset,skip,tick,remaining,setSettings,parseStored,serialize,formatClock} from './logic.js';
import './pomodoro.css';

const LABELS={focus:'ריכוז',rest:'הפסקה',long:'הפסקה ארוכה'};
const load=()=>{try{const raw=localStorage.getItem(STORAGE_KEY);return raw?parseStored(raw,Date.now()):createState(Date.now())}catch{return createState(Date.now())}};
const save=s=>{try{localStorage.setItem(STORAGE_KEY,serialize(s))}catch{}};

// Two soft beeps. Only runs after the user switched the chime on (that tap is the
// gesture browsers require), so nothing ever plays by surprise.
function chime(){
 try{
  const Ctx=window.AudioContext||window.webkitAudioContext;if(!Ctx)return;
  const ctx=new Ctx();
  [0,0.32].forEach(at=>{
   const o=ctx.createOscillator(),g=ctx.createGain();
   o.type='sine';o.frequency.value=880;o.connect(g);g.connect(ctx.destination);
   const t=ctx.currentTime+at;g.gain.setValueAtTime(0.0001,t);g.gain.exponentialRampToValueAtTime(0.2,t+0.03);g.gain.exponentialRampToValueAtTime(0.0001,t+0.25);
   o.start(t);o.stop(t+0.28);
  });
  setTimeout(()=>ctx.close().catch(()=>{}),900);
 }catch{}
}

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
   if(state.settings.sound)chime();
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
  document.addEventListener('visibilitychange',wake);addEventListener('focus',wake);addEventListener('storage',sync);
  check();
  return()=>{document.removeEventListener('visibilitychange',wake);removeEventListener('focus',wake);removeEventListener('storage',sync)};
 },[]);

 const left=remaining(s,now);
 const clock=formatClock(left);
 const setting=key=>n=>run((cur,t)=>setSettings(cur,{...cur.settings,[key]:n},t));
 return <div className="pomo" data-mode={s.mode} data-running={s.running?'true':'false'}>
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
    <label className="pomo-check"><input type="checkbox" checked={s.settings.sound} onChange={e=>{const on=e.target.checked;run((cur,t)=>setSettings(cur,{...cur.settings,sound:on},t));if(on)chime()}}/> צליל בסיום סבב</label>
    <button className="quiet" onClick={()=>run((cur,t)=>setSettings(cur,{...DEFAULT_SETTINGS,sound:cur.settings.sound},t))}>החזרה לברירת מחדל (25/5)</button>
    <p className="pomo-note">הטיימר נשמר בדפדפן הזה בלבד. אין חשבון, שרת או איסוף נתונים. מכשיר נעול עלול לעכב את הצליל, אבל זמן הסיום נשאר מדויק.</p>
   </details>
  </section>}
  <button className="pomo-chip" onClick={()=>setOpen(!open)} aria-expanded={open} aria-label={`טיימר לימוד, ${LABELS[s.mode]}, ${clock}${s.running?'':', מושהה'}`}>
   <i aria-hidden="true"/><span>{LABELS[s.mode]}</span><bdi dir="ltr">{clock}</bdi>
  </button>
 </div>;
}
function modeFull(s){return (s.mode==='focus'?s.settings.focus:s.mode==='long'?s.settings.long:s.settings.rest)*60000}
