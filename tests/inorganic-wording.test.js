import test from 'node:test';
import assert from 'node:assert/strict';
import catalogue from '#catalogue';
import {scanRepo} from '../scripts/course-refs.mjs';
import {inorganicWording,readField} from './inorganic-wording-fixture.js';

const course=catalogue.courses.find(c=>c.id==='84102');
const definite=new Set(scanRepo(new URL('../',import.meta.url).pathname)
 .filter(h=>h.course==='84102'&&h.tier==='definite').map(h=>h.file+h.path));

test('approved Inorganic wording is present at every exact topic field and no longer flags there',()=>{
 assert.equal(Object.keys(inorganicWording).length,14,'reviewed topics');
 assert.equal(Object.values(inorganicWording).reduce((n,entry)=>n+entry.fields.length,0),27,'reviewed fields');
 for(const [id,entry] of Object.entries(inorganicWording)){
  const topic=course.topics.find(t=>t.id===id);
  assert.equal(topic?.title,entry.title,id);
  for(const {path,before,after} of entry.fields){
   const scanPath=path.map(k=>typeof k==='number'?`[${k}]`:'.'+k).join('');
   const where=`src/content/84102/topics/${id}.json${scanPath}`;
   assert.notEqual(before,after,where);
   assert.equal(readField(topic,path),after,where);
   assert.ok(!definite.has(where),where);
  }
 }
});
