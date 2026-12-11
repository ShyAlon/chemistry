import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import catalogue from '#catalogue';

// Mandatory exact before/after delta guard for the SS5-SS8 source-coverage repairs
// (independent review ecc75edc and its 11:55:10 follow-up). Substring assertions in the
// baseline tests proved the repairs exist; this guard pins the exact approved wording of
// every repaired field - the red-light worked solution arithmetic, both figure caption
// blocks, the Pd/Sn callout, the SS7 exponent-grouping fields and the SS8 rounding-order
// fields - plus the scored quiz identifiers and keys, which must stay stable. Any live
// drift from the reviewed candidate fails here until the fixture is re-approved.
const delta=JSON.parse(readFileSync(new URL('./fixtures/ss5-ss8-approved-deltas.json',import.meta.url)));
const tp=id=>catalogue.courses.find(c=>c.id==='solid-state').topics.find(t=>t.id===id);

test('SS5-SS8 repaired fields match the exact approved wording',()=>{
 for(const [bid,expected] of Object.entries(delta.theory)){
  const topic=bid.slice(0,3);
  const live=tp(topic).content.theory.find(b=>b.id===bid);
  assert.ok(live,bid+' missing from the live catalogue');
  assert.deepEqual(live,expected,bid+' wording drifted from the approved repair');
 }
 for(const [key,expected] of Object.entries(delta.worked)){
  const [topic,...rest]=key.split(' ');
  const live=tp(topic).content.worked.find(w=>w.title.startsWith(rest.join(' ')));
  assert.ok(live,key+' worked example missing from the live catalogue');
  assert.deepEqual(live,expected,key+' content drifted from the approved repair');
 }
 for(const [key,expected] of Object.entries(delta.quiz)){
  const [topic,id]=key.split('#');
  const live=tp(topic).content.quiz.find(q=>q.id===Number(id));
  assert.ok(live,key+' quiz question missing from the live catalogue');
  assert.deepEqual(live,expected,key+' drifted from the approved repair (ids, keys and wording are stable)');
 }
 for(const [topic,keys] of Object.entries(delta.quizKeys)){
  const live=tp(topic).content.quiz.map(q=>[q.id,q.type,q.correct??null]);
  assert.deepEqual(live,keys,topic+' scored quiz identifiers or keys changed');
 }
});
