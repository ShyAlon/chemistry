import test from 'node:test';
import assert from 'node:assert/strict';
import {parentRoute,stackStep,saveView,loadView,launchRoute} from '../src/pwa-nav.js';
const memory=()=>{const m=new Map();return {getItem:k=>m.has(k)?m.get(k):null,setItem:(k,v)=>m.set(k,String(v)),removeItem:k=>m.delete(k)}};
test('parent route goes one level up and stops at the picker',()=>{
 assert.equal(parentRoute('course/nano/N2'),'course/nano');
 assert.equal(parentRoute('course/nano'),'');
 assert.equal(parentRoute('/course/84102/practice'),'course/84102');
 assert.equal(parentRoute('planner'),'');
 assert.equal(parentRoute(''),'');
});
test('stack steps back on the previous page and forward otherwise',()=>{
 let s=[''];s=stackStep(s,'course/nano');s=stackStep(s,'course/nano/N2');
 assert.deepEqual(s,['','course/nano','course/nano/N2']);
 s=stackStep(s,'course/nano');assert.deepEqual(s,['','course/nano']);
 s=stackStep(s,'course/nano');assert.deepEqual(s,['','course/nano']);
 s=stackStep(s,'planner');assert.deepEqual(s,['','course/nano','planner']);
});
test('the last view is saved, rounded, and cleared on the home page',()=>{
 const st=memory();saveView('course/nano/N2',123.6,st);
 assert.deepEqual({...loadView(st),at:0},{route:'course/nano/N2',y:124,at:0});
 saveView('',0,st);assert.equal(loadView(st),null);
 st.setItem('spectra-last-view','not json');assert.equal(loadView(st),null);
});
test('launch restores only on a bare address, in the installed app, for a page that still exists',()=>{
 const view={route:'course/nano/N2',y:300};const ok=()=>true;
 assert.deepEqual(launchRoute({hash:'',search:'',view,standalone:true,isRestorable:ok}),{route:'course/nano/N2',restored:true,y:300});
 assert.deepEqual(launchRoute({hash:'#',search:'',view,standalone:true,isRestorable:ok}).restored,true);
 // a link with its own page wins
 assert.deepEqual(launchRoute({hash:'#course/84101/G3',search:'',view,standalone:true,isRestorable:ok}),{route:'course/84101/G3',restored:false});
 // a query (for example a notification link) wins
 assert.equal(launchRoute({hash:'',search:'?x=1',view,standalone:true,isRestorable:ok}).restored,false);
 // a normal browser tab is never restored
 assert.equal(launchRoute({hash:'',search:'',view,standalone:false,isRestorable:ok}).restored,false);
 // a removed topic falls back to home
 assert.deepEqual(launchRoute({hash:'',search:'',view,standalone:true,isRestorable:()=>false}),{route:'',restored:false});
 assert.equal(launchRoute({hash:'',search:'',view:null,standalone:true,isRestorable:ok}).restored,false);
});

 test('PWA last view never persists or restores a private homework identifier',()=>{const m=new Map(),storage={setItem:(k,v)=>m.set(k,v),getItem:k=>m.get(k),removeItem:k=>m.delete(k)};const privateRoute='course/84102/homework/private-id';saveView(privateRoute,187,storage);assert.ok(!m.get('spectra-last-view').includes('private-id'));assert.deepEqual(loadView(storage),{route:'course/84102/exercises',y:0});m.set('spectra-last-view',JSON.stringify({route:privateRoute,y:4}));assert.deepEqual(loadView(storage),{route:'course/84102/exercises',y:0});assert.ok(!m.get('spectra-last-view').includes('private-id'));});
