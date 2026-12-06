import test from 'node:test';
import assert from 'node:assert/strict';
import {BLOCKS,STUDY_BLOCKS,STARTER_TASKS,TARGET_DATE,RETENTION_DAYS,DONE_RATIO,dayKey,parseDay,atTime,isStudyDay,nextStudyDay,previousStudyDay,daysTo,blockMinutes,classify,settle,interleave,pickerPool,assignBlocks,accrue,startBlock,pauseBlock,summarize,staleDayIds,newTask} from '../src/study-day/model.js';

const T=(id,course,deadline,order=1,status='open')=>({id,course,title:'t'+id,minutes:50,deadline,order,status});
const SUN='2026-12-06',TUE='2026-12-08',MON='2026-12-07';

test('config: six 50-minute study blocks with lunch, study days are Sunday and Tuesday',()=>{
 assert.equal(STUDY_BLOCKS.length,6);
 for(const b of STUDY_BLOCKS)assert.equal(blockMinutes(b),50,b.id);
 assert.equal(BLOCKS.find(b=>b.kind==='lunch').start,'12:00');
 assert.ok(BLOCKS.find(b=>b.id==='B3').standingOverlap,'B3 carries the standing meeting note');
 assert.ok(isStudyDay(parseDay(SUN))&&isStudyDay(parseDay(TUE)));
 assert.ok(!isStudyDay(parseDay(MON))&&!isStudyDay(parseDay('2026-12-05')));
});

test('calendar helpers: day keys, next/previous study day, countdown to the quiz',()=>{
 assert.equal(dayKey(parseDay(SUN)),SUN);
 assert.equal(dayKey(nextStudyDay(parseDay(MON).getTime())),TUE);
 assert.equal(dayKey(nextStudyDay(parseDay(SUN).getTime())),SUN);
 assert.equal(dayKey(previousStudyDay(parseDay(MON).getTime())),SUN);
 assert.ok(daysTo(TARGET_DATE,atTime('2026-12-03','12:00').getTime())===28);
});

test('settle: done only at 75% of block minutes, otherwise missed',()=>{
 const def=STUDY_BLOCKS[0];
 assert.equal(settle(DONE_RATIO*50*60,def),'done');
 assert.equal(settle(DONE_RATIO*50*60-1,def),'missed');
 assert.equal(settle(0,def),'missed');
});

test('classify: terminal states stick; expired pending blocks read as missed',()=>{
 const def=STUDY_BLOCKS[0];
 const noon=atTime(SUN,'12:00').getTime(),early=atTime(SUN,'09:10').getTime();
 assert.equal(classify(null,def,SUN,early),'pending');
 assert.equal(classify(null,def,SUN,noon),'missed');
 assert.equal(classify({status:'done'},def,SUN,noon),'done');
 assert.equal(classify({status:'skipped'},def,SUN,noon),'skipped');
 assert.equal(classify({status:'active',runningSince:early},def,SUN,noon),'missed','active blocks expire at their block end, same as pending');
 assert.equal(classify({status:'active',runningSince:early},def,SUN,atTime(SUN,'09:30').getTime()),'active');
});

test('F3: an active block expires at its block end - a forgotten block is missed',()=>{
 const def=STUDY_BLOCKS[0]; // 09:00-09:50
 const start=atTime(SUN,'09:00').getTime(),inside=atTime(SUN,'09:49').getTime(),after=atTime(SUN,'09:50').getTime()+1;
 assert.equal(classify({status:'active',runningSince:start},def,SUN,inside),'active');
 assert.equal(classify({status:'active',runningSince:start},def,SUN,after),'missed','started and abandoned can never pass the 75% rule on wall-clock');
});

test('F3: accrued focus seconds are capped at the block length',()=>{
 const def=STUDY_BLOCKS[0];
 const t0=atTime(SUN,'09:00').getTime();
 let r=startBlock({taskId:'a',status:'pending',focusSec:0,note:''},t0);
 r=accrue(r,t0+3*3600*1000,def);
 assert.equal(r.focusSec,3000,'three hours on a 50-minute block cap at 3000s');
 r=accrue(r,t0+4*3600*1000,def);
 assert.equal(r.focusSec,3000,'stays capped on later calls');
 assert.equal(pauseBlock(r,t0+4*3600*1000,def).focusSec,3000,'cap survives pause');
 assert.equal(settle(3000,def),'done','a full block still settles done');
});

test('F3: pause/resume keeps accrued seconds; summary counts an expired active block as missed',()=>{
 const def=STUDY_BLOCKS[0];
 const t0=atTime(SUN,'09:00').getTime();
 let r=startBlock({taskId:'a',status:'pending',focusSec:0,note:''},t0);
 const paused=pauseBlock(r,t0+20*60*1000,def);
 assert.equal(paused.focusSec,1200);
 const resumed=startBlock(paused,t0+25*60*1000);
 assert.equal(resumed.focusSec,1200,'resume keeps the accrued seconds');
 assert.equal(accrue(resumed,t0+35*60*1000,def).focusSec,1800);
 const doc={blocks:{B1:{taskId:'a',status:'active',focusSec:0,runningSince:t0}}};
 const late=summarize(doc,STUDY_BLOCKS,SUN,atTime(SUN,'12:00').getTime());
 assert.deepEqual([late.missed,late.pending],[1,5],'expired active counts as missed in the summary');
 const during=summarize(doc,STUDY_BLOCKS,SUN,atTime(SUN,'09:30').getTime());
 assert.deepEqual([during.missed,during.pending],[0,6],'while running, the block is not missed');
});

test('interleave round-robins courses, deadline order inside each course',()=>{
 const out=interleave([T('a','84102','2026-12-09'),T('b','84101','2026-12-08'),T('c','84102','2026-12-07'),T('d','84101','2026-12-10')]);
 assert.deepEqual(out.map(t=>t.id),['b','c','d','a']);
});

test('picker: five nearest deadlines, carry-overs first and never duplicated',()=>{
 const tasks=[T('a','84102','2026-12-10',1),T('b','84101','2026-12-07',2),T('c','84102','2026-12-08',3),T('d','84101','2026-12-09',4),T('e','84102','2026-12-11',5),T('f','84101','2026-12-12',6),T('g','84102','2026-12-06',7,'done')];
 const {pool,carryOvers}=pickerPool(tasks,{carryOverIds:['e']});
 assert.equal(carryOvers.length,1);
 assert.deepEqual(pool.map(t=>t.id),['e','b','c','d','a']);
 assert.ok(!pool.some(t=>t.id==='g'),'done tasks stay out');
 const all=pickerPool(tasks,{});
 assert.deepEqual(all.pool.map(t=>t.id),['b','c','d','a','e']);
});

test('assignBlocks fills blocks in interleaved order, empty pool leaves no blocks',()=>{
 const blocks=assignBlocks([T('a','84102','2026-12-07'),T('b','84101','2026-12-08')]);
 assert.deepEqual(Object.keys(blocks),['B1','B2']);
 assert.equal(blocks.B1.status,'pending');
 assert.deepEqual(assignBlocks([]),{});
});

test('focus seconds accrue from runningSince and survive a reload-shaped pause',()=>{
 const t0=atTime(SUN,'09:00').getTime();
 let r=startBlock({taskId:'a',status:'pending',focusSec:100,note:''},t0);
 assert.equal(r.status,'active');
 r=accrue(r,t0+30*1000);
 assert.equal(r.focusSec,130);
 const paused=pauseBlock(r,t0+90*1000);
 assert.deepEqual(paused,{taskId:'a',status:'pending',focusSec:190,note:''});
 assert.equal(accrue(paused,t0+3600*1000).focusSec,190,'paused blocks stop accruing');
});

test('summary counts done/missed/skipped and ignores lunch',()=>{
 const doc={blocks:{B1:{status:'done',focusSec:2400},B2:{status:'missed',focusSec:600},B3:{status:'skipped',focusSec:0}}};
 const s=summarize(doc);
 assert.deepEqual([s.done,s.missed,s.skipped,s.pending,s.focusSec],[1,1,1,3,3000]);
});

test('retention: day docs older than 90 days are pruned, newer kept',()=>{
 const now=parseDay(SUN).getTime();
 const docs={[SUN]:{},'2026-09-01':{},[dayKey(new Date(now-(RETENTION_DAYS-1)*24*3600*1000))]:{}};
 const stale=staleDayIds(docs,now);
 assert.deepEqual(stale,['2026-09-01']);
});

test('starter list: 15 tasks, all open, unique deadlines shape, config-driven',()=>{
 assert.equal(STARTER_TASKS.length,15);
 for(const t of STARTER_TASKS){assert.match(t.deadline,/^\d{4}-\d{2}-\d{2}$/);assert.ok(t.minutes>=15&&t.minutes<=600);assert.ok(t.title.length>3)}
 assert.ok(STARTER_TASKS.some(t=>t.course==='84102')&&STARTER_TASKS.some(t=>t.course==='84101'));
 const n=newTask({course:'84102',title:'x',minutes:50,deadline:'2026-12-06'},3);
 assert.deepEqual([n.schema,n.status,n.order],[1,'open',3]);
});

test('a block with no record that has ended is missed and reads as zero focus, so the day page does not crash',async()=>{
 const {recordedFocus}=await import('../src/study-day/model.js');
 const def=STUDY_BLOCKS[0];
 const noon=atTime(SUN,'23:00').getTime();
 assert.equal(classify(undefined,def,SUN,noon),'missed');
 assert.equal(recordedFocus(undefined),0);
 assert.equal(recordedFocus({focusSec:120}),120);
 const src=(await import('node:fs')).readFileSync(new URL('../src/study-day/StudyDay.jsx',import.meta.url),'utf8');
 assert.ok(!/fmtSec\(r\.focusSec/.test(src),'the missed-block line must not read focusSec from a record that can be missing');
});
