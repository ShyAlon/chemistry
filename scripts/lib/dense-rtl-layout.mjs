import {createHash} from 'node:crypto';
import {normalizeBidiText} from '../../src/bidi.js';
import {isValueAssignment} from '../../src/split-equations.js';

const LRI='\u2066',RLI='\u2067',FSI='\u2068',PDI='\u2069';
const isolates=/[\u2066-\u2069]/gu;
const rtl=/[\u0590-\u05ff]/u;
const relation=/[=<>≤≥≈≠⇌→←]/gu;
const validContext=/[:\n]\s*$/u;
const endOfStatement=/^[ \t]*[.!?;](?:\s|$)|^[ \t]*\n|^\s*$/u;
const namedColon=/^[A-Za-zΑ-Ωα-ωΔ][A-Za-zΑ-Ωα-ωΔ0-9_°]{0,11}:[ \t]+/u;
const eligibleStyles=new Set(['Normal','List Bullet']);
const obviousMarkup=/<\/?[a-z][\w-]*(?:\s[^<>]*)?>|[`$]|\]\(|https?:\/\/|www\.|\\[([]/iu;
const rhsTokens=/^[\p{L}\p{M}\p{N}\u2070-\u209f\u2080-\u2089 °′″_+−*/×·÷.,()[\]\s]+$/u;
const words=/(?<![_\p{L}])[a-z]{2,}(?![\p{L}])/gu;
const allowedWords=new Set(['ln','log','exp','sin','cos','tan']);
const potentiallyMath=run=>/[A-Za-zΑ-Ωα-ω]/u.test(run)&&[...run.matchAll(relation)].length>0;
const sha=text=>createHash('sha256').update(text).digest('hex');
const cmp=(a,b)=>a<b?-1:a>b?1:0;

// Recover exact authored UTF-16 ranges from the existing shared direction
// logic. Refuse edited/hidden control text rather than searching fuzzy offsets.
function runsWithOffsets(text){
 const marked=normalizeBidiText(text);
 if(marked.replace(isolates,'')!==text)return null;
 let offset=0;const stack=[],runs=[];
 for(let i=0;i<marked.length;i++){
  const c=marked[i];
  if(c===LRI||c===RLI||c===FSI){stack.push({dir:c,start:offset,nested:false});if(stack.length>1)stack.at(-2).nested=true;continue;}
  if(c===PDI){
   const open=stack.pop();if(!open)return null;
   if(open.dir===LRI&&!open.nested)runs.push({start:open.start,end:offset,depth:stack.length,value:text.slice(open.start,offset)});
   continue;
  }
  offset++;
 }
 return stack.length?null:runs;
}
function balanced(value){
 const stack=[],pairs={'(':')','[':']','{':'}'};
 for(const c of value){if(c in pairs)stack.push(pairs[c]);else if(')]}'.includes(c)&&c!==stack.pop())return false;}
 return !stack.length;
}
// Automatically propose only a standalone, introduced equality with known
// math tokens and a real expression on the right. A bidi run is not a parser.
function classify(text,run){
 const boxed=run.value.match(namedColon)?.[0]??'';
 const start=run.start+boxed.length,end=run.end;
 const formula=text.slice(start,end);
 const ops=[...formula.matchAll(relation)].map(m=>m[0]);
 if(run.depth)return {kind:'review',reason:'inside-parenthetical',...run};
 if(!balanced(formula))return {kind:'review',reason:'unbalanced-math',...run};
 if(ops.length!==1||ops[0]!=='='||/[,;:]/u.test(formula))return {kind:'review',reason:'case-comparison-chain-or-list',...run};
 if(isValueAssignment(formula))return {kind:'keep-inline',reason:'number-or-unit',...run};
 const [lhs,rhs]=formula.split('=').map(p=>p.trim());
 if(!/^[A-ZΑ-ΩΔ][\p{L}\p{M}\p{N}_°′]*$/u.test(lhs)||!rhsTokens.test(rhs)||[...rhs.matchAll(words)].some(m=>!allowedWords.has(m[0]))||!/[+−*/×·÷(]|\b(?:ln|log|exp)\b/u.test(rhs))return {kind:'review',reason:'unrecognized-or-nonstandalone-expression',...run};
 if(!validContext.test(text.slice(0,start))||!endOfStatement.test(text.slice(end)))return {kind:'review',reason:'not-a-separately-introduced-statement',...run};
 return {kind:'propose-display',reason:'one-complete-introduced-equation',start,end,value:formula};
}
export function denseTheoryMath(block){
 const {text}=block;
 if(!eligibleStyles.has(block.style)||block.figure||block.table||block.definition||block.workedLink||block.runs||block.symbols||(block.layout&&block.layout!=='prose')||typeof text!=='string'||!rtl.test(text))return {kind:'ineligible'};
 if([...text.matchAll(relation)].length<2)return {kind:'plain'};
 const runs=runsWithOffsets(text);
 if(!runs||obviousMarkup.test(text))return {kind:'dense',actions:[{kind:'review',reason:'authored-markup-or-direction-controls',start:0,end:text.length,value:text}]};
 const candidates=runs.filter(run=>potentiallyMath(run.value));
 const actions=candidates.map(run=>classify(text,run)).filter(a=>a.kind!=='keep-inline');
 const signals=actions.reduce((n,a)=>n+[...a.value.matchAll(relation)].length,0);
 if(signals<2||(signals<3&&text.length<145))return {kind:'plain'};
 return {kind:'dense',actions};
}

// Canonical partition of the original, not a rewrite. Applies only approved or
// conservative proposal spans; anyone can verify exact concatenation.
export function presentationParts(text,descriptors){
 const out=[];let from=0;
 for(const {start,end,type='equation',rows} of descriptors){
  if(!Number.isInteger(start)||!Number.isInteger(end)||start<from||start>=end||end>text.length)throw Error('Invalid or overlapping layout spans');
  if(from<start)out.push({type:'prose',text:text.slice(from,start)});
  const value=text.slice(start,end);
  if(rows&&rows.map(x=>x.text).join('')!==value)throw Error('List rows do not match source');
  out.push({type,text:value,...(rows?{rows}:{})});from=end;
 }
 if(from<text.length)out.push({type:'prose',text:text.slice(from)});
 if(out.map(x=>x.text).join('')!==text)throw Error('Layout changed source text');
 return out;
}
export function auditDenseRtl(catalogue,{topic}={}){
 const counts={courses:0,topics:0,theoryBlocks:0,eligible:0,dense:0,withProposals:0,withAmbiguity:0,proposedEquations:0,ambiguousCandidates:0};
 const dense=[];
 for(const course of [...catalogue.courses].sort((a,b)=>cmp(a.id,b.id))){
  let courseTopics=0;
  for(const unit of [...course.topics].sort((a,b)=>cmp(a.id,b.id))){
   const route=course.id+'/'+unit.id;if(topic&&topic!==route)continue;
   counts.topics++;courseTopics++;
   for(const [i,block] of unit.content.theory.entries()){
    counts.theoryBlocks++;
    const outcome=denseTheoryMath(block);if(outcome.kind==='ineligible')continue;
    counts.eligible++;if(outcome.kind!=='dense')continue;
    const proposed=outcome.actions.filter(x=>x.kind==='propose-display'),ambiguous=outcome.actions.filter(x=>x.kind==='review');
    const blockId=block.id??`theory[${i}]`;
    dense.push({route,blockId,key:route+'/'+blockId,sha256:sha(block.text),text:block.text,proposed,ambiguous});
    counts.dense++;if(proposed.length)counts.withProposals++;if(ambiguous.length)counts.withAmbiguity++;
    counts.proposedEquations+=proposed.length;counts.ambiguousCandidates+=ambiguous.length;
   }
  }
  if(courseTopics)counts.courses++;
 }
 return {version:1,counts,dense};
}
export function unreviewedDenseRtl(audit,baseline){
 if(baseline.version!==audit.version||!Array.isArray(baseline.reviewed))throw Error('Wrong baseline format/version');
 const seen=new Map();
 for(const item of baseline.reviewed){
  if(typeof item.key!=='string'||!/^[0-9a-f]{64}$/u.test(item.sha256)||!['keep-inline','structured','defer'].includes(item.disposition)||seen.has(item.key))throw Error('Invalid or duplicate reviewed item');
  seen.set(item.key,item.sha256);
 }
 return audit.dense.filter(item=>seen.get(item.key)!==item.sha256);
}
