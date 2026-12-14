import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {exerciseReviewQueue} from '../scripts/library/exercise-review-queue.mjs';
const sha=b=>createHash('sha256').update(b).digest('hex');
function fixture(text,{pinned=true,medium='pdf-page',kindHint='homework'}={}) {
 const bytes=Buffer.from(text),sourceSha256='a'.repeat(64),textFile=sourceSha256+'-p0001.txt';
 const draft={stage:'source-draft-only',course:'test',inventory:[{sha256:sourceSha256,kindHint,state:pinned?'matches-current-manifest':'unverified-source-candidate'}],pages:[{sourceSha256,physicalPage:1,medium,textSha256:sha(bytes),textFile}]};
 return {draft,indexBytes:Buffer.from(JSON.stringify(draft)),pins:[{sha256:sourceSha256}],readPage:name=>{assert.equal(name,textFile);return bytes;}};
}
test('two bounded layouts are unapproved, source-bound, and deterministic',()=>{
 const cases=[fixture('שאלה 1\nא) נתון ערך. חשבו את הכמות.\nב) הסבירו את התוצאה.'),fixture(' .3ידוע כי נתונה תגובה\nמה הערך?')];
 for(const f of cases){const q=exerciseReviewQueue(f);assert.deepEqual(exerciseReviewQueue(f),q);assert.equal(q.indexSha256,sha(f.indexBytes));assert.equal(q.items.length,1);const row=q.items[0];assert.equal(row.state,'unapproved-intake');assert.equal(row.question,null);assert.equal(row.solution,null);assert.equal(row.review,null);assert.deepEqual(row.figures,[]);assert.equal(row.evidence.spanSha256,sha(row.evidence.rawEvidence));}
 assert.equal(exerciseReviewQueue(cases[0]).items[0].evidence.subpartHints.length,2);
});
test('holds mixed pages in full; ambiguous or image-only pages are not prompts',()=>{
 for(const [text,state] of [['Exercise 3\nCalculate x\nפתרון: x=5','held-possibly-mixed-page'],['Some unclear lines','held-layout-review'],['','held-image-review']]){
  const [row]=exerciseReviewQueue(fixture(text)).items;assert.equal(row.state,state);assert.equal(row.evidence,null);assert.equal(row.question,null);assert.equal(row.solution,null);assert.doesNotMatch(JSON.stringify(row),/x=5/);
 }
});
test('rejects altered retained bytes and locators; never trusts a pin from source data alone',()=>{
 const f=fixture('1. Calculate the result.');assert.throws(()=>exerciseReviewQueue({...f,readPage:()=>Buffer.from('tampered')}),/changed/);
 f.draft.pages[0].textFile='../fake.txt';assert.throws(()=>exerciseReviewQueue(f),/path/);
 assert.deepEqual(exerciseReviewQueue({...fixture('1. Calculate x.'),pins:[],readPage:()=>assert.fail()}).items,[]);
 for(const options of [{pinned:false},{medium:'slide'},{kindHint:'lecture'}])assert.deepEqual(exerciseReviewQueue({...fixture('1. Calculate x.',options),readPage:()=>assert.fail()}).items,[]);
});
