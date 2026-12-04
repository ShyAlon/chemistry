import test from 'node:test';
import assert from 'node:assert/strict';
import {createCalibrationStore,docId,mergeLatest,prune,syncedKey} from '../src/calibration/sync.js';
import {logKey,loadLog,MAX_ENTRIES} from '../src/calibration/log.js';
const mem=(init={})=>{const m={...init};return {m,getItem:k=>k in m?m[k]:null,setItem:(k,v)=>{m[k]=v}}};
const T=Date.UTC(2026,11,4);
const e=(k,t,ok=1,c=1)=>({k,c,ok,t,q:'',a:'',x:'',g:''});
const fakeGateway=(rows=[],opts={})=>{const db=new Map(rows.map(r=>[docId(r.k),r]));const g={db,saves:[],removes:[],fail:null,down:false,
 load:async()=>{if(g.down)throw Object.assign(Error('offline'),{code:'unavailable'});return [...db.values()]},
 save:async(id,x)=>{if(g.fail&&g.fail(x))throw Object.assign(Error('denied'),{code:'permission-denied'});const cur=db.get(id);if(cur&&cur.t>x.t)throw Object.assign(Error('stale'),{code:'permission-denied'});g.saves.push(id);db.set(id,x)},
 remove:async ids=>{g.removes.push(...ids);for(const i of ids)db.delete(i)}};return g};
const mk=(storage,gateway,o={})=>createCalibrationStore({uid:'u1',storage,gateway,now:()=>T,...o});
test('docId encodes unsafe characters and hashes long keys',()=>{assert.equal(docId('practice:a.b:1'),'practice:a.b:1');assert.match(docId('a/b c'),/^a~2f~b~20~c$/);const long=docId('x'.repeat(200));assert.ok(long.length<=120);assert.notEqual(long,docId('x'.repeat(199)+'y'))});
test('mergeLatest: newer outcome wins per item',()=>{const r=mergeLatest([e('a',5,0)],[e('a',9,1),e('b',1)]);assert.deepEqual(r.map(x=>[x.k,x.t,x.ok]),[['b',1,1],['a',9,1]])});
test('prune drops old items and keeps the newest cap',()=>{const old=e('old',T-91*86400000);const many=Array.from({length:MAX_ENTRIES+5},(_,i)=>e('k'+i,T-1000+i));const p=prune([old,...many],T);assert.equal(p.keep.length,MAX_ENTRIES);assert.ok(p.drop.some(x=>x.k==='old'));assert.ok(p.keep.at(-1).k==='k'+(MAX_ENTRIES+4))});
test('first sync merges existing local entries with the server and pushes only what is newer',async()=>{
 const st=mem({[logKey('u1')]:JSON.stringify({v:1,e:[e('a',T-100,0),e('b',T-50)]})});
 const g=fakeGateway([e('a',T-10,1),e('c',T-20)]);const s=mk(st,g);await s.start();
 const snap=s.snapshot();assert.equal(snap.phase,'synced');assert.deepEqual(snap.entries.map(x=>x.k).sort(),['a','b','c']);
 assert.equal(snap.entries.find(x=>x.k==='a').ok,1,'server newer wins');assert.deepEqual(g.saves,['b'],'only the local-only item is written');
 assert.equal(JSON.parse(st.m[syncedKey('u1')]).m.b,T-50);assert.equal(loadLog(st,'u1',T).length,3)});
test('offline record stays local, then syncs when back online',async()=>{
 const st=mem(),g=fakeGateway();g.down=true;const s=mk(st,g);await s.start();
 s.record([{key:'q1',confident:true,correct:false,prompt:'p',answer:'a',explanation:'x',group:'g'}]);await new Promise(r=>setTimeout(r,5));
 assert.equal(s.snapshot().phase,'device');assert.equal(s.snapshot().pending,1);assert.equal(loadLog(st,'u1',T).length,1);assert.equal(g.saves.length,0);
 g.down=false;await s.sync();assert.equal(s.snapshot().phase,'synced');assert.equal(s.snapshot().pending,0);assert.equal(g.saves.length,1)});
test('a refused item is reported but does not stop the others',async()=>{
 const st=mem({[logKey('u1')]:JSON.stringify({v:1,e:[e('bad',T-5),e('good',T-4)]})}),g=fakeGateway();g.fail=x=>x.k==='bad';
 const s=mk(st,g);await s.start();assert.equal(s.snapshot().phase,'attention');assert.deepEqual(g.saves,['good']);assert.equal(s.snapshot().pending,1);assert.equal(s.snapshot().entries.length,2)});
test('pruned entries are deleted from the server',async()=>{
 const rows=Array.from({length:MAX_ENTRIES+3},(_,i)=>e('k'+i,T-5000+i));const g=fakeGateway(rows);const s=mk(mem(),g);await s.start();
 assert.equal(s.snapshot().entries.length,MAX_ENTRIES);assert.equal(g.removes.length,3);assert.equal(g.db.size,MAX_ENTRIES)});
test('a closed store (account switch) writes nothing further',async()=>{const g=fakeGateway();const s=mk(mem(),g);await s.start();s.close();assert.throws(()=>s.record([]));await s.sync();assert.equal(g.saves.length,0)});
test('same item answered on two devices settles on the later outcome',async()=>{
 const g=fakeGateway(),a=mk(mem(),g,{now:()=>T}),b=mk(mem(),g,{now:()=>T+1000});await a.start();await b.start();
 a.record([{key:'q',confident:true,correct:false}]);await new Promise(r=>setTimeout(r,5));b.record([{key:'q',confident:true,correct:true}]);await new Promise(r=>setTimeout(r,5));
 await a.sync();assert.equal(a.snapshot().entries.find(x=>x.k==='q').ok,1);assert.equal(g.db.get('q').ok,1)});
test('an outcome recorded during a slow push is kept in memory, storage and on the server',async()=>{
 const rows=Array.from({length:10},(_,i)=>e('l'+i,T-100+i)),st=mem({[logKey('u1')]:JSON.stringify({v:1,e:rows})}),g=fakeGateway();
 const slow=g.save;g.save=async(id,x)=>{await new Promise(r=>setTimeout(r,15));return slow(id,x)};
 const s=mk(st,g,{now:()=>T});const p=s.start();await new Promise(r=>setTimeout(r,50));
 s.record([{key:'NEW',confident:true,correct:false}]);await p;await new Promise(r=>setTimeout(r,400));await s.sync();
 assert.ok(s.snapshot().entries.some(x=>x.k==='NEW'));assert.ok(loadLog(st,'u1',T).some(x=>x.k==='NEW'));assert.ok(g.db.has('NEW'));assert.equal(s.snapshot().pending,0)});
test('refresh skips the server read when nothing is dirty and the last sync is recent, but not when stale',async()=>{
 let t=T,loads=0;const g=fakeGateway(),l=g.load;g.load=async()=>{loads++;return l()};
 const s=createCalibrationStore({uid:'u1',storage:mem(),gateway:g,now:()=>t});await s.start();assert.equal(loads,1);
 await s.refresh();assert.equal(loads,1);t+=6*60000;await s.refresh();assert.equal(loads,2)});
test('expired server rows are deleted and live rows still load',async()=>{
 const g=fakeGateway([e('old',T-100*86400000),e('live',T-1000)]);const s=mk(mem(),g);await s.start();
 assert.deepEqual(s.snapshot().entries.map(x=>x.k),['live']);assert.ok(!g.db.has('old'));assert.ok(g.db.has('live'))});
