import {bidiElement} from './bidi-display.js';
import React from 'react';
import {PageTitle} from './PageTitle.jsx';
import {prepPathSteps,prepPathExtras} from './prep-paths.js';

// One assessment, one page: the steps in study order and a single button that
// opens the next unfinished one. Every step is an ordinary topic page, so the
// review, the worked examples, the quiz with its explanations and the saved
// answers are the ones the course already has.
// The page's own opening line. Kept here, not in the path data, so the wording
// can change without touching a file the figure-framework review binds.
const intro='ההכנה בנויה משישה שלבים ואחריהם בוחן מסכם. בכל שלב קוראים את ההסבר, עוברים על התרגילים הפתורים ועונים על שאלות הבוחן של הנושא, עם הסבר לכל תשובה. בסוף השלב עוברים לשלב הבא.';

export function PrepPath({path,course,progress={}}){
 if(!path||!course)return null;
 const byId=Object.fromEntries(course.topics.map(topic=>[topic.id,topic]));
 const steps=prepPathSteps(path).map(step=>({...step,topic:byId[step.topic]})).filter(step=>step.topic);
 if(!steps.length)return null;
 const answered=step=>Object.keys(progress[step.topic.id]?.answers||{}).length;
 const stateOf=step=>{
  const saved=progress[step.topic.id],total=step.topic.content.quiz.length;
  if(saved?.complete)return {cls:'done',label:'הושלם · '+(saved.score??0)+'/'+total};
  const marked=answered(step);
  return marked?{cls:'open',label:'בתהליך · '+marked+'/'+total}:{cls:'',label:''};
 };
 const finished=steps.filter(step=>progress[step.topic.id]?.complete).length;
 const next=steps.find(step=>!progress[step.topic.id]?.complete)||steps[steps.length-1];
 const label=finished===0?'מתחילים בשלב 1':finished===steps.length?'חוזרים לבוחן המסכם':'ממשיכים משלב '+next.index;
 const stepMeta=step=>step.final?path.final.intro:step.topic.content.quiz.length+' שאלות';
 const extras=prepPathExtras(path);
 return <main className="topic-page prep-page">
  <a className="back quiet" href={'#course/'+course.id}>→ לקורס</a>
  <section className="topic-hero"><div><div className="eyebrow">{path.label}</div><PageTitle>{path.title}</PageTitle><p className="prep-lead">{intro}</p></div></section>
  <a className="primary prep-continue" href={'#course/'+course.id+'/'+next.topic.id}>{label} <span aria-hidden="true">←</span></a>
  <ol className="prep-steps" aria-label={'שלבי '+path.label}>
   {steps.map(step=>{
    const state=stateOf(step);
    return <li key={step.topic.id} className={['prep-step','panel',step.final?'prep-step-final':'',step===next?'prep-step-next':'',state.cls].filter(Boolean).join(' ')}>
     <a href={'#course/'+course.id+'/'+step.topic.id}>
      <span className="prep-step-num" aria-hidden="true">{step.final?'★':step.index}</span>
      <span className="prep-step-body"><span className="prep-step-name">{step.final?path.final.label:step.topic.name}</span><span className="prep-step-meta">{stepMeta(step)}</span></span>
      <span className="prep-step-state">{state.label||(step===next?'ממשיכים כאן':'\u2014')}</span>
     </a>
    </li>;
   })}
  </ol>
  {extras.length>0&&<nav className="prep-extras" aria-label="עוד בקורס">{extras.map(extra=><a key={extra.href} href={'#'+extra.href}>{extra.label}</a>)}</nav>}
 </main>;
}
