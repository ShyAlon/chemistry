import assert from 'node:assert/strict';
const transport=['previous','play','next','scrub','speed','replay'];
export function assertResponse({snapshots},label){
 assert.ok(new Set(snapshots.map(s=>s.value)).size>=2,label+' needs two distinct legal inputs');
 assert.ok(snapshots.every(s=>s.value===s.committed),label+' input did not reach the figure');
 assert.ok(snapshots.every(s=>s.readout===s.announced),label+' visible and announced values disagree: '+JSON.stringify(snapshots.map(s=>[s.readout,s.announced])));
 assert.ok(snapshots.every(s=>!s.numeric||Math.abs(parseFloat(s.readout)-s.value)<1e-9),label+' readout rounded away the selected precision');
 assert.ok(new Set(snapshots.map(s=>s.out)).size>=2,label+' input changed but the diagram/readout did not');
}
export function assertHittable(p,label){assert.ok(p?.hit&&p.inView,label+' is covered, clipped or outside the viewport')}
export function assertAvailability(p,label){
 assert.equal(p.disabled,p.shouldBlock,label+' control availability');
 if(p.shouldBlock)assert.ok(p.hint&&p.ignored,label+' disabled control needs guidance and must ignore changes');
}
export function assertTransport(p,label){
 if(p.mode==='parameter-only'){assert.deepEqual(p.controls,[],label+' parameter-only figure advertises inert transport');return;}
 if(p.conditional){assert.deepEqual(p.controls,[],label+' transport should not show in the inactive case');assert.ok(p.hint,label+' conditional transport needs guidance')}
 assert.deepEqual(p.enabled,transport,label+' timeline transport inventory');
 assert.ok(new Set(p.views.map(p=>p.position)).size>=2,label+' timeline does not move');
 assert.ok(new Set(p.views.map(p=>p.view)).size>=2,label+' timeline moves without changing the artwork');
}
