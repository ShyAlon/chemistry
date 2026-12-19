import {bidiElement} from './bidi-display.js';
import React,{Suspense} from 'react';
import {RecitationBlocks} from './RecitationBlocks.jsx';
import {mathNotation} from './math-notation.js';
import './worked-solution-figures.css';

const separate=block=>block.type==='figure'||block.type==='orbitalConfiguration';

// Keep existing worked solutions on the same renderer. A diagram or a full
// orbital configuration gets its own block after reveal.
export function WorkedSolutionBlocks({blocks,Rich,FigureBlock}){
 if(!blocks.some(separate))return <RecitationBlocks blocks={blocks} Rich={Rich}/>;
 const groups=[];
 for(const block of blocks){
  if(separate(block))groups.push({special:block});
  else if(groups.at(-1)?.blocks)groups.at(-1).blocks.push(block);
  else groups.push({blocks:[block]});
 }
 return <>{groups.map((g,i)=>{
  if(!g.special)return <RecitationBlocks key={i} blocks={g.blocks} Rich={Rich}/>;
  const b=g.special;
  if(b.type==='orbitalConfiguration')return <div key={i} className="worked-orbital-configuration" role="math" dir="ltr" aria-label={b.terms.join(' ')}>{b.terms.map((term,j)=><span key={j}>{mathNotation(term)}</span>)}</div>;
  return <div key={i} className="worked-figure-placement"><Suspense fallback={null}><FigureBlock p={{figure:b.figure,text:b.text}} CaptionText={Rich}/></Suspense></div>;
 })}</>;
}
