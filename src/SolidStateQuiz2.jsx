import React,{useEffect,useMemo,useState} from 'react';
import {bidiElement} from './bidi-display.js';
import {PageTitle} from './PageTitle.jsx';
import {ConceptScope,ConceptText} from './ConceptText.jsx';
import {conceptMatches} from './concept-terms.js';
import {Formula} from './Formula.js';
import {TheoryTable} from './TheoryTable.jsx';
import {TheoryReader} from './TheoryReader.jsx';
import {proseSpeech} from './read-aloud/speech.js';
import {SourceTooltip} from './SourceTooltip.jsx';
import {LongFormulaProse} from './LongFormulaProse.jsx';
import {Quiz2Figure} from './figures-ss-quiz2.jsx';
import guide from './solid-state-quiz2-data.json';
import {quiz2FormulaContext} from './solid-state-quiz2.js';
import {parseSolidStateQuiz2Route,quiz2Sections,quiz2Href} from './solid-state-quiz2-routes.js';
import './solid-state-quiz2.css';

const sources={
 optics:['Chemistry LibreTexts · פסים, בליעה וסימום','https://chem.libretexts.org/Courses/Barry_University/CHE360%3A_Inorganic_Chemistry/08%3A_The_Crystalline_Solid_State/8.05%3A_Semiconductors-_Band_Gaps_Colors_Conductivity_and_Doping'],
 doping:['IIT Bombay · נושאי מטען ומוליכות','https://homepages.iitb.ac.in/~alsangle/MM765_Lecture_5.html'],
 planes:['Aberystwyth · מרווחים ועקיפה','https://support.imaps.aber.ac.uk/ruw/teach/334/diffraction.php'],
 diffraction:['Aberystwyth · גורם המבנה וכללי ברירה','https://support.imaps.aber.ac.uk/ruw/teach/334/diffraction.php'],
};
const lessons={SS5:'מבנה הפסים ורמת פרמי',SS6:'ספים אופטיים',SS7:'ניידות וטמפרטורה',SS8:'סימום וספירת נושאים',SS10:'סריגים ואריזה',SS11:'מישורי מילר וחוק בראג',SS12:'ניתוח דיפרקטוגרמות'};
const relatedWorked={optics:[['SS6','3','דוגמה נוספת לקצה בליעה']],doping:[['SS8','3','תורם מול מקלט'],['SS7','3','חישוב מוליכות']],planes:[['SS11','1','שרטוט מישור']],diffraction:[['SS12','1','ניתוח סדרת פסגות'],['SS10','1','גאומטריית BCC']]};
const Plain=({text})=><>{text}</>;
function PrepBlock({block,concepts=true,topic}){
 if(block.table)return <TheoryTable table={block.table}/>;
 if(block.layout==='equation')return <Formula text={block.text} context={quiz2FormulaContext(block.formulaKeys)}/>;
 if(block.style==='Figure')return <Quiz2Figure block={block}/>;
 if(block.style==='Heading')return <h3>{block.text}</h3>;
 const allowed=concepts?[...new Set(conceptMatches(block.text,'solid-state',{topic}).flatMap(m=>m.slug?[m.slug]:[]))]:[];
 const content=<LongFormulaProse text={block.text} Text={concepts?ConceptText:Plain}/>;
 return <ConceptScope course="solid-state" topic={topic} allowed={allowed}>{block.style==='Callout'?<div className="callout"><span className="callout-icon" aria-hidden="true">⚠</span><p>{content}</p></div>:<p>{content}</p>}</ConceptScope>;
}
function Blocks({blocks,concepts=true,topic}){return blocks.map(block=><PrepBlock key={block.id||block.text} block={block} concepts={concepts} topic={topic}/>)}
function Related({section,worked=false}){return <nav className="sq2-related" aria-label="קישורים לחומר הקורס"><span className="muted">מעמיקים בקורס:</span>{section.topics.map(id=><a key={id} className="action-chip" href={'#course/solid-state/'+id}>{lessons[id]}</a>)}{worked&&relatedWorked[section.id].map(([id,index,label])=><a key={id+index} href={'#course/solid-state/'+id+'/worked/'+index}>{label} ←</a>)}</nav>}
function Source({section}){const source=sources[section.id];return <SourceTooltip label="על המדריך והמקורות"><p>היקף ההכנה והנתונים מבוססים על 19 שאלות מתוך 14 תמונות ההכנה שנמסרו. הניסוחים כאן מותאמים ללמידה, והפתרונות נגזרו ונבדקו מחדש; אין זה מפתח רשמי או תחזית לתוכן הבוחן.</p><p>האיורים הם איורי הוראה מקוריים. תמונות ההכנה הפרטיות אינן מופצות באתר.</p><a href={source[1]} target="_blank" rel="noreferrer">{source[0]} ↗</a></SourceTooltip>}
function PhotonExplorer(){const [wave,setWave]=useState(600);const energy=guide.values.hc/wave;return <section className="panel sq2-explorer" aria-labelledby="sq2-explorer-title"><h3 id="sq2-explorer-title">משנים אורך גל, בודקים אנרגיה</h3><p>גררו את הסמן או השתמשו בחצי המקלדת. כיצד משתנה האנרגיה כשאורך הגל גדל?</p><label htmlFor="sq2-wave">אורך הגל בננומטר: <output htmlFor="sq2-wave" dir="ltr">{wave} nm</output></label><input type="range" id="sq2-wave" min="350" max="800" step="1" value={wave} onChange={e=>setWave(Number(e.target.value))}/><Formula text={'E = 1240/'+wave+' = '+energy.toFixed(3)+' eV'} context={quiz2FormulaContext(['E','hc','lambda'])}/><p role="status">{energy>=guide.values.gap?'האנרגיה מספיקה למעבר על פני הפער במודל האידיאלי.':'האנרגיה קטנה מהפער; היא אינה מספיקה למעבר האידיאלי.'}</p><p className="muted">מודל אנרגטי מחושב עבור הפער הנתון של CdS, ולא מדידת עוצמת בליעה.</p></section>}
function Chapter({section}){
 const blocks=guide.theory[section.id];const topic=useMemo(()=>({id:'SSQ2-'+section.id,theory:blocks}),[section.id,blocks]);
 const narration=useMemo(()=>blocks.map((b,i)=>({id:b.id,display:b.text,spoken:b.speech||proseSpeech((b.style==='Figure'?'תרשים. ':'')+b.text+(b.table?' '+b.table.rows.map(row=>row.join(', ')).join('. '):'')),style:b.style,sourceIndex:i})),[blocks]);
 return <><header className="lesson-intro sq2-chapter"><span className="eyebrow">שאלות {section.questions[0]}–{section.questions.at(-1)}</span><h2>{section.title} <Source section={section}/></h2><Related section={section}/></header><TheoryReader topic={topic} narration={narration} renderBlock={block=><PrepBlock block={block} topic={section.topics[0]}/>}/>{section.id==='optics'&&<PhotonExplorer/>}<div className="panel sq2-next"><Related section={section} worked/><a className="primary" href={quiz2Href('solutions/'+section.questions[0])}>מנסים את שאלות הפרק ←</a></div></>;
}
function Dataset(){const rows=guide.values.angles.map((angle,i)=>[angle.toFixed(2),guide.values.sinSquared[i].toFixed(5)]);return <><p>גביש קובייתי חד־אטומי. אורך הגל הוא <bdi dir="ltr">1.5406 Å</bdi> וסדר ההחזרה אחד.</p><TheoryTable table={{caption:'שבע הפסגות הראשונות שנמסרו בהכנה',columns:[{label:'2θ / °',dir:'ltr'},{label:'sin²θ',dir:'ltr'}],rows}}/></>}
function Question({question:q,practice}){
 const [show,setShow]=useState(false),[draft,setDraft]=useState('');const section=quiz2Sections.find(s=>s.id===q.section);
 return <article className="worked panel sq2-question" aria-labelledby="sq2-question-title"><div className="exercise-index">{practice?'בדיקה עצמית מקורית':'שאלת הכנה בנוסח מותאם'} · {q.id}</div><h2 id="sq2-question-title">{q.title}</h2>{q.dataset&&<Dataset/>}<div className="sq2-prompt"><Blocks blocks={q.prompt} concepts={false}/></div><label htmlFor="sq2-draft">הדרך שלי לפני הפתרון</label><textarea id="sq2-draft" value={draft} onChange={e=>setDraft(e.target.value)} placeholder="מה נתון, איזה כלל מתאים ומה כדאי לבדוק?"/><p className="muted">הטיוטה זמנית ונמחקת במעבר לשאלה אחרת. התרגול כאן אינו משנה את ציוני הבחנים או את התקדמות הקורס.</p><button type="button" className="secondary" aria-expanded={show} aria-controls="sq2-solution" onClick={()=>setShow(v=>!v)}>{show?'הסתרת הפתרון':'חשבתי על זה. מציגים פתרון'} <span aria-hidden="true">{show?'−':'+'}</span></button>{show&&<div id="sq2-solution" className="solution"><Blocks blocks={q.solution} topic={section.topics[0]}/></div>}<div className="sq2-question-links"><a href={quiz2Href(q.section)}>להסבר ולאיורים בפרק ←</a><Source section={section}/></div><Related section={section} worked/></article>;
}
export function SolidStateQuiz2({route}){
 const parsed=parseSolidStateQuiz2Route(route);const tab=parsed.tab;const section=quiz2Sections.find(s=>s.id===parsed.section)||quiz2Sections[0];const practice=tab==='practice';const questions=practice?guide.practice:guide.questions;const question=questions[(parsed.question||1)-1];
 // Route changes reset the question component and leave the native reader to stop on unmount.
 useEffect(()=>{const frame=requestAnimationFrame(()=>document.getElementById('sq2-content')?.focus({preventScroll:true}));return()=>cancelAnimationFrame(frame)},[route]);
 return <main className="topic-page sq2-page"><a className="back quiet" href="#course/solid-state">→ למפת מצב מוצק</a><section className="topic-hero"><div><div className="eyebrow">מצב מוצק / מדריך משולב לבוחן</div><PageTitle>{guide.title}</PageTitle><p className="sq2-lead">{guide.intro}</p></div></section><nav className="tabs" aria-label="שלבי ההכנה לבוחן">{[['theory','01','מבינים וממחישים',''],['solutions','02','19 שאלות ההכנה','solutions'],['practice','03','בדיקה עצמית','practice'],['recall','04','דף חזרה','recall']].map(([id,n,label,path])=><a key={id} className={tab===id?'active':''} aria-current={tab===id?'page':undefined} href={quiz2Href(path)}><span>{n}</span>{label}</a>)}</nav><section id="sq2-content" tabIndex={-1} aria-label="תוכן ההכנה לבוחן">{tab==='theory'?<><nav className="sq2-chapters" aria-label="פרקי המדריך">{quiz2Sections.map((s,i)=><a className="action-chip" key={s.id} aria-current={section.id===s.id?'page':undefined} href={quiz2Href(s.id)}>{i+1}. {s.title}</a>)}</nav><Chapter key={section.id} section={section}/><nav className="quiz-actions" aria-label="מעבר בין פרקים">{quiz2Sections.indexOf(section)>0&&<a className="secondary" href={quiz2Href(quiz2Sections[quiz2Sections.indexOf(section)-1].id)}>→ לפרק הקודם</a>}{quiz2Sections.indexOf(section)<3&&<a className="primary" href={quiz2Href(quiz2Sections[quiz2Sections.indexOf(section)+1].id)}>לפרק הבא ←</a>}</nav></>:tab==='recall'?<article className="theory panel"><Blocks blocks={guide.recall}/><a className="primary" href={quiz2Href('practice')}>לבדיקה עצמית ←</a></article>:<><p className="muted">{practice?'שמונה שאלות מקוריות נוספות להעברת העקרונות למצב חדש.':'19 שאלות ההכנה, עם הנתונים והתרשימים הדרושים בנוסח מותאם. מנסים לפני שחושפים.'}</p><nav className="question-steps" aria-label={practice?'בחירת שאלה לבדיקה עצמית':'בחירת שאלת הכנה'}>{questions.map(q=><a key={q.id} className={q.id===question.id?'current':''} aria-current={q.id===question.id?'step':undefined} href={quiz2Href(tab+'/'+q.id)} aria-label={(practice?'בדיקה עצמית ':'שאלת הכנה ')+q.id}>{q.id}</a>)}</nav><Question key={tab+'-'+question.id} question={question} practice={practice}/><nav className="quiz-actions" aria-label="מעבר בין שאלות">{question.id>1&&<a className="secondary" href={quiz2Href(tab+'/'+(question.id-1))}>→ הקודמת</a>}{question.id<questions.length&&<a className="primary" href={quiz2Href(tab+'/'+(question.id+1))}>לשאלה הבאה ←</a>}</nav></>}</section><p className="sq2-footer"><a href="#course/solid-state/exercises">למפתח תרגילי הקורס ←</a><a href="#course/solid-state/glossary">למילון המונחים ←</a><a href="#references/formulas/solid-state">לנוסחאות הקורס ←</a></p></main>;
}
