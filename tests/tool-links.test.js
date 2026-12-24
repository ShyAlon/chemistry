import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {TOOL_LINKS,TOPIC_LABELS,toolsForTopic,toolById,toolHref,topicHref} from '../src/tool-links.js';
import {TOOLS} from '../src/tools/vsepr-logic.js';
const topic=(c,t)=>JSON.parse(fs.readFileSync(`src/content/${c}/topics/${t}.json`,'utf8'));
test('registry ids are unique and every app entry is a real tool page',()=>{
 const ids=TOOL_LINKS.map(t=>t.id);assert.equal(new Set(ids).size,ids.length);
 for(const t of TOOL_LINKS.filter(x=>x.kind==='app'))assert.ok(TOOLS.some(x=>x.id===t.id),t.id);
});
test('every app tool has at least one topic, and every figure entry sits in a real lesson block',()=>{
 for(const t of TOOLS)assert.ok(TOOL_LINKS.some(x=>x.id===t.id&&x.topics.length),'no topic for '+t.id);
 for(const t of TOOL_LINKS){assert.ok(t.topics.length,t.id);
  if(t.kind==='figure')for(const {course,topic:id} of t.topics){
   const matches=topic(course,id).content.theory.filter(b=>b.id===t.block);
   assert.equal(matches.length,1,t.id+' needs one exact block');
   assert.equal(matches[0].style,'Figure',t.id+' block style');
   assert.equal(matches[0].figure,t.figure,t.id+' figure');
   assert.equal(toolHref(t),null,t.id+' must not link back to the lesson route');
  }
 }
});
test('every topic target exists and its label matches the topic name',()=>{
 for(const t of TOOL_LINKS)for(const x of t.topics){const k=x.course+'/'+x.topic;assert.equal(TOPIC_LABELS[k],topic(x.course,x.topic).name,k)}
});
test('lookup and hrefs',()=>{
 assert.deepEqual(toolsForTopic('84102','P15').map(t=>t.id),['vsepr','lewis','mo']);
 assert.deepEqual(toolsForTopic('general-chemistry-2','E3').map(t=>t.id),['ab-direction-tool']);
 assert.equal(toolHref(toolById('gas')),'#/tools/gas');
 assert.equal(topicHref({course:'84101',topic:'G9'}),'#course/84101/G9/theory');
 assert.equal(toolsForTopic('84101','G1').length,0);
});
