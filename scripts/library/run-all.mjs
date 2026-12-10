#!/usr/bin/env node
// Course-materials library. Step 1: `plan` shows how a folder tree is read.
// Usage: node scripts/library/run-all.mjs plan  ROOT [--aliases FILE] [--allow-unassigned]
//        node scripts/library/run-all.mjs hashes ROOT --out DIR [--course ID]
//        node scripts/library/run-all.mjs versions ROOT [--out DIR]
//        node scripts/library/run-all.mjs status ROOT --out DIR [--live]   (status.html and status.json; also written by every `check`; nothing to send)
//        node scripts/library/run-all.mjs check ROOT --out DIR [--course ID] [--topic ID] [--ocr] [--aliases FILE] [--allow-unassigned] [--live] [--open-report]
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {createPrivateReport, writePrivateFile} from './private-report.mjs';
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
if (!['plan', 'check', 'versions', 'hashes', 'status'].includes(cmd) || !root) { console.error('usage: run-all.mjs plan|check|versions|hashes|status ROOT [--out DIR] [--course ID] [--topic ID] [--ocr] [--aliases FILE] [--allow-unassigned]'); process.exit(2); }
const catalogueFile = path.join(repoRoot, 'src/content/courses.json');
const catalogue = fs.existsSync(catalogueFile) ? JSON.parse(fs.readFileSync(catalogueFile, 'utf8')).courses : [];
const al = loadAliases(val('aliases') || path.join(here, 'aliases.json'), catalogue);
const manifests = readManifests(repoRoot);
const r = scan(path.resolve(root), al, manifests, {allowUnassigned: args.includes('--allow-unassigned')});
if (cmd === 'plan' || r.errors.length) {
  console.log(planText(r));
  process.exit(r.errors.length ? 1 : 0);
}
let out = val('out');
const privateRun = cmd === 'check' || cmd === 'status';
if (privateRun) {
  if (!out) { console.error(cmd + ' needs --out DIR (a local folder outside the repo and input folder)'); process.exit(2); }
  // Keep existing check outputs, including local exercise extracts, in the private run directory.
  process.umask(0o077);
  try { out = createPrivateReport(out, repoRoot, path.resolve(root)); }
  catch (e) { console.error('Refusing report destination: ' + e.message); process.exit(2); }
}
const real = p => { let q = path.resolve(p); while (!fs.existsSync(q)) q = path.dirname(q); return path.join(fs.realpathSync(q), path.relative(q, path.resolve(p))); };
if (out && !privateRun) {
  const rel = path.relative(fs.realpathSync(repoRoot), real(out));
  if (!rel.startsWith('..') && !path.isAbsolute(rel)) { console.error('refusing to write reports inside the repo: ' + out); process.exit(2); }
}
// Private intake status page: metadata only. `check` attempts it after its regular reports.
async function writeStatus() {
  const {buildStatus, liveEvidence} = await import('./status.mjs');
  const {renderStatusHtml} = await import('./status-html.mjs');
  const mt = {}, counts = {};
  for (const f of r.files) { try { mt[f.rel] = fs.statSync(path.join(path.resolve(root), f.rel)).mtime.toISOString(); } catch { /* skip */ } }
  const wantedSha = new Set(Object.values(manifests).flat().map(x => x.sha256));
  for (const f of r.files) if (f.scanned && f.ext === '.pdf' && wantedSha.has(f.sha256)) {
    try {
      const info = execFileSync('pdfinfo', [path.join(path.resolve(root), f.rel)], {encoding: 'utf8', timeout: 4000, env: {...process.env, LC_ALL: 'C'}, stdio: ['ignore', 'pipe', 'ignore']});
      const pages = Number(info.match(/^Pages:\s+(\d+)$/m)?.[1]);
      if (pages > 0) counts[f.sha256] = pages;
    } catch { /* count stays unknown */ }
  }
  let deployed = null;
  const checkLive = args.includes('--live') && !args.includes('--no-live');
  if (checkLive) {
    try {
      const response = await fetch('https://shyalon.github.io/chemistry/sw.js', {signal: AbortSignal.timeout(8000), cache: 'no-store', redirect: 'error'});
      if (response.ok) {
        const bytes = Buffer.from(await response.arrayBuffer());
        const version = bytes.toString().match(/const VERSION="([0-9a-f]+)";/)?.[1];
        if (version) deployed = {version, hash: createHash('sha256').update(bytes).digest('hex')};
      }
    } catch { /* live stays unknown */ }
  }
  const model = await buildStatus({repoRoot, manifests, scan: r, priority: al.reportPriority, mtimes: mt, pageCounts: counts, live: checkLive ? liveEvidence(repoRoot, deployed) : {state: 'unknown', reason: 'Live worker not checked (offline by default). Run with --live to check.'}});
  const html = renderStatusHtml(model, {titles: Object.fromEntries(Object.entries(al.courses).map(([k, v]) => [k, v.title]))});
  writePrivateFile(path.join(out, 'status.json'), JSON.stringify(model, null, 1));
  writePrivateFile(path.join(out, 'status.html'), html);
  const n = model.courses.reduce((x, c) => x + c.attention.length, 0);
  console.log(`Intake status: ${n} item(s) need attention (new, changed, unmapped or in review). Open ${path.resolve(out, 'status.html')} (private, nothing to send).`);
}
if (cmd === 'status') {
  try { await writeStatus(); }
  catch (e) { console.error('Could not create intake status: ' + e.message); process.exit(1); }
  process.exit(0);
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
writePrivateFile(path.join(out, 'topics.csv'), toCsv(TOPIC_COLS, all.topics));
writePrivateFile(path.join(out, 'findings.csv'), toCsv(FINDING_COLS, all.findings));
writePrivateFile(path.join(out, 'recitations.csv'), toCsv(RECITATION_COLS, all.recitations));
writePrivateFile(path.join(out, 'inventory.csv'), toCsv(INVENTORY_COLS, all.inventory));
if (textFiles.length) {
  const td = path.join(out, 'exercise-text');
  fs.mkdirSync(td, {mode: 0o700});
  for (const t of textFiles) writePrivateFile(path.join(td, t.id + '.txt'), t.text);
  let imgs = [];
  try {
    const x = exportPageImages({texts: textFiles.flatMap(t => t.texts.map(f => ({...f, course: t.id}))), outDir: td});
    imgs = x.images;
    for (const f of x.failed) console.log('  no picture for ' + f);
    if (x.skipped) console.log(`  ${x.skipped} low-text recitation pages left out to keep the folder small.`);
  } catch (e) { console.error('ERROR: ' + e.message); process.exit(1); }
  if (imgs.length) writePrivateFile(path.join(td, 'images', 'index.txt'), imageIndex(imgs));
  const mb = imgs.reduce((n, i) => n + i.bytes, 0) / 1048576;
  console.log(`Exercise text: ${textFiles.map(t => `${t.id}.txt (${t.n} files)`).join(', ')} in ${td}.`);
  console.log(`Page images: ${imgs.length} (about ${mb.toFixed(0)} MB), for homework and exam pages and for pages with little text.`);
}
const vrows = compareVersions({files: r.files.filter(f => wanted.includes(f.course)), root: path.resolve(root)});
writePrivateFile(path.join(out, 'versions.csv'), versionsCsv(vrows));
if (vrows.length) console.log(`${vrows.length} pair(s) of file versions compared (versions.csv). Versions changing is normal; the newer file is the one to check.`);
console.log('Reports written to ' + path.resolve(out) + ' (topics.csv, recitations.csv, findings.csv, inventory.csv, versions.csv, exercise-text/ with page images)');
try { await writeStatus(); }
catch (e) { console.error(`Warning: intake status could not be generated. Ordinary check reports are still available in ${out}. ${e.message}`); }
if (args.includes('--open-report')) {
  try { execFileSync('/usr/bin/open', [out], {stdio: 'ignore', timeout: 10000}); }
  catch { console.error(`Warning: could not open the report folder. Open it manually: ${out}`); }
}
