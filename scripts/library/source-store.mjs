#!/usr/bin/env node
// Private offline PDF evidence. Course identity and page bindings are read from ingest/.
import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {parseArgs} from 'node:util';
import {privateOutputRoot, writePrivateFile} from './private-report.mjs';

const REPO = fileURLToPath(new URL('../../', import.meta.url));
const ARCHIVER = fileURLToPath(new URL('./source-archive.py', import.meta.url));
const PROFILE = 'poppler-100dpi-v1';
const HEX = /^[0-9a-f]{64}$/;
const ID = /^[a-zA-Z0-9][a-zA-Z0-9_-]*$/;
const MAX_PAGES = 1000;
const SOURCE_BUDGET_MS = 5 * 60 * 1000;
const MAX_PDF_BYTES = 128 * 1024 * 1024;
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const json = file => JSON.parse(fs.readFileSync(file, 'utf8'));
const fail = msg => {throw new Error(msg);};
const jsonOut = data => JSON.stringify(data, null, 2) + '\n';
const owned = (p, directory) => {
  const s = fs.lstatSync(p);
  if (!(directory ? s.isDirectory() : s.isFile()) || s.uid !== process.getuid() || (s.mode & 0o077)) {
    fail('Store entries must be owner-only regular files or directories; symlinks are not allowed');
  }
  return p;
};
const pageKey = page => String(page).padStart(4, '0');
const evidenceFiles = (root, page) => ({text: path.join(root, `page-${pageKey(page)}.txt`), image: path.join(root, `page-${pageKey(page)}.png`)});
const run = (cmd, args, timeout = 20000) => execFileSync(cmd, args, {env: {...process.env, LC_ALL: 'C'}, timeout, killSignal: 'SIGKILL', stdio: ['ignore', 'pipe', 'pipe']});

function courseData(repo, course) {
  if (!ID.test(course ?? '')) fail('Invalid course ID');
  const dir = path.join(repo, 'ingest', course);
  const manifest = json(path.join(dir, 'sources.manifest.json'));
  if (manifest.course !== course || !Array.isArray(manifest.sources)) fail('Invalid course source manifest');
  const policy = json(path.join(repo, 'ingest', 'coverage-policy.json'));
  const counts = new Map((policy.sourcePartition?.[course]?.files ?? []).map(f => [f.file, f.pageCount]));
  return {dir, manifest, counts};
}

function storeDir(requested, repo, {create = true} = {}) {
  if (!requested) fail('--store is required; choose a private local folder outside the checkout');
  const target = path.resolve(requested);
  // A second checkout must not become an accidental destination either.
  for (let at = target;; at = path.dirname(at)) {
    // A bare repository has Git's metadata in the directory itself. Reject
    // markers conservatively, including an empty bare repo and alternate ref storage.
    const bare = ['HEAD', 'objects'].every(n => fs.existsSync(path.join(at, n)));
    if (fs.existsSync(path.join(at, '.git')) || bare) fail('Source store must be outside Git checkouts and bare repositories');
    if (path.dirname(at) === at) break;
  }
  const found = privateOutputRoot(requested, repo, repo, {create});
  return found === null ? null : owned(found, true);
}

function pdfBytes(input) {
  const s = fs.lstatSync(input);
  if (!s.isFile() || s.size > MAX_PDF_BYTES) fail('Expected a regular PDF file of at most 128 MiB');
  const b = fs.readFileSync(input);
  if (b.length > MAX_PDF_BYTES || b.subarray(0, 5).toString() !== '%PDF-') fail('Expected a PDF');
  return b;
}

function loadEvidence(dir, digest, expectedCount) {
  owned(dir, true);
  const m = json(owned(path.join(dir, 'meta.json'), false));
  if (m.profile !== PROFILE || m.sourceSha256 !== digest || !Number.isInteger(m.pageCount) ||
      m.pageCount < 1 || m.pageCount > MAX_PAGES || !Array.isArray(m.pages) || m.pages.length !== m.pageCount ||
      (expectedCount !== undefined && expectedCount !== m.pageCount) ||
      hash(fs.readFileSync(owned(path.join(dir, 'source.pdf'), false))) !== digest) fail('Stored source metadata or PDF did not verify');
  for (const [i, p] of m.pages.entries()) {
    if (p.page !== i + 1 || !HEX.test(p.textSha256) || !HEX.test(p.imageSha256)) fail('Invalid stored page metadata');
    const files = evidenceFiles(dir, p.page);
    if (hash(fs.readFileSync(owned(files.text, false))) !== p.textSha256 || hash(fs.readFileSync(owned(files.image, false))) !== p.imageSha256) fail(`Stored page ${p.page} did not verify`);
  }
  const expected = new Set(['meta.json','source.pdf',...m.pages.flatMap(p => Object.values(evidenceFiles(dir, p.page)).map(f => path.basename(f)))]);
  const actual = fs.readdirSync(dir);
  if (actual.length !== expected.size || actual.some(n => !expected.has(n))) fail('Stored source has unexpected or missing files');
  return m;
}

function savePdf(store, bytes, digest, expectedCount) {
  const dir = path.join(store, `${digest}-${PROFILE}`);
  if (fs.existsSync(dir)) return {meta: loadEvidence(dir, digest, expectedCount), reused: true};
  const work = fs.mkdtempSync(path.join(store, '.import-'));
  const started = Date.now();
  try {
    const source = path.join(work, 'source.pdf');
    writePrivateFile(source, bytes);
    const pages = Number(run('pdfinfo', [source]).toString().match(/^Pages:\s+(\d+)$/m)?.[1]);
    if (!Number.isInteger(pages) || pages < 1 || pages > MAX_PAGES) fail('PDF must have 1–1000 readable pages');
    if (expectedCount !== undefined && expectedCount !== pages) fail('PDF page count does not match the course policy');
    const meta = {profile: PROFILE, sourceSha256: digest, pageCount: pages, pages: []};
    for (let page = 1; page <= pages; page++) {
      if (Date.now() - started >= SOURCE_BUDGET_MS) fail('PDF extraction exceeded the five-minute per-source budget');
      const files = evidenceFiles(work, page), flags = ['-f', String(page), '-l', String(page)];
      writePrivateFile(files.text, run('pdftotext', [...flags, '-enc', 'UTF-8', '-nopgbrk', source, '-']));
      run('pdftoppm', [...flags, '-r', '100', '-png', '-singlefile', source, files.image.slice(0, -4)]);
      fs.chmodSync(files.image, 0o600);
      const png = fs.readFileSync(files.image);
      if (!png.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))) fail('PDF renderer did not produce a PNG');
      meta.pages.push({page, textSha256: hash(fs.readFileSync(files.text)), imageSha256: hash(png)});
    }
    writePrivateFile(path.join(work, 'meta.json'), jsonOut(meta));
    try {fs.renameSync(work, dir);}
    catch (err) {
      if (!['EEXIST', 'ENOTEMPTY'].includes(err.code)) throw err;
      return {meta: loadEvidence(dir, digest, expectedCount), reused: true};
    }
    return {meta, reused: false};
  } finally {fs.rmSync(work, {recursive: true, force: true});}
}

export function ingestSources({repo = REPO, course, store, inputs}) {
  const {manifest, counts} = courseData(repo, course);
  if (!inputs?.length) fail('Pass one or more PDF inputs');
  // Match every input before writing any; filenames supplied by transfer tools are not identities.
  const pending = inputs.map(input => {
    const bytes = pdfBytes(input), digest = hash(bytes);
    const count = boundPdf(manifest, counts, digest);
    const files = manifest.sources.filter(f => f.sha256 === digest && /\.pdf$/i.test(f.file)).map(f => f.file);
    return {bytes, digest, files, count};
  });
  const dst = storeDir(store, repo);
  return pending.map(({bytes, digest, files, count}) => {
    const {meta, reused} = savePdf(dst, bytes, digest, count);
    return {files, sha256: digest, pages: meta.pageCount, reused};
  });
}

function archiveCall(command, a, b) {
  try {run('python3', [ARCHIVER, command, a, b], 90000);}
  catch (err) {fail(err.stderr?.toString().trim() || `Could not ${command} ZIP using Python 3`);}
}

function boundPdf(manifest, counts, digest) {
  const files = manifest.sources.filter(f => f.sha256 === digest && /\.pdf$/i.test(f.file));
  if (!HEX.test(digest ?? '') || !files.length) fail('Source SHA-256 does not match a PDF in the course manifest');
  const expected = new Set(files.map(f => counts.get(f.file)).filter(n => n !== undefined));
  if (expected.size > 1) fail('Manifest aliases have inconsistent declared page counts');
  return [...expected][0];
}

export function exportArchive({repo = REPO, course, store, archiveDir, digest}) {
  const {manifest, counts} = courseData(repo, course);
  const count = boundPdf(manifest, counts, digest);
  const src = storeDir(store, repo, {create: false});
  if (!src) fail('Source store does not exist');
  const dst = storeDir(archiveDir, repo);
  const name = `${digest}-${PROFILE}`, item = path.join(src, name), target = path.join(dst, name + '.zip');
  const meta = loadEvidence(item, digest, count);
  // A restricted transport directory can be synced or backed up later by its owner.
  const work = fs.mkdtempSync(path.join(dst, '.export-'));
  try {
    const zip = path.join(work, 'archive.zip'), unpacked = path.join(work, 'verify');
    fs.mkdirSync(unpacked, {mode: 0o700});
    archiveCall('pack', item, zip);
    archiveCall('unpack', zip, unpacked);
    const restored = loadEvidence(unpacked, digest, count);
    if (JSON.stringify(meta) !== JSON.stringify(restored)) fail('Export restore metadata drifted');
    // Link, rather than rename, to refuse replacing an existing archive.
    fs.linkSync(zip, target);
    return {archive: target, sha256: digest, pages: meta.pageCount, bytes: fs.statSync(target).size};
  } finally {fs.rmSync(work, {recursive: true, force: true});}
}

export function restoreArchives({repo = REPO, course, store, inputs}) {
  if (!inputs?.length) fail('Pass one or more source ZIPs');
  const {manifest, counts} = courseData(repo, course);
  const dst = storeDir(store, repo);
  return inputs.map(input => {
    const file = path.resolve(input), st = fs.lstatSync(file);
    if (!st.isFile()) fail('Expected a regular source ZIP file, not a symlink');
    const work = fs.mkdtempSync(path.join(dst, '.restore-'));
    try {
      archiveCall('unpack', file, work);
      const digest = json(owned(path.join(work, 'meta.json'), false)).sourceSha256;
      const count = boundPdf(manifest, counts, digest);
      const m = loadEvidence(work, digest, count);
      const item = path.join(dst, `${digest}-${PROFILE}`);
      try {fs.renameSync(work, item);}
      catch (err) {
        if (!['EEXIST', 'ENOTEMPTY'].includes(err.code)) throw err;
        const current = loadEvidence(item, digest, count);
        if (JSON.stringify(current) !== JSON.stringify(m)) fail('Stored extraction and ZIP differ for this source and profile');
        return {sha256: digest, pages: m.pageCount, reused: true};
      }
      return {sha256: digest, pages: m.pageCount, reused: false};
    } finally {fs.rmSync(work, {recursive: true, force: true});}
  });
}

function span(s) {
  const result = [];
  for (const part of String(s ?? '').split(',')) {
    const m = /^(\d+)(?:-(\d+))?$/.exec(part.trim());
    const lo = Number(m?.[1]), hi = Number(m?.[2] ?? m?.[1]);
    if (!Number.isInteger(lo) || lo < 1 || hi < lo || hi > MAX_PAGES) fail('Invalid bound source page span');
    for (let p = lo; p <= hi; p++) result.push(p);
  }
  if (result.length > MAX_PAGES || new Set(result).size !== result.length) fail('Invalid bound source page span');
  return result;
}

export function verifyTopic({repo = REPO, course, store, topic}) {
  const {dir, manifest, counts} = courseData(repo, course);
  if (!ID.test(topic ?? '')) fail('Invalid topic ID');
  const map = json(path.join(dir, 'coverage', `${topic}.json`));
  if (map.course !== course || map.topic !== topic || !Array.isArray(map.source?.files) || !map.source.files.length) {
    fail('This pilot verifies map-bound multi-file PDF decks only');
  }
  if (hash(JSON.stringify(map.source.files)) !== map.source.sha256) fail('Source descriptor does not match the map binding');
  if (!Number.isInteger(map.source.pageCount) || map.source.pageCount < 1 || !Array.isArray(map.pages) || map.pages.length !== map.source.pageCount) fail('Invalid coverage page count');
  const pageMap = new Map(map.pages.map(p => [p.page, p]));
  const dst = storeDir(store, repo, {create: false}), results = [], loaded = new Map(), seen = new Set();
  for (const bound of map.source.files) {
    const {file, sha256, firstPage} = bound;
    if (!HEX.test(sha256) || !manifest.sources.some(s => s.file === file && s.sha256 === sha256)) fail('Map source does not match the course manifest');
    if (firstPage !== results.length + 1) fail('Coverage span order is invalid');
    const pages = span(bound.pages), count = counts.get(file);
    if (count !== undefined && pages.some(p => p > count)) fail('Coverage span exceeds declared source page count');
    const obj = dst && path.join(dst, `${sha256}-${PROFILE}`);
    if (!loaded.has(sha256)) loaded.set(sha256, obj && fs.existsSync(obj) ? loadEvidence(obj, sha256, count) : null);
    const item = loaded.get(sha256);
    for (const physicalPage of pages) {
      const key = JSON.stringify([file, physicalPage]);
      if (seen.has(key)) fail('The topic maps the same physical page twice');
      seen.add(key);
      const mapPage = results.length + 1, expected = pageMap.get(mapPage);
      if (!expected || !HEX.test(expected.imageSha256)) fail('Mapped page is missing its image digest');
      if (item && physicalPage > item.pageCount) fail('Coverage span exceeds actual source page count');
      const evidence = item?.pages[physicalPage - 1];
      const state = !/\.pdf$/i.test(file) ? 'unsupported' : !evidence ? 'missing' : evidence.imageSha256 === expected.imageSha256 ? 'match' : 'mismatch';
      results.push({mapPage, physicalPage, file, state, ...(state === 'match' ? evidenceFiles(obj, physicalPage) : {})});
    }
  }
  if (results.length !== map.source.pageCount) fail('Coverage sources do not resolve to every mapped page');
  return {course, topic, matches: results.filter(p => p.state === 'match').length, pages: results};
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    process.umask(0o077);
    const [command, ...args] = process.argv.slice(2);
    const {values, positionals} = parseArgs({args, allowPositionals: true, options: {course: {type: 'string'}, store: {type: 'string'}, topic: {type: 'string'}, digest: {type: 'string'}, 'archive-dir': {type: 'string'}}});
    if (command === 'ingest' && !values.topic) process.stdout.write(jsonOut(ingestSources({...values, inputs: positionals})));
    else if (command === 'export' && !positionals.length && !values.topic) {
      process.stdout.write(jsonOut(exportArchive({...values, archiveDir: values['archive-dir']})));
    } else if (command === 'restore' && !values.topic) {
      process.stdout.write(jsonOut(restoreArchives({...values, inputs: positionals})));
    } else if (command === 'verify' && !positionals.length) {
      const r = verifyTopic(values);
      process.stdout.write(jsonOut(r));
      if (r.matches !== r.pages.length) process.exitCode = 1;
    } else fail('Usage: source-store.mjs ingest|verify|export|restore --course ID --store DIR (see ingest/README.md)');
  } catch (err) {console.error(err.message);process.exitCode = 2;}
}
