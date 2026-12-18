// Read-only authored-span review. Use a worktree at the last reviewed revision.
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
import {readDocuments} from './content-store.mjs';
import {assembleCatalogue} from '../src/catalogue-contract.js';
import * as current from '../src/concept-terms.js';
import {canonical} from './import-lib.mjs';

if(process.argv.length!==3)throw Error('usage: node scripts/audit-concept-forms.mjs /path/to/previous-checkout');
const before=await import(pathToFileURL(resolve(process.argv[2],'src/concept-terms.js')).href);
function review(matcher,course,topic,array,block,allowed){
 return matcher.conceptTextFields(array,block).flatMap(({field,text})=>matcher.conceptMatches(text,course,{topic}).map(hit=>{
  const base={field,...hit};
  if(!hit.slug)return {...base,status:'ambiguous'};
  // #301's pre-opt-in matcher resolved the course through a separate helper.
  const owner=matcher.conceptRecord?matcher.conceptRecord(course,hit.slug).course:matcher.conceptGlossaryCourse(course,hit.slug);
  return {...base,glossaryRoute:`#course/${owner}/glossary/${hit.slug}`,
   status:allowed.includes(hit.slug)?'eligible':block.conceptRefs?.length===0?'block-opt-out':'not-enabled'};
 }));
}
const rows=[];
for(const course of assembleCatalogue(readDocuments()).courses)for(const topic of course.topics){
 const oldPlan=before.planTopicConcepts(course.id,topic.content,topic.id);
 const nextPlan=current.planTopicConcepts(course.id,topic.content,topic.id);
 for(const array of ['theory','worked'])for(const [index,block] of (topic.content[array]??[]).entries()){
  const old=review(before,course.id,topic.id,array,block,oldPlan[array][index]);
  const next=review(current,course.id,topic.id,array,block,nextPlan[array][index]);
  if(canonical(old)!==canonical(next))rows.push({course:course.id,topic:topic.id,array,index,block:block.id??block.title??null,liveRefs:block.conceptRefs??null,before:old,after:next});
 }
}
console.log(JSON.stringify({topics:[...new Set(rows.map(r=>r.course+'/'+r.topic))],blocks:rows},null,2));
