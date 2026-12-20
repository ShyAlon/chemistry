import test from 'node:test';
import assert from 'node:assert/strict';
import {acceptsDemoFile,appendDemo,demoPdfBytes,demoTrail,idle,nextDemoEvent,readDemo} from '../src/homework/worksheet-preview.js';
const sequence=(scenario,events)=>events.reduce((state,event,index)=>appendDemo(state,event,100+index),{...idle,scenario});
const lookup=['start','loaded','checked'];
const happy=[...lookup,'generate','generated','validated'];

test('worksheet preview timestamps all four stages in order, but requires separate explicit saving',()=>{
 const state=sequence('connected',happy);
 assert.deepEqual(demoTrail(state),[
  {id:'uploading',status:'complete',start:100,end:101},
  {id:'processing',status:'complete',start:101,end:104},
  {id:'validating',status:'complete',start:104,end:105},
  {id:'done',status:'complete',start:105},
 ]);
 assert.equal(state.phase,'done');assert.equal(state.events.length,6);
 const saved=appendDemo(state,'save-demo',112);assert.equal(saved.phase,'saved');assert.equal(saved.events.at(-1).at,112);assert.deepEqual(demoTrail(saved),demoTrail(state));
});

test('disconnected and exhausted states cannot generate or mark Done, unknown credit has its own state',()=>{
 for(const [scenario,phase] of [['disconnected','offer'],['credits-before','credits-before'],['credit-unknown','credit-unknown'],['credits-during','credits-during']]){
  const state=sequence(scenario,[...lookup,'generate','generated','validated','save-demo']);
  assert.equal(state.phase,phase);assert.equal(nextDemoEvent(state.phase),null);assert.equal(demoTrail(state).at(-1).status,'pending');
  assert.equal(demoTrail(state)[1].status,scenario==='disconnected'?'current':'paused');
 }
});

test('reuse only validates; a failed validation never finishes',()=>{
 const reused=sequence('reuse',[...lookup,'generate','generated','validated']);
 assert.equal(reused.phase,'done');assert.deepEqual(reused.events.map(x=>x.event),[...lookup,'validated']);
 const failed=sequence('validation-failure',happy);assert.equal(failed.phase,'validation-failure');assert.equal(demoTrail(failed)[2].status,'failed');assert.equal(demoTrail(failed)[3].status,'pending');
});

test('history replay rejects fake stages and unordered or incompatible events',()=>{
 const good=sequence('connected',happy);
 assert.deepEqual(readDemo(good),good);
 assert.deepEqual(readDemo({...good,phase:'saved'}),good);
 assert.equal(readDemo({...good,scenario:'disconnected'}),idle);
 assert.equal(readDemo({...good,events:good.events.toReversed()}),idle);
 assert.equal(readDemo({scenario:'connected',events:[{event:'start',at:45},{event:'loaded',at:3}]}),idle);
 assert.equal(readDemo({scenario:'connected',events:[{event:'start',at:0},{event:'loaded',at:Infinity}]}),idle);
 assert.equal(readDemo({scenario:'connected',events:[{event:'start',at:100},{event:'save-demo',at:102}]}),idle);
});

test('fake picker reads no file outside the fixture size and accepts only exact synthetic bytes',async()=>{
 const bytes=demoPdfBytes();assert.equal(await acceptsDemoFile(new Blob([bytes])),true);bytes[15]^=1;
 assert.equal(await acceptsDemoFile(new Blob([bytes])),false);assert.equal(await acceptsDemoFile({size:1,arrayBuffer(){throw Error('must not read');}}),false);
});
