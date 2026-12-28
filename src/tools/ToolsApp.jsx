// Required: the JSX transform in this repo emits bidiElement calls for text, so every JSX file imports it.
import {bidiElement} from '../bidi-react.js';
import React,{useEffect,useState} from 'react';
import {PageTitle} from '../PageTitle.jsx';
import {Mini} from '../GeometryTable.jsx';
import {TOOLS,filterTools,parseToolsRoute,vseprResult,isValid,EXAMPLES,X_RANGE,E_RANGE,DEFAULT_INPUT} from './vsepr-logic.js';
import {LewisSvg} from '../lewis-svg.js';
import {lewisResult,EXAMPLES as LEWIS_EXAMPLES} from './lewis-logic.js';
import {gasResult,VARS,SYM,NAMES,UNITS,DEFAULT_UNITS,EXAMPLES as GAS_EXAMPLES} from './gas-logic.js';
import {realGasResult,MODES,KNOWN_GASES,REAL_EXAMPLES,REAL_UNITS,DEFAULT_REAL_UNITS,BAD_NAMES} from './real-gas-logic.js';
import {moResult,compareResult,parseSpecies,formulaOf,EXAMPLES as MO_EXAMPLES} from './mo-logic.js';
import {saltResult,volumeResult,acidResult,mixResult,acidBasePath,parseAcidBase,findSalt,saltById,acidById,asciiText,SALTS,ACIDS,STRONG_BASES} from './acid-base-logic.js';
import {fmt} from './gas-logic.js';
import {MoDiagram} from './MoDiagram.jsx';
import './tools.css';
import './mo.css';
import './share.css';
import {ShareBar} from './ShareBar.jsx';
import {TopicChips} from '../ToolChips.jsx';
import {toolPath,setLiveLink} from './share.js';
import './gas.css';

const SEEN_KEY='spectra-tools-seen';
const seenTools=()=>{try{return JSON.parse(localStorage.getItem(SEEN_KEY)||'[]')}catch{return[]}};
const markSeen=id=>{try{const s=seenTools();if(!s.includes(id))localStorage.setItem(SEEN_KEY,JSON.stringify([...s,id]))}catch{}};

// Latin formulas, numbers and degree signs stay left-to-right inside Hebrew text.
const Ltr=({text})=>text.split(/(\d[\d\s+×−=]*\d|[A-Za-z][A-Za-z0-9₀-₉]*|\d[\d.]*°)/g).map((p,i)=>i%2?<bdi key={i} dir="ltr">{p}</bdi>:p);

// A step line with no Hebrew (numbers, signs, element symbols) is one left-to-right run, so signs stay attached to their numbers.
const Line=({text})=>/[א-ת]/.test(text)?<Ltr text={text}/>:<bdi dir="ltr">{text}</bdi>;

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

// Treat each decimal angle and its degree sign as one LTR unit in Hebrew.
const VseprAngle=({text})=>/[א-ת]/.test(text)?text.split(/(\d+(?:\.\d+)?°|[A-Za-z][A-Za-z0-9₀-₉]*)/g).map((part,i)=>i%2?<bdi key={i} dir="ltr" className="bidi-short">{part}</bdi>:part):<bdi dir="ltr">{text}</bdi>;

function VseprTool({initial}){
 const [x,setX]=useState(initial.x),[e,setE]=useState(initial.e);
 useEffect(()=>{markSeen('vsepr')},[]);
 useEffect(()=>{setX(initial.x);setE(initial.e)},[initial.x,initial.e]);
 const r=vseprResult(x,e);
 useEffect(()=>{setLiveLink(toolPath.vsepr(x,e))},[x,e]);
 const back=()=>{if(history.length>1)history.back();else location.hash='tools'};
 return <main className="topic-page ref-page tools-page">
  <PageTitle className="ref-title">צורת מולקולה (VSEPR)</PageTitle><TopicChips toolId="vsepr"/>
  <div className="tool-bar">
   <button className="tool-btn" onClick={back}>→ חזרה</button>
   <button className="tool-btn" onClick={()=>{setX(DEFAULT_INPUT.x);setE(DEFAULT_INPUT.e)}}>איפוס</button>
  </div>
  {r&&<ShareBar path={toolPath.vsepr(x,e)} text={`צורת מולקולה (VSEPR): ${r.type}, ${r.shape}`}/>}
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
      <dt>זווית קשר</dt><dd><VseprAngle text={r.angle}/></dd></dl>
    </div>
   </div>
   <div className="tool-steps mo-steps">{r.steps.map((s,i)=><details className="tool-step" key={i+s.title} open><summary><span className="n" dir="ltr">{i+1}</span>{s.title}</summary>
    <p className="line">{i===r.steps.length-1?<VseprAngle text={s.line}/>:<Line text={s.line}/>}</p><p className="why">{s.why}</p></details>)}</div>
  </section>}
  <nav className="tool-links" aria-label="תרגול קשור"><a href="#/references/geometry">טבלת הגאומטריות</a><a href="#/course/84102/P14">הנושא: מבנה לואיס, רזוננס, VSEPR וקוטביות</a><a href="#/tools">כל הכלים</a></nav>
 </main>;
}


const LEWIS_NOTES={
 metalion:'יון של מתכת: מבנה לואיס מתאים לאטומים לא־מתכתיים, ולכן לא מוצג כאן.',
 ionic:'חומר יוני: אין מבנה לואיס של מולקולה. הנוסחה מתארת יחס בין יונים.',
 ion:'יון מימן: אין מבנה לואיס.',
 unreadable:<>לא הצלחתי לקרוא את הנוסחה. דוגמאות: <bdi dir="ltr">H2O</bdi>, <bdi dir="ltr">NH4+</bdi>, <bdi dir="ltr">CO3^2-</bdi>.</>,
 none:'לא בטוח: המבנה הזה מחוץ למודל שהקורס מלמד, ולכן לא מוצג כאן.'
};
function LewisTool({initial}){
 const [text,setText]=useState(initial.formula||'');
 useEffect(()=>{markSeen('lewis')},[]);
 useEffect(()=>{setText(initial.formula||'')},[initial.formula]);
 const r=lewisResult(text);
 const lpath=toolPath.lewis(r.status==='ok'?r.formula:'');
 useEffect(()=>{setLiveLink(lpath)},[lpath]);
 const back=()=>{if(history.length>1)history.back();else location.hash='tools'};
 const notes=[];
 if(r.status==='ok'){
  if(r.radical)notes.push('רדיקל: יש אלקטרון לא מזווג (נקודה בודדת).');
  if(r.resonance)notes.push('יש מבני תהודה: הקשר הכפול יכול לעבור בין אטומים שווים, והמבנה האמיתי הוא ממוצע שלהם.');
  if(r.expanded)notes.push('אוקטט מורחב: האטום המרכזי (מחזור 3 ומעלה) עם יותר מ־8 אלקטרונים, כדי להקטין מטען פורמלי.');
  if(r.deficient)notes.push('חסר אלקטרונים: פחות מ־8 סביב האטום המרכזי.');
 }
 return <main className="topic-page ref-page tools-page">
  <PageTitle className="ref-title">מבנה לואיס</PageTitle><TopicChips toolId="lewis"/>
  <div className="tool-bar">
   <button className="tool-btn" onClick={back}>→ חזרה</button>
   <button className="tool-btn" onClick={()=>setText('')}>איפוס</button>
  </div>
  {r.status==='ok'&&<ShareBar path={lpath} text={`מבנה לואיס של ${r.formula}`}/>}
  <section className="tool-inputs panel" aria-label="קלט">
   <label className="tool-field"><span className="lbl">נוסחה</span>
    <input className="tools-filter tool-formula" dir="ltr" type="text" value={text} onChange={e=>setText(e.target.value)} placeholder="CO3^2-" autoComplete="off" autoCapitalize="off" spellCheck={false} aria-describedby="lw-hint"/></label>
   <p className="tool-hint" id="lw-hint">מספרים אחרי אות הופכים לתחתיים. מטען: <bdi dir="ltr">NH4+</bdi> או <bdi dir="ltr">CO3^2-</bdi> (עם ^ או רווח לפני המטען).</p>
   <div className="tool-chips" role="group" aria-label="דוגמאות">{LEWIS_EXAMPLES.map(f=><button key={f} className="tool-chip" aria-pressed={r.formula===f} onClick={()=>setText(f)}><bdi dir="ltr">{f}</bdi></button>)}</div>
  </section>
  {r.status!=='empty'&&<section className="tool-result panel" aria-live="polite" aria-label="תוצאה">
   {r.status==='ok'?<>
    <h2 className="tool-formula-title"><bdi dir="ltr">{r.formula}</bdi>{r.resonance?<span className="tool-count"> · {r.forms.length} מבני תהודה</span>:null}</h2>
    <div className="lewis-forms">{r.forms.map((f,i)=><div className="lewis-form" key={i}>{i>0&&<span className="lewis-arrow" aria-hidden="true">↔</span>}<LewisSvg st={f} total={r.charge} label={'מבנה לואיס של '+r.formula+(r.forms.length>1?', מבנה '+(i+1)+' מתוך '+r.forms.length:'')}/></div>)}</div>
    {notes.length>0&&<ul className="tool-notes">{notes.map((n,i)=><li key={i}>{n}</li>)}</ul>}
    <div className="tool-steps mo-steps">{r.steps.map((s,i)=><details className="tool-step" key={i+s.title} open><summary><span className="n" dir="ltr">{i+1}</span>{s.title}</summary>
     <p className="line"><Line text={s.line}/></p><p className="why">{s.why}</p></details>)}</div>
   </>:<p className="tools-empty">{LEWIS_NOTES[r.status]||LEWIS_NOTES.none}</p>}
  </section>}
  <nav className="tool-links" aria-label="תרגול קשור"><a href="#/tools/vsepr">צורת מולקולה (VSEPR)</a><a href="#/course/84102/P14">הנושא: מבנה לואיס, רזוננס, VSEPR וקוטביות</a><a href="#/tools">כל הכלים</a></nav>
 </main>;
}

// Mixed Hebrew and Latin text: every non-Hebrew run (symbols, numbers, units, degree signs) is one left-to-right run.
const LtrRuns=({text})=>text.split(/([א-ת]+(?:[־'"][א-ת]+)*)/g).map((p,i)=>{
 if(i%2||!/[A-Za-z0-9°]/.test(p))return p;
 const m=/^([\s־,.:;]*)([\s\S]*?)([\s,.:;]*)$/.exec(p);
 return <React.Fragment key={i}>{m[1]}<bdi dir="ltr">{m[2]}</bdi>{m[3]}</React.Fragment>;
});
// A number stays with its unit when a line wraps.
const GasLine=({text})=>{const t=text.replace(/(\d) (?=(?:atm|bar|kPa|mmHg|mL|L|mol|g\/mol|g|K|°C)(?![A-Za-z]))/g,'$1\u00A0');return /[א-ת]/.test(t)?<LtrRuns text={t}/>:<bdi dir="ltr">{t}</bdi>};

const GAS_BAD={num:'כתבו מספר בלבד, בלי יחידות',thousands:'השתמשו בנקודה או בפסיק עשרוני בלבד, בלי מפריד אלפים',pos:'צריך מספר גדול מ־0',zero:'הטמפרטורה חייבת להיות מעל 0 K',need:'צריך להזין מסה מולרית',range:'התוצאה לא סבירה, בדקו את הנתונים'};
function GasTool(){
 const [unknown,setUnknown]=useState('v');
 const [vals,setVals]=useState({p:'',v:'',n:'',t:''});
 const [units,setUnits]=useState(DEFAULT_UNITS);
 const [molar,setMolar]=useState('');
 useEffect(()=>{markSeen('gas')},[]);
 const r=gasResult({unknown,vals,units,molar});
 const back=()=>{if(history.length>1)history.back();else location.hash='tools'};
 const reset=()=>{setVals({p:'',v:'',n:'',t:''});setUnits(DEFAULT_UNITS);setMolar('');setUnknown('v')};
 const load=e=>{setUnknown(e.unknown);setVals({p:'',v:'',n:'',t:'',...e.vals});setUnits(e.units);setMolar(e.molar)};
 const bad=k=>r.status==='invalid'?r.bad.find(b=>b.k===k):null;
 const needMolar=VARS.some(k=>units[k]==='g');
 const field=k=>{
  const isU=k===unknown;
  return <div className={'gas-row'+(isU?' is-unknown':'')} key={k}>
   <label className="lbl" htmlFor={'gas-'+k}>{NAMES[k]} (<bdi dir="ltr">{SYM[k]}</bdi>)</label>
   {isU?<span className="gas-q" aria-hidden="true">?</span>
    :<input id={'gas-'+k} className="tools-filter gas-in" dir="ltr" type="text" inputMode="decimal" value={vals[k]} onChange={e=>setVals({...vals,[k]:e.target.value})} autoComplete="off" aria-invalid={!!bad(k)} aria-describedby={bad(k)?'gas-err-'+k:undefined}/>}
   <select className="gas-unit" dir="ltr" value={units[k]} onChange={e=>setUnits({...units,[k]:e.target.value})} aria-label={'יחידה של '+NAMES[k]}>{UNITS[k].map(u=><option key={u.u} value={u.u}>{u.u}</option>)}</select>
   {bad(k)&&<p className="gas-err" id={'gas-err-'+k}>{GAS_BAD[bad(k).why]}</p>}
  </div>;
 };
 return <main className="topic-page ref-page tools-page">
  <PageTitle className="ref-title">גז אידיאלי</PageTitle><TopicChips toolId="gas"/>
  <div className="tool-bar">
   <button className="tool-btn" onClick={back}>→ חזרה</button>
   <button className="tool-btn" onClick={reset}>איפוס</button>
  </div>
  <section className="tool-inputs panel" aria-label="קלט">
   <div className="gas-pick" role="group" aria-label="הנעלם"><span className="lbl">מה מחשבים?</span>
    <div className="tool-chips">{VARS.map(k=><button key={k} className="tool-chip" aria-pressed={unknown===k} onClick={()=>setUnknown(k)}>{NAMES[k]} (<bdi dir="ltr">{SYM[k]}</bdi>)</button>)}</div></div>
   {VARS.map(field)}
   {needMolar&&<div className="gas-row"><label className="lbl" htmlFor="gas-molar">מסה מולרית (<bdi dir="ltr">M</bdi>)</label>
    <input id="gas-molar" className="tools-filter gas-in" dir="ltr" type="text" inputMode="decimal" value={molar} onChange={e=>setMolar(e.target.value)} autoComplete="off" aria-invalid={!!bad('molar')}/>
    <span className="gas-unit-fixed" dir="ltr">g/mol</span>{bad('molar')&&<p className="gas-err">{GAS_BAD[bad('molar').why]}</p>}</div>}
   <div className="tool-chips" role="group" aria-label="דוגמאות">{GAS_EXAMPLES.map(e=><button key={e.id} className="tool-chip" onClick={()=>load(e)}><LtrRuns text={e.label}/></button>)}</div>
   <p className="tool-hint"><LtrRuns text="טמפרטורה ב־°C מומרת לקלווין. כותבים מספר בלבד. נקודה או פסיק הם עשרוניים, ואין מפריד אלפים (כותבים 1000, לא 1,000)."/></p>
  </section>
  {r.status==='need'&&<p className="tools-empty" aria-live="polite">חסר עוד: {r.missing.map(k=>NAMES[k]).join(', ')}.</p>}
  {r.status==='ok'&&<section className="tool-result panel" aria-live="polite" aria-label="תוצאה">
   <h2 className="tool-formula-title"><bdi dir="ltr">{r.answerText}</bdi></h2>
   <div className="tool-steps mo-steps">{r.steps.map((s,i)=><details className="tool-step" key={i+s.title} open><summary><span className="n" dir="ltr">{i+1}</span>{s.title}</summary>
    {s.lines.map((l,j)=><p className="line" key={j}><GasLine text={l}/></p>)}<p className="why"><LtrRuns text={s.why}/></p></details>)}</div>
  </section>}
  <nav className="tool-links" aria-label="קישורים"><a href="#/tools/gas-real">גז אמיתי (ואן דר ואלס)</a><a href="#/tools">כל הכלים</a></nav>
 </main>;
}

const fmtRange=x=>String(Number(x.toPrecision(6)));
const REAL_FIELDS={pz:['n','v','t','a','b'],a:['n','v','t','b','z'],n:['p','v','t','a','b']};
const REAL_LABEL={p:['לחץ מדוד','P'],n:['כמות חומר','n'],v:['נפח כולל','V'],t:['טמפרטורה','T'],a:['קבוע המשיכה','a'],b:['נפח מולקולרי','b'],z:['מקדם דחיסות','Z']};
const REAL_FIXED={a:'L²·atm/mol²',b:'L/mol'};
function RealGasTool(){
 const [mode,setMode]=useState('pz');
 const [vals,setVals]=useState({n:'',v:'',t:'',a:'',b:'',z:''});
 const [units,setUnits]=useState(DEFAULT_REAL_UNITS);
 const [molar,setMolar]=useState('');
 useEffect(()=>{markSeen('gas-real')},[]);
 const r=realGasResult({mode,vals,units,molar});
 const back=()=>{if(history.length>1)history.back();else location.hash='tools'};
 const empty={n:'',v:'',t:'',a:'',b:'',z:''};
 const reset=()=>{setVals(empty);setUnits(DEFAULT_REAL_UNITS);setMolar('');setMode('pz')};
 const load=e=>{setMode(e.mode);setVals({...empty,...e.vals});setUnits(e.units);setMolar(e.molar)};
 const fillGas=g=>setVals({...vals,a:g.a,b:g.b});
 const bad=k=>r.status==='invalid'?r.bad.find(b=>b.k===k):null;
 const msg=b=>b.why==='noroot'?'לא נמצא n שנותן את הלחץ הזה. בדקו את הנתונים':b.why==='nb'?'הנפח חייב להיות גדול מ־nb, כלומר מ־n × b':b.why==='range'?'Z גבוה מדי: הוא חייב להיות קטן מ־V / (V − nb) = '+fmtRange(b.bound):GAS_BAD[b.why];
 const fieldRow=k=>{
  const [name,sym]=REAL_LABEL[k];const un=REAL_UNITS[k];
  return <div className="gas-row" key={k}>
   <label className="lbl" htmlFor={'rg-'+k}>{name} (<bdi dir="ltr">{sym}</bdi>)</label>
   <input id={'rg-'+k} className="tools-filter gas-in" dir="ltr" type="text" inputMode="decimal" value={vals[k]} onChange={e=>setVals({...vals,[k]:e.target.value})} autoComplete="off" aria-invalid={!!bad(k)} aria-describedby={bad(k)?'rg-err-'+k:undefined}/>
   {un?<select className="gas-unit" dir="ltr" value={units[k]} onChange={e=>setUnits({...units,[k]:e.target.value})} aria-label={'יחידה של '+name}>{un.map(u=><option key={u.u} value={u.u}>{u.u}</option>)}</select>
    :<span className="gas-unit-fixed" dir="ltr">{REAL_FIXED[k]||''}</span>}
   {bad(k)&&<p className="gas-err" id={'rg-err-'+k}>{msg(bad(k))}</p>}
  </div>;
 };
 return <main className="topic-page ref-page tools-page">
  <PageTitle className="ref-title">גז אמיתי (ואן דר ואלס)</PageTitle><TopicChips toolId="gas-real"/>
  <div className="tool-bar">
   <button className="tool-btn" onClick={back}>→ חזרה</button>
   <button className="tool-btn" onClick={reset}>איפוס</button>
  </div>
  <section className="tool-inputs panel" aria-label="קלט">
   <div className="gas-pick" role="group" aria-label="מה מחשבים"><span className="lbl">מה מחשבים?</span>
    <div className="tool-chips">{MODES.map(m=><button key={m.id} className="tool-chip" aria-pressed={mode===m.id} onClick={()=>setMode(m.id)}><LtrRuns text={m.label}/></button>)}</div></div>
   {REAL_FIELDS[mode].map(fieldRow)}
   {units.n==='g'&&<div className="gas-row"><label className="lbl" htmlFor="rg-molar">מסה מולרית (<bdi dir="ltr">M</bdi>)</label>
    <input id="rg-molar" className="tools-filter gas-in" dir="ltr" type="text" inputMode="decimal" value={molar} onChange={e=>setMolar(e.target.value)} autoComplete="off" aria-invalid={!!bad('molar')}/>
    <span className="gas-unit-fixed" dir="ltr">g/mol</span>{bad('molar')&&<p className="gas-err">{GAS_BAD[bad('molar').why]}</p>}</div>}
   {(mode==='pz'||mode==='n')&&<div className="gas-pick"><span className="lbl"><LtrRuns text="a ו־b של גז מהתרגילים"/></span>
    <div className="tool-chips" role="group" aria-label="גזים">{KNOWN_GASES.map(g=><button key={g.id} className="tool-chip" onClick={()=>fillGas(g)}><bdi dir="ltr">{g.label}</bdi></button>)}</div></div>}
   <div className="tool-chips" role="group" aria-label="דוגמאות">{REAL_EXAMPLES.map(e=><button key={e.id} className="tool-chip" onClick={()=>load(e)}><LtrRuns text={e.label}/></button>)}</div>
   <p className="tool-hint"><LtrRuns text="V הוא הנפח הכולל של הכלי, לא נפח מולרי. כותבים מספר בלבד. נקודה או פסיק הם עשרוניים, ואין מפריד אלפים: כותבים 1000 ולא 1,000."/></p>
  </section>
  {r.status==='need'&&<p className="tools-empty" aria-live="polite">חסר עוד: {r.missing.map(k=>REAL_LABEL[k][0]).join(', ')}.</p>}
  {r.status==='ok'&&<section className="tool-result panel" aria-live="polite" aria-label="תוצאה">
   <h2 className="tool-formula-title">{r.answerText.split(', ').map((x,i,all)=><React.Fragment key={i}>{i>0&&' '}<bdi dir="ltr" className="nw">{x+(i<all.length-1?',':'')}</bdi></React.Fragment>)}</h2>
   {r.warn==='negative'&&<p className="gas-err">הלחץ יצא שלילי. המודל לא מתאר את המצב הזה (למשל טמפרטורה נמוכה מדי), ולכן אין לו משמעות פיזיקלית.</p>}
   <div className="tool-steps mo-steps">{r.steps.map((s,i)=><details className="tool-step" key={i+s.title} open><summary><span className="n" dir="ltr">{i+1}</span>{s.title}</summary>
    {s.lines.map((l,j)=><p className="line" key={j}><GasLine text={l}/></p>)}<p className="why"><LtrRuns text={s.why}/></p></details>)}</div>
  </section>}
  <nav className="tool-links" aria-label="קישורים"><a href="#/tools/gas">גז אידיאלי</a><a href="#/tools">כל הכלים</a></nav>
 </main>;
}

// Mixed Hebrew and Latin text: every non-Hebrew run (symbols, numbers, units) is one left-to-right run.
const MoRuns=({text})=>text.split(/([א-ת]+(?:[־'"][א-ת]+)*)/g).map((p,i)=>{
 if(i%2||!/[A-Za-z0-9*σπ]/.test(p))return p;
 const m=/^([\s־,.:;()]*)([\s\S]*?)([\s,.:;()]*)$/.exec(p);
 return <React.Fragment key={i}>{m[1]}<bdi dir="ltr">{m[2]}</bdi>{m[3]}</React.Fragment>;
});
const MO_BAD={format:'לא הצלחתי לקרוא את הנוסחה. כותבים שני אטומים, למשל N2, O2- או CO+. מולקולה עם שלושה אטומים, כמו CO2, מחוץ לכלי.',atoms:'הכלי מכיר רק את האטומים H, He, Li, Be, B, C, N, O, F ו־Ne.',periods:'בקורס יש רק דו־אטומיות של אטומים מאותו מחזור (מחזור 1 או 2). H עם אטום ממחזור 2 מחוץ לקורס.',noble:'ל־He ול־Ne אין אלקטרושליליות בקורס, ולכן אפשר רק He₂ ו־Ne₂ (או יונים שלהם).',lowz:'זוג של אטומים שונים עם H, Li או Be מחוץ לקורס. בקורס רק אורביטלים קרובים באנרגיה משלבים, והזוגות בנושא הם מסוג CO ו־NO. אפשר H₂, Li₂ ו־Be₂.',none:'אין אלקטרונים בערכיות, ולכן אין מה למלא.',many:'יותר מדי אלקטרונים לאורביטלים של הערכיות.'};
const moMessage=r=>r.status==='bad'?MO_BAD.format:MO_BAD[r.reason]||MO_BAD.format;
const variants=raw=>{const p=parseSpecies(raw);if(!p.a)return [];return [-1,0,1].map(c=>p.charge+c).filter(c=>c!==p.charge||false).map(c=>formulaOf(p.a,p.b,c));};
function MoView({r,title}){
 return <>
  <h2 className="tool-formula-title"><bdi dir="ltr">{r.formula}</bdi>{title&&<span className="tool-count"> · {title}</span>}</h2>
  <div className="mo-fig"><MoDiagram r={r}/></div>
  <p className="mo-config"><bdi dir="ltr">{r.config.split(/(?=\()/).map((g,i)=><span className="mo-orb" key={i}>{g}</span>)}</bdi></p>
  <p className="mo-facts"><MoRuns text={`BO = ${r.bo}, ${r.magnetic}`}/></p>
 </>;
}
function MoTool({initial}){
 const [text,setText]=useState(initial.formula||'');
 const [cmp,setCmp]=useState(initial.compare||'');
 useEffect(()=>{markSeen('mo')},[]);
 useEffect(()=>{setText(initial.formula||'');setCmp(initial.compare||'')},[initial.formula,initial.compare]);
 const r=moResult(text);
 const c=cmp.trim()?compareResult(text,cmp):null;
 const mpath=toolPath.mo(r.status==='ok'?r.formula:'',r.status==='ok'&&c&&c.status==='ok'?c.second.formula:'');
 useEffect(()=>{setLiveLink(mpath)},[mpath]);
 const back=()=>{if(history.length>1)history.back();else location.hash='tools'};
 return <main className="topic-page ref-page tools-page">
  <PageTitle className="ref-title">אורביטלים מולקולריים (MO)</PageTitle><TopicChips toolId="mo"/>
  <div className="tool-bar">
   <button className="tool-btn" onClick={back}>→ חזרה</button>
   <button className="tool-btn" onClick={()=>{setText('');setCmp('')}}>איפוס</button>
  </div>
  {r.status==='ok'&&<ShareBar path={mpath} text={`אורביטלים מולקולריים (MO): ${r.formula}${c&&c.status==='ok'?' ו'+c.second.formula:''}`}/>}
  <section className="tool-inputs panel" aria-label="קלט">
   <label className="tool-field"><span className="lbl">מולקולה דו־אטומית או יון</span>
    <input className="tools-filter tool-formula" dir="ltr" type="text" value={text} onChange={e=>setText(e.target.value)} placeholder="NO+" autoComplete="off" autoCapitalize="off" spellCheck={false} aria-describedby="mo-hint"/></label>
   <p className="tool-hint" id="mo-hint">שני אטומים ממחזור 1 או 2. מספרים אחרי אות הופכים לתחתיים. מטען: <bdi dir="ltr">NO+</bdi> או <bdi dir="ltr">O2^2-</bdi>.</p>
   <div className="tool-chips" role="group" aria-label="דוגמאות">{MO_EXAMPLES.map(f=><button key={f} className="tool-chip" aria-pressed={r.formula===f} onClick={()=>{setText(f);setCmp('')}}><bdi dir="ltr">{f}</bdi></button>)}</div>
   {r.status==='ok'&&<>
    <label className="tool-field"><span className="lbl">השוואה לחלקיק אחר (לא חובה)</span>
     <input className="tools-filter tool-formula" dir="ltr" type="text" value={cmp} onChange={e=>setCmp(e.target.value)} placeholder={variants(text)[0]||''} autoComplete="off" autoCapitalize="off" spellCheck={false} id="mo-cmp"/></label>
    <div className="tool-chips" role="group" aria-label="השוואה מהירה">{variants(text).map(f=><button key={f} className="tool-chip" aria-pressed={c&&c.second&&c.second.formula===f} onClick={()=>setCmp(f)}><bdi dir="ltr">{f}</bdi></button>)}</div>
   </>}
  </section>
  {r.status==='empty'?null:r.status!=='ok'?<section className="tool-result panel" aria-live="polite" aria-label="תוצאה"><p className="tools-empty">{moMessage(r)}</p></section>
  :<section className="tool-result panel" aria-live="polite" aria-label="תוצאה">
   <MoView r={r}/>
   {r.bo<=0&&<p className="gas-err">BO אפס: אין קשר יציב, והמולקולה לא מתקיימת.</p>}
   <div className="tool-steps mo-steps">{r.steps.map((s,i)=><details className="tool-step" key={i+s.title} open><summary><span className="n" dir="ltr">{i+1}</span>{s.title}</summary>
    {s.lines.map((l,j)=><p className="line" key={j}><MoRuns text={l}/></p>)}<p className="why"><MoRuns text={s.why}/></p></details>)}</div>
  </section>}
  {c&&c.status!=='ok'&&<section className="tool-result panel" aria-live="polite" aria-label="השוואה"><p className="tools-empty">{c.status==='second'?moMessage(c.second):moMessage(c.first)}</p></section>}
  {c&&c.status==='ok'&&<section className="tool-result panel" aria-live="polite" aria-label="השוואה">
   <h2 className="tool-formula-title">השוואה: <bdi dir="ltr">{c.first.formula}</bdi> ו־<bdi dir="ltr">{c.second.formula}</bdi></h2>
   <div className="mo-pair">{[c.first,c.second].map(x=><div className="mo-col" key={x.formula}><MoView r={x}/></div>)}</div>
   <ul className="tool-notes">{c.lines.map((l,i)=><li key={i}><MoRuns text={l}/></li>)}{c.change&&<li><MoRuns text={c.change}/></li>}</ul>
  </section>}
  <nav className="tool-links" aria-label="קישורים"><a href="#/course/84102/P15">הנושא: תורת MO</a><a href="#/course/84102/P16">תורת MO להטרו־גרעיניות</a><a href="#/tools">כל הכלים</a></nav>
 </main>;
}

// Acid-base tool: a salt in water, the volume needed for a target pH, a weak acid, and mixing a weak acid with a
// strong base. Formulas and numbers are left-to-right runs inside the Hebrew labels, as on every other tool page.
const AB_MODES=[{id:'salt',label:'מלח במים'},{id:'volume',label:'נפח ל-pH יעד'},{id:'acid',label:'חומצה חלשה'},{id:'mix',label:'ערבוב עם בסיס חזק'}];
const AB_BAD={need:'צריך למלא את השדה',thousands:'בלי מפריד אלפים: כותבים 1000 ולא 1,000',num:'כתבו מספר בלבד',pos:'צריך מספר גדול מ־0',range:'ה-pH בין 0 ל־14'};
const AB_NOANSWER={
 neutral:'המלח הזה מתפרק ליונים צופים בלבד, ולכן התמיסה נייטרלית בכל ריכוז. אין נפח שמשיג pH אחר.',
 amphiprotic:'ה-pH של מלח אמפוטרי כמעט אינו תלוי בריכוז, ולכן אין נפח שמשיג pH אחר.',
 side:'המלח הזה נותן תמיסה בכיוון ההפוך: ה-pH המבוקש נמצא בצד השני של 7.'
};
const AB_UNKNOWN='המלח הזה מחוץ למערכת של הנושא. אפשר לבחור אחד מהמלחים שלמטה.';
const AB_ACID_UNKNOWN='החומצה הזו מחוץ למערכת של הנושא. אפשר לבחור אחת מהחומצות שלמטה.';

function AcidBaseTool({initial}){
 const start=initial||{};
 const [mode,setMode]=useState(start.mode||'salt');
 const [saltText,setSaltText]=useState((saltById(start.saltId)||SALTS[2]).formula);
 const [acidText,setAcidText]=useState((acidById(start.acidId)||ACIDS[1]).formula);
 const [conc,setConc]=useState(start.conc||'0.20');
 const [mass,setMass]=useState(start.mass||'');
 const [target,setTarget]=useState(start.pH||'');
 const [acidC,setAcidC]=useState(start.acidC||'0.10');
 const [acidV,setAcidV]=useState(start.acidV||'100');
 const [baseV,setBaseV]=useState(start.baseV||'100');
 const [baseC,setBaseC]=useState(start.baseC||'0.10');
 const [baseId,setBaseId]=useState('NaOH');
 const [kText,setKText]=useState('');
 const [mText,setMText]=useState('');
 useEffect(()=>{markSeen('acid-base')},[]);
 useEffect(()=>{setMode(start.mode||'salt');if(start.saltId)setSaltText((saltById(start.saltId)||SALTS[2]).formula);if(start.acidId)setAcidText((acidById(start.acidId)||ACIDS[1]).formula);
  if(start.conc)setConc(start.conc);if(start.mass)setMass(start.mass);if(start.pH)setTarget(start.pH);
  if(start.acidC)setAcidC(start.acidC);if(start.acidV)setAcidV(start.acidV);if(start.baseV)setBaseV(start.baseV);if(start.baseC)setBaseC(start.baseC)},[start.mode,start.saltId,start.acidId,start.conc,start.mass,start.pH,start.acidC,start.acidV,start.baseV,start.baseC]);
 const salt=findSalt(saltText);
 const acid=ACIDS.find(a=>asciiText(a.formula)===asciiText(acidText))||null;
 const r=mode==='salt'?(salt?saltResult({saltId:salt.id,conc,kText}):{status:'unknown'})
  :mode==='volume'?(salt?volumeResult({saltId:salt.id,mass,pH:target,kText,mText}):{status:'unknown'})
  :mode==='acid'?(acid?acidResult({acidId:acid.id,conc,kText}):{status:'unknown'})
  :(acid?mixResult({acidId:acid.id,acidC,acidV,baseV,baseC,baseId,kText}):{status:'unknown'});
 const sharePath=mode==='salt'?acidBasePath({mode:'salt',saltId:salt&&salt.id,conc})
  :mode==='volume'?acidBasePath({mode:'volume',saltId:salt&&salt.id,mass,pH:target})
  :mode==='acid'?acidBasePath({mode:'acid',acidId:acid&&acid.id,conc})
  :acidBasePath({mode:'mix',acidId:acid&&acid.id,acidC,acidV,baseV,baseC});
 useEffect(()=>{setLiveLink(sharePath)},[sharePath]);
 const back=()=>{if(history.length>1)history.back();else location.hash='tools'};
 const reset=()=>{setConc('0.20');setMass('');setTarget('');setAcidC('0.10');setAcidV('100');setBaseV('100');setBaseC('0.10');setKText('');setMText('')};
 const badOf=k=>r.status==='invalid'?r.bad.find(b=>b.k===k):null;
 const err=k=>{const b=badOf(k);return b?<p className="gas-err">{AB_BAD[b.why]||AB_BAD.num}</p>:null};
 const numRow=(id,label,value,onChange,unit,errKey,extra)=>{
  const [name,sym]=label;
  return <div className="gas-row" key={id}>
   <label className="lbl" htmlFor={id}>{name}{sym&&<> (<bdi dir="ltr">{sym}</bdi>)</>}</label>
   <input id={id} className="tools-filter gas-in" dir="ltr" type="text" inputMode="decimal" value={value} onChange={e=>onChange(e.target.value)} autoComplete="off" aria-invalid={!!badOf(errKey)} aria-describedby={badOf(errKey)?id+'-err':undefined}/>
   <span className="gas-unit-fixed" dir="ltr">{unit}</span>
   {err(errKey)}{extra}
  </div>;
 };
 const kField=<div className="gas-row">
  <label className="lbl" htmlFor="ab-k">קבוע מהינתון (<bdi dir="ltr">Ka</bdi> או <bdi dir="ltr">Kb</bdi>)</label>
  <input id="ab-k" className="tools-filter gas-in" dir="ltr" type="text" value={kText} onChange={e=>setKText(e.target.value)} placeholder="לפי ברירת המחדל" autoComplete="off"/>
  <span className="gas-unit-fixed" dir="ltr">M</span>
 </div>;
 const saltChips=<div className="tool-chips" role="group" aria-label="מלחים">{SALTS.map(s=><button key={s.id} className="tool-chip" aria-pressed={salt&&salt.id===s.id} onClick={()=>setSaltText(s.formula)}><bdi dir="ltr">{s.formula}</bdi></button>)}</div>;
 const acidChips=<div className="tool-chips" role="group" aria-label="חומצות">{ACIDS.map(a=><button key={a.id} className="tool-chip" aria-pressed={acid&&acid.id===a.id} onClick={()=>setAcidText(a.formula)}><bdi dir="ltr">{a.formula}</bdi></button>)}</div>;
 const steps=r.status==='ok'?r.steps:null;
 return <main className="topic-page ref-page tools-page">
  <PageTitle className="ref-title">חומצה-בסיס: pH של תמיסות</PageTitle><TopicChips toolId="acid-base"/>
  <div className="tool-bar">
   <button className="tool-btn" onClick={back}>→ חזרה</button>
   <button className="tool-btn" onClick={reset}>איפוס</button>
  </div>
  {r.status==='ok'&&<ShareBar path={sharePath} text={'חומצה-בסיס: pH = '+r.pH+(r.mode==='volume'?' , '+r.answerText:'')}/>}
  <section className="tool-inputs panel" aria-label="קלט">
   <div className="gas-pick" role="group" aria-label="מה מחשבים"><span className="lbl">מה מחשבים?</span>
    <div className="tool-chips">{AB_MODES.map(m=><button key={m.id} className="tool-chip" aria-pressed={mode===m.id} onClick={()=>setMode(m.id)}>{m.label}</button>)}</div>
   </div>
   {(mode==='salt'||mode==='volume')&&<label className="tool-field"><span className="lbl">מלח</span>
    <input className="tools-filter tool-formula" dir="ltr" type="text" value={saltText} onChange={e=>setSaltText(e.target.value)} placeholder="CH3COONa" autoComplete="off" autoCapitalize="off" spellCheck={false} aria-describedby="ab-salt-hint"/></label>}
   {(mode==='salt'||mode==='volume')&&<p className="tool-hint" id="ab-salt-hint">הנוסחה של המלח. מספרים אחרי אות הופכים לתחתיים, וסוגריים אינם נדרשים.</p>}
   {(mode==='salt'||mode==='volume')&&saltChips}
   {(mode==='acid'||mode==='mix')&&<label className="tool-field"><span className="lbl">חומצה חלשה</span>
    <input className="tools-filter tool-formula" dir="ltr" type="text" value={acidText} onChange={e=>setAcidText(e.target.value)} placeholder="HCOOH" autoComplete="off" autoCapitalize="off" spellCheck={false}/></label>}
   {(mode==='acid'||mode==='mix')&&acidChips}
   {mode==='salt'&&numRow('ab-c',['ריכוז המלח','c'],conc,setConc,'M','c')}
   {mode==='volume'&&numRow('ab-m',['מסה של מלח מוצק','m'],mass,setMass,'g','mass')}
   {mode==='volume'&&numRow('ab-ph',['pH מבוקש','pH'],target,setTarget,'','pH')}
   {mode==='volume'&&<div className="gas-row">
     <label className="lbl" htmlFor="ab-mm">מסה מולרית (<bdi dir="ltr">M</bdi>)</label>
     <input id="ab-mm" className="tools-filter gas-in" dir="ltr" type="text" value={mText} onChange={e=>setMText(e.target.value)} placeholder="לפי הטבלה" autoComplete="off"/>
     <span className="gas-unit-fixed" dir="ltr">g/mol</span>
    </div>}
   {mode==='acid'&&numRow('ab-ac',['ריכוז החומצה','C'],conc,setConc,'M','c')}
   {mode==='mix'&&<>
    {numRow('ab-acidc',['ריכוז החומצה','C'],acidC,setAcidC,'M','acidC')}
    {numRow('ab-acidv',['נפח החומצה','V'],acidV,setAcidV,'mL','acidV')}
    {numRow('ab-basec',['ריכוז הבסיס החזק','C'],baseC,setBaseC,'M','baseC')}
    {numRow('ab-basev',['נפח הבסיס החזק','V'],baseV,setBaseV,'mL','baseV')}
    <div className="tool-chips" role="group" aria-label="בסיס חזק">{STRONG_BASES.map(b=><button key={b.id} className="tool-chip" aria-pressed={baseId===b.id} onClick={()=>setBaseId(b.id)}><bdi dir="ltr">{b.formula}</bdi></button>)}</div>
   </>}
   {mode!=='mix'&&kField}
   <p className="tool-hint">ברירת המחדל של הקבוע היא הערך של הנושא. אם בתרגיל ניתן קבוע אחר, מזינים אותו כאן, וכל השלבים יתחשבו בו.</p>
  </section>
  {r.status==='unknown'&&<section className="tool-result panel"><p className="tools-empty">{mode==='acid'||mode==='mix'?AB_ACID_UNKNOWN:AB_UNKNOWN}</p></section>}
  {r.status==='noanswer'&&<section className="tool-result panel" aria-live="polite"><p className="tools-empty">{AB_NOANSWER[r.why]||AB_NOANSWER.side}</p></section>}
  {r.status==='ok'&&<section className="tool-result panel" aria-live="polite" aria-label="תוצאה">
   <div className="tool-answer">
    <h2 dir="ltr">{r.mode==='volume'?'V = '+fmt(r.V,3)+' L':'pH = '+r.pH}</h2>
    <div><dl>
     {r.mode==='volume'?<><dt>pH מבוקש</dt><dd dir="ltr">{r.pH}</dd><dt>ריכוז המלח</dt><dd dir="ltr">{fmt(r.C,4)} M</dd></>
      :<><dt>pOH</dt><dd dir="ltr">{r.pOH}</dd>{r.mode==='salt'&&r.kind!=='neutral'?<><dt>שיעור הידרוליזה</dt><dd dir="ltr">{fmt(r.percent,3)}%</dd></>:null}</>}
    </dl></div>
   </div>
   {r.notes&&r.notes.length>0&&<ul className="tool-notes">{r.notes.map((n,i)=><li key={i}>{n}</li>)}</ul>}
   {r.species&&r.species.length>0&&<dl className="ab-species" aria-label="ריכוזים בשיווי משקל">{r.species.map((s,i)=><React.Fragment key={i}><dt dir="ltr">{s.label}</dt><dd dir="ltr">{s.value}</dd></React.Fragment>)}</dl>}
   <div className="tool-steps mo-steps">{steps.map((s,i)=><details className="tool-step" key={i+s.title} open><summary><span className="n" dir="ltr">{i+1}</span>{s.title}</summary>
    {s.lines.map((l,j)=><p className="line" key={j}><Line text={l}/></p>)}<p className="why">{s.why}</p></details>)}</div>
  </section>}
  <nav className="tool-links" aria-label="קישורים"><a href="#/course/general-chemistry-2/E4">הנושא: pH, חומצות ובסיסים חלשים</a><a href="#/tools">כל הכלים</a></nav>
 </main>;
}

export function ToolsApp({route}){
 const r=parseToolsRoute(route)||{tool:''};
 return r.tool==='vsepr'?<VseprTool initial={r}/>:r.tool==='lewis'?<LewisTool initial={r}/>:r.tool==='mo'?<MoTool initial={r}/>:r.tool==='gas'?<GasTool/>:r.tool==='gas-real'?<RealGasTool/>:r.tool==='acid-base'?<AcidBaseTool initial={parseAcidBase(r.segments||[])}/>:<Landing/>;
}
export {isToolsRoute} from '../route-matchers.js';
