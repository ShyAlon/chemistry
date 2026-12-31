import React,{useEffect,useMemo,useRef,useState} from 'react';
import {createPortal} from 'react-dom';
import {bidiElement} from '../bidi-display.js';
import {diagnostics,describeEntry,summarize} from './save-log.js';
import './save-log.css';

const phaseLabels={loading:'טוענים התקדמות',syncing:'מסנכרנים',saved:'נשמר בחשבון',device:'נשמר במכשיר',attention:'נדרשת בדיקה'};

// Everything the save path did, in one place he can read on a phone and copy
// into a message. Identifier-only: record, question index, outcome, error code.
export function SaveLogDialog({onClose}){
 const [version,setVersion]=useState(0),[notice,setNotice]=useState('');
 const close=useRef(),text=useRef();
 useEffect(()=>diagnostics.subscribe(()=>setVersion(v=>v+1)),[]);
 useEffect(()=>{close.current?.focus();const esc=e=>{if(e.key==='Escape'){e.preventDefault();onClose()}};document.addEventListener('keydown',esc);return()=>document.removeEventListener('keydown',esc)},[onClose]);
 const snapshot=diagnostics.snapshot(),entries=useMemo(()=>diagnostics.entries(),[version]);
 const groups=useMemo(()=>summarize(entries),[entries]);
 const body=useMemo(()=>diagnostics.text({phase:snapshot?.phase,pending:snapshot?.pending,blocked:snapshot?.blocked}),[version,snapshot?.phase,snapshot?.pending,snapshot?.blocked]);
 const rows=useMemo(()=>entries.slice(-50).map(describeEntry).reverse(),[entries]);
 const deniedOnly=Boolean(snapshot?.blocked>0&&snapshot.blockedItems?.length&&snapshot.blockedItems.every(item=>item.code==='permission-denied'));
 const copy=async()=>{
  try{await navigator.clipboard.writeText(body);setNotice('הועתק ללוח')}
  catch{try{text.current?.focus();text.current?.select();setNotice(document.execCommand('copy')?'הועתק ללוח':'סמנו את הטקסט והעתיקו ידנית')}catch{setNotice('סמנו את הטקסט והעתיקו ידנית')}}
 };
 return createPortal(<div className="save-log-backdrop" onPointerDown={event=>{if(event.target===event.currentTarget)onClose()}}>
  <section className="save-log panel" role="dialog" aria-modal="true" aria-labelledby="save-log-title">
   <header className="save-log-head"><h2 id="save-log-title">יומן שמירות (אבחון)</h2><button ref={close} className="quiet save-log-close" onClick={onClose} aria-label="סגירת היומן">✕</button></header>
   <p className="save-log-state" role="status">מצב: {phaseLabels[snapshot?.phase]||snapshot?.phase||'לא ידוע'}{snapshot?` · ${snapshot.pending} ממתינים · ${snapshot.blocked} נדחו`:''}{diagnostics.storageFailed?' · האחסון המקומי אינו זמין':''}</p>
   {groups.length>0&&<ul className="save-log-groups" aria-label="שמירות שלא נשמרו בחשבון">{groups.slice(0,5).map(group=><li key={group.record+group.code}><bdi dir="ltr">{group.record}{group.question?` · שאלה ${group.question}`:''}</bdi><span>{group.code}</span><span>{group.count}</span></li>)}</ul>}
   <div className="save-log-actions"><button className="primary" onClick={copy}>העתקת היומן</button><button className="secondary" disabled={deniedOnly} title={deniedOnly?'השרת דחה את השמירה. ננסה שוב אוטומטית בביקור הבא.':undefined} onClick={()=>void diagnostics.retry()}>ניסיון סנכרון נוסף</button><button className="secondary" onClick={()=>{diagnostics.clear();setNotice('היומן נוקה')}}>ניקוי היומן</button>{notice&&<span className="save-log-notice" role="status">{notice}</span>}</div>
   <textarea ref={text} className="save-log-text" readOnly value={body} aria-label="טקסט היומן להעתקה" onFocus={event=>event.target.select()}/>
   <ol className="save-log-rows" aria-label="הרשומות האחרונות">{rows.map((row,index)=><li key={index}><bdi dir="ltr">{row}</bdi></li>)}</ol>
   <p className="save-log-note">נשמר במכשיר בלבד: עד 200 רשומות או 14 יום. אין בו תשובות, שאלות או טקסט שכתבתם.</p>
  </section>
 </div>,document.body);
}
