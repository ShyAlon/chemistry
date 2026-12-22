import {restorePreP9P10Coverage} from './inorganic-wording-fixture.js';
import {revertG11} from './g11-revert.js';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {fixT40} from './g15-t40.js';
import {undoNotation} from './notation-baseline.js';
export const corrections=JSON.parse(readFileSync(new URL('../src/practice-corrections.json',import.meta.url)));
// Reconstruct the reviewed pre-practice topic. Only explicit additions and the
// four before/after prose corrections are exempted from baseline checks.
export function beforePractice(topic){
 const t=beforeRecap(topic);
 t.source=t.source.split(' תוספת הכנה למבחן:')[0];
 for(const key of ['theory','worked','quiz'])t.content[key]=t.content[key].filter(b=>!b.batch2&&!b.batch3&&!b.batch4&&!b.batch5&&!b.finalPrep);
 if(t.id==='G15')for(const b of t.content.theory)fixT40(b);
 if(['G1','G2','G3','G4','G5','G6','G7','G8','G9','G11','G12','G16'].includes(t.id))for(const b of t.content.theory)delete b.id; // stable theory ids added for coverage mapping
 // SS5/SS6 additive blocks from the source-coverage repair (SS5-t19 Pd/Sn callout; SS6-t19/SS6-t20 figures; the red-light threshold worked example). Additive only; asserted present in practice.test.js so this filter can never mask a reverted correction. Filtered by id BEFORE the pre-id digest restoration below.
 if(t.id==='SS5')t.content.theory=t.content.theory.filter(b=>b.id!=='SS5-t19');
 if(t.id==='SS6'){t.content.theory=t.content.theory.filter(b=>!['SS6-t19','SS6-t20'].includes(b.id));t.content.worked=t.content.worked.filter(w=>w.title!=='סוג 5: סף הבליעה של אור אדום בסיליקון');}
 if(['SS5','SS6','SS7','SS8'].includes(t.id))for(const b of t.content.theory)delete b.id; // stable theory ids added for coverage mapping (SS5-SS8 repair); baseline keeps the pre-id digest
 revertG11(t);
 for(const c of corrections.filter(c=>c.topic===t.id)){
  if(c.layer)continue; // this block is a flagged batch addition, already removed above
  if(c.worked){const line=c.workedLine??1;const w=t.content.worked.find(w=>w.title===c.worked&&w.content[line]===c.after);assert.ok(w,'reviewed worked correction missing: '+t.id);w.content[line]=c.before;continue}
  if(c.quizId&&c.quizField==='answer'){const q=t.content.quiz.find(q=>q.id===c.quizId&&q.answer===c.after);assert.ok(q,'reviewed quiz answer correction missing: '+t.id);q.answer=c.before;continue}
  if(c.quizId&&c.quizField==='options'){const q=t.content.quiz.find(q=>q.id===c.quizId&&JSON.stringify(q.options)===JSON.stringify(c.after));assert.ok(q,'reviewed quiz options correction missing: '+t.id);q.options=c.before;continue}
  if(c.quizId){const q=t.content.quiz.find(q=>q.id===c.quizId&&q.prompt===c.after);assert.ok(q,'reviewed quiz correction missing: '+t.id);q.prompt=c.before;continue}
  const b=t.content.theory.find(b=>b.text===c.after);
  assert.ok(b,'reviewed correction missing: '+t.id);b.text=c.before;
 }
 return t;
}

// The approved PR16 answer change is separate from the practice additions.
// Keep the pre-PR16 fixture rather than replacing its recorded P7 digest.
export function beforeVanadium(topic){
 const t=structuredClone(topic);if(t.id!=='P7')return t;
 const v=t.content.worked.find(w=>w.title.startsWith('סוג 4:'));
 assert.equal(v.content.length,4);assert.match(v.content[2],/V⁺ = \[Ar\]4s¹3d³/);assert.match(v.content[3],/NIST/);assert.match(v.content[3],/\[Ar\]3d⁴/);
 v.content.splice(2,2,'V: [Ar]4s²3d³. V⁺ = [Ar]3d⁴ (לא [Ar]4s¹3d³ - המוצא הוא תמיד מ-s קודם).');return t;
}

// Preserve the fixed earlier baselines while allowing only this reviewed edition.
const recapCorrections=JSON.parse(readFileSync(new URL('../src/recap-corrections.json',import.meta.url)));
export function beforeRecap(topic){
 const t=undoNotation(topic);
 restorePreP9P10Coverage(t);
 t.source=t.source.split(' תוספת חזרה:')[0];delete t.recapSources;
 for(const key of ['theory','worked'])t.content[key]=t.content[key].filter(b=>!b.recap);
 for(const c of recapCorrections.filter(c=>c.topic===t.id)){
  const b=t.content.theory[c.index];assert.equal(b.text,c.after,'reviewed recap correction missing: '+t.id);b.text=c.before;
 }
 return t;
}
