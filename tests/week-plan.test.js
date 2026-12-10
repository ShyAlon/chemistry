import test from 'node:test';
import assert from 'node:assert/strict';
import {planWeek,validWeek,nextSunday,addDays,weekdayOf,DEFAULT_WEEK,SUBJECTS} from '../src/planner/week.js';
import {toMin} from '../src/planner/plan.js';
import {buildICS} from '../src/planner/ics.js';
const SUN='2026-12-13';
test('next Sunday is computed from the day',()=>{
 assert.equal(weekdayOf(SUN),0);assert.equal(nextSunday('2026-12-10'),SUN);assert.equal(nextSunday('2026-12-12'),SUN);assert.equal(nextSunday('2026-12-13'),'2026-12-20');assert.equal(addDays('2026-12-30',3),'2027-01-02');
});
test('only Sunday and Tuesday get blocks, with no overlap and the pickup respected',()=>{
 const p=planWeek({sunday:SUN});
 assert.equal(p.days.length,7);
 assert.deepEqual(p.days.filter(d=>d.blocks.length).map(d=>d.weekday),[0,2]);
 const S=DEFAULT_WEEK;
 for(const d of p.days)for(const b of d.blocks){
  assert.ok(toMin(b.start)>=toMin(S.start)&&toMin(b.end)<=toMin(S.end),b.start);
  assert.equal(toMin(b.end)-toMin(b.start),50);
  const f=S.fixed[d.weekday];assert.ok(toMin(b.end)<=toMin(f.start)||toMin(b.start)>=toMin(f.end),'fixed '+b.start);
  assert.ok(toMin(b.end)<=toMin(S.lunch.start)||toMin(b.start)>=toMin(S.lunch.end),'lunch '+b.start);
 }
 for(const d of p.days)for(let i=1;i<d.blocks.length;i++)assert.ok(toMin(d.blocks[i].start)-toMin(d.blocks[i-1].end)>=10);
 assert.deepEqual(p.days[0].blocks.map(b=>b.start),['09:00','10:00','11:00','14:15','15:15']);
 assert.deepEqual(p.days[2].blocks.map(b=>b.start),['09:00','10:00','12:10','14:15','15:15']);
});
test('GC1 is off by default and subjects interleave',()=>{
 const p=planWeek({sunday:SUN});
 assert.ok(!p.blocks.some(b=>b.eventId==='gc1'));
 assert.ok(SUBJECTS.find(s=>s.id==='gc1').on===false);
 for(let i=1;i<p.blocks.length;i++)assert.notEqual(p.blocks[i].eventId,p.blocks[i-1].eventId);
 assert.deepEqual([...new Set(p.blocks.map(b=>b.eventId))].sort(),['gc2hw2','inorganic','nuclear','solid']);
});
test('invalid settings and a non-Sunday start are rejected',()=>{
 assert.equal(planWeek({sunday:'2026-12-14'}).error,'settings');
 assert.ok(!validWeek({...DEFAULT_WEEK,subjects:[]},SUN));
 assert.ok(!validWeek({...DEFAULT_WEEK,end:'08:00'},SUN));
 assert.ok(!validWeek({...DEFAULT_WEEK,subjects:['x']},SUN));
 assert.ok(validWeek(DEFAULT_WEEK,SUN));
});
test('the week exports to a valid calendar file',()=>{
 const p=planWeek({sunday:SUN});
 const ics=buildICS(p.blocks,{now:new Date('2026-12-10T08:00:00Z')});
 assert.equal((ics.match(/BEGIN:VEVENT/g)||[]).length,p.blocks.length);
 assert.ok(ics.includes('DTSTART:20261213T090000'));assert.ok(ics.includes('DTSTART:20261215T121000'));
 assert.ok(!ics.includes('GC1'));
});
test('a window with no room gives no blocks',()=>{
 const p=planWeek({sunday:SUN,settings:{...DEFAULT_WEEK,start:'12:00',end:'12:30'}});
 assert.equal(p.blocks.length,0);assert.equal(p.days.length,7);
});
