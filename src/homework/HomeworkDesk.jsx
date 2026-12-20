import React,{Suspense,useEffect,useId,useMemo,useRef,useState} from 'react';
import {bidiElement} from '../bidi-display.js';
import {auth,db} from '../firebase-init.js';
import {Formula} from '../Formula.js';
import {ConceptScope,ConceptText} from '../ConceptText.jsx';
import {conceptMatches} from '../concept-terms.js';
import {homeworkHref,linkedTopics,MAX_PACKET_BYTES,parseHomework} from './contract.js';
import {homeworkStore} from './store.js';
import './homework.css';
import WorksheetPreview from './worksheet-preview-entry.js';
const err=e=>e?.message==='packet-already-exists'?'כבר קיים דף עם אותו מזהה. לא דרסנו אותו.':'לא ניתן להשלים את הפעולה. בדקו את החיבור ונסו שוב.';
const providerLabel={manual:'פתרון שנערך ידנית', 'github-copilot':'טיוטה מ־GitHub Copilot', 'microsoft-copilot':'טיוטה מ־Microsoft Copilot'};
function OrbitalDiagram({diagram:d}){
 const viewport=useRef(null),id=useId();
 const focusColumn=i=>{const view=viewport.current,target=view?.firstElementChild?.children[i];if(!view||!target)return;const c=target.getBoundingClientRect(),v=view.getBoundingClientRect();view.scrollLeft+=c.left-v.left-(v.width-c.width)/2;};
 const orbitalLabel=text=>text.split(/(_[xyz])/u).map((part,i)=>part.match(/^_[xyz]$/u)?<sub key={i}>{part.slice(1)}</sub>:part);
 const aligned=d.columns[0].levels[0].row!==undefined;
 const rows=aligned?Math.max(...d.columns.flatMap(c=>c.levels.map(l=>l.row))):0;
 return <figure className="hw-orbitals" dir="ltr"><figcaption dir="auto">{d.title}</figcaption><p className="muted" dir="rtl">תרשים סכמטי, לא בקנה מידה. האנרגיה עולה כלפי מעלה{aligned?' בסולם האיכותי המשותף':' בכל עמודה'}. אפשר לגלול הצידה.</p>
  {d.columns.length===3&&<div className="hw-orbitals-steps" role="group" aria-label="ניווט בין עמודות התרשים">{['שמאל','מרכז','ימין'].map((side,i)=><button key={side} type="button" className="quiet" aria-controls={id} aria-label={'הצגת העמודה: '+d.columns[i].label} onClick={()=>focusColumn(i)}>{side}</button>)}</div>}
  <div id={id} ref={viewport} className="hw-orbitals-scroll" role="region" tabIndex={0} aria-label={d.title}><div className={'hw-orbitals-columns'+(aligned?' hw-orbitals-aligned':'')} style={aligned?{gridTemplateRows:`repeat(${rows+1}, minmax(2.4rem,auto))`}:undefined}>{d.columns.map((c,i)=><section key={i} aria-label={c.label} style={aligned?{gridColumn:i+1}:undefined}>
   <h4 dir="auto">{c.label}</h4><ol role="list">{c.levels.map((l,j)=><li role="listitem" key={j} style={aligned?{gridRow:l.row}:undefined} data-energy-row={l.row}><bdi>{orbitalLabel(l.label)}</bdi><span className="hw-orbital-boxes">{l.orbitals.map((o,k)=><span key={k} aria-label={o===0?'אורביטל ריק':o===1?'אלקטרון אחד':'שני אלקטרונים מזווגים'} role="img">{o===0?'':o===1?'↑':'↑↓'}</span>)}</span></li>)}</ol>
  </section>)}</div></div>
 </figure>;
}
function HomeworkProse({course,text}){
 const allowed=[...new Set(conceptMatches(text,course).flatMap(x=>x.slug?[x.slug]:[]))];
 return <ConceptScope course={course} allowed={allowed}><ConceptText text={text} renderPlain={part=>bidiElement('span',null,part)}/></ConceptScope>;
}
export function HomeworkBacklinks({user,course,topicId,term}){
 const [state,setState]=useState({loading:true});
 useEffect(()=>{let current=true;const store=homeworkStore(user.uid,course,{db,account:()=>auth.currentUser});(term?store.listForTerm(term):store.list(topicId)).then(data=>{if(current)setState({data});},()=>{if(current)setState({failed:true});});return()=>{current=false;};},[user.uid,course,topicId,term]);
 return state.loading?<p role="status">טוענים דפים פרטיים…</p>:state.failed?<p role="alert">לא ניתן לקרוא דפים פרטיים כרגע.</p>:state.data.length?<ul className="hw-related-list">{state.data.map(p=><li key={p.id}><a dir="auto" href={homeworkHref(p.course||course,p.id)}>{p.title}</a></li>)}</ul>:<p className="muted">אין דפים שמקושרים לפריט הזה בין 40 הדפים הראשונים שנבדקו בחשבון.</p>;
}
function TopicLinks({course,ids,question=false}){
 const topics=ids.map(id=>course.topics.find(t=>t.id===id)).filter(Boolean);
 return topics.length?<nav aria-label={question?"שיעורים לשאלה הזאת":"נושאים קשורים בספקטרה"} className={question?"hw-question-topics":"hw-topic-links"}><strong>{question?"שיעורים לשאלה הזאת":"לומדים את הנושאים בספקטרה"}</strong><ul>{topics.map(t=><li key={t.id}><a href={'#course/'+course.id+'/'+t.id}>{t.name}</a></li>)}</ul></nav>:null;
}
function HomeworkSources({sources}){
 return sources?.length?<details className="hw-sources"><summary>מקורות ובדיקות</summary><ol>{sources.map(({label,url},i)=><li key={i} dir="auto">{url?<a href={url} target="_blank" rel="noreferrer noopener">{label}</a>:label}</li>)}</ol></details>:null;
}
function Questions({packet,course,review}){
 const prefix=review?'hw-preview-':'hw-study-';
 const jump=id=>{const el=document.getElementById(prefix+id);if(el){el.focus({preventScroll:true});el.scrollIntoView({block:'start'});}};
 return <>{packet.questions.length>1&&<nav className="hw-jump" aria-label="מעבר לשאלה"><ol>{packet.questions.map((q,i)=><li key={q.id}><button type="button" className="quiet" aria-label={q.title} onClick={()=>jump(q.id)}>שאלה {i+1}</button></li>)}</ol></nav>}<ol className="hw-questions">{packet.questions.map(q=><li key={q.id} className="panel hw-question">
  <h2 id={prefix+q.id} tabIndex={-1} dir="auto">{q.title}</h2><p dir="auto">{<HomeworkProse course={packet.course} text={q.prompt}/>}</p>{q.topics?.length>0&&<TopicLinks course={course} ids={q.topics} question/>}
  <details open={review||undefined}><summary>הסבר ופתרון בשלבים</summary><ol>{q.steps.map((s,i)=><li key={i}><h3 dir="auto">{s.label}</h3><p dir="auto">{<HomeworkProse course={packet.course} text={s.text}/>}</p>{s.math&&<Formula text={s.math}/>} {s.diagram&&<OrbitalDiagram diagram={s.diagram}/>}</li>)}</ol>
   <h3>תשובה</h3><p dir="auto">{<HomeworkProse course={packet.course} text={q.answer}/>}</p><h3>בדיקה עצמית</h3><p dir="auto">{<HomeworkProse course={packet.course} text={q.check}/>}</p>
   {q.uncertainties.length>0&&<aside><h3>נדרש אימות מול השאלה</h3><ul>{q.uncertainties.map((x,i)=><li dir="auto" key={i}>{x}</li>)}</ul></aside>}
  </details></li>)}</ol></>;
}
export function HomeworkDesk({user,course,id}){
 const store=useMemo(()=>homeworkStore(user.uid,course.id,{db,account:()=>auth.currentUser}),[user.uid,course.id]);
 const [state,setState]=useState({loading:true}),[draft,setDraft]=useState(null),[reviewed,setReviewed]=useState(false),[problem,setProblem]=useState(''),[busy,setBusy]=useState(false),[reload,setReload]=useState(0),[askDelete,setAskDelete]=useState(false);const selection=useRef(0);
 useEffect(()=>{let current=true;setState({loading:true});setProblem('');setAskDelete(false);(id?store.get(id):store.list()).then(data=>{if(current)setState({loading:false,data});},()=>{if(current)setState({loading:false,failed:true});});return()=>{current=false;selection.current++;};},[id,store,reload]);
 const preview=async event=>{const f=event.target.files?.[0];event.target.value='';const turn=++selection.current;setDraft(null);setReviewed(false);setProblem('');if(!f)return;
  try{if(f.size>MAX_PACKET_BYTES)throw Error('packet-size');const p=parseHomework(await f.text(),course.id);if(linkedTopics(p).some(id=>!course.topics.some(t=>t.id===id)))throw Error('packet-topics');if(selection.current===turn)setDraft(p);}catch{if(selection.current===turn)setProblem('הקובץ אינו דף שיעורי בית תקין לקורס הזה. דבר לא נשמר.');}};
 const save=async()=>{if(busy||!draft||!reviewed)return;const p=draft;setBusy(true);setProblem('');try{await store.save(p);setDraft(null);setReviewed(false);location.hash=homeworkHref(course.id,p.id);}catch(e){setProblem(err(e));}finally{setBusy(false);}};
 const remove=async()=>{if(busy||!id)return;setBusy(true);setProblem('');try{await store.remove(id);location.hash=homeworkHref(course.id);}catch(e){setProblem(err(e));}finally{setBusy(false);}};
 return <main className="hw-page" dir="rtl">
  <a className="back quiet" href={id?homeworkHref(course.id):'#course/'+course.id+'/exercises'}>{id?'→ לשיעורי הבית שלי':'→ לתרגילי הקורס'}</a>
  <h1>{id&&state.data?state.data.title:'שיעורי הבית שלי'}</h1><p className="muted">דפי פתרון פרטיים בחשבון הזה. אין קישור שיתוף. יש לאמת תשובות לפני שמסתמכים עליהן.</p>
  {problem&&<p role="alert" className="warning">{problem}</p>}
  {state.loading?<p role="status">טוענים…</p>:state.failed?<p role="alert">לא ניתן לקרוא מהחשבון כרגע. <button type="button" className="secondary" onClick={()=>setReload(x=>x+1)}>נסה שוב</button></p>:id?(state.data?<><p className="hw-provenance" role="note">{providerLabel[state.data.provider]}</p><TopicLinks ids={linkedTopics(state.data)} course={course}/><Questions packet={state.data} course={course}/><HomeworkSources sources={state.data.sources}/><div className="hw-actions">{askDelete?<><span>למחוק את הדף מהחשבון?</span><button type="button" className="secondary" disabled={busy} onClick={remove}>מחיקת הדף</button><button type="button" className="quiet" disabled={busy} onClick={()=>setAskDelete(false)}>ביטול</button></>:<button type="button" className="quiet" onClick={()=>setAskDelete(true)}>מחיקה</button>}</div></>:<p>הדף לא נמצא בחשבון הזה.</p>):<>
  {state.data.length?<ul className="hw-list">{state.data.map(p=><li key={p.id}><a href={homeworkHref(course.id,p.id)} dir="auto">{p.title}</a></li>)}</ul>:<p>עדיין אין כאן דפי שיעורי בית.</p>}
  {state.data.length===40&&<p className="muted">בתצוגת הניסוי מוצגים עד 40 דפים לקורס.</p>}
  {WorksheetPreview&&<Suspense fallback={null}><WorksheetPreview key={JSON.stringify([user.uid,course.id])} scope={JSON.stringify([user.uid,course.id])}/></Suspense>}
  <section className="panel hw-import"><h2>ייבוא טיוטת פתרונות</h2><p>בחרו קובץ JSON של טיוטת פתרונות שהוכנה. ההצגה כאן היא תצוגה מקדימה; רק שמירה שולחת את הטיוטה לחשבון. קובץ השאלות המקורי לא מועלה.</p>
   <label className="hw-pick">קובץ טיוטה <input type="file" accept=".json,application/json" onChange={preview} disabled={busy}/></label></section>
  {draft&&<section className="hw-preview"><h2 dir="auto">תצוגה מקדימה: {draft.title}</h2><p>בדקו שהשאלות, הערכים, היחידות והחישובים מתאימים למטלה. אם חסר מידע, בדקו את השאלה המקורית לפני השמירה.</p><p className="hw-provenance" role="note">{providerLabel[draft.provider]}</p><TopicLinks ids={linkedTopics(draft)} course={course}/><Questions packet={draft} course={course} review/><HomeworkSources sources={draft.sources}/>
   <div className="hw-actions"><label><input type="checkbox" checked={reviewed} disabled={busy} onChange={e=>setReviewed(e.target.checked)}/> בדקתי את הטיוטה ואני רוצה לשמור אותה בחשבון שלי.</label><button className="primary" type="button" disabled={!reviewed||busy} onClick={save}>{busy?'שומרים…':'שמירה ופתיחת הדף'}</button></div>
  </section>}</>}
 </main>;
}
