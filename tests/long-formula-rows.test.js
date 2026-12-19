import test from 'node:test';
import assert from 'node:assert/strict';
import catalogue from '../scripts/content-store.mjs';
import {classifyMath,auditLongFormulaSpans,displayLongFormulaSpans,reviewedLongFormulaSpans} from '../src/long-formula-rows.js';
const e9key='general-chemistry-2/E9/E9-t18',g10key='84101/G10/G10-t107';
const get=key=>{const [c,t,b]=key.split('/');return catalogue.courses.find(x=>x.id===c).topics.find(x=>x.id===t).content.theory.find(x=>x.id===b).text;};
const count=source=>classifyMath(source).count;

test('seven stays inline, while eight gets a row without an unreviewed legend; repeats count',()=>{
 const exact7='X = A + A − C', exact8='X = A + A − 2C';
 assert.equal(count(exact7),7);assert.equal(count(exact8),8);
 assert.deepEqual(auditLongFormulaSpans('דוגמה: '+exact7+'.',e9key),[]);
 assert.equal(auditLongFormulaSpans('דוגמה: '+exact8+'.',e9key)[0].status,'unknown');
 assert.equal(displayLongFormulaSpans('דוגמה: '+exact8+'.',e9key).length,1);
 assert.deepEqual(reviewedLongFormulaSpans('דוגמה: '+exact8+'.',e9key),[]);
 assert.equal(count('ΔG° = −RT ln K'),7);
 assert.equal(count('G = H − TS'),6);
 assert.equal(count('ΔS = ΔH_tr / T_tr'),5);
});
test('reviewed examples are exact and contextual; direction offsets never eat adjacent prose',()=>{
 for(const [key,n] of [[e9key,14],[g10key,9]]){
  const text=get(key),matches=reviewedLongFormulaSpans(text,key);
  assert.equal(matches.length,1);const [{start,end,source,count,legend}]=matches;
  assert.equal(count,n);assert.ok(legend.rows.length>4);
  assert.equal(text.slice(start,end),source);
  assert.equal(text.slice(0,start)+source+text.slice(end),text);
  assert.deepEqual(reviewedLongFormulaSpans(text,'other/course/block'),[]);
  assert.deepEqual(reviewedLongFormulaSpans(text.replace(source,source+' + Q'),key),[]);
  assert.deepEqual(reviewedLongFormulaSpans('🚀 קטע: '+text,key)[0].start,start+'🚀 קטע: '.length);
 }
});
test('markup, mixed RTL parentheses, unit strings, labels and small chemical fragments do not promote',()=>{
 const [{source}]=reviewedLongFormulaSpans(get(e9key),e9key);
 for(const value of [undefined,'נתונים: P° = 1 bar.','יחידות: J/(mol·K).','נוסחה: C₂H₆.','Google Chrome 140.','תערובת (קשר: '+source+' כנדרש).','קוד: `$'+source+'$`.','https://example.test/?x=Y','תווית: LAB-012: R','דוגמה: \u2066'+source+'\u2069'])assert.deepEqual(reviewedLongFormulaSpans(value,e9key),[]);
 for(const source of ['J/(mol·K)','P° = 1 bar','C₂H₆','ISO 9001','Google Chrome 140'])assert.equal(classifyMath(source).kind,'not-math');
 assert.equal(classifyMath('X = Y + Z + normal').kind,'ambiguous');
});

test('scientific literals are one number, simple powers stay attached, and incomplete or glued runs stay unchanged',()=>{
 assert.equal(count('c = 3×10⁸ m/s'),3);
 assert.equal(count('ΔL = 2d·sin θ'),7);
 assert.equal(count('X = A² + B − C'),7);
 assert.equal(count('X = A^2 + B − C'),7);
 for(const source of ['1s²2s²2p⁶3s² ← 4','α ≈ 1     β ≈ 2     γ ≈ 0','2 M (E ≈ 1.51 + 0.0947·log[H₃O⁺])','25 °C E = E° − (0.0592/n) log Q','O−H/N−H/F−H','X = A + B − (C + )'])assert.equal(classifyMath(source).kind,'ambiguous',source);
 const source='קצב(He)/קצב(N₂) = √(M_N₂/M_He) = √(28.014/4.003) = √7.0 = 2.65.';
 assert.ok(auditLongFormulaSpans(source).every(x=>x.status==='ambiguous'));
});
