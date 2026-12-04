import {revertContentText} from './content-text-revert.js';
import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';import {createHash} from 'node:crypto';
const J=f=>JSON.parse(readFileSync(new URL(f,import.meta.url),'utf8'));
const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const m=J('./nuclear-E10-rewrites.json'),base=J('./fixtures/nuclear-E10-before-repair.json').content,cand=revertContentText(J('../src/content/nuclear/topics/E10.json')).content;
test('Nuclear E10 baseline fixture is pinned',()=>{assert.equal(createHash('sha256').update(readFileSync(new URL('./fixtures/nuclear-E10-before-repair.json',import.meta.url))).digest('hex'),m.baselineSha256)});
test('Nuclear E10 every changed baseline block is declared with its exact old content',()=>{
 const texts=new Set(cand.theory.map(x=>x.text));
 base.theory.forEach((b,i)=>{const e=m.theory.find(e=>e.index===i);if(texts.has(b.text))assert.ok(!e,'declared but kept '+i);else{assert.ok(e&&eq(e.old,b),'theory '+i);assert.ok(e.reason&&cand.theory.some(c=>c.id===e.closestCandidateId))}});
 base.worked.forEach((w,i)=>{const e=m.worked.find(e=>e.index===i);if(eq(w,cand.worked[i]))assert.ok(!e);else assert.ok(e&&eq(e.old,w)&&eq(e.new,cand.worked[i])&&e.reason,'worked '+i)});
 for(const q of base.quiz){const y=cand.quiz.find(z=>z.id===q.id);const ks=[...new Set([...Object.keys(q),...Object.keys(y)])].filter(k=>!eq(q[k],y[k]));const e=m.quiz.find(e=>e.id===q.id);if(!ks.length){assert.ok(!e);continue}assert.ok(e&&e.reason&&eq(Object.keys(e.fields).sort(),ks.sort()));for(const k of ks)assert.ok(eq(e.fields[k].old,q[k]??null)&&eq(e.fields[k].new,y[k]??null))}
 assert.deepEqual(m.counts,{theory:m.theory.length,worked:m.worked.length,quiz:m.quiz.length});
});
