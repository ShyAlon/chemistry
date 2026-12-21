import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import fixture from './fixtures/orbital-guide-additions.json' with {type:'json'};
import eleven from './fixtures/inorganic-eleven-worked.json' with {type:'json'};
const digest=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
// Pin the new additive layer before removing it from copies used by older
// historical tests. Every pre-existing field still has to match its old hash.
// Check the separately reviewed original-practice tail before stripping it.
const originalPractice={"P14":[11,"83faa7db3585e9521c45f69c83845e9afaf9c5cd2a5f6d20c2a1cab87d711f7a"],"P15":[16,"97e7ca5a81d8500485026461be78ab3d9d0d7adfe3e2c18a72eeed115dfc24e5"]};
export function revertOrbitalGuide(topic){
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
