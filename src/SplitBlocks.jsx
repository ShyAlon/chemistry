// Required: the JSX transform in this repo emits bidiElement calls for text, so every JSX file imports it.
import {bidiElement} from './bidi-display.js';
import React from 'react';
import {splitEquations} from './split-equations.js';
export {splitEnabled} from './split-equations.js';
import {resolveConstants} from './constants.js';
import './split-equations.css';
// A paragraph with equations becomes: Hebrew text, the equation on its own left-to-right line, Hebrew text.
// Text without an equation is the same single paragraph as before. Stored text is never changed.
// Constants such as {R} are resolved first, so the split and the box show the same text as the unsplit paragraph.
export const splitResolved=text=>splitEquations(resolveConstants(text));
export function SplitBlocks({text,Text,renderEquation,renderProse}){
 const segs=splitResolved(text);
 if(!segs.some(s=>s.t==='eq'))return <p>{renderProse?.(text)??<Text text={text}/>}</p>;
 return <>{segs.map((s,i)=>s.t==='eq'?<React.Fragment key={i}>{renderEquation?.(s.s)??<div className="display-math split-eq" dir="ltr">{s.s}</div>}</React.Fragment>:<p key={i} className="split-text">{renderProse?.(s.s)??<Text text={s.s}/>}</p>)}</>;
}
