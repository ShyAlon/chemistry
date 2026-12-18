import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {conceptEntry,conceptMatches,conceptPillMatches,conceptTextFields} from '../src/concept-terms.js';
import {bindConceptReview,stageConceptRefs} from '../scripts/concept-staging.mjs';

const course='general-chemistry-2';
const hits=(text,data)=>conceptMatches(text,course,{data}).map(({form,slug,ambiguous})=>[form,slug??ambiguous]);
test('concept terms match exact Unicode words and written forms, not aliases or markup',()=>{
 const raw='והאנרגיה החופשית של גיבס ΔG, גיבס, האנטרופיה, באנתלפיה; eNtRoPy. GibBs Free Energy. entropy₂ xenthAlpy αenthalpy Entropy=0 entropy² <a href="/">entropy</a> [Entropy](http://example.test) `entropy` $Gibbs free energy$';
 assert.deepEqual(hits(raw),[['האנטרופיה','entropy'],['באנתלפיה','enthalpy'],['eNtRoPy','entropy'],['GibBs Free Energy','gibbs-energy']]);
 const t='האנרגיה החופשית של גיבס (ΔG)';
 const first=conceptMatches(t,course)[0];
 assert.equal(t.slice(first.start,first.end),first.form);
 assert.equal(conceptEntry(course,first.slug).he,'אנרגיה חופשית של גיבס');
 assert.equal(conceptMatches(t,'84102').length,0);
});
test('longest phrase wins and a course conflict remains plain even with an allow list',()=>{
 const data={[course]:[{slug:'short',pillForms:['free energy']},{slug:'long',pillForms:['Gibbs free energy']},{slug:'second',pillForms:['Gibbs free energy']}]};
 assert.deepEqual(hits('Gibbs free energy; free energy',data),[['Gibbs free energy',['long','second']],['free energy','short']]);
 assert.deepEqual(conceptMatches('Gibbs free energy',course,{allowed:['long'],data})[0].ambiguous,['long','second']);
});
const normal=(text,fields={})=>({id:'T-normal',style:'Normal',text,...fields});
const doc=(...theory)=>({id:'T',content:{theory,worked:[]}});
test('generated ingestion refs prefer unchanged old bytes, and an opt-out survives a new edit',()=>{
 const raw=doc(normal('אנטרופיה'),{...normal('אנתלפיה',{conceptRefs:[]}),id:'T-skip'});
 const changes=structuredClone(raw);delete changes.content.theory[1].conceptRefs;
 const current={topics:[raw]};
 assert.deepEqual(stageConceptRefs(course,current,{T:changes}),[]);
 assert.deepEqual(changes,raw);
 delete changes.content.theory[1].conceptRefs;
 changes.content.theory[0].text='שינוי באנטרופיה';changes.content.theory[1].text='שינוי באנתלפיה';
 const audit=stageConceptRefs(course,current,{T:changes});
 assert.deepEqual(changes.content.theory.map(x=>x.conceptRefs),[['entropy'],[]]);
 assert.deepEqual(audit.map(x=>x.mode),['default','preserved-opt-out']);
 assert.throws(()=>stageConceptRefs(course,null,{T:doc(normal('אנטרופיה',{conceptRefs:['gibbs-energy']}))}),/no unambiguous written form/);
 assert.throws(()=>stageConceptRefs(course,null,{T:doc(normal('אנטרופיה',{conceptRefs:['outside-course']}))}),/unique known/);
 assert.throws(()=>stageConceptRefs(course,null,{T:doc(normal('אנטרופיה',{style:'Heading',conceptRefs:[]}))}),/eligible/);
});
test('only theory prose and actual revealed-solution prose are eligible',()=>{
 assert.deepEqual(conceptTextFields('quiz',{prompt:'Entropy'}),[]);
 for(const p of [{style:'Heading'},{style:'Figure'},{layout:'equation'},{table:{}},{definition:{}},{runs:[]}])assert.deepEqual(conceptTextFields('theory',normal('Entropy',p)),[]);
 assert.deepEqual(conceptTextFields('worked',{title:'Entropy',content:['Entropy','Enthalpy']}),[{field:'content[1]',text:'Enthalpy'}]);
 assert.deepEqual(conceptTextFields('worked',{content:['prompt','fallback'],recitationSolution:[{type:'formula',text:'Entropy'},{type:'text',text:'Enthalpy'}]}),[{field:'recitationSolution[1].text',text:'Enthalpy'}]);
 assert.deepEqual(conceptTextFields('worked',{content:['prompt','fallback'],solutionBlocks:[]}),[]);
});
test('concept review digest pins bytes and spans rather than just block id',()=>{
 const entry={topic:'T',array:'theory',index:0,status:'source-changed'};
 const digest=text=>{const correctedFiles={T:doc(normal(text))};const conceptAudit=stageConceptRefs(course,null,correctedFiles);return bindConceptReview({entries:[{...entry}]},{correctedFiles,conceptAudit}).entries[0].conceptReview};
 assert.match(digest('אנטרופיה'),/^[0-9a-f]{64}$/);
 assert.notEqual(digest('אנטרופיה'),digest('האנטרופיה'));
});
test('the GC2 pilot stores valid presence-only pointers, and other lessons remain untagged',()=>{
 const dir=new URL('../src/content/general-chemistry-2/topics/',import.meta.url);
 let count=0;
 for(const f of fs.readdirSync(dir)){
  const {content}=JSON.parse(fs.readFileSync(new URL(f,dir)));
  for(const array of ['theory','worked','quiz'])for(const b of content[array]){
   if(!Object.hasOwn(b,'conceptRefs'))continue;
   assert.ok(['E8.json','E9.json'].includes(f));
   const slugs=new Set(conceptTextFields(array,b).flatMap(({text})=>conceptMatches(text,course).flatMap(m=>m.slug?[m.slug]:[])));
   assert.ok(b.conceptRefs.length);
   for(const slug of b.conceptRefs)assert.ok(slugs.has(slug));
   count++;
  }
 }
 assert.equal(count,6);
});

test('only the first eligible mention per prose line is rendered as a pill',()=>{
 assert.deepEqual(conceptPillMatches('האנטרופיה, אנטרופיה, אנתלפיה',course,['entropy','enthalpy']).map(m=>m.form),['האנטרופיה','אנתלפיה']);
});
