import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {parseReferenceRoute} from '../src/route-matchers.js';

// Freeze the exact PDF approved in the conversation, including embedded fonts.
// Update deliberately only after reviewing a replacement two-page export.
test('inorganic quiz 2 download preserves the approved two-page PDF byte for byte',async()=>{
 const pdf=await readFile(new URL('../public/formula-sheets/inorganic-quiz2.pdf',import.meta.url));
 assert.equal(pdf.subarray(0,5).toString(),'%PDF-');
 assert.equal(createHash('sha256').update(pdf).digest('hex'),'c783f48a673d52fb30e16e6b3ec7c268d61778fc43017e3d186177c34cab615d');
 assert.equal([...pdf.toString('latin1').matchAll(/\/Type\s*\/Page\b/g)].length,2);
});
test('the sheet has a native reference route and downloads the static asset',async()=>{
 const route=parseReferenceRoute('#references/inorganic-quiz2-sheet');
 assert.equal(route.valid,true);
 assert.equal(route.page,'inorganic-quiz2-sheet');
 const component=await readFile(new URL('../src/InorganicQuiz2Sheet.jsx',import.meta.url),'utf8');
 assert.ok(component.includes('import.meta.env.BASE_URL}formula-sheets/inorganic-quiz2.pdf'));
 assert.ok(component.includes('download="inorganic-quiz2.pdf"'));
 assert.ok(!component.includes('window.print'));
});
