// Required: the JSX transform in this repo emits bidiElement calls for text, so every JSX file imports it.
import {bidiElement} from './bidi-display.js';
import React from 'react';
import {splitEquations} from './split-equations.js';
import {resolveConstants} from './constants.js';
import './split-equations.css';
// Which lessons show equations on their own line. Rolled out one course at a time.
const SPLIT_TOPICS=['84102/P15','84102/P16','84101/'];
export const splitEnabled=(courseId,topicId)=>SPLIT_TOPICS.some(k=>k.endsWith('/')?`${courseId}/`===k:`${courseId}/${topicId}`===k);
// A paragraph with equations becomes: Hebrew text, the equation on its own left-to-right line, Hebrew text.
// Text without an equation is the same single paragraph as before. Stored text is never changed.
// Constants such as {R} are resolved first, so the split and the box show the same text as the unsplit paragraph.
export const splitResolved=text=>splitEquations(resolveConstants(text));
export function SplitBlocks({text,Text,renderEquation}){
 const segs=splitResolved(text);
 if(!segs.some(s=>s.t==='eq'))return <p><Text text={text}/></p>;
 return <>{segs.map((s,i)=>s.t==='eq'?<React.Fragment key={i}>{renderEquation?.(s.s)??<div className="display-math split-eq" dir="ltr">{s.s}</div>}</React.Fragment>:<p key={i} className="split-text"><Text text={s.s}/></p>)}</>;
}
