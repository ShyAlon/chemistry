import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {conceptEntry,conceptRecord,conceptMatches,conceptPillMatches,conceptTextFields,planTopicConcepts} from '../src/concept-terms.js';
import {bindConceptReview,stageConceptRefs} from '../scripts/concept-staging.mjs';

const course='general-chemistry-2';
const hits=(text,data)=>conceptMatches(text,course,{data}).map(({form,slug,ambiguous})=>[form,slug??ambiguous]);
test('concept terms match glossary labels, aliases and reviewed forms, but not markup',()=>{
 const raw='והאנרגיה החופשית של גיבס ΔG, גיבס, האנטרופיה, באנתלפיה; eNtRoPy. GibBs Free Energy. entropy₂ xenthAlpy αenthalpy Entropy=0 entropy² <a href="/">entropy</a> [Entropy](http://example.test) `entropy` $Gibbs free energy$';
 assert.deepEqual(hits(raw),[['והאנרגיה החופשית של גיבס','gibbs-energy'],['ΔG','gibbs-energy'],['האנטרופיה','entropy'],['באנתלפיה','enthalpy'],['eNtRoPy','entropy'],['GibBs Free Energy','gibbs-energy']]);
 const t='האנרגיה החופשית של גיבס (ΔG)';
 const first=conceptMatches(t,course)[0];
 assert.equal(t.slice(first.start,first.end),first.form);
 assert.equal(conceptEntry(course,first.slug).he,'אנרגיה חופשית של גיבס');
 assert.equal(conceptMatches(t,'84102')[0].slug,'gibbs-energy');
 assert.equal(conceptRecord('84102','gibbs-energy').course,course);
 assert.equal(conceptRecord('84102','bohr-model').course,'84102');
});
test('single-letter aliases stay plain even when an explicit concept is enabled',()=>{
 const text='Heat (q); quotient Q; K and k; מנת התגובה; Reaction Quotient';
 assert.deepEqual(conceptMatches(text,course).map(({form,slug})=>[form,slug]),[
  ['מנת התגובה','reaction-quotient'],['Reaction Quotient','reaction-quotient']
 ]);
 assert.deepEqual(conceptPillMatches('Heat (q); Q',course,['reaction-quotient'],'E8'),[]);
 assert.deepEqual(conceptPillMatches('Kelvin K; k', '84101',['boltzmann-constant'],'G10'),[]);
 const data={[course]:[{slug:'unicode',he:'א',en:'Joined word',aliases:['A','α','é','e\u0301'],pillForms:['ΔG']}]};
 assert.deepEqual(hits('א; A; α; é; e\u0301; Joined word; ΔG',data),[['Joined word','unicode'],['ΔG','unicode']]);
});
test('Hebrew מול stays plain while the mole entry and written English form remain',()=>{
 const text='אינטנסיבי מול אקסטנסיבי; מול אחד; one mole';
 assert.deepEqual(conceptMatches(text,'84101').map(({form,slug})=>[form,slug]),[['mole','mole']]);
 assert.equal(conceptEntry('84101','mole').he,'מול');
 assert.equal(conceptEntry('84101','mole').en,'Mole');
});
test('Nuclear E9 names alpha alongside beta and gamma without wrapping a lone Greek letter',()=>{
 const {content}=JSON.parse(readFileSync(new URL('../src/content/nuclear/topics/E9.json',import.meta.url),'utf8'));
 const i=content.theory.findIndex(b=>b.text?.includes('אלפא, בטא, גמא'));
 assert.ok(i>=0,'shielding paragraph exists');
 const {text}=content.theory[i],plan=planTopicConcepts('nuclear',content,'E9');
 assert.deepEqual(conceptPillMatches(text,'nuclear',plan.theory[i],'E9').map(({slug})=>slug),['alpha','beta','gamma','alpha','beta','gamma']);
 assert.deepEqual(conceptMatches('α; אלפא','nuclear').map(({form,slug})=>[form,slug]),[['אלפא','alpha']]);
 assert.deepEqual(conceptMatches('אלפא','84101'),[],'the alias stays in its own course');
});
test('concept matching does not split standard-state notation',()=>{
 assert.deepEqual(hits('ΔS°; ΔH°_rxn; ΔG°f; Enthalpy; ΔG'),[['Enthalpy','enthalpy'],['ΔG','gibbs-energy']]);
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
 for(const style of ['Heading','Figure'])assert.deepEqual(conceptTextFields('theory',normal('Entropy',{style})),[]);
});
test('concept review digest pins bytes and spans rather than just block id',()=>{
 const entry={topic:'T',array:'theory',index:0,status:'source-changed'};
 const digest=text=>{const correctedFiles={T:doc(normal(text))};const conceptAudit=stageConceptRefs(course,null,correctedFiles);return bindConceptReview({entries:[{...entry}]},{correctedFiles,conceptAudit}).entries[0].conceptReview};
 assert.match(digest('אנטרופיה'),/^[0-9a-f]{64}$/);
 assert.notEqual(digest('אנטרופיה'),digest('האנטרופיה'));
});
test('every eligible glossary label and alias is enabled without per-entry or per-block opt-in',()=>{
 const data={[course]:[{slug:'term',he:'מונח',en:'Glossary Term',aliases:['synonym'],pillForms:['reviewed form'],def:'definition'}]};
 const content={theory:[normal('מונח; Glossary Term; synonym; reviewed form')],worked:[]};
 const plan=planTopicConcepts(course,content,'T',data);
 assert.deepEqual(plan.theory,[['term']]);
 assert.deepEqual(conceptMatches(content.theory[0].text,course,{data}).map(({form,slug})=>[form,slug]),[
  ['מונח','term'],['Glossary Term','term'],['synonym','term'],['reviewed form','term']
 ]);
});

test('automatic concepts cover eligible lesson text without changing lesson data',()=>{
 const {content}=doc(normal('אנטרופיה and Buffer'),normal('אנטרופיה',{conceptRefs:[]}));
 const plan=planTopicConcepts(course,content,'E9');
 assert.deepEqual(plan.theory,[['entropy','buffer'],[]]);
});

test('every eligible mention renders, including mixed Hebrew/English repeats; opt-out still wins',()=>{
 assert.deepEqual(conceptPillMatches('האנטרופיה, Entropy, אנטרופיה, אנתלפיה',course,['entropy','enthalpy']).map(m=>m.form),['האנטרופיה','Entropy','אנטרופיה','אנתלפיה']);
 const {content}=doc(normal('Entropy and enthalpy',{conceptRefs:['enthalpy']}),normal('entropy',{conceptRefs:[]}));
 assert.deepEqual(planTopicConcepts(course,content,'E9').theory,[['entropy','enthalpy'],[]]);
});

test('other kinds of entropy and free energy, Gibbs-Thomson, URLs and math stay plain',()=>{
 const hits=(text,course,topic)=>conceptMatches(text,course,{topic}).map(m=>m.form);
 assert.deepEqual(hits(String.raw`Entropy = 0; Gibbs–Thomson; Shannon entropy; אנטרופיית מידע; cross-entropy; ΔS; \( Enthalpy \); <code>entropy</code>; https://example.test/Gibbs-free-energy; entropy of mixing.`,course,'E9'),['ΔS','entropy']);
 assert.deepEqual(hits('Helmholtz free energy; free energy of the reaction; אנרגיה חופשית של הלמהולץ; האנרגיה החופשית של גיבס',course,'E9'),['free energy','האנרגיה החופשית של גיבס']);
 assert.deepEqual(hits('Gibbs–Thomson; שינוי באנרגיה החופשית; Gibbs energy','84101','G11'),['Gibbs energy']);
});


test('automatic scope is glossary-owned; sharing is explicit and local ownership wins',()=>{
 const local={slug:'local',pillAuto:true,pillForms:['Local only']};
 const shared={slug:'shared',pillAuto:true,pillShared:true,pillForms:['Shared phrase']};
 const manual={slug:'manual',pillForms:['Manual phrase']};
 const shadow={slug:'shared',pillForms:['Local meaning']};
 const data={alice:[local,shared,manual],bob:[],carol:[shadow],dave:[{...shared}]};
 const {content}=doc(normal('Local only; Shared phrase; Manual phrase; Local meaning'),normal('Manual phrase',{conceptRefs:['manual']}));
 assert.deepEqual(planTopicConcepts('alice',content,'T',data).theory,[['local','shared','manual'],['manual']]);
 assert.deepEqual(planTopicConcepts('bob',content,'T',{alice:data.alice,bob:[]}).theory,[['shared'],[]]);
 assert.deepEqual(planTopicConcepts('bob',content,'T',data).theory,[[],[]]);
 assert.deepEqual(conceptMatches('Shared phrase','bob',{data})[0].ambiguous,['shared']);
 assert.equal(conceptRecord('bob','shared',data),null);
 assert.equal(conceptRecord('bob','shared',{alice:data.alice,bob:[]}).course,'alice');
 assert.equal(conceptRecord('carol','shared',data).entry,shadow);
 assert.deepEqual(planTopicConcepts('carol',content,'T',data).theory,[['shared'],[]]);
});

test('Arrhenius keeps course ownership, and bare single-letter symbols stay plain',()=>{
 const raw='Arrhenius equation; משוואת ארניוס; במשוואת ארניוס; ארניוס; Arrhenius; E_a; k';
 assert.deepEqual(conceptPillMatches(raw,course,['arrhenius'],'E11').map(m=>m.form),['Arrhenius equation','משוואת ארניוס','במשוואת ארניוס','Arrhenius']);
 assert.ok(conceptMatches(raw,'84101').some(m=>m.slug==='person-arrhenius'));
 assert.equal(conceptRecord('84101','arrhenius'),null);
 assert.equal(conceptRecord(course,'arrhenius').course,course);
});
