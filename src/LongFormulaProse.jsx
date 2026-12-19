import React from 'react';
import {bidiElement} from './bidi-display.js';
import {resolveConstants} from './constants.js';
import {displayLongFormulaSpans} from './long-formula-rows.js';
import './long-formula-rows.css';

export function verbatimMathParts(source){
 const out=[];let depth=0,start=0;
 for(let i=0;i<source.length;i++){
  const ch=source[i];
  if('([{'.includes(ch))depth++;
  else if(')]}'.includes(ch))depth--;
  else if(!depth&&/[=≈≃≠∝≤≥<>⇌↔→←⟶⇒]/u.test(ch)){
   out.push(source.slice(start,i+1));start=i+1;
  }
 }
 out.push(source.slice(start));return out;
}

const authoredIndex=/(_(?:\{[A-Za-z0-9]+(?:,[A-Za-z0-9]+)*\}|[a-z]+(?:,[a-z]+)*|[A-Z]|\d+))/gu;
const renderPart=part=>part.split(authoredIndex).map((piece,i)=>i%2
 ?<sub key={i}>{piece.slice(1).replace(/[{}]/g,'')}</sub>
 :React.createElement(React.Fragment,{key:i},piece));

export function PlainLongFormulaRow({source,count,punctuation}){
 // Keep the authored formula; give its explicit indices subscript styling. Allow
 // ordinary line breaks, with an emergency wrap for an indivisible long term.
 // This span is safe inside existing paragraphs, bullet items and step layouts.
 return <span className="long-formula-row long-formula-plain" data-long-formula-count={count} dir="ltr">
  <bdi dir="ltr" className="long-formula-verbatim" role="math" aria-label={source}>{verbatimMathParts(source).map((part,i)=><React.Fragment key={i}>{i>0&&<wbr/>}{renderPart(part)}</React.Fragment>)}</bdi>{punctuation&&<span className="long-formula-punctuation">{punctuation}</span>}
 </span>;
}

export function LongFormulaProse({text,Text,blockKey,allowed}){
 const matches=displayLongFormulaSpans(text,blockKey).filter(m=>!m.legend&&(!allowed||allowed.has(m.source)));
 if(!matches.length)return <Text text={text}/>;
 const rendered=resolveConstants(text),out=[];let offset=0;
 for(const m of matches){
  if(offset<m.start)out.push(<Text key={'prose-'+offset} text={rendered.slice(offset,m.start)}/>);
  const punctuation=rendered.slice(m.end).match(/^[.,;:!?]+/u)?.[0]??'';
  out.push(<PlainLongFormulaRow key={m.start} {...m} punctuation={punctuation}/>);
  offset=m.end+punctuation.length;
 }
 if(offset<rendered.length)out.push(<Text key={'prose-'+offset} text={rendered.slice(offset)}/>);
 return <>{out}</>;
}
