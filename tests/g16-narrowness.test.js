import {revertContentText} from './content-text-revert.js';
import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';import {createHash} from 'node:crypto';
const J=f=>JSON.parse(readFileSync(new URL(f,import.meta.url),'utf8'));
const strip=o=>typeof o==='string'?o.replace(/[\u2066\u2069]/g,''):Array.isArray(o)?o.map(strip):(o&&typeof o==='object')?Object.fromEntries(Object.entries(o).map(([k,v])=>[k,strip(v)])):o;
const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const noId=o=>{const {id,...r}=o;return r};
const base=J('./g16-baseline-0e71ee4.json'),m=J('./g16-rewrites.json'),cand=strip(revertContentText(J('../src/content/84101/topics/G16.json')));
test('G16 baseline is the pinned original main file',()=>{assert.equal(createHash('sha256').update(readFileSync(new URL('./g16-baseline-0e71ee4.json',import.meta.url))).digest('hex'),m.baselineSha256)});
test('G16 every rewrite of a baseline block is listed, old is the exact baseline and new the exact candidate',()=>{
 const ids=cand.content.theory.filter(x=>x.id&&!x.batch5),body=base.content.theory.filter(b=>b.style!=='Heading');
 assert.equal(ids.length,body.length);
 const listed=new Set();
 body.forEach((b,k)=>{const c=ids[k];if(eq(noId(c),b)){assert.ok(!m.theory.some(e=>e.id===c.id),'listed but unchanged '+c.id)}else{const e=m.theory.find(e=>e.id===c.id);assert.ok(e&&eq(e.old,b)&&eq(e.new,c),'theory '+c.id);listed.add(c.id)}});
 assert.equal(m.theory.length,listed.size);
 base.content.theory.filter(b=>b.style==='Heading').forEach(h=>assert.ok(cand.content.theory.some(c=>eq(c,h))));
 base.content.worked.forEach((w,i)=>{const e=m.worked.find(e=>e.index===i);if(eq(w,cand.content.worked[i]))assert.ok(!e);else assert.ok(e&&eq(e.old,w)&&eq(e.new,cand.content.worked[i]),'worked '+i)});
 for(const x of base.content.quiz){const y=cand.content.quiz.find(q=>q.id===x.id);const e=m.quiz.find(e=>e.id===x.id);const diff=[...new Set([...Object.keys(x),...Object.keys(y)])].filter(k=>!eq(x[k],y[k])||(k in x)!==(k in y));if(!diff.length){assert.ok(!e);continue}assert.ok(e,'quiz '+x.id);assert.deepEqual(Object.keys(e.fields).sort(),diff.sort());for(const k of diff){const f=e.fields[k];assert.ok(eq(f.old,x[k]??null)&&f.oldPresent===(k in x)&&eq(f.new,y[k]??null)&&f.newPresent===(k in y),'quiz '+x.id+' '+k)}}
 for(const e of m.meta)assert.ok(eq(e.old,base[e.path])&&eq(e.new,cand[e.path]),e.path);
 const metaKeys=new Set(m.meta.map(e=>e.path));for(const k of new Set([...Object.keys(base),...Object.keys(cand)]))if(k!=='content'&&!metaKeys.has(k))assert.ok(eq(base[k],cand[k]),'top-level '+k);
});
test('G16 additions are flagged batch5 and keep baseline order',()=>{
 for(const t of cand.content.theory)if(t.id&&!/^G16-t(0[1-9]|[1-3][0-9]|4[01])$/.test(t.id))assert.equal(t.batch5,true,t.id);
 for(const q of cand.content.quiz)if(!base.content.quiz.some(b=>b.id===q.id))assert.equal(q.batch5,true,'quiz '+q.id);
 for(const w of cand.content.worked.slice(base.content.worked.length))assert.equal(w.batch5,true);
 assert.deepEqual(cand.content.theory.filter(t=>!t.batch5).map(t=>t.style),base.content.theory.map(t=>t.style));
});
test('G16 rewrite counts are the audited ones',()=>{assert.deepEqual(m.counts,{meta:0,theory:2,worked:2,quiz:2})});
