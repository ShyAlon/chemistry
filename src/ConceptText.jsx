import React from 'react';
import {bidiElement} from './bidi-display.js';
import {ElementPill} from './element-pills.js';
import {Formula} from './Formula.js';
import {FormulaExplanationBody} from './FormulaExplanationBody.jsx';
import {symbolRow} from './symbols.js';
import {conceptRecord,conceptPillMatches} from './concept-terms.js';
import {resolveConstants} from './constants.js';
import './concept-pills.css';

function ConceptPill({course,slug,form}){
 const {entry,course:owner}=conceptRecord(course,slug);
 const detail=entry.pillExplanation;
 const rows=detail?.terms.map(({symbol,label,runs})=>{
  const [name,meaning]=symbol?symbolRow(symbol):[label,[]];return [name,[...meaning,...runs]];
 });
 const card=detail?<div className="concept-card concept-card-expanded">
  <div className="el-card-title">{entry.he}</div>
  <FormulaExplanationBody display={detail.display} lead={detail.intro} rows={rows} note={detail.note}/>
 </div>:<div className="concept-card">
  <div className="el-card-title">{entry.he}</div>
  <p className="concept-definition">{entry.def}</p>
  {entry.eq&&<Formula expr={entry.eq} symbols={entry.eqSymbols}/>}
  <a href={'#course/'+owner+'/glossary/'+entry.slug}>למונח במילון</a>
 </div>;
 return <ElementPill cls="concept-pill" dir={/[\u0590-\u05ff]/u.test(form)?'rtl':'ltr'} ariaLabel={'הגדרה: '+entry.he} cardContent={card}>{form}</ElementPill>;
}
const ConceptContext=React.createContext(null);
export function ConceptScope({course,topic,allowed,children}){
 return <ConceptContext.Provider value={{course,topic,allowed}}>{children}</ConceptContext.Provider>;
}
export function ConceptText({text,renderPlain}){
 const {course,topic,allowed}=React.useContext(ConceptContext)??{};
 const shown=resolveConstants(text);
 const matches=conceptPillMatches(shown,course,allowed,topic);
 if(!matches.length)return renderPlain?<>{renderPlain(shown,0)}</>:<>{shown}</>;
 const plain=(start,end)=>{const slice=shown.slice(start,end);return bidiElement(React.Fragment,{key:'plain-'+start},renderPlain?renderPlain(slice,start):slice)};
 const parts=[];let start=0;
 for(const m of matches){
  if(start<m.start)parts.push(plain(start,m.start));
  parts.push(<ConceptPill key={m.start} course={course} slug={m.slug} form={m.form}/>);
  start=m.end;
 }
 if(start<shown.length)parts.push(plain(start,shown.length));
 return <>{parts}</>;
}
