import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {inlineFormulaMatches} from '../src/inline-formula-terms.js';
import {symbolRows} from '../src/symbols.js';
const theory=JSON.parse(readFileSync(new URL('../src/content/general-chemistry-2/topics/E9.json',import.meta.url))).content.theory;
const exact='ΔS = ΔH_tr / T_tr';

test('only the isolated phase-transition equation on the actual E9 lesson is recognized',()=>{
 const all=theory.flatMap(block=>inlineFormulaMatches(block.text).map(match=>({block,...match})));
 assert.equal(all.length,1);const [{block,start,end,source,formula}]=all;
 assert.equal(block.id,'E9-t16');assert.equal(block.text.slice(start,end),source);assert.equal(source,exact);assert.equal(block.text[end],'.');
 assert.deepEqual(symbolRows(formula.symbols).map(([label])=>label),['ΔS_tr','ΔH_tr','T_tr']);
 assert.equal(formula.supplements[0].label,'ΔS');
});
test('a new lesson needs no placement, type annotations or rendering options',()=>{
 const text='במעבר מתאימים את האנתלפיה, ולכן ΔS=ΔH_tr/T_tr. במקרה אחר: '+exact+'.';
 const matches=inlineFormulaMatches(text);
 assert.deepEqual(matches.map(({start,end})=>text.slice(start,end)),['ΔS=ΔH_tr/T_tr',exact]);
 assert.equal(matches[0].formula,matches[1].formula);
});
test('longer math, bare symbols, unrelated equations, ambiguous markup and substitutions remain plain',()=>{
 for(const value of [
  `סכום: ${exact} + C.`,`הצבה: ${exact} ≈ 22.0 J/(mol·K).`,`הצבה: a + ${exact}.`,`הקשר (${exact}) נבחן.`,
  'נוסחה: S°(T) = ∫₀ᵀ (C_p / T) dT + Σ (ΔH_tr / T_tr).','יחס: ΔH_tr / T_tr.','דוגמה: ΔS_fus = 6010 / 273.15 ≈ 22.0 J/(mol·K).',
  'נוסחה אחרת: ΔS = q_rev / T.','תו שונה: ΔS = ΔH_TR / T_tr.',`קוד: \`${exact}\`.`,`<a>${exact}</a>`,`[מתמטיקה](${exact})`,`$${exact}$`,
  `כיוון: \u2066${exact}\u2069`,undefined,
 ])assert.deepEqual(inlineFormulaMatches(value),[],String(value));
});
