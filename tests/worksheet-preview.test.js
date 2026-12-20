import test from 'node:test';
import assert from 'node:assert/strict';
import {acceptsDemoFile,appendDemo,demoDraft,demoPdfBytes,demoReviewStatus,demoTrail,idle,nextDemoEvent,readDemo} from '../src/homework/worksheet-preview.js';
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
 const revision=demoDraft(state.scenario).revisionId;
 assert.equal(appendDemo(state,'save-demo',106,revision),state);
 const reviewed=appendDemo(state,'review-demo',107,revision);assert.equal(reviewed.phase,'done');
 const saved=appendDemo(reviewed,'save-demo',112,revision);assert.equal(saved.phase,'saved');assert.equal(saved.events.at(-1).at,112);assert.deepEqual(demoTrail(saved),demoTrail(state));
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

test('the synthetic review records the displayed revision, and withdrawal does not replace private saving',()=>{
 const ready=sequence('connected',happy),draft=demoDraft(ready.scenario),revision=draft.revisionId;
 assert.equal(appendDemo(ready,'review-demo',107,'different'),ready);
 assert.equal(appendDemo(ready,'withdraw-demo',107,revision),ready);
 const reviewed=appendDemo(ready,'review-demo',107,revision);
 assert.equal(appendDemo(reviewed,'review-demo',108,revision),reviewed);
 assert.equal(appendDemo(reviewed,'save-demo',108,'different'),reviewed);
 const withdrawn=appendDemo(reviewed,'withdraw-demo',108,revision);
 assert.equal(appendDemo(withdrawn,'withdraw-demo',109,revision),withdrawn);
 const saved=appendDemo(withdrawn,'save-demo',110,revision);
 assert.deepEqual(demoTrail(saved),demoTrail(ready));assert.deepEqual(readDemo(saved),saved);
 assert.deepEqual(Object.values(demoReviewStatus(saved)).map(x=>x.at),[107,110,108]);
 assert.equal(draft.projection,draft.solution);assert.ok(!JSON.stringify(draft.projection).includes(draft.prompt));
 const swapped={...saved,events:saved.events.map(e=>e.event==='review-demo'?{...e,revisionId:'different'}:e)};
 assert.equal(readDemo(swapped),idle);
});
test('private-only and reused solutions can be reviewed and saved, never newly shared or withdrawn',()=>{
 for(const scenario of ['private-only','reuse']){
  const ready=sequence(scenario,scenario==='reuse'?[...lookup,'validated']:happy),draft=demoDraft(scenario);
  assert.equal(draft.projection,null);
  const reviewed=appendDemo(ready,'review-demo',110,draft.revisionId);
  assert.equal(appendDemo(reviewed,'withdraw-demo',111,draft.revisionId),reviewed);
  assert.equal(appendDemo(reviewed,'save-demo',112,draft.revisionId).phase,'saved');
 }
});
