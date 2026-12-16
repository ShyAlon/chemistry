import test from 'node:test';
import assert from 'node:assert/strict';
import {startAlarm} from '../src/pomodoro/alarm.js';

function setup(start,plays=4,gap=5000){
 let time=start,seq=0;
 const queue=new Map(),sounds=[],stopped=[],active=[];
 const stop=startAlarm({end:0,plays,gap,now:()=>time,onActive:v=>active.push(v),
  play:()=>{sounds.push(time);return()=>stopped.push(time);},
  after:(fn,delay)=>{queue.set(++seq,{fn,due:time+delay});return seq;},clear:id=>queue.delete(id)});
 const advance=to=>{time=to;for(const [id,item] of [...queue])if(item.due<=time){queue.delete(id);item.fn();}};
 return {stop,advance,sounds,stopped,active};
}

test('default alarm plays four original cues at five-second intervals then clears active state',()=>{
 const r=setup(0);for(const t of [4999,5000,10000,15000,17000])r.advance(t);
 assert.deepEqual(r.sounds,[0,5000,10000,15000]);assert.deepEqual(r.active,[true,false]);
});
test('a normal late UI tick preserves the selected gap after the first sound',()=>{
 const r=setup(700,3,3000);r.advance(3699);r.advance(3700);r.advance(6700);assert.deepEqual(r.sounds,[700,3700,6700]);
});
test('Stop cuts the current voice and cancels future cues immediately',()=>{
 const r=setup(0,6,3000);r.advance(400);r.stop();r.stop();r.advance(20000);
 assert.deepEqual(r.sounds,[0]);assert.deepEqual(r.stopped,[400]);assert.deepEqual(r.active,[true,false]);
});
test('late or throttled execution skips stale slots, never plays a burst, and never rings hours later',()=>{
 const r=setup(8200);r.advance(10000);r.advance(21500);assert.deepEqual(r.sounds,[10000]);assert.deepEqual(r.active,[true,false]);
 const frozen=setup(0);frozen.advance(10010);frozen.advance(15000);assert.deepEqual(frozen.sounds,[0,10010,15000]);
 const stale=setup(7200000);stale.advance(7300000);assert.deepEqual(stale.sounds,[]);assert.deepEqual(stale.active,[]);
});
test('one play leaves the existing one-shot experience available',()=>{
 const r=setup(0,1,10000);r.advance(1000);r.advance(1800);r.advance(20000);
 assert.deepEqual(r.sounds,[0]);assert.deepEqual(r.active,[true,false]);
});
