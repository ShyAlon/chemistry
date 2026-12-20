import React,{useEffect,useId,useMemo,useRef,useState} from 'react';
import {bidiElement} from '../bidi-display.js';
import {acceptsDemoFile,appendDemo,demoTrail,idle,nextDemoEvent,readDemo} from './worksheet-preview.js';
import './worksheet-preview.css';

const names={uploading:'העלאה',processing:'עיבוד',validating:'אימות',done:'סיום'};
const statuses={pending:'ממתין',current:'בביצוע',complete:'הושלם',paused:'נעצר',failed:'נכשל'};
const explanations={
 idle:'בחרו קובץ הדגמה כדי להתחיל.',
 uploading:'קוראים את קובץ ההדגמה במכשיר. הקובץ אינו נשלח.',
 lookup:'בודקים אם כבר קיים פתרון מאומת. אין פנייה ל־Copilot.',
 offer:'אין התאמה במאגר. בדקו את השאלה לפני יצירה.',
 generating:'מדמים יצירת טיוטה. אין פנייה ל־Copilot ואין חיוב.',
 validating:'בודקים שהפתרון מתאים לשאלה ולמבנה הטיוטה.',
 done:'הטיוטה מוכנה לבדיקה. היא עדיין לא נשמרה.',
 saved:'שמירת הדגמה בלבד. דבר לא נכתב לחשבון.',
 'credits-before':'אין קרדיטים זמינים ל־Copilot. היצירה לא התחילה. אפשר לנסות אחרי חידוש הקרדיטים.',
 'credits-during':'הקרדיטים אזלו במהלך היצירה. לא נשמר פתרון חלקי ולא ננסה שוב אוטומטית.',
 'credit-unknown':'לא הצלחנו לאמת את יתרת הקרדיטים. היצירה לא התחילה. בדקו את החשבון ונסו שוב.',
 'validation-failure':'האימות נכשל. הטיוטה לא זמינה ולא נשמר דבר.',
};
const choices=[['connected','GitHub מחובר'],['disconnected','GitHub לא מחובר'],['credits-before','אין קרדיטים לפני ההתחלה'],['credits-during','אזילת קרדיטים במהלך היצירה'],['credit-unknown','יתרת קרדיטים לא ידועה'],['reuse','פתרון מוכן לשימוש חוזר'],['validation-failure','האימות נכשל']];
const disconnected='כדי ליצור פתרון, התחברו ל־GitHub דרך Copilot במחשב ה־Mac.';
const mayShowQuestion=['offer','generating','validating','done','saved','credits-before','credits-during','credit-unknown','validation-failure'];
const hasIssue=['credits-before','credits-during','credit-unknown','validation-failure'];

export default function WorksheetPreview({scope}){
 const section=useId(),hint=useId(),key='spectra-demo-worksheet-v1:'+scope;
 const [run,setRun]=useState(()=>{try{return readDemo(JSON.parse(sessionStorage.getItem(key)));}catch{return idle;}});
 const [scenario,setScenario]=useState(run.scenario??'connected'),[problem,setProblem]=useState(''),[open,setOpen]=useState(Boolean(run.events.length)),[reviewed,setReviewed]=useState(false);
 const fileRead=useRef(0);
 const formatter=useMemo(()=>new Intl.DateTimeFormat(document.documentElement.lang||'he',{dateStyle:'short',timeStyle:'medium'}),[]);
 const zone=formatter.resolvedOptions().timeZone;
 const time=ms=><time dateTime={new Date(ms).toISOString()} dir="auto">{formatter.format(ms)}</time>;
 const advance=event=>setRun(prev=>appendDemo(prev,event,Math.max(Date.now(),prev.events.at(-1)?.at??0)));
 const start=()=>{fileRead.current++;setProblem('');setReviewed(false);setRun(appendDemo({...idle,scenario},'start',Date.now()));};
 const choose=async e=>{const file=e.currentTarget.files?.[0];e.currentTarget.value='';if(!file)return;const read=++fileRead.current;setProblem('');try{const accepted=await acceptsDemoFile(file);if(read!==fileRead.current)return;if(accepted)start();else setProblem('בשלב הזה אפשר לבחור רק את קובץ ההדגמה. הקובץ לא הועלה או נשמר.');}catch{if(read===fileRead.current)setProblem('לא ניתן לקרוא את קובץ ההדגמה. דבר לא נשמר.');}};
 useEffect(()=>()=>{fileRead.current++;},[]);
 useEffect(()=>{try{if(run.events.length)sessionStorage.setItem(key,JSON.stringify({scenario:run.scenario,events:run.events}));else sessionStorage.removeItem(key);}catch{}},[key,run]);
 useEffect(()=>{const event=nextDemoEvent(run.phase);if(!event)return;const timer=setTimeout(()=>advance(event),350);return()=>clearTimeout(timer);},[run]);
 const noConnection=run.scenario==='disconnected';
 const reused=run.scenario==='reuse'&&['validating','done','saved'].includes(run.phase);
 const done=['done','saved'].includes(run.phase);
 return <section className="panel ws-demo" aria-labelledby={section} lang="he">
  <div className="ws-heading"><h2 id={section}>העלאת דף תרגילים</h2><span className="ws-tag">הדגמה בלבד</span></div>
  {!open&&<button className="secondary ws-start" type="button" onClick={()=>setOpen(true)}>פתיחת הדגמת העלאה</button>}
  {open&&<>
   <p>התצוגה משתמשת בקובץ לדוגמה בלבד. היא לא שולחת קבצים, פונה ל־Copilot או שומרת בחשבון.</p>
   <label className="ws-scenario">מצב להדגמה<select value={scenario} onChange={e=>{fileRead.current++;setScenario(e.currentTarget.value);setRun(idle);setReviewed(false);setProblem('');}}>{choices.map(([value,label])=><option value={value} key={value}>{label}</option>)}</select></label>
   <div className="ws-buttons"><button className="secondary ws-sample" type="button" onClick={start}>שימוש בקובץ לדוגמה</button><label className="ws-picker"><span>בחירת קובץ <bdi>PDF</bdi> לדוגמה</span><input type="file" accept="application/pdf" onChange={choose}/></label></div>
   {problem&&<p role="alert" className="ws-warning">{problem}</p>}
   <h3>מעקב אחר התהליך</h3><p className="ws-zone">שעות מקומיות בהדגמה · <bdi>{zone}</bdi></p>
   <ol className="ws-trail" aria-label="שלבי העלאה, עיבוד, אימות וסיום">
    {demoTrail(run).map(({id,status,start:from,end})=><li key={id} data-stage={id} data-status={status} aria-current={status==='current'?'step':undefined}>
     <div className="ws-stage-main"><span>{names[id]}</span><span className="ws-state">{statuses[status]}</span></div>
     {from!==undefined&&<div className="ws-times"><span>{id==='done'?'שעה: ':'התחלה: '}{time(from)}</span>{end!==undefined&&<span>{status==='complete'?'סיום: ':'עדכון: '}{time(end)}</span>}</div>}
    </li>)}
   </ol>
   <p className={hasIssue.includes(run.phase)?'ws-warning':'ws-message'} data-phase={run.phase} role="status" aria-live="polite">{explanations[run.phase]}</p>
   {reused&&<p className="ws-reused">נעשה שימוש בפתרון מאומת · 0 קרדיטים של Copilot</p>}
   {mayShowQuestion.includes(run.phase)&&<div className="ws-question"><h3>שאלה לדוגמה</h3><p>בקופסה יש 3 כדורים. הוסיפו 2. כמה כדורים יש עכשיו?</p></div>}
   {run.phase==='offer'&&<div className="ws-generate-actions"><span className="ws-help"><button type="button" className="primary ws-generate" aria-disabled={noConnection} aria-describedby={noConnection?hint:undefined} onClick={()=>{if(!noConnection)advance('generate');}}>יצירת פתרון בהדגמה</button>{noConnection&&<span id={hint} role="tooltip" className="ws-tooltip">{disconnected}</span>}</span></div>}
   {done&&<div className="ws-result"><h3>טיוטה בהדגמה</h3><p>יש 5 כדורים: <bdi>3 + 2 = 5</bdi>.</p>
    {run.phase==='done'?<div className="ws-buttons"><label><input type="checkbox" checked={reviewed} onChange={e=>setReviewed(e.target.checked)}/> בדקתי את הטיוטה לדוגמה</label><button type="button" className="secondary ws-demo-save" disabled={!reviewed} onClick={()=>advance('save-demo')}>שמירת הדגמה</button></div>:<p className="ws-saved">נרשמה שמירת הדגמה במכשיר · {time(run.events.at(-1).at)}</p>}
   </div>}
  </>}
 </section>;
}
