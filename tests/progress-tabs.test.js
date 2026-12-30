import test from 'node:test';import assert from 'node:assert/strict';
import {createProgressStore,progressPrefix} from '../src/progress-store.js';
import {buildManifest,recordId,apply} from '../src/progress-model.js';
// Two tabs of one browser share one cache. A tab that syncs must not erase work
// another tab has queued but not yet committed, and each tab must pick up what
// the other wrote.
const courses=[{id:'84102',topics:[{id:'P18',quiz:[{id:1,type:'mcq'},{id:2,type:'mcq'}]}]}];
const manifest=buildManifest('u',courses,[]),key=recordId('u','84102','P18');
const value=(correct,at='2026-12-30T09:00:00.000Z')=>({correct,kind:'mcq',at});
class Storage{data=new Map();getItem(k){return this.data.get(k)||null}setItem(k,v){this.data.set(k,String(v))}}
const settle=async()=>{for(let i=0;i<10;i++)await new Promise(r=>setTimeout(r,0))};
const stored=storage=>JSON.parse(storage.getItem(progressPrefix('u')+'cache')||'null');
function fixture(storage,server={}){const gateway={async load(){return structuredClone(server)},async commit(o,m){server[o.record]=apply(server[o.record],o,m)},async reset(){}};return {gateway,server};}

test('a second tab cannot erase an answer the first tab queued offline',async()=>{
 const storage=new Storage(),shared={},a=fixture(storage,shared),b=fixture(storage,shared);
 const tabA=createProgressStore({uid:'u',storage,gateway:a.gateway,manifest,online:()=>false});
 const tabB=createProgressStore({uid:'u',storage,gateway:b.gateway,manifest});
 await tabA.start();await tabB.start();await settle();
 tabA.enqueue(key,'1',value(true));await settle();
 assert.equal(Object.keys(stored(storage).pending).length,1,'tab A queued it on the device');
 await tabB.sync();await settle();
 assert.equal(shared[key]?.answers?.['1']?.correct,true,'tab B committed the answer it never queued');
 assert.deepEqual(Object.keys(stored(storage).pending),[],'and the queue is empty afterwards');
 tabA.close();tabB.close();
});

test('a storage event makes the other tab show and then send the answer',async()=>{
 const storage=new Storage(),shared={},a=fixture(storage,shared),b=fixture(storage,shared);
 let onlineB=false;
 const tabA=createProgressStore({uid:'u',storage,gateway:a.gateway,manifest,online:()=>false});
 const tabB=createProgressStore({uid:'u',storage,gateway:b.gateway,manifest,online:()=>onlineB});
 await tabA.start();await tabB.start();await settle();
 tabA.enqueue(key,'2',value(false));await settle();
 assert.equal(tabB.snapshot().progress['84102']?.P18?.answers?.['2'],undefined,'tab B has not seen it yet');
 tabB.storageChanged();await settle();
 assert.equal(tabB.snapshot().progress['84102'].P18.answers['2'].correct,false,'tab B picked it up from the cache');
 onlineB=true;await tabB.sync();await settle();
 assert.equal(shared[key]?.answers?.['2']?.correct,false,'and committed it');
 assert.deepEqual(Object.keys(stored(storage).pending),[]);
 tabA.close();tabB.close();
});

test('merging two acknowledged copies keeps the newest answer per question',async()=>{
 const storage=new Storage(),shared={},a=fixture(storage,shared),b=fixture(storage,shared);
 const tabA=createProgressStore({uid:'u',storage,gateway:a.gateway,manifest});
 const tabB=createProgressStore({uid:'u',storage,gateway:b.gateway,manifest});
 await tabA.start();await tabB.start();await settle();
 tabA.enqueue(key,'1',value(true,'2026-12-30T09:00:00.000Z'));await settle();
 tabB.enqueue(key,'1',value(false,'2026-12-30T09:05:00.000Z'));await settle();
 await tabA.sync();await tabB.sync();await settle();
 assert.equal(shared[key].answers['1'].correct,false,'the later answer wins');
 const cache=stored(storage);
 assert.equal(cache.records[key].answers['1'].correct,false,'and the merged cache agrees');
 assert.equal(tabA.snapshot().progress['84102'].P18.answers['1'].correct,false);
 tabA.close();tabB.close();
});

test('a queued answer from one tab survives the other tab clearing nothing',async()=>{
 const storage=new Storage(),shared={},a=fixture(storage,shared),b=fixture(storage,shared);
 const tabA=createProgressStore({uid:'u',storage,gateway:a.gateway,manifest,online:()=>false});
 const tabB=createProgressStore({uid:'u',storage,gateway:b.gateway,manifest,online:()=>false});
 await tabA.start();await tabB.start();await settle();
 tabA.enqueue(key,'1',value(true));await settle();
 tabB.enqueue(key,'2',value(true));await settle();
 const cache=stored(storage);
 assert.deepEqual(Object.keys(cache.pending).sort(),[key+'/1',key+'/2'].sort(),'both tabs keep both answers');
 assert.equal(tabB.snapshot().pending,2);
 tabA.close();tabB.close();
});
