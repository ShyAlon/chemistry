import catalogueSource from '#catalogue';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {papers,paperSources,paperRoute,paperFromRoute,papersForCourse,hasNanoComparison,nanoComparisonPeer} from '../src/paper-discussions.js';
const catalogue=structuredClone(catalogueSource);
test('embedded paper evidence retains provenance, dimensions and reachable figure references',()=>{
 const paper=papers.find(p=>p.id==='perovskite-tandem-2025');
 const base=new URL('../public/papers/perovskite-tandem-2025/',import.meta.url);
 const provenance=JSON.parse(readFileSync(new URL('provenance.json',base)));
 assert.equal(provenance.doi,'10.1038/s41586-025-09773-7');
 assert.equal(paper.media.length,4);
 for(const media of paper.media){
  const image=readFileSync(new URL('../public/'+media.path,import.meta.url));
  const record=provenance.figures.find(f=>media.path.endsWith('/'+f.file));
  assert.equal(createHash('sha256').update(image).digest('hex'),record.sha256);
  assert.equal(image.readUInt32BE(16),media.width);
  assert.equal(image.readUInt32BE(20),media.height);
  assert.ok(media.alt.length>50&&media.guide.length>70&&media.locator&&media.source);
 }
 const evidenceIds=paper.figures.flatMap(f=>f.sourceFigures||[]);
 for(const id of paper.media.map(m=>m.id))assert.ok(evidenceIds.includes(id));
 for(const section of [...paper.sections,...paper.figures]){
  for(const id of section.sourceFigures||[])assert.ok(paper.media.some(m=>m.id===id));
 }
 assert.ok(paper.figures.some(f=>f.visual==='current'));
 assert.ok(paper.figures.some(f=>f.visual==='retention'));
});
test('paper routes, entries, and peers stay within their registered course',()=>{
 const nano=papersForCourse('nano'),nuclear=papersForCourse('nuclear');
 assert.deepEqual(nano.map(p=>p.id),['shape-2026','pbse-2017','perovskite-tandem-2025']);
 assert.deepEqual(nuclear.map(p=>p.id),['co2-to-co']);
 assert.deepEqual(papersForCourse('84101'),[]);
 for(const p of papers){assert.equal(paperFromRoute(paperRoute(p)),p);assert.equal(paperFromRoute('/'+paperRoute(p)),p)}
 assert.equal(new Set(papers.map(paperRoute)).size,papers.length);
 for(const r of ['course/84101/papers/pbse-2017','course/nano/N8','course/nano/papers/turkevich','course/nano/papers/pbse-2017/extra','course/nano/papers/co2-to-co','course/nuclear/papers/perovskite-tandem-2025','course/nuclear/papers/shape-2026','course/nuclear/papers/co2-to-co/extra'])assert.equal(paperFromRoute(r),null);
 assert.ok(nano.slice(0,2).every(hasNanoComparison));assert.equal(hasNanoComparison(nano[2]),false);assert.equal(nanoComparisonPeer(nano[2]),null);assert.equal(nanoComparisonPeer(nano[0]),nano[1]);assert.equal(nanoComparisonPeer(nano[1]),nano[0]);
 assert.equal(hasNanoComparison(nuclear[0]),false);assert.equal(nanoComparisonPeer(nuclear[0]),null);
 assert.equal(catalogue.courses.find(c=>c.id==='nano').topics.length,28);
 assert.equal(catalogue.courses.find(c=>c.id==='nuclear').topics.length,10);
});
test('paper guides include sourced argument, figure analysis, worked reasoning and oral checkpoints',()=>{
 for(const p of papersForCourse('nano').filter(hasNanoComparison)){assert.ok(p.opener.length>300);assert.ok(p.sections.length>=10);assert.equal(p.figures.length,4);assert.ok(p.examples.length>=3);assert.equal(p.oral.length,10);assert.ok(paperSources[p.source]);
 for(const s of p.sections){assert.ok(s.ref);assert.ok(s.paragraphs.length>=2);for(const t of s.paragraphs)assert.ok(t.length>90)}
 for(const f of p.figures)for(const k of ['title','ref','observe','claim','limit','question'])assert.ok(f[k]?.length>(k==='ref'?0:10),p.id+'/'+k);
 for(const q of p.oral){assert.equal(q.length,3);assert.ok(q[0].endsWith('?'));assert.ok(q[1].length>80);assert.ok(q[2].length>20)}
 }
 for(const s of Object.values(paperSources))assert.match(s.url,/^https:\/\//);
});
test('load-bearing distinctions stay explicit in both paper guides',()=>{
 const shape=JSON.stringify(papers[0]),pbse=JSON.stringify(papers[1]);
 for(const term of ['UPD','EDS','Pd','reliable','אינה','ליגנד'])assert.ok(shape.includes(term),term);
 for(const term of ['0.5-2%','73-83%','400 nm','2 ns','83-97%','כתב-היד','גאוסיאנ','אינו מודד ישירות'])assert.ok(pbse.includes(term),term);
 assert.ok(Math.abs(100/8**(1/3)-50)<1e-10);assert.equal(4*.02,.08);assert.equal(Math.sqrt(100**2-80**2),60);assert.ok(Math.abs(Math.log(2)/.1-6.9314718056)<1e-9);
});

test('Nuclear guide has distinct measures, qualified mechanism, figure locators, and reproducible worked checks',()=>{
 const [p]=papersForCourse('nuclear');
 assert.deepEqual(p.sections.slice(0,3).map(s=>s.title),['תקציר','מוטיבציה','מה לוקחים מהמאמר']);
 assert.deepEqual(p.sections.flatMap(s=>s.visual?[s.visual]:[]),['cell','mechanism']);
 assert.equal(p.figures.length,4);assert.equal(p.oral.length,4);assert.equal(p.terms.length,5);
 assert.ok(p.figures.every(f=>f.ref&&f.observe&&f.claim&&f.limit&&f.question));
 assert.match(p.figures[1].question,/יגדל בלי שקצב הפקתו יעלה/);
 assert.match(p.collapseNote,/אין די במאמר כדי לקבוע באיזו מנה התא כשל/);
 assert.match(p.sections[4].paragraphs[0],/איור 5 ממחיש את המסלול השני בלבד/);
 assert.match(p.terms[0].definition,/n\(CO\)\/\[n\(CO\)\+n\(CO₂\)\]/);
 assert.ok(p.examples.every(e=>e.calculation&&e.prompt&&e.answer));
 const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-10);
 near((25-20)/20,.25);near(.25/(.25+.75),.25);near(.90*.90,.81);near(1.1*.70,.77);
});

test('the tandem study guide retains qualified evidence and does not conflate efficiencies',()=>{
 const p=paperFromRoute('course/nano/papers/perovskite-tandem-2025');
 assert.deepEqual(p.sections.slice(0,3).map(s=>s.title),['תקציר','מוטיבציה','מה לוקחים מהמאמר']);
 assert.deepEqual(p.sections.flatMap(s=>s.visual?[s.visual]:[]),['light','interface']);
 assert.equal(p.figures.length,4);assert.equal(p.examples.length,3);assert.equal(p.oral.length,4);assert.equal(p.terms.length,7);
 assert.equal(paperSources[p.source].url,'https://www.nature.com/articles/s41586-025-09773-7');
 assert.match(paperSources[p.supplement].url,/41586_2025_9773_MOESM1_ESM\.pdf$/);
 const [orientation,,current,efficiencies]=p.sections[2].paragraphs;
 assert.match(orientation,/לא נצפה ישירות/);
 assert.match(current,/16\.6 mA\/cm².+EQE.+לא מחברים את הערכים ל־33\.2 mA\/cm²/);
 assert.match(efficiencies,/30\.6% בסריקה בכיוון ההפוך ול־30\.2% במדידת מצב יציב/);
 assert.match(efficiencies,/JET מדדה בנפרד יעילות מיוצבת של 30\.1% ו־29\.6%/);
 assert.match(efficiencies,/29\.6% מעקומת צפיפות זרם–מתח \(J–V\), בשטח מפתח של 1\.05 cm² \(עמ׳ 606; איור משלים 58a\)/);
 assert.match(p.figures[3].limit,/אין זו יעילות המרה של 87%/);
 assert.match(p.oral[2][0],/16\.6 mA\/cm².*33\.2 mA\/cm²/);
 assert.equal(Math.round(2.211*16.6*.834*10)/10,30.6);
 assert.equal(30*.87,26.1);
});
