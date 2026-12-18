import {glossary} from './glossary-data.js';

const indices=new WeakMap();
const sharedCourse='general-chemistry-2';
const sharedSlugs=new Set(['enthalpy','entropy','gibbs-energy']);
const ownEntries=(course,data)=>Object.hasOwn(data,course)?data[course]:[];
const escape=text=>text.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
const folded=text=>text.toLowerCase();
const markup=/\[[^\]\n]+\]\[[^\]\n]*\]|!?\[[^\]\n]+\]\([^\n)]*\)|`[^`\n]*`|\\\([\s\S]*?\\\)|\\\[[\s\S]*?\\\]|\$\$[^$]*\$\$|\$[^$\n]*\$|<(?:[a-z][\w:-]*)(?:\s[^<>]*)?>[\s\S]*?<\/[a-z][\w:-]*\s*>|<\/?[a-z][\w:-]*(?:\s[^<>]*)?\/?>|(?:https?:\/\/|www\.)\S+/giu;
const mathEdge=/[=<>≈≠≤≥^_+−×÷*/∂∑]/u;
const equationEdge=/[=<>≈≠≤≥^_+×÷*/∂∑]/u;
const otherEntropyLeft=/(?:\b(?:information(?:[ -]theoretic)?|Shannon|Rényi|Tsallis|cross|permutation|differential|sample|spectral)|שאנון|מידע)\s*[-־]?\s*$/iu;
const otherEntropyRight=/^\s+(?:(?:of\s+(?:a\s+)?(?:message|distribution|dataset|information))\b|(?:של\s+)?(?:שאנון|מידע)(?![\p{L}\p{M}]))/iu;
const word='\\p{L}\\p{N}\\p{M}\\p{Pc}';
function courseIndex(course,data,topic){
 const local=ownEntries(course,data);
 const entries=course!==sharedCourse?[
  ...local,...ownEntries(sharedCourse,data).filter(e=>e.pillShared&&!local.some(l=>l.slug===e.slug)),
 ]:local;
 const route=topic?course+'/'+topic:null;
 const key=route&&entries.some(e=>e.pillTopicForms?.[route])?route:course;
 if(!indices.has(data))indices.set(data,new Map());
 const index=indices.get(data);
 if(index.has(key))return index.get(key);
 const terms=new Map(),slugs=new Map();
 for(const e of entries){
  const duplicate=slugs.has(e.slug);
  slugs.set(e.slug,duplicate?null:e);
  const forms=[...e.pillForms??[],...e.pillTopicForms?.[route]??[]];
  for(const form of forms){
   const k=folded(form);
   if(!terms.has(k))terms.set(k,new Set());
   terms.get(k).add(e.slug);
  }
 }
 const forms=[...terms.keys()].sort((a,b)=>b.length-a.length||(a<b?-1:1));
 const pattern=forms.length?new RegExp(`(?<![${word}])(?:${forms.map(escape).join('|')})(?![${word}])`,'giu'):null;
 const result={terms,slugs,pattern};index.set(key,result);return result;
}
export const conceptEntry=(course,slug,data=glossary)=>courseIndex(course,data).slugs.get(slug)||null;
export const conceptGlossaryCourse=(course,slug)=>sharedSlugs.has(slug)&&!ownEntries(course,glossary).some(e=>e.slug===slug)?sharedCourse:course;

// Offsets describe this exact string only. Persist slugs, never offsets or definitions.
// Ambiguity is based on the whole course, not the caller's allowed-slug subset.
export function conceptMatches(text,course,{allowed,topic,data=glossary}={}){
 const {pattern,terms,slugs}=courseIndex(course,data,topic);
 if(!pattern||typeof text!=='string'||!text)return [];
 const spans=[...text.matchAll(markup)].map(m=>[m.index,m.index+m[0].length]);
 return [...text.matchAll(pattern)].flatMap(m=>{
  const form=m[0],start=m.index,end=start+form.length;
  if(spans.some(([a,b])=>start<b&&end>a)||mathEdge.test(text.slice(start-1,start))||mathEdge.test(text.slice(end,end+1)))return [];
  const before=text.slice(0,start),after=text.slice(end);
  if(equationEdge.test(before.trimEnd().slice(-1))||equationEdge.test(after.trimStart().slice(0,1)))return [];
  const targets=[...(terms.get(folded(form))??[])].sort();
  if(!targets.length)return [];
  if(targets.length!==1||!slugs.get(targets[0]))return [{form,start,end,ambiguous:targets}];
  const [slug]=targets;
  const shortGibbs=slug==='gibbs-energy'&&slugs.get(slug).pillTopicForms?.[course+'/'+topic]?.includes(folded(form));
  if(shortGibbs&&(/(?:\bHelmholtz|הלמהולץ)\s*$/iu.test(before)||/^\s+(?:של\s+)?(?:Helmholtz\b|הלמהולץ)/iu.test(after)))return [];
  if(slug==='entropy'&&(otherEntropyLeft.test(before)||otherEntropyRight.test(after)))return [];
  return !allowed||allowed.includes(slug)?[{form,start,end,slug}]:[];
 });
}

export function conceptPillMatches(text,course,allowed,topic){
 return allowed?.length?conceptMatches(text,course,{allowed,topic}).filter(m=>m.slug):[];
}

export const conceptTheoryText=b=>b&&!b.table&&!b.definition&&!b.runs&&!b.symbols&&
 (['Normal','List Bullet','Callout','Figure'].includes(b.style)||b.style?.startsWith('Heading'))&&
 (!b.layout||b.layout==='prose')&&typeof b.text==='string';

// Keep assessments and unrevealed problem text out. Only the authored display
// caption of a figure is eligible, never text inside the diagram itself.
export function conceptTextFields(array,b){
 if(array==='theory')return conceptTheoryText(b)?[{field:'text',text:b.text}]:[];
 if(array!=='worked'||!b)return [];
 if(Array.isArray(b.recitationSolution))return b.recitationSolution.flatMap((line,i)=>line.type==='text'?[{field:`recitationSolution[${i}].text`,text:line.text}]:[]);
 if(Array.isArray(b.solutionBlocks))return b.solutionBlocks.flatMap((line,i)=>!line.math&&typeof line.text==='string'?[{field:`solutionBlocks[${i}].text`,text:line.text}]:[]);
 if(!Array.isArray(b.content))return [];
 return b.content.slice(1).map((text,i)=>({field:`content[${i+1}]`,text}));
}

// Derived per-topic wrap lists, never written into historical lesson files.
// [] still opts a block out. Nonempty refs may add reviewed course-specific
// terms, but no longer restrict the three shared thermodynamics terms.
export function planTopicConcepts(course,topic,topicId){
 const plan={};
 for(const array of ['theory','worked'])plan[array]=(topic[array]??[]).map(block=>{
  if(block.conceptRefs?.length===0)return [];
  const hits=conceptTextFields(array,block).flatMap(({text})=>conceptMatches(text,course,{topic:topicId}));
  return [...new Set(hits.flatMap(({slug})=>slug&&(sharedSlugs.has(slug)||block.conceptRefs?.includes(slug))?[slug]:[]))];
 });
 return plan;
}
