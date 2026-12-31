import test from 'node:test';
import assert from 'node:assert/strict';
import {complexes,geometries,edtaDonors} from '../src/inorganic19-figure-data.js';

// The lesson's figures draw a complex by walking its site list, so a wrong count
// would show the wrong number of ligands without any code change. Count them.
test('every complex draws exactly as many ligands as its coordination number',()=>{
 for(const c of complexes){
  assert.equal(c.sites.length,c.cn,c.formula+' draws '+c.sites.length+' ligands for CN '+c.cn);
  assert.equal(new Set(c.sites.map(s=>s.join(','))).size,c.sites.length,c.formula+' has two ligands on one point');
 }
 assert.equal(complexes.length,3);
});

test('every geometry draws the coordination number it names',()=>{
 for(const g of geometries){
  assert.equal(g.angles.length,g.cn,g.id+' draws '+g.angles.length+' sites for CN '+g.cn);
  assert.equal(new Set(g.angles).size,g.angles.length,g.id+' repeats an angle');
 }
 assert.deepEqual(geometries.map(g=>g.cn),[2,4,4,6]);
});

test('EDTA is drawn hexadentate with two nitrogen and four oxygen donors',()=>{
 assert.equal(edtaDonors.length,6);
 assert.equal(edtaDonors.filter(d=>d==='N').length,2);
 assert.equal(edtaDonors.filter(d=>d==='O').length,4);
});
