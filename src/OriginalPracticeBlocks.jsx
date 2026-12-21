import React from 'react';
import {bidiElement} from './bidi-display.js';
import {RecitationBlocks} from './RecitationBlocks.jsx';
import connectivityDiagram from './practice-diagrams/connectivity.svg';
import tetrahedralDiagram from './practice-diagrams/tetrahedral-dipoles.svg';

const diagrams=new Map([['connectivity',connectivityDiagram],['tetrahedral-dipoles',tetrahedralDiagram]]);
export function OriginalPracticeBlocks({blocks,Rich}){
 const groups=[];
 for(const b of blocks){
  if(b.connectivities){groups.push({connectivityText:b});continue;}
  if(b.type==='practiceDiagram'){groups.push({diagram:b});continue;}
  if(!groups.at(-1)?.blocks)groups.push({blocks:[]});
  groups.at(-1).blocks.push(b);
 }
 return <>{groups.map((g,i)=>{
  if(g.connectivityText){
   const {text,connectivities}=g.connectivityText;
   const chunks=[];let end=0;
   for(const label of connectivities){
    const at=text.indexOf(label,end);
    if(at<0)return <RecitationBlocks key={i} blocks={[g.connectivityText]} Rich={Rich}/>;
    chunks.push(text.slice(end,at),<bdi key={at} dir="ltr" className="practice-connectivity" style={{whiteSpace:'nowrap'}}>{label}</bdi>);
    end=at+label.length;
   }
   return bidiElement('p',{key:i},...chunks,text.slice(end));
  }
  if(g.blocks)return <RecitationBlocks key={i} blocks={g.blocks} Rich={Rich}/>;
  const src=diagrams.get(g.diagram.id);
  return src?<figure key={i} className="recitation-graph practice-diagram">
   <img src={src} alt={g.diagram.alt} style={{maxWidth:400,width:'100%',display:'block',margin:'auto',background:'#0b1220'}}/>
  </figure>:null;
 })}</>;
}
