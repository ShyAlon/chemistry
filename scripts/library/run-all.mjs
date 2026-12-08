#!/usr/bin/env node
// Course-materials library. Step 1: `plan` shows how a folder tree is read.
// Usage: node scripts/library/run-all.mjs plan  ROOT [--aliases FILE] [--allow-unassigned]
//        node scripts/library/run-all.mjs hashes ROOT --out DIR [--course ID]
//        node scripts/library/run-all.mjs versions ROOT [--out DIR]
//        node scripts/library/run-all.mjs check ROOT --out DIR [--course ID] [--topic ID] [--ocr] [--aliases FILE] [--allow-unassigned]
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {loadAliases, scan, readManifests, planText} from './scan.mjs';
import {manifestsFromScan} from './hashes.mjs';
import {compareVersions, versionsCsv, versionsText} from './versions.mjs';
import {checkCourse, exerciseTextFile, makeOcr, ocrAvailable, toCsv, TOPIC_COLS, RECITATION_COLS, FINDING_COLS, INVENTORY_COLS} from './check.mjs';
import {exportPageImages, imageIndex} from './images.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(here, '..', '..');
const args = process.argv.slice(2);
const val = n => { const i = args.indexOf('--' + n); return i < 0 ? undefined : args[i + 1]; };
const [cmd, root] = args;
if (!['plan', 'check', 'versions', 'hashes'].includes(cmd) || !root) { console.error('usage: run-all.mjs plan|check|versions|hashes ROOT [--out DIR] [--course ID] [--topic ID] [--ocr] [--aliases FILE] [--allow-unassigned]'); process.exit(2); }
const al = loadAliases(val('aliases') || path.join(here, 'aliases.json'));
const r = scan(path.resolve(root), al, readManifests(repoRoot), {allowUnassigned: args.includes('--allow-unassigned')});
if (cmd === 'plan' || r.errors.length) {
  console.log(planText(r));
  process.exit(r.errors.length ? 1 : 0);
}
const out = val('out');
if (!out && cmd === 'check') { console.error('check needs --out DIR (a folder outside the repo for the CSV reports)'); process.exit(2); }
const real = p => { let q = path.resolve(p); while (!fs.existsSync(q)) q = path.dirname(q); return path.join(fs.realpathSync(q), path.relative(q, path.resolve(p))); };
if (out) {
  const rel = path.relative(fs.realpathSync(repoRoot), real(out));
  if (!rel.startsWith('..') && !path.isAbsolute(rel)) { console.error('refusing to write reports inside the repo: ' + out); process.exit(2); }
}
if (cmd === 'hashes') {
  if (!out) { console.error('hashes needs --out DIR (a folder outside the repo)'); process.exit(2); }
  const ids = val('course') ? [al.folderMap.get(val('course').toLowerCase().replace(/[\s_\-]+/g, ' ').trim()) || val('course')] : Object.keys(al.courses);
  const m = manifestsFromScan(r.files, al.courses, ids);
  fs.mkdirSync(out, {recursive: true});
  for (const [id, x] of Object.entries(m)) {
    const f = path.join(out, id + '.sources.manifest.json');
    fs.writeFileSync(f, JSON.stringify(x.manifest, null, 1) + '\n');
    console.log(`${al.courses[id].title}: ${x.manifest.sources.length} files -> ${f}`);
    for (const w of x.warnings) console.log('  warning: ' + w);
  }
  if (!Object.keys(m).length) console.log('No course files found.');
  process.exit(0);
}
if (cmd === 'versions') {
  const rows = compareVersions({files: r.files, root: path.resolve(root)});
  console.log(versionsText(rows));
  if (out) { fs.mkdirSync(out, {recursive: true}); fs.writeFileSync(path.join(out, 'versions.csv'), versionsCsv(rows)); console.log('Written: ' + path.join(path.resolve(out), 'versions.csv')); }
  process.exit(0);
}
let wanted = Object.keys(al.courses);
if (val('course')) {
  const id = al.folderMap.get(val('course').toLowerCase().replace(/[\s_\-]+/g, ' ').trim()) || (al.courses[val('course')] ? val('course') : null);
  if (!id) { console.error('unknown course: ' + val('course')); process.exit(2); }
  wanted = [id];
}
let ocr = null;
if (args.includes('--ocr')) {
  const langs = val('ocr-langs') || 'heb+eng';
  const missing = ocrAvailable(langs);
  if (missing) { console.error(`--ocr needs ${missing}. On a Mac: brew install poppler tesseract tesseract-lang`); process.exit(2); }
  ocr = makeOcr({langs});
  console.log('OCR on: image-only pages are read with Tesseract (first run is slow, results are cached in ~/.cache/chem-library/ocr).');
}
const all = {topics: [], findings: [], inventory: [], recitations: []};
const textFiles = [];
let sendLine = '';
try {
  for (const id of wanted) {
    if (!r.courses[id].found) { console.log(`${r.courses[id].title}: no files found, skipped`); continue; }
    const c = checkCourse({repoRoot, courseId: id, scanFiles: r.files.filter(f => f.course === id), treeRoot: path.resolve(root), only: val('topic'), ocr});
    for (const k of Object.keys(all)) all[k].push(...c[k]);
    if (c.texts.length) textFiles.push({id, title: r.courses[id].title, text: exerciseTextFile(r.courses[id].title, c.texts), texts: c.texts, n: c.texts.length});
    const n = s => c.topics.filter(t => t.status === s).length;
    const rw = c.recitations.filter(x => x.status === 'WARN').length;
    console.log(`${r.courses[id].title}: ${c.recitations.length} exercise sheets (${rw} need work); ${c.topics.length} topics, PASS ${n('PASS')}, WARN ${n('WARN')}, FAIL ${n('FAIL')}`);
  }
} catch (e) { console.error('ERROR: ' + e.message); process.exit(1); }
fs.mkdirSync(out, {recursive: true});
fs.writeFileSync(path.join(out, 'topics.csv'), toCsv(TOPIC_COLS, all.topics));
fs.writeFileSync(path.join(out, 'findings.csv'), toCsv(FINDING_COLS, all.findings));
fs.writeFileSync(path.join(out, 'recitations.csv'), toCsv(RECITATION_COLS, all.recitations));
fs.writeFileSync(path.join(out, 'inventory.csv'), toCsv(INVENTORY_COLS, all.inventory));
if (textFiles.length) {
  const td = path.join(out, 'exercise-text');
  fs.mkdirSync(td, {recursive: true});
  for (const t of textFiles) fs.writeFileSync(path.join(td, t.id + '.txt'), t.text);
  let imgs = [];
  try {
    const x = exportPageImages({texts: textFiles.flatMap(t => t.texts.map(f => ({...f, course: t.id}))), outDir: td});
    imgs = x.images;
    for (const f of x.failed) console.log('  no picture for ' + f);
    if (x.skipped) console.log(`  ${x.skipped} low-text recitation pages left out to keep the folder small.`);
  } catch (e) { console.error('ERROR: ' + e.message); process.exit(1); }
  sendLine = `SEND THIS FOLDER (text files and images, not the PDFs): ${td}`;
  if (imgs.length) fs.writeFileSync(path.join(td, 'images', 'index.txt'), imageIndex(imgs));
  const mb = imgs.reduce((n, i) => n + i.bytes, 0) / 1048576;
  console.log(`Exercise text: ${textFiles.map(t => `${t.id}.txt (${t.n} files)`).join(', ')} in ${td}.`);
  console.log(`Page images: ${imgs.length} (about ${mb.toFixed(0)} MB), for homework and exam pages and for pages with little text.`);
}
const vrows = compareVersions({files: r.files.filter(f => wanted.includes(f.course)), root: path.resolve(root)});
fs.writeFileSync(path.join(out, 'versions.csv'), versionsCsv(vrows));
if (vrows.length) console.log(`${vrows.length} pair(s) of file versions compared (versions.csv). Versions changing is normal; the newer file is the one to check.`);
console.log('Reports written to ' + path.resolve(out) + ' (topics.csv, recitations.csv, findings.csv, inventory.csv, versions.csv, exercise-text/ with page images)');
if (sendLine) console.log('\n' + sendLine);
