import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {spawnSync} from 'node:child_process';
import {numbersIn, pageList, sourceParts, toCsv, checkCourse, matcher, judge, exerciseTextFile} from '../scripts/library/check.mjs';

test('numbers: notation variants meet, noise is dropped', () => {
  assert.deepEqual([...numbersIn('Ksp = 1.82 × 10⁻¹⁰')], ['1.82e-10']);
  assert.deepEqual([...numbersIn('1,8·10^-5')], ['1.8e-5']);
  assert.deepEqual([...numbersIn('= 1.31  10 − 4 mol/L')], ['1.31e-4']);
  assert.deepEqual([...numbersIn('x = 4.50 and 12 and 2019 and 298')].sort(), ['298', '4.5']);
  assert.deepEqual([...numbersIn('ΔH = −3267.4')], ['3267.4']);
  assert.deepEqual([...numbersIn('\u202b3.50\u202c')], ['3.5']);
});

test('page lists and source parts', () => {
  assert.deepEqual(pageList('1-3,7,9-10'), [1, 2, 3, 7, 9, 10]);
  const deck = {source: {files: [{file: 'a.pdf', sha256: 'x', pages: '2-3', firstPage: 5}]}};
  assert.deepEqual(sourceParts(deck), [{file: 'a.pdf', sha256: 'x', pages: [2, 3], first: 5}]);
  assert.deepEqual(sourceParts({source: {sha256: 'y', pageCount: 2}}), [{file: null, sha256: 'y', pages: [1, 2], first: 1}]);
});

test('csv has a BOM and quotes cells', () => {
  const c = toCsv(['a', 'b'], [{a: 'x,y', b: 'say "hi"'}]);
  assert.equal(c.charCodeAt(0), 0xfeff);
  assert.match(c, /"x,y","say ""hi"""/);
});

function fakeRepo() {
  const repo = fs.mkdtempSync(path.join(os.tmpdir(), 'chk-'));
  const w = (rel, v) => { const p = path.join(repo, rel); fs.mkdirSync(path.dirname(p), {recursive: true}); fs.writeFileSync(p, JSON.stringify(v)); };
  w('ingest/c/coverage/T1.json', {source: {kind: 'multi-file-deck', files: [{file: 'deck.pdf', sha256: 'h1', pages: '1-3', firstPage: 1}]},
    pages: [{page: 1, units: [{disposition: 'covered', targets: ['theory:T1-t1']}]}, {page: 2, units: [{disposition: 'admin'}]}, {page: 3, units: [{disposition: 'covered', targets: ['theory:T1-t2']}]}]});
  w('src/content/c/topics/T1.json', {name: 'Topic one', content: {theory: [{id: 'T1-t1', text: 'Ka = 1.8×10⁻⁵ and 298 K'}]}});
  w('ingest/c/coverage/T2.json', {source: {kind: 'pdf', sha256: 'derived', pageCount: 5}, pages: []});
  w('src/content/c/topics/T2.json', {name: 'Topic two', content: {}});
  w('src/content/c/topics/T3.json', {name: 'No map', content: {}});
  return repo;
}
const pages = ['Ka = 1.8 x 10-5 at 298 K', 'admin page 7777', 'slide 4.56 mol and 1.2 g and ' + 'x'.repeat(5)];

test('topic with a file-listed source: missing numbers, admin pages skipped, derived and unmapped topics named', () => {
  const repo = fakeRepo();
  const files = [{rel: 'deck.pdf', ext: '.pdf', sha256: 'h1', scanned: true, kind: 'lecture'}];
  const r = checkCourse({repoRoot: repo, courseId: 'c', scanFiles: files, treeRoot: '/x', extract: () => pages});
  const t = Object.fromEntries(r.topics.map(x => [x.topic, x]));
  assert.equal(t.T1.status, 'WARN');
  assert.equal(t.T1.numbers_missing, 2);               // 4.56 and 1.2 on page 3; admin page 2 not counted
  assert.equal(t.T1.pages_checked, 2);
  assert.equal(t.T2.status, 'N/A');
  assert.equal(t.T3.status, 'N/A');
  assert.match(t.T3.reason, /no source map/);
  assert.ok(r.findings.some(f => f.topic === 'T1' && f.source_text.startsWith('4.56') && f.lesson_blocks === 'theory:T1-t2'));
  assert.equal(r.inventory.filter(i => i.topic === 'T1').length, 3);
  const course = t['(course)'];
  assert.equal(course.status, 'WARN');
  assert.ok(r.findings.some(f => f.topic === '(course)' && f.kind === 'number not in any lesson' && f.source_text.startsWith('7777')));
});

test('a missing source file fails the topic and names a same-name file with other content', () => {
  const repo = fakeRepo();
  const files = [{rel: 'sub/deck.pdf', ext: '.pdf', sha256: 'other', scanned: true, kind: 'lecture'}];
  const r = checkCourse({repoRoot: repo, courseId: 'c', scanFiles: files, treeRoot: '/x', extract: () => pages});
  const t1 = r.topics.find(x => x.topic === 'T1');
  assert.equal(t1.status, 'FAIL');
  assert.match(t1.reason, /sub\/deck\.pdf.*differs/);
});

test('check refuses to write reports inside the repo and needs --out', () => {
  const run = (...a) => spawnSync('node', ['scripts/library/run-all.mjs', ...a], {encoding: 'utf8'});
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'rt-'));
  fs.mkdirSync(path.join(root, 'Nano'));
  fs.writeFileSync(path.join(root, 'Nano', 'a.pdf'), 'x');
  assert.equal(run('check', root).status, 2);
  const r = run('check', root, '--out', path.join(process.cwd(), 'reports-x'));
  assert.equal(r.status, 2);
  assert.match(r.stderr, /inside the repo/);
  assert.equal(fs.existsSync(path.join(process.cwd(), 'reports-x')), false);
});

test('rounding and notation: close values count as present; thresholds', () => {
  const m = matcher(numbersIn('R = 0.082 and c = 3.00×10⁸ and 9.109×10⁻³¹'));
  assert.equal(m('0.0821'), true);
  assert.equal(m('2.998e8'), true);
  assert.equal(m('9.109e-31'), true);
  assert.equal(m('0.092'), false);
  assert.deepEqual([...numbersIn('9.109 E−31 and 1.2 ∙ 10−22')].sort(), ['1.2e-22', '9.109e-31']);
  const row = x => ({pages_checked: 10, numbers_checked: 100, numbers_missing: 0, pages_without_text: 0, ...x});
  assert.equal(judge(row({numbers_missing: 5})).status, 'PASS');
  assert.equal(judge(row({numbers_missing: 6})).status, 'WARN');
  assert.equal(judge(row({pages_without_text: 1})).status, 'PASS');
  assert.equal(judge(row({pages_without_text: 2})).status, 'WARN');
});

test('an unreadable source does not stop the run; the topic says what to do', () => {
  const repo = fakeRepo();
  const files = [{rel: 'deck.pdf', ext: '.pdf', sha256: 'h1', scanned: false, kind: 'lecture'}];
  const r = checkCourse({repoRoot: repo, courseId: 'c', scanFiles: files, treeRoot: '/x', extract: () => { throw new Error('boom'); }});
  const t1 = r.topics.find(x => x.topic === 'T1');
  assert.equal(t1.status, 'WARN');
  assert.equal(t1.sources_unreadable, 1);
  assert.ok(r.findings.some(f => f.kind === 'file not checked' && f.topic === 'T1'));
  assert.ok(r.topics.some(x => x.topic === '(course)'));
});

test('links, DOIs, figure/table references, equation labels and years are not slide numbers', () => {
  assert.deepEqual([...numbersIn('DOI: 10.1039/C5NR03395K https://doi.org/10.3390/catal7100304')], []);
  assert.deepEqual([...numbersIn('Adapted from Fig. 2.6, Callister; Table 2.2; (b) Fig. 12.33')], []);
  assert.deepEqual([...numbersIn('ΔTb = –Kb×m   (14.6)')], []);
  assert.deepEqual([...numbersIn('Avogadro 1811, Ph.D. 1883, 2026')], []);
  assert.deepEqual([...numbersIn('איור 3.4 and 0.9741 atm')], ['0.9741']);
});

test('slide furniture is dropped from source text only', () => {
  assert.deepEqual([...numbersIn('102\n  600  \nKa = 0.0821', {source: true})], ['0.0821']);
  assert.deepEqual([...numbersIn('Materials 10, 123–128 (2011) and 4.56', {source: true})], ['4.56']);
  assert.deepEqual([...numbersIn('3.99')], ['3.99']);                       // lesson text keeps a bare quiz option
});

test('exercise sheets are reported apart and do not count toward the status', () => {
  const repo = fakeRepo();
  const files = [{rel: 'deck.pdf', ext: '.pdf', sha256: 'h1', scanned: true, kind: 'recitation'}];
  const r = checkCourse({repoRoot: repo, courseId: 'c', scanFiles: files, treeRoot: '/x', extract: () => pages});
  const t1 = r.topics.find(x => x.topic === 'T1');
  assert.equal(t1.numbers_missing, 0);
  assert.equal(t1.exercise_numbers_missing, 2);
  assert.equal(t1.status, 'PASS');
  assert.ok(r.findings.some(f => f.kind === 'exercise number not in lesson'));
});

test('OCR fills image-only pages and says so; a failing OCR leaves the page flagged', () => {
  const repo = fakeRepo();
  const files = [{rel: 'deck.pdf', ext: '.pdf', sha256: 'h1', scanned: true, kind: 'lecture'}];
  const blank = ['', 'admin', ''];
  const ocr = (file, page) => page === 1 ? 'Ka = 1.8 x 10-5 at 298 K and also 7.77 mol of salt' : null;
  const r = checkCourse({repoRoot: repo, courseId: 'c', scanFiles: files, treeRoot: '/x', extract: () => blank, ocr});
  const inv = r.inventory.filter(i => i.topic === 'T1');
  assert.equal(inv[0].text_layer, 'ocr');
  assert.equal(inv[2].text_layer, 'no');
  assert.ok(r.findings.some(f => f.kind === 'number not in lesson (from OCR)' && f.source_text.startsWith('7.77')));
  assert.ok(r.findings.some(f => f.kind === 'page has no text layer (needs OCR)'));
});

test('makeOcr caches by file hash and page', async () => {
  const {makeOcr} = await import('../scripts/library/check.mjs');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ocrc-'));
  let calls = 0;
  const run = (bin, args) => {
    calls++;
    if (bin === 'pdftoppm') { fs.writeFileSync(args[args.indexOf('-png') + 2] + '-1.png', 'png'); return Buffer.from(''); }
    return Buffer.from('recognized 12.5 text');
  };
  const ocr = makeOcr({cacheDir: dir, run});
  assert.equal(ocr('/x.pdf', 1, 'abc'), 'recognized 12.5 text');
  const before = calls;
  assert.equal(ocr('/x.pdf', 1, 'abc'), 'recognized 12.5 text');
  assert.equal(calls, before);
});

test('recitation sheets get their own status from the exercises index', async () => {
  const {recitationRows, sheetKey} = await import('../scripts/library/check.mjs');
  assert.equal(sheetKey('תרגול 5א.pdf'), 'rec:5a');
  assert.equal(sheetKey('תרגיל בית 3.pdf'), 'hw:3');
  const repo = fs.mkdtempSync(path.join(os.tmpdir(), 'rr-'));
  fs.mkdirSync(path.join(repo, 'src'));
  fs.writeFileSync(path.join(repo, 'src', 'course-exercises-c.json'), JSON.stringify({sheets: [
    {id: 'rec2', title: 'תרגול 2', rows: [{ref: 'Q1', label: 'שאלה 1', use: 'data-and-method'}, {ref: 'Q2', label: 'שאלה 2', use: 'not-covered'}]},
    {id: 'rec3', title: 'תרגול 3', rows: [{ref: 'Q1', label: 'שאלה 1', use: 'method-only'}]}]}));
  const files = ['תרגול 2.pdf', 'תרגול 3.pdf', 'תרגול 9.pdf'].map((n, i) => ({rel: n, kind: 'recitation', sha256: 'h' + i}));
  const r = recitationRows({repoRoot: repo, courseId: 'c', scanFiles: files});
  assert.deepEqual(r.rows.map(x => x.status), ['WARN', 'PASS', 'WARN']);
  assert.ok(r.findings.some(f => f.kind === 'uncovered exercise' && f.locator === 'שאלה 2'));
  assert.ok(r.findings.some(f => f.kind === 'recitation sheet not indexed' && f.source_file === 'תרגול 9.pdf'));
});

test('a sheet number is not given a letter from the next word', async () => {
  const {sheetKey} = await import('../scripts/library/check.mjs');
  assert.equal(sheetKey('כימיה כללית תרגול 2 -בת-אל .pdf'), 'rec:2');
  assert.equal(sheetKey('תרגול 3 - אטומים,מולקולות בת-אל-b.pdf'), 'rec:3');
  assert.equal(sheetKey('תרגול 4 - גזים אידיאלים.pdf'), 'rec:4');
  assert.equal(sheetKey('תרגול 5א- תאוריה קינטית.pdf'), 'rec:5a');
  assert.equal(sheetKey('תרגיל בית 6 א+ב.pdf'), 'hw:6a');
});

test('exercise text export: names, pages, OCR marks, blank pages', () => {
  const t = exerciseTextFile('Course X', [
    {file: 'sub/b sheet.pdf', kind: 'homework', pages: ['Q1  \n\n\n\nQ2 answer 3.5'], ocr: []},
    {file: 'a deck.pdf', kind: 'recitation', pages: ['', 'slide text'], ocr: [1]}]);
  assert.match(t, /^# Course X: text of exercise/);
  assert.ok(t.indexOf('=== a deck.pdf') < t.indexOf('=== b sheet.pdf'));
  assert.match(t, /--- page 1 \(no text\) ---/);
  assert.match(t, /--- page 2 \(read by OCR, may have errors\) ---\nslide text/);
  assert.match(t, /Q1\n\nQ2 answer 3\.5/);
  assert.doesNotMatch(t, /sub\//);
});

test('checkCourse returns the text of exercise files only', () => {
  const repo = fakeRepo();
  const files = [
    {rel: 'deck.pdf', sha256: 'h1', ext: '.pdf', kind: 'slides'},
    {rel: 'hw 1.pdf', sha256: 'h9', ext: '.pdf', kind: 'homework'}];
  const c = checkCourse({repoRoot: repo, courseId: 'c', scanFiles: files, treeRoot: '/x', extract: f => f.includes('hw') ? ['Q1 5.5 mol'] : ['a', 'b', 'c']});
  assert.deepEqual(c.texts.map(t => [t.file, t.pages.length]), [['hw 1.pdf', 1]]);
});
