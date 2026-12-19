import React from 'react';
import {bidiElement} from './bidi-display.js';
import {SymbolList} from './Formula.js';
import {mathNotation} from './math-notation.js';

// Static legend body. A formula button or concept pill can host the same body
// without nesting triggers or giving the popup its own formula definitions.
export function FormulaExplanationBody({display,equation,rows,legend,note,lead}){
 return <div className="formula-explanation-body">
  {lead&&<p className="concept-definition">{lead}</p>}
  <div className="formula-pop-eq" dir="ltr">{equation??mathNotation(display)}</div>
  {legend??<SymbolList rows={rows}/>}{note&&<p className="inline-formula-note">{note}</p>}
 </div>;
}
