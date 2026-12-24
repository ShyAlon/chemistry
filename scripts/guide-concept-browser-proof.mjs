import assert from 'node:assert/strict';
import {conceptMatches} from '../src/concept-terms.js';
import {resolveConstants} from '../src/constants.js';
import {displayLongFormulaSpans} from '../src/long-formula-rows.js';

const displayedLabel=text=>text.replace(/_([A-Za-z0-9]+)/g,'$1');
function plainFragments(text,longFormula){
 const shown=resolveConstants(text);
 const spans=longFormula?displayLongFormulaSpans(text).filter(m=>!m.legend):[];
 let pos=0;
 const fragments=[];
 for(const span of spans){
  if(pos<span.start)fragments.push(shown.slice(pos,span.start));
  pos=span.end+(shown.slice(span.end).match(/^[.,;:!?]+/u)?.[0].length??0);
 }
 if(pos<shown.length)fragments.push(shown.slice(pos));
 return fragments;
}
export function guideConceptBrowserProof(js,fields,{course,data}={}){
 const seen=new Set();
 return {
  async check(wanted,label){
   const selected=fields.filter(wanted);
   if(!selected.length)return;
   const keys=selected.map(f=>f.key);
   const actual=await js(`(()=>{const keys=new Set(${JSON.stringify(keys)});return [...document.querySelectorAll('[data-concept-field]')].filter(e=>keys.has(e.dataset.conceptField)).map(e=>[e.dataset.conceptField,[...e.querySelectorAll('.concept-pill')].map(p=>p.textContent)]);})()`);
   const expected=selected.map(f=>[f.key,f.refs?.length===0?[]:plainFragments(f.text,f.longFormula).flatMap(text=>conceptMatches(text,course,{data,topic:f.topic}).flatMap(m=>m.slug?[displayedLabel(m.form)]:[]))]);
   const order=([a],[b])=>a.localeCompare(b);
   assert.deepEqual(actual.sort(order),expected.sort(order),label+' exact authored concept pills');
   for(const key of keys)seen.add(key);
  },
  complete(){assert.deepEqual(fields.filter(f=>!seen.has(f.key)).map(f=>f.key),[],'every audited prose field must be visited in the rendered guide');},
 };
}
