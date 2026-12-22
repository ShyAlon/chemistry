import React,{useState} from 'react';
import {bidiElement,bidiProseFragment} from './bidi-display.js';
import {GroupDiagramAssets} from './element-pills.js';
import {groupDiagramAssets} from './attached-group-diagrams/assets.js';
import {SourceTooltip} from './SourceTooltip.jsx';
import './paper-nano-perovskite.css';

export function PerovskiteProse({text,prefix=''}){
 const tokens=/(\b(?:Voc|Jsc|FF) = \d+(?:[.,]\d+)*(?: V| mA\/cm²|%)|\d+(?:[.,]\d+)*(?:\s(?:mA\/cm²|mW\/cm²|cm²|µm|eV|nm|ns|V)|%)|\bPCE = Voc × Jsc × FF \/ Pin\b|\bVoc × Jsc\b|\b(?:PEDOT:PSS|TOF-SIMS|Voc|Jsc|EQE|HTL|KPFM|XPS|PCE|MPP|UPS|JET|FF|SA|Eg|J–V)\b|Pb–Sn)/gu;
 const prose=text.split(/(\*\*[^*]+\*\*)/u).map((part,i)=>{
  const inline=(i%2?part.slice(2,-2):part).split(tokens).map((token,j)=>{
   const rendered=bidiProseFragment(token,{prefix,key:j});
   prefix+=token;
   return j%2?<bdi dir="ltr" className="pv-ltr-token" key={j}>{rendered}</bdi>:rendered;
  });
  return i%2?<strong key={i}>{inline}</strong>:<React.Fragment key={i}>{inline}</React.Fragment>;
 });
 return <GroupDiagramAssets.Provider value={groupDiagramAssets}>{prose}</GroupDiagramAssets.Provider>;
}
export function PerovskiteTerm({entry}){
 return <SourceTooltip label={entry.term} triggerText={entry.term} triggerClass="pv-term-trigger"><p><PerovskiteProse text={entry.definition}/></p></SourceTooltip>;
}
const photons=[
 {wave:'500',label:'500 nm',energy:'2.48',layer:'front',answer:'האנרגיה מעל שני הפערים. האור פוגש את התא הקדמי קודם, והוא יכול לבלוע את הפוטון.'},
 {wave:'850',label:'850 nm',energy:'1.46',layer:'back',answer:'האנרגיה מתחת לפער הקדמי ומעל לפער האחורי. התא האחורי יכול לבלוע את הפוטון.'},
 {wave:'1100',label:'1,100 nm',energy:'1.13',layer:null,answer:'האנרגיה מתחת לשני הפערים. במודל הסף, אף אחד מתאי המשנה אינו בולע את הפוטון.'},
];
function PhotonFigure({term}){
 const [index,setIndex]=useState(1),p=photons[index];
 return <figure className="pv-figure pv-photon" aria-label="המחשת מעבר פוטון דרך שני בולעים">
  <div className="pv-controls" role="group" aria-label="בחירת אורך גל">{photons.map((x,i)=><button type="button" key={x.wave} data-wave={x.wave} aria-pressed={i===index} onClick={()=>setIndex(i)}><bdi dir="ltr">{x.label}</bdi></button>)}</div>
  <div className="pv-stack" data-wave={p.wave}>
   <div className="pv-energy"><bdi dir="ltr">{p.label} ≈ {p.energy} eV</bdi><span aria-hidden="true"> ↓</span></div>
   <div className="pv-layer pv-front" data-active={p.layer==='front'}><strong>תא קדמי · פער רחב</strong><bdi dir="ltr">≈1.78 eV</bdi></div>
   <div className="pv-contact">שכבת חיבור · שני תאי המשנה בטור</div>
   <div className="pv-layer pv-back" data-active={p.layer==='back'}><strong>תא אחורי · פער צר</strong><bdi dir="ltr">≈1.25 eV</bdi></div>
  </div>
  <p className="pv-explain" aria-live="polite">{p.answer}</p>
  <figcaption>מודל סף אידאלי, לא עקומת בליעה מדודה. גם מעל הסף הבליעה אינה בהכרח מלאה. עמ׳ 600, 605 · איור 4a,e.</figcaption>
  <div className="pv-terms"><PerovskiteTerm entry={term}/></div>
 </figure>;
}
function InterfaceFigure({terms}){
 const [treated,setTreated]=useState(true);
 return <figure className="pv-figure pv-interface" aria-label="השוואת הממשק הקבור עם טיפול ובלעדיו">
  <p className="pv-tag">הסבר סכמטי המבוסס על מדידות והדמיות, לא תצפית ישירה בתנועת נשא.</p>
  <div className="pv-controls" role="group" aria-label="בחירת טיפול בממשק"><button type="button" aria-pressed={!treated} onClick={()=>setTreated(false)}>ללא טיפול</button><button type="button" aria-pressed={treated} onClick={()=>setTreated(true)}>עם טיפול ב־<bdi dir="ltr">SA</bdi></button></div>
  <div className="pv-junction" data-interface={treated?'sa':'control'}>
   <div className="pv-material"><strong>פרובסקיט אחורי</strong><bdi dir="ltr">Pb–Sn</bdi></div>
   <div className="pv-molecule">{treated?<><div className="pv-ends" dir="ltr" aria-label="סולפונט פונה לשכבת הולכת החורים, ואמוניום פונה לפרובסקיט"><bdi>SO₃<sup>−</sup></bdi><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M10 1.5 17.4 5.75 17.4 14.25 10 18.5 2.6 14.25 2.6 5.75Z"/></svg><bdi>NH₃<sup>+</sup></bdi></div><small>טבעת בנזן</small></>:<strong>פגמים בממשק</strong>}</div>
   <div className="pv-material"><strong>הולכת חורים</strong><bdi dir="ltr">PEDOT:PSS</bdi></div>
  </div>
  <div className="pv-paths" aria-live="polite"><div><strong>חורים</strong><span>{treated?'עוברים ביתר קלות לשכבת הולכת החורים.':'מלכודות ויישור רמות פחות נוח עלולים להפריע לחילוץ.'}</span></div><div><strong>אלקטרונים</strong><span>{treated?'לפי המודל, פחות אלקטרונים מגיעים לממשק.':'אם יגיעו למלכודות יחד עם חורים, תיתכן רקומבינציה.'}</span></div></div>
  <details className="pv-predict"><summary>למה חשוב שגם פחות אלקטרונים יגיעו לממשק?</summary><p>כדי שתתרחש רקומבינציה צריך גם אלקטרון וגם חור. לפי המודל, פחות אלקטרונים בממשק מפחיתים את הסיכוי לאיבוד חורים לפני שהם מחולצים.</p></details>
  <figcaption>הסידור המועדף הוסק משילוב מדידות והדמיות. טבעת הבנזן סכמטית, לא בקנה מידה. עמ׳ 601–602 · איור 1f.</figcaption>
  <div className="pv-terms">{terms.map(entry=><PerovskiteTerm key={entry.term} entry={entry}/>)}</div>
 </figure>;
}
export const PerovskiteReadingFigure=({id,terms})=>id==='light'?<PhotonFigure term={terms[0]}/>:id==='interface'?<InterfaceFigure terms={terms.slice(1,3)}/>:null;

function EfficiencyCard({value,label,area,locator}){
 return <div className="pv-metric"><strong><bdi dir="ltr">{value}%</bdi></strong><span>{label}</span>{area&&<span>שטח מפתח <bdi dir="ltr">≈{area} cm²</bdi></span>}<small>{locator}</small></div>;
}
export function PerovskiteEfficiency({term}){
 return <figure className="panel paper-section pv-figure pv-efficiency">
  <h2>אותה כותרת, ארבע מדידות שונות</h2>
  <h3>אותו תא מצטיין במעבדת החוקרים</h3>
  <div className="pv-values"><EfficiencyCard value="30.6" label="סריקה בכיוון ההפוך" locator="איור 4d"/><EfficiencyCard value="30.2" label="מדידת מצב יציב" locator="איור משלים 54"/></div>
  <h3>מדידות עצמאיות ב־<bdi dir="ltr">JET</bdi></h3>
  <div className="pv-values pv-certified"><EfficiencyCard value="30.1" label="יעילות מיוצבת" area="0.049" locator="איור משלים 56"/><EfficiencyCard value="29.6" label="יעילות מיוצבת" area="1.07" locator="איור משלים 60"/></div>
  <div className="pv-terms"><PerovskiteTerm entry={term}/></div>
  <details className="pv-predict"><summary>איזו מדידה עצמאית מתייחסת לשטח של כסמ״ר?</summary><p><bdi dir="ltr">29.6%</bdi> יעילות מיוצבת שנמדדה ב־<bdi dir="ltr">JET</bdi> בשטח מפתח של כ־<bdi dir="ltr">1.07 cm²</bdi>.</p></details>
  <figcaption>ארבעת הערכים אינם סדרת מדידות לאורך זמן. בתא גדול במעבדת החוקרים התקבלה יעילות של <bdi dir="ltr">29.6%</bdi> מעקומת צפיפות זרם–מתח (<bdi dir="ltr">J–V</bdi>), בשטח מפתח של <bdi dir="ltr">1.05 cm²</bdi> (עמ׳ 606; איור משלים 58a).</figcaption>
 </figure>;
}

export function PerovskiteEvidenceDiagram({id}){
 return id==='current'?<CurrentMatchingDiagram/>:id==='retention'?<RetentionDiagram/>:null;
}
function CurrentMatchingDiagram(){
 const [rear,setRear]=useState(18),front=16,current=Math.min(front,rear);
 return <figure className="pv-figure pv-current">
  <h3>המחשה מקורית: התאמת זרם בטנדם</h3>
  <p className="pv-current-assumption">במודל שני תאי המשנה מחוברים בטור ושטחם המואר שווה. אותו זרם עובר בשניהם, ולכן משווים כאן את צפיפויות זרם הקצר.</p>
  <div className="pv-current-series">
   <div><strong>תא קדמי</strong><bdi dir="ltr">{front} mA/cm²</bdi></div>
   <span aria-hidden="true">←</span>
   <div><strong>תא אחורי</strong><bdi dir="ltr">{rear} mA/cm²</bdi></div>
  </div>
  <label htmlFor="pv-rear-current">שנו את צפיפות זרם הקצר של התא האחורי</label>
  <input id="pv-rear-current" dir="ltr" type="range" min="12" max="20" step="1" value={rear} aria-valuetext={`${rear} מיליאמפר לסמ״ר`} onChange={e=>setRear(Number(e.target.value))}/>
  <output htmlFor="pv-rear-current" className="pv-explain" aria-live="polite">
   <strong>צפיפות זרם הקצר המשוערת של הטנדם</strong>
   <bdi dir="ltr">≈ {current} mA/cm²</bdi>
   <span>{rear<front?'התא האחורי מגביל.':rear>front?'התא הקדמי מגביל.':'התאים מותאמים במודל.'} בחיבור טורי לא מחברים את שני הערכים.</span>
  </output>
  <figcaption>תרשים לימודי מקורי עם ערכי דוגמה. זהו קירוב, לא חישוב של נקודת ההספק המרבי או עקומת J–V. במאמר, איור 4e נותן צפיפות זרם קצר של 16.6 mA/cm² לכל תא משנה, מחושבת מעקומות EQE.</figcaption>
 </figure>;
}
function RetentionDiagram(){
 const [baseline,setBaseline]=useState(30);
 const final=(baseline*.87).toFixed(2).replace(/0$/,'');
 return <figure className="pv-figure pv-retention">
  <h3>המחשה מקורית: שימור יחסי אינו יעילות המרה</h3>
  <p id="pv-retention-baseline">בחרו יעילות התחלתית לדוגמה:</p>
  <div className="pv-controls" role="group" aria-labelledby="pv-retention-baseline">{[28,30,32].map(value=><button key={value} type="button" data-baseline={value} aria-pressed={value===baseline} onClick={()=>setBaseline(value)}><bdi dir="ltr">{value}%</bdi></button>)}</div>
  <svg viewBox="0 0 620 190" role="img" aria-label="היעילות ההתחלתית מנורמלת ל-100 אחוז. אחרי 1025 שעות נשמרו 87 אחוז ממנה. אלה שתי נקודות סיכום, לא עקומת מדידה.">
   <g fill="#fff" fontSize="20" textAnchor="end"><text x="600" y="42">בהתחלה</text><text x="600" y="112">אחרי 1,025 שעות</text></g>
   <rect x="25" y="55" width="560" height="28" rx="5" fill="#527391"/>
   <rect x="25" y="125" width="560" height="28" rx="5" fill="#344052"/>
   <rect x="25" y="125" width="487.2" height="28" rx="5" fill="#75d5c3"/>
   <g fill="#fff" fontSize="19" direction="ltr"><text x="32" y="76">100%</text><text x="32" y="146" fill="#092923">87%</text><text x="25" y="180">PCE(t) / PCE(0)</text></g>
  </svg>
  <output className="pv-explain" aria-live="polite">בדוגמה לימודית: <bdi dir="ltr">{baseline}% × 0.87 = {final}%</bdi></output>
  <p>הדיווח במאמר: דגם עטוף בהגנה, מעקב MPP, תאורת שמש אחת מדומה ובאוויר. אין להסיק מכאן יעילות המרה של 87% או אורך חיים בתנאי חוץ.</p>
  <figcaption>תרשים סיכום מקורי על סמך עמ׳ 606 וההפניה לאיור משלים 62. התרשים מציג שתי נקודות סיכום, לא את עקומת הניסוי. ערכי הפתיחה לבחירה הם דוגמאות לימודיות ואינם ערכים שנקבעו לניסוי זה.</figcaption>
 </figure>;
}
