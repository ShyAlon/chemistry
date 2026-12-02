import test from 'node:test';
import assert from 'node:assert/strict';
import {splitGivenLines,givenLineDir} from '../src/given-lines.js';
import {exam84101} from '../src/exam-84101.js';
import {finalPrepExam} from '../src/final-prep-84101.js';
import {templates84101} from '../src/mock-exam/templates-84101.js';
import {rng} from '../src/mock-exam/rng.js';

const allGivens=[];
for(const p of exam84101)if(p.given)allGivens.push([p.id,p.given]);
for(const p of finalPrepExam)if(p.given)allGivens.push([p.id,p.given]);
for(const tpl of templates84101)for(const seed of [1,2,3,4,5]){
 const v=tpl.generate(rng(seed));
 allGivens.push([tpl.id+' seed '+seed,v.given]);
}

test('givens are authored one item per line; splitting on newlines rebuilds the text',()=>{
 for(const [id,given] of allGivens){
  const lines=splitGivenLines(given);
  assert.ok(lines.length>=2,id+': expected at least two authored lines');
  assert.equal(lines.join('\n'),given,id);
 }
});

test('no line is empty, starts with leftover punctuation, or glues a connector to a value',()=>{
 for(const [id,given] of allGivens)for(const line of splitGivenLines(given)){
  assert.ok(line.length>0,id);
  assert.ok(!/^[.,;:׳\s]/.test(line),id+': '+line);
  assert.ok(!/ו-\d/.test(line),id+': ו- glued to a number: '+line);
  assert.ok(!/;\s*\S/.test(line),id+': semicolon clause split: '+line);
 }
});

test('line direction: value lines read left to right, Hebrew prose stays RTL',()=>{
 assert.equal(givenLineDir('M(CO₂) = 44.0 g/mol'),'ltr');
 assert.equal(givenLineDir('R = 0.08206 L·atm/(mol·K)'),'ltr');
 assert.equal(givenLineDir('CO₂: a = 3.592 L²·atm/mol², b = 0.04267 L/mol'),'ltr');
 assert.equal(givenLineDir('3.00 גרם של תרכובת אורגנית נשרפו לחלוטין.'),'rtl');
 assert.equal(givenLineDir('שתי דגימות נפרדות: 20.0 g CO₂ ועוד 20.0 g He.'),'rtl');
 assert.equal(givenLineDir('צפיפות האדים של התרכובת בתנאי STP היא 2.677 g/L.'),'rtl');
 assert.equal(givenLineDir('בנזן: 95.1 mmHg'),'rtl');
});
