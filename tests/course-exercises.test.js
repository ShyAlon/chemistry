import catalogue from '#catalogue';
import {test} from 'node:test';import assert from 'node:assert/strict';
import fs from 'node:fs';
import {build,SHEETS,REASONS,refLabel} from '../scripts/build-course-exercises.mjs';
const data=JSON.parse(fs.readFileSync(new URL('../src/course-exercises-84101.json',import.meta.url),'utf8'));
const course=catalogue.courses.find(c=>c.id==='84101');
const topic=id=>course.topics.find(t=>t.id===id);

test('the exercise index is generated from the coverage maps and is up to date',()=>{
 assert.deepEqual(data,JSON.parse(JSON.stringify(build())));
 assert.equal(data.sheets.length,SHEETS.length);
});
test('every link resolves to a real theory block, worked example or quiz question',()=>{
 let n=0;
 const check=l=>{const t=topic(l.topic);assert.ok(t,'topic '+l.topic);const c=t.content||t;n++;
  if(l.kind==='worked')assert.ok(/^\d+$/.test(l.id)&&Number(l.id)>=1&&Number(l.id)<=(c.worked||t.worked).length,'worked '+l.topic+'/'+l.id);
  else if(l.kind==='quiz')assert.ok((c.quiz||t.quiz).some(q=>String(q.id)===l.id),'quiz '+l.topic+'/'+l.id);
  else assert.ok((c.theory||t.theory).some(b=>b.id===l.id),'theory '+l.topic+'/'+l.id)};
 for(const s of data.sheets){for(const r of s.rows)r.links.forEach(check);for(const l of s.lessons||[]){assert.ok(topic(l.topic));l.links.forEach(check)}}
 assert.ok(n>300,'links checked: '+n);
});
test('every question has a covering item or a stated reason',()=>{
 for(const s of data.sheets)for(const r of s.rows){
  if(r.use==='not-covered'){assert.ok(r.reason&&r.reason.length>20,s.id+r.ref);assert.equal(r.links.length,0)}
  else{assert.ok(r.links.length>0,s.id+' '+r.ref+' has no link');assert.ok(!r.reason)}
 }
 assert.deepEqual(Object.keys(REASONS).length,data.sheets.flatMap(s=>s.rows).filter(r=>r.use==='not-covered').length);
});
test('display text carries no topic codes, page or slide locators',()=>{
 const text=[];for(const s of data.sheets){text.push(s.title);for(const r of s.rows){text.push(r.label);if(r.reason)text.push(r.reason)}}
 for(const t of text){assert.doesNotMatch(t,/\b(?:G|P|E|SS)\d{1,2}\b/,t);assert.doesNotMatch(t,/שקף|עמוד|\bp\d/,t)}
 assert.equal(refLabel('Q3ג'),'שאלה 3 סעיף ג');assert.equal(refLabel('Q1יא-יב'),'שאלה 1 סעיפים יא-יב');assert.equal(refLabel('p5-14'),null);
});
test('known homework 3 mapping: questions 1-5 and 7 in the solutions lesson, 6, 8 and 9 in the reactions lesson',()=>{
 const hw=data.sheets.find(s=>s.id==='hw3');assert.equal(hw.rows.length,9);
 const topics=q=>[...new Set(hw.rows.find(r=>r.ref===q).links.map(l=>l.topic))];
 for(const q of ['Q1','Q2','Q3','Q4','Q5','Q7'])assert.ok(topics(q).includes('G6'),q);
 for(const q of ['Q6','Q8','Q9'])assert.ok(topics(q).includes('G7'),q);
});

// General Chemistry II exercise index: written by hand from the TA sheets, so the test pins the question list of each sheet.
const gc2=JSON.parse(fs.readFileSync(new URL('../src/course-exercises-general-chemistry-2.json',import.meta.url),'utf8'));
const gc2course=catalogue.courses.find(c=>c.id==='general-chemistry-2');
const gc2topic=id=>gc2course.topics.find(t=>t.id===id);
test('GC2 index: each section lists its verified question refs, including companion sources',()=>{
 const expected={ex1:5,ex2:5,ex3:6,rec1:5,rec2:6,rec3:['Q1','Q2','Q3','Q4','Q5א-ב','Q5ג','Q6א','Q6ב-ד'],rec4:['Q1','Q2','Q5א','Q5ב','Q3','Q4'],rec5:6,rec6:['Q1','Q3א','Q3ב'],rec7:5,hw1:8,hw2:7,hw3:7,hw4:16,hw6:7,hw7:6};
 assert.deepEqual(gc2.sheets.map(s=>s.id),Object.keys(expected));
 for(const s of gc2.sheets)assert.deepEqual(s.rows.map(r=>r.ref),Array.isArray(expected[s.id])?expected[s.id]:Array.from({length:expected[s.id]},(_,i)=>'Q'+(i+1)),s.id);
});
test('GC2 recitation provenance matches the index and distinguishes adaptations from reuse',()=>{
 const expected={rec3:['data-and-method','data-and-method','data-and-method','data-and-method','data-and-method','data-and-method','data-and-method','data-and-method'],rec4:['data-and-method','adapted-source','adapted-source','adapted-source','adapted-source','data-and-method'],rec5:['adapted-source','adapted-source','adapted-source','data-and-method','adapted-source','adapted-source'],rec6:['adapted-source','adapted-source','adapted-source']};
 for(const [i,id] of ['rec3','rec4','rec5','rec6'].entries()){
  const topic=['E8','E9','E10','E11'][i];
  const sheet=gc2.sheets.find(s=>s.id===id);
  const map=JSON.parse(fs.readFileSync(new URL('../ingest/general-chemistry-2/coverage/'+topic+'.json',import.meta.url)));
  const items=map.supportingSources[0].items;
  assert.deepEqual(sheet.rows.map(r=>r.use),expected[id]);
  for(const r of sheet.rows){
   if(id==='rec3'&&r.ref==='Q5ג'){
    assert.deepEqual(items.find(x=>x.ref===r.ref),{ref:'Q5ג',use:'adapted-source',targets:['worked:23']});
    assert.deepEqual(map.lessonAdditions.find(x=>x.id==='a15').targets,r.links.map(l=>l.kind+':'+l.id));
    continue;
   }
   // Recitation 4's deck and two-page handout are companions; the handout supplies Q4.
   const item=(id==='rec4'&&r.ref==='Q4')?map.supportingSources.find(s=>s.file==='תרגיל כיתה 4 - תרמודינמיקה.pdf').items.find(x=>x.ref==='Q4'):items.find(x=>x.ref===r.ref);assert.equal(item.use,r.use);
   assert.deepEqual(id==='rec4'&&r.ref==='Q4'?item.targets.filter(t=>t.startsWith('worked:')):item.targets,r.links.map(l=>l.kind+':'+l.id));
  }
  if(id==='rec6')assert.deepEqual(items.at(-1),{ref:'p16-19',use:'data-and-method',targets:['worked:6','worked:2']});
 }
});
test('GC2 Recitation 3 exposes complete benzene tasks and a balancing prompt, not their answers',()=>{
 const r3=gc2.sheets.find(s=>s.id==='rec3'), worked=gc2topic('E8').content.worked;
 assert.deepEqual(r3.rows.map(r=>r.links.map(l=>l.id)),[['19'],['20'],['21'],['22'],['23'],['37'],['24'],['22']]);
 const [bz,eth]=worked.slice(22);
 const [benzPrompt,ethPrompt]=[bz,eth].map(w=>JSON.stringify(w.recitationPrompt));
 assert.match(benzPrompt,/−3267\.4 kJ/);
 assert.match(benzPrompt,/C₆H₆\(l\) \+ 15\/2 O₂\(g\) → 6CO₂\(g\) \+ 3H₂O\(g\)/);
 assert.doesNotMatch(benzPrompt,/49\.0|6534\.8|3135\.4|C₆H₆\(g\)/);
 for(const a of ['+49.0 kJ/mol','+6534.8 kJ','−3135.4 kJ'])assert.ok(JSON.stringify(bz.recitationSolution).includes(a),a);
 assert.match(ethPrompt,/___ C₂H₅OH\(l\) \+ ___ O₂\(g\) → ___ CO₂\(g\) \+ ___ H₂O\(l\)/);
 assert.doesNotMatch(ethPrompt,/3O₂|2CO₂|3H₂O/);
 assert.ok(eth.recitationSolution.some(b=>b.text==='C₂H₅OH(l) + 3O₂(g) → 2CO₂(g) + 3H₂O(l)'));
 const gas=worked[36], gasPrompt=JSON.stringify(gas.recitationPrompt), gasSolution=JSON.stringify(gas.recitationSolution);
 assert.match(gasPrompt,/C₆H₆\(g\) \+ 15\/2 O₂\(g\) → 6CO₂\(g\) \+ 3H₂O\(g\)/);
 assert.match(gasPrompt,/\+33\.6 kJ\/mol/);assert.doesNotMatch(gasPrompt,/3169\.0|132\.0/);
 assert.match(gasSolution,/C₆H₆\(g\) → C₆H₆\(l\); ΔH° = −33\.6 kJ/);
 assert.match(gasSolution,/−33\.6 − 3267\.4 \+ 132\.0 = −3169\.0 kJ/);
});
test('GC2 index: every link resolves, every row has a link or a stated reason, no locators in display text',()=>{
 const check=l=>{const t=gc2topic(l.topic);assert.ok(t,'topic '+l.topic);const c=t.content||t;
  if(l.kind==='worked')assert.ok(/^\d+$/.test(l.id)&&Number(l.id)>=1&&Number(l.id)<=c.worked.length,'worked '+l.topic+'/'+l.id);
  else if(l.kind==='quiz')assert.ok(c.quiz.some(q=>String(q.id)===l.id),'quiz '+l.topic+'/'+l.id);
  else assert.ok(c.theory.some(b=>b.id===l.id),'theory '+l.topic+'/'+l.id)};
 for(const s of gc2.sheets){
  for(const r of s.rows){
   if(r.use==='not-covered'){assert.ok(r.reason&&r.reason.length>20,s.id+r.ref);assert.equal(r.links.length,0)}
   else{assert.ok(r.links.length>0,s.id+r.ref);assert.ok(!r.reason);r.links.forEach(check)}
   assert.doesNotMatch(r.label+(r.reason||''),/\b(?:G|P|E|SS)\d{1,2}\b|שקף|עמוד/);
  }
  for(const l of s.lessons||[]){assert.ok(gc2topic(l.topic));l.links.forEach(check)}
  assert.doesNotMatch(s.title,/\b(?:G|P|E|SS)\d{1,2}\b|שקף|עמוד/);
 }
});

// Solid State exercise index: written by hand from the eleven recitation (TA) sheets and the practice quiz.
const ss=JSON.parse(fs.readFileSync(new URL('../src/course-exercises-solid-state.json',import.meta.url),'utf8'));
const sscourse=catalogue.courses.find(c=>c.id==='solid-state');
test('Solid State index: sheets, questions, every link resolves, no locators or topic codes in display text',()=>{
 const expected={ta1:['Q1','Q2'],ta2:['Q1','Q2','Q3','Q4','Q5','Q6'],ta3:['Q1','Q2','Q3'],ta4:['Q1','Q2','Q3'],ta5:['Q1','Q2','Q3'],ta6:['Q1','Q2'],ta7:['Q1','Q2','Q3'],ta8:['cubic-packing','directions','miller-plane'],ta9:['Q1','Q2','Q3'],ta10:['Q1','mo-tube','fcc-five-peaks'],ta11:['Q1','Q2','Q3'],quiz1:['Q1א','Q1ב','Q2','Q3א','Q3ב','Q3ג'],quiz2:Array.from({length:19},(_,i)=>'Q'+(i+1))};
 assert.deepEqual(ss.sheets.map(s=>s.id),Object.keys(expected));
 const check=l=>{const t=sscourse.topics.find(x=>x.id===l.topic);assert.ok(t,'topic '+l.topic);const c=t.content||t;
  if(l.kind==='worked')assert.ok(/^\d+$/.test(l.id)&&Number(l.id)>=1&&Number(l.id)<=c.worked.length,'worked '+l.topic+'/'+l.id);
  else if(l.kind==='quiz')assert.ok(c.quiz.some(q=>String(q.id)===l.id),'quiz '+l.topic+'/'+l.id);
  else assert.ok(c.theory.some(b=>b.id===l.id),'theory '+l.topic+'/'+l.id)};
 for(const s of ss.sheets){
  assert.deepEqual(s.rows.map(r=>r.ref),expected[s.id],s.id);
  for(const r of s.rows){assert.ok(r.links.length>0,s.id+r.ref);r.links.forEach(check);assert.doesNotMatch(r.label,/\b(?:G|P|E|SS)\d{1,2}\b|שקף|עמוד/)}
  assert.doesNotMatch(s.title,/\b(?:G|P|E|SS)\d{1,2}\b|שקף|עמוד/);
 }
});

// Inorganic exercise index: written by hand from the homework sheets, so the test pins the question count of each sheet.
const inorg=JSON.parse(fs.readFileSync(new URL('../src/course-exercises-84102.json',import.meta.url),'utf8'));
const inorgCourse=catalogue.courses.find(c=>c.id==='84102');
test('Inorganic index: sheets, questions, every link resolves, no locators or topic codes in display text',()=>{
 const expected={hw1:4,hw2:5,hw3:9,hw4:10,hw6:5,hw8:7,hw9:9,hw10:4,rec11:3,hw11:4};
 assert.deepEqual(inorg.sheets.map(s=>s.id),['original-practice','original-practice-models',...Object.keys(expected)]);
 const check=l=>{const t=inorgCourse.topics.find(x=>x.id===l.topic);assert.ok(t,'topic '+l.topic);const c=t.content||t;
  if(l.kind==='worked')assert.ok(/^\d+$/.test(l.id)&&Number(l.id)>=1&&Number(l.id)<=c.worked.length,'worked '+l.topic+'/'+l.id);
  else if(l.kind==='quiz')assert.ok(c.quiz.some(q=>String(q.id)===l.id),'quiz '+l.topic+'/'+l.id);
  else assert.ok(c.theory.some(b=>b.id===l.id),'theory '+l.topic+'/'+l.id)};
 for(const s of inorg.sheets.filter(s=>!s.id.startsWith('original-practice'))){
  assert.deepEqual(s.rows.map(r=>r.ref),Array.from({length:expected[s.id]},(_,i)=>'Q'+(i+1)),s.id);
  for(const r of s.rows){assert.ok(r.links.length>0,s.id+r.ref);r.links.forEach(check);assert.doesNotMatch(r.label,/\b(?:G|P|E|SS)\d{1,2}\b|שקף|עמוד/)}
  assert.doesNotMatch(s.title,/\b(?:G|P|E|SS)\d{1,2}\b|שקף|עמוד/);
 }
});

test('Inorganic original practice lists the six reviewed examples once without implying source-question coverage',()=>{
 const fixture=JSON.parse(fs.readFileSync(new URL('./fixtures/inorganic-six-practice.json',import.meta.url),'utf8'));
 const expected=Object.entries(fixture).flatMap(([topic,{additions}])=>additions.map(({i,title})=>({topic,i,title})));
 const sheet=inorg.sheets[0];assert.equal(sheet.id,'original-practice');assert.equal(sheet.rows.length,6);
 const prior=new Set(inorg.sheets.slice(1).flatMap(s=>s.rows.flatMap(r=>r.links.map(l=>`${l.topic}/${l.kind}/${l.id}`))));
 for(const [index,{topic,i,title}] of expected.entries()){
  const row=sheet.rows[index],ex=inorgCourse.topics.find(t=>t.id===topic).content.worked[i-1];
  assert.equal(ex.title,title);
  assert.deepEqual(row,{ref:`practice-${index+1}`,label:title.replace(/^תרגול: /u,''),use:'original-practice',links:[{topic,kind:'worked',id:String(i)}]});
  assert.ok(!prior.has(`${topic}/worked/${i}`));
 }
});

test('GC2 Recitation 4 distinguishes the visible prompt from the adapted extension',()=>{
 const map=JSON.parse(fs.readFileSync(new URL('../ingest/general-chemistry-2/coverage/E9.json',import.meta.url)));
 const handout=map.supportingSources.find(s=>s.sha256==='7291e0755a9d16ae398c64aa7a8733319c32c3ac42d2f2c092639ae7046be568');
 const refs=handout.items.filter(x=>x.ref==='Q5ב');
 assert.deepEqual(refs.map(x=>[x.use,x.targets]),[['data-and-method',['worked:17','theory:E9-t47']],['adapted-source',['theory:E9-t48','worked:17']]]);
 const w=gc2topic('E9').content.worked[16];
 assert.match(w.recitationPrompt.at(-1).text,/^הרחבה: /u);
 assert.match(w.recitationSolution.at(-1).text,/^הרחבה: /u);
});

test('GC2 built-in Homework 3 and 4 keep each adapted prompt separate from the worked solution',()=>{
 const sheets=gc2.sheets.filter(s=>s.id==='hw3'||s.id==='hw4');
 assert.deepEqual(sheets.map(s=>s.rows.length),[7,16]);
 const expectedTargets=['E8/27','E8/28','E8/29','E8/30','E8/31','E8/32','E8/33','E8/34','E8/35','E8/36',...Array.from({length:13},(_,i)=>`E9/${25+i}`)];
 const rows=sheets.flatMap(s=>s.rows);assert.deepEqual(rows.map(r=>r.links[0].topic+'/'+r.links[0].id),expectedTargets);
 const get=r=>{const {topic,id}=r.links[0];return gc2topic(topic).content.worked[Number(id)-1]};
 for(const r of rows){const w=get(r);assert.ok(w.recitationPrompt.length>0,r.ref);assert.ok(w.recitationSolution.length>1,r.ref);assert.ok(w.recitationSolution.some(b=>b.text.startsWith('תשובה:')),r.ref);assert.ok(!JSON.stringify(w.recitationPrompt).includes('תשובה:'),r.ref);}
 const hw3q2=get(sheets[0].rows[1]);assert.match(JSON.stringify(hw3q2.recitationPrompt),/H₂\(g\) \+ C₂H₂\(g\) → C₂H₆\(g\)/);assert.doesNotMatch(JSON.stringify(hw3q2.recitationPrompt),/2H₂\(g\)|−51/);
 const hw4q2=sheets[1].rows[1], hw4q13=sheets[1].rows[12];
 assert.match(hw4q2.label,/מקוצר/u);assert.equal(hw4q2.use,'adapted-source');
 assert.match(hw4q13.label,/חלופי בלבד/u);assert.equal(hw4q13.use,'original-practice');
 assert.match(JSON.stringify(get(hw4q13).recitationPrompt),/לא פתרון לשאלה המקורית/u);
});


test('GC2 Recitation 7 reuses the existing very dilute acid lesson and maps four new worked cases',()=>{
 const s=gc2.sheets.find(x=>x.id==='rec7');
 assert.deepEqual(s.rows.map(r=>r.links[0]),[['worked','19'],['worked','20'],['theory','E4-t10','לפתרון בתיאוריה'],['worked','21'],['worked','22']].map(([kind,id,label])=>({topic:'E4',kind,id,...(label?{label}:{})})));
 assert.match(s.rows[2].label,/10⁻⁸ M/);assert.doesNotMatch(s.rows[2].label,/6.98/);
 const material=gc2topic('E4').content;const prior=material.theory.find(x=>x.id==='E4-t10');assert.match(prior.text,/6\.98/);
 for(const r of s.rows.filter(r=>r.links[0].kind==='worked')){const w=material.worked[Number(r.links[0].id)-1];assert.ok(w.recitationPrompt.length>0&&w.recitationSolution.length>1);assert.ok(!JSON.stringify(w.recitationPrompt).includes('תשובה:'));}
});

test('GC2 Homework 6 maps the exact seven questions with solutions, illustrations and method links',()=>{
 const s=gc2.sheets.find(x=>x.id==='hw6');
 assert.deepEqual(s.rows.map(r=>r.links[0]),['23','24','25','29','26','27','28'].map(id=>({topic:'E4',kind:'worked',id})));
 const material=gc2topic('E4').content;
 for(const r of s.rows){
  assert.equal(r.use,'data-and-method');assert.doesNotMatch(r.label,/חלופ/u);
  const w=material.worked[Number(r.links[0].id)-1];
  assert.ok(w.recitationPrompt.length>0&&w.recitationSolution.length>1);
  assert.ok(!JSON.stringify(w.recitationPrompt).includes('תשובה:'));
  assert.ok(w.recitationSolution.some(b=>b.type==='figure'));
  assert.equal(r.links[1].kind,'theory');assert.ok(material.theory.some(b=>b.id===r.links[1].id));
 }
 assert.match(JSON.stringify(material.worked[23].recitationPrompt),/HCN.*0.010.*2.10×10⁻⁹/u);
 assert.match(JSON.stringify(material.worked[28].recitationPrompt),/CH₂FCOOH.*0.318.*1.56/u);
});



test('Inorganic Recitation and Homework 11 point to seven distinct P17 adaptations with prompts and solutions',()=>{
 const t=inorgCourse.topics.find(x=>x.id==='P17');const w=t.content.worked;
 const m=JSON.parse(fs.readFileSync(new URL('../ingest/84102/coverage/P17.json',import.meta.url),'utf8'));
 const manifest=JSON.parse(fs.readFileSync(new URL('../ingest/84102/sources.manifest.json',import.meta.url),'utf8'));
 const slices=[['rec11','a5',[11,12,13]],['hw11','a6',[14,15,16,17]]];
 for(const [id,a,expected] of slices){
  const sheet=inorg.sheets.find(x=>x.id===id);
  assert.deepEqual(sheet.rows.map(r=>r.links),expected.map(i=>[{topic:'P17',kind:'worked',id:String(i)}]));
  assert.deepEqual(m.lessonAdditions.find(x=>x.id===a).targets,expected.map(i=>'worked:'+i));
  const pin=manifest.sources.find(x=>x.file==='84102-'+id);assert.ok(/^[0-9a-f]{64}$/.test(pin?.sha256));
  const support=m.supportingSources.find(x=>x.file===pin.file);assert.equal(support.sha256,pin.sha256);
  assert.deepEqual(support.items,sheet.rows.map(r=>({ref:r.ref,use:r.use,targets:r.links.map(l=>l.kind+':'+l.id)})));
  for(const [j,i] of expected.entries()){
   const x=w[i-1];assert.equal(sheet.rows[j].label,x.title);assert.equal(sheet.rows[j].use,'adapted-source');
   assert.ok(x.recitationPrompt.length>=2&&x.recitationSolution.length>=5);
   assert.ok(x.recitationPrompt.every(b=>b.type==='text'||b.type==='formula'));
   assert.match(x.recitationSolution.at(-2).text,/^תשובה:/u);assert.doesNotMatch(JSON.stringify(x.recitationPrompt),/תשובה:|\.pdf/u);
  }
 }
 assert.deepEqual(w.slice(10).map(e=>e.connectivityMaps||[]),[[],[],['ester'],['aspirin'],['cytosine','adenine'],[],[]]);
 assert.match(JSON.stringify(w[12].recitationPrompt),/CH₂\[d\].*NH₂\[a\].*C\[b\].*O\[c\]/u);
 assert.match(JSON.stringify(w[13].recitationPrompt),/R1–C\[3\]\(=O\)–O\[2\]–H/u);
 assert.match(JSON.stringify(w[14].recitationPrompt),/C\[d\]–N=CH\[e\]–N\(H\)–C\[c\]=C\[d\]/u);
 assert.match(JSON.stringify(w[15].recitationPrompt),/ההכלאה של כל אטום מסומן/u);
 assert.match(JSON.stringify(w[16].recitationPrompt),/ציקלוהקסאן.*ציקלוהקסנון/u);
});

test('the two original models append to P14/P15 and preserve the six reviewed links',()=>{
 const inorg=JSON.parse(fs.readFileSync(new URL('../src/course-exercises-84102.json',import.meta.url),'utf8'));
 const model=inorg.sheets.find(s=>s.id==='original-practice-models');
 assert.deepEqual(model.rows.map(r=>r.links[0]),[{topic:'P14',kind:'worked',id:'11'},{topic:'P15',kind:'worked',id:'16'}]);
 for(const [i,{label,links:[target]}] of model.rows.entries()){
  const t=JSON.parse(fs.readFileSync(new URL(`../src/content/84102/topics/${target.topic}.json`,import.meta.url),'utf8'));
  const e=t.content.worked[Number(target.id)-1];assert.equal(e.title,label);assert.equal(e.originalPractice,true);
  assert.equal(e.recitationPrompt.filter(b=>b.type==='practiceDiagram').length,i);
  assert.equal(e.recitationSolution.filter(b=>b.type==='practiceDiagram').length,1-i);
 }
});
