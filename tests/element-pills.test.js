import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import React from 'react';
import {renderToStaticMarkup as html} from 'react-dom/server';
import {bidiElement} from '../src/bidi-display.js';
import {splitIsotopes,IsotopeCard,formulaPieces} from '../src/element-pills.js';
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

// Walk a rendered React tree: every element must have a key that is unique among its siblings. Duplicate sibling keys make
// React repeat or drop children when the component updates (the Oklo paragraph showed extra pills on the live site).
function dupKeys(node,path='root',bad=[]){
 const kids=[].concat(node?.props?.children??[]).flat(Infinity).filter(React.isValidElement);
 const seen=new Set();
 for(const k of kids){if(k.key!==null){if(seen.has(k.key))bad.push(path+':'+k.key);seen.add(k.key)}dupKeys(k,path+'>'+(k.key??'_'),bad)}
 return bad;
}
test('pill elements and runs never share a key among siblings (the live duplicate-pill bug)',()=>{
 const oklo='לפני כ-2 מיליארד שנה היו בגבון: אז היה חלק ה-²³⁵U כ-3.6% (לא 0.72% כיום), כי ²³⁵U דועך מהר יותר מ-²³⁸U. בסך הכול בוקעו שם כ-5 טונות ²³⁵U, ורוב.';
 assert.deepEqual(dupKeys(bidiElement('p',{},oklo)),[]);
 assert.deepEqual(dupKeys(bidiElement('p',{},oklo,' ',oklo)),[]);
});
test('for every content string the rendered pills are exactly its isotope matches, in order, and no sibling keys repeat',()=>{
 const seen=new Set();const walk=v=>{if(typeof v==='string')seen.add(v);else if(Array.isArray(v))v.forEach(walk);else if(v&&typeof v==='object')Object.values(v).forEach(walk)};
 for(const f of fs.readdirSync(new URL('../src/content/',import.meta.url),{recursive:true}).filter(f=>f.endsWith('.json')))walk(JSON.parse(fs.readFileSync(new URL('../src/content/'+f,import.meta.url),'utf8')));
 let strings=0;const bad=[];
 for(const s of seen){
  const expected=splitIsotopes(s).filter(p=>p.iso).map(p=>p.text);
  for(const make of [()=>bidiElement('p',{},s),()=>bidiElement('p',{},s,' | ',s),()=>bidiElement('div',{},'אטום ',s)]){
   const el=make();const got=pills(s);
   if(dupKeys(el).length)bad.push('keys '+s.slice(0,50));
  }
  const got=pills(s);if(JSON.stringify(got)!==JSON.stringify(expected))bad.push('seq '+s.slice(0,50)+' '+got+' vs '+expected);
  if(expected.length)strings++;
 }
 assert.ok(strings>150);assert.deepEqual(bad,[]);
});
test('pillify keeps authored keys: React needs them for component identity and remounts',()=>{
 const keyed=React.createElement('span',{key:'g-84102'},'מונח');
 const out=bidiElement('div',{},'טקסט עם ²³⁵U ועוד',keyed,'עוד ²³⁵U');
 const kids=[].concat(out.props.children);
 assert.ok(kids.some(k=>React.isValidElement(k)&&k.key==='g-84102'),'authored key preserved: '+kids.map(k=>React.isValidElement(k)?k.key:k).join('|'));
});

test('a leading coefficient does not hide the formula: 2NO₂ pills, ASCII and mid-number forms stay prose',()=>{
 const f=t=>formulaPieces(t).filter(p=>p.formula).map(p=>p.formula);
 assert.deepEqual(f('N₂O₄ ⇌ 2NO₂'),['N₂O₄','NO₂']);
 assert.deepEqual(f('2H₂ + O₂ → 2H₂O'),['H₂','O₂','H₂O']);
 assert.deepEqual(f('3H₂O'),['H₂O']);
 assert.deepEqual(f('2NO ⇌ N₂'),['N₂']);
 assert.deepEqual(f('2NO2 and H2O'),[]);
 assert.deepEqual(f('x = 0.5NO₂'),[]);
 assert.deepEqual(f('K3NO₂'),[]);
 const t='N₂O₄ ⇌ 2NO₂';
 assert.equal(formulaPieces(t).map(p=>p.text??p).join(''),t);
});
test('parenthesized chip lists isolate separately from leading Latin labels and keep all punctuation',()=>{
 const source='קבוצה 13 (B, Al); בלוק s (H, He, Li, Be); בלוק p (B, C, N, O, F, Ne).';
 const out=html(bidiElement('p',{},source));
 assert.equal(out.replace(/<[^>]+>/g,''),source);
 assert.equal((out.match(/class="el-paren-list(?: el-paren-short)?"/g)||[]).length,3);
 for(const token of ['13','s','p'])assert.match(out,new RegExp(`${token} </bdi><bdi dir="ltr" class="el-paren-list(?: el-paren-short)?">`));
});
test('short parenthesized Hebrew counts stay intact without treating compounds, quantities, or variables as lists',()=>{
 const source='לבורון (3 קשרים). Fe(CN)₆, (Na, Mg)₂, (Cx, Cy), A(B, C).';
 const out=html(bidiElement('p',{},source));
 assert.equal(out.replace(/<[^>]+>/g,''),source);
 assert.match(out,/<bdi dir="rtl" class="bidi-run el-paren-short">/);
 assert.doesNotMatch(out,/class="el-paren-list(?: el-paren-short)?"/);
});

test('a short element pair with a Hebrew conjunction stays in RTL flow with live chips',()=>{
 const source='דוגמה (Cr ו־Sn) בסוגריים.';
 const out=html(bidiElement('p',{},source));
 assert.equal(out.replace(/<[^>]+>/g,''),source);
 assert.match(out,/<bdi dir="rtl" class="bidi-run el-paren-short">/);
 assert.deepEqual([...out.matchAll(/el-pill-formula[^>]*>([^<]+)</g)].map(m=>m[1]),['Cr','Sn']);
});
test('parenthesized equation operands keep baseline order, chip identities, and a single LTR run',()=>{
 const examples=[
  ['משוואה A + (B, C) → D בסוף','bidi-run bidi-short','A + (<chip>B</chip>, <chip>C</chip>) → D'],
  ['הפונקציה y = f (B, C) + x ממשיכה','bidi-run bidi-short','y = f (<chip>B</chip>, <chip>C</chip>) + x'],
  ['בתגובה A + (B, C) + NaCl → D + E + F + G + H בסוף','bidi-run bidi-eq','A + (<chip>B</chip>, <chip>C</chip>) + <chip>NaCl</chip> → D + E + F + G + H'],
  ['היחס (Na, Mg)/2 לפני האיזון','bidi-run','(<chip>Na</chip>, <chip>Mg</chip>)/2'],
 ];
 for(const [source,css,contents] of examples){
  const actual=html(bidiElement('p',{},source));
  assert.doesNotMatch(actual,/el-paren-/);
  const simplified=actual.replace(/<span class="el-pill[^>]*>([^<]+)<\/span>/g,'<chip>$1</chip>');
  assert.ok(simplified.includes(`<bdi dir="ltr" class="${css}">${contents}</bdi>`),simplified);
 }
});
test('standalone function calls and numeric expressions are not split like chemistry prose labels',()=>{
 const b='<span class="el-pill el-pill-formula" dir="ltr" role="button" tabindex="0" aria-haspopup="dialog" aria-expanded="false">B</span>';
 const c=b.replace('>B<','>C<');
 for(const [before,token] of [['פונקציה','f '],['הפונקציה','p '],['פונקציה','f'],['ערך','2 '],['אטומי מבלוק','p ']]){
  const source=`${before} ${token}(B, C) בסוף`;
  assert.equal(html(bidiElement('p',{},source)),`<p>${before} <bdi dir="ltr" class="bidi-run">${token}(${b}, ${c})</bdi> בסוף</p>`);
 }
});
test('superscript-adjacent lists retain the original charge guard and do not gain chips',()=>{
 const actual=html(bidiElement('p',{},'ערך (Na, Mg)²⁺ בתמיסה'));
 assert.equal(actual,'<p>ערך <bdi dir="ltr" class="bidi-run">(Na, Mg)<sup>2+</sup></bdi> בתמיסה</p>');
 const rtl=html(bidiElement('p',{},'דוגמה (3 קשרים)² מפסיקה'));
 assert.doesNotMatch(rtl,/el-paren-/);
 assert.equal(rtl.replace(/<[^>]+>/g,''),'דוגמה (3 קשרים)² מפסיקה');
});
