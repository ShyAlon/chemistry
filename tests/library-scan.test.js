import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import {loadAliases, scan, courseOf, kindOf, planText} from '../scripts/library/scan.mjs';

const al = loadAliases(new URL('../scripts/library/aliases.json', import.meta.url).pathname);
const sha = s => crypto.createHash('sha256').update(s).digest('hex');
function tree(files) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'lib-'));
  for (const [rel, body] of Object.entries(files)) {
    const p = path.join(root, rel);
    fs.mkdirSync(path.dirname(p), {recursive: true});
    fs.writeFileSync(p, rel.endsWith('.pdf') ? '%PDF-' + body : rel.endsWith('.docx') ? 'PK' + body : body);
  }
  return root;
}

// Shaped like the GC1 listing: Hebrew names, doubled exam PDFs, loose recitations, an empty Recitations folder.
const GC1 = 'General Chemistry 1/';
const layout = {
  [GC1 + 'תרגול 6ב-גבישים.pdf']: 'rec6b',
  [GC1 + 'Lessons/General Chemistry 2.pdf']: 'lec2',
  [GC1 + 'Lessons/General Chemistry 7.pdf']: 'lec7',
  [GC1 + 'Lessons/General Chemistry 7.ppt']: 'lec7ppt',
  [GC1 + 'Exam Prep/שאלות דוגמאות בחינה סופית.pdf']: 'exam',
  [GC1 + 'Exercises/שאלות דוגמאות בחינה סופית.pdf']: 'exam',
  [GC1 + 'Exercises/תרגיל בית 3.docx']: 'hw3docx',
  [GC1 + 'Exercises/תרגיל בית 3.pdf']: 'hw3',
  [GC1 + 'Exercises/תרגיל חזרה.doc']: 'rev',
  [GC1 + 'Exam Prep/formula sheet.pdf']: 'f1',
  [GC1 + 'Exercises/דף נוסחאות.pdf']: 'f2',
  [GC1 + 'ex4/ex4.docx']: 'ex4',
  [GC1 + 'Recitations/.keep']: '',
  'Materials Lab/lab1.pdf': 'lab',
  'General Chemistry 2/Lectures/Redox.pdf': 'redox'
};

test('a course-named file inside another course folder stays in that folder', () => {
  const r = scan(tree(layout), al, {});
  assert.deepEqual(r.errors, []);
  const f = r.files.find(x => x.rel.endsWith('Lessons/General Chemistry 2.pdf'));
  assert.equal(f.course, '84101');
  assert.equal(f.kind, 'lecture');
  assert.deepEqual(r.ignored, ['Materials Lab']);
  assert.equal(r.files.some(x => x.rel.includes('Materials Lab')), false);
  assert.equal(r.files.find(x => x.rel.endsWith('Redox.pdf')).course, 'general-chemistry-2');
});

test('duplicates by hash, companions and unscanned formats', () => {
  const r = scan(tree(layout), al, {});
  const c = r.courses['84101'];
  assert.equal(c.duplicates, 1);
  const ppt = r.files.find(x => x.rel.endsWith('.ppt'));
  assert.equal(ppt.companionOf.endsWith('General Chemistry 7.pdf'), true);
  assert.equal(r.files.find(x => x.rel.endsWith('3.docx')).companionOf.endsWith('3.pdf'), true);
  assert.equal(r.files.find(x => x.rel.endsWith('.doc')).scanned, false);
  assert.equal(r.files.find(x => x.rel.endsWith('ex4.docx')).scanned, true);
  assert.equal(r.files.filter(x => x.course === '84101').some(x => x.rel.endsWith('formula sheet.pdf')), true);
  assert.match(planText(r), /not scanned/);
});

test('kinds come from the name first, then the folder', () => {
  assert.equal(kindOf(['General Chemistry 1', 'תרגול 6ב-גבישים.pdf']), 'recitation');
  assert.equal(kindOf(['x', 'Exam Prep', 'formula sheet.pdf']), 'reference');
  assert.equal(kindOf(['x', 'Exercises', 'שאלות דוגמאות בחינה סופית.pdf']), 'exam');
  assert.equal(kindOf(['x', 'Exercises', 'תרגיל בית 5 א.pdf']), 'homework');
  assert.equal(kindOf(['x', 'Lessons', 'lecture 8 Mastai.pdf']), 'lecture');
});

test('short file-name prefix works, full course names do not count as prefixes', () => {
  assert.equal(courseOf('loose/GC2 - Thermo.pdf', al).course, 'general-chemistry-2');
  assert.equal(courseOf('loose/GC2_Thermo.pdf', al).how, 'prefix');
  assert.equal(courseOf('loose/General Chemistry 2.pdf', al).course, undefined);
  assert.equal(courseOf('GENERAL-chemistry_1/x.pdf', al).course, '84101');
});

test('hash assigns a loose file; a folder/hash conflict stops with the file named', () => {
  const root = tree({'loose/a.pdf': 'AAA', 'General Chemistry 1/b.pdf': 'BBB'});
  const man = {'general-chemistry-2': [{file: 'a.pdf', sha256: sha('%PDF-AAA')}, {file: 'gone.pdf', sha256: sha('%PDF-ZZZ')}], '84101': [{file: 'b.pdf', sha256: sha('%PDF-BBB')}]};
  let r = scan(root, al, man);
  assert.equal(r.files.find(x => x.rel === 'loose/a.pdf').how, 'hash');
  assert.deepEqual(r.courses['general-chemistry-2'].missing, ['gone.pdf']);
  const bad = tree({'General Chemistry 1/a.pdf': 'AAA'});
  r = scan(bad, al, man);
  assert.equal(r.errors.length, 1);
  assert.match(r.errors[0], /a\.pdf.*84101.*general-chemistry-2/);
});

test('stops clearly: missing folder, unassigned files, clashing aliases', () => {
  assert.match(scan('/nonexistent-xyz', al, {}).errors[0], /folder not found/);
  const root = tree({'misc/x.pdf': 'x'});
  assert.match(scan(root, al, {}).errors[0], /match no course.*misc\/x\.pdf/);
  assert.deepEqual(scan(root, al, {}, {allowUnassigned: true}).errors, []);
  const f = path.join(tree({}), 'a.json');
  fs.writeFileSync(f, JSON.stringify({courses: {a: {title: 'A', folders: ['Same']}, b: {title: 'B', folders: ['same']}}}));
  assert.match(loadAliases(f).errors[0], /used for both/);
});

test('scanning never writes into the tree', () => {
  const root = tree(layout);
  const before = JSON.stringify(fs.readdirSync(root, {recursive: true}).sort());
  scan(root, al, {});
  assert.equal(JSON.stringify(fs.readdirSync(root, {recursive: true}).sort()), before);
});

test('Office lock files are ignored, kinds fit Nuclear/Nano/Solid State names', () => {
  const root = tree({'Inorganic Chemistry/~$גיל בית 1.docx': 'lock', 'Inorganic Chemistry/Exercises/a.docx': 'a',
    'Nuclear Energy/3 - שיטות אפיון.pdf': '3', 'Nuclear Energy/נושא 2 - היסטוריה.pdf': '2', 'Nuclear Energy/פוסטר סופי.pdf': 'p',
    'Nano/Chapter1.pptx': 'c', 'Nano/Turkevich.pdf': 't', 'Solid State/Quiz 1 Prep/Quiz 1 - Pactice.pdf': 'q', 'Solid State/Recitations/TA 7 Devices.pdf': 'r'});
  const r = scan(root, al, {});
  assert.equal(r.files.some(f => f.rel.includes('~$')), false);
  const k = n => r.files.find(f => f.rel.endsWith(n)).kind;
  assert.equal(k('3 - שיטות אפיון.pdf'), 'lecture');
  assert.equal(k('נושא 2 - היסטוריה.pdf'), 'lecture');
  assert.equal(k('פוסטר סופי.pdf'), 'project');
  assert.equal(k('Chapter1.pptx'), 'lecture');
  assert.equal(k('Turkevich.pdf'), 'paper');
  assert.equal(k('Quiz 1 - Pactice.pdf'), 'exam');
  assert.equal(k('TA 7 Devices.pdf'), 'recitation');
});

test('a changed source is reported once; identical content under different names warns', () => {
  const man = {'general-chemistry-2': [{file: 'Equilibrium.pdf', sha256: sha('%PDF-OLD')}]};
  const root = tree({'General Chemistry 2/Lectures/Equilibrium.pdf': 'NEW',
    'General Chemistry 1/Recitations/תרגול 4 חלק ב.pdf': 'SAME', 'General Chemistry 1/Lessons/lecture 8 Mastai.pdf': 'SAME'});
  const r = scan(root, al, man);
  const text = planText(r);
  assert.equal(r.courses['general-chemistry-2'].changed.length, 1);
  assert.match(text, /changed since the site was built: Equilibrium\.pdf/);
  assert.doesNotMatch(text, /missing: Equilibrium/);
  assert.match(text, /warning: .*חלק ב.*lecture 8 Mastai.*mis-saved/s);
});

test('a file that is not what its extension says is listed as not scanned, never an error', () => {
  const root = tree({'Solid State/Lectures/real.pdf': 'ok'});
  fs.writeFileSync(path.join(root, 'Solid State/Lectures/fake.pdf'), 'PK\u0003\u0004 this is really a pptx');
  const r = scan(root, al, {});
  assert.deepEqual(r.errors, []);
  const f = r.files.find(x => x.rel.endsWith('fake.pdf'));
  assert.equal(f.scanned, false);
  assert.match(planText(r), /fake\.pdf.*not scanned: not a real PDF/);
  assert.equal(r.courses['solid-state'].notScanned, 1);
});
