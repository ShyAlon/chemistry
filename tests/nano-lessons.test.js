import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import catalogue from '#catalogue';
import {checkAll,checkTopic} from '../scripts/check-coverage.mjs';
import references from '../src/nano-references.json' with {type:'json'};
import inventory from '../ingest/nano/concept-index.json' with {type:'json'};

const topics=catalogue.courses.find(c=>c.id==='nano').topics;
const read=id=>JSON.parse(fs.readFileSync(new URL('../ingest/nano/coverage/'+id+'.json',import.meta.url)));
test('every inventoried Nano concept has an explanation, an example and a separate learner prompt',()=>{
 assert.deepEqual(topics.map(t=>t.id),Array.from({length:28},(_,i)=>'N'+(i+1)));
 let count=0;
 for(const topic of topics){
  assert.ok(topic.content.theory.some(b=>b.style==='Figure'),topic.id+' diagram');
  assert.ok(references.topics[topic.id]?.length,topic.id+' bibliography');
  for(const concept of inventory.topics[topic.id]){
   count++;
   const explanation=topic.content.theory.find(b=>b.id===concept.explanation);
   const example=topic.content.theory.find(b=>b.id===concept.example);
   const worked=topic.content.worked[concept.worked-1];
   assert.ok(explanation?.text.length>100,topic.id+'/'+concept.heading+' explanation');
   assert.ok(example?.text.startsWith('דוגמה: '),topic.id+'/'+concept.heading+' application');
   assert.ok(worked?.content.length>=2&&worked.content[0]!==worked.content[1],topic.id+'/'+concept.heading+' learner prompt');
  }
 }
 assert.equal(count,124);
});
test('source traceability passes while independent review remains explicitly pending',()=>{
 const rows=checkAll().filter(r=>r.course==='nano');
 assert.equal(rows.length,28);
 for(const topic of topics){
  const map=read(topic.id),result=checkTopic(topic,map);
  assert.deepEqual(result.errors,[],topic.id);
  assert.deepEqual(result.unmapped,[],topic.id);
  assert.equal(map.semanticReview.status,'pending');
 }
 assert.ok(rows.every(r=>r.status==='audited-review-pending'));
 const release=checkAll({requireReview:true}).filter(r=>r.course==='nano');
 assert.ok(release.every(r=>r.errors.includes('independent semantic review not recorded')),'never replace an independent review with author attestation');
});
test('references resolve to complete publication details and safe external links',()=>{
 for(const topic of topics)for(const id of references.topics[topic.id]){
  const source=references.sources[id];assert.ok(source,topic.id+'/'+id);
  assert.match(source.url,/^https:\/\//);assert.ok(source.citation.length>35);assert.ok(source.scope.length>20);
 }
});
test('corrected mechanisms and numerical examples remain in the live lessons',()=>{
 const text=id=>JSON.stringify(topics.find(t=>t.id===id).content);
 assert.match(text('N13'),/סלנואוראות/);assert.match(text('N13'),/מגמיט/);
 assert.doesNotMatch(text('N13'),/הידרוליזה נסתרת|מים זעירים הכלואים/);
 assert.match(text('N18'),/63%/);assert.match(text('N18'),/10 μm/);
 assert.match(text('N24'),/54%/);assert.match(text('N26'),/144 Wh\/kg/);
 assert.match(text('N27'),/170 mAh\/g/);assert.match(text('N28'),/פי מאה/);
 assert.doesNotMatch(topics.map(t=>JSON.stringify(t)).join(' '),/שפכטל|בבombardment|עובל/);
});
