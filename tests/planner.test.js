import test from 'node:test';
import assert from 'node:assert/strict';
import {makeEvent,addEvent,removeEvent,parseStored,serialize,validDate,validTime,daysUntil,describeDays,sortEvents,plannerKey,MAX_EVENTS,MAX_TITLE} from '../src/planner/model.js';
const ids=['84101','84102'];
const mk=(o,id='a')=>makeEvent({title:'בחינה',kind:'exam',course:'84101',date:'2026-12-03',time:'',...o},{courseIds:ids,id});

test('dates and times are validated for real calendar values',()=>{
 assert.ok(validDate('2026-12-03')&&validDate('2028-02-29'));
 for(const bad of ['2026-02-30','2026-13-01','26-12-03','2026-12-3','','x',null,'1999-01-01'])assert.ok(!validDate(bad),String(bad));
 assert.ok(validTime('')&&validTime('09:30')&&validTime('23:59')&&validTime(null));
 for(const bad of ['24:00','9:30','12:60','ab'])assert.ok(!validTime(bad),bad);
});
test('daysUntil counts calendar days across month and DST edges',()=>{
 assert.equal(daysUntil('2026-12-03','2026-12-01'),2);assert.equal(daysUntil('2026-12-01','2026-12-01'),0);
 assert.equal(daysUntil('2027-01-01','2026-12-31'),1);assert.equal(daysUntil('2026-10-26','2026-10-24'),2);assert.equal(daysUntil('2026-11-30','2026-12-01'),-1);
 assert.equal(describeDays(0),'היום');assert.equal(describeDays(1),'מחר');assert.equal(describeDays(5),'בעוד 5 ימים');assert.equal(describeDays(-3),'לפני 3 ימים');
});
test('makeEvent trims, bounds and rejects bad input',()=>{
 const r=mk({title:'  GC1   final  '});assert.ok(r.ok);assert.equal(r.event.title,'GC1 final');
 assert.equal(mk({title:'   '}).error,'title');assert.equal(mk({title:'x'.repeat(MAX_TITLE+1)}).error,'title-long');
 assert.equal(mk({kind:'party'}).error,'kind');assert.equal(mk({course:'999'}).error,'course');assert.ok(mk({course:''}).ok);
 assert.equal(mk({date:'2026-02-31'}).error,'date');assert.equal(mk({time:'25:00'}).error,'time');
});
test('list operations keep order, cap size and remove by id',()=>{
 let l=[];for(const [id,d,t] of [['c','2026-12-05',''],['a','2026-12-03','10:00'],['b','2026-12-03','']])l=addEvent(l,mk({date:d,time:t},id).event).events;
 assert.deepEqual(l.map(e=>e.id),['a','b','c']);
 assert.deepEqual(removeEvent(l,'b').map(e=>e.id),['a','c']);
 let full=[];for(let i=0;i<MAX_EVENTS;i++)full=addEvent(full,mk({},'e'+i).event).events;
 assert.equal(addEvent(full,mk({},'z').event).error,'full');
});
test('stored data is bound to the account and invalid entries are dropped',()=>{
 const ev=[mk({},'a').event,mk({date:'2026-12-04'},'b').event];
 assert.deepEqual(parseStored(serialize('u1',ev),'u1',ids).map(e=>e.id),['a','b']);
 assert.deepEqual(parseStored(serialize('u1',ev),'u2',ids),[]);
 assert.deepEqual(parseStored('not json','u1',ids),[]);assert.deepEqual(parseStored(null,'u1',ids),[]);
 const dirty=JSON.stringify({schema:1,uid:'u1',events:[ev[0],ev[0],{id:'x',title:'',kind:'exam',date:'2026-12-03'},{id:'y',title:'t',kind:'bad',date:'2026-12-03'},{...ev[1],course:'nope'}]});
 assert.deepEqual(parseStored(dirty,'u1',ids).map(e=>e.id),['a']);
 assert.notEqual(plannerKey('u1'),plannerKey('u2'));assert.ok(plannerKey('a/b').includes('a%2Fb'));
 assert.deepEqual(sortEvents([]),[]);
});
