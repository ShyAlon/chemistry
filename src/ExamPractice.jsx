import {FinalPrepSolution} from './FinalPrepSolution.jsx';
import React,{useState} from 'react';
import {bidiElement} from './bidi-display.js';
import {PageTitle} from './PageTitle.jsx';
import {ScientificText} from './scientific-text.js';
import {GivenLines} from './GivenLines.jsx';
import {SolutionText,ProblemText} from './SolutionText.jsx';
const RichRun=({text})=><ScientificText runs={[text]}/>;
import {exam84101,examNote,examFormat,triageNote} from './exam-84101.js';
function ExamPart({part,index,contextId}){const [show,setShow]=useState(false);
 return <section className="panel exam-part"><div className="exercise-index">סעיף {part.label}</div><h3><ProblemText text={part.question} Rich={RichRun}/></h3><button className="secondary" onClick={()=>setShow(!show)} aria-expanded={show}>{show?'הסתרת הפתרון':'נסיתי. מציגים פתרון'}<span>{show?'−':'+'}</span></button>{show&&<div className="solution">{part.solutionBlocks?<FinalPrepSolution blocks={part.solutionBlocks} contextId={contextId}/>:part.solution.map((p,i)=><SolutionText key={i} text={p} Rich={RichRun}/>)}</div>}</section>}
export function ExamPractice(){
 const [active,setActive]=useState(null);
 const problem=exam84101.find(p=>p.id===active);
 const ordered=[...exam84101.filter(p=>p.priority),...exam84101.filter(p=>!p.priority)];
 const open=id=>{setActive(id);window.scrollTo(0,0)};
 return <main className="topic-page practice-page"><button className="back quiet" onClick={()=>{if(!problem)location.hash='course/84101';else setActive(null)}}>{problem?'→ כל שאלות הבחינה':'→ לקורס'}</button><PageTitle>שאלות ברמת בחינה</PageTitle>
  <p className="practice-intro">ארבע השאלות הראשונות הן הדמייה במבנה המבחן האמיתי: {examFormat.questions} שאלות, עונים על {examFormat.choose}, {examFormat.duration}, {examFormat.aids}. כל שאלה היא שרשרת של סעיפים תלויים, כמו במועד. שאר השאלות — תרגול נוסף באותה רמה לפי נושא. מנסים כל סעיף לבד, ורק אז חושפים את הפתרון.</p>
  <details className="practice-source"><summary>איך בוחרים שלוש שאלות מתוך ארבע</summary><p><ScientificText runs={[triageNote]}/></p></details>
  <details className="practice-source"><summary>על השאלות והקבועים</summary><p><ScientificText runs={[examNote]}/></p><p>שאלות ההדמייה (M1-M4) משקפות את מבנה מועד א׳ האחרון: גז ממשי מקצה לקצה, שריפה רב־ניסיונית, תמיסות וראול הפוך, ודיאגרמת פאזות עם גביש — בלי שאלת גרעין, כמו במועד. שאר השאלות נבנו מסוגי השאלות בסט הדוגמאות של הקורס, בלי להעתיק ממנו: גזים ממשיים, חישוב a ו-b ממדידות, מאזן מולים לפני דחיסה, טמפרטורת בויל, גבישים ותמיסות, לצד התרגול הקיים בתורה קינטית, זיקוק וגרעין. הנתונים החדשים הם תרחישי לימוד מקוריים, לא מפתח רשמי ולא טענה לכיסוי סילבוס שלא נמסר.</p></details>
  {!problem?<section className="practice-session-grid" aria-label="בחירת שאלה">{ordered.map((p,i)=><article className="panel practice-session-card" key={p.id}><div className="exercise-index" dir="ltr">PROBLEM {i+1}/{exam84101.length}</div><h2>{p.title}</h2><p><bdi dir="rtl">{p.topics}</bdi> · {p.parts.length} סעיפים</p><button className="primary" onClick={()=>open(p.id)}>לשאלה ←</button></article>)}</section>:<>
   <div className="practice-session-heading"><h2>{problem.title}</h2><button className="secondary" onClick={()=>setActive(null)}>כל השאלות</button></div>
   <section className="panel exam-given"><span className="eyebrow">נתונים</span><GivenLines text={problem.given}/></section>
   {problem.parts.map((part,i)=><ExamPart key={part.label} part={part} index={i} contextId={problem.title}/>)}
  </>}
 </main>;
}
