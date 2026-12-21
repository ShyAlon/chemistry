import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import fixture from './fixtures/orbital-guide-additions.json' with {type:'json'};
import eleven from './fixtures/inorganic-eleven-worked.json' with {type:'json'};
const digest=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
// Pin the new additive layer before removing it from copies used by older
// historical tests. Every pre-existing field still has to match its old hash.
export function revertOrbitalGuide(topic){
 if(topic.id==='P17'){
  const worked=topic.content.worked;
  assert.equal(worked.length,10+eleven.length,'P17 append-only Inorganic 11');
  for(const {index,title,sha256} of eleven){const w=worked[index];assert.equal(w.title,title);assert.equal(digest(w),sha256,'P17 Inorganic 11 '+index);}
  worked.splice(10);
 }
 const pin=fixture[topic.id];if(!pin)return;
 for(const [a,{length,additions}] of Object.entries(pin.arrays)){
  assert.equal(topic.content[a].length,length+additions.length,topic.id+'/'+a);
  for(const {i,key,sha256} of additions){const b=topic.content[a][i];assert.equal(b.id||b.title,key);assert.equal(digest(b),sha256,topic.id+'/'+a+'/'+key);}
  topic.content[a].splice(length);
 }
 assert.equal(digest(topic),pin.baseSha256,topic.id+': pre-expansion content changed');
}
