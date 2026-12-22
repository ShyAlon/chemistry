import React from 'react';
import {bidiElement} from './bidi-display.js';
import {ElementPill} from './element-pills.js';
import {paperGlossary,paperTermMatches} from './paper-glossary.js';
import {PerovskiteProse} from './PaperPerovskiteFigures.jsx';
import './concept-pills.css';
import './paper-glossary.css';

export function PaperProse({paper,text,prefix=''}){
 const perovskite=paper.id==='perovskite-tandem-2025';
 if(/\*\*[^*]+\*\*/u.test(text)){
  let before=prefix;
  return <>{text.split(/(\*\*[^*]+\*\*)/u).map((part,i)=>{
   const value=i%2?part.slice(2,-2):part;
   const props=perovskite?{prefix:before}:{};
   before+=value;
   return i%2?<strong key={i}><PaperProse paper={paper} text={value} {...props}/></strong>:<PaperProse key={i} paper={paper} text={value} {...props}/>;
  })}</>;
 }
 const {bySlug}=paperGlossary(paper);
 const plain=(value,offset)=>paper.courseId==='nuclear'&&value.includes('CO₂•⁻')?value.split('CO₂•⁻').map((part,i)=><React.Fragment key={i}>{i>0&&<bdi dir="ltr" className="nuclear-radical">CO₂<sup>•−</sup></bdi>}{bidiElement(React.Fragment,null,part)}</React.Fragment>):perovskite?<PerovskiteProse text={value} prefix={prefix+text.slice(0,offset)}/>:bidiElement(React.Fragment,null,value);
 const parts=[];let start=0;
 for(const match of paperTermMatches(text,paper)){
  if(start<match.start)parts.push(<React.Fragment key={'plain-'+start}>{plain(text.slice(start,match.start),start)}</React.Fragment>);
  const entry=bySlug.get(match.slug);
  parts.push(<ElementPill key={match.start} cls="concept-pill paper-concept-pill" dir={/[\u0590-\u05ff]/u.test(match.form)?'rtl':'ltr'} ariaLabel={'הגדרה: '+entry.he} cardContent={<div className="concept-card"><div className="el-card-title">{entry.he}</div><p>{entry.def}</p></div>}>{match.form}</ElementPill>);
  start=match.end;
 }
 if(start<text.length)parts.push(<React.Fragment key={'plain-'+start}>{plain(text.slice(start),start)}</React.Fragment>);
 return <>{parts}</>;
}
export function PaperGlossary({paper}){
 const {entries}=paperGlossary(paper);
 if(!entries.length)return null;
 return <section className="panel paper-section paper-glossary" aria-label="מילון מונחי המאמר">
  <h2>מילון מונחי המאמר</h2>
  <p>לחצו על מונח מסומן בטקסט כדי לקרוא הסבר. נוסחאות כימיות מסומנות פותחות כרטיס חומר.</p>
  <details><summary>כל המונחים ({entries.length})</summary>
   <dl>{entries.map(entry=><div key={entry.slug}>
    <dt><strong>{entry.he}</strong></dt><dd>{entry.def}</dd>
   </div>)}</dl>
  </details>
 </section>;
}
