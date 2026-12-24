import React from 'react';
import {bidiElement} from './bidi-display.js';
import data84101 from './course-exercises-84101.json';
import dataGc2 from './course-exercises-general-chemistry-2.json';
import dataSs from './course-exercises-solid-state.json';
import data84102 from './course-exercises-84102.json';
import {homeworkHref} from './homework/contract.js';
import './course-exercises.css';

export {topicFocus,hasExercises} from './course-exercise-routes.js';
// One exercise index per course; a course without an entry has no exercises page.
const INDEX={'84101':data84101,'general-chemistry-2':dataGc2,'solid-state':dataSs,'84102':data84102};
const pluralUse=(key,n)=>key==='original-practice'?`${n} תרגילים מקוריים`:`${n} ${USE[key]}`;
const USE={'data-and-method':'אותם נתונים ואותה שיטה','method-only':'אותה שיטה, מספרים אחרים','adapted-source':'נוסח מותאם','not-covered':'לא נכלל','original-practice':'תרגול מקורי'};
export const linkHref=(l,courseId='84101')=>'#course/'+courseId+'/'+l.topic+'/'+l.kind+(l.id?'/'+l.id:'');
export function linkParts(l,topics){
 const t=topics.find(x=>x.id===l.topic);const name=t?t.name:l.topic;
 if(l.kind==='theory'&&typeof l.label==='string'&&l.label.trim())return [name,l.label];
 if(l.kind==='worked')return [name,`תרגיל פתור ${l.id}`];
 if(l.kind==='quiz'){const at=t?t.quiz.findIndex(q=>String(q.id)===String(l.id)):-1;return [name,`שאלת בוחן ${at+1}`]}
 return [name,'תיאוריה'];
}
function Links({links,topics,courseId}){
 if(!links.length)return null;
 return <ul className="cx-links">{links.map(l=><li key={l.topic+l.kind+l.id}><a href={linkHref(l,courseId)}>{(([name,item])=><>{bidiElement('span',{className:'cx-topic'},name)} <span className="cx-item">{item}</span></>)(linkParts(l,topics))}</a></li>)}</ul>;
}
export function CourseExercises({course,homeworkEnabled=false}){
 const topics=course.topics;const data=INDEX[course.id];
 return <main className="cx-page"><a className="back quiet" href={'#course/'+course.id}>→ חזרה לקורס</a>
  <header className="cx-head"><span className="eyebrow">תרגילי הקורס</span>
   {bidiElement('h1',null,'כל תרגיל, שאלה אחר שאלה')}
   {bidiElement('p',{className:'muted'},data.intro||'לכל שאלה בתרגילי הבית, בבוחן האמצע, בשאלות לדוגמה ובתרגולים מופיע הפריט באתר שמכסה אותה. כל קישור פותח את התרגיל הפתור או את שאלת הבוחן עצמם.')}
   {homeworkEnabled&&<a className="action-chip" href={homeworkHref(course.id)}>שיעורי הבית שלי ←</a>}
  </header>
  {data.sheets.map(sheet=>{
   const counts=Object.keys(USE).map(k=>[k,sheet.rows.filter(r=>r.use===k).length]).filter(([,n])=>n);const lessonCount=sheet.lessons?.length||0;
   return <details key={sheet.id} className="cx-sheet panel" id={'cx-'+sheet.id}>
    <summary><h2>{bidiElement('span',null,sheet.title)}</h2><span className="cx-counts">{counts.map(([k,n])=><span key={k} className={'cx-chip cx-'+k}>{pluralUse(k,n)}</span>)}{!sheet.rows.length&&lessonCount>0&&<span className="cx-chip cx-data-and-method">{lessonCount} נושאים עם הסבר ודוגמאות פתורות</span>}</span></summary>
    {sheet.studyGuide&&<p><a className="action-chip" href={sheet.studyGuide.href}>{sheet.studyGuide.label} ←</a></p>}
    {sheet.preparation&&<p><a className="action-chip" href={sheet.preparation.href}>{sheet.preparation.label} ←</a></p>}
    <ol className="cx-rows">{sheet.rows.map(r=><li key={r.ref} className={'cx-row cx-row-'+r.use}>
     <div className="cx-q"><strong>{r.label}</strong><span className={'cx-chip cx-'+r.use}>{USE[r.use]}</span></div>
     {r.reason?bidiElement('p',{className:'cx-reason muted'},r.reason):<Links links={r.links} topics={topics} courseId={course.id}/>}{r.studyGuide&&<p><a href={r.studyGuide.href}>{r.studyGuide.label} ←</a></p>}
    </li>)}</ol>
    {sheet.lessons&&<div className="cx-lessons"><h3>חומר ההסבר והדוגמאות הפתורות</h3>{sheet.lessons.map(ls=><div key={ls.topic} className="cx-lesson"><a href={'#course/'+course.id+'/'+ls.topic}>{bidiElement('span',null,topics.find(t=>t.id===ls.topic)?.name||ls.topic)}</a><Links links={ls.links} topics={topics} courseId={course.id}/></div>)}</div>}
   </details>})}
 </main>;
}
