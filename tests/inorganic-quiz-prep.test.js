import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import catalogue from '#catalogue';
import {guide,inorganicPrepDocs,chapterSourceLinks,overlapCases} from '../src/inorganic-quiz-prep.js';
import {inorganicPrepChapters,inorganicPrepRoute,inorganicPrepHref,parseInorganicPrepRoute,inorganicPrepForTopic} from '../src/inorganic-quiz-prep-routes.js';
import {prepTerms,prepTermBySlug,prepTermMatches,prepTermHref} from '../src/inorganic-prep-terms.js';
import {numericCorrect} from '../src/logic.js';
import {searchSite} from '../src/search.js';
const course=catalogue.courses.find(c=>c.id==='84102');
const question=n=>guide.questions.find(q=>q.id===n);
const allBlocks=[...Object.values(guide.chapters).flatMap(c=>[...c.blocks,...c.examples.flatMap(e=>e.solution)]),...guide.questions.flatMap(q=>q.solution),...guide.recall];

test('the supplied scope has a native complete path, including latest thermodynamics and the requested VB emphasis',()=>{
 assert.equal(inorganicPrepChapters.length,12);
 assert.deepEqual(Object.keys(guide.chapters).sort(),inorganicPrepChapters.map(c=>c.id).sort());
 assert.deepEqual(guide.questions.map(q=>q.id),Array.from({length:46},(_,i)=>i+1));
 assert.equal(Object.values(guide.chapters).reduce((n,c)=>n+c.examples.length,0),29);
 for(const c of inorganicPrepChapters){
  assert.ok(guide.chapters[c.id].blocks.length>=10,c.id);
  assert.ok(guide.chapters[c.id].examples.length>=2,c.id);
  assert.ok(chapterSourceLinks[c.id]?.[1].startsWith('https://'),c.id);
  for(const id of [...c.topics,...(c.prerequisites||[])])assert.ok(course.topics.some(t=>t.id===id),id);
  assert.ok(guide.questions.some(q=>q.chapter===c.id),c.id);
  assert.ok(parseInorganicPrepRoute(inorganicPrepHref(c.id)),c.id);
 }
 assert.ok(guide.chapters['valence-bond'].blocks.length>=20);
 assert.equal(guide.questions.filter(q=>q.chapter==='valence-bond').length,6);
 assert.equal(guide.questions.filter(q=>q.chapter==='bond-types').length,10);
 for(const [id,n] of [['radii',3],['lewis',3],['geometry',4],['hybridization',4]])assert.equal(guide.questions.filter(q=>q.chapter===id).length,n,id);
 const thermo=JSON.stringify([guide.chapters.enthalpy,guide.chapters.entropy]);
 for(const phrase of ['אנתלפיית היווצרות','חוק הס','החוק השלישי','אנטרופיה','מצבי צבירה'])assert.ok(thermo.includes(phrase));
 for(const id of ['P13','P11','P14','P15','P16','P17'])assert.ok(inorganicPrepForTopic(id).length);
});

test('all search destinations parse as native routes and invalid question/child paths fail',()=>{
 for(const doc of inorganicPrepDocs())assert.ok(parseInorganicPrepRoute(doc.route),doc.route);
 for(const bad of ['practice/0','practice/47','practice/01','practice/1/extra','radii/extra','unknown','terms/../radii'])assert.equal(parseInorganicPrepRoute(inorganicPrepRoute+'/'+bad),null,bad);
 assert.equal(parseInorganicPrepRoute('course/84101/quiz-prep'),null);
 assert.deepEqual(parseInorganicPrepRoute(inorganicPrepRoute),{tab:'map'});
 assert.ok(searchSite('הכנה לבוחן באי אורגנית').some(d=>d.route===inorganicPrepRoute));
 assert.ok(searchSite('sigma pi delta').some(d=>d.route===inorganicPrepRoute+'/bond-types'));
 const byRoute=new Map(inorganicPrepDocs().map(d=>[d.route,d]));
 for(const q of guide.questions)assert.deepEqual(byRoute.get(inorganicPrepRoute+'/practice/'+q.id).body,[q.prompt]);
});

test('the guide uses the course glossary and native shared definitions, plus local terms with chapter links',()=>{
 for(const text of ['רדיוס אטומי','רזוננס','תורת קשר הערכיות','אנטרופיה','אנתלפיה','קשר δ']){
  const matches=prepTermMatches(text);assert.ok(matches.length,text);
  for(const match of matches){const t=prepTermBySlug.get(match.slug);assert.ok(t?.def.length>20,match.slug);assert.ok(prepTermHref(t).startsWith('#course/'))}
 }
 assert.ok(prepTerms.some(t=>t.local&&t.slug==='delta-bond'));
 assert.ok(prepTerms.some(t=>!t.local&&t.owner==='84102'));
 assert.ok(prepTerms.some(t=>!t.local&&t.owner==='general-chemistry-2'&&t.slug==='entropy'));
 assert.ok(prepTermMatches('ΔS = 0').length===0,'bare formula does not become a concept pill');
});

test('all equations have contextual meanings and spoken readings; content has unique IDs and no private-source assets',()=>{
 const ids=allBlocks.map(b=>b.id);assert.equal(new Set(ids).size,ids.length);
 for(const b of allBlocks){
  if(b.layout==='equation'){assert.ok(b.explanation?.length>20,b.id);assert.ok(b.speech?.length>20,b.id);assert.doesNotMatch(b.text,/[א-ת]/,b.id)}
  if(b.table)for(const row of b.table.rows)assert.equal(row.length,b.table.columns.length,b.id);
 }
 assert.doesNotMatch(JSON.stringify(guide),/file:\/\/|\/Users\/|WhatsApp|data:image|<img/);
 const source=readFileSync(new URL('../src/InorganicQuizPrep.jsx',import.meta.url),'utf8');
 assert.doesNotMatch(source,/localStorage|saveAnswer|savePractice|firebase/);
 const topicFiles=course.topics.filter(t=>['P13','P11','P14','P15','P16','P17'].includes(t.id));assert.equal(topicFiles.length,6);
});

test('VB hybrid combinations conserve dimension, norm and orthogonality and give tetrahedral directions',()=>{
 const rows=[[1,1,1,1],[1,1,-1,-1],[1,-1,1,-1],[1,-1,-1,1]].map(r=>r.map(x=>x/2));
 for(let i=0;i<4;i++)for(let j=0;j<4;j++)assert.equal(rows[i].reduce((n,x,k)=>n+x*rows[j][k],0),i===j?1:0);
 for(const row of rows)assert.equal(row[0]**2,.25);
 const a=rows[0].slice(1),b=rows[1].slice(1);const cos=a.reduce((n,x,i)=>n+x*b[i],0)/Math.sqrt(a.reduce((n,x)=>n+x*x,0)*b.reduce((n,x)=>n+x*x,0));
 assert.ok(Math.abs(Math.acos(cos)*180/Math.PI-109.47122)<.00001);
 for(const [v,H,pairs,bonds] of [[4,4,0,4],[5,3,1,3],[6,2,2,2]])assert.equal(v+H,2*(pairs+bonds));
});

test('sigma/pi/delta are classified by axis symmetry, independently of an s/p/d letter or antibonding node',()=>{
 const classifications={ss:'sigma',spz:'sigma',spx:'none',pxpx:'pi',pxpy:'none',pzpz:'sigma',dz2:'sigma',dxz:'pi',dxy:'delta'};
 assert.deepEqual(Object.fromEntries(overlapCases.map(c=>[c.id,c.kind])),classifications);
 const bondChapter=guide.chapters['bond-types'].blocks.map(b=>b.text).join(' ');
 for(const phrase of ['σ*','π*','δ*','סימטריה','פאזה','אכלוס','שני מישורי צומת'])assert.ok(bondChapter.includes(phrase),phrase);
 const expected={14:1,15:2,16:3,17:0,18:2,19:1,20:3,21:0,35:1,36:3,43:1,44:1,45:2,46:3};
 for(const [id,correct]of Object.entries(expected))assert.equal(question(Number(id)).correct,correct,id);
});

test('independent electron populations give the O2 and N2-family bond orders and spin counts',()=>{
 function fill(electrons,levels){let bonding=0,anti=0,unpaired=0;for(const [deg,type]of levels){const n=Math.min(electrons,2*deg);electrons-=n;if(type==='b')bonding+=n;else anti+=n;unpaired+=n<=deg?n:2*deg-n;}assert.equal(electrons,0);return {bo:(bonding-anti)/2,unpaired}}
 const oxygen=[[1,'b'],[1,'a'],[1,'b'],[2,'b'],[2,'a'],[1,'a']];
 const nitrogen=[[1,'b'],[1,'a'],[2,'b'],[1,'b'],[2,'a'],[1,'a']];
 assert.deepEqual(fill(12,oxygen),{bo:2,unpaired:2});assert.deepEqual(fill(13,oxygen),{bo:1.5,unpaired:1});assert.deepEqual(fill(14,oxygen),{bo:1,unpaired:0});
 assert.deepEqual(fill(10,nitrogen),{bo:3,unpaired:0});assert.deepEqual(fill(9,nitrogen),{bo:2.5,unpaired:1});
 assert.equal(question(22).fields[0].value,fill(13,oxygen).bo);
});

test('numeric keys and displayed calculations agree with independent arithmetic and reject incorrect magnitudes or signs',()=>{
 const results={3:[-349],7:[4+3*6+2],13:[1.85/(2*Math.cos(104.5/2*Math.PI/180))],22:[1.5],26:[6+2+1,1],27:[13+8,3+2],29:[414+243-339-431],30:[-393.5+110.5],31:[1000/300-1000/400],32:[2*70+205.2-2*109.6]};
 for(const [id,values]of Object.entries(results)){
  const q=question(Number(id));assert.deepEqual(q.fields.map(f=>f.value),values,id);
  assert.ok(numericCorrect(values.map(String),q.fields.map(f=>f.unit),q.fields),id);
  assert.ok(!numericCorrect(values.map(n=>String(n*1.1)),q.fields.map(f=>f.unit),q.fields),id+' rejects ten percent error');
  assert.ok(!numericCorrect(values.map(()=> '0'),q.fields.map(f=>f.unit),q.fields),id+' rejects zero');
 }
 assert.match(guide.chapters.dipoles.examples[0].solution[0].text,/≈ 1\.51 D$/);
 assert.match(question(13).solution[0].text,/≈ 1\.51 D$/);
 const H=guide.chapters.enthalpy.examples.flatMap(e=>e.solution).map(b=>b.text).join(' ');assert.match(H,/−113/);assert.match(H,/−283/);
 const S=guide.chapters.entropy.examples.flatMap(e=>e.solution).map(b=>b.text).join(' ');assert.match(S,/126\.0/);assert.match(S,/0\.833/);
});

test('the recap lesson 2 additions are carried into the chapters and the practice set',()=>{
 const table=guide.chapters.hybridization.blocks.find(b=>b.id==='iqp-hybridization-ch-table');
 assert.deepEqual(table.table.rows,[['2p, לא מוכלא','1.12','80 (335)'],['sp³, אתאן','1.10','101 (422)'],['sp², אתן','1.08','106 (444)'],['sp, אתין','1.06','121 (506)']]);
 for(const row of table.table.rows){const [kcal,kj]=row[2].match(/(\d+) \((\d+)\)/).slice(1);assert.ok(Math.abs(Number(kcal)*4.184-Number(kj))<1,'kcal to kJ: '+row.join('/'))}
 assert.deepEqual(table.table.rows.map(r=>Number(r[1])),[1.12,1.10,1.08,1.06],'lengths shorten as s character rises');
 const prose=id=>guide.chapters[id].blocks.map(b=>b.text).join(' ');
 assert.match(prose('dipoles'),/דיאלקטרי/);assert.match(prose('dipoles'),/כ־80/);assert.match(prose('dipoles'),/כ־21/);
 assert.match(prose('molecular-orbitals'),/כל חומר דיאמגנטי/);assert.match(prose('molecular-orbitals'),/גוברת/);
 assert.match(prose('bond-types'),/2־בוטן/);assert.match(prose('bond-types'),/ציס/);assert.match(prose('bond-types'),/טרנס/);
 assert.match(prose('radii'),/X₂Y/);assert.match(prose('lewis'),/N₂O/);
 assert.match(question(43).solution[0].text,/Na⁺ \(116 pm\)/);
 assert.match(question(43).solution[0].text,/S²⁻ \(170 pm\)/);
 assert.match(question(44).solution[0].text,/\+1/);assert.match(question(45).solution[0].text,/AX₂E/);
 assert.match(question(46).solution[0].text,/180°/);
 assert.deepEqual([43,44,45,46].map(id=>question(id).chapter),['radii','lewis','geometry','hybridization']);
});

test('the latest exercise links preserve existing rows and resolve to real native worked examples',()=>{
 const index=JSON.parse(readFileSync(new URL('../src/course-exercises-84102.json',import.meta.url)));
 assert.equal(index.preparation.href,inorganicPrepHref());
 for(const id of ['hw6','hw8','hw9','hw10','rec11','hw11']){const sheet=index.sheets.find(s=>s.id===id);assert.ok(parseInorganicPrepRoute(sheet.preparation.href));for(const row of sheet.rows)for(const link of row.links){const topic=course.topics.find(t=>t.id===link.topic);assert.ok(topic);if(link.kind==='worked')assert.ok(topic.content.worked[Number(link.id)-1]);}}
});
