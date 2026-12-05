import test from 'node:test';
import assert from 'node:assert/strict';
import {realGasResult,REAL_EXAMPLES,KNOWN_GASES} from '../src/tools/real-gas-logic.js';
import {R} from '../src/tools/gas-logic.js';

const U={v:'L',n:'mol',t:'K'};
const pz=(vals,units=U,molar='')=>realGasResult({mode:'pz',vals,units,molar});
test('pressure and Z match the van der Waals equation',()=>{
 const r=pz({n:'1',v:'1',t:'300',a:'3.592',b:'0.04267'});
 const P=R*300/(1-0.04267)-3.592;assert.equal(r.status,'ok');assert.ok(Math.abs(r.answer-P)<1e-9);
 assert.ok(Math.abs(r.Z-P*1/(R*300))<1e-12);assert.ok(Math.abs(r.Pideal-R*300)<1e-9);
 assert.equal(r.answerText,'P = 22.12 atm, Z = 0.8987');
 // the equation itself holds: (P + a n²/V²)(V − nb) = nRT
 assert.ok(Math.abs((r.answer+3.592)*(1-0.04267)-R*300)<1e-9);
 // Z from the pressure equals Z from the closed form V/(V−nb) − an/(VRT)
 assert.ok(Math.abs(r.Z-(1/(1-0.04267)-3.592/(R*300)))<1e-12);
});
test('a from Z inverts the Z formula',()=>{
 const r=realGasResult({mode:'a',vals:{n:'1',v:'1',t:'300',b:'0.0400',z:'0.950'},units:U});
 assert.equal(r.status,'ok');const a=r.answer;
 assert.ok(Math.abs(1/(1-0.04)-a/(R*300)-0.95)<1e-12);assert.equal(r.answerText,'a = 2.257 L²·atm/mol²');
 // round trip through the pressure mode
 const back=pz({n:'1',v:'1',t:'300',a:String(a),b:'0.04'});assert.ok(Math.abs(back.Z-0.95)<1e-9);
});
test('steps substitute numbers with units',()=>{
 const r=pz({n:'1',v:'1',t:'300',a:'3.592',b:'0.04267'});
 assert.equal(r.steps.length,7);
 assert.equal(r.steps[2].lines[0],'V − nb = 1 L − 1 mol × 0.04267 L/mol = 0.95733 L');
 assert.equal(r.steps[3].lines[0],'nRT / (V − nb) = (1 mol × 0.08206 L·atm/(mol·K) × 300 K) / 0.95733 L = 25.7153 atm');
 assert.equal(r.steps[4].lines[0],'an² / V² = (3.592 L²·atm/mol² × (1 mol)²) / (1 L)² = 3.592 atm');
 assert.equal(r.steps[5].lines[0],'P = 25.7153 atm − 3.592 atm = 22.12 atm');
});
test('units: grams, mL and Celsius',()=>{
 const r=pz({n:'44',v:'1000',t:'27',a:'3.592',b:'0.04267'},{v:'mL',n:'g',t:'°C'},'44');
 assert.equal(r.status,'ok');assert.deepEqual(r.steps[1].lines,['n = 44 g ÷ 44 g/mol = 1 mol','V = 1000 mL ÷ 1000 = 1 L','T = 27 °C + 273.15 = 300.15 K']);
});
test('validation',()=>{
 assert.equal(realGasResult({mode:'pz',vals:{},units:U}).status,'empty');
 assert.deepEqual(pz({n:'1',v:'1'}).missing,['t','a','b']);
 assert.equal(pz({n:'1',v:'0.04',t:'300',a:'3.592',b:'0.04267'}).bad[0].why,'nb');
 assert.equal(pz({n:'1',v:'1',t:'300',a:'3,592',b:'0.04267'}).bad[0].why,'thousands');
 assert.equal(pz({n:'1',v:'1',t:'0',a:'3.592',b:'0.04267'}).bad[0].why,'zero');
 assert.equal(pz({n:'1',v:'1',t:'300',a:'x',b:'0.04267'}).bad[0].why,'num');
 assert.equal(pz({n:'1',v:'1',t:'300',a:'0,5',b:'0,0427'}).status,'ok');
 const hi=realGasResult({mode:'a',vals:{n:'1',v:'1',t:'300',b:'0.04',z:'1.2'},units:U}).bad[0];
 assert.equal(hi.why,'range');assert.ok(Math.abs(hi.bound-1/0.96)<1e-12);
 assert.equal(realGasResult({mode:'a',vals:{n:'1',v:'1',t:'300',b:'0.04',z:'1.0416'},units:U}).status,'ok');
 assert.equal(realGasResult({mode:'a',vals:{n:'1',v:'1',t:'300',b:'0.04',z:'1.0417'},units:U}).bad[0].why,'range');
 const low=pz({n:'1',v:'1',t:'20',a:'3.592',b:'0.04267'});assert.equal(low.warn,'negative');
});
test('examples and course gases work',()=>{
 for(const e of REAL_EXAMPLES)assert.equal(realGasResult(e).status,'ok',e.id);
 for(const g of KNOWN_GASES)assert.equal(pz({n:'1',v:'10',t:'300',a:g.a,b:g.b}).status,'ok',g.id);
});
test('the a-from-Z example matches the course exercise',()=>{const r=realGasResult(REAL_EXAMPLES.find(e=>e.id==='a'));assert.equal(r.answerText,'a = 3.467 L²·atm/mol²');});
test('n from a measured pressure: NH3 exercise, root satisfies the equation',()=>{
 const U2={v:'L',n:'mol',t:'K',p:'atm'};
 const r=realGasResult({mode:'n',vals:{p:'3.72',v:'8.50',t:'297.15',a:'4.170',b:'0.03707'},units:U2});
 assert.equal(r.status,'ok');assert.equal(r.answerText,'n = 1.324 mol');
 const n=r.answer;assert.ok(Math.abs((3.72+4.170*n*n/72.25)*(8.5-n*0.03707)-n*R*297.15)<1e-9);
 assert.ok(r.iterations);assert.ok(r.Z>0.97&&r.Z<0.99);
 // below the critical temperature the cubic has three roots; the gas root is the smallest
 assert.equal(r.roots.length,3);assert.equal(r.roots[0],n);assert.equal(r.warn,'multi');
});
test('n solve: single root at high temperature, units, validation',()=>{
 const U2={v:'L',n:'mol',t:'K',p:'atm'};
 const hot=realGasResult({mode:'n',vals:{p:'30',v:'0.1',t:'600',a:'3.592',b:'0.04267'},units:U2});
 assert.equal(hot.status,'ok');assert.equal(hot.roots.length,1);assert.equal(hot.warn,'');
 const kpa=realGasResult({mode:'n',vals:{p:'376.9',v:'8.50',t:'24.00',a:'4.170',b:'0.03707'},units:{...U2,p:'kPa',t:'°C'}});
 assert.equal(kpa.status,'ok');assert.ok(Math.abs(kpa.answer-1.324)<0.01);
 assert.equal(realGasResult({mode:'n',vals:{p:'3.72',v:'8.5'},units:U2}).status,'need');
 assert.equal(realGasResult({mode:'n',vals:{p:'-1',v:'8.5',t:'300',a:'4',b:'0.03'},units:U2}).status,'invalid');
 assert.equal(realGasResult({mode:'n',vals:{p:'3,72',v:'8.5',t:'300',a:'4',b:'0.03'},units:U2}).status,'ok');
});
test('n solve at very low pressure finds the gas root, Z near 1',()=>{
 const U2={v:'L',n:'mol',t:'K',p:'atm'};
 const cases=[['3.592','0.04267','1','300'],['4.170','0.03707','8.5','300'],['4.170','0.03707','8.50','297.15'],['0.0341','0.0237','2','100']];
 for(const [a,b,v,t] of cases)for(const p of ['0.0001','0.01','0.05','0.1']){
  const r=realGasResult({mode:'n',vals:{p,v,t,a,b},units:U2});
  assert.equal(r.status,'ok',`${a} ${p}`);
  const ideal=+p*+v/(R*+t);assert.ok(Math.abs(r.answer-ideal)/ideal<0.02,`${a} P=${p} n=${r.answer} ideal=${ideal}`);
  assert.ok(r.Z>0.98&&r.Z<1.02,`Z ${r.Z}`);assert.equal(r.roots[0],r.answer);
  assert.ok(Math.abs((+p+ +a*r.answer**2/(+v)**2)*(+v-r.answer*+b)-r.answer*R*+t)<1e-9*Math.max(1,+p*+v));
 }
});
