import test from 'node:test';
import assert from 'node:assert/strict';
import {guide as inorganic} from '../src/inorganic-quiz-prep.js';
import {guide as solid} from '../src/solid-state-quiz2.js';
import {prepTermMatches} from '../src/inorganic-prep-terms.js';
import {conceptMatches,conceptPillMatches} from '../src/concept-terms.js';
import {guideConceptField} from '../src/guide-concept-prose.js';
import {checkConceptCoverage,guideConceptFields} from '../scripts/concept-coverage.mjs';

test('the unchanged guide opening resolves the intended glossary entries in order',()=>{
 assert.deepEqual(prepTermMatches(inorganic.scope).map(({slug})=>slug),['atomic-radius','orbital','hybridization','enthalpy','entropy']);
});
test('adhesive Hebrew prefixes are reviewed per written form, not stripped from everything',()=>{
 const course='synthetic',data={[course]:[
  {slug:'concept',he:'מונח',pillForms:['מונחים'],pillHebrewPrefixes:{מונחים:['ל','ול']}},
  {slug:'other',he:'למונחים',pillExcludedForms:['למונחים']},
  {slug:'one-letter',he:'ק'},
 ]};
 const forms=text=>conceptMatches(text,course,{data}).map(m=>m.form);
 assert.deepEqual(forms('מונח מונחים למונחים ולמונחים למונח במונחים ק ולק'),['מונח','מונחים','למונחים','ולמונחים']);
 assert.deepEqual(forms('ולמונחים=1 [ולמונחים](https://example.test) $ולמונחים$'),[]);
 const conflict=structuredClone(data);
 delete conflict[course][1].pillExcludedForms;
 assert.deepEqual(conceptMatches('למונחים',course,{data:conflict})[0].ambiguous,['concept','other']);
 const invalid=structuredClone(data);invalid[course][0].pillHebrewPrefixes={מונחות:['ל']};
 assert.throws(()=>conceptMatches('מונח',course,{data:invalid}),/Invalid Hebrew pill base/);
});
test('coverage reports a missed occurrence even if another pill rendered, and honors a block opt-out',()=>{
 const course='general-chemistry-2';
 const text='Entropy and entropy';
 const fields=[{field:'text',text}];
 const rendered=(_,source)=>conceptPillMatches(source,course,['entropy']).slice(0,1);
 const status=checkConceptCoverage(fields,{course,rendered});
 assert.deepEqual(status.errors,[{code:'known-term-left-plain',field:'text',form:'entropy',slug:'entropy',start:12}]);
 assert.deepEqual(checkConceptCoverage(fields,{course,rendered,refs:[]}).errors,[]);
 const absent=checkConceptCoverage(fields,{course,refs:['enthalpy']});
 assert.deepEqual(absent.errors,[{code:'declared-term-left-plain',slug:'enthalpy',form:text}]);
});
test('unreviewed Hebrew prefixes make a review lead, not a pill or false block',()=>{
 const course='synthetic',data={[course]:[{slug:'term',he:'מונח',pillHebrewPrefixes:{מונח:['ל']}}]};
 const status=checkConceptCoverage([{field:'text',text:'במונח; [במונח](https://example.test)'}],{course,data});
 assert.deepEqual(status,{errors:[],review:[{code:'unreviewed-prefix',field:'text',form:'במונח',slug:'term',start:0}]});
 assert.deepEqual(conceptMatches('במונח',course,{data}),[]);
});
test('guide eligibility is placement-specific even for identical text',()=>{
 const text=inorganic.chapters.entropy.motivation;
 assert.ok(prepTermMatches(text).length>0);
 assert.deepEqual(guideConceptField('chapter-summary',text),{text});
 assert.equal(guideConceptField('linked-summary',text),null);
 assert.equal(guideConceptField('prompt',{style:'Normal',text}),null);
 const feedback=guideConceptFields('inorganic',inorganic).filter(f=>f.key.startsWith('overlap/cases/'));
 assert.equal(feedback.length,9);
 assert.ok(feedback.some(f=>prepTermMatches(f.text).length));
 assert.deepEqual(guideConceptField('feedback',{text,conceptRefs:['entropy']}),{text,refs:['entropy']});
 for(const block of [{style:'Heading',text},{style:'Figure',text},{style:'Normal',text,table:{}},{style:'Normal',text,layout:'equation'}])assert.equal(guideConceptField('theory',block),null);
 for(const [kind,doc] of [['inorganic',inorganic],['solid-state',solid]]){
  const fields=guideConceptFields(kind,doc);
  assert.equal(fields[0].key,'intro');
  assert.ok(fields.some(({key})=>key.startsWith('practice/')));
  assert.ok(fields.some(({key})=>key.startsWith('recall/')));
  assert.equal(new Set(fields.map(({key})=>key)).size,fields.length);
 }
});
