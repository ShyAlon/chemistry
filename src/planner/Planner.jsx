// Required: the JSX transform in this repo emits bidiElement calls for text, so every JSX file imports it.
import {bidiElement} from '../bidi-react.js';
import React,{useMemo,useState} from 'react';
import {KINDS,MAX_EVENTS,MAX_TITLE,plannerKey,todayISO,makeEvent,addEvent,removeEvent,parseStored,serialize,daysUntil,describeDays} from './model.js';
import './planner.css';

const ERRORS={title:'צריך לכתוב שם לבחינה או לבוחן.','title-long':`השם ארוך מדי (עד ${MAX_TITLE} תווים).`,kind:'צריך לבחור סוג.',course:'הקורס לא נמצא.',date:'צריך לבחור תאריך תקין.',time:'השעה לא תקינה.',full:`אפשר לשמור עד ${MAX_EVENTS} מועדים. צריך למחוק מועד כדי להוסיף.`};
const newId=()=>(globalThis.crypto?.randomUUID?.()||String(Date.now())+Math.random().toString(16).slice(2)).slice(0,64);

export function Planner({user,courses}){
 const courseIds=useMemo(()=>courses.map(c=>c.id),[courses]);
 const key=plannerKey(user.uid);
 const [events,setEvents]=useState(()=>{try{return parseStored(localStorage.getItem(key),user.uid,courseIds)}catch{return []}});
 const [form,setForm]=useState({title:'',kind:'exam',course:'',date:'',time:''});
 const [error,setError]=useState(''),[storageFailed,setStorageFailed]=useState(false);
 const today=todayISO();
 const commit=next=>{setEvents(next);try{localStorage.setItem(key,serialize(user.uid,next));setStorageFailed(false)}catch{setStorageFailed(true)}};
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
  <p className="planner-lead">כותבים כאן מתי הבחינות והבחנים, ורואים כמה זמן נשאר. בשלבים הבאים נוסיף הצעת לוח לימוד שמתחשבת בשעות הפנויות ביומן.</p>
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
  <p className="picker-privacy"><span className="live-dot"/> המועדים נשמרים רק במכשיר הזה, לפי החשבון המחובר. הם לא נשלחים לשום מקום ולא מחוברים ליומן.</p>
 </main>;
}
