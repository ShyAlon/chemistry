import test from 'node:test';
import assert from 'node:assert/strict';
import {launchTimer,pauseTimer,BACKUP_KEY} from '../src/study-day/timer-sync.js';
import {STORAGE_KEY,createState,parseStored,setSettings,start,serialize} from '../src/pomodoro/logic.js';

// F4: the Study Day launch must never clobber the user's own pomodoro:
// a running round stays untouched, and custom settings come back after the block.
const fakeStorage=()=>{const m=new Map();return {getItem:k=>m.has(k)?m.get(k):null,setItem:(k,v)=>m.set(k,String(v)),removeItem:k=>m.delete(k)}};

test('F4: launch runs 50/10 for the block and the user settings return afterwards',()=>{
 const store=fakeStorage(),t0=Date.UTC(2026,11,6,9,0,0);
 const mine=setSettings(createState(t0),{...createState(t0).settings,focus:25,rest:5},t0);
 store.setItem(STORAGE_KEY,serialize(mine));
 assert.equal(launchTimer(store,t0),true);
 const during=parseStored(store.getItem(STORAGE_KEY),t0);
 assert.equal(during.settings.focus,50);
 assert.equal(during.settings.rest,10);
 assert.equal(during.running,true,'a focus round runs for the block');
 assert.ok(store.getItem(BACKUP_KEY),'the pre-block state is kept');
 pauseTimer(store,t0+50*60000);
 const after=parseStored(store.getItem(STORAGE_KEY),t0+50*60000);
 assert.equal(after.settings.focus,25,'user settings restored');
 assert.equal(after.settings.rest,5);
 assert.equal(after.running,false,'no orphan round left running');
 assert.equal(store.getItem(BACKUP_KEY),null,'backup cleared');
});

test('F4: a round the user is already running is never reset or overwritten',()=>{
 const store=fakeStorage(),t0=Date.UTC(2026,11,6,9,0,0);
 const running=start(setSettings(createState(t0),{...createState(t0).settings,focus:90},t0),t0);
 store.setItem(STORAGE_KEY,serialize(running));
 assert.equal(launchTimer(store,t0+5000),false,'no launch over a running round');
 assert.equal(store.getItem(STORAGE_KEY),serialize(running),'state byte-identical');
 assert.equal(store.getItem(BACKUP_KEY),null,'no backup written');
});

test('F4: pause without a saved block state just pauses the current round',()=>{
 const store=fakeStorage(),t0=Date.UTC(2026,11,6,9,0,0);
 store.setItem(STORAGE_KEY,serialize(start(createState(t0),t0)));
 pauseTimer(store,t0+10000);
 assert.equal(parseStored(store.getItem(STORAGE_KEY),t0+10000).running,false);
});

test('F4: empty or corrupt storage still launches a clean 50/10 round',()=>{
 const store=fakeStorage(),t0=Date.UTC(2026,11,6,9,0,0);
 store.setItem(STORAGE_KEY,'{broken');
 assert.equal(launchTimer(store,t0),true);
 const s=parseStored(store.getItem(STORAGE_KEY),t0);
 assert.equal(s.settings.focus,50);
 assert.equal(s.running,true);
});
