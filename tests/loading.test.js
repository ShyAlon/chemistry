import test from 'node:test';
import assert from 'node:assert/strict';
import catalogue from '#catalogue';
import {summarizeCatalogue} from '../src/catalogue-summary.js';
import {buildManifest} from '../src/progress-model.js';
import {sessions} from '../src/practice-sessions.js';
import {collectDocs} from '../src/search-documents.js';
import {createSearchIndex} from '../src/search-index.js';
import {packSearchIndex,unpackSearchIndex} from '../src/search-index-codec.js';
import {kindOf} from '../scripts/library/scan.mjs';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {catalogueSummary} from '../scripts/catalogue-summary.mjs';

test('navigation summary preserves progress IDs and question types without lesson bodies',()=>{
 const summary=summarizeCatalogue(catalogue);
 const flattened=data=>data.courses.map(c=>({...c,topics:c.topics.map(t=>({...t,...t.content}))}));
 assert.deepEqual(buildManifest(flattened(summary),sessions),buildManifest(flattened(catalogue),sessions));
 assert.ok(JSON.stringify(summary).length<JSON.stringify(catalogue).length/8);
 for(const course of summary.courses)for(const topic of course.topics){
  assert.deepEqual(topic.content.theory,[]);assert.deepEqual(topic.content.worked,[]);
  for(const question of topic.content.quiz)assert.deepEqual(Object.keys(question),['id','type']);
 }
});
test('the compact browser search index restores exactly the Node search index',()=>{
 const original=createSearchIndex(collectDocs());
 const packed=packSearchIndex(original);
 const restored=unpackSearchIndex(JSON.parse(JSON.stringify(packed)));
 assert.deepEqual(restored.docs,original.docs);
 assert.deepEqual(restored.df,original.df);
 assert.deepEqual(restored.vocab,original.vocab);
 assert.equal(restored.avg,original.avg);
 assert.ok(JSON.stringify(packed).length<JSON.stringify({...original,df:[...original.df],vocab:[...original.vocab]}).length);
});
test('standard course folders classify otherwise ambiguous filenames',()=>{
 for(const [folder,kind] of [['Exercises','homework'],['Recitations','recitation'],['Lessons','lecture'],['Exam Prep','exam'],['Papers','paper']])
  assert.equal(kindOf(['Chemistry',folder,'group','document.pdf']),kind,folder);
 assert.equal(kindOf(['Chemistry','Exercises','formula sheet.pdf']),'reference');
 assert.equal(kindOf(['Chemistry','Lessons','Exam Prep','document.pdf']),'exam');
});
test('content edits regenerate search automatically and invalidate both development views',()=>{
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'chem-index-'));
 try{
  fs.mkdirSync(path.join(root,'fixture','topics'),{recursive:true});
  const write=(file,value)=>fs.writeFileSync(path.join(root,file),JSON.stringify(value));
  write('courses.json',{courses:[{id:'fixture',name:'Fixture',topicCatalogue:'fixture/topics.json'}]});
  write('fixture/topics.json',{topics:[{id:'T1',file:'topics/T1.json'}]});
  const topic={id:'T1',name:'Fixture topic',content:{theory:[{style:'Normal',text:'originalword'}],worked:[],quiz:[]}};
  write('fixture/topics/T1.json',topic);
  const plugin=catalogueSummary({root}),context={addWatchFile(){}};
  const read=()=>JSON.parse(plugin.load.call(context,'\0virtual:search-index').slice('export default '.length));
  assert.ok(!read().terms.includes('newcontentword'));
  topic.content.theory.push({style:'Normal',text:'newcontentword'});
  write('fixture/topics/T1.json',topic);
  assert.ok(read().terms.includes('newcontentword'),'the next build includes newly authored content without an index update');
  const invalidated=[],messages=[];
  plugin.handleHotUpdate({file:path.join(root,'fixture/topics/T1.json'),server:{moduleGraph:{getModuleById:id=>id,invalidateModule:id=>invalidated.push(id)},ws:{send:message=>messages.push(message)}}});
  assert.deepEqual(invalidated,['\0virtual:catalogue-summary','\0virtual:search-index']);
  assert.deepEqual(messages,[{type:'full-reload'}]);
 }finally{fs.rmSync(root,{recursive:true,force:true})}
});
