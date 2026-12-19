import catalogue from './content-store.mjs';
import {reviewedTheoryLayout} from '../src/reviewed-theory-layout.js';
import {auditLongFormulaSpans,formulaBlockKey,isTheoryProse} from '../src/long-formula-rows.js';

const summary={topics:0,proseBlocks:0,reviewed:0,unknown:0,ambiguous:0};
const byCourse={},candidates=[];
for(const {id:course,topics} of catalogue.courses){
 const counts=byCourse[course]={topics:topics.length,proseBlocks:0,reviewed:0,unknown:0,ambiguous:0};
 summary.topics+=topics.length;
 for(const {id:topic,content:{theory}} of topics){
  for(const block of theory){
   if(!isTheoryProse(block)||reviewedTheoryLayout(course,topic,block))continue;
   summary.proseBlocks++;counts.proseBlocks++;
   const key=formulaBlockKey(course,topic,block.id);
   for(const {source,count,reason,status} of auditLongFormulaSpans(block.text,key)){
    summary[status]++;counts[status]++;candidates.push({key,status,source,count,reason});
   }
  }
 }
}
console.log(JSON.stringify({summary,byCourse,...(process.argv.includes('--details')?{candidates}:{})},null,2));
