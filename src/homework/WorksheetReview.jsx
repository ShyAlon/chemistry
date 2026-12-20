import React,{useId} from 'react';
import {bidiElement} from '../bidi-display.js';
import {demoReviewStatus} from './worksheet-preview.js';

const actionLabels={'review-demo':'אישור בדיקה','save-demo':'שמירה פרטית','withdraw-demo':'ביטול שיתוף'};
function WorkedSolution({solution}){
 return <div className="ws-solution">
  <ol className="ws-solution-steps">{solution.steps.map((step,i)=><li key={i}><strong data-ws-field="label">{step.label}</strong><p data-ws-field="text">{step.text}</p><p className="ws-equation"><bdi dir="ltr" data-ws-field="math">{step.math}</bdi></p></li>)}</ol>
  <dl><div><dt>תשובה</dt><dd data-ws-field="answer">{solution.answer}</dd></div><div><dt>בדיקה</dt><dd data-ws-field="check">{solution.check}</dd></div></dl>
  {solution.uncertainties.length>0&&<ul>{solution.uncertainties.map((text,i)=><li key={i} data-ws-field="uncertainty">{text}</li>)}</ul>}
 </div>;
}
export default function WorksheetReview({draft,run,advance,time,headingRef}){
 const heading=useId(),actions=useId(),sharing=useId();
 const {review,save,withdrawal}=demoReviewStatus(run),eligible=draft.mode==='share',reused=draft.mode==='reuse';
 const doAction=event=>advance(event,draft.revisionId);
 return <section className="ws-result ws-review" aria-labelledby={heading}>
  <header className="ws-review-header"><h3 id={heading} ref={headingRef} tabIndex={-1}>בדיקת הפתרון</h3><span className="ws-tag">{review?'הבדיקה אושרה':'מוכן לבדיקה'}</span></header>
  <div className="ws-review-grid">
   <section className="ws-review-card ws-review-private" aria-label="מה נשאר פרטי">
    <h4>מה נשאר פרטי</h4><p className="ws-review-note">הקובץ, השאלה המקורית, ההערות וההתקדמות שלכם לא נכנסים למאגר.</p>
    <div className="ws-review-question"><strong>השאלה שלכם · דוגמה</strong><p>{draft.prompt}</p></div>
    {!eligible&&!reused&&<WorkedSolution solution={draft.solution}/>}
   </section>
   {eligible&&<section className="ws-review-card ws-review-public" aria-labelledby={sharing}>
    <div className="ws-review-kicker">ללומדים מורשים בקורס בלבד</div><h4 id={sharing}>{withdrawal?'הנוסח שהוצג לשיתוף':review?'הנוסח שסומן לשיתוף':'מה ישותף אחרי הבדיקה'}</h4>
    <p className="ws-review-note">{review?'זה הנוסח המדויק שנבדק לצורך שיתוף.':'זה הנוסח המדויק לשיתוף. אישור הבדיקה ידמה שיתוף של גרסה זו במאגר.'}</p>
    <WorkedSolution solution={draft.projection}/>
   </section>}
   {reused&&<section className="ws-review-card ws-review-public" aria-labelledby={sharing}>
    <div className="ws-review-kicker">התאמה מדויקת · 0 קרדיטים</div><h4 id={sharing}>פתרון שנמצא במאגר</h4><p className="ws-review-note">הבדיקה והשמירה שלכם לא יוצרות שיתוף חדש.</p><WorkedSolution solution={draft.solution}/>
   </section>}
  </div>
  <div className="ws-review-actions" aria-labelledby={actions}>
   <h4 id={actions}>אישור ושמירה</h4>
   <div className="ws-review-status" role="status" aria-live="polite">
    {withdrawal?'השיתוף בוטל בהדגמה. הביטול מונע גישה חדשה ולא מוחק עותקים שכבר התקבלו.':review&&eligible?'השיתוף סומן בהדגמה בלבד. אפשר לבטל אותו בלחיצה אחת.':eligible?'אישור הבדיקה אינו שומר אצלכם עותק פרטי.':reused?'הבדיקה אינה משתפת עותק חדש.':'טיוטה זו נשארת פרטית.'}
    {save&&<span className="ws-saved"> שמירה פרטית נרשמה בהדגמה בלבד.</span>}
   </div>
   <div className="ws-buttons ws-review-controls">
    <button type="button" className="primary ws-demo-review" aria-disabled={Boolean(review)} onClick={()=>{if(!review)doAction('review-demo');}}>{review?'הבדיקה אושרה':eligible?'אישור בדיקה ושיתוף בהדגמה':'אישור בדיקה בהדגמה'}</button>
    <button type="button" className="secondary ws-demo-save" disabled={!review} aria-disabled={Boolean(save)||!review} onClick={()=>{if(review&&!save)doAction('save-demo');}}>{save?'נשמר בהדגמה':'שמירה פרטית בהדגמה'}</button>
    {eligible&&review&&<button type="button" className="secondary ws-demo-withdraw" aria-disabled={Boolean(withdrawal)} onClick={()=>{if(!withdrawal)doAction('withdraw-demo');}}>{withdrawal?'השיתוף בוטל':'ביטול שיתוף בהדגמה'}</button>}
   </div>
   {!review&&<p className="ws-review-note">אפשר לשמור עותק פרטי לאחר אישור הבדיקה.</p>}
   {review&&<ol className="ws-review-log" aria-label="פעולות בגרסת ההדגמה">
    {run.events.filter(event=>Object.hasOwn(actionLabels,event.event)).map(event=><li key={event.event} data-review-event={event.event}><span>{actionLabels[event.event]}</span>{time(event.at)}</li>)}
   </ol>}
  </div>
 </section>;
}
