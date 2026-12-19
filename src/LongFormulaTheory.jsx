import React from 'react';
import {bidiElement} from './bidi-display.js';
import {mathNotation} from './math-notation.js';
import {resolveConstants} from './constants.js';
import {FORMULA_TIP_HOVER_MS} from './Formula.js';
import {ScientificText} from './ScientificContent.js';
import {FormulaExplanationBody} from './FormulaExplanationBody.jsx';
import {SourceTooltip} from './SourceTooltip.jsx';
import {InlineFormulaText} from './InlineFormulaText.jsx';
import {SplitBlocks} from './SplitBlocks.jsx';
import {LongFormulaProse,PlainLongFormulaRow} from './LongFormulaProse.jsx';
import {displayLongFormulaSpans} from './long-formula-rows.js';
import './long-formula-rows.css';

// A comma belongs inside the entire heat-capacity subscript. Restore it in
// the script node without modifying the figure-bound notation pipeline.
function legendNotation(text){
 if(!text.includes('C_{p,m}'))return mathNotation(text);
 function restore(node){
  if(Array.isArray(node))return node.map(restore);
  if(!React.isValidElement(node))return node;
  if(node.type==='sub'&&node.props.children==='pm')return React.cloneElement(node,undefined,'p,m');
  const children=node.props.children;
  return children===undefined?node:React.cloneElement(node,undefined,restore(children));
 }
 return restore(mathNotation(text.replaceAll('C_{p,m}','C_{pm}')));
}
function MathFace({legend}){
 return <bdi className="long-formula-math" dir="ltr" role="math" aria-label={legend.source}>{legend.chunks.map((chunk,i)=><span key={i} aria-hidden="true">{legendNotation(chunk)}</span>)}</bdi>;
}
function LongLegend({rows}){
 return <dl>{rows.map(([symbol,runs])=><div key={symbol}><dt><bdi dir="ltr">{legendNotation(symbol)}</bdi></dt><dd><ScientificText runs={runs}/></dd></div>)}</dl>;
}
function LongRow({legend,count,punctuation,existing}){
 const label='מקרא סמלים: '+legend.label;
 return <div className={existing?"long-formula-row long-formula-existing":"long-formula-row"} data-long-formula-count={count} dir="ltr">
  {existing??<div className="long-formula-face"><MathFace legend={legend}/>{punctuation&&<span className="long-formula-punctuation">{punctuation}</span>}</div>}
  <div className="long-formula-legend" dir="rtl"><SourceTooltip variant="long-formula" label={label} triggerLabel={label} triggerText="מקרא סמלים" triggerClass="long-formula-trigger" closeLabel="סגירת המקרא" hoverMs={FORMULA_TIP_HOVER_MS}>
   <FormulaExplanationBody equation={<MathFace legend={legend}/>} legend={<LongLegend rows={legend.rows}/>}/>
  </SourceTooltip></div>
  <div className="long-formula-print" dir="rtl"><LongLegend rows={legend.rows}/></div>
 </div>;
}

// Preserve the prior split renderer where enabled. Only decorate one existing
// row whose exact face (minus a sentence mark) has an independently authored
// legend. Reviewed special layouts and authored math blocks bypass this adapter.
export function LongFormulaTheory({text,blockKey,Text,split=false,inline=true}){
 const matches=displayLongFormulaSpans(text,blockKey);
 if(split){
  const allowed=new Set(matches.map(m=>m.source));
  function renderEquation(value){
   const match=matches.find(({source,legend})=>legend&&(value===source||/^[.,;:!?]+$/u.test(value.slice(source.length))&&value.startsWith(source)));
   return match?<LongRow {...match} existing={<div className="display-math split-eq" dir="ltr" role="math" aria-label={match.source}>{value}</div>}/>:null;
  }
  return <SplitBlocks text={text} Text={Text} renderProse={value=><LongFormulaProse text={value} Text={Text} blockKey={blockKey} allowed={allowed}/>} renderEquation={matches.length?renderEquation:undefined}/>;
 }
 const Prose=inline?InlineFormulaText:Text;
 if(!matches.length)return <p><Prose text={text} Text={Text}/></p>;
 const displayed=resolveConstants(text),parts=[];let offset=0;
 for(const match of matches){
  if(offset<match.start)parts.push(<p key={'prose-'+offset}><Prose text={displayed.slice(offset,match.start)} Text={Text}/></p>);
  const punctuation=displayed.slice(match.end).match(/^[.,;:!?]+/u)?.[0]??'';
  parts.push(match.legend?<LongRow key={match.start} {...match} punctuation={punctuation}/>:<PlainLongFormulaRow key={match.start} {...match} punctuation={punctuation}/>);offset=match.end+punctuation.length;
 }
 if(offset<displayed.length)parts.push(<p key={'prose-'+offset}><Prose text={displayed.slice(offset)} Text={Text}/></p>);
 return <div className="long-formula-prose" dir="rtl">{parts}</div>;
}
