import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {releaseOrder, mapSources, buildStatus, liveEvidence, defaultReviewCheck} from '../scripts/library/status.mjs';
import {renderStatusHtml} from '../scripts/library/status-html.mjs';

const temp = () => fs.mkdtempSync(path.join(fs.realpathSync(os.tmpdir()), 'chem-status-'));
const runDir = out => path.join(out, fs.readdirSync(out).filter(n => n.startsWith('run-'))[0]);
const worker = version => ({version, hash: A});

const mkRepo = (files) => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'status-'));
  for (const [rel, data] of Object.entries(files)) { fs.mkdirSync(path.dirname(path.join(root, rel)), {recursive: true}); fs.writeFileSync(path.join(root, rel), typeof data === 'string' ? data : JSON.stringify(data)); }
  return root;
};
const A = 'a'.repeat(64), B = 'b'.repeat(64), C = 'c'.repeat(64), D = 'd'.repeat(64);

test('release order comes from the name, recitations are separate, and the source of the order is reported', () => {
  assert.deepEqual(releaseOrder('Inorganic Chemistry lesson 14.pdf'), {kind: 'lecture', n: 14, by: 'name'});
  assert.deepEqual(releaseOrder('TA 5 Band Theory.pdf'), {kind: 'recitation', n: 5, by: 'name'});
  assert.deepEqual(releaseOrder('תרגול 6ב-גבישים.pdf'), {kind: 'recitation', n: 6, by: 'name'});
  assert.deepEqual(releaseOrder('MMM_TA_1.pdf'), {kind: 'recitation', n: 1, by: 'name'});
  assert.deepEqual(releaseOrder('Recitation notes.pdf'), {kind: 'recitation', n: null, by: null});
  assert.deepEqual(releaseOrder('notes.pdf'), {kind: null, n: null, by: null});
});

test('map sources: page ranges, single-file page count, and supporting sources are read; bad ranges are not guessed', () => {
  assert.deepEqual(mapSources({source: {files: [{sha256: A, pages: '1-3,5'}]}}), [{sha256: A, ranges: [[1, 3], [5, 5]], total: null}]);
  assert.equal(mapSources({source: {files: [{sha256: A, pages: 'x'}]}})[0].ranges, null);
  const one = mapSources({source: {sha256: B, pageCount: 4}});
  assert.equal(one[0].total, 4);
  assert.equal(mapSources({source: {sha256: B}, supportingSources: [{sha256: C}]})[1].supporting, true);
});

test('status keeps arrival, pinned, mapping, review and live apart, and says unknown where records cannot prove it', async () => {
  const repo = mkRepo({
    'ingest/x/coverage/T1.json': {topic: 'T1', source: {sha256: A, pageCount: 3}, pages: [], semanticReview: {status: 'done'}},
    'ingest/x/coverage/T2.json': {topic: 'T2', source: {files: [{sha256: B, pages: '1-2'}]}, semanticReview: {status: 'pending'}},
    'recovery/known-good.json': {service_worker_version: 'f00d'}
  });
  const manifests = {x: [{file: 'Lesson 1.pdf', sha256: A}, {file: 'Lesson 2.pdf', sha256: B}, {file: 'Lesson 3.pdf', sha256: C}]};
  const reviewCheck = async (c, t) => t === 'T1' ? 'reviewed' : 'pending';
  const scan = {files: [
    {rel: 'x/Lesson 1.pdf', sha256: A, course: 'x', scanned: true, ext: '.pdf'},
    {rel: 'x/Lesson 3.pdf', sha256: D, course: 'x', scanned: true, ext: '.pdf'},
    {rel: 'x/Lesson 4.pdf', sha256: 'e'.repeat(64), course: 'x', scanned: true, ext: '.pdf'}]};
  const m = await buildStatus({repoRoot: repo, manifests, scan, mtimes: {}, pageCounts: {[B]: 5}, reviewCheck, live: liveEvidence(repo, worker('f00d'), () => A)});
  const rows = Object.fromEntries(m.courses[0].lectures.filter(r => r.arrival !== 'changed').map(r => [r.name, r]));
  assert.equal(rows['Lesson 1.pdf'].mapping, 'full');
  assert.equal(rows['Lesson 1.pdf'].review, 'reviewed');
  assert.equal(rows['Lesson 1.pdf'].live, 'live');
  assert.equal(rows['Lesson 2.pdf'].mapping, 'partial');
  assert.equal(rows['Lesson 2.pdf'].review, 'pending');
  assert.equal(rows['Lesson 2.pdf'].live, 'unknown');
  assert.equal(m.courses[0].lectures.filter(r => r.name === 'Lesson 3.pdf').length, 2);
  const rev = m.courses[0].lectures.find(r => r.name === 'Lesson 3.pdf' && r.arrival === 'changed');
  assert.equal(rev.sha256, D);
  assert.equal(rev.pinned, false);
  assert.equal(rev.mapping, 'none');
  assert.equal(rev.review, 'none');
  assert.equal(rev.live, 'unknown');
  assert.equal(m.courses[0].lectures.find(r => r.arrival === 'replaced').sha256, C);
  assert.equal(rows['Lesson 4.pdf'].arrival, 'local-only');
  assert.equal(rows['Lesson 4.pdf'].pinned, false);
  assert.deepEqual(m.courses[0].lectures.map(r => r.order.n), [4, 3, 3, 2, 1]);
  const att = m.courses[0].attention.map(r => r.name + ':' + r.arrival);
  assert.ok(att.includes('Lesson 4.pdf:local-only') && att.includes('Lesson 3.pdf:changed') && att.includes('Lesson 2.pdf:in-folder') === false);
  assert.ok(!att.includes('Lesson 1.pdf:in-folder'));
});

test('without page counts or deploy evidence the model says unknown instead of guessing', async () => {
  const repo = mkRepo({'ingest/x/coverage/T1.json': {topic: 'T1', source: {files: [{sha256: A, pages: '1-3'}]}, semanticReview: {status: 'done'}}});
  const m = await buildStatus({repoRoot: repo, manifests: {x: [{file: 'Lesson 1.pdf', sha256: A}]}, reviewCheck: async () => 'reviewed', live: liveEvidence(repo, null)});
  const r = m.courses[0].lectures[0];
  assert.equal(r.mapping, 'unknown');
  assert.equal(r.live, 'unknown');
  assert.equal(r.arrival, 'not-checked');
  assert.equal(liveEvidence(repo, worker('beef')).state, 'unknown');
  const repo2 = mkRepo({'recovery/known-good.json': {service_worker_version: 'a1'}});
  const mm = liveEvidence(repo2, worker('b2'));
  assert.equal(mm.state, 'unknown');
  assert.equal(mm.mismatch, true);
});

test('a course whose maps cannot be tied to a file by hash is unknown, not unmapped', async () => {
  const repo = mkRepo({'ingest/x/coverage/T1.json': {topic: 'T1', source: {sha256: D, pageCount: 3}, semanticReview: {status: 'done'}}});
  const m = await buildStatus({repoRoot: repo, manifests: {x: [{file: 'Lesson 1.pdf', sha256: A}]}, reviewCheck: async () => 'reviewed'});
  assert.equal(m.courses[0].lectures[0].mapping, 'unknown');
  assert.equal(m.courses[0].lectures[0].review, 'unknown');
});

test('the page escapes names and carries no source text, only names, hashes and states', async () => {
  const model = {live: {state: 'unknown'}, courses: [{course: 'x', lectures: [{name: '<b>x</b>.pdf', sha256: A, order: {kind: 'lecture', n: 1, by: 'name'}, arrival: 'in-folder', pinned: true, mapping: 'full', review: 'reviewed', live: 'unknown', topics: ['T1'], note: '', localPath: null}], recitations: []}]};
  const html = renderStatusHtml(model, {titles: {x: 'X'}, generated: 'now'});
  assert.ok(!html.includes('<b>x</b>'));
  assert.ok(html.includes('&lt;b&gt;'));
  assert.ok(html.includes(A.slice(0, 10)) && !html.includes(A));
  assert.ok(html.includes('unknown'));
});

test('Run All writes the status page by default and a changed file does not inherit the old version\'s labels', async () => {
  const {spawnSync} = await import('node:child_process');
  const folder = temp(), out = temp();
  fs.mkdirSync(path.join(folder, 'Inorganic Chemistry'));
  fs.writeFileSync(path.join(folder, 'Inorganic Chemistry', 'Inorganic Chemistry lesson 14.pdf'), '%PDF-1.4\nrevised version\n%%EOF\n');
  const r = spawnSync(process.execPath, ['scripts/library/run-all.mjs', 'check', folder, '--out', out, '--no-live', '--allow-unassigned'], {encoding: 'utf8'});
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /need attention/);
  const j = JSON.parse(fs.readFileSync(path.join(runDir(out), 'status.json'), 'utf8'));
  assert.equal(j.courses[0].course, '84102');
  const rows = j.courses.find(c => c.course === '84102').lectures.filter(x => x.name.endsWith('lesson 14.pdf'));
  const rev = rows.find(x => x.arrival === 'changed');
  assert.ok(rev && rev.review === 'none' && rev.mapping === 'none' && rev.live === 'unknown' && !rev.pinned);
  const old = rows.find(x => x.arrival === 'replaced');
  assert.equal(old.review, 'reviewed');
  assert.equal(old.localPath, null);
  assert.equal(old.mtime, null);
  assert.ok(j.courses.find(c => c.course === '84102').attention.some(x => x.sha256 === rev.sha256));
  assert.equal(j.live.state, 'unknown');
  assert.ok(fs.readFileSync(path.join(runDir(out), 'status.html'), 'utf8').includes('Needs attention: lessons and materials'));
});

test('equal worker string alone cannot verify live evidence', () => {
  const repo = mkRepo({'recovery/known-good.json': {service_worker_version: 'a1'}});
  assert.equal(liveEvidence(repo, worker('a1')).state, 'unknown');
  assert.equal(liveEvidence(repo, worker('a1'), () => null).state, 'unknown');
  assert.equal(liveEvidence(repo, worker('a1'), () => B).state, 'unknown');
  assert.equal(liveEvidence(repo, worker('a1'), () => A).state, 'live');
});

test('status uses actual release coverage verdict: invalid reviewer, attestation or source binding cannot appear reviewed', () => {
  const verify = async () => {
    const repo = temp();
    try {
      fs.cpSync('ingest', path.join(repo, 'ingest'), {recursive: true});
      assert.equal(await defaultReviewCheck(repo)('84102', 'P14'), 'reviewed');
      const map = path.join(repo, 'ingest/84102/coverage/P14.json');
      const original = JSON.parse(fs.readFileSync(map));
      for (const update of [{reviewer: original.authoredBy[0]}, {adminPagesAttested: [999]}, {sourceSha256: D}]) {
        fs.writeFileSync(map, JSON.stringify({...original, semanticReview: {...original.semanticReview, ...update}}));
        assert.notEqual(await defaultReviewCheck(repo)('84102', 'P14'), 'reviewed');
      }
      fs.writeFileSync(map, JSON.stringify(original));
      const manifest = path.join(repo, 'ingest/84102/sources.manifest.json');
      const pins = JSON.parse(fs.readFileSync(manifest));
      const relevant = pins.sources.find(s => s.file === original.source.files[0].file);
      relevant.sha256 = D;
      fs.writeFileSync(manifest, JSON.stringify(pins));
      assert.equal(await defaultReviewCheck(repo)('84102', 'P14'), 'unknown');
    } finally { fs.rmSync(repo, {recursive: true, force: true}); }
  };
  return verify();
});

test('unnumbered recitations keep their own section and show local mtime, not a release date', async () => {
  const repo = temp();
  const f = {rel: 'x/Recitations/Week A.pdf', kind: 'recitation', sha256: B, scanned: true, course: 'x'};
  const model = await buildStatus({repoRoot: repo, manifests: {x: [{file: 'MMM_TA_1.pdf', sha256: A}]}, scan: {files: [f]}, mtimes: {[f.rel]: '2026-12-02T09:03:00.000Z'}});
  assert.equal(model.courses[0].lectures.length, 0);
  assert.deepEqual(model.courses[0].recitations.map(r => r.order.by), ['name', 'mtime-only']);
  const html = renderStatusHtml(model);
  assert.match(html, /Needs attention: recitation sheets/);
  assert.match(html, /2026-12-02 09:03:00 UTC/);
  assert.match(html, /local modification time, not release date/);
});

test('status reports use fresh mode-0700 runs and mode-0600 files; refuse shared and linked destination components', async () => {
  const {spawnSync} = await import('node:child_process');
  const {writePrivateFile} = await import('../scripts/library/private-report.mjs');
  const folder = temp(), out = temp();
  const invoke = dest => spawnSync(process.execPath, ['scripts/library/run-all.mjs', 'status', folder, '--out', dest, '--no-live'], {encoding: 'utf8'});
  try {
    const sentinel = path.join(out, 'sentinel');
    fs.writeFileSync(sentinel, 'unchanged');
    fs.symlinkSync(sentinel, path.join(out, 'status.json'));
    for (let i = 0; i < 2; i++) {
      const r = invoke(out);
      assert.equal(r.status, 0, r.stderr);
    }
    const dirs = fs.readdirSync(out).filter(n => n.startsWith('run-'));
    assert.equal(dirs.length, 2);
    for (const name of dirs) {
      const dir = path.join(out, name);
      assert.equal(fs.statSync(dir).mode & 0o777, 0o700);
      for (const file of ['status.json', 'status.html']) assert.equal(fs.statSync(path.join(dir, file)).mode & 0o777, 0o600);
      const symlink = path.join(dir, 'linked');
      fs.symlinkSync(sentinel, symlink);
      assert.throws(() => writePrivateFile(symlink, 'bad'), {code: 'EEXIST'});
    }
    assert.equal(fs.readFileSync(sentinel, 'utf8'), 'unchanged');
    const link = path.join(out, 'link');
    fs.symlinkSync(out, link);
    const shared = path.join(out, 'shared');
    fs.mkdirSync(shared);
    fs.chmodSync(shared, 0o777);
    for (const [dest, pattern] of [[link, /symlink/], [path.join(link, 'new'), /symlink/], [shared, /shared/], [path.resolve('local-status'), /inside the repo/], [path.join(folder, 'reports'), /outside/]]) {
      const r = invoke(dest);
      assert.equal(r.status, 2, r.stderr);
      assert.match(r.stderr, pattern);
    }
  } finally { for (const dir of [folder, out]) fs.rmSync(dir, {recursive: true, force: true}); }
});

test('a bad map in an unrelated course does not fail ordinary checks or prevent opening the exact new folder', async () => {
  const {spawnSync} = await import('node:child_process');
  const folder = temp(), out = temp(), repo = temp();
  const cli = path.join(repo, 'scripts/library/run-all.mjs');
  const openerProbe = path.join(repo, 'open-probe.mjs'), opened = path.join(repo, 'opened.json'), requested = path.join(repo, 'requested.json');
  const sentinel = path.join(out, 'run-old');
  try {
    fs.mkdirSync(sentinel);
    fs.mkdirSync(path.join(folder, 'Solid State'));
    fs.writeFileSync(path.join(folder, 'Solid State', 'lecture.pdf'), '%PDF-1.4\nsynthetic\n%%EOF\n');
    fs.cpSync('scripts/library', path.dirname(cli), {recursive: true});
    fs.cpSync('ingest', path.join(repo, 'ingest'), {recursive: true});
    fs.cpSync('src/content/solid-state', path.join(repo, 'src/content/solid-state'), {recursive: true});
    const badMap = path.join(repo, 'ingest/84102/coverage/P14.json');
    const mapBytes = fs.readFileSync(badMap);
    fs.writeFileSync(badMap, '{ not JSON');
    fs.writeFileSync(openerProbe, `
      import cp from 'node:child_process';
      import fs from 'node:fs';
      import {syncBuiltinESMExports} from 'node:module';
      const run = cp.execFileSync;
      cp.execFileSync = (file, args, opts) => {
        if (file !== '/usr/bin/open') return run(file, args, opts);
        fs.writeFileSync(${JSON.stringify(opened)}, JSON.stringify(args));
      };
      syncBuiltinESMExports();
      globalThis.fetch = async url => {
        fs.writeFileSync(${JSON.stringify(requested)}, JSON.stringify(url));
        return {ok: false};
      };
    `);
    const run = (cmd, dest, ...args) => spawnSync(process.execPath, ['--import', openerProbe, cli, cmd, folder, '--out', dest, '--allow-unassigned', ...args], {encoding: 'utf8'});
    const checked = run('check', out, '--course', 'Solid State', '--open-report');
    assert.equal(checked.status, 0, checked.stderr);
    const warning = checked.stderr.match(/Warning: intake status could not be generated\./);
    assert.ok(warning, checked.stderr);
    assert.match(checked.stderr, /Cannot read coverage map ingest\/84102\/coverage\/P14.json/);
    const dir = path.join(out, fs.readdirSync(out).find(n => n.startsWith('run-') && n !== 'run-old'));
    assert.ok(checked.stdout.includes(dir));
    assert.ok(checked.stderr.includes(dir));
    assert.deepEqual(JSON.parse(fs.readFileSync(opened)), [dir]);
    assert.deepEqual(fs.readdirSync(dir).sort(), ['findings.csv', 'inventory.csv', 'recitations.csv', 'topics.csv', 'versions.csv']);
    fs.unlinkSync(opened);
    const strict = run('status', out);
    assert.equal(strict.status, 1, strict.stderr);
    assert.match(strict.stderr, /Could not create intake status/);
    assert.ok(!fs.existsSync(opened));
    const link = path.join(out, 'linked');
    fs.symlinkSync(out, link);
    const rejected = run('check', link, '--course', 'Solid State', '--open-report');
    assert.equal(rejected.status, 2, rejected.stderr);
    assert.match(rejected.stderr, /symlink/);
    assert.ok(!fs.existsSync(opened));
    assert.ok(!fs.existsSync(requested));
    fs.writeFileSync(badMap, mapBytes);
    fs.mkdirSync(path.join(repo, 'recovery'));
    fs.writeFileSync(path.join(repo, 'recovery/known-good.json'), JSON.stringify({service_worker_version: 'a1'}));
    const offline = run('status', out);
    assert.equal(offline.status, 0, offline.stderr);
    assert.ok(!fs.existsSync(requested));
    const offlinePath = offline.stdout.match(/ Open (.+) \(private, nothing to send\)/)?.[1];
    assert.match(fs.readFileSync(offlinePath, 'utf8'), /Live status unknown.*offline by default/);
    const live = run('status', out, '--live');
    assert.equal(live.status, 0, live.stderr);
    assert.equal(JSON.parse(fs.readFileSync(requested)), 'https://shyalon.github.io/chemistry/sw.js');
    const livePath = live.stdout.match(/ Open (.+) \(private, nothing to send\)/)?.[1];
    assert.match(fs.readFileSync(livePath, 'utf8'), /Live status unknown.*deployed worker was not verified/);
  } finally { for (const dir of [folder, out, repo]) fs.rmSync(dir, {recursive: true, force: true}); }
});

test('every catalogue course and a seventh course before its first pin use the same intake pipeline', async () => {
  const {spawnSync} = await import('node:child_process');
  const repo = temp(), folder = temp(), out = temp();
  const cli = path.join(repo, 'scripts/library/run-all.mjs');
  const cataloguePath = path.join(repo, 'src/content/courses.json');
  const manifestPath = path.join(repo, 'ingest/future-chemistry/sources.manifest.json');
  const newCourse = {id: 'future-chemistry', englishName: 'Future Chemistry', name: 'כימיה עתידית'};
  try {
    fs.cpSync('scripts/library', path.dirname(cli), {recursive: true});
    fs.cpSync('ingest', path.join(repo, 'ingest'), {recursive: true});
    fs.mkdirSync(path.dirname(cataloguePath), {recursive: true});
    const current = JSON.parse(fs.readFileSync('src/content/courses.json')).courses;
    fs.writeFileSync(cataloguePath, JSON.stringify({courses: [...current, newCourse]}));
    const intake = path.join(folder, newCourse.englishName);
    fs.mkdirSync(intake);
    fs.writeFileSync(path.join(intake, 'Lesson 2.pdf'), '%PDF-1.4\nsynthetic lecture\n%%EOF\n');
    fs.writeFileSync(path.join(intake, 'Recitation notes.pdf'), '%PDF-1.4\nsynthetic recitation\n%%EOF\n');
    const run = (...args) => spawnSync(process.execPath, [cli, ...args], {encoding: 'utf8'});
    const runStatus = () => {
      const report = run('status', folder, '--out', out);
      assert.equal(report.status, 0, report.stderr);
      const page = report.stdout.match(/ Open (.+) \(private, nothing to send\)/)?.[1];
      return {page: fs.readFileSync(page, 'utf8'), model: JSON.parse(fs.readFileSync(path.join(path.dirname(page), 'status.json')))};
    };
    assert.ok(!fs.existsSync(manifestPath));
    const first = runStatus();
    assert.deepEqual(new Set(first.model.courses.map(c => c.course)), new Set([...current, newCourse].map(c => c.id)));
    assert.equal(first.model.courses[0].course, '84102');
    assert.match(first.page, /Future Chemistry/);
    const future = first.model.courses.find(c => c.course === newCourse.id);
    assert.equal(future.lectures[0].arrival, 'local-only');
    assert.equal(future.recitations[0].arrival, 'local-only');
    assert.equal(future.recitations[0].order.n, null);
    assert.ok(future.attention.every(r => !r.pinned && r.mapping === 'none' && r.live === 'unknown'));
    assert.equal(future.attention.length, 2);
    const fingerprints = run('hashes', folder, '--out', out, '--course', newCourse.id);
    assert.equal(fingerprints.status, 0, fingerprints.stderr);
    const generated = path.join(out, 'future-chemistry.sources.manifest.json');
    const manifest = JSON.parse(fs.readFileSync(generated));
    assert.deepEqual(new Set(manifest.sources.map(s => s.sha256)), new Set(future.attention.map(r => r.sha256)));
    fs.mkdirSync(path.dirname(manifestPath), {recursive: true});
    fs.copyFileSync(generated, manifestPath); // Synthetic pin for the fixture only.
    const pinned = runStatus().model.courses.find(c => c.course === newCourse.id);
    assert.ok([...pinned.lectures, ...pinned.recitations].every(r => r.pinned && r.arrival === 'in-folder' && r.review === 'none'));
  } finally { for (const dir of [repo, folder, out]) fs.rmSync(dir, {recursive: true, force: true}); }
});
