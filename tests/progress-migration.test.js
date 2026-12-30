import test from 'node:test';import assert from 'node:assert/strict';
import {createProgressStore,progressPrefix} from '../src/progress-store.js';
import {buildManifest,recordId,legacyRecordId,apply} from '../src/progress-model.js';
// A device that was blocked before the quiz catalogue was removed still holds
// queued answers under the old `course~topic` ids. They must reach the account
// under the new key without the student doing anything.
const courses=[{id:'84102',topics:[{id:'P18',quiz:[{id:1,type:'mcq'},{id:2,type:'mcq'}]}]}];
const manifest=buildManifest('u',courses,[]),key=recordId('u','84102','P18'),legacy=legacyRecordId('84102','P18');
const value=correct=>({correct,kind:'mcq',at:'2026-12-30T09:00:00.000Z'});
class Storage{data=new Map();getItem(k){return this.data.get(k)||null}setItem(k,v){this.data.set(k,String(v))}}
const settle=async()=>{for(let i=0;i<10;i++)await new Promise(r=>setTimeout(r,0))};
function fixture(storage){const server={};const gateway={async load(){return structuredClone(server)},async commit(o,m){server[o.record]=apply(server[o.record],o,m)},async reset(){}};return {store:createProgressStore({uid:'u',storage,gateway,manifest}),server};}

test('a queued answer from the old scheme commits under the new key',async()=>{
 const storage=new Storage();
 // The account already holds this topic under the old document id; the device
 // still has an answer queued under the same old id.
 const server={[key]:{schema:1,course:'84102',topic:'P18',kind:'topic',answers:{'1':value(true)}}};
 storage.setItem(progressPrefix('u')+'cache',JSON.stringify({schema:1,uid:'u',
  records:{[legacy]:{schema:1,course:'84102',topic:'P18',kind:'topic',answers:{'1':value(true)}}},
  pending:{[legacy+'/2']:{id:'op-1',record:legacy,item:'2',value:value(false)}}}));
 const gateway={async load(){return structuredClone(server)},async commit(o,m){server[o.record]=apply(server[o.record],o,m)},async reset(){}};
 const store=createProgressStore({uid:'u',storage,gateway,manifest});
 await store.start();await settle();
 assert.equal(server[key].answers['2'].correct,false,'the queued answer reached the account under the new key');
 assert.equal(store.snapshot().progress['84102'].P18.answers['1'].correct,true,'the earlier answer is still there');
 assert.equal(store.snapshot().progress['84102'].P18.answers['2'].correct,false);
 assert.equal(store.snapshot().pending,0);
 const cache=JSON.parse(storage.getItem(progressPrefix('u')+'cache'));
 assert.ok(Object.hasOwn(cache.records,key),'the cache is rewritten under the new key');
 assert.ok(!Object.hasOwn(cache.records,legacy));
 assert.deepEqual(Object.keys(cache.pending),[]);
 store.close();
});

test('offline, a device keeps showing and holding its old-scheme answers',async()=>{
 const storage=new Storage();
 storage.setItem(progressPrefix('u')+'cache',JSON.stringify({schema:1,uid:'u',
  records:{[legacy]:{schema:1,course:'84102',topic:'P18',kind:'topic',answers:{'1':value(true)}}},
  pending:{[legacy+'/2']:{id:'op-1',record:legacy,item:'2',value:value(false)}}}));
 const store=createProgressStore({uid:'u',storage,manifest,online:()=>false,gateway:{async load(){throw Error('offline')},async commit(){throw Error('offline')},async reset(){}}});
 await store.start();await settle();
 const snap=store.snapshot();
 assert.equal(snap.phase,'device');
 assert.equal(snap.progress['84102'].P18.answers['1'].correct,true);
 assert.equal(snap.progress['84102'].P18.answers['2'].correct,false);
 assert.equal(snap.pending,1,'the queued answer is still pending, under the new key');
 const cache=JSON.parse(storage.getItem(progressPrefix('u')+'cache'));
 assert.deepEqual(Object.keys(cache.pending),[key+'/2']);
 store.close();
});

test('a queued answer that the server refuses stays queued under the new key',async()=>{
 const storage=new Storage();
 storage.setItem(progressPrefix('u')+'cache',JSON.stringify({schema:1,uid:'u',records:{},pending:{[legacy+'/1']:{id:'op-2',record:legacy,item:'1',value:value(true)}}}));
 const server={},gateway={async load(){return {}},async commit(){throw Object.assign(Error('denied'),{code:'permission-denied'})},async reset(){}};
 const store=createProgressStore({uid:'u',storage,gateway,manifest});
 await store.start();await settle();
 const snap=store.snapshot();
 assert.equal(snap.pending,1);assert.equal(snap.blocked,1);assert.equal(snap.phase,'attention');
 const cache=JSON.parse(storage.getItem(progressPrefix('u')+'cache'));
 assert.deepEqual(Object.keys(cache.pending),[key+'/1'],'it is re-keyed, not dropped');
 store.close();
});

test('a queued practice result from the old scheme commits under the new key',async()=>{
 const sessions=[{id:'quiz19-session-1',questions:Array.from({length:10},(_,i)=>({id:'p'+(i+1)})),correct:Array(10).fill(0)}];
 const practiceManifest=buildManifest('u',courses,sessions),practiceKey=recordId('u','84102','quiz19-session-1'),practiceLegacy=legacyRecordId('84102','quiz19-session-1');
 const storage=new Storage();
 storage.setItem(progressPrefix('u')+'cache',JSON.stringify({schema:1,uid:'u',records:{},pending:{[practiceLegacy+'/result']:{id:'op-3',record:practiceLegacy,item:'result',value:{choices:Array(10).fill(1),score:6,at:'2026-12-30T09:00:00.000Z',attempts:1}}}}));
 const server={},gateway={async load(){return {}},async commit(o,m){server[o.record]=apply(server[o.record],o,m)},async reset(){}};
 const store=createProgressStore({uid:'u',storage,gateway,manifest:practiceManifest});
 await store.start();await settle();
 assert.equal(server[practiceKey]?.value?.score,6);
 assert.equal(store.snapshot().progress['84102']._practice['quiz19-session-1'].score,6);
 store.close();
});
