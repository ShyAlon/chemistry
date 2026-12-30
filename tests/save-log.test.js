import test from 'node:test';import assert from 'node:assert/strict';
import {normalizeEntry,appendEntry,parseLog,serializeLog,summarize,describeEntry,logText,createSaveLog,MAX_ENTRIES,logKey} from '../src/diagnostics/save-log.js';
class Storage{data=new Map();fail=false;getItem(k){if(this.fail)throw Error('storage');return this.data.get(k)||null}setItem(k,v){if(this.fail)throw Error('storage');this.data.set(k,String(v))}removeItem(k){this.data.delete(k)}}
const T=1_767_000_000_000,day=86400000;

test('an entry keeps identifiers and drops anything else',()=>{
 const entry=normalizeEntry({t:T,k:'answer',o:'denied',r:'p0123456789abc',q:'7',c:'permission-denied',ms:42,pe:1,bl:1,text:'a long student answer',prompt:'the prompt'},T);
 assert.deepEqual(Object.keys(entry).sort(),['bl','c','k','ms','o','pe','q','r','t']);
 assert.equal(entry.text,undefined);assert.equal(entry.prompt,undefined);
});

test('malformed and stale rows are dropped',()=>{
 assert.equal(normalizeEntry(null,T),null);
 assert.equal(normalizeEntry({t:'x'},T),null);
 assert.equal(normalizeEntry({t:T-15*day,k:'answer'},T),null,'older than the retention window');
 assert.equal(normalizeEntry({t:T+2*day,k:'answer'},T),null,'a clock far in the future');
 assert.equal(normalizeEntry({t:T,k:'nonsense',o:'nonsense'},T).k,'sync','unknown kinds fall back');
});

test('the ring keeps the newest entries',()=>{
 let entries=[];
 for(let i=0;i<MAX_ENTRIES+25;i++)entries=appendEntry(entries,{t:T+i,k:'answer',o:'saved',r:'r'+i},T+i);
 assert.equal(entries.length,MAX_ENTRIES);
 assert.equal(entries.at(-1).r,'r'+String(MAX_ENTRIES+24));
 assert.equal(entries[0].r,'r25');
 assert.deepEqual(parseLog(serializeLog(entries),T+MAX_ENTRIES+25).length,MAX_ENTRIES);
});

test('a storage failure keeps the rows in memory and halves the stored set',()=>{
 const storage=new Storage(),log=createSaveLog({uid:'u',storage,now:()=>T});
 for(let i=0;i<10;i++)log.record({k:'answer',o:'saved',r:'r'+i});
 assert.equal(log.entries().length,10);assert.equal(log.storageFailed,false);
 storage.fail=true;
 log.record({k:'answer',o:'denied',c:'permission-denied',r:'r9'});
 assert.equal(log.storageFailed,true);
 assert.equal(log.entries().length,11,'nothing is lost while storage is unavailable');
});

test('summary groups what failed by record and code, newest first',()=>{
 const entries=[
  {t:T,k:'answer',o:'denied',r:'a',q:'1',c:'permission-denied'},
  {t:T+1,k:'answer',o:'denied',r:'a',q:'2',c:'permission-denied'},
  {t:T+2,k:'sync',o:'error',c:'unavailable'},
  {t:T+3,k:'answer',o:'saved',r:'a',q:'3'}];
 const groups=summarize(entries);
 assert.equal(groups.length,2);
 assert.deepEqual(groups[0],{record:'',question:'',code:'unavailable',count:1,last:T+2});
 assert.deepEqual(groups[1],{record:'a',question:'2',code:'permission-denied',count:2,last:T+1});
});

test('a row reads as one line and the text carries who, which build and the state',()=>{
 const entry=normalizeEntry({t:T,k:'answer',o:'denied',r:'p0123456789abc',q:'7',c:'permission-denied',ms:42,pe:1,bl:1},T);
 const line=describeEntry(entry);
 assert.match(line,/answer p0123456789abc#7 denied \(permission-denied\) 42ms pending=1 blocked=1$/);
 const text=logText({entries:[entry],uid:'u1',build:'1.0.0+abc',session:'s1',phase:'attention',pending:1,blocked:1});
 assert.match(text,/^Spectra save log v1/);
 assert.match(text,/account: u1/);assert.match(text,/build: 1\.0\.0\+abc/);assert.match(text,/state: attention pending=1 blocked=1/);
 assert.ok(text.includes(line));
});

test('the log is per account and survives a restart',()=>{
 const storage=new Storage(),key=logKey('u1');
 createSaveLog({uid:'u1',storage,now:()=>T}).record({k:'answer',o:'saved',r:'x'});
 assert.ok(storage.getItem(key));
 assert.equal(createSaveLog({uid:'u2',storage,now:()=>T}).entries().length,0,'another account never sees it');
 assert.equal(createSaveLog({uid:'u1',storage,now:()=>T}).entries().length,1);
 createSaveLog({uid:'u1',storage,now:()=>T}).clear();
 assert.equal(createSaveLog({uid:'u1',storage,now:()=>T}).entries().length,0);
});
