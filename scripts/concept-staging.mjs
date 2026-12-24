import {isDeepStrictEqual} from 'node:util';
import {conceptEntry,conceptMatches,conceptTextFields} from '../src/concept-terms.js';
import {arrayMode,blockKey,hash} from './import-lib.mjs';
import {checkConceptCoverage} from './concept-coverage.mjs';

export const scanConceptBlock=(course,array,block,data,topic)=>conceptTextFields(array,block).flatMap(({field,text})=>conceptMatches(text,course,{data,topic}).map(({form,start,end,slug,ambiguous})=>({field,form,start,end,...(slug?{slug}:{ambiguous})})));
const authored=b=>{const {conceptRefs,...other}=b;return other};
const unique=a=>[...new Set(a)].sort();

// Mutates the corrected staging clone only. Compare with the current shipped block
// before assigning generated metadata; otherwise a re-import would silently roll
// untouched old lessons into the pilot, or roll their accepted references back.
export function stageConceptRefs(course,current,correctedFiles){
 const currentFiles=new Map((current?.topics??[]).map(t=>[t.id,t.content]));
 const audit=[];
 for(const [topic,{content}] of Object.entries(correctedFiles)){
  for(const array of ['theory','worked']){
   const staged=content[array]??[],prev=currentFiles.get(topic)?.[array]??[];
   if(!staged.length)continue;
   const mode=!currentFiles.has(topic)||isDeepStrictEqual(prev.map(authored),staged.map(authored))?'positional':arrayMode(array,prev,staged,topic);
   const byKey=mode==='keyed'?new Map(prev.map(b=>[blockKey(array,b),b])):null;
   staged.forEach((b,index)=>{
    const key=blockKey(array,b),old=byKey?byKey.get(key):prev[index];
    const explicit=Object.hasOwn(b,'conceptRefs');
    const fields=conceptTextFields(array,b);
    const where=`${topic}/${array}[${index}]`;
    if(explicit&&(!Array.isArray(b.conceptRefs)||!b.conceptRefs.every(slug=>typeof slug==='string'&&conceptEntry(course,slug))||new Set(b.conceptRefs).size!==b.conceptRefs.length))throw Error(where+': conceptRefs needs unique known glossary slugs from this course');
    if(explicit&&!fields.length)throw Error(where+': conceptRefs is allowed only on eligible theory or solution prose');
    const matches=fields.length?scanConceptBlock(course,array,b,undefined,topic):[];
    const detected=unique(matches.flatMap(m=>m.slug?[m.slug]:[]));
    if(explicit&&b.conceptRefs.some(slug=>!detected.includes(slug)))throw Error(where+': a conceptRefs slug has no unambiguous written form in eligible prose');
    if(old&&isDeepStrictEqual(authored(old),authored(b))){
     if(!explicit&&Object.hasOwn(old,'conceptRefs'))b.conceptRefs=structuredClone(old.conceptRefs);
     if(isDeepStrictEqual(old,b))return;
    }else if(!explicit&&fields.length){
     if(old?.conceptRefs?.length===0)b.conceptRefs=[];
     else if(detected.length)b.conceptRefs=detected;
    }
    const coverage=checkConceptCoverage(fields,{course,topic,refs:b.conceptRefs});
    if(coverage.errors.length)throw Error(where+': '+JSON.stringify(coverage.errors));
    if(matches.length||coverage.review.length||Object.hasOwn(b,'conceptRefs')||Object.hasOwn(old??{},'conceptRefs'))audit.push({topic,array,index,key,refs:b.conceptRefs??[],mode:explicit?(b.conceptRefs.length?'explicit':'opt-out'):(b.conceptRefs?.length===0?'preserved-opt-out':'default'),matches,...(coverage.review.length?{review:coverage.review}:{})});
   });
  }
 }
 return audit;
}

// Pin the reviewed payload and its candidate spans for concept-related decisions.
// A report approved before a staged-text or matcher change cannot apply new bytes.
export function bindConceptReview(report,staged){
 for(const entry of report.entries){
  const audit=staged.conceptAudit.filter(a=>a.topic===entry.topic&&(entry.status==='topic-added'||a.array===entry.array&&a.index===entry.index));
  if(!audit.length||!['added','source-changed','conflict','topic-added'].includes(entry.status))continue;
  const doc=staged.correctedFiles[entry.topic];
  if(!doc)continue;
  const bytes=entry.status==='topic-added'?doc:doc.content[entry.array][entry.index];
  if(!bytes)continue;
  entry.conceptReview=hash({bytes,audit});
 }
 return report;
}
