// Required: the JSX transform in this repo emits bidiElement calls for text, so every JSX file imports it.
import {bidiElement} from '../bidi-react.js';
import React,{useEffect,useMemo,useRef,useState} from 'react';
import {recordedFocus,BLOCKS,STUDY_BLOCKS,TARGET_DATE,dayKey,isStudyDay,nextStudyDay,previousStudyDay,pickerPool,assignBlocks,classify,settle,accrue,startBlock,pauseBlock,summarize,daysTo,blockMinutes,atTime,TASK_TYPES,taskType,filterTasks} from './model.js';
import {launchTimer as launchBlockTimer,pauseTimer as pauseBlockTimer} from './timer-sync.js';
import {courseOptions} from './courses.js';
import './study-day.css';
import './course-select.css';

const STATUS_LABEL={pending:'ממתין',active:'פעיל',done:'בוצע',missed:'הוחמץ',skipped:'דולג'};
const fmtSec=s=>{const m=Math.floor(s/60);return m>=60?Math.floor(m/60)+':'+String(m%60).padStart(2,'0')+' ש׳':m+' דק׳'};

// Launch the existing floating timer in its 50/10 setup, or hand it back.
// timer-sync.js keeps the user's own pomodoro settings and running rounds safe.
const launchTimer=()=>launchBlockTimer(localStorage);
const pauseTimer=()=>pauseBlockTimer(localStorage);

export function StudyDay({user,gateway,courses=[],initialTasks=null,initialDays=null}){
 const options=useMemo(()=>courseOptions(courses),[courses]);
 const courseNames=useMemo(()=>new Map(options),[options]);
 const [tasks,setTasks]=useState(initialTasks),[days,setDays]=useState(initialDays),[error,setError]=useState('');
 const [tick,setTick]=useState(Date.now());
 useEffect(()=>{const id=setInterval(()=>setTick(Date.now()),5000);return()=>clearInterval(id)},[]);
 useEffect(()=>{if(initialTasks&&initialDays)return;let live=true;(async()=>{try{const [t,d]=await Promise.all([gateway.loadTasks(),gateway.loadDay()]);if(live){setTasks(t);setDays(d)}}catch(e){if(live)setError('הטעינה נכשלה: '+(e.code||e.message||'נסו שוב'))}})();return()=>{live=false}},[gateway]);

 const now=tick,todayKey=dayKey(new Date());
 const studyToday=isStudyDay(new Date());
 const planDay=studyToday?new Date():nextStudyDay(Date.now());
 const planKey=dayKey(planDay);
 const prevDay=previousStudyDay(Date.now());
 const prevDoc=prevDay?days?.[dayKey(prevDay)]:null;

 // Carry-overs: open tasks assigned on the previous study day but not done.
 const carryOverIds=useMemo(()=>{
  if(!prevDoc||!tasks)return [];
  return Object.values(prevDoc.blocks||{}).filter(b=>b.taskId&&b.status!=='done'&&tasks[b.taskId]?.status==='open').map(b=>b.taskId);
 },[prevDoc,tasks]);

 const saveDay=async(key,data)=>{setDays(d=>({...d,[key]:data}));try{await gateway.saveDay(key,data)}catch(e){setError('השמירה נכשלה: '+(e.code||'נסו שוב'))}};
 const dayDoc=days?.[planKey]||{blocks:{}};

 const setBlock=(bid,rec)=>saveDay(planKey,{blocks:{...dayDoc.blocks,[bid]:rec}});
 const onStart=bid=>{setBlock(bid,startBlock(dayDoc.blocks[bid]||{status:'pending',focusSec:0,note:''},now));launchTimer()};
 const onPause=(bid,def)=>{setBlock(bid,pauseBlock(dayDoc.blocks[bid],now,def));pauseTimer()};
 const onDone=(bid,def)=>{const a=accrue(dayDoc.blocks[bid],now,def);const {runningSince,...rest}=a;setBlock(bid,{...rest,status:settle(a.focusSec,def)});pauseTimer()};
 const onSkip=(bid,def)=>{const a=accrue(dayDoc.blocks[bid],now,def);setBlock(bid,{taskId:a?.taskId||'',status:'skipped',focusSec:a?.focusSec||0,note:a?.note||'',skippedReason:'פגישה'});if(dayDoc.blocks[bid]?.status==='active')pauseTimer()};
 const onUnskip=bid=>{const r=dayDoc.blocks[bid];setBlock(bid,{taskId:r.taskId||'',status:'pending',focusSec:r.focusSec||0,note:r.note||''})};
 const onNote=(bid,text)=>{const r=dayDoc.blocks[bid];setBlock(bid,{...r,note:text.slice(0,200)})};
 const onReassign=(bid,taskId)=>{const r=dayDoc.blocks[bid]||{status:'pending',focusSec:0,note:''};setBlock(bid,{...r,taskId,status:'pending'})};

 // Picker (weekend planning for the next study day)
 const [checked,setChecked]=useState(null);
 const taskList=useMemo(()=>tasks?Object.entries(tasks).map(([id,t])=>({...t,id})):[],[tasks]);
 const poolWithIds=useMemo(()=>taskList.length?pickerPool(taskList,{carryOverIds}):{pool:[],carryOvers:[]},[taskList,carryOverIds]);
 const chosen=checked??poolWithIds.pool.map(t=>t.id);
 const toggle=id=>setChecked((checked??poolWithIds.pool.map(t=>t.id)).includes(id)?(checked??poolWithIds.pool.map(t=>t.id)).filter(x=>x!==id):[...(checked??poolWithIds.pool.map(t=>t.id)),id]);
 const confirmPlan=()=>{const sel=taskList.filter(t=>chosen.includes(t.id));saveDay(planKey,{blocks:assignBlocks(sel)});setChecked(null)};

 // Task list filters
 const [q,setQ]=useState(''),[fCourse,setFCourse]=useState(''),[fType,setFType]=useState('');
 // Task editor
 const emptyForm={course:'84102',title:'',minutes:50,deadline:todayKey};
 const [form,setForm]=useState(emptyForm),[editId,setEditId]=useState(null);
 const saveTaskForm=async e=>{
  e.preventDefault();
  const f=editId?{...tasks[editId],...form,minutes:Number(form.minutes)}:{...form,minutes:Number(form.minutes),status:'open',order:(taskList.reduce((m,t)=>Math.max(m,t.order||0),0))+1};
  if(!f.title.trim()||!/^\d{4}-\d{2}-\d{2}$/.test(f.deadline))return;
  const id=editId||'task-'+Date.now().toString(36);
  setTasks(t=>({...t,[id]:f}));setEditId(null);setForm(emptyForm);
  try{await gateway.saveTask(id,f)}catch(e2){setError('השמירה נכשלה: '+(e2.code||'נסו שוב'))}
 };
 const markTask=async(id,status)=>{const t={...tasks[id],status};setTasks(x=>({...x,[id]:t}));try{await gateway.saveTask(id,t)}catch(e){setError('השמירה נכשלה: '+(e.code||'נסו שוב'))}};
 const removeTask=async id=>{setTasks(x=>{const n={...x};delete n[id];return n});try{await gateway.deleteTask(id)}catch(e){setError('המחיקה נכשלה: '+(e.code||'נסו שוב'))}};

 if(error)return <main className="sd"><p className="warning" role="alert">{error}</p></main>;
 if(!tasks||!days)return <main className="sd"><p className="muted">טוען את יום הלימוד…</p></main>;

 const shownTasks=filterTasks(taskList,{q,course:fCourse,type:fType});
 const sum=summarize(dayDoc,STUDY_BLOCKS,planKey,now);
 const focusByCourse={};
 for(const b of STUDY_BLOCKS){const r=dayDoc.blocks[b.id];if(r?.taskId&&tasks[r.taskId])focusByCourse[tasks[r.taskId].course]=(focusByCourse[tasks[r.taskId].course]||0)+liveFocus(r,b)}
 // Live focus display: accrued plus the running stretch, capped at block length.
 function liveFocus(r,def){
  const cap=blockMinutes(def)*60;
  return Math.min(cap,Math.round((r.focusSec||0)+(r.status==='active'&&r.runningSince?(now-r.runningSince)/1000:0)));
 }

 return <main className="sd">
  <section className="sd-head">
   <div className="eyebrow">יום לימוד · {planKey}</div>
   <h1>{studyToday?'יום הלימוד של היום':dayDoc.blocks?.B1?'התכנית ל-'+planKey:'בחירת המטלות ל-'+planKey}</h1>
   <p className="muted">עוד {daysTo(TARGET_DATE,now)} ימים ל-31.12 · {planDay.toLocaleDateString('he-IL',{weekday:'long'})}</p>
  </section>

  {!studyToday&&!dayDoc.blocks?.B1&&<section className="sd-panel">
   <h2>המטלות המובילות לפי דדליין{poolWithIds.carryOvers.length?` (+${poolWithIds.carryOvers.length} שנגררות)` :''}</h2>
   <ul className="sd-pick">
    {poolWithIds.pool.map(t=><li key={t.id} className={poolWithIds.carryOvers.some(c=>c.id===t.id)?'carry':''}>
     <label><input type="checkbox" checked={chosen.includes(t.id)} onChange={()=>toggle(t.id)}/>
      <span className="sd-pick-title">{t.title}</span><span className="muted">{courseNames.get(t.course)||'קורס לא זמין'} · {t.minutes} דק׳ · דדליין {t.deadline}</span></label></li>)}
   </ul>
   <button className="primary sd-confirm" onClick={confirmPlan} disabled={!chosen.length}>מאשרים ומסדרים את היום</button>
  </section>}

  {(studyToday||dayDoc.blocks?.B1)&&<section className="sd-day">
   {BLOCKS.map(def=>{
    if(def.kind==='lunch')return <div key={def.id} className="sd-lunch" dir="rtl"><span dir="ltr">{def.start}–{def.end}</span> {def.label}</div>;
    const r=dayDoc.blocks[def.id],st=classify(r,def,planKey,now),task=r?.taskId?tasks[r.taskId]:null;
    return <div key={def.id} className={'sd-block sd-'+st}>
     <div className="sd-block-time" dir="ltr">{def.start}–{def.end}</div>
     <div className="sd-block-main">
      {task?<><strong>{task.title}</strong><span className="muted">{courseNames.get(task.course)||'קורס לא זמין'} · {task.minutes} דק׳</span></>:<span className="muted">אין מטלה — בחרו מהרשימה</span>}
      <label className="sd-select"><select value={r?.taskId||''} onChange={e=>onReassign(def.id,e.target.value)}>
       <option value="">— בחירת מטלה —</option>
       {taskList.filter(t=>t.status==='open').sort((a,b)=>a.deadline.localeCompare(b.deadline)).map(t=><option key={t.id} value={t.id}>{t.title}</option>)}
      </select></label>
      {def.standingOverlap&&<span className="muted sd-overlap">{def.standingOverlap}</span>}
      {st==='active'&&<span className="sd-focus" dir="ltr">⏱ {fmtSec(liveFocus(r,def))} / {blockMinutes(def)} דק׳</span>}
      {(st==='done'||st==='missed')&&<span className="muted" dir="ltr">{fmtSec(recordedFocus(r))} מתוך {blockMinutes(def)} דק׳</span>}
      {r&&(st==='done'||st==='missed'||st==='skipped')&&<input className="sd-note" placeholder="הערה בשורה אחת (רשות)" defaultValue={r.note||''} maxLength={200} onBlur={e=>e.target.value!==(r.note||'')&&onNote(def.id,e.target.value)}/>}
     </div>
     <div className="sd-block-actions">
      <span className={'sd-chip sd-chip-'+st}>{STATUS_LABEL[st]}</span>
      {st==='pending'&&r?.taskId&&<button className="quiet" onClick={()=>onStart(def.id)}>התחלה</button>}
      {st==='active'&&<button className="quiet" onClick={()=>onPause(def.id,def)}>השהיה</button>}
      {st==='active'&&<button className="quiet" onClick={()=>onDone(def.id,def)}>סיימתי</button>}
      {(st==='pending'||st==='active')&&<button className="quiet" onClick={()=>onSkip(def.id,def)}>יש לי פגישה</button>}
      {st==='skipped'&&<button className="quiet" onClick={()=>onUnskip(def.id)}>ביטול דילוג</button>}
     </div>
    </div>;
   })}
   <section className="sd-panel sd-summary">
    <h2>סיכום היום</h2>
    <div className="sd-stats">
     <span className="sd-stat done"><strong>{sum.done}</strong><small>בוצעו</small></span>
     <span className="sd-stat missed"><strong>{sum.missed}</strong><small>הוחמצו</small></span>
     <span className="sd-stat skipped"><strong>{sum.skipped}</strong><small>דולגו</small></span>
     <span className="sd-stat pending"><strong>{sum.pending}</strong><small>ממתינים</small></span>
    </div>
    <div className="sd-focus-row">{Object.keys(focusByCourse).length?Object.entries(focusByCourse).map(([c,s])=><span key={c} className="sd-focus-chip">{courseNames.get(c)||'קורס לא זמין'} · {fmtSec(s)}</span>):<span className="sd-focus-chip">עדיין 0 דק׳ ריכוז</span>}</div>
    <p className="muted">נשארו {daysTo(TARGET_DATE,now)} ימים לבוחן ולמבחן החוזר (31.12).</p>
   </section>
  </section>}

  <section className="sd-panel">
   <h2>רשימת המטלות</h2>
   <div className="sd-filters">
    <input type="search" className="sd-search" value={q} onChange={e=>setQ(e.target.value)} placeholder="חיפוש מטלה" aria-label="חיפוש מטלה"/>
    <select value={fCourse} onChange={e=>setFCourse(e.target.value)} aria-label="סינון לפי קורס"><option value="">כל הקורסים</option>{options.map(([id,n])=><option key={id} value={id}>{n}</option>)}</select>
    <select value={fType} onChange={e=>setFType(e.target.value)} aria-label="סינון לפי סוג מטלה"><option value="">כל הסוגים</option>{TASK_TYPES.map(x=><option key={x} value={x}>{x}</option>)}</select>
   </div>
   {!shownTasks.length&&<p className="muted">אין מטלות שמתאימות לחיפוש.</p>}
   <ul className="sd-tasks">
    {shownTasks.sort((a,b)=>a.status.localeCompare(b.status)||a.deadline.localeCompare(b.deadline)).map(t=><li key={t.id} className={t.status==='done'?'done':''}>
     <span className="sd-pick-title">{t.title}</span>
     <span className="muted">{courseNames.get(t.course)||'קורס לא זמין'} · {taskType(t)} · {t.minutes} דק׳ · {t.deadline}</span>
     <span className="sd-task-actions">
      {t.status==='open'?<button className="quiet" onClick={()=>markTask(t.id,'done')}>סיימתי</button>:<button className="quiet" onClick={()=>markTask(t.id,'open')}>פתיחה מחדש</button>}
      <button className="quiet" onClick={()=>{setEditId(t.id);setForm({course:t.course,title:t.title,minutes:t.minutes,deadline:t.deadline})}}>עריכה</button>
      <button className="quiet danger" onClick={()=>removeTask(t.id)}>מחיקה</button>
     </span></li>)}
   </ul>
   <form className="sd-form" onSubmit={saveTaskForm}>
    <h3>{editId?'עריכת מטלה':'מטלה חדשה'}</h3>
    <label>קורס <select className="sd-course-select" value={form.course} onChange={e=>setForm({...form,course:e.target.value})}>{options.map(([id,n])=><option key={id} value={id}>{n}</option>)}</select></label>
    <label>שם <input value={form.title} maxLength={120} onChange={e=>setForm({...form,title:e.target.value})} placeholder="מה לומדים?"/></label>
    <label>דקות <input type="number" min="5" max="600" value={form.minutes} onChange={e=>setForm({...form,minutes:e.target.value})}/></label>
    <label>דדליין <input type="date" value={form.deadline} onChange={e=>setForm({...form,deadline:e.target.value})}/></label>
    <button className="primary" type="submit">{editId?'שמירה':'הוספה'}</button>
    {editId&&<button className="quiet" type="button" onClick={()=>{setEditId(null);setForm(emptyForm)}}>ביטול</button>}
   </form>
  </section>
 </main>;
}
