import test from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import {renderToStaticMarkup as html} from 'react-dom/server';
import {parseLog,serializeLog,recordOutcomes,latestByItem,confidentWrong,summary,loadLog,saveLog,logKey,loadPending,savePending,MAX_ENTRIES,RETENTION_DAYS} from '../src/calibration/log.js';
import {ConfidenceTap,ConfidentWrongBadge,ConfidentWrongList} from '../src/calibration/Calibration.js';

const NOW=Date.UTC(2026,11,5,9);
const item=(key,confident,correct,extra={})=>({key,confident,correct,prompt:'שאלה '+({a:'ראשונה',b:'שנייה',c:'שלישית'}[key]||key),answer:'ב. 5',explanation:'הסבר',group:'P2',...extra});
const mem=()=>{const m=new Map();return {getItem:k=>m.has(k)?m.get(k):null,setItem:(k,v)=>m.set(k,v),m}};

test('recordOutcomes keeps only items the user judged, and round-trips through storage text',()=>{
 const e=recordOutcomes([],[item('a',true,false),item('b',false,true),{key:'c',correct:true}],NOW);
 assert.equal(e.length,2);
 const back=parseLog(serializeLog(e),NOW);
 assert.deepEqual(back,e);
});
test('confident-but-wrong is the latest attempt per item, newest first',()=>{
 let e=recordOutcomes([],[item('a',true,false),item('b',true,false),item('c',false,false),item('d',true,true)],NOW-1000);
 e=recordOutcomes(e,[item('b',true,true)],NOW);          // b was fixed on the next attempt
 e=recordOutcomes(e,[item('e',true,false)],NOW+1);
 assert.deepEqual(confidentWrong(e).map(x=>x.k),['e','a']);
 assert.equal(latestByItem(e).length,5);
 assert.deepEqual(summary(e),{sure:4,sureRight:2,unsure:1,unsureRight:0});
});
test('parse drops malformed rows, expired rows, future rows and garbage; clips long text',()=>{
 const old=NOW-(RETENTION_DAYS+1)*86400000;
 const raw=JSON.stringify({v:1,e:[{k:'ok',c:1,ok:0,t:NOW,q:'x'.repeat(900)},{k:'old',c:1,ok:0,t:old},{k:'fut',c:1,ok:0,t:NOW+9*86400000},{k:'',c:1,ok:0,t:NOW},{k:'bad',c:2,ok:0,t:NOW},{k:'nan',c:1,ok:0,t:'x'},null,'s']});
 const out=parseLog(raw,NOW);
 assert.deepEqual(out.map(e=>e.k),['ok']);
 assert.equal(out[0].q.length,300);
 for(const bad of ['','not json','{}','{"v":2,"e":[]}','{"v":1,"e":5}','null'])assert.deepEqual(parseLog(bad,NOW),[]);
});
test('the log is capped',()=>{
 let e=[];for(let i=0;i<MAX_ENTRIES+25;i++)e=recordOutcomes(e,[item('k'+i,true,false)],NOW+i);
 assert.equal(e.length,MAX_ENTRIES);assert.equal(e[0].k,'k25');
});
test('storage is per account and survives a broken storage',()=>{
 const s=mem();
 assert.ok(saveLog(s,'u1',recordOutcomes([],[item('a',true,false)],NOW)));
 assert.equal(loadLog(s,'u1',NOW).length,1);assert.equal(loadLog(s,'u2',NOW).length,0);
 assert.notEqual(logKey('u1'),logKey('u2'));
 const broken={getItem(){throw Error('x')},setItem(){throw Error('x')}};
 assert.deepEqual(loadLog(broken,'u1'),[]);assert.equal(saveLog(broken,'u1',[]),false);
 assert.deepEqual(loadPending(broken,'u1'),{});assert.equal(savePending(broken,'u1',{}),false);
});
test('pending marks keep at most five open papers and tolerate bad data',()=>{
 const s=mem();const all={};for(let i=0;i<8;i++)all['p'+i]={'t|א':true};
 savePending(s,'u1',all);
 assert.deepEqual(Object.keys(loadPending(s,'u1')),['p3','p4','p5','p6','p7']);
 s.setItem('chem.calibration.v1.pending.u9','[1,2]');assert.deepEqual(loadPending(s,'u9'),{});
});
test('the tap renders two toggle buttons with pressed state and can be disabled',()=>{
 const sure=html(React.createElement(ConfidenceTap,{value:true,onChange(){}}));
 assert.match(sure,/aria-pressed="true"[^>]*>בטוח</);assert.match(sure,/aria-pressed="false"[^>]*>לא בטוח</);
 const none=html(React.createElement(ConfidenceTap,{value:undefined,onChange(){},disabled:true}));
 assert.equal((none.match(/aria-pressed="false"/g)||[]).length,2);assert.equal((none.match(/disabled/g)||[]).length,2);
});
test('the list shows question, right answer and explanation for confident-but-wrong items, local-only note included',()=>{
 const e=recordOutcomes([],[item('a',true,false,{explanation:'כך פותרים'}),item('b',false,false),item('c',true,true)],NOW);
 const m=html(React.createElement(ConfidentWrongList,{entries:e}));
 assert.match(m,/\(1\)/);assert.match(m,/שאלה ראשונה/);assert.match(m,/התשובה הנכונה/);assert.match(m,/כך פותרים/);
 assert.doesNotMatch(m,/שאלה שנייה/);assert.doesNotMatch(m,/שאלה שלישית/);
 assert.match(m,/שמורה במכשיר הזה ותסונכרן/);
 for(const [st,re] of [['synced',/מסונכרנת עם החשבון/],['syncing',/מסתנכרנת/],['attention',/הסנכרון עם החשבון נכשל/]])assert.match(html(React.createElement(ConfidentWrongList,{entries:e,status:st})),re,st);
 assert.equal(html(React.createElement(ConfidentWrongList,{entries:[]})),'');
 const none=html(React.createElement(ConfidentWrongList,{entries:recordOutcomes([],[item('c',true,true)],NOW)}));
 assert.match(none,/אין כרגע שאלות/);
 assert.match(html(React.createElement(ConfidentWrongBadge)),/בטוח&quot; וטעיתם/);
});
