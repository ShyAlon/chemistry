import React,{useEffect,useRef,useState} from 'react';
import {bidiElement} from '../bidi-react.js';
import {STORAGE_KEY,LIMITS,DEFAULT_SETTINGS,ALARM_GAPS,SOUND_KINDS,AMBIENT_SCENES,createState,start,pause,reset,skip,tick,remaining,setSettings,parseStored,serialize,formatClock} from './logic.js';
import {alarmAudio,playCue} from './sound.js';
import {startAlarm} from './alarm.js';
import {startAmbient} from './ambient.js';
import './pomodoro.css';

const SOUND_LABELS={bell:'פעמון',tap:'נקישה',tone:'צליל רך'};
const AMBIENT_LABELS={off:'כבוי',rain:'גשם',spring:'מעיין מבעבע',shore:'חוף ים'};
const LABELS={focus:'ריכוז',rest:'הפסקה',long:'הפסקה ארוכה'};
const load=()=>{try{const raw=localStorage.getItem(STORAGE_KEY);return raw?parseStored(raw,Date.now()):createState(Date.now())}catch{return createState(Date.now())}};
const DISMISS_KEY=`${STORAGE_KEY}:dismissed`;
const wasDismissed=end=>{try{return localStorage.getItem(DISMISS_KEY)===String(end)}catch{return false}};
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
 const panelRef=useRef(null),chipRef=useRef(null);
 const [notice,setNotice]=useState(''),[ringing,setRinging]=useState(false);
 const ref=useRef(s),audio=useRef(null),alarm=useRef(null),pending=useRef(null),mounted=useRef(true),dismissButton=useRef(null);
 const consumed=useRef(null),silenced=useRef(null);ref.current=s;

 const commit=next=>{ref.current=next;setS(next);save(next)};
 const run=(fn)=>{const t=Date.now();commit(fn(ref.current,t));setNow(t)};
 const stopAlarm=()=>{silenced.current=ref.current.completion?.end??null;alarm.current?.();alarm.current=null;setRinging(false);};
 const clearNotice=()=>{stopAlarm();setNotice('');};
 const dismiss=()=>{
  const end=ref.current.completion?.end;
  if(end!=null)try{localStorage.setItem(DISMISS_KEY,String(end))}catch{}
  clearNotice();
 };
 const prepareAudio=()=>{
  if(!audio.current||audio.current.state==='closed')audio.current=alarmAudio();
  if(audio.current&&audio.current.state!=='running')audio.current.resume().catch(()=>{});
 };

 // A deadline completes the stored round exactly once even when the timer was
 // backgrounded. The completion marker it writes lets every other open tab
 // announce the same finish; skip/reset writes carry no marker and stay quiet.
 const noticeFor=event=>event==='focus-done'?`סבב ריכוז הסתיים. הגיע זמן ל${LABELS[ref.current.mode]}.`:'ההפסקה הסתיימה. מוכנים לסבב ריכוז הבא?';
 const ring=c=>{
  if(!c||document.hidden||silenced.current===c.end)return;
  const eligible=()=>{
   const {completion,settings}=ref.current;
   return mounted.current&&!document.hidden&&completion?.end===c.end&&silenced.current!==c.end&&
    settings.sound&&settings.volume>0&&!wasDismissed(c.end)&&Date.now()-c.end<=(settings.alarmPlays-1)*settings.alarmGap*1000+1250;
  };
  if(!eligible())return;
  if(!audio.current||audio.current.state==='closed')audio.current=alarmAudio();
  // Never claim audible ownership from a hidden or audio-locked tab. Recheck
  // inside the lock: focus, sound settings or timer state may have changed.
  const attempt=()=>{
   if(!eligible()||audio.current?.state!=='running')return;
   const key=`${STORAGE_KEY}:ring`;
   const end=String(c.end);
   try{
    const raw=localStorage.getItem(STORAGE_KEY);
    const saved=raw?parseStored(raw,Date.now()):null;
    if((saved&&(saved.completion?.end!==c.end||!saved.settings.sound||saved.settings.volume===0))||localStorage.getItem(key)===end)return;
    localStorage.setItem(key,end);
   }catch{} // Storage unavailable: keep the current tab's timer usable.
   silenced.current=c.end; // do not restart from repeated focus/storage events
   const settings=ref.current.settings;
   alarm.current?.();
   alarm.current=startAlarm({end:c.end,plays:settings.alarmPlays,gap:settings.alarmGap*1000,onActive:setRinging,
    play:()=>!document.hidden&&!wasDismissed(c.end)&&audio.current?.state==='running'?playCue(settings.soundKind,c.event==='focus-done'?'break':'focus',settings.volume,audio.current):undefined});
  };
  const ready=()=>{
   if(navigator.locks?.request)navigator.locks.request(`${STORAGE_KEY}:alarm`,attempt).catch(attempt);
   else attempt(); // best effort if this browser does not have Web Locks
  };
  if(audio.current?.state==='running')ready();
  else audio.current?.resume().then(ready).catch(()=>{});
 };
 const announce=c=>{
  if(!c||consumed.current===c.end)return;
  consumed.current=c.end;
  if(wasDismissed(c.end))return;
  setNotice(noticeFor(c.event));
  ring(c);
 };
 const complete=(end)=>{
  if(!mounted.current||!ref.current.running||ref.current.endsAt!==end)return;
  const t=Date.now();
  try{const raw=localStorage.getItem(STORAGE_KEY);if(raw){const saved=parseStored(raw,t);
   if(!saved.running||saved.endsAt!==end){ref.current=saved;setS(saved);announce(saved.completion);return;}
  }}catch{}
  const {state,event}=tick(ref.current,t);if(!event)return;
  commit(state);
  announce(state.completion);
 };
 const check=()=>{
  const t=Date.now();setNow(t);
  const {running,endsAt}=ref.current;
  if(!running||t<endsAt||pending.current===endsAt)return;
  if(navigator.locks?.request){
   pending.current=endsAt;
   navigator.locks.request('spectra-focus-round-end',()=>complete(endsAt)).catch(()=>complete(endsAt))
    .finally(()=>{if(pending.current===endsAt)pending.current=null;});
  }else complete(endsAt);
 };
 useEffect(()=>{
  if(!s.running)return;
  const id=setInterval(check,1000);
  return()=>clearInterval(id);
 },[s.running]);
 useEffect(()=>{
  mounted.current=true;
  announce(ref.current.completion);
  const wake=()=>{
   if(document.hidden){if(alarm.current)stopAlarm();return;}
   const c=ref.current.completion;
   if(c&&wasDismissed(c.end))clearNotice();
   check();ring(c);
  };
  const external=()=>{
   const next=load();
   if(!next.settings.sound||next.settings.volume===0||next.completion?.end!==ref.current.completion?.end)stopAlarm();
   if(!next.completion)setNotice('');
   ref.current=next;setS(next);announce(next.completion);
  };
  const sync=e=>{
   if(e.key===STORAGE_KEY)external();
   else if(e.key===DISMISS_KEY&&ref.current.completion&&wasDismissed(ref.current.completion.end))clearNotice();
  };
  document.addEventListener('visibilitychange',wake);addEventListener('focus',wake);addEventListener('storage',sync);addEventListener('pomodoro-sync',external);
  check();
  return()=>{mounted.current=false;document.removeEventListener('visibilitychange',wake);removeEventListener('focus',wake);removeEventListener('storage',sync);removeEventListener('pomodoro-sync',external);alarm.current?.();if(audio.current&&audio.current.state!=='closed')audio.current.close().catch(()=>{});audio.current=null;};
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

 // This floating panel is non-modal. A click outside closes it without
 // consuming the click, and Escape leaves any higher modal in charge.
 useEffect(()=>{
  if(!open)return;
  const outside=e=>{
   const path=e.composedPath();
   if(!path.includes(panelRef.current)&&!path.includes(chipRef.current))setOpen(false);
  };
  const escape=e=>{
   if(e.key!=='Escape'||e.defaultPrevented||e.isComposing||e.repeat||
      document.querySelector('dialog[open],[role="dialog"][aria-modal="true"]'))return;
   e.preventDefault();
   setOpen(false);
   chipRef.current?.focus({preventScroll:true});
  };
  document.addEventListener('click',outside,true);
  document.addEventListener('keydown',escape);
  return()=>{document.removeEventListener('click',outside,true);document.removeEventListener('keydown',escape);};
 },[open]);

 const left=remaining(s,now);
 const clock=formatClock(left);
 const setting=key=>n=>run((cur,t)=>setSettings(cur,{...cur.settings,[key]:n},t));
 return <div className="pomo" data-mode={s.mode} data-running={s.running?'true':'false'} data-ambient={ambOn}>
  {open&&<section id="pomo-panel" ref={panelRef} className="pomo-panel panel" aria-label="טיימר לימוד">
   <div className="pomo-head"><strong>{LABELS[s.mode]}</strong><span className="pomo-count">היום: <bdi>{s.today.count}</bdi> סבבים</span></div>
   <div className="pomo-clock" dir="ltr" aria-hidden="true">{clock}</div>
   <div className="pomo-actions">
    {s.running?<button className="secondary" onClick={()=>run(pause)}>השהיה</button>:<button className="primary" onClick={()=>{clearNotice();if(ref.current.settings.sound)prepareAudio();run(start)}}>{left<modeFull(s)?'המשך':'התחלה'}</button>}
    <button className="secondary" onClick={()=>{clearNotice();run(reset)}}>איפוס</button>
    <button className="secondary" onClick={()=>{clearNotice();run(skip)}}>דילוג</button>
   </div>
   <details className="pomo-settings">
    <summary>הגדרות</summary>
    <NumberField id="pomo-focus" label="ריכוז (דקות)" value={s.settings.focus} range={LIMITS.focus} onCommit={setting('focus')}/>
    <NumberField id="pomo-rest" label="הפסקה (דקות)" value={s.settings.rest} range={LIMITS.rest} onCommit={setting('rest')}/>
    <NumberField id="pomo-long" label="הפסקה ארוכה (דקות)" value={s.settings.long} range={LIMITS.long} onCommit={setting('long')}/>
    <NumberField id="pomo-every" label="הפסקה ארוכה אחרי כמה סבבים" value={s.settings.every} range={LIMITS.every} onCommit={setting('every')}/>
    <label className="pomo-check"><input type="checkbox" checked={s.settings.sound} onChange={e=>{const on=e.target.checked;run((cur,t)=>setSettings(cur,{...cur.settings,sound:on},t));if(on){prepareAudio();playCue(s.settings.soundKind,'break',s.settings.volume)}else stopAlarm()}}/> צליל בסיום סבב</label>
    {s.settings.sound&&<>
     <label className="pomo-field" htmlFor="pomo-kind"><span>סוג הצליל</span><select id="pomo-kind" value={s.settings.soundKind} onChange={e=>{const k=e.target.value;run((cur,t)=>setSettings(cur,{...cur.settings,soundKind:k},t));playCue(k,'break',s.settings.volume)}}>{SOUND_KINDS.map(k=><option key={k} value={k}>{SOUND_LABELS[k]}</option>)}</select></label>
     <NumberField id="pomo-alarm-plays" label="מספר השמעות בסיום" value={s.settings.alarmPlays} range={LIMITS.alarmPlays} onCommit={setting('alarmPlays')}/>
     <label className="pomo-field" htmlFor="pomo-alarm-gap"><span>שניות בין השמעות</span><select id="pomo-alarm-gap" value={s.settings.alarmGap} onChange={e=>setting('alarmGap')(Number(e.target.value))}>{ALARM_GAPS.map(gap=><option key={gap} value={gap}>{gap}</option>)}</select></label>
     <label className="pomo-field" htmlFor="pomo-vol"><span>עוצמה</span><input id="pomo-vol" type="range" min="0" max="100" step="5" value={s.settings.volume} onChange={e=>{const v=Number(e.target.value);if(v===0)stopAlarm();run((cur,t)=>setSettings(cur,{...cur.settings,volume:v},t))}}/></label>
     <button className="secondary" onClick={()=>{playCue(s.settings.soundKind,'break',s.settings.volume);setTimeout(()=>playCue(s.settings.soundKind,'focus',s.settings.volume),900)}}>השמעה לדוגמה</button>
     <p className="pomo-note">לדוגמה: צליל עולה מסמן הפסקה, צליל יורד מסמן חזרה לריכוז.</p>
    </>}
    <label className="pomo-field" htmlFor="pomo-amb"><span>צליל רקע בזמן ריכוז</span><select id="pomo-amb" value={s.settings.ambient} onChange={e=>{const k=e.target.value;run((cur,t)=>setSettings(cur,{...cur.settings,ambient:k},t))}}>{AMBIENT_SCENES.map(k=><option key={k} value={k}>{AMBIENT_LABELS[k]}</option>)}</select></label>
    {s.settings.ambient!=='off'&&<>
     <label className="pomo-field" htmlFor="pomo-ambvol"><span>עוצמת הרקע</span><input id="pomo-ambvol" type="range" min="0" max="100" step="5" value={s.settings.ambientVolume} onChange={e=>{const v=Number(e.target.value);run((cur,t)=>setSettings(cur,{...cur.settings,ambientVolume:v},t))}}/></label>
     <button className="secondary" onClick={previewAmbient}>נסו את הצליל</button>
     <p className="pomo-note">הצליל מתנגן רק בסבבי ריכוז, נעלם בהדרגה בסופם, ושותק בהפסקות.</p>
    </>}
    <button className="quiet" onClick={()=>run((cur,t)=>setSettings(cur,{...DEFAULT_SETTINGS,sound:cur.settings.sound,soundKind:cur.settings.soundKind,volume:cur.settings.volume,alarmPlays:cur.settings.alarmPlays,alarmGap:cur.settings.alarmGap,ambient:cur.settings.ambient,ambientVolume:cur.settings.ambientVolume},t))}>החזרה לברירת מחדל (25/5)</button>
    <p className="pomo-note">הטיימר נשמר בדפדפן הזה בלבד. אין חשבון, שרת או איסוף נתונים. הצליל מופעל רק בכרטיסייה גלויה שמורשית לנגן. זמן הסיום נשמר גם כשהמסך נעול.</p>
   </details>
  </section>}
  <div className="pomo-toast">{notice&&<><span role="status" aria-live="polite">{notice}</span><div className="pomo-toast-actions">{ringing&&<button type="button" className="pomo-stop" onClick={()=>{stopAlarm();dismissButton.current?.focus()}}>השתקת הצליל</button>}<button type="button" ref={dismissButton} className="pomo-x" onClick={dismiss} aria-label="סגירת ההודעה">×</button></div></>}</div>
  <button ref={chipRef} className="pomo-chip" onClick={()=>setOpen(v=>!v)} aria-controls={open?'pomo-panel':undefined} aria-expanded={open} aria-label={`טיימר לימוד, ${LABELS[s.mode]}, ${clock}${s.running?'':', מושהה'}`}>
   <i aria-hidden="true"/><span>{LABELS[s.mode]}</span><bdi dir="ltr">{clock}</bdi>
  </button>
 </div>;
}
function modeFull(s){return (s.mode==='focus'?s.settings.focus:s.mode==='long'?s.settings.long:s.settings.rest)*60000}
