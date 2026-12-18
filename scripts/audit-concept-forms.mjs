// Read-only review list for a pillForms edit. Pass the previous glossary data file:
// git worktree add --detach /tmp/glossary-before <reviewed-commit>
// node scripts/audit-concept-forms.mjs /tmp/glossary-before/src/glossary-data.js
import {pathToFileURL} from 'node:url';
import {readDocuments} from './content-store.mjs';
import {assembleCatalogue} from '../src/catalogue-contract.js';
import {glossary} from '../src/glossary-data.js';
import {scanConceptBlock} from './concept-staging.mjs';
import {canonical} from './import-lib.mjs';

if(process.argv.length!==3)throw Error('usage: node scripts/audit-concept-forms.mjs /path/to/previous-checkout/src/glossary-data.js');
const {glossary:before}=await import(pathToFileURL(process.argv[2]).href);
if(!before)throw Error('previous module must export glossary');
const rows=[];
for(const course of assembleCatalogue(readDocuments()).courses)for(const topic of course.topics){
 for(const array of ['theory','worked'])for(const [index,block] of (topic.content[array]??[]).entries()){
  const old=scanConceptBlock(course.id,array,block,before,topic.id),next=scanConceptBlock(course.id,array,block,glossary,topic.id);
  if(canonical(old)!==canonical(next))rows.push({course:course.id,topic:topic.id,array,index,block:block.id??block.title??null,liveRefs:block.conceptRefs??null,before:old,after:next});
 }
}
console.log(JSON.stringify({topics:[...new Set(rows.map(r=>r.course+'/'+r.topic))],blocks:rows},null,2));
