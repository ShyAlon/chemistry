import test from 'node:test';
import assert from 'node:assert/strict';
import {assertResponse,assertTransport,assertHittable,assertAvailability} from '../scripts/lib/figure-control-proof.mjs';
const control=(a,b)=>({snapshots:[{value:0,committed:0,out:a,readout:'0',announced:'0'},{value:1,committed:1,out:b,readout:'1',announced:'1'}]});
const timeline=['previous','play','next','scrub','speed','replay'];
test('figure proof rejects an unwired range and a readout-only state change',()=>{
 assertResponse(control('left orbital','rotated orbital'),'working');
 const unwired=control('static drawing','static drawing');unwired.snapshots[1].committed=0;
 assert.throws(()=>assertResponse(unwired,'unwired'),/did not reach/);
 assert.throws(()=>assertResponse(control('same drawing','same drawing'),'state only'),/diagram\/readout did not/);
});
test('late-only response cannot cover an early enabled stage',()=>{
 assertResponse(control('left','right'),'late state');
 assert.throws(()=>assertResponse(control('left','left'),'early enabled stage'),/early enabled stage/);
 assert.throws(()=>assertAvailability({disabled:true,shouldBlock:true,hint:false,ignored:true},'no guidance'),/disabled control needs guidance/);
 assertAvailability({disabled:true,shouldBlock:true,hint:true,ignored:true},'correctly gated');
});
test('transport must move artwork, or be absent',()=>{
 assert.throws(()=>assertTransport({mode:'parameter-only',controls:timeline},'still showing transport'),/inert transport/);
 assert.throws(()=>assertTransport({mode:'timeline',enabled:timeline,views:[{position:0,view:'line'},{position:1,view:'line'}]},'stuck picture'),/without changing the artwork/);
 assertTransport({mode:'timeline',enabled:timeline,views:[{position:0,view:'line'},{position:1,view:'curve'}]},'valid');
});
test('mobile interaction proof rejects an overlay and clipping independently',()=>{
 assert.throws(()=>assertHittable({hit:false,inView:true},'overlay'),/covered/);
 assert.throws(()=>assertHittable({hit:true,inView:false},'viewport'),/clipped/);
 assertHittable({hit:true,inView:true},'visible');
});
