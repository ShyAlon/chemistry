import {readFileSync} from 'node:fs';
const fx12=JSON.parse(readFileSync(new URL('./fixtures/G12-pre-bidi.json',import.meta.url)));
const fxd=JSON.parse(readFileSync(new URL('./fixtures/G12-display-pairs.json',import.meta.url)));
const fx=JSON.parse(readFileSync(new URL('./fixtures/G11-pre-audit-p20.json',import.meta.url)));
// G11 worked 2 / quiz 3 cited GC5 p20 for noble-gas boiling points that the visible slide does not show; repaired in the source audit. Baselines keep the pre-repair text.
export function revertG11(t){
 if(t.id==='G4'){ // G4 audit: source line and provenance now name the exercises and recitation used; baselines keep the original labels.
  if(t.source.includes('תרגול 3, עמ׳ 15-21'))t.source='מקורות: General Chemistry 2.pdf, עמ׳ 37-52; בוחן אמצע שאלה 2 | סיכום ושאלות לימוד נגזרו מהחומר; הפתרונות חושבו מחדש, לא מפתח רשמי.';
  if(t.provenance?.sourceReferences?.includes('תרגול 3, עמ׳ 15-21'))t.provenance.sourceReferences='General Chemistry 2.pdf, עמ׳ 37-52; בוחן אמצע שאלה 2';
  // G4 errata notes reworded to name the course material by topic, not slide locator; baselines keep the pre-reword text.
  if(t.content.worked[7]?.content?.[3]==='בפתרון המודפס של התרגיל היחס הפוך (8/3), ויוצא 2.59 mol ו-144.46 g. זו טעות: Fe הוא הרכיב הקטן יותר ביחס, ולכן n(Fe) קטן מ-n(NaBr).')t.content.worked[7].content[3]='בשקופית האחרונה של התרגיל היחס הפוך (8/3), ויוצא 2.59 mol ו-144.46 g. זו טעות: Fe הוא הרכיב הקטן יותר ביחס, ולכן n(Fe) קטן מ-n(NaBr).';
  const q13=t.content.quiz.find(q=>q.id===13);if(q13&&q13.answerNote==='הברזל הוא הרכיב הקטן יותר ביחס, ולכן מולי הברזל קטנים ממולי המלח. ההפוך שבפתרון המודפס של התרגול שגוי.')q13.answerNote='הברזל הוא הרכיב הקטן יותר ביחס, ולכן מולי הברזל קטנים ממולי המלח. ההפוך שבשקופית האחרונה של התרגול שגוי.';
  return t;
 }
 if(t.id==='G5'){ // G5 completeness: restore every explicitly listed rewrite to the exact pinned main (5f394f0) value; see tests/g5-narrowness.test.js.
  const m=JSON.parse(_rf(new URL('./g5-rewrites.json',import.meta.url)));
  const _si=o=>typeof o==='string'?o.replace(/[\u2066\u2069]/g,''):Array.isArray(o)?o.map(_si):(o&&typeof o==='object')?Object.fromEntries(Object.entries(o).map(([k,v])=>[k,_si(v)])):o;
  t.content=_si(t.content);
  const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
  for(const e of m.meta)if(eq(t[e.path],e.new))t[e.path]=structuredClone(e.old);
  const noId=o=>{const {id,...r}=o;return r};
  for(const e of m.theory){const k=t.content.theory.findIndex(b=>eq(noId(b),noId(e.new)));if(k>=0){const hadId='id' in t.content.theory[k];t.content.theory[k]=hadId?structuredClone(e.old):noId(structuredClone(e.old))}}
  for(const e of m.worked)if(eq(t.content.worked[e.index],e.new))t.content.worked[e.index]=structuredClone(e.old);
  for(const e of m.quiz){const q=t.content.quiz.find(q=>q.id===e.id);if(!q)continue;for(const [f,v] of Object.entries(e.fields)){if(!eq(q[f],v.new)||(f in q)!==v.newPresent)continue;if(v.oldPresent)q[f]=structuredClone(v.old);else delete q[f]}}
  return t;
 }
 if(t.id==='G6'){ // G6 completeness: restore every explicitly listed rewrite to the exact pinned main (5f394f0) value; see tests/g6-narrowness.test.js.
  const m=JSON.parse(_rf(new URL('./g6-rewrites.json',import.meta.url)));
  const _si=o=>typeof o==='string'?o.replace(/[\u2066\u2069]/g,''):Array.isArray(o)?o.map(_si):(o&&typeof o==='object')?Object.fromEntries(Object.entries(o).map(([k,v])=>[k,_si(v)])):o;
  t.content=_si(t.content);
  const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
  for(const e of m.meta)if(eq(t[e.path],e.new))t[e.path]=structuredClone(e.old);
  const noId=o=>{const {id,...r}=o;return r};
  for(const e of m.theory){const k=t.content.theory.findIndex(b=>eq(noId(b),noId(e.new)));if(k>=0){const hadId='id' in t.content.theory[k];t.content.theory[k]=hadId?structuredClone(e.old):noId(structuredClone(e.old))}}
  for(const e of m.worked)if(eq(t.content.worked[e.index],e.new))t.content.worked[e.index]=structuredClone(e.old);
  for(const e of m.quiz){const q=t.content.quiz.find(q=>q.id===e.id);if(!q)continue;for(const [f,v] of Object.entries(e.fields)){if(!eq(q[f],v.new)||(f in q)!==v.newPresent)continue;if(v.oldPresent)q[f]=structuredClone(v.old);else delete q[f]}}
  return t;
 }
 if(t.id==='G8'){ // G8 completeness: restore every explicitly listed rewrite to the exact pinned main (0e71ee4) value; see tests/g8-narrowness.test.js.
  const m=JSON.parse(_rf(new URL('./g8-rewrites.json',import.meta.url)));
  const _si=o=>typeof o==='string'?o.replace(/[\u2066\u2069]/g,''):Array.isArray(o)?o.map(_si):(o&&typeof o==='object')?Object.fromEntries(Object.entries(o).map(([k,v])=>[k,_si(v)])):o;
  t.content=_si(t.content);
  const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
  for(const e of m.meta)if(eq(t[e.path],e.new))t[e.path]=structuredClone(e.old);
  const noId=o=>{const {id,...r}=o;return r};
  for(const e of m.theory){const k=t.content.theory.findIndex(b=>eq(noId(b),noId(e.new)));if(k>=0){const hadId='id' in t.content.theory[k];t.content.theory[k]=hadId?structuredClone(e.old):noId(structuredClone(e.old))}}
  for(const e of m.worked)if(eq(t.content.worked[e.index],e.new))t.content.worked[e.index]=structuredClone(e.old);
  for(const e of m.quiz){const q=t.content.quiz.find(q=>q.id===e.id);if(!q)continue;for(const [f,v] of Object.entries(e.fields)){if(!eq(q[f],v.new)||(f in q)!==v.newPresent)continue;if(v.oldPresent)q[f]=structuredClone(v.old);else delete q[f]}}
  return t;
 }
 if(t.id==='G16'){ // G16 completeness: restore every explicitly listed rewrite to the exact pinned main (0e71ee4) value; see tests/g16-narrowness.test.js.
  const m=JSON.parse(_rf(new URL('./g16-rewrites.json',import.meta.url)));
  const _si=o=>typeof o==='string'?o.replace(/[\u2066\u2069]/g,''):Array.isArray(o)?o.map(_si):(o&&typeof o==='object')?Object.fromEntries(Object.entries(o).map(([k,v])=>[k,_si(v)])):o;
  t.content=_si(t.content);
  const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
  for(const e of m.meta)if(eq(t[e.path],e.new))t[e.path]=structuredClone(e.old);
  const noId=o=>{const {id,...r}=o;return r};
  for(const e of m.theory){const k=t.content.theory.findIndex(b=>eq(noId(b),noId(e.new)));if(k>=0){const hadId='id' in t.content.theory[k];t.content.theory[k]=hadId?structuredClone(e.old):noId(structuredClone(e.old))}}
  for(const e of m.worked)if(eq(t.content.worked[e.index],e.new))t.content.worked[e.index]=structuredClone(e.old);
  for(const e of m.quiz){const q=t.content.quiz.find(q=>q.id===e.id);if(!q)continue;for(const [f,v] of Object.entries(e.fields)){if(!eq(q[f],v.new)||(f in q)!==v.newPresent)continue;if(v.oldPresent)q[f]=structuredClone(v.old);else delete q[f]}}
  return t;
 }
 if(t.id==='G7'){ // G7 completeness: restore every explicitly listed rewrite to the exact pinned main (0e71ee4) value; see tests/g7-narrowness.test.js.
  const m=JSON.parse(_rf(new URL('./g7-rewrites.json',import.meta.url)));
  const _si=o=>typeof o==='string'?o.replace(/[\u2066\u2069]/g,''):Array.isArray(o)?o.map(_si):(o&&typeof o==='object')?Object.fromEntries(Object.entries(o).map(([k,v])=>[k,_si(v)])):o;
  t.content=_si(t.content);
  const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
  for(const e of m.meta)if(eq(t[e.path],e.new))t[e.path]=structuredClone(e.old);
  const noId=o=>{const {id,...r}=o;return r};
  for(const e of m.theory){const k=t.content.theory.findIndex(b=>eq(noId(b),noId(e.new)));if(k>=0){const hadId='id' in t.content.theory[k];t.content.theory[k]=hadId?structuredClone(e.old):noId(structuredClone(e.old))}}
  for(const e of m.worked)if(eq(t.content.worked[e.index],e.new))t.content.worked[e.index]=structuredClone(e.old);
  for(const e of m.quiz){const q=t.content.quiz.find(q=>q.id===e.id);if(!q)continue;for(const [f,v] of Object.entries(e.fields)){if(!eq(q[f],v.new)||(f in q)!==v.newPresent)continue;if(v.oldPresent)q[f]=structuredClone(v.old);else delete q[f]}}
  return t;
 }
 if(t.id==='G3'){ // G3: restore every explicitly listed rewrite to the exact pinned main (491a2fa) value. Nothing is deleted or restored unless it equals the listed new value; see tests/g3-narrowness.test.js.
  const m=JSON.parse(_rf(new URL('./g3-rewrites.json',import.meta.url)));
  const _si=o=>typeof o==='string'?o.replace(/[\u2066\u2069]/g,''):Array.isArray(o)?o.map(_si):(o&&typeof o==='object')?Object.fromEntries(Object.entries(o).map(([k,v])=>[k,_si(v)])):o;
  t.content=_si(t.content);
  const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
  for(const e of m.meta){const sfx=s=>typeof s==='string'?s.split(' תוספת הכנה למבחן:')[0]:s;if(eq(sfx(t[e.path]),sfx(e.new)))t[e.path]=structuredClone(e.old)} // final-prep source suffix is stripped before this revert runs, so compare both sides without it
  const noId=o=>{const {id,...r}=o;return r};
  for(const e of m.theory){const k=t.content.theory.findIndex(b=>eq(noId(b),noId(e.new)));if(k>=0){const hadId='id' in t.content.theory[k];t.content.theory[k]=hadId?structuredClone(e.old):noId(structuredClone(e.old))}}
  for(const e of m.worked)if(eq(t.content.worked[e.index],e.new))t.content.worked[e.index]=structuredClone(e.old);
  for(const e of m.quiz){const q=t.content.quiz.find(q=>q.id===e.id);if(!q)continue;for(const [f,v] of Object.entries(e.fields)){if(!eq(q[f],v.new)||(f in q)!==v.newPresent)continue;if(v.oldPresent)q[f]=structuredClone(v.old);else delete q[f]}}
  return t;
 }
 if(t.id==='G12'){ // G12 theory t03/t12/t16 inline math scrambled under RTL; display repaired in the G12 audit (reviewed). Baselines keep the pre-repair text, matched by text.
  // Round-3 display repairs (inline Latin/number runs rewritten as words or formula sentences; spectrum template card removed as irrelevant to crystals). Baselines keep the previous text.
  for(const p of fxd.theory){const b=t.content.theory.find(b=>b.text===p.new);if(b)b.text=p.old}
  for(const p of fxd.worked){if(JSON.stringify(t.content.worked[p.i]?.content)===JSON.stringify(p.new))t.content.worked[p.i].content=structuredClone(p.old)}
  for(const p of fxd.quiz){const q=t.content.quiz.find(q=>q.id===p.id);if(q&&q.prompt===p.new.prompt&&q.answer===p.new.answer){q.prompt=p.old.prompt;q.answer=p.old.answer}}
  if(t.provenance&&t.provenance.sourceReferences===fxd.meta.newRefs){t.provenance.sourceReferences=fxd.meta.oldRefs;delete t.provenance.externalReferences}
  if(!t.spectrum){const rest=Object.entries(t);for(const [k] of rest)delete t[k];for(const [k,v] of rest){t[k]=v;if(k==='source')t.spectrum=structuredClone(fxd.meta.spectrum)}}
  for(const {new:n,old} of fx12){const b=t.content.theory.find(b=>b.text===n);if(b)b.text=old;}return t;}
 if(t.id!=='G11')return t;
 // G11 worked 0 lost its trailing GC5 page reference in the provenance cleanup; baselines keep the pre-cleanup line.
 if(t.content.worked[0].content[0]==='למה לאתנול רתיחה גבוהה מדימתיל אתר?')t.content.worked[0].content[0]='למה לאתנול רתיחה גבוהה מדימתיל אתר, כפי שמוצג ב-GC5 עמ׳ 26?';
 t.content.worked[1].content=structuredClone(fx.worked2);
 const q=t.content.quiz.find(q=>q.id===3);q.answer=fx.quiz3answer;q.prompt=fx.quiz3prompt;return t;
}
// G1 audit: two reviewed prose corrections (practice-corrections.json) restore their pre-audit text for the layer baselines that do not apply practice-baseline.
import {readFileSync as _rf} from 'node:fs';
export function revertG1(t){
 if(t?.id==='G3'||t?.id==='G5'||t?.id==='G6'||t?.id==='G7'||t?.id==='G8'||t?.id==='G16')return revertG11(t);
 if(t?.id!=='G1'&&t?.id!=='G2'&&t?.id!=='G4')return t;
 const list=JSON.parse(_rf(new URL('../src/practice-corrections.json',import.meta.url))).filter(c=>c.topic===t.id);
 for(const c of list){if(c.worked){const line=c.workedLine??1;const w=t.content.worked.find(w=>w.title===c.worked&&w.content[line]===c.after);if(!w){if(c.layer)continue;throw new Error('G1 worked correction missing')}w.content[line]=c.before;continue}if(c.quizId){const q=t.content.quiz.find(q=>q.id===c.quizId&&q.prompt===c.after);if(!q){if(c.layer)continue;throw new Error('G1 quiz correction missing')}q.prompt=c.before;continue}const b=t.content.theory.find(b=>b.text===c.after);if(!b){if(c.layer)continue;throw new Error('G1 correction missing')}b.text=c.before}
 return t;
}
