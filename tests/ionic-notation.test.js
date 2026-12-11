import test from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {ionicNotation} from '../src/ionic-notation.js';
import {FormulaCard} from '../src/element-pills.js';

test('ionic notation preserves ion groups, charges and formula-unit ratios',()=>{
 for(const [formula,notation] of Object.entries({'NaCl':'Na⁺ + Cl⁻','CaCl₂':'Ca²⁺ + 2 Cl⁻','MgO':'Mg²⁺ + O²⁻','Na₂S':'2 Na⁺ + S²⁻','NaOH':'Na⁺ + OH⁻','KNO₃':'K⁺ + NO₃⁻','Na₂SO₄':'2 Na⁺ + SO₄²⁻','Ca(OH)₂':'Ca²⁺ + 2 OH⁻','(NH₄)₂SO₄':'2 NH₄⁺ + SO₄²⁻','NH₄Cl':'NH₄⁺ + Cl⁻','Al₂O₃':'2 Al³⁺ + 3 O²⁻'})){
  assert.equal(ionicNotation(formula),notation,formula);
  const html=renderToStaticMarkup(React.createElement(FormulaCard,{formula}));
  assert.ok(html.includes(notation),formula);
  assert.ok(html.includes('כתיב יוני'),formula);
  assert.ok(!html.includes('אין מבנה לואיס'),formula);
 }
});
test('uncertain, unbalanced and covalent formulas retain their existing treatment',()=>{
 for(const formula of ['H₂O','CO₂','HCl','TiCl₄','FeCl₃','NaCl₂','Na₂O₂','Na₀Cl','NaCl⁺','Ca(OH)₀','CuSO₄·5H₂O'])assert.equal(ionicNotation(formula),null,formula);
 const html=renderToStaticMarkup(React.createElement(FormulaCard,{'formula':'H₂O'}));
 assert.ok(html.includes('lewis-svg'));
 assert.ok(!html.includes('כתיב יוני'));
});
test('NaCl displays separate bracketed ions and a chloride octet',()=>{
 const html=renderToStaticMarkup(React.createElement(FormulaCard,{formula:'NaCl'}));
 assert.equal((html.match(/class="lewis-bracket"/g)||[]).length,2);
 assert.equal((html.match(/<circle/g)||[]).length,8);
 assert.equal((html.match(/class="lewis-total"/g)||[]).length,2);
 assert.ok(html.includes('>+</text>'));
 assert.ok(html.includes('>−</text>'));
 assert.ok(!html.includes('<line'));
});
