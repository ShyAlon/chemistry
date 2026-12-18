import {glossary} from './glossary-data.js';

const indices=new WeakMap();
const escape=text=>text.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
const folded=text=>text.toLowerCase();
const markup=/\[[^\]\n]+\]\[[^\]\n]*\]|!?\[[^\]\n]+\]\([^\n)]*\)|`[^`\n]*`|\$\$[^$]*\$\$|\$[^$\n]*\$|<(?:[a-z][\w:-]*)(?:\s[^<>]*)?>[\s\S]*?<\/[a-z][\w:-]*\s*>|<\/?[a-z][\w:-]*(?:\s[^<>]*)?\/?>|(?:https?:\/\/|www\.)\S+/giu;
const mathEdge=/[=<>≈≠≤≥^_+−×÷*/∂∑]/u;
const word='\\p{L}\\p{N}\\p{M}\\p{Pc}';
function courseIndex(course,data){
 if(!indices.has(data))indices.set(data,new Map());
 const index=indices.get(data);
 if(index.has(course))return index.get(course);
 const terms=new Map(),slugs=new Map();
 for(const e of Object.hasOwn(data,course)?data[course]:[]){
  const duplicate=slugs.has(e.slug);
  slugs.set(e.slug,duplicate?null:e);
  for(const form of e.pillForms??[]){
   const k=folded(form);
   if(!terms.has(k))terms.set(k,new Set());
   terms.get(k).add(e.slug);
  }
 }
 const forms=[...terms.keys()].sort((a,b)=>b.length-a.length||(a<b?-1:1));
 const pattern=forms.length?new RegExp(`(?<![${word}])(?:${forms.map(escape).join('|')})(?![${word}])`,'giu'):null;
 const result={terms,slugs,pattern};index.set(course,result);return result;
}
export const conceptEntry=(course,slug,data=glossary)=>courseIndex(course,data).slugs.get(slug)||null;

// Offsets describe this exact string only. Persist slugs, never offsets or definitions.
// Ambiguity is based on the whole course, not the caller's allowed-slug subset.
export function conceptMatches(text,course,{allowed,data=glossary}={}){
 const {pattern,terms,slugs}=courseIndex(course,data);
 if(!pattern||typeof text!=='string'||!text)return [];
 const spans=[...text.matchAll(markup)].map(m=>[m.index,m.index+m[0].length]);
 return [...text.matchAll(pattern)].flatMap(m=>{
  const form=m[0],start=m.index,end=start+form.length;
  if(spans.some(([a,b])=>start<b&&end>a)||mathEdge.test(text.slice(start-1,start))||mathEdge.test(text.slice(end,end+1)))return [];
  const targets=[...(terms.get(folded(form))??[])].sort();
  if(!targets.length)return [];
  if(targets.length!==1||!slugs.get(targets[0]))return [{form,start,end,ambiguous:targets}];
  const [slug]=targets;
  return !allowed||allowed.includes(slug)?[{form,start,end,slug}]:[];
 });
}

// A second mention of the same concept in one prose line adds no new affordance.
export function conceptPillMatches(text,course,allowed){
 if(!allowed?.length)return [];
 const seen=new Set();
 return conceptMatches(text,course,{allowed}).filter(m=>{
  if(!m.slug||seen.has(m.slug))return false;
  seen.add(m.slug);return true;
 });
}

export const conceptTheoryText=b=>b&&!b.table&&!b.definition&&!b.runs&&!b.symbols&&
 ['Normal','List Bullet','Callout'].includes(b.style)&&(!b.layout||b.layout==='prose')&&typeof b.text==='string';

// This controls authoring and the app. Prompts, headings, equations, source notes,
// graph labels, tables, and other structured renderers never go through this route.
export function conceptTextFields(array,b){
 if(array==='theory')return conceptTheoryText(b)?[{field:'text',text:b.text}]:[];
 if(array!=='worked'||!b)return [];
 if(Array.isArray(b.recitationSolution))return b.recitationSolution.flatMap((line,i)=>line.type==='text'?[{field:`recitationSolution[${i}].text`,text:line.text}]:[]);
 if(b.solutionBlocks||!Array.isArray(b.content))return [];
 return b.content.slice(1).map((text,i)=>({field:`content[${i+1}]`,text}));
}
