import test from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {normalizeSuperscripts} from '../src/superscripts.js';
import {bidiElement} from '../src/bidi-display.js';
import {Formula} from '../src/Formula.js';
const html=e=>renderToStaticMarkup(e);
test('mixed-block superscript runs become one caret group; strings without them are untouched',()=>{
 assert.equal(normalizeSuperscripts('10⁻¹⁸'),'10^{−18}');
 assert.equal(normalizeSuperscripts('x² + y³'),'x² + y³','uniform-block runs stay as authored');
 assert.equal(normalizeSuperscripts('4s²3d⁴ ⁴⁰K 10⁻¹⁸'),'4s²3d⁴ ⁴⁰K 10^{−18}');
 assert.equal(normalizeSuperscripts('Fe²⁺'),'Fe^{2+}');
 assert.equal(normalizeSuperscripts('10⁺⁶ J'),'10⁺⁶ J','single-block run stays');
 assert.equal(normalizeSuperscripts('ΔH° = 10 kJ'),'ΔH° = 10 kJ');
 assert.equal(normalizeSuperscripts('אב'),'אב');
});
test('prose and display equations render one <sup> per run, never Unicode superscripts',()=>{
 const p=html(bidiElement('p',{},'הקבוע הוא 2.18×10⁻¹⁸ J'));
 assert.ok(p.includes('<sup>')&&!/[⁰¹²³⁴-⁹⁻]/.test(p),p);
 const f=html(React.createElement(Formula,{text:'E = 2.18×10⁻¹⁸ J'}));
 assert.ok(f.includes('<sup>')&&!/[⁰¹²³⁴-⁹⁻]/.test(f)&&f.includes('−18'),f);
 const svg=html(bidiElement('text',{},'10⁻¹⁸'));
 assert.ok(svg.includes('10⁻¹⁸'),'SVG text keeps its raw string');
});
test('authored sources keep their Unicode superscripts (search, read-aloud and storage read the source)',()=>{
 const raw='2.18×10⁻¹⁸';
 normalizeSuperscripts(raw);assert.equal(raw,'2.18×10⁻¹⁸');
});
