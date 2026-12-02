import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import React from 'react';
import {renderToStaticMarkup as html} from 'react-dom/server';
import {bidiElement} from '../src/bidi-display.js';
import {splitIsotopes,IsotopeCard} from '../src/element-pills.js';
import {elements} from '../src/reference-data.js';
const pills=s=>[...html(bidiElement('p',{},s)).matchAll(/<span class="el-pill"[^>]*>([^<]*)<\/span>/g)].map(m=>m[1]);
const URANIUM='אורניום טבעי הוא תערובת של שלושה איזוטופים: ²³⁸U כ-99.27%, ²³⁵U כ-0.72% ו-²³⁴U עקבות (כ-0.005%).';
test('isotope notation becomes pills; the authored characters are unchanged',()=>{
 assert.deepEqual(pills(URANIUM),['²³⁸U','²³⁵U','²³⁴U']);
 assert.deepEqual(pills('Z=82 ,²⁰⁸Pb כבד ו-U-235 וגם ¹²C'),['²⁰⁸Pb','U-235','¹²C']);
 const text=h=>h.replace(/<[^>]*>/g,'');
 assert.equal(text(html(bidiElement('p',{},URANIUM))),URANIUM);
});
test('a pill sits outside the left-to-right run, so the number before it cannot reorder against it',()=>{
 const h=html(bidiElement('p',{},URANIUM));
 assert.ok(!/<bdi[^>]*>[^<]*99\.27%[^<]*<span class="el-pill"/.test(h),h);
 assert.ok(/99\.27%<\/bdi>, <span class="el-pill"/.test(h),h);
});
test('no false positives: bare symbols, formulas, units, variables, ions, non-elements',()=>{
 for(const s of ['C ו-I הם סמלים','He, At, As, In, No, K, N, S','H₂O ו-CO₂ ו-NaCl','Z-20 ו-x-5','10⁻⁶ m ו-3d⁴ ו-4s²','Fe²⁺ ו-Cl⁻','מסה 12 u, A-3','CO-2 ו-NaCl-5','הערך ⁹⁹⁹U','H-300'])assert.deepEqual(pills(s),[],s);
});
test('equation blocks keep their pills inside the unit; buttons and SVG text get none',()=>{
 const h=html(bidiElement('p',{},'²³⁸U → ²³⁴Th: Q = 4.270 MeV. אלפא'));
 assert.ok(/<bdi[^>]*bidi-eq[^>]*><span class="el-pill"[^>]*>²³⁸U<\/span> → <span class="el-pill"/.test(h),h);
 assert.ok(!html(bidiElement('button',{},'²³⁸U כבד')).includes('el-pill'));
 assert.ok(!html(bidiElement('text',{},'²³⁸U כבד')).includes('el-pill'));
 assert.ok(!html(bidiElement('bdi',{dir:'ltr'},'²³⁸U')).includes('el-pill'));
});
test('every detected isotope names a real element, A is plausible, and the card has its data',()=>{
 const seen=new Set();const walk=v=>{if(typeof v==='string')seen.add(v);else if(Array.isArray(v))v.forEach(walk);else if(v&&typeof v==='object')Object.values(v).forEach(walk)};
 for(const f of fs.readdirSync(new URL('../src/content/',import.meta.url),{recursive:true}).filter(f=>f.endsWith('.json')))walk(JSON.parse(fs.readFileSync(new URL('../src/content/'+f,import.meta.url),'utf8')));
 let n=0;
 for(const s of seen)for(const p of splitIsotopes(s)){if(!p.iso)continue;n++;const e=elements.find(x=>x.s===p.iso.sym);assert.ok(e&&p.iso.a>=e.z,p.text);
  const card=html(React.createElement(IsotopeCard,p.iso));assert.ok(card.includes(String(e.z))&&card.includes(e.he),p.text)}
 assert.ok(n>300,'expected hundreds of pills, got '+n);
 const u=html(React.createElement(IsotopeCard,{sym:'U',a:235}));
 for(const x of ['92','143','238.03','[Rn] 7s','אורניום','Uranium'])assert.ok(u.includes(x),x);
});
