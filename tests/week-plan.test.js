import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {planWeek,validWeek,nextSunday,addDays,weekdayOf,DEFAULT_WEEK,buildSubjects,EXPORT_IDS} from '../src/planner/week.js';
import {toMin} from '../src/planner/plan.js';
import {buildICS} from '../src/planner/ics.js';
const SUN='2026-12-13';
// The real catalogue: the subjects under test always track the site's course list.
const raw=JSON.parse(readFileSync(new URL('../src/content/courses.json',import.meta.url),'utf8'));
const COURSES=(Array.isArray(raw)?raw:raw.courses).map(c=>({id:c.id,name:c.name}));
const SUBJECTS=buildSubjects(COURSES);
const SETTINGS={...DEFAULT_WEEK,subjects:SUBJECTS.filter(s=>s.on).map(s=>s.id)};
const plan=(o={})=>planWeek({sunday:SUN,settings:SETTINGS,subjects:SUBJECTS,...o});
test('next Sunday is computed from the day',()=>{
 assert.equal(weekdayOf(SUN),0);assert.equal(nextSunday('2026-12-10'),SUN);assert.equal(nextSunday('2026-12-12'),SUN);assert.equal(nextSunday('2026-12-13'),'2026-12-20');assert.equal(addDays('2026-12-30',3),'2027-01-02');
});
test('only Sunday and Tuesday get blocks, with no overlap and the pickup respected',()=>{
 const p=plan();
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
 const p=plan();
 assert.ok(!p.blocks.some(b=>b.eventId==='gc1'));
 assert.ok(SUBJECTS.find(s=>s.id==='84101').on===false);
 for(let i=1;i<p.blocks.length;i++)assert.notEqual(p.blocks[i].eventId,p.blocks[i-1].eventId);
 assert.deepEqual([...new Set(p.blocks.map(b=>b.eventId))].sort(),['gc2hw2','inorganic','nuclear','solid']);
});
test('subjects come from the catalogue: a new course appears with no planner code change',()=>{
 const subs=buildSubjects([...COURSES,{id:'biochem',name:'ביוכימיה'}]);
 const found=subs.find(s=>s.id==='biochem');
 assert.ok(found&&found.on===false,'a new catalogue course is listed, unselected');
 const p=planWeek({sunday:SUN,subjects:subs,settings:{...SETTINGS,subjects:[...SETTINGS.subjects,'biochem']}});
 assert.ok(p.blocks.some(b=>b.eventId==='biochem'&&b.title==='ביוכימיה'),'a new course can be planned once ticked');
 assert.ok(!buildSubjects(COURSES.filter(c=>c.id!=='nuclear')).some(s=>s.id==='nuclear'),'a FOCUS course missing from the catalogue is skipped');
});
test('Nanomaterials is available but not selected by default',()=>{
 const nano=SUBJECTS.find(s=>s.id==='nano');
 assert.ok(nano&&nano.on===false);
 assert.equal(nano.label,'ננו-חומרים');
 assert.ok(!plan().blocks.some(b=>b.eventId==='nano'));
 const p=planWeek({sunday:SUN,subjects:SUBJECTS,settings:{...SETTINGS,subjects:[...SETTINGS.subjects,'nano']}});
 const nanoBlocks=p.blocks.filter(b=>b.eventId==='nano');
 assert.equal(nanoBlocks.length,2,'Nano lands on both study days');
 assert.ok(nanoBlocks.every(b=>b.title==='ננו-חומרים'));
});
test('default subjects keep their current planning labels and rotation order',()=>{
 assert.deepEqual(SUBJECTS.filter(s=>s.on).map(s=>s.label),['כימיה אי-אורגנית','מצב מוצק','פוסטר גרעיני','כימיה כללית 2: שיעורי בית 2']);
 assert.deepEqual(plan().days[0].blocks.map(b=>b.title),['כימיה אי-אורגנית','מצב מוצק','פוסטר גרעיני','כימיה כללית 2: שיעורי בית 2','כימיה אי-אורגנית']);
});

test('calendar UIDs keep the legacy export ids for every pre-existing subject',()=>{
 const all=SUBJECTS.filter(s=>EXPORT_IDS[s.id]).map(s=>s.id);
 const p=planWeek({sunday:SUN,subjects:SUBJECTS,settings:{...SETTINGS,subjects:all}});
 const legacy={'כימיה אי-אורגנית':'inorganic','מצב מוצק':'solid','פוסטר גרעיני':'nuclear','כימיה כללית 2: שיעורי בית 2':'gc2hw2','כימיה כללית א׳':'gc1'};
 for(const b of p.blocks){
  const id=legacy[b.title];
  assert.ok(id,'legacy id for '+b.title);
  assert.equal(b.eventId,id,'export identity stays '+id);
 }
 const ics=buildICS(p.blocks,{now:new Date('2026-12-10T08:00:00Z')});
 assert.ok(ics.includes('UID:spectra-inorganic-2026-12-13-0900@spectra-chemistry'),'exact legacy UID');
 const uids=[...ics.matchAll(/UID:spectra-([a-z0-9]+)-/g)].map(m=>m[1]);
 assert.ok(uids.length>0&&!uids.some(id=>['84102','84101'].includes(id)||id.includes('-state')||id==='general-chemistry-2'),'no catalogue id leaks into a UID');
});
test('invalid settings and a non-Sunday start are rejected',()=>{
 assert.equal(planWeek({sunday:'2026-12-14',settings:SETTINGS,subjects:SUBJECTS}).error,'settings');
 assert.ok(!validWeek({...SETTINGS,subjects:[]},SUN,SUBJECTS));
 assert.ok(!validWeek({...SETTINGS,end:'08:00'},SUN,SUBJECTS));
 assert.ok(!validWeek({...SETTINGS,subjects:['x']},SUN,SUBJECTS));
 assert.ok(validWeek(SETTINGS,SUN,SUBJECTS));
});
test('the week exports to a valid calendar file',()=>{
 const p=plan();
 const ics=buildICS(p.blocks,{now:new Date('2026-12-10T08:00:00Z')});
 assert.equal((ics.match(/BEGIN:VEVENT/g)||[]).length,p.blocks.length);
 assert.ok(ics.includes('DTSTART:20261213T090000'));assert.ok(ics.includes('DTSTART:20261215T121000'));
 assert.ok(!ics.includes('GC1'));
});
test('a window with no room gives no blocks',()=>{
 const p=plan({settings:{...SETTINGS,start:'12:00',end:'12:30'}});
 assert.equal(p.blocks.length,0);assert.equal(p.days.length,7);
});
