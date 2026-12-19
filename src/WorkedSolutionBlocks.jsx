import {bidiElement} from './bidi-display.js';
import React,{lazy,Suspense} from 'react';
import {RecitationBlocks} from './RecitationBlocks.jsx';
const FigureBlock=lazy(()=>import('./TopicFigure.jsx').then(m=>({default:m.FigureBlock})));

// Keep existing worked solutions on the same renderer. Authored figures are
// revealed with their solution; text and tables retain their original grouping.
export function WorkedSolutionBlocks({blocks,Rich}){
 if(!blocks.some(b=>b.type==='figure'))return <RecitationBlocks blocks={blocks} Rich={Rich}/>;
 const groups=[];
 for(const block of blocks){
  if(block.type==='figure')groups.push({figure:block});
  else if(groups.at(-1)?.blocks)groups.at(-1).blocks.push(block);
  else groups.push({blocks:[block]});
 }
 return <>{groups.map((g,i)=>g.figure?<Suspense key={i} fallback={null}><FigureBlock p={{figure:g.figure.figure,text:g.figure.text}} CaptionText={Rich}/></Suspense>:<RecitationBlocks key={i} blocks={g.blocks} Rich={Rich}/>)}</>;
}
