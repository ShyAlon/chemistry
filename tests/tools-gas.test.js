import test from 'node:test';
import assert from 'node:assert/strict';
import {gasResult,fmt,parseNum,R,EXAMPLES,UNITS} from '../src/tools/gas-logic.js';
import {parseToolsRoute,filterTools} from '../src/tools/vsepr-logic.js';

const U={p:'atm',v:'L',n:'mol',t:'K'};
test('each unknown matches PV = nRT',()=>{
 const p=gasResult({unknown:'p',vals:{v:'5',n:'2',t:'300'},units:U});assert.equal(p.status,'ok');assert.ok(Math.abs(p.answer-2*R*300/5)<1e-9);
 const v=gasResult({unknown:'v',vals:{p:'2',n:'1',t:'273.15'},units:U});assert.ok(Math.abs(v.answer-R*273.15/2)<1e-9);
 const n=gasResult({unknown:'n',vals:{p:'1',v:'24.63',t:'300'},units:U});assert.ok(Math.abs(n.answer-24.63/(R*300))<1e-9);
 const t=gasResult({unknown:'t',vals:{p:'1',v:'22.41',n:'1'},units:U});assert.ok(Math.abs(t.answer-22.41/R)<1e-9);
});
test('units convert to atm, L, mol, K and back',()=>{
 const r=gasResult({unknown:'v',vals:{p:'760',n:'16',t:'25'},units:{p:'mmHg',v:'mL',n:'g',t:'°C'},molar:'32'});
 assert.equal(r.status,'ok');assert.equal(r.answerText,'V = 12230 mL');
 assert.deepEqual(r.steps[1].lines,['P = 760 mmHg ÷ 760 = 1 atm','n = 16 g ÷ 32 g/mol = 0.5 mol','T = 25 °C + 273.15 = 298.15 K']);
 const k=gasResult({unknown:'p',vals:{v:'1',n:'0.04',t:'300'},units:{...U,p:'kPa'}});
 assert.ok(Math.abs(k.answer-0.04*R*300*101.325)<1e-6);
 const b=gasResult({unknown:'p',vals:{v:'1',n:'1',t:'300'},units:{...U,p:'bar'}});assert.ok(Math.abs(b.answer-R*300/0.986923)<1e-6);
 const c=gasResult({unknown:'t',vals:{p:'1',v:'22.41',n:'1'},units:{...U,t:'°C'}});assert.match(c.steps[3].lines[1],/− 273\.15 = −0\.05714 °C$/);
});
test('steps substitute the numbers with units, and the result line is last',()=>{
 const r=gasResult({unknown:'p',vals:{v:'5',n:'2',t:'300'},units:U});
 assert.equal(r.steps.length,4);assert.deepEqual(r.steps[0].lines,['PV = nRT','P = nRT / V','R = 0.08206 L·atm/(mol·K)']);
 assert.equal(r.steps[2].lines[0],'P = (2 mol × 0.08206 L·atm/(mol·K) × 300 K) / 5 L');
 assert.equal(r.steps[3].lines[0],'P = 9.847 atm');assert.deepEqual(r.steps[1].lines,['כל הערכים כבר ביחידות של R']);
 for(const s of r.steps.flatMap(s=>s.lines))assert.ok(!/[א-ת]/.test(s)||s==='כל הערכים כבר ביחידות של R');
});
test('empty, missing and invalid inputs',()=>{
 assert.equal(gasResult({unknown:'v',vals:{},units:U}).status,'empty');
 const need=gasResult({unknown:'v',vals:{p:'1'},units:U});assert.equal(need.status,'need');assert.deepEqual(need.missing,['n','t']);
 assert.equal(gasResult({unknown:'v',vals:{p:'-1',n:'1',t:'300'},units:U}).bad[0].why,'pos');
 assert.equal(gasResult({unknown:'v',vals:{p:'x',n:'1',t:'300'},units:U}).bad[0].why,'num');
 assert.equal(gasResult({unknown:'v',vals:{p:'1',n:'1',t:'0'},units:U}).bad[0].why,'zero');
 assert.equal(gasResult({unknown:'v',vals:{p:'1',n:'1',t:'-300'},units:{...U,t:'°C'}}).bad[0].why,'zero');
 assert.equal(gasResult({unknown:'v',vals:{p:'1',n:'8',t:'300'},units:{...U,n:'g'}}).bad[0].k,'molar');
 assert.equal(gasResult({unknown:'v',vals:{p:'1,5',n:'1',t:'300'},units:U}).status,'ok');
});
test('number formatting',()=>{
 assert.equal(fmt(22.4141,4),'22.41');assert.equal(fmt(0.5),'0.5');assert.equal(fmt(-0.05714,4),'−0.05714');assert.equal(fmt(1234567,4),'1.235×10⁶');assert.equal(fmt(0.0000123,3),'1.23×10⁻⁵');
 assert.ok(Number.isNaN(parseNum('1.2.3')));assert.equal(parseNum(' 2,5 '),2.5);
});
test('examples compute, route and landing card exist',()=>{
 for(const e of EXAMPLES)assert.equal(gasResult(e).status,'ok',e.id);
 assert.deepEqual(parseToolsRoute('tools/gas'),{tool:'gas'});assert.equal(filterTools('PV').length,1);assert.equal(filterTools('גז')[0].id,'gas');
 assert.equal(UNITS.p.length,4);
});
test('inputs that could be misread are rejected, not guessed',()=>{
 const why=v=>{const r=gasResult({unknown:'v',vals:{p:v,n:'1',t:'300'},units:U});return r.status==='ok'?'ok':r.bad[0].why};
 for(const v of ['1,000','10,000','100,500','12,345.6','1.000,5','1,000,000','1 000','+1 000,5','0,500,000'])assert.equal(why(v),'thousands',v);
 for(const v of ['1,5','1.5','1,0000','1000','.5','2.','1e3','1,','0,500','0,250','0,001','00,500'])assert.equal(why(v),'ok',v);
 for(const v of ['1.2.3','1,2,3','5 atm','abc','--1','1e','١٢'])assert.equal(why(v),'num',v);
 assert.equal(gasResult({unknown:'v',vals:{p:'1',n:'8,000',t:'300'},units:{...U,n:'g'},molar:'32'}).bad[0].why,'thousands');
 assert.equal(gasResult({unknown:'v',vals:{p:'1',n:'8',t:'300'},units:{...U,n:'g'},molar:'1,000'}).bad[0].why,'thousands');
 assert.equal(gasResult({unknown:'v',vals:{p:'1',n:'8',t:'300'},units:{...U,n:'g'},molar:'0,500'}).status,'ok');
});
