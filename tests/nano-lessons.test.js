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
test('source traceability checks all Nano maps and only accepts independently reviewed maps for release',()=>{
 const rows=new Map(checkAll().filter(r=>r.course==='nano').map(r=>[r.topic,r]));
 const release=new Map(checkAll({requireReview:true}).filter(r=>r.course==='nano').map(r=>[r.topic,r]));
 assert.equal(rows.size,28);assert.equal(release.size,28);
 for(const topic of topics){
  const map=read(topic.id),result=checkTopic(topic,map),local=rows.get(topic.id),strict=release.get(topic.id);
  assert.deepEqual(result.errors,[],topic.id);assert.deepEqual(result.unmapped,[],topic.id);
  if(map.semanticReview.status==='pending'){
   assert.equal(local.status,'audited-review-pending',topic.id);
   assert.deepEqual(strict.errors,['independent semantic review not recorded'],topic.id);
  }else{
   assert.equal(map.semanticReview.status,'done',topic.id);
   assert.equal(local.status,'audited-reviewed',topic.id);
   assert.equal(strict.status,'audited-reviewed',topic.id);
   assert.deepEqual(strict.errors,[],topic.id);
  }
 }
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


test('thin-film key agrees with the marked absorber and battery energy is not charge',()=>{
 const n20=topics.find(t=>t.id==='N20').content.quiz.find(q=>q.id===1);
 assert.match(n20.options[n20.correct],/שכבה בולעת/);
 assert.match(n20.answer,/שכבה שנוצרת על המצע היא החומר הבולע/);
 const table=topics.find(t=>t.id==='N26').content.theory.find(b=>b.id==='N26-metrics-table').table;
 const row=key=>table.rows.find(r=>r[0]===key)[1];
 assert.deepEqual([row('קיבול מטען').note,row('קיבול מטען').noteDir],['Q = ∫I dt','ltr']);
 assert.deepEqual([row('אנרגיה').note,row('אנרגיה').noteDir],['E = ∫V dQ','ltr']);
 assert.match(row('קיבול מטען').text,/אמפר־שעה.*קולונים/);
 assert.match(row('אנרגיה').text,/וואט־שעה.*ג׳ול/);
});
