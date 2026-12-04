import {revertContentText} from './content-text-revert.js';
import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';import {createHash} from 'node:crypto';
const J=f=>JSON.parse(readFileSync(new URL(f,import.meta.url),'utf8'));
const strip=o=>typeof o==='string'?o.replace(/[\u2066\u2069]/g,''):Array.isArray(o)?o.map(strip):(o&&typeof o==='object')?Object.fromEntries(Object.entries(o).map(([k,v])=>[k,strip(v)])):o;
const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const base=J('./g3-baseline-491a2fa.json'),m=J('./g3-rewrites.json'),cand=strip(revertContentText(J('../src/content/84101/topics/G3.json')));
test('G3 baseline is the pinned original main file',()=>{assert.equal(createHash('sha256').update(readFileSync(new URL('./g3-baseline-491a2fa.json',import.meta.url))).digest('hex'),'d9247dc965da35a799a9f0e2f019b6fb8cde249f6e5d3fe22431df4543811373');assert.equal(m.baselineSha256,'d9247dc965da35a799a9f0e2f019b6fb8cde249f6e5d3fe22431df4543811373')});
test('G3 every rewrite is listed, its old side is the exact baseline and its new side is the exact candidate',()=>{
 const ids=new Set();
 base.content.theory.forEach((b,i)=>{if(!b.id){assert.ok(cand.content.theory.some(c=>eq(c,b)),'heading '+i);return}const c=cand.content.theory.find(x=>x.id===b.id);assert.ok(c,b.id);const e=m.theory.find(e=>e.id===b.id);if(eq(c,b))assert.ok(!e,'listed but unchanged '+b.id);else{assert.ok(e,'unlisted change '+b.id);assert.ok(eq(e.old,b)&&eq(e.new,c),'manifest mismatch '+b.id);ids.add(b.id)}});
 assert.equal(m.theory.length,ids.size);
 base.content.worked.forEach((w,i)=>{const e=m.worked.find(e=>e.index===i);if(eq(w,cand.content.worked[i]))assert.ok(!e);else{assert.ok(e&&eq(e.old,w)&&eq(e.new,cand.content.worked[i]),'worked '+i)}});
 for(const x of base.content.quiz){const y=cand.content.quiz.find(q=>q.id===x.id);const e=m.quiz.find(e=>e.id===x.id);const diff=[...new Set([...Object.keys(x),...Object.keys(y)])].filter(k=>!eq(x[k],y[k])||(k in x)!==(k in y));if(!diff.length){assert.ok(!e);continue}assert.ok(e,'quiz '+x.id);assert.deepEqual(Object.keys(e.fields).sort(),diff.sort());for(const k of diff){const f=e.fields[k];assert.ok(eq(f.old,x[k]??null)&&f.oldPresent===(k in x)&&eq(f.new,y[k]??null)&&f.newPresent===(k in y),'quiz '+x.id+' '+k)}}
 for(const e of m.meta)assert.ok(eq(e.old,base[e.path])&&eq(e.new,cand[e.path]),e.path);
 const metaKeys=new Set(m.meta.map(e=>e.path));for(const k of new Set([...Object.keys(base),...Object.keys(cand)]))if(k!=='content'&&!metaKeys.has(k))assert.ok(eq(base[k],cand[k]),'top-level '+k);
});
test('G3 additions are flagged batch5 and appended without reordering baseline blocks',()=>{
 for(const t of cand.content.theory)if(!base.content.theory.some(b=>b.id&&b.id===t.id)&&t.id)assert.equal(t.batch5,true,t.id);
 const order=cand.content.theory.filter(t=>t.id&&base.content.theory.some(b=>b.id===t.id)).map(t=>t.id),bo=base.content.theory.filter(b=>b.id).map(b=>b.id);assert.deepEqual(order,bo);
 for(const q of cand.content.quiz)if(!base.content.quiz.some(b=>b.id===q.id))assert.equal(q.batch5,true,'quiz '+q.id);
 assert.deepEqual(cand.content.worked.slice(0,base.content.worked.length).length,base.content.worked.length);
 for(const w of cand.content.worked.slice(base.content.worked.length))assert.equal(w.batch5,true);
});
test('G3 rewrite counts are the audited ones',()=>{assert.deepEqual(m.counts,{meta:2,theory:27,worked:13,quiz:18})});
