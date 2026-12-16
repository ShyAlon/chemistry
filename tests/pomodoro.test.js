import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createState,start,pause,reset,skip,tick,remaining,setSettings,parseStored,serialize,sanitizeSettings,formatClock,DEFAULT_SETTINGS} from '../src/pomodoro/logic.js';

const T0=new Date('2026-11-30T10:00:00').getTime(),MIN=60000;

test('defaults are 25/5, long 15 after 4, sound off',()=>{
 assert.deepEqual(DEFAULT_SETTINGS,{focus:25,rest:5,long:15,every:4,sound:false,soundKind:'bell',volume:60,alarmPlays:4,alarmGap:5,ambient:'off',ambientVolume:30});
 const s=createState(T0);
 assert.equal(s.mode,'focus');assert.equal(s.running,false);assert.equal(remaining(s,T0),25*MIN);
});

test('start, pause and resume keep the remaining time exactly',()=>{
 let s=start(createState(T0),T0);
 assert.equal(remaining(s,T0+10*MIN),15*MIN);
 s=pause(s,T0+10*MIN);
 assert.equal(s.running,false);assert.equal(remaining(s,T0+99*MIN),15*MIN); // paused time does not count
 s=start(s,T0+99*MIN);
 assert.equal(remaining(s,T0+99*MIN+5*MIN),10*MIN);
});

test('a focus round ends once, counts for today, and waits for the user to start the break',()=>{
 let s=start(createState(T0),T0);
 let r=tick(s,T0+24*MIN+59000);assert.equal(r.event,null);
 r=tick(s,T0+25*MIN);
 assert.equal(r.event,'focus-done');
 assert.equal(r.state.mode,'rest');assert.equal(r.state.running,false);
 assert.equal(r.state.today.count,1);assert.equal(remaining(r.state,T0+25*MIN),5*MIN);
 // ticking again does nothing (no double count)
 assert.equal(tick(r.state,T0+26*MIN).event,null);
});

test('late wake (locked phone for an hour) completes exactly one round',()=>{
 const s=start(createState(T0),T0);
 const r=tick(s,T0+60*MIN);
 assert.equal(r.event,'focus-done');assert.equal(r.state.today.count,1);
});

test('natural completion carries a marker; start, pauseless reset and skip clear it',()=>{
 let s=start(createState(T0),T0);
 const r=tick(s,T0+25*MIN);
 assert.deepEqual(r.state.completion,{end:T0+25*MIN,event:'focus-done'});
 assert.equal(start(r.state,T0+26*MIN).completion,null,'starting the break clears the marker');
 assert.equal(reset(r.state).completion,null,'reset clears the marker');
 assert.equal(skip(r.state,T0+26*MIN).completion,null,'skip is not a natural completion');
 const back=parseStored(serialize(r.state),T0+26*MIN);
 assert.deepEqual(back.completion,r.state.completion,'marker survives the storage round trip');
 assert.equal(parseStored(JSON.stringify({...JSON.parse(serialize(r.state)),completion:{end:'soon',event:'surprise'}}),T0).completion,null,'garbage markers are dropped');
});

test('long break comes after every 4th focus round, then the cycle restarts',()=>{
 let s=createState(T0),now=T0;
 const modes=[];
 for(let i=0;i<5;i++){
  s=start(s,now);now+=25*MIN;s=tick(s,now).state;modes.push(s.mode);
  s=start(s,now);now+=(s.mode==='long'?15:5)*MIN;s=tick(s,now).state; // finish the break
 }
 assert.deepEqual(modes,['rest','rest','rest','long','rest']);
 assert.equal(s.today.count,5);
});

test('skip moves to the next phase without counting a round',()=>{
 const s=skip(start(createState(T0),T0),T0+MIN);
 assert.equal(s.mode,'rest');assert.equal(s.today.count,0);assert.equal(s.running,false);
});

test('reset restores the full length of the current phase and keeps the count',()=>{
 let s=start(createState(T0),T0);s=tick(s,T0+25*MIN).state;           // 1 round counted, now rest
 s=reset(pause(start(s,T0+25*MIN),T0+27*MIN),T0+27*MIN);
 assert.equal(s.mode,'rest');assert.equal(remaining(s,T0+28*MIN),5*MIN);assert.equal(s.today.count,1);
});

test('today count rolls over at midnight',()=>{
 let s=start(createState(T0),T0);s=tick(s,T0+25*MIN).state;assert.equal(s.today.count,1);
 const next=T0+24*60*MIN;
 s=start(s,next);assert.equal(s.today.count,0);
});

test('settings are clamped; unknown values fall back to defaults',()=>{
 assert.deepEqual(sanitizeSettings({focus:0,rest:'x',long:999,every:1,sound:'yes'}),{focus:1,rest:5,long:90,every:2,sound:false,soundKind:'bell',volume:60,alarmPlays:4,alarmGap:5,ambient:'off',ambientVolume:30});
 assert.deepEqual(sanitizeSettings({focus:50,rest:10,long:20,every:3,sound:true}),{focus:50,rest:10,long:20,every:3,sound:true,soundKind:'bell',volume:60,alarmPlays:4,alarmGap:5,ambient:'off',ambientVolume:30});
 assert.deepEqual(sanitizeSettings({soundKind:'tap',volume:250}).volume,100);
 assert.equal(sanitizeSettings({soundKind:'tap',volume:-5}).volume,0);
 assert.equal(sanitizeSettings({soundKind:'laser'}).soundKind,'bell');
 assert.equal(sanitizeSettings({volume:'x'}).volume,60);
 assert.equal(sanitizeSettings({alarmPlays:9}).alarmPlays,6);
 assert.equal(sanitizeSettings({alarmPlays:0}).alarmPlays,1);
 assert.equal(sanitizeSettings({alarmGap:4}).alarmGap,5);
 assert.equal(sanitizeSettings({alarmGap:10}).alarmGap,10);
});

test('changing lengths re-arms an idle phase but never touches a running one',()=>{
 let s=setSettings(createState(T0),{...DEFAULT_SETTINGS,focus:50},T0);
 assert.equal(remaining(s,T0),50*MIN);
 let run=start(createState(T0),T0);
 run=setSettings(run,{...DEFAULT_SETTINGS,focus:50},T0+MIN);
 assert.equal(remaining(run,T0+MIN),24*MIN);
});

test('storage round trip restores a running timer by its end time, and rejects garbage',()=>{
 const s=start(createState(T0),T0);
 const back=parseStored(serialize(s),T0+5*MIN);
 assert.equal(back.running,true);assert.equal(remaining(back,T0+5*MIN),20*MIN);
 assert.equal(parseStored('not json',T0).mode,'focus');
 assert.equal(parseStored('{"mode":"hack","settings":{"focus":-5}}',T0).settings.focus,1);
 const paused=parseStored(serialize(pause(s,T0+10*MIN)),T0+50*MIN);
 assert.equal(remaining(paused,T0+50*MIN),15*MIN);
});

test('clock format',()=>{
 assert.equal(formatClock(25*MIN),'25:00');assert.equal(formatClock(61000),'01:01');assert.equal(formatClock(999),'00:01');assert.equal(formatClock(0),'00:00');
});

import {cueNotes,gainFor} from '../src/pomodoro/sound.js';
test('break cue rises, focus cue falls, for every sound',()=>{
 for(const k of ['bell','tap','tone','unknown']){
  const up=cueNotes(k,'break'),down=cueNotes(k,'focus');
  assert.ok(up[1][0]>up[0][0]&&down[1][0]<down[0][0]);
  assert.ok(up[0][1]<up[1][1]);
 }
});
test('volume maps to a gentle, even, capped gain and 0 is silent',()=>{
 assert.equal(gainFor(0),0);assert.ok(gainFor(100)<=0.35+1e-9);assert.ok(gainFor(50)<gainFor(100));assert.equal(gainFor('x'),0);
});

import {SCENES,ambientGain} from '../src/pomodoro/ambient.js';
test('ambient settings: off by default, unknown scenes fall back, volume clamped',()=>{
 assert.equal(DEFAULT_SETTINGS.ambient,'off');
 assert.equal(sanitizeSettings({ambient:'rain'}).ambient,'rain');
 assert.equal(sanitizeSettings({ambient:'thunder'}).ambient,'off');
 assert.equal(sanitizeSettings({ambientVolume:400}).ambientVolume,100);
 assert.equal(sanitizeSettings({ambientVolume:'x'}).ambientVolume,30);
 assert.equal(sanitizeSettings({}).ambient,'off');
});
test('every scene has a sound plan; ambient gain is silent at 0 and capped',()=>{
 for(const k of ['rain','spring','shore'])assert.ok(SCENES[k]&&SCENES[k].bed.freq>0);
 assert.ok(SCENES.shore.swell&&!SCENES.shore.dropMs,'shore swells like waves');
 assert.ok(SCENES.spring.dropMs&&SCENES.rain.dropMs,'rain and spring have drops and bubbles');
 assert.equal(ambientGain(0),0);assert.ok(ambientGain(100)<=0.6+1e-9);assert.ok(ambientGain(30)<ambientGain(60));
});
