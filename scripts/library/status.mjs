// Intake status model: one row per source file (and per recitation sheet), built only from
// committed repo records plus, optionally, a local scan of the user's folder.
// States are kept apart on purpose and never rolled up into a guess:
//   arrival  local-only | changed | in-folder | not-in-folder | not-scanned
//   pinned   the file's sha256 is in ingest/<course>/sources.manifest.json
//   mapping  none | partial | full | unknown   (pages of this file tied to lesson blocks by a coverage map)
//   review   none | pending | reviewed | stale | unknown
//   live     live | unknown   (live only with deploy and source-identity evidence; see liveEvidence)
// "unknown" means the records cannot prove it. Nothing here reads PDF text or leaves the machine.
import fs from 'node:fs';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {kindOf} from './scan.mjs';

const rangeList = s => {
  const out = [];
  for (const part of String(s || '').split(',').map(x => x.trim()).filter(Boolean)) {
    const m = part.match(/^(\d+)(?:-(\d+))?$/);
    if (!m) return null;
    const a = Number(m[1]), b = Number(m[2] || m[1]);
    if (b < a) return null;
    out.push([a, b]);
  }
  return out;
};
const pagesOf = ranges => { const s = new Set(); for (const [a, b] of ranges) for (let i = a; i <= b; i++) s.add(i); return s; };

// Release order from the file name. Order source is always reported, so a guess is visible.
export function releaseOrder(name, kindHint = null) {
  const base = path.parse(name).name.normalize('NFC');
  const scanKind = kindHint || kindOf([name]);
  const ta = base.match(/(?:^|[^A-Za-z])TA[\s_-]*(\d+)\b/i) || base.match(/(?:תרגול|recitation|rec)[\s_-]*(\d+)(?![0-9])/i);
  const pats = [/\blesson[\s_-]*(\d+)\b/i, /\bgeneral chemistry[\s_-]*(\d+)\b/i, /\blecture[\s_-]*(\d+)\b/i, /(?:הרצאה|שיעור)[\s_-]*(\d+)/, /\bchapter[\s_-]*(\d+)\b/i, /^(\d+)\s*-/];
  let n = null;
  if (scanKind === 'recitation' && ta) n = Number(ta[1]);
  else if (scanKind !== 'recitation') for (const re of pats) { const m = base.match(re); if (m) { n = Number(m[1]); break; } }
  // Recitation is decided by the shared scanner kind, not by whether the name carries a number.
  return {kind: scanKind === 'recitation' ? 'recitation' : (n !== null ? 'lecture' : null), n, by: n !== null ? 'name' : null};
}

export function readCoverage(repoRoot, courseId) {
  const dir = path.join(repoRoot, 'ingest', courseId, 'coverage');
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir).filter(f => f.endsWith('.json')).sort().map(file => {
    const rel = path.join('ingest', courseId, 'coverage', file);
    let cov;
    try { cov = JSON.parse(fs.readFileSync(path.join(repoRoot, rel), 'utf8')); }
    catch { throw new Error('Cannot read coverage map ' + rel); }
    return {file, cov};
  });
}

// Which sources one coverage map ties to lesson blocks, as {sha256, ranges|null, total|null, supporting}.
export function mapSources(cov) {
  const s = cov.source || {}, out = [];
  if (Array.isArray(s.files)) for (const f of s.files) out.push({sha256: f.sha256, ranges: rangeList(f.pages), total: null});
  else if (s.sha256) out.push({sha256: s.sha256, ranges: s.pageCount ? [[1, s.pageCount]] : null, total: s.pageCount || null, fromPageCount: true});
  for (const f of cov.supportingSources || []) out.push({sha256: f.sha256, ranges: null, total: null, supporting: true});
  return out;
}

// Review verdicts come from the repo's own coverage validator (source binding, independent reviewer, admin attestation,
// content, unit-map and figure hashes), never from the status flag alone.
export function defaultReviewCheck(repoRoot = fileURLToPath(new URL('../..', import.meta.url)), load = () => import('../check-coverage.mjs')) {
  let table = null;
  return async (courseId, topicId) => {
    if (!table) {
      table = new Map();
      try {
        const mod = await load();
        const dir = path.join(repoRoot, 'ingest');
        const normal = mod.checkAll({dir});
        const release = mod.checkAll({dir, requireReview: true});
        const releaseFailures = new Set(release.filter(r => r.status === 'fail').map(r => r.course + '/' + r.topic));
        for (const r of normal) {
          const key = r.course + '/' + r.topic;
          if (r.status !== 'fail' || !table.has(key) || table.get(key).status !== 'fail') table.set(key, r);
        }
        for (const [key, r] of table) {
          if (r.status === 'audited-reviewed' && releaseFailures.has(key)) table.set(key, {status: 'fail', errors: []});
        }
      } catch { /* a validator failure is unknown for the entire report */ table.clear(); }
    }
    if (table.get(courseId + '/*')?.status === 'fail') return 'unknown';
    const r = table.get(courseId + '/' + topicId);
    if (!r) return 'unknown';
    if (r.status === 'audited-reviewed') return 'reviewed';
    if (r.status === 'audited-review-pending') return 'pending';
    if (r.status === 'fail') return r.errors.some(e => /re-review|bound|changed/.test(e)) ? 'stale' : 'unknown';
    return 'unknown';
  };
}

// Use the release tooling rather than reimplementing checkout identity or snapshot validation.
function checkedWorkerHash(repoRoot) {
  try {
    const code = "import importlib.util; s=importlib.util.spec_from_file_location('release','scripts/release-output.py'); m=importlib.util.module_from_spec(s); s.loader.exec_module(m); r,f=m.current_snapshot(); print(m.sha(f['sw.js']))";
    return execFileSync('python3', ['-B', '-c', code], {cwd: repoRoot, timeout: 10000, stdio: ['ignore', 'pipe', 'ignore']}).toString().trim() || null;
  } catch { return null; }
}

export function liveEvidence(repoRoot, deployed, check = () => checkedWorkerHash(repoRoot)) {
  let rec;
  try { rec = JSON.parse(fs.readFileSync(path.join(repoRoot, 'recovery', 'known-good.json'), 'utf8')); } catch { /* unknown */ }
  const known = rec?.service_worker_version || null;
  const out = {state: 'unknown', known, deployedVersion: deployed?.version ?? null};
  if (!known) return {...out, reason: 'No release snapshot in this checkout.'};
  if (!deployed?.version || !deployed.hash) return {...out, reason: 'The deployed worker was not verified.'};
  if (deployed.version !== known) return {...out, mismatch: true, reason: 'The deployed worker differs from this checkout\'s saved snapshot.'};
  const hash = check();
  if (!hash) return {...out, reason: 'This checkout could not be matched to a valid release snapshot.'};
  if (hash !== deployed.hash) return {...out, mismatch: true, reason: 'The deployed worker bytes differ from the saved worker despite the matching version.'};
  return {...out, state: 'live', reason: 'The deployed worker matches the saved worker and the release snapshot matches this checkout. This verifies build evidence, not a signed-in screen or progress sync.'};
}

export async function buildStatus({repoRoot, manifests, scan = null, priority = [], mtimes = {}, pageCounts = {}, reviewCheck = null, live = {state: 'unknown'}}) {
  const check = reviewCheck || defaultReviewCheck(repoRoot);
  const courses = [];
  const courseIds = new Set([...Object.keys(scan?.courses || {}), ...Object.keys(manifests),
    ...(scan?.files || []).map(f => f.course).filter(Boolean)]);
  for (const courseId of courseIds) {
    const sources = Object.hasOwn(manifests, courseId) ? manifests[courseId] : [];
    const maps = readCoverage(repoRoot, courseId);
    const bySha = new Map();
    const pinnedAll = new Set(sources.map(x => x.sha256));
    // single-file maps whose source hash matches no pinned file: coverage exists but cannot be tied to a file
    const unresolved = maps.filter(({cov}) => !Array.isArray(cov.source?.files) && cov.source?.sha256 && !pinnedAll.has(cov.source.sha256)).length;
    for (const {file, cov} of maps) {
      const verdict = file === cov.topic + '.json' ? await check(courseId, cov.topic, cov) : 'unknown';
      for (const s of mapSources(cov)) {
        if (!bySha.has(s.sha256)) bySha.set(s.sha256, []);
        bySha.get(s.sha256).push({topic: cov.topic, verdict, ...s});
      }
    }
    const rows = [];
    const scanFiles = scan ? scan.files.filter(f => f.course === courseId && !f.duplicateOf && !f.companionOf) : null;
    const pinnedShas = new Set(sources.map(s => s.sha256));
    const mk = (name, sha, local) => {
      const refs = sha ? (bySha.get(sha) || []) : [];
      const order = releaseOrder(name, local.kind);
      const total = pageCounts[sha] ?? refs.find(r => r.total)?.total ?? null;
      let mapping = 'none', review = 'none', note = '';
      if (!sha) { mapping = 'unknown'; review = 'unknown'; }
      else if (!refs.length && unresolved) { mapping = 'unknown'; review = 'unknown'; note = `${unresolved} coverage map(s) of this course cannot be tied to a file by hash`; }
      else if (refs.length) {
        const supportingOnly = refs.every(r => r.supporting);
        const covered = new Set();
        let unparsed = false;
        for (const r of refs) { if (!r.ranges) unparsed = true; else for (const p of pagesOf(r.ranges)) covered.add(p); }
        if (supportingOnly || unparsed) { mapping = 'unknown'; note = supportingOnly ? 'used as supporting data only' : 'page ranges not readable'; }
        else if (total === null) { mapping = 'unknown'; note = `pages ${[...covered].length} mapped, file page count not known`; }
        else { mapping = [...covered].filter(p => p >= 1 && p <= total).length >= total ? 'full' : 'partial'; note = `${[...covered].filter(p => p <= total).length} of ${total} pages mapped`; }
        const vs = refs.map(r => r.verdict);
        review = vs.every(v => v === 'reviewed') ? 'reviewed' : vs.includes('stale') ? 'stale' : vs.includes('unknown') ? 'unknown' : 'pending';
      }
      const liveState = review === 'reviewed' && refs.some(r => !r.supporting && r.ranges?.length) ? live.state : 'unknown';
      return {name, sha256: sha || null, order, topics: [...new Set(refs.map(r => r.topic))], arrival: local.arrival, localPath: local.rel || null, mtime: local.mtime || null,
        pinned: !!sha && pinnedShas.has(sha), mapping, review, live: liveState, note};
    };
    for (const s of sources) {
      let local = {arrival: scan ? 'not-in-folder' : 'not-checked'};
      if (scanFiles) {
        const same = scanFiles.find(x => x.sha256 === s.sha256);
        const rev = same ? null : scanFiles.find(x => path.basename(x.rel) === s.file && x.scanned && !pinnedShas.has(x.sha256));
        if (same) local = {arrival: 'in-folder', rel: same.rel, kind: same.kind, mtime: mtimes[same.rel] || null};
        else if (rev) {
          // A different version of a pinned file. The earlier version's mapping, review and live labels belong to the earlier hash only.
          local = {arrival: 'replaced'};
          const nr = mk(s.file, rev.sha256, {arrival: 'changed', rel: rev.rel, kind: rev.kind, mtime: mtimes[rev.rel] || null});
          nr.pinned = false; nr.note = 'new version of a pinned file; the earlier version\'s mapping, review and live status do not apply to it';
          rows.push(nr);
        }
      }
      rows.push(mk(s.file, s.sha256, local));
    }
    if (scanFiles) for (const f of scanFiles) {
      if (pinnedShas.has(f.sha256)) continue;
      if (rows.some(r => r.localPath === f.rel && r.sha256 === f.sha256)) continue;
      const row = mk(path.basename(f.rel), f.scanned ? f.sha256 : null, {arrival: f.scanned ? 'local-only' : 'not-scanned', rel: f.rel, kind: f.kind, mtime: mtimes[f.rel] || null});
      row.pinned = false; rows.push(row);
    }
    // Queue order: files with a release number from the name come first, highest (newest) first; others by mtime, flagged.
    const num = rows.filter(r => r.order.n !== null).sort((a, b) => b.order.n - a.order.n || Number(b.arrival === 'changed') - Number(a.arrival === 'changed') || a.name.localeCompare(b.name));
    const rest = rows.filter(r => r.order.n === null).sort((a, b) => String(b.mtime || '').localeCompare(String(a.mtime || '')) || a.name.localeCompare(b.name));
    for (const r of rest) r.order = {...r.order, by: r.mtime ? 'mtime-only' : null};
    const all = [...num, ...rest];
    const attention = all.filter(r => r.arrival === 'local-only' || r.arrival === 'changed' || r.arrival === 'not-scanned' || (r.pinned && r.mapping === 'none') || r.review === 'pending' || r.review === 'stale' || r.mapping === 'partial');
    courses.push({course: courseId, attention, lectures: all.filter(r => r.order.kind !== 'recitation'), recitations: all.filter(r => r.order.kind === 'recitation')});
  }
  const rank = new Map(priority.map((id, index) => [id, index]));
  courses.sort((a, b) => (rank.get(a.course) ?? rank.size) - (rank.get(b.course) ?? rank.size));
  return {live, courses};
}

export function summaryLine(r) {
  const parts = [`arrival ${r.arrival}`, r.pinned ? 'pinned' : 'not pinned', `mapping ${r.mapping}`, `review ${r.review}`, `live ${r.live}`];
  return parts.join(' | ');
}
