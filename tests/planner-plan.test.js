import test from 'node:test';
import assert from 'node:assert/strict';
import {proposePlan,freeSlots,DEFAULT_SETTINGS,validSettings,toMin,fromMin} from '../src/planner/plan.js';
import {buildICS,fold} from '../src/planner/ics.js';
const ev=(id,date,kind='exam',title='GC1')=>({id,title,kind,course:'84101',date,time:''});
const all={...DEFAULT_SETTINGS,days:[0,1,2,3,4,5,6]};
test('time helpers round-trip and settings validate',()=>{
 assert.equal(toMin('17:30'),1050);assert.equal(fromMin(1050),'17:30');assert.ok(validSettings(DEFAULT_SETTINGS));
 assert.ok(!validSettings({...DEFAULT_SETTINGS,start:'21:00',end:'17:00'}));assert.ok(!validSettings({...DEFAULT_SETTINGS,blockMinutes:5}));assert.ok(!validSettings({...DEFAULT_SETTINGS,days:[7]}));assert.ok(!validSettings({...DEFAULT_SETTINGS,days:[]}));
});
test('free slots skip busy intervals',()=>{
 const s=freeSlots('2026-12-02',all,[{date:'2026-12-02',start:'18:00',end:'18:30'}]);
 assert.deepEqual(s.map(x=>x.start),['17:00','19:00','20:00']);
 assert.equal(freeSlots('2026-12-02',all,[{date:'2026-12-03',start:'17:00',end:'21:00'}]).length,4);
});
test('plan works back from the date, never on or after it, and never double-books',()=>{
 const r=proposePlan({events:[ev('a','2026-12-10')],today:'2026-12-01',settings:all});
 assert.equal(r.blocks.length,6);assert.ok(r.blocks.every(b=>b.date>'2026-12-01'&&b.date<'2026-12-10'));
 assert.equal(new Set(r.blocks.map(b=>b.date+b.start)).size,6);assert.deepEqual(r.short,{});
 const perDay={};for(const b of r.blocks)perDay[b.date]=(perDay[b.date]||0)+1;assert.ok(Object.values(perDay).every(n=>n<=2));
 assert.equal(new Set(r.blocks.map(b=>b.date)).size,6,'spread over six different days when available');
});
test('two events share days without overlap and respect maxPerDay',()=>{
 const r=proposePlan({events:[ev('a','2026-12-03'),ev('b','2026-12-04','quiz','Q')],today:'2026-12-01',settings:{...all,maxPerDay:2}});
 const k=new Set(r.blocks.map(b=>b.date+b.start));assert.equal(k.size,r.blocks.length);
 const perDay={};for(const b of r.blocks)perDay[b.date]=(perDay[b.date]||0)+1;assert.ok(Object.values(perDay).every(n=>n<=2));
 assert.ok(r.short.a>0||r.short.b>0,'not enough room is reported, not hidden');
});
test('busy time and non-study days are avoided; tomorrow-exam uses today',()=>{
 const busy=[{date:'2026-12-02',start:'17:00',end:'21:00'}];
 const r=proposePlan({events:[ev('a','2026-12-05')],today:'2026-12-01',settings:all,busy});
 assert.ok(r.blocks.every(b=>b.date!=='2026-12-02'));
 const w=proposePlan({events:[ev('a','2026-12-09')],today:'2026-12-01',settings:{...all,days:[1]}});
 assert.ok(w.blocks.every(b=>new Date(b.date+'T00:00:00Z').getUTCDay()===1));
 const t=proposePlan({events:[ev('a','2026-12-02')],today:'2026-12-01',settings:all});assert.ok(t.blocks.length>0&&t.blocks.every(b=>b.date==='2026-12-01'));
});
test('past events and bad settings give nothing; output is deterministic',()=>{
 assert.deepEqual(proposePlan({events:[ev('a','2026-11-30')],today:'2026-12-01',settings:all}).blocks,[]);
 assert.equal(proposePlan({events:[],today:'2026-12-01',settings:{...all,blockMinutes:1}}).error,'settings');
 const a=proposePlan({events:[ev('a','2026-12-10')],today:'2026-12-01',settings:all}),b=proposePlan({events:[ev('a','2026-12-10')],today:'2026-12-01',settings:all});assert.deepEqual(a,b);
});
test('ICS output is well formed: CRLF, folded lines, escaped text, stable UIDs',()=>{
 const blocks=[{date:'2026-12-02',start:'17:00',end:'18:00',eventId:'a',title:'כימיה, כללית; סיום'}];
 const t=buildICS(blocks,{now:new Date('2026-12-01T08:00:00Z')});
 assert.ok(t.startsWith('BEGIN:VCALENDAR\r\n')&&t.endsWith('END:VCALENDAR\r\n'));
 assert.ok(t.includes('DTSTART:20261202T170000\r\n')&&t.includes('DTEND:20261202T180000\r\n')&&t.includes('DTSTAMP:20261201T080000Z'));
 assert.ok(t.includes('\\,')&&t.includes('\\;'));
 for(const l of t.split('\r\n'))assert.ok(new TextEncoder().encode(l).length<=75,l);
 assert.equal(t,buildICS(blocks,{now:new Date('2026-12-01T08:00:00Z')}));
 const unfolded=t.replace(/\r\n /g,'');assert.ok(unfolded.includes('SUMMARY:לימוד: כימיה\\, כללית\\; סיום'));
 assert.equal(fold('a'.repeat(200)).split('\r\n').length,3);
});
