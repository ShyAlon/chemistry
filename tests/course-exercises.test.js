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
test('GC2 index: each sheet lists exactly the questions of the source sheet',()=>{
 const expected={ex1:5,ex2:5,ex3:6,rec1:5,rec2:6,rec3:6,hw1:8,hw2:7};
 assert.deepEqual(gc2.sheets.map(s=>s.id),Object.keys(expected));
 for(const s of gc2.sheets)assert.deepEqual(s.rows.map(r=>r.ref),Array.from({length:expected[s.id]},(_,i)=>'Q'+(i+1)),s.id);
});
test('GC2 Recitation 3 reuses verified exercises without claiming that the benzene variants are exact',()=>{
 const rec3=gc2.sheets.find(s=>s.id==='rec3');
 assert.equal(rec3.rows.at(-1).label,'תרגיל 6, סעיפים ב-ד');
 const benzene=rec3.rows.find(r=>r.ref==='Q5');
 assert.match(benzene.label,/לסעיפים ב-ג אין פתרון תואם/);
 const formula=gc2topic(benzene.links[0].topic).content.worked[Number(benzene.links[0].id)-1];
 assert.match(formula.title,/של בנזן/);
 assert.match(formula.content[0],/2C₆H₆\(l\).*−6535.*חשבו ΔH°f של C₆H₆\(l\)/);
 assert.deepEqual(benzene.links[1],{topic:'E8',kind:'theory',id:'E8-t34'});
 assert.deepEqual(rec3.rows.map(r=>[r.ref,r.use,r.links[0]]),[
  ['Q1','data-and-method',{topic:'E8',kind:'worked',id:'19'}],
  ['Q2','data-and-method',{topic:'E8',kind:'worked',id:'20'}],
  ['Q3','data-and-method',{topic:'E8',kind:'worked',id:'21'}],
  ['Q4','data-and-method',{topic:'E8',kind:'worked',id:'22'}],
  ['Q5','method-only',{topic:'E8',kind:'worked',id:'16'}],
  ['Q6','data-and-method',{topic:'E8',kind:'worked',id:'22'}],
 ]);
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

// Solid State exercise index: written by hand from the TA assignment and the practice quiz.
const ss=JSON.parse(fs.readFileSync(new URL('../src/course-exercises-solid-state.json',import.meta.url),'utf8'));
const sscourse=catalogue.courses.find(c=>c.id==='solid-state');
test('Solid State index: sheets, questions, every link resolves, no locators or topic codes in display text',()=>{
 const expected={ta1:['Q1','Q2'],quiz1:['Q1א','Q1ב','Q2','Q3א','Q3ב','Q3ג']};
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
 const expected={hw1:4,hw2:5,hw3:9,hw4:10,hw6:5,hw8:7};
 assert.deepEqual(inorg.sheets.map(s=>s.id),Object.keys(expected));
 const check=l=>{const t=inorgCourse.topics.find(x=>x.id===l.topic);assert.ok(t,'topic '+l.topic);const c=t.content||t;
  if(l.kind==='worked')assert.ok(/^\d+$/.test(l.id)&&Number(l.id)>=1&&Number(l.id)<=c.worked.length,'worked '+l.topic+'/'+l.id);
  else if(l.kind==='quiz')assert.ok(c.quiz.some(q=>String(q.id)===l.id),'quiz '+l.topic+'/'+l.id);
  else assert.ok(c.theory.some(b=>b.id===l.id),'theory '+l.topic+'/'+l.id)};
 for(const s of inorg.sheets){
  assert.deepEqual(s.rows.map(r=>r.ref),Array.from({length:expected[s.id]},(_,i)=>'Q'+(i+1)),s.id);
  for(const r of s.rows){assert.ok(r.links.length>0,s.id+r.ref);r.links.forEach(check);assert.doesNotMatch(r.label,/\b(?:G|P|E|SS)\d{1,2}\b|שקף|עמוד/)}
  assert.doesNotMatch(s.title,/\b(?:G|P|E|SS)\d{1,2}\b|שקף|עמוד/);
 }
});
