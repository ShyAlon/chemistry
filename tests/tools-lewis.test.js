import test from 'node:test';
import assert from 'node:assert/strict';
import {normalizeFormula,lewisResult,resonanceForms,EXAMPLES} from '../src/tools/lewis-logic.js';
import {checkStructure} from '../src/lewis.js';
import {parseToolsRoute,filterTools} from '../src/tools/vsepr-logic.js';

test('typed formulas become engine formulas', () => {
 const cases={'CO3^2-':'CO₃²⁻','CO3 2-':'CO₃²⁻','SO4^2−':'SO₄²⁻','NH4+':'NH₄⁺','NO3-':'NO₃⁻','H2O':'H₂O','CO₃²⁻':'CO₃²⁻','Al^3+':'Al³⁺',' h2o ':'h₂o'};
 for(const [a,b] of Object.entries(cases))assert.equal(normalizeFormula(a),b,a);
 assert.equal(normalizeFormula(''),'');
});
test('resonance forms: counts and validity for the four approved ions', () => {
 const n={'CO₃²⁻':3,'NO₃⁻':3,'SO₄²⁻':6,'O₃':2};
 for(const [f,k] of Object.entries(n)){
  const r=lewisResult(f);assert.equal(r.status,'ok',f);assert.equal(r.forms.length,k,f);assert.equal(r.resonance,true);
  for(const form of r.forms)assert.deepEqual(checkStructure(form,f),[],f);
  const keys=new Set(r.forms.map(x=>x.bonds.map(b=>b.join('-')).join('|')));assert.equal(keys.size,k,f+' forms are distinct');
 }
});
test('non-resonant and special cases', () => {
 for(const f of ['H₂O','CO₂','NH₃','CH₄','NH₄⁺','XeF₄','PCl₅']){const r=lewisResult(f);assert.equal(r.status,'ok',f);assert.equal(r.forms.length,1,f);assert.equal(r.resonance,false,f)}
 assert.equal(lewisResult('NaCl').status,'ionic');assert.equal(lewisResult('xx').status,'unreadable');assert.equal(lewisResult('').status,'empty');
 assert.equal(lewisResult('Fe^2+').status,'metalion');
});
test('every example works and the steps add up', () => {
 for(const f of EXAMPLES){const r=lewisResult(f);assert.equal(r.status,'ok',f);assert.ok(r.steps.length>=4);
  const total=Number(/= (\d+)$/.exec(r.steps[0].line)[1]);const st=r.forms[0];
  assert.equal(total,st.atoms.reduce((a,t)=>a+t.lone,0)+2*st.bonds.reduce((a,b)=>a+b[2],0),f);}
});
test('route and filter know the Lewis tool', () => {
 assert.deepEqual(parseToolsRoute('/tools/lewis/CO₃²⁻'),{tool:'lewis',formula:'CO₃²⁻'});assert.deepEqual(parseToolsRoute('tools/lewis'),{tool:'lewis',formula:''});
 assert.equal(filterTools('לואיס').length,1);assert.equal(filterTools('תהודה').length,1);assert.equal(filterTools('').length,3);
});
test('step wording is right for chains, radicals and single electrons', () => {
 const h2o2=lewisResult('H₂O₂');assert.equal(h2o2.status,'ok');assert.match(h2o2.steps[1].title,/השלד/);assert.match(h2o2.steps[1].line,/^4 אטומים, 3 קשרים, בלי אטום מרכזי יחיד$/);
 assert.equal(lewisResult('Cl⁻').steps[1].title,'אטום בודד');const co2=lewisResult('CO₂');assert.match(co2.steps[1].line,/^C: 2 אטומים קשורים$/);
 for(const f of EXAMPLES.concat(['NO','NO₂','HCN','H₂O₂','C₂H₆'])){const r=lewisResult(f);if(r.status!=='ok')continue;
  for(const st of r.steps)assert.doesNotMatch(st.line+st.why,/\d\.5|1 זוגות|(^|\D)1 אלקטרונים/,f);}
 const no=lewisResult('NO');if(no.status==='ok')assert.match(no.steps[2].line,/אלקטרון אחד לא קושר|\d+ אלקטרונים לא קושרים/);
});
test('lines without Hebrew are rendered as one left-to-right run', () => {
 const r=lewisResult('NO₃⁻');const fc=r.steps[3].line;assert.doesNotMatch(fc,/[א-ת]/);assert.match(fc,/N \+1/);assert.match(fc,/O −1/);
});

test('skeleton wording does not call branched molecules a chain',()=>{for(const f of ['C2H6','CH3OH','N2H4','H2O2']){const r=lewisResult(f);const s=JSON.stringify(r.steps[1]);assert.ok(!s.includes('שרשרת'),f);assert.ok(s.includes('בלי אטום מרכזי יחיד'),f)}});
