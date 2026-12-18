import test from 'node:test';
import assert from 'node:assert/strict';
import {readDocuments} from '../scripts/content-store.mjs';
import {assembleCatalogue} from '../src/catalogue-contract.js';
import {conceptEntry,conceptGlossaryCourse,conceptMatches,conceptPillMatches,conceptTextFields,planTopicConcepts} from '../src/concept-terms.js';
import {bindConceptReview,stageConceptRefs} from '../scripts/concept-staging.mjs';

const course='general-chemistry-2';
const hits=(text,data)=>conceptMatches(text,course,{data}).map(({form,slug,ambiguous})=>[form,slug??ambiguous]);
test('concept terms match exact Unicode words and written forms, not aliases or markup',()=>{
 const raw='והאנרגיה החופשית של גיבס ΔG, גיבס, האנטרופיה, באנתלפיה; eNtRoPy. GibBs Free Energy. entropy₂ xenthAlpy αenthalpy Entropy=0 entropy² <a href="/">entropy</a> [Entropy](http://example.test) `entropy` $Gibbs free energy$';
 assert.deepEqual(hits(raw),[['והאנרגיה החופשית של גיבס','gibbs-energy'],['האנטרופיה','entropy'],['באנתלפיה','enthalpy'],['eNtRoPy','entropy'],['GibBs Free Energy','gibbs-energy']]);
 const t='האנרגיה החופשית של גיבס (ΔG)';
 const first=conceptMatches(t,course)[0];
 assert.equal(t.slice(first.start,first.end),first.form);
 assert.equal(conceptEntry(course,first.slug).he,'אנרגיה חופשית של גיבס');
 assert.equal(conceptMatches(t,'84102')[0].slug,'gibbs-energy');
 assert.equal(conceptGlossaryCourse('84102','gibbs-energy'),course);
 assert.equal(conceptGlossaryCourse('84102','bohr-model'),'84102');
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
 assert.throws(()=>stageConceptRefs(course,null,{T:doc(normal('אנטרופיה',{style:'Heading',layout:'equation',conceptRefs:[]}))}),/eligible/);
});
test('only theory prose and actual revealed-solution prose are eligible',()=>{
 assert.deepEqual(conceptTextFields('quiz',{prompt:'Entropy'}),[]);
 for(const p of [{layout:'equation'},{table:{}},{definition:{}},{runs:[]}])assert.deepEqual(conceptTextFields('theory',normal('Entropy',p)),[]);
 assert.deepEqual(conceptTextFields('worked',{title:'Entropy',content:['Entropy','Enthalpy']}),[{field:'content[1]',text:'Enthalpy'}]);
 assert.deepEqual(conceptTextFields('worked',{content:['prompt','fallback'],recitationSolution:[{type:'formula',text:'Entropy'},{type:'text',text:'Enthalpy'}]}),[{field:'recitationSolution[1].text',text:'Enthalpy'}]);
 assert.deepEqual(conceptTextFields('worked',{content:['prompt','fallback'],solutionBlocks:[{math:'Entropy'},{text:'Enthalpy'}]}),[{field:'solutionBlocks[1].text',text:'Enthalpy'}]);
 for(const style of ['Heading','Figure'])assert.deepEqual(conceptTextFields('theory',normal('Entropy',{style})),[{field:'text',text:'Entropy'}]);
});
test('concept review digest pins bytes and spans rather than just block id',()=>{
 const entry={topic:'T',array:'theory',index:0,status:'source-changed'};
 const digest=text=>{const correctedFiles={T:doc(normal(text))};const conceptAudit=stageConceptRefs(course,null,correctedFiles);return bindConceptReview({entries:[{...entry}]},{correctedFiles,conceptAudit}).entries[0].conceptReview};
 assert.match(digest('אנטרופיה'),/^[0-9a-f]{64}$/);
 assert.notEqual(digest('אנטרופיה'),digest('האנטרופיה'));
});
test('the three shared concepts cover all reviewed topic IDs without changing lesson data',()=>{
 const seen={};
 for(const c of assembleCatalogue(readDocuments()).courses)for(const t of c.topics){
  const plan=planTopicConcepts(c.id,t.content,t.id);
  const counts=['theory','worked'].map(array=>t.content[array].reduce((sum,block,i)=>sum+conceptTextFields(array,block).flatMap(({text})=>conceptPillMatches(text,c.id,plan[array][i],t.id)).length,0));
  if(counts.some(Boolean))seen[c.id+'/'+t.id]=counts;
 }
 assert.deepEqual(seen,{
  '84101/G10':[1,0],'84101/G11':[1,1],'84101/G12':[9,2],'84101/G13':[6,1],'84101/G14':[5,0],
  'nano/N3':[2,2],'solid-state/SS2':[3,0],
  'general-chemistry-2/E2':[1,0],'general-chemistry-2/E3':[2,0],'general-chemistry-2/E8':[10,5],'general-chemistry-2/E9':[33,14],
 });
});

test('every eligible mention renders, including mixed Hebrew/English repeats; opt-out still wins',()=>{
 assert.deepEqual(conceptPillMatches('האנטרופיה, Entropy, אנטרופיה, אנתלפיה',course,['entropy','enthalpy']).map(m=>m.form),['האנטרופיה','Entropy','אנטרופיה','אנתלפיה']);
 const {content}=doc(normal('Entropy and enthalpy',{conceptRefs:['enthalpy']}),normal('entropy',{conceptRefs:[]}));
 assert.deepEqual(planTopicConcepts(course,content,'E9').theory,[['entropy','enthalpy'],[]]);
});

test('other kinds of entropy and free energy, Gibbs-Thomson, URLs and math stay plain',()=>{
 const hits=(text,course,topic)=>conceptMatches(text,course,{topic}).map(m=>m.form);
 assert.deepEqual(hits(String.raw`Entropy = 0; Gibbs–Thomson; Shannon entropy; אנטרופיית מידע; cross-entropy; ΔS; \( Enthalpy \); <code>entropy</code>; https://example.test/Gibbs-free-energy; entropy of mixing.`,course,'E9'),['entropy']);
 assert.deepEqual(hits('Helmholtz free energy; free energy of the reaction; אנרגיה חופשית של הלמהולץ; האנרגיה החופשית של גיבס',course,'E9'),['free energy','האנרגיה החופשית של גיבס']);
 assert.deepEqual(hits('Gibbs–Thomson; שינוי באנרגיה החופשית; Gibbs energy','84101','G11'),['Gibbs energy']);
});
