import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import fixture from './fixtures/orbital-guide-additions.json' with {type:'json'};
import eleven from './fixtures/inorganic-eleven-worked.json' with {type:'json'};
import recap2 from './fixtures/inorganic-recap2-additions.json' with {type:'json'};
const digest=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
// Pin the new additive layer before removing it from copies used by older
// historical tests. Every pre-existing field still has to match its old hash.
// Check the separately reviewed original-practice tail before stripping it.
const originalPractice={"P14":[11,"83faa7db3585e9521c45f69c83845e9afaf9c5cd2a5f6d20c2a1cab87d711f7a"],"P15":[16,"97e7ca5a81d8500485026461be78ab3d9d0d7adfe3e2c18a72eeed115dfc24e5"]};
export function revertOrbitalGuide(topic){
 // Recap lesson 2 (29 December 2026) added mid-lesson theory blocks and quiz questions to
 // P13/P15/P17. Pin each one by id and digest here, then drop it before the older
 // index-based fixtures below so every historical hash still proves the earlier bytes.
 const recap=recap2[topic.id];
 if(recap&&recap.provenance){
  const {path,before,after}=recap.provenance;
  const holder=path.slice(0,-1).reduce((v,k)=>v[k],topic),key=path.at(-1);
  assert.equal(holder[key],after,topic.id+': recap lesson 2 source reference changed');
  holder[key]=before;
 }
 if(recap)for(const [key,rows] of Object.entries(recap)){
  if(key==='provenance')continue;
  for(const {id,sha256} of rows){
   const at=topic.content[key].findIndex(b=>b.id===id);
   assert.ok(at>=0,topic.id+'/'+key+'/'+id+': recap lesson 2 addition missing');
   assert.equal(digest(topic.content[key][at]),sha256,topic.id+'/'+key+'/'+id+': recap lesson 2 addition changed');
   topic.content[key].splice(at,1);
  }
 }
 if(topic.id==='P17'){
  const worked=topic.content.worked;
  assert.equal(worked.length,10+eleven.length,'P17 append-only Inorganic 11');
  for(const {index,title,sha256} of eleven){const w=worked[index];assert.equal(w.title,title);assert.equal(digest(w),sha256,'P17 Inorganic 11 '+index);}
  worked.splice(10);
 }
 const original=originalPractice[topic.id];
 if(original){
  const [number,hash]=original;
  assert.equal(topic.content.worked.length,number,topic.id+': original practice must be appended');
  assert.equal(digest(topic.content.worked.at(-1)),hash,topic.id+': original practice changed');
  topic.content.worked.pop();
 }
 const pin=fixture[topic.id];if(!pin)return;
 for(const [a,{length,additions}] of Object.entries(pin.arrays)){
  assert.equal(topic.content[a].length,length+additions.length,topic.id+'/'+a);
  for(const {i,key,sha256} of additions){const b=topic.content[a][i];assert.equal(b.id||b.title,key);assert.equal(digest(b),sha256,topic.id+'/'+a+'/'+key);}
  topic.content[a].splice(length);
 }
 assert.equal(digest(topic),pin.baseSha256,topic.id+': pre-expansion content changed');
}
