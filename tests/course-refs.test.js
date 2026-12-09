import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';
import {scanText,scanDoc,scanCode} from '../scripts/course-refs.mjs';
const repo=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const rules=t=>scanText(t).map(h=>h.rule);
test('course wording is flagged in Hebrew and English',()=>{
 assert.ok(rules('הערך שנמדד בתנאי חומרי הקורס').includes('course-hebrew'));
 assert.ok(rules('לפי חומרי הקורס').includes('course-hebrew'));
 assert.ok(rules('בקורס זה Kc קבוע').includes('course-hebrew'));
 assert.ok(rules('כפי שנאמר בהרצאה').includes('lecture-hebrew'));
 assert.ok(rules('ראו שקף 12').includes('locator-hebrew'));
 assert.ok(rules('the lecture value is 4.66').includes('lecture-english'));
 assert.ok(rules('from the inorganic course').includes('course-english'));
 assert.ok(rules('see page 14').includes('locator-english'));
 assert.ok(rules('כל תשובה בתרגול אומרת').includes('recitation-hebrew'));
});
test('ordinary words are not flagged',()=>{
 for(const t of ['זו אומדן קורס גס של הערך','צריך לשקף בלוק בטון','28 בשיעור 92.21','הקבוצה מקורית','chemistry of the discourse of ions'])assert.deepEqual(rules(t).filter(r=>!r.startsWith('recitation')),[],t);
});
test('provenance and ids are skipped, other fields are scanned',()=>{
 const doc={id:'X',provenance:{sourceReferences:'slides 3, lecture 8'},source:'חומרי הקורס',content:{theory:[{text:'בקורס'}],quiz:[{answer:'ok'}]}};
 const hits=scanDoc(doc,'f.json');
 assert.deepEqual(hits.map(h=>h.path),['.source','.content.theory[0].text']);
});
test('code scan ignores comments, identifiers and bare course navigation',()=>{
 const src=['// the course is here','const course=1;/* בקורס */','const x=<span>נושאים בכל הקורסים</span>;','const y="חומרי הקורס";'].join('\n');
 assert.deepEqual(scanCode(src,'a.jsx').map(h=>h.path),[':4']);
});
test('paper page citations are allowed in the paper discussions file only',()=>{
 const line="const a={ref:'עמ׳ 2-5, 11'};";
 assert.deepEqual(scanCode(line,'src/paper-discussions.js'),[]);
 assert.equal(scanCode(line,'src/other.js').length,1);
});
test('the repo scan is report only and exits 0',()=>{
 const r=spawnSync(process.execPath,['scripts/check-course-refs.mjs'],{cwd:repo,encoding:'utf8'});
 assert.equal(r.status,0);assert.match(r.stdout,/total definite: \d+/);
});
