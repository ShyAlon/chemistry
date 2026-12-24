import React from 'react';
import {bidiElement} from './bidi-display.js';
import {PageTitle} from './PageTitle.jsx';
import {PaperProse} from './PaperGlossary.jsx';
import {paperFromRoute,paperSources} from './paper-discussions.js';
import {nuclearPaperRoute,nuclearPosterLessonRoute} from './nuclear-poster-routes.js';
import {posterEvidence,posterQuestions} from './nuclear-poster-prep.js';
import './nuclear-poster-prep.css';

export function NuclearPosterPrep(){
 const paper=paperFromRoute(nuclearPaperRoute);
 const prose=text=><PaperProse paper={paper} text={text}/>;
 return <main className="paper-page nuclear-poster-prep" data-paper-study="nuclear">
  <a className="back quiet" href={'#'+nuclearPosterLessonRoute}>→ למשימת הפוסטר</a>
  <section className="paper-hero">
   <div className="eyebrow">מבוא לאנרגיה גרעינית / תרגול להצגה</div>
   <PageTitle>מתכוננים להציג פוסטר מדעי</PageTitle>
   <p>{prose('מקרה בוחן: איך קרינת גמא משפיעה על המרת CO₂ ל־CO ועל החומרים בתא?')}</p>
  </section>
  <section className="panel paper-opening nuclear-poster-opening">
   <h2>פתיחה בשלושה משפטים</h2>
   <p>{prose('החוקרים בדקו איך קרינת גמא משפיעה על תא שממיר CO₂ ל־CO. עם הפעלת הקרינה נצפה שיפור ראשוני בתגובת התא, ובהמשך פעולתו קרסה. בדיקות נפרדות העלו שאלות על עמידות החומרים, אבל לא גילו מה גרם לקריסה.')}</p>
   <p className="muted">תרגלו את המבנה: שאלה, ממצא והסתייגות. הדוגמה והשאלות אינן הנחיות הגשה או תחליף לדרישות המרצים.</p>
  </section>
  <section className="nuclear-poster-evidence">
   <h2>ארבע תוצאות. שלוש בדיקות שונות.</h2>
   <p>שתי התוצאות הראשונות מתארות את התא השלם לאורך ההפעלה. אחריהן שתי בדיקות רכיבים נפרדות. אי אפשר להשוות את המנות כאילו נמדדו באותו ניסוי.</p>
   <div className="nuclear-poster-grid">{posterEvidence.map(({title,value,ref,observation,limit})=><article className="panel nuclear-poster-metric" key={title}>
    <span className="eyebrow">{ref}</span><h3>{title}</h3><strong><bdi dir="ltr">{value}</bdi></strong><p>{prose(observation)}</p><p className="muted"><b>מגבלת הראיה:</b> {prose(limit)}</p>
   </article>)}</div>
   <p>מנה נבלעת נמדדת בגריי: <bdi dir="ltr">1 Gy = 1 J/kg</bdi>. קצב מנה נמדד, למשל, בגריי לדקה. נקודת מדידה אחת אינה מתארת בהכרח את המנה בכל חלקי התא.</p>
  </section>
  <section className="nuclear-poster-rehearsal">
   <h2>שש שאלות לחזרה בקול</h2>
   <p>ענו בקול לפני שאתם פותחים את נקודות הבדיקה. כשיש ספק, סיימו במשפט אחד על מה שעדיין לא ידוע.</p>
   {posterQuestions.map(({prompt,answer,follow},i)=><details className="panel nuclear-poster-question" key={prompt}>
    <summary>{i+1}. {prompt}</summary><div className="solution"><p>{prose(answer)}</p><p><b>שאלת המשך:</b> {prose(follow)}</p></div>
   </details>)}
  </section>
  <section className="panel paper-next nuclear-poster-sources" aria-label="מקורות והמשך קריאה">
   <a className="secondary" href={'#'+nuclearPaperRoute}>למדריך הקריאה והאיורים ←</a>
   <a href={paperSources.nuclearCo2.url} target="_blank" rel="noreferrer">המאמר אצל המו״ל ↗</a>
   <a href="https://www.osti.gov/servlets/purl/2503499" target="_blank" rel="noreferrer">כתב היד המלא ב־OSTI ↗</a>
  </section>
 </main>;
}
