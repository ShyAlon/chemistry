import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {parseReferenceRoute} from '../src/route-matchers.js';

// Freeze the reviewed static export, including embedded fonts.
// Update deliberately only after reviewing a replacement two-page export.
test('inorganic quiz 2 download preserves the reviewed two-page PDF byte for byte',async()=>{
 const pdf=await readFile(new URL('../public/formula-sheets/inorganic-quiz2.pdf',import.meta.url));
 assert.equal(pdf.subarray(0,5).toString(),'%PDF-');
 assert.equal(createHash('sha256').update(pdf).digest('hex'),'f2e815a6f5c16e20ac8eed582622df19fea45bb50479b64ce02caa8b169cd5e4');
 assert.equal([...pdf.toString('latin1').matchAll(/\/Type\s*\/Page\b/g)].length,2);
});
test('the sheet has a native reference route',()=>{
 const route=parseReferenceRoute('#references/inorganic-quiz2-sheet');
 assert.equal(route.valid,true);
 assert.equal(route.page,'inorganic-quiz2-sheet');
});
