import test from 'node:test';
import assert from 'node:assert/strict';
import {papers} from '../src/paper-discussions.js';
import {paperGlossary,paperTermMatches} from '../src/paper-glossary.js';

test('every paper has definitions and unique glossary identifiers',()=>{
 for(const paper of papers){
  const {entries}=paperGlossary(paper);
  assert.ok(entries.length>0,paper.id);
  assert.equal(new Set(entries.map(e=>e.slug)).size,entries.length,paper.id);
  assert.ok(entries.every(e=>e.he&&e.def),paper.id);
 }
});
test('perovskite glossary explains basic terms, materials and abbreviations',()=>{
 const paper=papers.find(p=>p.id==='perovskite-tandem-2025');
 for(const text of ['פרובסקיט','טנדם','בטנדם','SA','PEDOT:PSS','HTL','FF','רקומבינציה']){
  assert.equal(paperTermMatches(text,paper).length,1,text);
 }
 assert.equal(paperTermMatches('פרובסקיטולוגיה',paper).length,0);
 assert.equal(paperTermMatches('https://example.com/SA',paper).length,0);
});
test('paper specific definitions do not leak between papers',()=>{
 const paper=papers.find(p=>p.id==='pbse-2017');
 assert.equal(paperTermMatches('SA',paper).length,0);
 assert.equal(paperTermMatches('FWHM',paper).length,1);
});
test('a paper has precedence over a course alias without hiding the course term elsewhere',()=>{
 const original=papers.find(p=>p.id==='shape-2026');
 const paper={...original,subtitle:'תהודת פלסמון שטח מקומית (LSPR)'};
 const [he,abbreviation]=paperTermMatches(paper.subtitle,paper);
 const {bySlug}=paperGlossary(paper);
 assert.equal(he.slug,'lspr');
 assert.equal(abbreviation.form,'LSPR');
 assert.equal(bySlug.get(abbreviation.slug).he,'פלזמון משטח מקומי');
});
test('hidden metadata and definitions do not add unrelated course terms to the glossary',()=>{
 const paper={id:'synthetic',courseId:'nano',subtitle:'קריאה על גדילה',source:'נקודה קוונטית',
  sections:[{title:'תוצאה',ref:'ננו־חלקיק',paragraphs:['גדילה']}],
  terms:[{term:'מונח לדוגמה',definition:'הגדרה הכוללת ננו־גביש'}]};
 const {entries}=paperGlossary(paper);
 assert.ok(entries.some(entry=>entry.he==='גדילה'));
 for(const hidden of ['נקודה קוונטית','ננו־חלקיק','ננו־גביש'])assert.ok(!entries.some(entry=>entry.he===hidden),hidden);
});
