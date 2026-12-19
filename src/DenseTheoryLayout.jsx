import React from 'react';
import {bidiElement} from './bidi-display.js';
import {InlineFormulaText} from './InlineFormulaText.jsx';
import './dense-theory-layout.css';

function Row({row,Text}){
 return row.map((piece,i)=>typeof piece==='string'
  ?<InlineFormulaText key={i} text={piece} Text={Text}/>
  :<bdi key={i} dir="ltr" className="dense-math-token">{piece.math}</bdi>);
}
function Equation({lead,formula,punctuation,Text}){
 return <div className="dense-equation-row">
  <span className="dense-equation-lead"><Text text={lead}/></span>
  <span className="dense-equation-face"><bdi dir="ltr">{formula}</bdi>{punctuation}</span>
 </div>;
}
export function DenseTheoryLayout({parts,Text}){
 return <div className="dense-theory-layout" dir="rtl">
  {parts.map((part,i)=>part.type==='prose'
   ?<p key={i}><InlineFormulaText text={part.text} Text={Text}/></p>
   :part.type==='equation'?<Equation key={i} {...part} Text={Text}/>
   :<ul key={i} className={'dense-rows '+part.type}>{part.rows.map((row,j)=><li key={j}><Row row={row} Text={Text}/></li>)}</ul>)}
 </div>;
}
