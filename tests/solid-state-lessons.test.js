import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import catalogue from '#catalogue';
import {contentHash} from '../scripts/check-coverage.mjs';
const before=JSON.parse(fs.readFileSync(new URL('./fixtures/solid-state-before-expansion.json',import.meta.url)));
const current=catalogue.courses.find(c=>c.id==='solid-state');

test('solid-state elaboration preserves topic routes, existing exercises, assessments and source tables',()=>{
 assert.deepEqual(current.topics.map(t=>t.id),[...before.topics.map(t=>t.id),'SS13','SS14','SS15','SS16']);
 for(const prior of before.topics){
  const topic=current.topics.find(t=>t.id===prior.id);
  assert.equal(topic.name,prior.name);
  assert.deepEqual(topic.content.quiz,prior.content.quiz,prior.id+' assessments');
  assert.deepEqual(topic.content.worked.slice(0,prior.content.worked.length),prior.content.worked,prior.id+' original worked examples');
  assert.deepEqual(topic.content.theory.filter(b=>b.table),prior.content.theory.filter(b=>b.table),prior.id+' source tables');
  const ids=new Set(prior.content.theory.map(b=>b.id));
  assert.deepEqual(topic.content.theory.filter(b=>ids.has(b.id)).map(b=>b.id),prior.content.theory.map(b=>b.id),prior.id+' stable anchors and order');
 }
});
test('original teaching additions have traceable targets and do not reuse stale independent reviews',()=>{
 for(const prior of before.topics){
  const topic=current.topics.find(t=>t.id===prior.id);
  const map=JSON.parse(fs.readFileSync(new URL(`../ingest/solid-state/coverage/${topic.id}.json`,import.meta.url)));
  const targets=new Set(map.lessonAdditions.flatMap(a=>a.targets));
  const oldIds=new Set(prior.content.theory.map(b=>b.id));
  for(const b of topic.content.theory.filter(b=>!oldIds.has(b.id)))assert.ok(targets.has('theory:'+b.id),b.id);
  for(let i=prior.content.worked.length;i<topic.content.worked.length;i++)assert.ok(targets.has('worked:'+(i+1)));
  if(map.semanticReview.status==='done')assert.equal(map.semanticReview.contentSha256,contentHash(topic),topic.id+' review must bind the expanded content');
  else assert.equal(map.semanticReview.status,'pending');
 }
});
