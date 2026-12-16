import assert from 'node:assert/strict';
import {readdirSync,readFileSync} from 'node:fs';
import test from 'node:test';
import {theoryAnchor,topicSections} from '../src/topic-sidebar-sections.js';

test('topic drawer groups preserve authored labels and destination order',()=>{
 const topic={theory:[{style:'Normal',text:'Intro'},{style:'Heading',text:'HF'},
  {style:'Normal',text:'Details'},{style:'Heading 2',text:'σ and π'}],worked:[{title:'First worked example'},{}],quiz:[{}]};
 const [theory,worked,quiz,formulas]=topicSections(topic,true);
 assert.deepEqual(theory.rows,[{id:'topic-theory-start',label:'תחילת התיאוריה'},{id:theoryAnchor(1),label:'HF'},{id:theoryAnchor(3),label:'σ and π'}]);
 assert.deepEqual(worked.rows,[{id:'worked-1',label:'First worked example'},{id:'worked-2',label:'תרגיל 2'}]);
 assert.equal(quiz.rows[0].id,'topic-quiz-start');
 assert.equal(formulas.rows[0].id,'topic-formulas-start');
 assert.deepEqual(topicSections({},false),[]);
});

test('every shipped topic has a nonempty sidebar with unique destinations',()=>{
 const content=new URL('../src/content/',import.meta.url);let tested=0;
 for(const path of readdirSync(content,{recursive:true}).filter(path=>/\/topics\/[^/]+\.json$/.test(path))){
  const topic=JSON.parse(readFileSync(new URL(path,content),'utf8')).content;
  const rows=topicSections(topic,false).flatMap(group=>group.rows);
  assert.ok(rows.some(row=>row.id.startsWith('topic-theory-')),path);
  assert.equal(new Set(rows.map(row=>row.id)).size,rows.length,path);
  assert.equal(rows.filter(row=>row.id.startsWith('worked-')).length,topic.worked.length,path);
  assert.ok(rows.every(row=>row.label.trim()),path);tested++;
 }
 assert.ok(tested>=88,'covers the current catalogue');
});
