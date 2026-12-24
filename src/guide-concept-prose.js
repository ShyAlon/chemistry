// Eligibility is by rendered placement, not by the text or data key. A chapter
// summary on its own page is prose; the same string in a linked card isn't.
import {conceptTheoryText} from './concept-terms.js';

export function guideConceptField(placement,source){
 if(placement==='intro'||placement==='scope'||placement==='overview'||placement==='chapter-summary'||placement==='check'||placement==='lab-intro'||placement==='feedback'){
  if(typeof source==='string')return {text:source};
  if(typeof source?.text==='string')return {text:source.text,refs:source.conceptRefs};
  return null;
 }
 if(placement==='theory'||placement==='solution'||placement==='recall'){
  if(conceptTheoryText(source))return {text:source.text,refs:source.conceptRefs};
 }
 return null;
}

export const guideConceptBlockKey=(parent,block,index)=>parent+'/'+(block.id??index);
