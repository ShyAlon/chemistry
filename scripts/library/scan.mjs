// Read-only scan of a course-materials tree: which file belongs to which
// course, what kind of material it is, which files repeat, and which sources
// the repo lists but the tree lacks. Nothing is moved, renamed or written.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {MAX_SOURCE_BYTES,readBoundedSource} from './bounded-source.mjs';

export const SCANNED = new Set(['.pdf', '.docx']);
export const NOT_SCANNED = new Set(['.doc', '.ppt', '.pptx', '.xls', '.xlsx', '.odt', '.odp']);
export const norm = s => String(s).normalize('NFC').toLowerCase().replace(/[\s_\-]+/g, ' ').trim();

export function loadAliases(file, catalogue = []) {
  const j = JSON.parse(fs.readFileSync(file, 'utf8'));
  const courses = {...j.courses};
  const folderMap = new Map(), prefixMap = new Map(), errors = [];
  for (const [id, c] of Object.entries(j.courses)) {
    for (const [list, map] of [[c.folders, folderMap], [c.prefixes || [], prefixMap]]) {
      for (const a of list) {
        const k = norm(a);
        if (map.has(k) && map.get(k) !== id) errors.push(`alias "${a}" is used for both ${map.get(k)} and ${id}`);
        map.set(k, id);
      }
    }
  }
  const ignored = new Set((j.ignored || []).map(norm));
  for (const k of ignored) if (folderMap.has(k)) errors.push(`"${k}" is both a course alias and ignored`);
  // Catalogue entries need no intake-specific code or manifest to be recognized.
  // Their exact names and IDs are fallback folder aliases; explicit local aliases win.
  const fallback = new Map(), ambiguous = new Set();
  for (const c of catalogue) {
    if (!Object.hasOwn(courses, c.id)) courses[c.id] = {title: c.englishName || c.name || c.id};
    for (const name of [c.id, c.englishName, c.name].filter(Boolean)) {
      const k = norm(name);
      if (!k || ignored.has(k) || folderMap.has(k)) continue;
      if (fallback.has(k) && fallback.get(k) !== c.id) ambiguous.add(k);
      else fallback.set(k, c.id);
    }
  }
  for (const [k, id] of fallback) if (!ambiguous.has(k)) folderMap.set(k, id);
  return {courses, reportPriority: j.reportPriority || [], folderMap, prefixMap, ignored, errors};
}

const KINDS = [
  ['reference', /formula sheet|formulas|דף נוסחאות|נוסחאות/i],
  ['project', /poster|פוסטר/i],
  ['exam', /exam|בחינה|בוחן|שאלות דוגמ|שאלות לדוגמ|שאלות נוספות|quiz|practice|pactice|prep(?!\w)/i],
  ['recitation', /recitation|תרגול|\brec\b|\bTA ?_?\d|\bTA\b|\bMMM?_TA|\bMM TA/i],
  ['homework', /homework|\bhw\b|תרגיל בית|שיעורי בית|פתרון|פתרונות|ex ?\d|תרגיל|assignment/i],
  ['lecture', /lecture|lesson|lec\b|הרצאה|general chemistry \d|מצגת|slides|chapter|נושא \d|^\d+ ?-/i],
  ['paper', /paper|article|external|pbse|turkevich|ligands|plasmon/i]
];
export function kindOf(relParts) {
  const base = relParts[relParts.length - 1];
  for (const text of [base, ...relParts.slice(0, -1).reverse()])
    for (const [k, re] of KINDS) if (re.test(text)) return k;
  return 'other';
}

function* walk(dir) {
  for (const e of fs.readdirSync(dir, {withFileTypes: true}).sort((a, b) => a.name.localeCompare(b.name))) {
    if (e.name.startsWith('.')) continue;
    const p = path.join(dir, e.name);
    if (e.isDirectory()) yield* walk(p);
    else if (e.isFile()) yield p;
  }
}
const sha = f => crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex');

// Course of one file: nearest parent folder alias (any depth), else a short
// file-name prefix ("gc2 - x.pdf"). A bare file name never overrides a folder.
export function courseOf(rel, al) {
  const parts = rel.split(path.sep);
  const dirs = parts.slice(0, -1);
  for (let i = dirs.length - 1; i >= 0; i--) {
    const k = norm(dirs[i]);
    if (al.ignored.has(k)) return {ignored: dirs[i]};
    if (al.folderMap.has(k)) return {course: al.folderMap.get(k), how: 'folder'};
  }
  const m = norm(path.parse(parts[parts.length - 1]).name).match(/^(\S+) /);
  const first = norm(path.parse(parts[parts.length - 1]).name).split(' ')[0];
  if (first && al.prefixMap.has(first) && m) return {course: al.prefixMap.get(first), how: 'prefix'};
  return {};
}

// manifests: {courseId: [{file, sha256}]} from ingest/*/sources.manifest.json
export function scan(root, al, manifests = {}, opts = {}) {
  const errors = [...al.errors], warnings = [];
  if (!fs.existsSync(root) || !fs.statSync(root).isDirectory()) {
    return {errors: [`folder not found: ${root}`], warnings, files: [], courses: {}};
  }
  const byHash = new Map();
  for (const [cid, list] of Object.entries(manifests)) for (const s of list) {
    if (!byHash.has(s.sha256)) byHash.set(s.sha256, []);
    byHash.get(s.sha256).push({course: cid, file: s.file});
  }
  const files = [], seen = new Map(), ignored = new Set(), all = [...walk(root)], skipped = [];
  for (const abs of all) {
    const rel = path.relative(root, abs), ext = path.extname(abs).toLowerCase();
    const c = courseOf(rel, al);
    const stem=norm(path.parse(rel).name.replace(/^(~\$|\.~lock\.)/i,''));
    const prefix=stem.includes(' ')?al.prefixMap.get(stem.split(' ')[0]):undefined;
    if (/^(~\$|\.~lock\.|thumbs\.db$|desktop\.ini$)/i.test(path.basename(abs))) { skipped.push({rel, course:c.course, prefix, reason:'temporary-or-system-file'}); continue; }
    if (!SCANNED.has(ext) && !NOT_SCANNED.has(ext)) { skipped.push({rel, course:c.course, prefix, reason:'unsupported-extension', ext}); continue; }
    if (c.ignored) { ignored.add(c.ignored); skipped.push({rel,prefix,reason:'ignored-folder',folder:c.ignored}); continue; }
    const f = {rel, ext, kind:kindOf(rel.split(path.sep)), course:c.course||null, how:c.how||null, scanned:SCANNED.has(ext)||Boolean(opts.workbookMembership&&ext==='.pptx')};
    let head='';
    if(opts.workbookMembership){
      if(fs.lstatSync(abs).size>MAX_SOURCE_BYTES){f.oversized=true;f.scanned=false;}
      else {
        try{const bytes=readBoundedSource(abs); f.sha256=crypto.createHash('sha256').update(bytes).digest('hex'); head=bytes.subarray(0,5).toString('latin1');}
        catch{f.scanned=false;f.notReal='could not read a regular file within the size limit';}
      }
    }else{
      f.sha256=sha(abs);
      if(f.scanned)head=fs.readFileSync(abs).subarray(0,5).toString('latin1');
    }
    if (f.scanned) {
      if (ext === '.pdf' && !head.startsWith('%PDF-')) { f.scanned = false; f.notReal = 'not a real PDF'; }
      if ((ext === '.docx' || ext === '.pptx') && !head.startsWith('PK')) { f.scanned = false; f.notReal = 'not a real '+ext; }
    }
    const hits = byHash.get(f.sha256) || [];
    if(opts.workbookMembership){
      // A folder/prefix is a discovery hint, never course membership.
      const known=[...new Set(hits.map(h=>h.course))];
      f.manifestCourses=known;
      const first=norm(path.parse(rel).name).split(' ')[0];
      const pref=norm(path.parse(rel).name).includes(' ')?al.prefixMap.get(first):undefined;
      f.courseHint=f.course;
      f.conflictingPrefix=f.course&&pref&&pref!==f.course?pref:null;
      if(known.length===1&&(!f.course||f.course===known[0])){f.course=known[0];f.how='hash';}
      else if(known.length||f.course&&pref&&pref!==f.course){
        f.quarantine=known.length>1?'multiple-manifest-matches':known.length?'manifest-route-conflict':'folder-prefix-conflict';f.course=null;
      }
    }else{
    if (!f.course && hits.length) { f.course = hits[0].course; f.how = 'hash'; }
    if (f.course && hits.length && !hits.some(h => h.course === f.course)) {
      errors.push(`${rel}: sits under ${f.course} but its content is listed for ${hits.map(h => h.course).join(', ')}`);
    }
    f.listed = hits.some(h => h.course === f.course);
    f.listedAs = f.listed ? hits.find(h => h.course === f.course).file : null;
    }
    if(opts.workbookMembership){
      f.listed=hits.some(h=>h.course===f.course);
      f.listedAs=f.listed?hits.find(h=>h.course===f.course).file:null;
    }
    files.push(f);
  }
  // duplicates by hash within a course, and companion files (same stem, doc/ppt/docx beside a pdf)
  for (const f of files) {
    if(!f.sha256)continue;
    const k = f.course + ':' + f.sha256;
    if (seen.has(k)) { f.duplicateOf = seen.get(k); } else seen.set(k, f.rel);
  }
  for (const f of files.filter(x => x.duplicateOf)) {
    const o = files.find(x => x.rel === f.duplicateOf);
    if (o && path.parse(o.rel).name.toLowerCase() !== path.parse(f.rel).name.toLowerCase() && o.kind !== f.kind)
      warnings.push(`${f.rel} has exactly the same content as ${o.rel} (${o.kind}); it may be a mis-saved copy`);
  }
  const stems = new Map();
  for (const f of files) {
    if (f.ext === '.pdf') stems.set(path.join(path.dirname(f.rel), path.parse(f.rel).name).toLowerCase(), f.rel);
  }
  for (const f of files) {
    if (f.ext === '.pdf') continue;
    const s = stems.get(path.join(path.dirname(f.rel), path.parse(f.rel).name).toLowerCase());
    if (s) f.companionOf = s;
  }
  const unassigned = files.filter(f => !f.course);
  if (unassigned.length && !opts.allowUnassigned)
    errors.push(`${unassigned.length} file(s) match no course (add a folder alias or use --allow-unassigned): ` + unassigned.map(f => f.rel).join('; '));
  const courses = {};
  for (const [id, c] of Object.entries(al.courses)) {
    const own = files.filter(f => f.course === id);
    const listed = manifests[id] || [];
    const foundHashes = new Set(own.map(f => f.sha256));
    const miss = listed.filter(s => !foundHashes.has(s.sha256));
    const missing = miss.map(s => s.file);
    const changed = miss.map(s => ({name: s.file, now: own.find(f => !f.listed && path.basename(f.rel) === s.file)?.rel || null})).filter(x => x.now);
    courses[id] = {title: c.title, found: own.length, scanned: own.filter(f => f.scanned && !f.duplicateOf && !f.companionOf).length,
      unlisted: listed.length ? own.filter(f => !f.listed && !f.duplicateOf && !f.companionOf).length : null,
      duplicates: own.filter(f => f.duplicateOf).length, notScanned: own.filter(f => !f.scanned && !f.companionOf).length,
      companions: own.filter(f => f.companionOf).length, missing, changed, hasList: listed.length > 0};
  }
  return {errors, warnings, files, courses, skipped, ignored: [...ignored], root};
}

export function readManifests(repoRoot) {
  const out = {}, dir = path.join(repoRoot, 'ingest');
  if (!fs.existsSync(dir)) return out;
  for (const d of fs.readdirSync(dir)) {
    const f = path.join(dir, d, 'sources.manifest.json');
    if (fs.existsSync(f)) out[d] = JSON.parse(fs.readFileSync(f, 'utf8')).sources || [];
  }
  return out;
}

export function planText(r) {
  const L = [];
  if (r.ignored?.length) L.push('Ignored folders: ' + r.ignored.join(', '));
  for (const [id, c] of Object.entries(r.courses)) {
    if (!c.found) { L.push(`${c.title}: no files found` + (c.missing.length ? ` (the repo lists ${c.missing.length} sources for it)` : '')); continue; }
    L.push(`${c.title} (${id}): ${c.found} files, ${c.scanned} to scan, ${c.duplicates} duplicates, ${c.companions} companions, ${c.notScanned} not scanned (needs conversion)` +
      (c.hasList ? `, ${c.unlisted} not in the repo source list, ${c.missing.length - c.changed.length} listed but not found, ${c.changed.length} changed` : ', no source list in the repo yet'));
    const ch = new Set(c.changed.map(x => x.name));
    for (const m of c.missing) if (!ch.has(m)) L.push(`  missing: ${m}`);
    for (const x of c.changed) L.push(`  changed since the site was built: ${x.name} (the file in your folder has different content: ${x.now})`);
    for (const f of r.files.filter(x => x.course === id)) {
      const note = [f.how, f.kind, f.duplicateOf ? 'duplicate of ' + f.duplicateOf : '', f.companionOf ? 'companion of ' + f.companionOf : '',
        !f.scanned && !f.companionOf ? (f.notReal ? 'not scanned: ' + f.notReal : 'not scanned') : '', c.hasList && !f.listed && !f.duplicateOf && !f.companionOf ? 'unlisted' : ''].filter(Boolean).join(', ');
      L.push(`  ${f.rel}  [${note}]`);
    }
  }
  const un = r.files.filter(f => !f.course);
  if (un.length) { L.push('Unassigned:'); for (const f of un) L.push('  ' + f.rel); }
  for (const w of r.warnings) L.push('warning: ' + w);
  for (const e of r.errors) L.push('ERROR: ' + e);
  return L.join('\n');
}
