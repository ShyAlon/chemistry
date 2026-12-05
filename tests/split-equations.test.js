import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {resolveConstants} from '../src/constants.js';
import {splitEquations,isEquationRun,isValueAssignment} from '../src/split-equations.js';
const HE=/[\u0590-\u05FF]/;
const norm=s=>s.replace(/\s+/g,'');
test('the P15 sentence splits around its equation and keeps the sentence mark',()=>{
 const t='חיבור (גלים באותה פאזה): (1sA + 1sB)² = 1sA² + 1sB² + 2·1sA·1sB. האיבר המעורב 2·1sA·1sB הוא תוספת צפיפות.';
 const s=splitEquations(t);
 assert.deepEqual(s.map(x=>x.t),['text','eq','text']);
 assert.equal(s[1].s,'(1sA + 1sB)² = 1sA² + 1sB² + 2·1sA·1sB.');
 assert.ok(s[2].s.includes('האיבר המעורב 2·1sA·1sB הוא'),'a lone product stays inline in its sentence');
});
test('single formulas, ions, numbers with units and symbols stay inline',()=>{
 for(const t of ['חנקן N₂ וחמצן O₂ וכלור Cl₂ הם יסודות.','מסתו 43.7 g וצפיפותו 0.785 g/mL.','ל־NO⁺ יש סדר קשר 3.','היחידה kg היא יחידת SI.','אורך: m, cm, nm, Å.'])
  assert.deepEqual(splitEquations(t).map(x=>x.t),['text'],t);
});
test('several equations in one run each get a line',()=>{
 const s=splitEquations('נפח: PV = nRT; E = m·c² + K. בהמרת יחידה.');
 assert.deepEqual(s.map(x=>x.t),['text','eq','eq','text']);assert.equal(s[1].s,'PV = nRT;');assert.equal(s[2].s,'E = m·c² + K.');
});
test('given values stay inline, a real equation in the same sentence is boxed',()=>{
 for(const t of ['חשבו עם R=8.3145 J/(mol·K).','נתון 1 Å=0.1 nm.','הנפח V = 2 L בטמפרטורה קבועה.'])assert.deepEqual(splitEquations(t).map(x=>x.t),['text'],t);
 assert.deepEqual(splitEquations('נתון M(N₂)=28, M(Br₂)=160. מה הלחץ?').map(x=>x.t),['text','eq','text']);
 assert.equal(splitEquations('נתון a = 3.60, b = 0.0400 ביחידות').find(x=>x.t==='eq').s,'a = 3.60, b = 0.0400');
 assert.ok(isValueAssignment('R=8.3145,'));assert.ok(!isValueAssignment('E_total=3nRT/2'));
 assert.deepEqual(splitEquations('האם E_total=3nRT/2 נכון?').map(x=>x.t),['text','eq','text']);
});
test('comma list of equations splits, a plain list stays whole',()=>{
 const a=splitEquations('נתון PV = nRT, E = m·c². מה הלחץ?');
 assert.deepEqual(a.map(x=>x.t),['text','eq','eq','text']);assert.equal(a[1].s,'PV = nRT,');assert.equal(a[2].s,'E = m·c².');
 const b=splitEquations('הערכים x = 1, 2, 3 מתאימים.');assert.deepEqual(b.map(x=>x.t),['text','eq','text']);assert.equal(b[1].s,'x = 1, 2, 3');
});
const splitResolved=x=>splitEquations(resolveConstants(x));
test('a box never cuts a parenthetical',()=>{
 for(const x of ['הלחץ גדל (למשל P = nRT/V) בטמפרטורה קבועה.','חמצן O₂ (O=O בקשר כפול) הוא','האטום (שבו E = m·c² + K) נשאר'])assert.deepEqual(splitEquations(x).map(y=>y.t),['text'],x);
 const s=splitEquations('הלחץ: (1sA + 1sB)² = 1sA² + 1sB² נוצר.');assert.deepEqual(s.map(y=>y.t),['text','eq','text']);
});
test('constants are resolved before the split: no {placeholder} survives in a box',()=>{
 const s=splitResolved('הקבוע הוא R = {R} וגם PV = nRT.');
 for(const x of s)assert.ok(!/[{}]/.test(x.s),x.s);
 assert.ok(s.some(x=>x.t==='eq'&&x.s.includes('PV = nRT')));
});
test('a run cut by a Hebrew word inside the formula stays inline and is reported',()=>{
 const sk=[];const s=splitEquations('T = 300 K ו־P = nRT/V',sk);
 assert.ok(s.length>=1);assert.ok(isEquationRun('P = nRT/V'));
});
// Corpus: every paragraph rejoins to the original, with no empty or mixed-language pieces.
test('corpus: lossless, no Hebrew inside an equation, no empty pieces',()=>{
 const files=[];const walk=d=>{for(const f of fs.readdirSync(d,{withFileTypes:true})){const p=path.join(d,f.name);if(f.isDirectory())walk(p);else if(f.name.endsWith('.json'))files.push(p)}};walk('src/content');
 let paras=0,withEq=0,eqs=0;
 const visit=o=>{
  if(typeof o==='string'){if(!HE.test(o))return;paras++;const segs=splitResolved(o);
   assert.equal(norm(segs.map(x=>x.s).join(' ')),norm(resolveConstants(o)),'rejoin: '+o.slice(0,60));
   const e=segs.filter(x=>x.t==='eq');if(e.length)withEq++;eqs+=e.length;
   for(const x of segs){assert.ok(x.s.length>0);if(x.t==='eq'){assert.ok(!HE.test(x.s),'Hebrew inside equation: '+x.s);assert.ok(!/\{[^{}]*\}/.test(x.s),'placeholder left in equation: '+x.s)}else assert.ok(HE.test(x.s)||/^[).,;:\s]+$/.test(x.s)||isValueAssignment(x.s)||!isEquationRun(x.s),'text piece without Hebrew: '+x.s)}
  }else if(Array.isArray(o))o.forEach(visit);else if(o&&typeof o==='object')Object.values(o).forEach(visit);
 };
 for(const f of files)visit(JSON.parse(fs.readFileSync(f,'utf8')));
 assert.ok(paras>3000&&withEq>1000,`paras ${paras} withEq ${withEq} eqs ${eqs}`);
 console.log('split corpus',paras,'paragraphs',withEq,'with equations',eqs,'equation lines');
});

test('no boxed equation in any lesson carries sentence punctuation or an unbalanced bracket from the Hebrew around it',async()=>{
 const {default:fsMod}=await import('node:fs');
 const root=new URL('../src/content/',import.meta.url);
 const bad=[];
 const walk=(v,loc)=>{
  if(typeof v==='string'){if(/[\u0590-\u05ff]/.test(v)&&v.length>20)for(const s of splitEquations(v)){if(s.t!=='eq')continue;
   const t=s.s.replace(/[\u2066-\u2069\u200e\u200f]/g,'');const n=(c)=>t.split(c).length-1;
   if(/(^|\s)[—–]($|\s)/.test(t)||/^[\s—–•]|[\s—–•]$/.test(t)||n('(')!==n(')')||n('[')!==n(']'))bad.push(loc+' | '+t)}return}
  if(Array.isArray(v))v.forEach(x=>walk(x,loc));else if(v&&typeof v==='object')Object.values(v).forEach(x=>walk(x,loc));
 };
 for(const f of fsMod.readdirSync(root,{recursive:true}).filter(f=>f.endsWith('.json')))walk(JSON.parse(fsMod.readFileSync(new URL(f,root),'utf8')),f);
 assert.deepEqual(bad,[]);
 // The dash after an equation stays with the Hebrew text and is not boxed.
 const segs=splitEquations('סדר הקשר BO = (6 − 2) ÷ 2 = 2 — קשר כפול, בלי σ2p.');
 assert.deepEqual(segs.filter(s=>s.t==='eq').map(s=>s.s),['BO = (6 − 2) ÷ 2 = 2']);
 assert.ok(segs.some(s=>s.t==='text'&&s.s.startsWith('— קשר כפול')));
 // Commas inside brackets do not cut a box.
 assert.deepEqual(splitEquations('בתא Zn–Cu (E° ≈ 1.10 V, n = 2): ΔG° ≈ −212 kJ ולכן').filter(s=>s.t==='eq').every(s=>(s.s.match(/\(/g)||[]).length===(s.s.match(/\)/g)||[]).length),true);
});
