import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import test from 'node:test';
import {scanDoc} from '../scripts/course-refs.mjs';
import {buildManifest,recordId,toView,validValue} from '../src/progress-model.js';

const load=rel=>readFileSync(new URL(rel,import.meta.url),'utf8');
const historical=load('./fixtures/nuclear-E9-before-standalone.json');
const before=JSON.parse(historical);
const file='../src/content/nuclear/topics/E9.json';
const lesson=JSON.parse(load(file));
const current=lesson.content;

test('preserves the historical E9 content snapshot used by pre-standalone audits',()=>{
 assert.equal(createHash('sha256').update(historical).digest('hex'),'d787dae461a294a94780ce951c6f93e4034be6e7bd31abf5e4fc68204f1abe2e');
});

test('standalone Nuclear E9 has no course or missing-illustration pointers',()=>{
 assert.deepEqual(scanDoc(lesson,file),[]);
 const absent=/(?:[במ]תמונה\s+חץ|הגרף\s+מראה|שורות\s+.*באפור|גרף\s+העמודות\s+שלהלן|סוף\s+נושא\s+שבע)/u;
 assert.ok(!absent.test(JSON.stringify(current)));
 for(const id of ['E9-t03','E9-t06','E9-t23','E9-t38','E9-t66','E9-t154','E9-t173','E9-t189']){
  const table=current.theory.find(b=>b.id===id)?.table;
  assert.ok(table?.caption&&table.columns.length>=2,id);
  assert.ok(table.rows.every(row=>row.length===table.columns.length),id);
 }
});

test('replaced questions cannot inherit old answers; unaffected E9 answers remain',()=>{
 const oldQuiz=before.content.quiz;
 const retired=new Set([9,11,13,14,15]);
 const replacement=new Map([[9,20],[11,21],[13,22],[14,23],[15,24]]);
 assert.deepEqual(current.quiz.map(q=>q.id),oldQuiz.map(q=>replacement.get(q.id)??q.id));
 const manifest=buildManifest('test-uid',[{id:'nuclear',topics:[{id:'E9',quiz:current.quiz}]}],[]);
 const id=recordId('test-uid','nuclear','E9');
 const at='2026-12-24T05:00:00.000Z';
 const old=Object.fromEntries(oldQuiz.map(q=>[q.id,{correct:true,kind:q.type,at}]));
 const state=toView({[id]:{answers:old}},manifest).nuclear.E9;
 assert.equal(state.complete,false);
 assert.equal(state.score,14);
 assert.deepEqual(Object.keys(state.answers).map(Number),oldQuiz.map(q=>q.id).filter(n=>!retired.has(n)));
 for(const [retiredId,newId] of replacement){
  assert.ok(!validValue(manifest[id],retiredId,old[retiredId]));
  assert.ok(validValue(manifest[id],newId,{correct:true,kind:'mcq',at}));
 }
});
