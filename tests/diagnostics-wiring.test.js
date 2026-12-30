import test from 'node:test';import assert from 'node:assert/strict';
import {diagnostics,logKey} from '../src/diagnostics/save-log.js';
import {createProgressStore} from '../src/progress-store.js';
import {buildManifest,recordId,apply} from '../src/progress-model.js';
// The unit tests drive the store callback directly; this drives the app wiring -
// attach the account, hand the store the shared callback, read what the dialog
// would read - because that is where a broken log actually loses everything.
class Storage{data=new Map();getItem(k){return this.data.get(k)||null}setItem(k,v){this.data.set(k,String(v))}removeItem(k){this.data.delete(k)}}
const courses=[{id:'84102',topics:[{id:'P18',quiz:[{id:1,type:'mcq'}]}]}];
const manifest=buildManifest('wired-user',courses,[]),key=recordId('wired-user','84102','P18');
const value={correct:true,kind:'mcq',at:'2026-12-30T09:00:00.000Z'};
const settle=async()=>{for(let i=0;i<10;i++)await new Promise(r=>setTimeout(r,0))};

test('the app wiring carries store events into the persisted log',async()=>{
 const storage=new Storage(),server={};let deny=true;
 diagnostics.attach({uid:'wired-user',storage,build:'9.9.9',session:'tab-1'});
 const gateway={async load(){return structuredClone(server)},async commit(o,m){if(deny)throw Object.assign(Error('denied'),{code:'permission-denied'});server[o.record]=apply(server[o.record],o,m)},async reset(){}};
 const store=createProgressStore({uid:'wired-user',storage:new Storage(),gateway,manifest,log:diagnostics.log});
 await store.start();
 store.enqueue(key,'1',value);await settle();
 const entries=diagnostics.entries();
 assert.ok(entries.some(entry=>entry.o==='queued'),'the queued answer reached the log through the wiring');
 assert.ok(entries.some(entry=>entry.o==='denied'&&entry.c==='permission-denied'),'the refusal reached the log');
 const persisted=JSON.parse(storage.getItem(logKey('wired-user')));
 assert.ok(persisted&&persisted.e.length>=2,'and it was written under this account key');
 const text=diagnostics.text({phase:'attention',pending:1,blocked:1});
 assert.match(text,/account: wired-user/);assert.match(text,/build: 9\.9\.9/);assert.match(text,/session: tab-1/);
 assert.match(text,/state: attention pending=1 blocked=1/);
 deny=false;await store.retry();await settle();
 assert.ok(diagnostics.entries().some(entry=>entry.o==='saved'),'the accepted retry reached the log too');
 store.close();
});

test('an attached account is named even before anything is saved',()=>{
 const storage=new Storage();
 diagnostics.attach({uid:'quiet-user',storage,build:'1.0.0',session:'tab-2'});
 const text=diagnostics.text({phase:'saved'});
 assert.match(text,/account: quiet-user/);
 assert.match(text,/entries: 0/);
 assert.equal(storage.getItem(logKey('quiet-user')),null,'reading the log does not write one');
});
