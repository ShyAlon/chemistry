import test from 'node:test';
import assert from 'node:assert/strict';
import {moResult,compareResult,parseSpecies} from '../src/tools/mo-logic.js';
const R=s=>moResult(s);
test('bond orders and magnetism of the course species',()=>{
 const want={'H2':[1,0],'He2+':[0.5,1],'He2':[0,0],'Li2':[1,0],'Be2':[0,0],'Be2+':[0.5,1],'B2':[1,2],'C2':[2,0],'N2':[3,0],'O2':[2,2],'F2':[1,0],'Ne2':[0,0],
  'CO':[3,0],'NO':[2.5,1],'NO+':[3,0],'CO+':[2.5,1],'CO-':[2.5,1],'CN-':[3,0],'N2+':[2.5,1],'O2-':[1.5,1],'O2^2-':[1,0]};
 for(const [k,[bo,u]] of Object.entries(want)){const r=R(k);assert.equal(r.status,'ok',k);assert.equal(r.bo,bo,k+' BO');assert.equal(r.unpaired,u,k+' unpaired')}
});
test('orbital order family: CN and BN use N2, O/F/Ne use O2',()=>{
 assert.equal(R('CN-').family,'N2');assert.equal(R('BN').family,'N2');assert.equal(R('CO').family,'O2');
 assert.equal(R('NO').family,'O2');assert.equal(R('O2').family,'O2');assert.equal(R('H2').family,'s');
});
test('parsing variants give the same species',()=>{
 for(const v of ['O2-','O₂⁻','o2-'.replace('o','O'),'O2 -'])assert.equal(R(v).formula,'O₂⁻',v);
 assert.equal(R('O2^2-').charge,-2);assert.equal(R('O22-').charge,-2);assert.equal(R('CO+').charge,1);
 assert.equal(parseSpecies('').empty,true);
});
test('unsupported and bad input is rejected with a reason',()=>{
 assert.equal(R('HF').reason,'periods');assert.equal(R('CNe').reason,'noble');assert.notEqual(R('Xx2').status,'ok');assert.equal(R('XeF').reason,'atoms');
 assert.equal(R('H2^2+').reason,'none');assert.equal(R('N2^7-').reason,'many');assert.equal(R('N2!').status,'bad');
});
test('heteronuclear: more electronegative atom is lower',()=>{assert.equal(R('CO').lower,'O');assert.equal(R('NO').lower,'O');assert.equal(R('CN-').lower,'N')});
test('compare: ion against neutral',()=>{
 const c=compareResult('O2','O2-');assert.equal(c.status,'ok');assert.ok(c.change.includes('π*2p'));
 const d=compareResult('NO','NO+');assert.ok(d.lines.join(' ').includes('NO'));
 assert.equal(compareResult('N2','zz').status,'second');
});
test('five steps in Hebrew',()=>{const r=R('N2');assert.equal(r.steps.length,5);assert.ok(r.steps.every(s=>s.title&&s.why))});
test('heteronuclear pairs with H, Li or Be are outside the course; homonuclear stay',()=>{
 for(const f of ['LiF','BeO','HHe','BeB','LiBe'])assert.equal(R(f).reason,'lowz',f);
 for(const f of ['H2','Li2','Be2'])assert.equal(R(f).status,'ok',f);
});
test('three atoms and ambiguous charges are not misread',()=>{
 assert.equal(R('CO2').status,'bad');assert.equal(R('NO2-').status,'bad');assert.equal(R('NO^2-').charge,-2);assert.equal(R('NO-').charge,-1);
});
test('compare: length claim only for the same atom pair',()=>{
 const same=compareResult('N2','N2+').lines.join(' ');assert.ok(same.includes('קצר'));
 for(const [a,b] of [['H2','N2'],['NO','CO'],['CO','N2']]){const t=compareResult(a,b).lines.join(' ');assert.ok(!t.includes('קצר'),a+b);assert.ok(t.includes('אי אפשר לדרג'),a+b)}
});
