// Required: the JSX transform in this repo emits bidiElement calls for text, so every JSX file imports it.
import {bidiElement} from './bidi-react.js';
import {Formula} from './Formula.js';
import './formula-print-spacing.css';
import React,{useLayoutEffect,useRef,useState} from 'react';
import {paginateFormulaGroups} from './formula-print-layout.js';
import {compactFormulaTopics,printRowGroups} from './formula-print-data.js';
import {orderedFormulaTopics} from './reference-formulas.js';
import {ScientificText} from './scientific-text.js';

// Print all topics in numeric order, with the course constants, as a direct PDF action.
export function FormulaPrint({course,constants}){
 const [columns,setColumns]=useState(null),[problem,setProblem]=useState('');
 const [constantHeight,setConstantHeight]=useState(0);
 const measure=useRef(null),constantMeasure=useRef(null),epoch=useRef(0);
 const groups=compactFormulaTopics({...course,topics:orderedFormulaTopics(course)});
 const row=([label,expr,note,symbols],key)=><div key={key} className="fp-row"><div className="fp-label">{label}</div><Formula expr={expr} symbols={symbols} variant="print"/>{note&&<p className="fp-note"><ScientificText runs={[note]} raw/></p>}</div>;
 const groupedRow=(cells,key)=><div key={key} className={'fp-row-group'+(cells.length>1?' fp-side-by-side':'')} style={{'--cells':cells.length}}>{cells.map(c=>row(c.item,c.key))}</div>;
 const title=(g,continued=false)=><h2><bdi dir="ltr">{g.id}</bdi> {g.title}{continued?' (המשך)':''}</h2>;
 const constantBlock=()=> <section className="fp-constant-band fp-column"><h2>קבועים וערכי המרה</h2><div className="fp-constant-grid">{constants.map((item,i)=>row(item,'constant-'+i))}</div></section>;
 useLayoutEffect(()=>{
  const token=++epoch.current;
  setColumns(null);setProblem('');
  document.fonts.ready.then(()=>requestAnimationFrame(()=>{
   if(token!==epoch.current||!measure.current)return;
   const root=measure.current,limit=root.clientHeight;
   const band=constantMeasure.current.getBoundingClientRect().height+10;setConstantHeight(band);
   const measured=groups.map(g=>({g,h:root.querySelector(`[data-head="${g.id}"]`).getBoundingClientRect().height,ch:root.querySelector(`[data-cont="${g.id}"]`).getBoundingClientRect().height,rows:printRowGroups(g).map((cells,i)=>({item:cells,key:g.id+'-'+i,height:root.querySelector(`[data-row="${g.id}-${i}"]`).getBoundingClientRect().height}))}));
   if(measured.some(m=>m.rows.some(r=>r.height+Math.max(m.h,m.ch)>limit))){setProblem('נוסחה אחת גבוהה מעמודה שלמה. יש לבדוק את העיצוב לפני ההדפסה.');return}
   const cols=paginateFormulaGroups(measured,limit,band);
   const rowHeights=new Map(measured.flatMap(m=>m.rows.map(r=>[r.key,r.height])));
   const headingHeights=new Map(measured.map(m=>[m.g.id,m]));
   const clipped=cols.some((col,i)=>col.reduce((sum,b)=>sum+(b.kind==='row'?rowHeights.get(b.key):headingHeights.get(b.g.id)[b.continued?'ch':'h']),0)>limit-(i===2||i===3?band:0)+1);
   if(clipped||band>limit){setProblem('התוכן גבוה מהשטח הזמין. ההורדה חסומה כדי לא להשמיט נוסחאות.');return}
   setColumns(cols);
  }));
  return()=>{epoch.current++};
 },[course,constants]);
 const count=groups.reduce((n,g)=>n+g.items.length,0)+constants.length;
 const pages=columns?Math.max(2,Math.ceil(columns.length/2)):0;
 const ready=count>0&&columns&&!problem;
 return <section className="formula-print-tool" aria-label="הורדת דף נוסחאות PDF" aria-busy={!columns&&!problem}>
  <p>דף ה-PDF כולל את כל נושאי הקורס לפי הסדר, יחד עם קבועים וערכי המרה. בתיבת ההדפסה שתיפתח בחרו „שמירה כ-PDF”.</p>
  <button type="button" className="primary" disabled={!ready} onClick={()=>window.print()}>הורדת PDF</button>
  <p role="status" className={problem?'fp-overflow':'fp-status'}>{problem||(!columns?'מכינים את הדף להורדה…':`כל הנוסחאות מוצגות ב-${pages} עמודים, ללא השמטה.`)}</p>
  {columns&&<div className="fp-paper-scroll" aria-hidden="true">{Array.from({length:pages},(_,pi)=><article key={pi} className="fp-paper" aria-label={'עמוד הדפסה '+(pi+1)}><div className="fp-columns" style={pi===1?{height:`calc(277mm - ${constantHeight}px)`}:undefined}>{[0,1].map(ci=><div key={ci} className="fp-column">{(columns[pi*2+ci]||[]).map((b,i)=>b.kind==='head'?<React.Fragment key={'h'+i}>{title(b.g,b.continued)}</React.Fragment>:groupedRow(b.item,b.key))}</div>)}</div>{pi===1&&constantBlock()}</article>)}</div>}
  <div className="fp-constant-measure" ref={constantMeasure} aria-hidden="true">{constantBlock()}</div>
  <div className="fp-measure fp-column" ref={measure} aria-hidden="true">{groups.map(g=><React.Fragment key={g.id}><div data-head={g.id}>{title(g)}</div><div data-cont={g.id}>{title(g,true)}</div>{printRowGroups(g).map((cells,i)=><div key={i} data-row={g.id+'-'+i}>{groupedRow(cells,i)}</div>)}</React.Fragment>)}</div>
 </section>;
}
