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
