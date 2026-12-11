import {bidiElement} from './bidi-display.js';
import React,{useState} from 'react';
import {PageTitle} from './PageTitle.jsx';
import './nano-batteries.css';

// Predict-and-check only. No attempts, account progress, or storage.
export const isNanoBatteriesRoute=route=>route.replace(/^\//,'')==='course/nano/batteries';
function Lesson({id}){
 const [open,setOpen]=useState(false),region='r'+id;
 if(id==='B1')return <article id="B1" className="battery-card panel" aria-labelledby="B1-title">
  <p className="tag"><bdi dir="ltr">B1</bdi> · פריקה</p>
  <h2 id="B1-title">מה עובר בחוט שמדליק את הנורה?</h2>
  <p>בתא ליתיום־יון יש שתי אלקטרודות. אזור האלקטרוליט נמצא ביניהן. הציור מציג את מסלולי התנועה, לא את כל חלקי התא. כשמחברים נורה, התא ממיר אנרגיה כימית לאנרגיה חשמלית במעגל.</p>
  <p className="prompt">בציור יש שני מסלולים: חוט מחוץ לתא ואזור בתוך התא. באיזה מהם נעים אלקטרונים, ובאיזה נעים יוני ליתיום?</p>
  <figure>
   <svg viewBox="0 0 400 234" role="img" aria-label="נורה מחברת את שתי האלקטרודות בחוט מעל התא; בין האלקטרודות בתוך התא נמצא האלקטרוליט">
    <rect x="22" y="125" width="356" height="92" rx="10" fill="#203b56" className="chip"></rect>
    <rect x="37" y="137" width="37" height="66" rx="5" fill="#57a8d2"></rect>
    <rect x="326" y="137" width="37" height="66" rx="5" fill="#57a8d2"></rect>
    <path d="M55 138V67H176m48 0h121v71" stroke="#bdd6e9" strokeWidth="5" fill="none"></path>
    <circle cx="200" cy="67" r="22" fill="#ffd486" stroke="#794e23" strokeWidth="3"></circle>
    <path d="M189 56l22 22m0-22-22 22" stroke="#794e23" strokeWidth="3"></path>
    <text x="200" y="34" className="svglabel bright">נורה</text>
    <text x="200" y="181" className="svglabel bright">אלקטרוליט</text>
    <text x="55" y="183" className="svgnum" fill="#122238">−</text>
    <text x="345" y="183" className="svgnum" fill="#122238">+</text>
   </svg>
   <figcaption>החוט עובר מחוץ לתא; האלקטרוליט נמצא בין האלקטרודות.</figcaption>
  </figure>
  <button className="secondary battery-check" type="button" aria-controls={region} aria-expanded={open} onClick={()=>setOpen(!open)}>{open?"חזרה לתחזית":"בדיקת התחזית"}</button>
  <section className="battery-reveal" id={region} hidden={!open}>{open&&<>
   <h3>אלקטרונים בחוט, יוני ליתיום בתוך התא</h3>
  <p>כשהתא מדליק את הנורה, אלקטרונים עוברים מהאלקטרודה השלילית אל החיובית דרך החוט. יוני ליתיום עוברים בתוך התא, דרך האלקטרוליט. שני המסלולים נחוצים לפריקה מתמשכת.</p>
  <figure>
   <svg viewBox="0 0 400 155" role="img" aria-label="גם האלקטרונים בחוט וגם יוני הליתיום באלקטרוליט נעים מצד האלקטרודה השלילית משמאל אל הצד החיובי מימין בזמן הפריקה">
    <text x="190" y="31" className="svglabel bright">אלקטרונים בחוט</text>
    <path d="M54 53h292m-14-10 14 10-14 10" className="blue"></path>
    <text x="190" y="106" className="svglabel bright">יוני ליתיום בפנים</text>
    <path d="M54 129h292m-14-10 14 10-14 10" className="gold" strokeDasharray="9 5"></path>
    <text x="27" y="59" className="svgnum bright">−</text>
    <text x="370" y="59" className="svgnum bright">+</text>
    <text x="27" y="135" className="svgnum bright">−</text>
    <text x="370" y="135" className="svgnum bright">+</text>
   </svg>
   <figcaption>החצים מציגים כיווני תנועה בפריקה, לא את מסלולו של חלקיק יחיד.</figcaption>
  </figure>
  </>}</section><p className="takeaway"><strong>המשך:</strong> מה ישתנה כשנחבר את התא למטען במקום לנורה?</p>
 </article>;
 if(id==='B2')return <article id="B2" className="battery-card panel" aria-labelledby="B2-title">
  <p className="tag"><bdi dir="ltr">B2</bdi> · טעינה</p>
  <h2 id="B2-title">מה משתנה כשמחברים מטען?</h2>
  <p>בפריקה התא מפעיל את הנורה. עכשיו מחברים מטען שמתאים לתא במקום לנורה. המטען מספק לתא אנרגיה חשמלית, והתא אוגר אנרגיה בצורה כימית.</p>
  <p className="prompt">השוו לפריקה: האם כיוון התנועה של האלקטרונים ושל יוני הליתיום נשאר כפי שהיה בפריקה, או מתהפך?</p>
  <figure>
   <svg viewBox="0 0 400 234" role="img" aria-label="מטען מחובר לשתי האלקטרודות; האלקטרודה השלילית משמאל והחיובית מימין">
    <rect className="chip" fill="#203b56" x="22" y="125" width="356" height="92" rx="10"></rect>
    <rect fill="#57a8d2" x="37" y="137" width="37" height="66" rx="5"></rect>
    <rect fill="#57a8d2" x="326" y="137" width="37" height="66" rx="5"></rect>
    <path d="M55 138V67H168m64 0h113v71" fill="none" stroke="#bdd6e9" strokeWidth="5"></path>
    <rect x="168" y="47" width="64" height="40" rx="7" fill="#ffd486" stroke="#794e23" strokeWidth="3"></rect>
    <path d="M203 50l-11 17h16l-11 17" fill="none" stroke="#794e23" strokeWidth="4"></path>
    <text x="200" y="34" className="svglabel bright">מטען</text>
    <text x="200" y="181" className="svglabel bright">אלקטרוליט</text>
    <text x="55" y="183" className="svgnum">−</text>
    <text x="345" y="183" className="svgnum">+</text>
   </svg>
   <figcaption>אותו תא, באותה תנוחה. הפעם יש מטען במקום נורה.</figcaption>
  </figure>
  <button className="secondary battery-check" type="button" aria-controls={region} aria-expanded={open} onClick={()=>setOpen(!open)}>{open?"חזרה לתחזית":"בדיקת התחזית"}</button>
  <section className="battery-reveal" id={region} hidden={!open}>{open&&<>
   <h3>שני כיווני התנועה מתהפכים</h3>
  <p>בטעינה האלקטרונים עוברים דרך המעגל החיצוני מהאלקטרודה החיובית לשלילית. יוני הליתיום נעים בתוך התא מהצד החיובי לשלילי. המסלולים נשארים נפרדים.</p>
  <figure>
   <svg viewBox="0 0 400 155" role="img" aria-label="בטעינה אלקטרונים נעים במעגל החיצוני ויוני ליתיום בתוך התא, בשני המקרים מצד הפלוס מימין לצד המינוס משמאל">
    <text x="200" y="31" className="svglabel bright">אלקטרונים דרך המטען</text>
    <path className="blue" d="M346 53H54m14-10-14 10 14 10"></path>
    <text x="200" y="106" className="svglabel bright">יוני ליתיום באלקטרוליט</text>
    <path className="gold" d="M346 129H54m14-10-14 10 14 10" strokeDasharray="9 5"></path>
    <text x="27" y="59" className="svgnum bright">−</text>
    <text x="27" y="135" className="svgnum bright">−</text>
    <text x="370" y="59" className="svgnum bright">+</text>
    <text x="370" y="135" className="svgnum bright">+</text>
   </svg>
   <figcaption>משווים את כיוון התנועה של כל סוג חלקיק לעצמו בזמן הפריקה.</figcaption>
  </figure>
  </>}</section>
 </article>;
 if(id==='B3')return <article id="B3" className="battery-card panel" aria-labelledby="B3-title">
  <p className="tag"><bdi dir="ltr">B3</bdi> · חומר האלקטרודה</p>
  <h2 id="B3-title">איפה הליתיום נמצא בגרפיט?</h2>
  <p>בתא ליתיום־יון נפוץ, גרפיט הוא אחד החומרים באלקטרודה השלילית. גרפיט בנוי משכבות של פחמן. עכשיו מתקרבים לחלק קטן מהחומר הזה.</p>
  <p className="prompt">כשהליתיום נכנס לחומר בזמן טעינה, איפה הוא יימצא ביחס לשכבות הפחמן?</p>
  <figure>
   <svg viewBox="0 0 400 249" role="img" aria-label="הגדלה סכמטית של שלוש שכבות פחמן בגרפיט">
    <rect className="chip" fill="#203b56" x="23" y="12" width="354" height="222" rx="11"></rect>
    <path d="M72 62H328" stroke="#8cdaf6" strokeWidth="6"></path>
    <circle cx="86" cy="62" r="7" fill="#8cdaf6"></circle>
    <circle cx="108" cy="62" r="7" fill="#8cdaf6"></circle>
    <circle cx="130" cy="62" r="7" fill="#8cdaf6"></circle>
    <circle cx="152" cy="62" r="7" fill="#8cdaf6"></circle>
    <circle cx="174" cy="62" r="7" fill="#8cdaf6"></circle>
    <circle cx="196" cy="62" r="7" fill="#8cdaf6"></circle>
    <circle cx="218" cy="62" r="7" fill="#8cdaf6"></circle>
    <circle cx="240" cy="62" r="7" fill="#8cdaf6"></circle>
    <circle cx="262" cy="62" r="7" fill="#8cdaf6"></circle>
    <circle cx="284" cy="62" r="7" fill="#8cdaf6"></circle>
    <circle cx="306" cy="62" r="7" fill="#8cdaf6"></circle>
    <circle cx="328" cy="62" r="7" fill="#8cdaf6"></circle>
    <path d="M72 116H328" stroke="#8cdaf6" strokeWidth="6"></path>
    <circle cx="86" cy="116" r="7" fill="#8cdaf6"></circle>
    <circle cx="108" cy="116" r="7" fill="#8cdaf6"></circle>
    <circle cx="130" cy="116" r="7" fill="#8cdaf6"></circle>
    <circle cx="152" cy="116" r="7" fill="#8cdaf6"></circle>
    <circle cx="174" cy="116" r="7" fill="#8cdaf6"></circle>
    <circle cx="196" cy="116" r="7" fill="#8cdaf6"></circle>
    <circle cx="218" cy="116" r="7" fill="#8cdaf6"></circle>
    <circle cx="240" cy="116" r="7" fill="#8cdaf6"></circle>
    <circle cx="262" cy="116" r="7" fill="#8cdaf6"></circle>
    <circle cx="284" cy="116" r="7" fill="#8cdaf6"></circle>
    <circle cx="306" cy="116" r="7" fill="#8cdaf6"></circle>
    <circle cx="328" cy="116" r="7" fill="#8cdaf6"></circle>
    <path d="M72 170H328" stroke="#8cdaf6" strokeWidth="6"></path>
    <circle cx="86" cy="170" r="7" fill="#8cdaf6"></circle>
    <circle cx="108" cy="170" r="7" fill="#8cdaf6"></circle>
    <circle cx="130" cy="170" r="7" fill="#8cdaf6"></circle>
    <circle cx="152" cy="170" r="7" fill="#8cdaf6"></circle>
    <circle cx="174" cy="170" r="7" fill="#8cdaf6"></circle>
    <circle cx="196" cy="170" r="7" fill="#8cdaf6"></circle>
    <circle cx="218" cy="170" r="7" fill="#8cdaf6"></circle>
    <circle cx="240" cy="170" r="7" fill="#8cdaf6"></circle>
    <circle cx="262" cy="170" r="7" fill="#8cdaf6"></circle>
    <circle cx="284" cy="170" r="7" fill="#8cdaf6"></circle>
    <circle cx="306" cy="170" r="7" fill="#8cdaf6"></circle>
    <circle cx="328" cy="170" r="7" fill="#8cdaf6"></circle>
    <text x="200" y="215" className="svglabel bright">קווים כחולים: שכבות פחמן</text>
   </svg>
   <figcaption>מבט צד סכמטי. הקווים מסמנים שכבות, לא שלושה חוטים.</figcaption>
  </figure>
  <button className="secondary battery-check" type="button" aria-controls={region} aria-expanded={open} onClick={()=>setOpen(!open)}>{open?"חזרה לתחזית":"בדיקת התחזית"}</button>
  <section className="battery-reveal" id={region} hidden={!open}>{open&&<>
   <h3>הליתיום נכנס בין שכבות הפחמן</h3>
  <p>ליתיום משתלב בין השכבות בתוך הגרפיט. לתהליך הזה קוראים החדרה בין־שכבתית. בהחדרה רגילה לא נוצרת שכבה של ליתיום מתכתי על פני האלקטרודה. בפריקה ליתיום יוצא מהגרפיט בחזרה.</p>
  <figure>
   <svg viewBox="0 0 400 249" role="img" aria-label="עיגולים המסמנים ליתיום מופיעים ברווחים שבין שלוש שכבות הפחמן">
    <rect className="chip" fill="#203b56" x="23" y="12" width="354" height="222" rx="11"></rect>
    <path d="M72 62H328" stroke="#8cdaf6" strokeWidth="6"></path>
    <circle cx="86" cy="62" r="7" fill="#8cdaf6"></circle>
    <circle cx="108" cy="62" r="7" fill="#8cdaf6"></circle>
    <circle cx="130" cy="62" r="7" fill="#8cdaf6"></circle>
    <circle cx="152" cy="62" r="7" fill="#8cdaf6"></circle>
    <circle cx="174" cy="62" r="7" fill="#8cdaf6"></circle>
    <circle cx="196" cy="62" r="7" fill="#8cdaf6"></circle>
    <circle cx="218" cy="62" r="7" fill="#8cdaf6"></circle>
    <circle cx="240" cy="62" r="7" fill="#8cdaf6"></circle>
    <circle cx="262" cy="62" r="7" fill="#8cdaf6"></circle>
    <circle cx="284" cy="62" r="7" fill="#8cdaf6"></circle>
    <circle cx="306" cy="62" r="7" fill="#8cdaf6"></circle>
    <circle cx="328" cy="62" r="7" fill="#8cdaf6"></circle>
    <path d="M72 116H328" stroke="#8cdaf6" strokeWidth="6"></path>
    <circle cx="86" cy="116" r="7" fill="#8cdaf6"></circle>
    <circle cx="108" cy="116" r="7" fill="#8cdaf6"></circle>
    <circle cx="130" cy="116" r="7" fill="#8cdaf6"></circle>
    <circle cx="152" cy="116" r="7" fill="#8cdaf6"></circle>
    <circle cx="174" cy="116" r="7" fill="#8cdaf6"></circle>
    <circle cx="196" cy="116" r="7" fill="#8cdaf6"></circle>
    <circle cx="218" cy="116" r="7" fill="#8cdaf6"></circle>
    <circle cx="240" cy="116" r="7" fill="#8cdaf6"></circle>
    <circle cx="262" cy="116" r="7" fill="#8cdaf6"></circle>
    <circle cx="284" cy="116" r="7" fill="#8cdaf6"></circle>
    <circle cx="306" cy="116" r="7" fill="#8cdaf6"></circle>
    <circle cx="328" cy="116" r="7" fill="#8cdaf6"></circle>
    <path d="M72 170H328" stroke="#8cdaf6" strokeWidth="6"></path>
    <circle cx="86" cy="170" r="7" fill="#8cdaf6"></circle>
    <circle cx="108" cy="170" r="7" fill="#8cdaf6"></circle>
    <circle cx="130" cy="170" r="7" fill="#8cdaf6"></circle>
    <circle cx="152" cy="170" r="7" fill="#8cdaf6"></circle>
    <circle cx="174" cy="170" r="7" fill="#8cdaf6"></circle>
    <circle cx="196" cy="170" r="7" fill="#8cdaf6"></circle>
    <circle cx="218" cy="170" r="7" fill="#8cdaf6"></circle>
    <circle cx="240" cy="170" r="7" fill="#8cdaf6"></circle>
    <circle cx="262" cy="170" r="7" fill="#8cdaf6"></circle>
    <circle cx="284" cy="170" r="7" fill="#8cdaf6"></circle>
    <circle cx="306" cy="170" r="7" fill="#8cdaf6"></circle>
    <circle cx="328" cy="170" r="7" fill="#8cdaf6"></circle>
    <circle cx="118" cy="89" r="8" fill="#ffd486" stroke="#17283d" strokeWidth="2"></circle>
    <circle cx="207" cy="89" r="8" fill="#ffd486" stroke="#17283d" strokeWidth="2"></circle>
    <circle cx="295" cy="89" r="8" fill="#ffd486" stroke="#17283d" strokeWidth="2"></circle>
    <circle cx="154" cy="143" r="8" fill="#ffd486" stroke="#17283d" strokeWidth="2"></circle>
    <circle cx="264" cy="143" r="8" fill="#ffd486" stroke="#17283d" strokeWidth="2"></circle>
    <text x="200" y="215" className="svglabel bright">עיגול צהוב: ליתיום</text>
   </svg>
   <figcaption>העיגולים מסמנים מיקום, לא את מספר האטומים בתא או יחס מספרי.</figcaption>
  </figure>
  </>}</section>
 </article>;
 return null;
}
export function NanoBatteries(){return <main className="topic-page nano-batteries">
 <a className="back quiet battery-back" href="#course/nano">→ למפת ננו־חומרים</a>
 <p className="tag">סוללות · יחידת רשות</p><PageTitle>איך תא ליתיום־יון עובד?</PageTitle>
 <p className="battery-no-save">התחזיות הן לתרגול עצמי בלבד. הן אינן נשמרות ואינן נספרות בהתקדמות בחשבון.</p>
 {['B1','B2','B3'].map(id=><Lesson key={id} id={id}/>)}
 </main>;}
