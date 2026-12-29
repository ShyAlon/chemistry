import test from 'node:test';
import assert from 'node:assert/strict';
import catalogue from '#catalogue';
import {readFileSync} from 'node:fs';
import {guide,solidStateQuiz2Docs,quiz2FormulaContext} from '../src/solid-state-quiz2.js';
import {quiz2Sections,quiz2Href,parseSolidStateQuiz2Route,solidStateQuiz2Route,quiz2ForTopic,quiz2PracticeCount} from '../src/solid-state-quiz2-routes.js';
import {conceptMatches} from '../src/concept-terms.js';
import {searchSite} from '../src/search.js';
const rad=degrees=>degrees*Math.PI/180;
const deg=radians=>radians*180/Math.PI;
const allBlocks=[...Object.values(guide.theory).flat(),...guide.questions.flatMap(q=>[...q.prompt,...q.solution]),...guide.practice.flatMap(q=>[...q.prompt,...q.solution]),...guide.recall];
const q=n=>guide.questions[n-1];
const expression=(n)=>q(n).solution.map(b=>b.text).join(' ');

test('the guide exposes every original exercise once and exposes valid native deep links',()=>{
 assert.deepEqual(guide.questions.map(q=>q.id),Array.from({length:19},(_,i)=>i+1));
 assert.deepEqual(guide.practice.map(q=>q.id),Array.from({length:quiz2PracticeCount},(_,i)=>i+1));
 assert.deepEqual(quiz2Sections.flatMap(s=>s.questions),guide.questions.map(q=>q.id));
 for(const section of quiz2Sections){
  assert.ok(guide.theory[section.id].length>=10);
  assert.deepEqual(parseSolidStateQuiz2Route(quiz2Href(section.id)),{tab:'theory',section:section.id});
  for(const topic of section.topics)assert.equal(quiz2ForTopic(topic).id,section.id);
 }
 for(const q of guide.questions){assert.ok(q.prompt.length&&q.solution.length);assert.ok(quiz2Sections.find(s=>s.id===q.section).questions.includes(q.id))}
 for(const doc of solidStateQuiz2Docs())assert.ok(parseSolidStateQuiz2Route(doc.route),doc.route);
 for(const bad of ['solutions/0','solutions/20','practice/13','practice/01','optics/extra','recall/1','unknown','solutions/1/extra'])assert.equal(parseSolidStateQuiz2Route(solidStateQuiz2Route+'/'+bad),null,bad);
 assert.equal(parseSolidStateQuiz2Route('course/nano/quiz-2'),null);
});

test('photon energy, absorption edge, BCC dimensions and FCC measured angle are independently reproduced',()=>{
 const v=guide.values;
 assert.ok(Math.abs(v.hc/v.photonWavelength-2.1565)<.0001);
 assert.ok(v.hc/v.photonWavelength<v.gap);
 assert.ok(Math.abs(v.hc/v.gap-512.40)<.01);
 assert.match(expression(1),/2\.1565 eV/);assert.match(expression(3),/512\.40 nm/);
 const theta=rad(v.angles[0]/2);
 const d=v.xrayWavelength/(2*Math.sin(theta)),a=d*Math.sqrt(2),r=Math.sqrt(3)*a/4;
 assert.ok(Math.abs(a-3.5597)<.0001);assert.ok(Math.abs(r-1.5414)<.0001);
 assert.match(expression(16),/3\.5597 Å/);assert.match(expression(17),/1\.5414 Å/);
 const firstFccN=3;const measured=2*deg(Math.asin(v.xrayWavelength*Math.sqrt(firstFccN)/(2*v.fccA)));
 assert.ok(Math.abs(measured-38.4686)<.0001);assert.match(expression(19),/38\.4686°/);
 for(let i=0;i<7;i++){
  assert.ok(Math.abs(v.sinSquared[i]/v.sinSquared[0]-(i+1))<.003);
  const ai=v.xrayWavelength*Math.sqrt(2*(i+1))/(2*Math.sin(rad(v.angles[i]/2)));
  assert.ok(Math.abs(ai-a)<.001,'all seven peaks recover the same cell dimension');
 }
 const expanded=2*deg(Math.asin(Math.sin(theta)/1.01));assert.ok(Math.abs(expanded-35.28)<.01);
});

test('enumerated reciprocal vectors establish the seventh-peak SC/BCC distinction and FCC first peak',()=>{
 const sequences={SC:new Set(),BCC:new Set(),FCC:new Set()};
 for(let h=0;h<=5;h++)for(let k=0;k<=5;k++)for(let l=0;l<=5;l++){
  const N=h*h+k*k+l*l;if(!N)continue;sequences.SC.add(N);
  if((h+k+l)%2===0)sequences.BCC.add(N);
  if(h%2===k%2&&k%2===l%2)sequences.FCC.add(N);
 }
 const first=key=>[...sequences[key]].sort((a,b)=>a-b).slice(0,7);
 assert.deepEqual(first('SC'),[1,2,3,4,5,6,8]);assert.ok(!sequences.SC.has(7));
 assert.deepEqual(first('BCC'),[2,4,6,8,10,12,14]);assert.deepEqual(first('FCC'),[3,4,8,11,12,16,19]);
 const indexed=[...expression(15).matchAll(/\((\d)(\d)(\d)\)/g)].map(m=>m.slice(1).map(Number));
 assert.deepEqual(indexed.slice(0,7).map(([h,k,l])=>h*h+k*k+l*l),first('BCC'));
 assert.deepEqual(indexed[7],[4,0,0]);
 assert.ok(indexed.every(([h,k,l])=>(h+k+l)%2===0));
});

test('all formula displays carry contextual meanings, all blocks have unique ids, and source images stay private',()=>{
 assert.equal(new Set(allBlocks.map(b=>b.id)).size,allBlocks.length);
 for(const b of allBlocks){
  assert.ok(typeof b.text==='string'&&b.text.length);
  if(b.layout==='equation'){assert.ok(b.formulaKeys?.length&&quiz2FormulaContext(b.formulaKeys).explanation.length>20,b.id);assert.doesNotMatch(b.text,/[א-ת]/);}
  if(b.table)for(const row of b.table.rows)assert.equal(row.length,b.table.columns.length,b.id);
 }
 assert.match(quiz2FormulaContext(['carriers']).explanation,/ריכוז/);
 const serialized=JSON.stringify(guide);
 assert.doesNotMatch(serialized,/file:\/\/|\/Users\/|WhatsApp|data:image|<img|צילום ההכנה|אפשרות [a-dA-D]/);
 assert.ok(allBlocks.filter(b=>b.figure).length>=5);
});

test('course exercise index links each question to its actual guide route and glossary pills cover each section',()=>{
 const index=JSON.parse(readFileSync(new URL('../src/course-exercises-solid-state.json',import.meta.url)));
 const sheet=index.sheets.find(s=>s.id==='quiz2');assert.equal(sheet.rows.length,19);assert.ok(sheet.rows.every(row=>row.use==='original-practice'));
 for(const [i,row]of sheet.rows.entries())assert.equal(parseSolidStateQuiz2Route(row.studyGuide.href).question,i+1);
 const course=catalogue.courses.find(c=>c.id==='solid-state');
 assert.match(course.quizScope,/בוחן 2/);assert.doesNotMatch(course.quizScope,/ללא מוליכים/);
 for(const section of quiz2Sections){
  for(const id of section.topics)assert.ok(course.topics.some(t=>t.id===id));
  const matches=guide.theory[section.id].filter(b=>['Normal','Callout'].includes(b.style)&&!b.layout&&!b.table).flatMap(b=>conceptMatches(b.text,'solid-state'));
  assert.ok(matches.some(m=>m.slug),'real glossary matches in '+section.id);
 }
 // Two courses now carry a quiz 2 path, so the query must still return the solid-state guide.
 assert.ok(searchSite('בוחן 2').some(doc=>doc.route===solidStateQuiz2Route));
});

test('the two diffraction tables use the synthetic dataset and the plane table solves each indexed plane',()=>{
 const v=guide.values;const tables=[guide.theory.diffraction.find(b=>b.id==='sq2-diffraction-15').table,q(13).solution.find(b=>b.table).table];
 for(const table of tables)assert.deepEqual(table.rows.map(r=>r.slice(0,2).map(Number)),v.angles.map((angle,i)=>[angle,v.sinSquared[i]]));
 const planeRows=guide.theory.planes.find(b=>b.table).table.rows;
 for(const [i,[label,intercepts]] of planeRows.entries()){
  const indices=[...label].slice(1,-1).map(Number);
  const want='('+indices.map(k=>k===0?'∞':k===1?'1':'1/'+k).join(', ')+')';
  assert.equal(intercepts,want);assert.ok(expression(i+10).includes(want));assert.ok(q(i+10).prompt[0].text.includes(label));
 }
 for(const doc of solidStateQuiz2Docs().filter(d=>d.route.includes('/solutions/')||d.route.includes('/practice/'))){
  const parsed=parseSolidStateQuiz2Route(doc.route);const item=(parsed.tab==='practice'?guide.practice:guide.questions)[parsed.question-1];
  assert.deepEqual(doc.body,item.prompt.map(b=>b.text),'search does not reveal solutions');
 }
});
