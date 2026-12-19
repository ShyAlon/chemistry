import {glossary} from './glossary-data.js';

const indices=new WeakMap();
const ownEntries=(course,data)=>Object.hasOwn(data,course)?data[course]:[];
const escape=text=>text.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
const folded=text=>text.toLowerCase();
// A lone letter can denote unrelated quantities; do not infer its meaning.
const singleLetter=/^\p{L}\p{M}*$/u;
const markup=/\[[^\]\n]+\]\[[^\]\n]*\]|!?\[[^\]\n]+\]\([^\n)]*\)|`[^`\n]*`|\\\([\s\S]*?\\\)|\\\[[\s\S]*?\\\]|\$\$[^$]*\$\$|\$[^$\n]*\$|<(?:[a-z][\w:-]*)(?:\s[^<>]*)?>[\s\S]*?<\/[a-z][\w:-]*\s*>|<\/?[a-z][\w:-]*(?:\s[^<>]*)?\/?>|(?:https?:\/\/|www\.)\S+/giu;
// Keep the standard-state marker attached to its symbol (ΔG°, ΔH°, ΔS°).
const mathEdge=/[=<>≈≠≤≥^_+−×÷*/∂∑°]/u;
const equationEdge=/[=<>≈≠≤≥^_+×÷*/∂∑]/u;
const otherEntropyLeft=/(?:\b(?:information(?:[ -]theoretic)?|Shannon|Rényi|Tsallis|cross|permutation|differential|sample|spectral)|שאנון|מידע)\s*[-־]?\s*$/iu;
const otherEntropyRight=/^\s+(?:(?:of\s+(?:a\s+)?(?:message|distribution|dataset|information))\b|(?:של\s+)?(?:שאנון|מידע)(?![\p{L}\p{M}]))/iu;
const word='\\p{L}\\p{N}\\p{M}\\p{Pc}';
function courseIndex(course,data,topic){
 if(!indices.has(data))indices.set(data,new Map());
 const cache=indices.get(data);
 if(!cache.has(course)){
  const local=ownEntries(course,data),localSlugs=new Set(local.map(e=>e.slug));
  const entries=[...local.map(entry=>({entry,course})),...Object.entries(data).flatMap(([owner,list])=>owner===course?[]:
   list.filter(e=>e.pillShared===true&&!localSlugs.has(e.slug)).map(entry=>({entry,course:owner})))];
  const topicRoutes=new Set(entries.flatMap(({entry})=>Object.keys(entry.pillTopicForms??{})));
  cache.set(course,{entries,topicRoutes,byRoute:new Map()});
 }
 const {entries,topicRoutes,byRoute}=cache.get(course);
 const route=topic?course+'/'+topic:null;
 const key=topicRoutes.has(route)?route:null;
 if(byRoute.has(key))return byRoute.get(key);
 const terms=new Map(),slugs=new Map();
 for(const record of entries){
  const {entry:e}=record;
  slugs.set(e.slug,slugs.has(e.slug)?null:record);
  const forms=[e.he,e.en,...e.aliases??[],...e.pillForms??[],...e.pillTopicForms?.[key]??[]].filter(form=>typeof form==='string'&&form.trim()&&!singleLetter.test(form.trim()));
  for(const form of forms){
   const k=folded(form);
   if(e.pillExcludedForms?.some(excluded=>folded(excluded)===k))continue;
   if(!terms.has(k))terms.set(k,new Set());
   terms.get(k).add(e.slug);
  }
 }
 const forms=[...terms.keys()].sort((a,b)=>b.length-a.length||(a<b?-1:1));
 const pattern=forms.length?new RegExp(`(?<![${word}])(?:${forms.map(escape).join('|')})(?![${word}])`,'giu'):null;
 const result={terms,slugs,pattern};byRoute.set(key,result);return result;
}
export const conceptRecord=(course,slug,data=glossary)=>courseIndex(course,data).slugs.get(slug)??null;
export const conceptEntry=(course,slug,data=glossary)=>conceptRecord(course,slug,data)?.entry??null;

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
  if(slug==='gibbs-energy'&&folded(form)==='gibbs'&&/^[–—-]\s*Thomson\b/i.test(after))return [];
  const shortGibbs=slug==='gibbs-energy'&&slugs.get(slug).entry.pillTopicForms?.[course+'/'+topic]?.includes(folded(form));
  if(shortGibbs&&(/(?:\bHelmholtz|הלמהולץ)\s*$/iu.test(before)||/^\s+(?:של\s+)?(?:Helmholtz\b|הלמהולץ)/iu.test(after)))return [];
  if(slug==='entropy'&&(otherEntropyLeft.test(before)||otherEntropyRight.test(after)))return [];
  return !allowed||allowed.includes(slug)?[{form,start,end,slug}]:[];
 });
}

export function conceptPillMatches(text,course,allowed,topic){
 return allowed?.length?conceptMatches(text,course,{allowed,topic}).filter(m=>m.slug):[];
}

export const conceptTheoryText=b=>b&&!b.table&&!b.definition&&!b.runs&&!b.symbols&&
 ['Normal','List Bullet','Callout'].includes(b.style)&&
 (!b.layout||b.layout==='prose')&&typeof b.text==='string';

// Keep headings, figures, assessments, and unrevealed problem text out.
export function conceptTextFields(array,b){
 if(array==='theory')return conceptTheoryText(b)?[{field:'text',text:b.text}]:[];
 if(array!=='worked'||!b)return [];
 if(Array.isArray(b.recitationSolution))return b.recitationSolution.flatMap((line,i)=>line.type==='text'?[{field:`recitationSolution[${i}].text`,text:line.text}]:[]);
 if(Array.isArray(b.solutionBlocks))return b.solutionBlocks.flatMap((line,i)=>!line.math&&typeof line.text==='string'?[{field:`solutionBlocks[${i}].text`,text:line.text}]:[]);
 if(!Array.isArray(b.content))return [];
 return b.content.slice(1).map((text,i)=>({field:`content[${i+1}]`,text}));
}

// Derived per-topic wrap lists, never written into lesson files. Every
// unambiguous glossary match is automatic; [] remains an explicit block opt-out.
export function planTopicConcepts(course,topic,topicId,data=glossary){
 const plan={};
 for(const array of ['theory','worked'])plan[array]=(topic[array]??[]).map(block=>{
  if(block.conceptRefs?.length===0)return [];
  const hits=conceptTextFields(array,block).flatMap(({text})=>conceptMatches(text,course,{topic:topicId,data}));
  return [...new Set(hits.flatMap(({slug})=>slug?[slug]:[]))];
 });
 return plan;
}
