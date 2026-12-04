import catalogueSource from '#catalogue';
import {test} from 'node:test';import assert from 'node:assert/strict';
import {normalizeBidiText as n} from '../src/bidi.js';
import {visualOrder} from './uba-oracle.js';
import {hazards,HAZARD_CLASSES} from './bidi-hazards.js';
import {collectHebrewStrings} from './hebrew-strings.js';
const L='\u2066',P='\u2069';
const shown=text=>{const v=visualOrder(n(text));return v.order.map(i=>v.chars[i]).filter(c=>!/[\u2066-\u2069\u200e\u200f]/.test(c)).join('')};

test('oracle: a Hebrew label then a Latin run draws the label first, then the run left to right',()=>{
 assert.equal(shown('שלב 3: X + E קובע'),'עבוק X + E :3 בלש');
 assert.equal(shown('אבג 5 g'),'5 g גבא');
});
test('number labels stay in the Hebrew flow ("שלב 3:", "מחזור 2:", "1)")',()=>{
 assert.equal(n('שלב 3: X + E קובע'),`שלב 3: ${L}X + E${P} קובע`);
 assert.equal(n('מחזור 2: Li 157, Be 112'),`מחזור 2: ${L}Li 157, Be 112${P}`);
 assert.equal(n('סוג 19: 2NO → N₂ + O₂ בסדר שני'),`סוג 19: ${L}2NO → N₂ + O₂${P} בסדר שני`);
 assert.equal(n('מעורר 1: 1s²2s¹2p¹ אחד'),`מעורר 1: ${L}1s²2s¹2p¹${P} אחד`);
});
test('a ratio, a time and a value stay one run',()=>{
 assert.equal(n('יחס 1 : 5 לפי'),`יחס ${L}1 : 5${P} לפי`);
 assert.equal(n('שעה 12:30 ב'),`שעה ${L}12:30${P} ב`);
 assert.equal(n('יחס 3: 2 לפי'),`יחס ${L}3: 2${P} לפי`);
});
test('a bracket pair around a formula is drawn as one pair',()=>{
 assert.equal(n('אורביטלים (=n²). מקסימום'),`אורביטלים ${L}(=n²)${P}. מקסימום`);
 assert.equal(n('מכסה (~700 nm) ב'),`מכסה ${L}(~700 nm)${P} ב`);
});
test('direction marks inside a run no longer move signs and numbers',()=>{
 assert.equal(n('פוטנציאל: Cu²⁺/Cu \u200f+0.34 V, Zn²⁺/Zn \u200f−0.76 V.'),`פוטנציאל: ${L}Cu²⁺/Cu +0.34 V, Zn²⁺/Zn −0.76 V${P}.`);
});
test('the detector flags each hazard class on a naive display boundary',()=>{
 const labelRun=s=>s.replace(/(\d{1,3}:[^\u0590-\u05ff]*[A-Z])/u,L+'$1'+P);
 assert.ok(hazards('שלב 3: X + E קובע',labelRun).some(h=>h.cls==='label-in-run'));
 assert.ok(hazards('Cu +0.34 V \u200f+1 W',t=>L+t+P+' ב').some(h=>h.cls==='run-order'));
 assert.ok(hazards('אבג (=n²) דהו',t=>t.replace('n²)',L+'n²)'+P)).some(h=>h.cls==='run-brackets'));
 assert.ok(hazards('אבג 5 g 6 דהו',t=>t).some(h=>h.cls==='toplevel-ltr-split'));
 assert.ok(hazards('אבג x דהו',t=>t.replace('x',L+'x '+P)).some(h=>h.cls==='run-edge'));
 assert.ok(hazards('אבג (-) דהו',t=>t.replace('(-)',L+'(-)'+P)).some(h=>h.cls==='run-no-latin'));
 assert.deepEqual(Object.keys(HAZARD_CLASSES).sort(),['label-in-run','label-separator','run-brackets','run-edge','run-no-latin','run-order','toplevel-ltr-split']);
});
test('a spaced separator after a Latin or numeric label is drawn between the label and the Hebrew, same as raw text',()=>{
 const labels=['P15','E3','Na','3','A1','x','Cl2','K','H2O','12','p','G3','NH3','SS4','2024'],seps=['-','\u2013','\u2014',':','/','|'],words=['לעבור','שאלות','הכנה','קריאה ראשונה'];
 const raw=t=>{const v=visualOrder(t);return v.order.map(i=>v.chars[i]).join('')};
 let count=0;
 for(const l of labels)for(const sp of seps)for(const w of words){for(const text of [`${l} ${sp} ${w}`,`${w} ${l} ${sp} ${w}`,`${l} ${sp} ${w} ${l} ${sp} ${w}`]){count++;
  assert.equal(shown(text),raw(text),text);assert.deepEqual(hazards(text).filter(h=>h.cls==='label-separator'),[],text)}}
 assert.ok(count>500);
 // the old boundary (separator inside the run) is flagged
 assert.ok(hazards('P15 - לעבור',t=>t.replace('P15 -',L+'P15 -'+P)).some(h=>h.cls==='label-separator'));
 // a charge sign attached to the symbol stays in the run
 assert.equal(n('Cl- הוא'),`${L}Cl-${P} הוא`);
});
test('a spaced separator between Hebrew and a Latin or numeric label is drawn between them, same as raw text',()=>{
 const raw=t=>{const v=visualOrder(t);return v.order.map(i=>v.chars[i]).join('')};
 const bad=[];
 for(const l of ['P15','E3','Na','3','x','Cl2','4s','2024'])for(const sp of ['-','\u2013',':','/','|'])for(const w of ['לעבור','הכנה'])for(const text of [`${w} ${sp} ${l}`,`${w} ${sp} ${l} ${w}`])if(shown(text)!==raw(text))bad.push(text);
 assert.deepEqual(bad,[]);
});
test('no Hebrew string the app can display has a render-order hazard',()=>{
 const all=collectHebrewStrings(new URL('../src',import.meta.url).pathname,structuredClone(catalogueSource));
 assert.ok(all.length>15000,'expected the whole content surface, got '+all.length);
 const bad=[];for(const {where,text} of all){const h=hazards(text);if(h.length)bad.push(`${where}: [${h.map(x=>x.cls).join(',')}] ${text.slice(0,80)}`)}
 assert.deepEqual(bad,[]);
});
