import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import catalogue from '../scripts/content-store.mjs';
import {auditDenseRtl,denseTheoryMath,presentationParts,unreviewedDenseRtl} from '../scripts/lib/dense-rtl-layout.mjs';
import {createHash} from 'node:crypto';
import {layoutSource,reviewedTheoryLayout} from '../src/reviewed-theory-layout.js';
const e9=JSON.parse(readFileSync(new URL('../src/content/general-chemistry-2/topics/E9.json',import.meta.url)));
const exact=e9.content.theory.find(x=>x.id==='E9-t30');

test('the reviewed E9 route partitions the exact approved source without a wording change',()=>{
 const layout=reviewedTheoryLayout('general-chemistry-2','E9',exact);
 assert.equal(createHash('sha256').update(exact.text).digest('hex'),'5142f1d25ce459318b0538a692c6b2b5802409cab1b210aec65bfbacf84cf6c7');
 assert.equal(layoutSource(layout),exact.text);
 assert.deepEqual(layout.map(x=>x.type),['prose','activity-list','equation','sign-cases']);
 const [,activities,equation,cases]=layout;
 assert.equal(activities.rows.length,3);
 assert.deepEqual(activities.rows.flat().flatMap(x=>x.math?[x.math]:[]),['P° = 1 bar','c° = 1 M']);
 assert.equal(equation.formula,'ΔG° = −RT ln K');
 assert.match(equation.lead,/ו־$/u);assert.equal(equation.punctuation,': ');
 assert.deepEqual(cases.rows.flat().flatMap(x=>x.math?[x.math]:[]),['K > 1','K = 1','K < 1']);
});
test('changed text, wrong route or authored structure falls back to normal rendering',()=>{
 const recipe=(block,c='general-chemistry-2',t='E9')=>reviewedTheoryLayout(c,t,block);
 assert.equal(recipe(exact,'nuclear'),null);assert.equal(recipe(exact,'general-chemistry-2','E8'),null);
 assert.equal(recipe({...exact,text:exact.text+' '}),null);
 assert.equal(recipe({...exact,id:'E9-t29'}),null);assert.equal(recipe({...exact,layout:'equation'}),null);
 assert.ok(denseTheoryMath(exact).actions.some(x=>x.kind==='review'));
});
test('lossless partition rejects overlapping/out-of-range spans or modified row content',()=>{
 assert.throws(()=>presentationParts('abcdef',[{start:0,end:2},{start:1,end:4}]),/overlapping/);
 assert.throws(()=>presentationParts('abcdef',[{start:2,end:7}]),/overlapping/);
 assert.throws(()=>presentationParts('abcdef',[{start:0,end:3,rows:[{text:'axb'}]}]),/do not match/);
});
test('new topics inherit checking; short units/noise and authored containers do not get auto actions',()=>{
 const t={id:'new-topic',content:{theory:[{id:'p1',style:'Normal',text:'בדוגמה הזו מחשבים לחץ: P = F/A. סימן ההפרש: ΔG < 0, ואם K > 1 התהליך מועדף.'}]}};
 const c={courses:[{id:'another-course',topics:[t]}]};
 const audit=auditDenseRtl(c);assert.equal(audit.counts.proposedEquations,1);
 assert.equal(unreviewedDenseRtl(audit,{version:1,reviewed:[]}).length,1);
 const [{key,sha256}]=audit.dense;
 const baseline={version:1,reviewed:[{key,sha256,disposition:'keep-inline'}]};
 assert.deepEqual(unreviewedDenseRtl(audit,baseline),[]);
 t.content.theory[0].text+=' ההסבר הורחב.';
 assert.equal(unreviewedDenseRtl(auditDenseRtl(c),baseline).length,1);
 for(const x of ['מחשבים עם NaCl, ΔG, 273.15 K ו־1 M.','נתונים: P = 1 bar, T = 273.15 K.','עם סוגריים (למשל P = F/A) ו־ΔG < 0 וגם K > 1.','הנה טקסט עם <em>P = F/A</em> ו־K > 1 ועוד ΔG < 0.'])assert.ok(!(denseTheoryMath({text:x,style:'Normal'}).actions??[]).some(r=>r.kind==='propose-display'),x);
 assert.equal(denseTheoryMath({...exact,layout:'equation'}).kind,'ineligible');
});
test('all-topic dry run is deterministic; every offset rejoins its exact source',()=>{
 const cmp=auditDenseRtl(catalogue),again=auditDenseRtl(catalogue);
 assert.deepEqual(cmp,again);assert.ok(cmp.counts.topics>90&&cmp.counts.theoryBlocks>4000);
 for(const item of cmp.dense){
  for(const row of [...item.proposed,...item.ambiguous])assert.equal(item.text.slice(row.start,row.end),row.value);
  assert.equal(presentationParts(item.text,item.proposed).map(p=>p.text).join(''),item.text);
 }
});

test('E10 third-order laws render as short, separate authored equations',()=>{
 const lesson=JSON.parse(readFileSync(new URL('../src/content/general-chemistry-2/topics/E10.json',import.meta.url),'utf8'));
 for(const [id,log,law] of [
  ['E10-t52','L = ln(c[A]/(a[C]))','kt = U/d + L/d²'],
  ['E10-t54','L = ln(b[A]/(a[B]))','kt = U/D + L/D²'],
 ]){
  const b=lesson.content.theory.find(row=>row.id===id),parts=reviewedTheoryLayout('general-chemistry-2','E10',b);
  assert.equal(layoutSource(parts),b.text);
  assert.deepEqual(parts.map(p=>[p.type,p.formula]),[['equation','U = 1/[A] − 1/a'],['equation',log],['equation',law]]);
  assert.equal(reviewedTheoryLayout('general-chemistry-2','E10',{...b,text:b.text+' '}),null);
 }
});
