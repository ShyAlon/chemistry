import test from 'node:test';
import assert from 'node:assert/strict';
import {splitGivenLines,givenLineDir} from '../src/given-lines.js';
import {exam84101} from '../src/exam-84101.js';
import {templates84101} from '../src/mock-exam/templates-84101.js';
import {rng} from '../src/mock-exam/rng.js';

test('a decimal point or a unit never splits; a full stop before a new statement does',()=>{
 assert.deepEqual(splitGivenLines('R = 0.08206 L·atm/(mol·K).'),['R = 0.08206 L·atm/(mol·K).']);
 assert.deepEqual(splitGivenLines('בלון מכיל CO₂ בנפח 5.00 L. קוטר המולקולרי הוא 340 pm.'),['בלון מכיל CO₂ בנפח 5.00 L.','קוטר המולקולרי הוא 340 pm.']);
 assert.deepEqual(splitGivenLines('יחידות L ו-atm; R = 0.08206.'),['יחידות L ו-atm;','R = 0.08206.']);
});

test('splitting preserves the text: one-space join rebuilds every stored given',()=>{
 for(const p of exam84101){
  if(!p.given)continue;
  assert.equal(splitGivenLines(p.given).join(' '),p.given,p.id);
 }
 for(const tpl of templates84101)for(const seed of [1,2,3,4,5]){
  const v=tpl.generate(rng(seed));
  assert.equal(splitGivenLines(v.given).join(' '),v.given,tpl.id+' seed '+seed);
 }
});

test('no line is empty or starts with leftover punctuation',()=>{
 for(const p of exam84101)if(p.given)for(const line of splitGivenLines(p.given)){
  assert.ok(line.length>0,p.id);
  assert.ok(!/^[.,;:\s]/.test(line),p.id+': '+line);
 }
});

test('line direction: value lines read left to right, Hebrew prose stays RTL',()=>{
 assert.equal(givenLineDir('M(CO₂) = 44.0, M(He) = 4.00 g / mol.'),'ltr');
 assert.equal(givenLineDir('R = 0.08206.'),'ltr');
 assert.equal(givenLineDir('He עם a = 0.0341 ו-b = 0.0237.'),'ltr');
 assert.equal(givenLineDir('3.00 גרם של תרכובת אורגנית נשרפו לחלוטין.'),'rtl');
 assert.equal(givenLineDir('שתי דגימות נפרדות: 20.0 g CO₂ ו-20.0 g He.'),'rtl');
 assert.equal(givenLineDir('צפיפות האדים של התרכובת בתנאי STP היא 2.677 g/L.'),'rtl');
});
