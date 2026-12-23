// Required: the JSX transform in this repo emits bidiElement calls for text, so every JSX file imports it.
import {bidiElement} from '../bidi-react.js';
import React,{useMemo,useState} from 'react';
import {KINDS,MAX_EVENTS,MAX_TITLE,plannerKey,todayISO,makeEvent,addEvent,removeEvent,parseStored,serialize,daysUntil,describeDays} from './model.js';
import {proposePlan,DEFAULT_SETTINGS,validSettings} from './plan.js';
import {buildICS} from './ics.js';
import {WeekPlan} from './WeekPlan.jsx';
import './planner.css';
const DAY_NAMES=['א׳','ב׳','ג׳','ד׳','ה׳','ו׳','שבת'];
const downloadICS=blocks=>{const url=URL.createObjectURL(new Blob([buildICS(blocks)],{type:'text/calendar;charset=utf-8'}));const a=document.createElement('a');a.href=url;a.download='chemistry-study-plan.ics';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000)};

const ERRORS={title:'צריך לכתוב שם לבחינה או לבוחן.','title-long':`השם ארוך מדי (עד ${MAX_TITLE} תווים).`,kind:'צריך לבחור סוג.',course:'הקורס לא נמצא.',date:'צריך לבחור תאריך תקין.',time:'השעה לא תקינה.',full:`אפשר לשמור עד ${MAX_EVENTS} מועדים. צריך למחוק מועד כדי להוסיף.`};
const newId=()=>(globalThis.crypto?.randomUUID?.()||String(Date.now())+Math.random().toString(16).slice(2)).slice(0,64);

export function Planner({user,courses}){
 const courseIds=useMemo(()=>courses.map(c=>c.id),[courses]);
 const key=plannerKey(user.uid);
 const [events,setEvents]=useState(()=>{try{return parseStored(localStorage.getItem(key),user.uid,courseIds)}catch{return []}});
 const [form,setForm]=useState({title:'',kind:'exam',course:'',date:'',time:''});
 const [error,setError]=useState(''),[storageFailed,setStorageFailed]=useState(false);
 const today=todayISO();
 const [settings,setSettings]=useState(DEFAULT_SETTINGS),[plan,setPlan]=useState(null);
 const toggleDay=d=>{setPlan(null);setSettings(x=>({...x,days:x.days.includes(d)?x.days.filter(y=>y!==d):[...x.days,d].sort()}))};
 const setField=k=>e=>{setPlan(null);setSettings(x=>({...x,[k]:k==='blockMinutes'?Number(e.target.value):e.target.value}))};
 const settingsOk=validSettings(settings);
 const propose=()=>setPlan(settingsOk?proposePlan({events,today,settings}):null);
 const commit=next=>{setPlan(null);setEvents(next);try{localStorage.setItem(key,serialize(user.uid,next));setStorageFailed(false)}catch{setStorageFailed(true)}};
 const set=k=>e=>setForm({...form,[k]:e.target.value});
 const submit=e=>{
  e.preventDefault();
  const r=makeEvent(form,{courseIds,id:newId()});
  if(!r.ok){setError(ERRORS[r.error]||'הפרטים לא תקינים.');return}
  const a=addEvent(events,r.event);
  if(!a.ok){setError(ERRORS[a.error]);return}
  setError('');commit(a.events);setForm({...form,title:'',date:'',time:''});
 };
 const upcoming=events.filter(x=>x.date>=today),past=events.filter(x=>x.date<today);
 const courseName=id=>courses.find(c=>c.id===id)?.name||'';
 const row=x=>{const n=daysUntil(x.date,today);return <li key={x.id} className={'planner-item'+(n<0?' past':'')+(n<=3&&n>=0?' soon':'')}>
  <div className="planner-item-main"><strong className="planner-title"><bdi>{x.title}</bdi></strong><span className="planner-meta">{KINDS[x.kind]}{x.course&&<> · {courseName(x.course)}</>}</span></div>
  <div className="planner-when"><span className="planner-count">{describeDays(n)}</span><span className="planner-date" dir="ltr">{x.date}{x.time&&' '+x.time}</span></div>
  <button type="button" className="quiet planner-remove" aria-label={'מחיקת '+x.title} onClick={()=>commit(removeEvent(events,x.id))}>מחיקה</button>
 </li>};
 return <main className="planner">
  <div className="eyebrow"><span/> תכנון למידה</div>
  <h1>המועדים שלי</h1>
  <p className="planner-lead">כותבים כאן מתי הבחינות והבחנים, ורואים כמה זמן נשאר. אפשר גם לקבל הצעת לוח לימוד ולהוריד אותה כקובץ יומן.</p>
  <form className="planner-form panel" onSubmit={submit} noValidate>
   <label>שם<input type="text" value={form.title} maxLength={MAX_TITLE} onChange={set('title')} autoComplete="off"/></label>
   <label>סוג<select value={form.kind} onChange={set('kind')}>{Object.entries(KINDS).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select></label>
   <label>קורס<select value={form.course} onChange={set('course')}><option value="">ללא קורס</option>{courses.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
   <label>תאריך<input type="date" dir="ltr" value={form.date} onChange={set('date')} min="2000-01-01" max="2100-12-31"/></label>
   <label>שעה (לא חובה)<input type="time" dir="ltr" value={form.time} onChange={set('time')}/></label>
   <button className="primary" type="submit">הוספה</button>
   {error&&<p role="alert" className="warning planner-error">{error}</p>}
  </form>
  {storageFailed&&<p role="alert" className="warning">השמירה במכשיר נכשלה. המועדים יאבדו כשסוגרים את הדף.</p>}
  <section aria-label="מועדים קרובים"><h2>קרובים</h2>{upcoming.length?<ul className="planner-list">{upcoming.map(row)}</ul>:<p className="muted">אין מועדים קרובים. אפשר להוסיף למעלה.</p>}</section>
  {past.length>0&&<section aria-label="מועדים שעברו"><h2>עברו</h2><ul className="planner-list">{past.map(row)}</ul></section>}
  <section className="planner-plan panel" aria-label="הצעת לוח לימוד"><h2>הצעת לוח לימוד</h2>
   <p className="muted">הלוח נבנה אחורה מכל מועד קרוב. בוחרים באילו ימים ובאילו שעות נוח ללמוד, והאתר מציע מקטעי לימוד. המקטעים לא נכנסים ליומן לבד: אפשר להוריד קובץ ויומן יודע לייבא אותו.</p>
   <fieldset className="planner-days"><legend>ימי לימוד</legend>{DAY_NAMES.map((n,d)=><label key={d} className="planner-day"><input type="checkbox" checked={settings.days.includes(d)} onChange={()=>toggleDay(d)}/><span>{n}</span></label>)}</fieldset>
   <div className="planner-settings"><label>משעה<input type="time" dir="ltr" value={settings.start} onChange={setField('start')}/></label><label>עד שעה<input type="time" dir="ltr" value={settings.end} onChange={setField('end')}/></label><label>אורך מקטע<select value={settings.blockMinutes} onChange={setField('blockMinutes')}>{[30,45,60,90].map(m=><option key={m} value={m}>{m} דקות</option>)}</select></label></div>
   {!settingsOk&&<p role="alert" className="warning">צריך לבחור לפחות יום אחד, ושעת הסיום צריכה להיות אחרי שעת ההתחלה.</p>}
   <button type="button" className="primary" disabled={!settingsOk||!upcoming.length} onClick={propose}>הצעת לוח</button>
   {!upcoming.length&&<p className="muted">קודם מוסיפים מועד קרוב.</p>}
   {plan&&(plan.blocks.length?<><ul className="planner-list planner-blocks">{plan.blocks.map((b,i)=><li key={i} className="planner-item"><div className="planner-item-main"><strong className="planner-title"><bdi>{b.title}</bdi></strong></div><div className="planner-when"><span className="planner-date" dir="ltr">{b.date} {b.start}-{b.end}</span></div></li>)}</ul>{Object.keys(plan.short).length>0&&<p role="status" className="warning">לא נמצא מקום לכל המקטעים: {Object.entries(plan.short).map(([id,n])=>{const ev=events.find(x=>x.id===id);return (ev?ev.title:'')+' (חסרים '+n+')'}).join(', ')}. אפשר להוסיף ימים או להרחיב את השעות.</p>}<button type="button" className="quiet planner-download" onClick={()=>downloadICS(plan.blocks)}>הורדת קובץ יומן (‎.ics)</button></>:<p role="status" className="warning">לא נמצאו מקטעים פנויים לפני המועדים. אפשר להוסיף ימים או להרחיב את השעות.</p>)}
  </section>
  <WeekPlan courses={courses}/>
  <p className="picker-privacy"><span className="live-dot"/> המועדים נשמרים רק במכשיר הזה, לפי החשבון המחובר. הם לא נשלחים לשום מקום ולא מחוברים ליומן. קובץ היומן נוצר בדפדפן ויורד למכשיר.</p>
 </main>;
}
