// Required: the JSX transform in this repo emits bidiElement calls for text, so every JSX file imports it.
import {bidiElement} from '../bidi-react.js';
import React,{useEffect,useState} from 'react';
import {PageTitle} from '../PageTitle.jsx';
import {Mini} from '../GeometryTable.jsx';
import {TOOLS,filterTools,parseToolsRoute,vseprResult,isValid,EXAMPLES,X_RANGE,E_RANGE,DEFAULT_INPUT} from './vsepr-logic.js';
import './tools.css';

const SEEN_KEY='spectra-tools-seen';
const seenTools=()=>{try{return JSON.parse(localStorage.getItem(SEEN_KEY)||'[]')}catch{return[]}};
const markSeen=id=>{try{const s=seenTools();if(!s.includes(id))localStorage.setItem(SEEN_KEY,JSON.stringify([...s,id]))}catch{}};

// Latin formulas, numbers and degree signs stay left-to-right inside Hebrew text.
const Ltr=({text})=>text.split(/([A-Za-z][A-Za-z0-9₀-₉]*|\d[\d.]*°|\d+ \+ \d+ = \d+)/g).map((p,i)=>i%2?<bdi key={i} dir="ltr">{p}</bdi>:p);

function Landing(){
 const [q,setQ]=useState('');
 const [seen]=useState(seenTools);
 const list=filterTools(q);
 return <main className="topic-page ref-page tools-page">
  <PageTitle className="ref-title">כלים</PageTitle>
  <input className="tools-filter" type="search" value={q} onChange={e=>setQ(e.target.value)} placeholder="חיפוש כלי" aria-label="חיפוש כלי"/>
  {list.length?<ul className="tools-list">{list.map(t=><li key={t.id}><a className="tool-card panel" href={'#/tools/'+t.id}>
   <h2>{t.title}{!seen.includes(t.id)&&<span className="tool-new">חדש</span>}</h2>
   <p>{t.blurb}</p><p>{t.input}</p>
  </a></li>)}</ul>:<p className="tools-empty" role="status">לא נמצא כלי שמתאים לחיפוש.</p>}
 </main>;
}

function Stepper({label,value,min,max,canUp,canDown,onChange,id}){
 return <div className="tool-stepper"><span className="lbl" id={id}>{label}</span>
  <button className="tool-btn" aria-label={'הקטנה: '+label} disabled={!canDown} onClick={()=>onChange(value-1)}>−</button>
  <span className="val" dir="ltr" aria-live="polite" aria-labelledby={id}>{value}</span>
  <button className="tool-btn" aria-label={'הגדלה: '+label} disabled={!canUp} onClick={()=>onChange(value+1)}>+</button>
 </div>;
}

function VseprTool({initial}){
 const [x,setX]=useState(initial.x),[e,setE]=useState(initial.e);
 useEffect(()=>{markSeen('vsepr')},[]);
 useEffect(()=>{setX(initial.x);setE(initial.e)},[initial.x,initial.e]);
 const r=vseprResult(x,e);
 const back=()=>{if(history.length>1)history.back();else location.hash='tools'};
 return <main className="topic-page ref-page tools-page">
  <PageTitle className="ref-title">צורת מולקולה (VSEPR)</PageTitle>
  <div className="tool-bar">
   <button className="tool-btn" onClick={back}>→ חזרה</button>
   <button className="tool-btn" onClick={()=>{setX(DEFAULT_INPUT.x);setE(DEFAULT_INPUT.e)}}>איפוס</button>
  </div>
  <section className="tool-inputs panel" aria-label="קלט">
   <Stepper id="vs-x" label="אטומים קשורים" value={x} min={X_RANGE[0]} max={X_RANGE[1]} canDown={isValid(x-1,e)} canUp={isValid(x+1,e)} onChange={setX}/>
   <Stepper id="vs-e" label="זוגות לא קושרים" value={e} min={E_RANGE[0]} max={E_RANGE[1]} canDown={isValid(x,e-1)} canUp={isValid(x,e+1)} onChange={setE}/>
   <div className="tool-chips" role="group" aria-label="דוגמאות">{EXAMPLES.map(ex=><button key={ex.formula} className="tool-chip" aria-pressed={ex.x===x&&ex.e===e} onClick={()=>{setX(ex.x);setE(ex.e)}}><bdi dir="ltr">{ex.formula}</bdi></button>)}</div>
  </section>
  {r&&<section className="tool-result panel" aria-live="polite" aria-label="תוצאה">
   <div className="tool-answer">
    <Mini className="tool-fig" bonds={r.bonds} lps={r.lps} label={'צורה '+r.shape+', '+r.type}/>
    <div><h2>{r.shape}</h2>
     <dl><dt>סוג</dt><dd dir="ltr">{r.type}{r.example?' · '+r.example:''}</dd>
      <dt>גיאומטריית אזורי האלקטרונים</dt><dd>{r.electron}</dd>
      <dt>זווית קשר</dt><dd><Ltr text={r.angle}/></dd></dl>
    </div>
   </div>
   <div className="tool-steps">{r.steps.map((s,i)=><details className="tool-step" key={i+s.title} open><summary><span className="n" dir="ltr">{i+1}</span>{s.title}</summary>
    <p className="line"><Ltr text={s.line}/></p><p className="why">{s.why}</p></details>)}</div>
  </section>}
  <nav className="tool-links" aria-label="תרגול קשור"><a href="#/references/geometry">טבלת הגאומטריות</a><a href="#/course/84102/P14">הנושא: מבנה לואיס, רזוננס, VSEPR וקוטביות</a><a href="#/tools">כל הכלים</a></nav>
 </main>;
}

export function ToolsApp({route}){
 const r=parseToolsRoute(route)||{tool:''};
 return r.tool==='vsepr'?<VseprTool initial={r}/>:<Landing/>;
}
export const isToolsRoute=route=>!!parseToolsRoute(route);
