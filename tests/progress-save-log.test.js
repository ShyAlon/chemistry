import test from 'node:test';import assert from 'node:assert/strict';
import {createProgressStore,progressPrefix} from '../src/progress-store.js';
import {buildManifest,apply,recordId} from '../src/progress-model.js';
// The store is the one place every save passes through, so its log is the
// centralized one: a refused save must leave a row, not vanish.
const courses=[{id:'84102',topics:[{id:'P18',quiz:[{id:1,type:'mcq'},{id:2,type:'mcq'}]}]}];
const manifest=buildManifest('u',courses,[]),key=recordId('u','84102','P18');
const value=correct=>({correct,kind:'mcq',at:'2026-12-30T09:00:00.000Z'});
class Storage{data=new Map();getItem(k){return this.data.get(k)||null}setItem(k,v){this.data.set(k,String(v))}}
const settle=async()=>{for(let i=0;i<10;i++)await new Promise(r=>setTimeout(r,0))};
function fixture(rule=()=>null){const server={},rows=[];const gateway={async load(){const code=rule({load:true});if(code)throw Object.assign(Error(code),{code});return structuredClone(server)},async commit(o,m){const code=rule(o);if(code)throw Object.assign(Error(code),{code});server[o.record]=apply(server[o.record],o,m)},async reset(){}};
 const store=createProgressStore({uid:'u',storage:new Storage(),gateway,manifest,log:event=>rows.push(event)});return {store,server,rows};}

test('a refused save is logged with its code, and the retry that succeeds is logged too',async()=>{
 let deny=true;const f=fixture(()=>deny?'permission-denied':null);
 await f.store.start();
 f.store.enqueue(key,'1',value(true));await settle();
 const denied=f.rows.find(row=>row.o==='denied');
 assert.ok(denied,'the refused save left a row');
 assert.equal(denied.c,'permission-denied');assert.equal(denied.r,key);assert.equal(denied.q,'1');
 assert.ok(f.rows.some(row=>row.o==='queued'&&row.q==='1'),'the queued attempt is logged first');
 assert.ok(f.rows.some(row=>row.o==='attention'&&row.k==='sync'),'the state change is logged');
 deny=false;await f.store.retry();
 assert.ok(f.rows.some(row=>row.o==='saved'&&row.q==='1'&&Number.isFinite(row.ms)),'the accepted retry is logged with a duration');
 f.store.close();
});

test('a failed load is logged with its reason instead of only changing the label',async()=>{
 const transient=fixture(request=>request.load?'unavailable':null);
 await transient.store.start();await settle();
 assert.equal(transient.store.snapshot().phase,'device','a network failure reads as device-saved');
 assert.equal(transient.rows.find(entry=>entry.k==='load').c,'unavailable');
 const structural=fixture(request=>request.load?'progress/unsupported-size':null);
 await structural.store.start();await settle();
 const row=structural.rows.find(entry=>entry.k==='load');
 assert.ok(row,'the load failure is logged');
 assert.equal(row.o,'error');assert.equal(row.c,'progress/unsupported-size');
 assert.equal(structural.store.snapshot().phase,'attention','a data problem is not reported as a connection problem');
 assert.equal(structural.store.snapshot().error,'progress/unsupported-size');
 transient.store.close();structural.store.close();
});

test('a rejected enqueue is logged instead of vanishing',async()=>{
 const f=fixture();await f.store.start();
 assert.throws(()=>f.store.enqueue(key,'1',{correct:true,kind:'mcq',at:'not a timestamp'}));
 const row=f.rows.find(entry=>entry.k==='enqueue');
 assert.ok(row);assert.equal(row.o,'invalid');assert.equal(row.c,'invalid-value');
 assert.equal(f.store.snapshot().pending,0);
 f.store.close();
});

test('the snapshot names the blocked item so the notice can say which answer',async()=>{
 const f=fixture(()=>'permission-denied');await f.store.start();
 f.store.enqueue(key,'2',value(false));await settle();
 const snapshot=f.store.snapshot();
 assert.equal(snapshot.blocked,1);
 assert.deepEqual(snapshot.blockedItems,[{record:key,question:'2',code:'permission-denied'}]);
 f.store.close();
});

test('storage failures are logged once, not on every write',async()=>{
 const storage=new Storage(),rows=[];
 let writes=0;
 const real=storage.setItem.bind(storage);
 storage.setItem=(k,v)=>{if(k.startsWith(progressPrefix('u'))){writes++;if(writes>1)throw Error('quota')}return real(k,v)};
 const gateway={async load(){return {}},async commit(){},async reset(){}};
 const store=createProgressStore({uid:'u',storage,gateway,manifest,log:event=>rows.push(event)});
 await store.start();
 store.enqueue(key,'1',value(true));await settle();
 store.enqueue(key,'2',value(true));await settle();
 assert.equal(rows.filter(row=>row.k==='storage').length,1);
 store.close();
});
