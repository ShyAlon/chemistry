import {conceptMatches,conceptRecord,conceptTextFields} from '../src/concept-terms.js';
import {guideConceptBlockKey,guideConceptField} from '../src/guide-concept-prose.js';
import {inorganicPrepRoute} from '../src/inorganic-quiz-prep-routes.js';
import {quiz2Sections,solidStateQuiz2Route} from '../src/solid-state-quiz2-routes.js';
import {resolveConstants} from '../src/constants.js';

// Use the same placement policy as the renderer; key by data identity, not by
// what the string happens to say. Never include linked labels or prompts.
export function guideConceptFields(kind,guide){
 if(!guide)return [];
 const out=[];
 const add=(key,placement,source,route,topic,longFormula=false)=>{
  const field=guideConceptField(placement,source);
  if(field)out.push({key,route,topic,longFormula,...field});
 };
 const blocks=(key,placement,list,route,topic)=>{
  for(const [i,b] of (list??[]).entries())add(guideConceptBlockKey(key,b,i),placement,b,route,topic,true);
 };
 if(kind==='inorganic'){
  const base=inorganicPrepRoute;
  add('intro','intro',guide.intro,base);
  add('scope','scope',guide.scope,base);
  for(const [id,text] of Object.entries(guide.overview??{}))add('overview/'+id,'overview',text,base);
  const labRoute=base+'/bond-types';
  add('overlap/intro','lab-intro',guide.overlapLab?.intro,labRoute);
  add('overlap/after-feedback','feedback',guide.overlapLab?.afterFeedback,labRoute);
  for(const rc of guide.overlapLab?.cases??[])add('overlap/cases/'+rc.id,'feedback',rc.reason,labRoute);
  for(const [id,c] of Object.entries(guide.chapters)){
   const route=base+'/'+id;
   add(id+'/motivation','chapter-summary',c.motivation,route);
   blocks(id+'/theory','theory',c.blocks,route);
   for(const [i,example] of c.examples.entries())blocks(id+'/example/'+(example.id??i),'solution',example.solution,route);
   for(const [i,text] of c.checks.entries())add(id+'/check/'+i,'check',text,route);
  }
  for(const q of guide.questions)blocks('practice/'+q.id,'solution',q.solution,base+'/practice/'+q.id);
  blocks('recall','recall',guide.recall,base+'/recall');
 }else if(kind==='solid-state'){
  const base=solidStateQuiz2Route;
  add('intro','intro',guide.intro,base);
  for(const section of quiz2Sections)blocks(section.id+'/theory','theory',guide.theory[section.id],base+'/'+section.id,section.topics[0]);
  for(const [group,questions] of [['solutions',guide.questions],['practice',guide.practice]])for(const q of questions){
   const topic=quiz2Sections.find(s=>s.id===q.section)?.topics[0];
   blocks(group+'/'+q.id,'solution',q.solution,base+'/'+group+'/'+q.id,topic);
  }
  blocks('recall','recall',guide.recall,base+'/recall');
 }else throw Error('Unknown concept prose guide: '+kind);
 return out;
}

export function lessonConceptBlocks(doc){
 if(!doc)return [];
 return ['theory','worked'].flatMap(array=>(doc.content[array]??[]).flatMap((block,index)=>{
  const fields=conceptTextFields(array,block);
  return fields.length||Object.hasOwn(block,'conceptRefs')?[{key:array+'/'+(block.id??index),index,array,refs:block.conceptRefs,fields}]:[];
 }));
}

// The independent expectation comes from authored conceptRefs and full eligible
// text, not from the selected renderer/allow list. Compare every occurrence,
// not merely the total number or whether there is at least one pill.
export function checkConceptCoverage(fields,{course,topic,data,refs,rendered}={}){
 const errors=[],review=[];
 if(refs!==undefined&&(!Array.isArray(refs)||new Set(refs).size!==refs.length||refs.some(ref=>typeof ref!=='string'||!conceptRecord(course,ref,data))))return {errors:[{code:'invalid-concept-refs',refs}],review};
 if(refs?.length===0)return {errors,review};
 const found=new Set();
 for(const {field,text} of fields){
  const shown=resolveConstants(text);
  const matches=conceptMatches(shown,course,{topic,data});
  const actual=rendered?.(field,shown);
  const actualKeys=actual&&new Set(actual.map(key));
  for(const hit of matches){
   if(hit.slug){
    found.add(hit.slug);
    if(actualKeys&&!actualKeys.has(key(hit)))errors.push({code:'known-term-left-plain',field,form:hit.form,slug:hit.slug,start:hit.start});
   }else review.push({code:'ambiguous-term',field,form:hit.form,slugs:hit.ambiguous,start:hit.start});
  }
  for(const hit of conceptMatches(shown,course,{topic,data,reviewPrefixes:true})){
   if(hit.slug&&!matches.some(m=>hit.start<m.end&&m.start<hit.end))review.push({code:'unreviewed-prefix',field,form:hit.form,slug:hit.slug,start:hit.start});
  }
 }
 for(const slug of refs??[])if(!found.has(slug))errors.push({code:'declared-term-left-plain',slug,form:fields.map(f=>f.text).join(' / ')});
 return {errors,review};
}
const key=m=>JSON.stringify([m.start,m.end,m.slug]);
