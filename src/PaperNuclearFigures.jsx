import React,{useState} from 'react';
import {bidiElement} from './bidi-display.js';
import {glossary} from './glossary-data.js';
import {SourceTooltip} from './SourceTooltip.jsx';
import './paper-nuclear-co2.css';
import {NuclearLearningFigure} from './PaperNuclearLearning.jsx';

const termNames={gamma:'קרינת גמא',dose:'מנה נבלעת'};
function GlossaryPill({id}){
 const row=glossary.nuclear.find(t=>t.slug===id);
 return <SourceTooltip label={termNames[id]} triggerText={termNames[id]} triggerClass="nuclear-term-trigger">
  <p>{row.def}</p><a href={'#course/nuclear/glossary/'+id}>למונח במילון ←</a>
 </SourceTooltip>;
}
export function NuclearTerm({entry}){
 const formula='n(CO)/[n(CO)+n(CO₂)]';
 const parts=entry.definition.split(formula);
 return <SourceTooltip label={entry.term} triggerText={entry.term} triggerClass="nuclear-term-trigger">
  {parts.length===2?<><p>{parts[0]}</p><bdi dir="ltr" className="nuclear-term-formula">{formula}</bdi><p>{parts[1].replace(/^\.\s*/, '')}</p></>:<p>{entry.definition}</p>}
 </SourceTooltip>;
}
const cellParts=[
 ['cathode','קתודת כסף',<><small className="nuclear-reaction" dir="ltr"><bdi>CO₂</bdi><span aria-hidden="true">→</span><bdi>CO</bdi></small><small>וגם יצירת <bdi dir="ltr">H₂</bdi></small></>],
 ['membrane','ממברנה',<small>מעבר אניונים</small>],
 ['anode',<>אנודת <bdi dir="ltr">IrO₂</bdi></>,<small>שחרור חמצן</small>],
];
function CellFigure(){
 return <figure className="nuclear-figure" aria-label="תרשים תא האלקטרוליזה">
  <div className="nuclear-gamma-band">קרינת גמא על מכלול התא</div>
  <div className="nuclear-cell" aria-label="בקתודת כסף מופק CO מ־CO₂; אניונים עוברים מהקתודה דרך הממברנה לאנודה, שבה משתחרר חמצן">
   {cellParts.map(([id,title,labels],i)=><React.Fragment key={id}>
    {i>0&&<span className="nuclear-ion-arrow" aria-hidden="true">←</span>}
    <div className="nuclear-cell-part"><span className="nuclear-gamma-arrow" aria-hidden="true">↓</span><strong>{title}</strong>{labels}</div>
   </React.Fragment>)}
  </div>
  <div className="nuclear-cell-power">מקור מתח חיצוני בין שתי האלקטרודות</div>
  <figcaption>החצים בתא מסמנים מעבר אניונים מן הקתודה לאנודה. החיבור החשמלי נפרד מהקרנת הגמא. המחשה מקורית, לא בקנה מידה · איור 1 בעמ׳ 426.</figcaption>
  <div className="nuclear-pills"><GlossaryPill id="gamma"/><GlossaryPill id="dose"/></div>
 </figure>;
}
function MechanismFigure(){
 return <figure className="nuclear-figure" aria-label="שני מסלולים אפשריים ליצירת CO">
  <p className="nuclear-hypothesis">השערת מנגנון · לא ממצא ישיר</p>
  <div className="nuclear-path-node nuclear-path-single">קרינת גמא ← מינים תגובתיים אפשריים</div>
  <div className="nuclear-path-arrow" aria-hidden="true">↓</div>
  <div className="nuclear-path-node nuclear-path-single">ייתכן שנוצר <bdi dir="ltr">CO₂<sup>•−</sup></bdi> שמתייצב על הכסף</div>
  <div className="nuclear-path-arrow" aria-hidden="true">↙　↘</div>
  <div className="nuclear-two-col"><div className="nuclear-path-node">דרך תוצר ביניים מסוג <bdi dir="ltr">COOH</bdi> הקשור למשטח</div><div className="nuclear-path-node">דרך תוצר ביניים הקשור לאוקסלט, במסלול שבו נוצר קרבונט</div></div>
  <figcaption>שני המסלולים האפשריים ליצירת CO נדונים בעמ׳ 428. איור 5 בעמ׳ 429 ממחיש רק את מסלול האוקסלט והקרבונט. הניסוי לא קבע איזה מסלול היה הדומיננטי.</figcaption>
 </figure>;
}
export function NuclearReadingFigure({id}){return id==='cell'?<CellFigure/>:id==='mechanism'?<MechanismFigure/>:<NuclearLearningFigure id={id}/>;}

const stages=[
 {id:'baseline',label:'ללא הקרנה',current:'כ־0.90 A',currentDetail:'קו הבסיס',conversion:'סביב 20%',conversionDetail:'דגימות גז ללא הקרנה'},
 {id:'first',label:'שלב ההקרנה הראשון',current:'הגיע לכמעט 1.10 A',currentDetail:'הזרם החל לעלות כשהופעלה הקרינה',conversion:'מעל 25%',conversionDetail:'חלק מדגימות הגז בשלב ההקרנה הראשון'},
 {id:'off',label:'לאחר הפסקת ההקרנה',current:'חזר בקירוב לקו הבסיס',currentDetail:'לאחר הפסקת ההקרנה',conversion:'סביב 20%',conversionDetail:'שתי דגימות גז לאחר הפסקת ההקרנה'},
 {id:'late',label:'לאחר חשיפה ממושכת',current:'ירד מתחת ל־0.10 A',currentDetail:'בשלב ההקרנה החוזרת',conversion:'קרוב לאפס',conversionDetail:'דגימות לאחר ההידרדרות בביצועים'},
];
function MetricValue({value}){
 return value.split(/(\d+\.\d+ A|\d+%)/).map((part,i)=>i%2?<bdi dir="ltr" key={i}>{part}</bdi>:part);
}
export function NuclearExperiment({term}){
 const [stage,setStage]=useState(0);
 const s=stages[stage];
 return <figure className="panel paper-section nuclear-figure nuclear-experiment">
  <h2>זרם והמרה מספרים דברים שונים</h2>
  <p>בחרו מצב בניסוי. נתוני הזרם באיור 2 ודגימות הגז באיור 6 לא בהכרח מתייחסים לאותה נקודת זמן.</p>
  <div role="group" aria-label="בחירת שלב בניסוי" className="nuclear-stages">
   {stages.map((item,i)=><button key={item.id} type="button" aria-pressed={i===stage} onClick={()=>setStage(i)}>{item.label}</button>)}
  </div>
  <div className="nuclear-two-col" data-stage={s.id} aria-live="polite" aria-atomic="true">
   <div className="nuclear-metric"><h3>זרם התא</h3><strong><MetricValue value={s.current}/></strong><small>{s.currentDetail} · איור 2, עמ׳ 426</small></div>
   <div className="nuclear-metric"><h3>מדד ההמרה ל־<bdi dir="ltr">CO</bdi></h3><strong><MetricValue value={s.conversion}/></strong><small>{s.conversionDetail} · איור 6, עמ׳ 429</small></div>
  </div>
  <div className="nuclear-pills"><NuclearTerm entry={term}/></div>
  <details className="nuclear-predict"><summary>האם הזרם הגבוה מוכיח שנוצר יותר CO?</summary><p>לא לבדו. כדי לדעת כמה CO הופק צריך למדוד את הרכב הגז ואת כמותו.</p></details>
  <figcaption>לעומת זאת, איור 3 מציג צפיפות זרם ויעילות פאראדית בזמני דגימת הגז.</figcaption>
 </figure>;
}

export function NuclearWetting(){
 const drops=[['פחות הרטבה','M34 44C22 17 42 7 57 7s35 10 23 37Z'],['יותר הרטבה','M22 44C34 23 82 23 94 44Z']];
 return <figure className="nuclear-figure" aria-label="השוואת הרטבה לפי צורת הטיפה">
  <div className="nuclear-two-col">{drops.map(([label,drop])=><div className="nuclear-metric nuclear-droplet" key={label}>
   <svg viewBox="0 0 115 50" aria-hidden="true"><path d="M16 45h84" stroke="#6894a5" strokeWidth="2"/><path d={drop} fill="#53b5d1" stroke="#b0eaff" strokeWidth="1.5"/></svg><strong>{label}</strong>
  </div>)}</div>
  <figcaption>המחשה איכותית של צורת טיפות, ללא זוויות מדודות. האיור מתייחס לבדיקת הרטבה נפרדת ואינו מזהה מה גרם לקריסת התא · איור 4, עמ׳ 427.</figcaption>
 </figure>;
}
