// Exact checks (no model): for every topic with a source map in ingest/<course>/coverage,
// find its source files in the scanned tree, take the pages the map says carry teachable
// content, and look for each number in those pages inside the lesson text.
// Advisory: a WARN is a lead for a person, never a verdict. Nothing is written into the repo.
import fs from 'node:fs';
import path from 'node:path';
import {execFileSync} from 'node:child_process';

// ---------- text extraction ----------
export function extractPages(file, ext = path.extname(file).toLowerCase()) {
  if (ext === '.docx') {
    const xml = execFileSync('unzip', ['-p', file, 'word/document.xml'], {maxBuffer: 1 << 28}).toString('utf8');
    const text = xml.replace(/<\/w:p>/g, '\n').replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>');
    return [text];
  }
  let out;
  try { out = execFileSync('pdftotext', ['-layout', file, '-'], {maxBuffer: 1 << 28, stdio: ['ignore', 'pipe', 'pipe']}).toString('utf8'); }
  catch (e) {
    if (e.code === 'ENOENT') throw new Error('pdftotext is not installed. On a Mac: brew install poppler');
    throw new Error(`could not read ${file}: ${String(e.stderr || e.message).split('\n')[0]}`);
  }
  const pages = out.split('\f');
  if (pages.length && pages[pages.length - 1].trim() === '') pages.pop();
  return pages;
}

// ---------- numbers ----------
const SUP = {'⁰': '0', '¹': '1', '²': '2', '³': '3', '⁴': '4', '⁵': '5', '⁶': '6', '⁷': '7', '⁸': '8', '⁹': '9', '⁻': '-', '⁺': '+'};
const trimNum = s => { s = s.replace(',', '.'); return s.includes('.') ? s.replace(/0+$/, '').replace(/\.$/, '') : s.replace(/^0+(?=\d)/, ''); };
export function numbersIn(text) {
  let t = String(text).replace(/[\u200e\u200f\u202a-\u202e\u2066-\u2069]/g, '')
    .replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹⁻⁺]+/g, run => '^' + [...run].map(c => SUP[c]).join(''))
    .normalize('NFKC').replace(/[−–‐‑]/g, '-');
  // Things that look like numbers but are not slide data: links and DOIs, figure/table/chapter
  // references, equation labels such as (14.6).
  t = t.replace(/https?:\/\/\S+|www\.\S+|\bdoi:?\s*\S+|\b10\.\d{4,}\/\S+/gi, ' ')
    .replace(/\b(?:Fig(?:ure)?s?|Tables?|Eqs?|Equations?|Chapter)\.?\s*\(?\d+(?:[.,]\d+)*[a-z]?\)?/gi, ' ')
    .replace(/(?:איור|טבלה|פרק|שקף|משוואה|עמוד)\s*\d+(?:[.,]\d+)*/g, ' ')
    .replace(/\(\s*\d{1,2}[.,]\d{1,2}\s*\)/g, ' ');
  const out = new Set();
  const sci = (_, m, sign, e) => { out.add(`${trimNum(m)}e${sign === '-' ? '-' : ''}${parseInt(e, 10)}`); return ' '; };
  // 1.8×10^-5, 1.8 x 10 -5, and the "1.31  10 − 4" a PDF text layer gives when the times sign is lost (decimal mantissa only)
  t = t.replace(/(\d+(?:[.,]\d+)?)\s*[×x·*∙⋅]\s*10\s*\^?\s*\(?([-+]?)\s*(\d+)\)?/gi, sci);
  t = t.replace(/(\d+[.,]\d+)\s*E\s*([-+]?)\s*(\d+)/g, sci);   // 9.109 E-31
  t = t.replace(/(\d+[.,]\d+)\s+10\s*\^?\s*([-+])\s*(\d+)/g, sci);
  for (const m of t.matchAll(/\d+(?:[.,]\d+)?/g)) {
    const n = trimNum(m[0]);
    if (!n.includes('.') && n.length < 3) continue;                 // bare 1-2 digit integers are noise
    if (!n.includes('.') && /^(1[5-9]|20)\d\d$/.test(n)) continue;       // years
    out.add(n);
  }
  return out;
}

// A slide number counts as present when the lesson has the same value or one within rounding
// (0.0821 vs 0.082, 2.998 vs 3.00). Values are compared as numbers, relative tolerance 0.3%.
const val = k => Number(String(k).replace('e', 'e'));
export function matcher(keys) {
  const exact = new Set(keys);
  const vals = [...exact].map(val).filter(Number.isFinite).sort((a, b) => a - b);
  return n => {
    if (exact.has(n)) return true;
    const v = val(n);
    if (!Number.isFinite(v)) return false;
    const tol = Math.abs(v) * 0.003;
    let lo = 0, hi = vals.length;
    while (lo < hi) { const mid = (lo + hi) >> 1; if (vals[mid] < v - tol) lo = mid + 1; else hi = mid; }
    return lo < vals.length && vals[lo] <= v + tol;
  };
}
// PASS while at most 5% of the slide numbers are missing; WARN above that. Pages without a text layer
// count against it only when they are more than 10% of the pages checked.
export const MISS_SHARE = 0.05, NOTEXT_SHARE = 0.10;
export function judge(row) {
  const parts = [];
  if (row.numbers_missing) parts.push(`${row.numbers_missing} of ${row.numbers_checked} slide numbers not found in the lesson (${Math.round(1000 * row.numbers_missing / Math.max(1, row.numbers_checked)) / 10}%)`);
  if (row.pages_without_text) parts.push(`${row.pages_without_text} of ${row.pages_checked} pages have no text layer, so they are not checked`);
  const bad = row.numbers_checked && row.numbers_missing / row.numbers_checked > MISS_SHARE || row.pages_checked && row.pages_without_text / row.pages_checked > NOTEXT_SHARE;
  return {status: bad ? 'WARN' : 'PASS', parts};
}

export function allStrings(v, acc = []) {
  if (typeof v === 'string') acc.push(v);
  else if (Array.isArray(v)) v.forEach(x => allStrings(x, acc));
  else if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) if (k !== 'id' && k !== 'targets') allStrings(x, acc);
  return acc;
}

// "1-9,13-15,29" -> [1..9,13..15,29]
export function pageList(spec) {
  const out = [];
  for (const part of String(spec).split(',')) {
    const m = part.trim().match(/^(\d+)(?:-(\d+))?$/);
    if (!m) continue;
    for (let p = +m[1]; p <= +(m[2] || m[1]); p++) out.push(p);
  }
  return out;
}

// A source map names its files either as source.files (decks) or source.sha256 (one pdf).
export function sourceParts(map) {
  const s = map.source;
  if (Array.isArray(s.files)) {
    return s.files.map(f => ({file: f.file, sha256: f.sha256, pages: pageList(f.pages), first: f.firstPage}));
  }
  return [{file: null, sha256: s.sha256, pages: Array.from({length: s.pageCount}, (_, i) => i + 1), first: 1}];
}

const csvCell = v => { const s = String(v ?? ''); return /[",\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
export const toCsv = (cols, rows) => '\ufeff' + [cols, ...rows.map(r => cols.map(c => r[c]))].map(r => r.map(csvCell).join(',')).join('\r\n') + '\r\n';

// ---------- the check ----------
export function checkCourse({repoRoot, courseId, scanFiles, treeRoot, only, extract = extractPages}) {
  const covDir = path.join(repoRoot, 'ingest', courseId, 'coverage');
  const topicDir = path.join(repoRoot, 'src', 'content', courseId, 'topics');
  const topics = [], findings = [], inventory = [];
  const textCache = new Map();
  const pagesOf = f => {
    if (f.scanned === false) throw new Error(f.notReal || 'not a scannable format');
    if (!textCache.has(f.sha256)) textCache.set(f.sha256, extract(path.join(treeRoot, f.rel), f.ext));
    return textCache.get(f.sha256);
  };
  const ids = new Set(fs.existsSync(topicDir) ? fs.readdirSync(topicDir).filter(f => f.endsWith('.json')).map(f => f.replace(/\.json$/, '')) : []);
  const mapped = new Set(fs.existsSync(covDir) ? fs.readdirSync(covDir).filter(f => f.endsWith('.json')).map(f => f.replace(/\.json$/, '')) : []);
  for (const id of [...new Set([...ids, ...mapped])].sort((a, b) => a.localeCompare(b, 'en', {numeric: true}))) {
    if (only && id !== only) continue;
    const row = {course: courseId, topic: id, status: 'PASS', reason: '', pages_checked: 0, numbers_checked: 0, numbers_missing: 0, pages_without_text: 0, sources_missing: 0, sources_unreadable: 0};
    topics.push(row);
    if (!mapped.has(id)) { row.status = 'N/A'; row.reason = 'no source map in the repo for this topic, so its slides are checked only in the (course) row'; continue; }
    if (!ids.has(id)) { row.status = 'WARN'; row.reason = 'source map has no lesson file'; continue; }
    const map = JSON.parse(fs.readFileSync(path.join(covDir, id + '.json'), 'utf8'));
    const lesson = JSON.parse(fs.readFileSync(path.join(topicDir, id + '.json'), 'utf8'));
    const have = matcher(numbersIn(allStrings(lesson).join('\n')));
    row.name = lesson.name || lesson.title || '';
    const live = new Map();
    for (const p of map.pages || []) {
      const units = (p.units || []).filter(u => u.disposition !== 'admin' && u.disposition !== 'excluded');
      if (units.length) live.set(p.page, units);
    }
    const reasons = [];
    const parts = sourceParts(map);
    if (!Array.isArray(map.source.files) && !parts.some(pt => scanFiles.some(x => x.sha256 === pt.sha256))) {
      // The map describes a derived page set that no file in the tree has: checked at course level instead.
      row.status = 'N/A'; row.reason = 'source map covers a derived page set, not one of your files; see the (course) row';
      continue;
    }
    for (const part of parts) {
      const f = scanFiles.find(x => x.sha256 === part.sha256);
      if (!f) {
        row.sources_missing++;
        const same = part.file && scanFiles.find(x => path.basename(x.rel) === part.file);
        reasons.push(`source not found: ${part.file || part.sha256.slice(0, 12)}` + (same ? ` (a file with this name exists at ${same.rel} but its content differs)` : ''));
        continue;
      }
      let pages;
      try { pages = pagesOf(f); } catch (e) {
        row.sources_unreadable++;
        const why = !f.scanned ? `${path.basename(f.rel)} is a ${f.ext} file; export it to PDF to check it` : String(e.message).split('\n')[0].slice(0, 120);
        reasons.push(why);
        findings.push({course: courseId, topic: id, source_file: path.basename(f.rel), locator: '', kind: 'file not checked', source_text: why, lesson_blocks: ''});
        continue;
      }
      part.pages.forEach((srcPage, i) => {
        const deckPage = part.first + i;
        const text = pages[f.ext === '.docx' ? 0 : srcPage - 1];
        const inv = {course: courseId, topic: id, deck_page: deckPage, source_file: path.basename(f.rel), source_page: srcPage,
          text_layer: text !== undefined && text.replace(/\s/g, '').length >= 20 ? 'yes' : 'no', numbers: 0, numbers_missing: 0, counted: live.has(deckPage) ? 'yes' : 'no'};
        if (text === undefined) { reasons.push(`${path.basename(f.rel)} has no page ${srcPage}`); row.status = 'FAIL'; inventory.push(inv); return; }
        const nums = numbersIn(text);
        inv.numbers = nums.size;
        if (live.has(deckPage)) {
          row.pages_checked++; row.numbers_checked += nums.size;
          if (inv.text_layer === 'no') { row.pages_without_text++; findings.push({course: courseId, topic: id, source_file: inv.source_file, locator: `page ${srcPage}`, kind: 'page has no text layer (needs OCR)', source_text: '', lesson_blocks: [...new Set(live.get(deckPage).flatMap(u => u.targets || []))].join(' ')}); }
          for (const n of nums) if (!have(n)) {
            row.numbers_missing++; inv.numbers_missing++;
            const line = text.split('\n').find(l => numbersIn(l).has(n)) || '';
            findings.push({course: courseId, topic: id, source_file: inv.source_file, locator: `page ${srcPage}`, kind: 'number not in lesson', source_text: `${n} :: ${line.trim().slice(0, 160)}`, lesson_blocks: [...new Set(live.get(deckPage).flatMap(u => u.targets || []))].join(' ')});
          }
        }
        inventory.push(inv);
      });
    }
    if (row.sources_missing) row.status = 'FAIL';
    else if (row.status !== 'FAIL') {
      const j = judge(row);
      row.status = row.sources_unreadable ? 'WARN' : j.status;
      reasons.push(...j.parts);
    }
    row.reason = reasons.join('; ');
  }
  courseLevel({repoRoot, courseId, scanFiles, treeRoot, pagesOf, topics, findings, inventory, ids, topicDir, only});
  return {topics, findings, inventory};
}

// Every number on every page of every source file, looked up in all lesson text of the course.
function courseLevel({repoRoot, courseId, scanFiles, pagesOf, topics, findings, inventory, ids, topicDir, only}) {
  if (only) return;
  const where = new Map();                       // number -> topic ids that contain it
  const add = (id, text) => { for (const n of numbersIn(text)) { if (!where.has(n)) where.set(n, new Set()); where.get(n).add(id); } };
  for (const id of ids) add(id, allStrings(JSON.parse(fs.readFileSync(path.join(topicDir, id + '.json'), 'utf8'))).join('\n'));
  const ex = path.join(repoRoot, 'src', `course-exercises-${courseId}.json`);
  if (fs.existsSync(ex)) add('exercises', allStrings(JSON.parse(fs.readFileSync(ex, 'utf8'))).join('\n'));
  const row = {course: courseId, topic: '(course)', name: 'all source files against all lessons', status: 'PASS', reason: '', pages_checked: 0, numbers_checked: 0, numbers_missing: 0, pages_without_text: 0, sources_missing: 0, sources_unreadable: 0};
  const skip = new Set(['reference', 'paper']);   // papers and external books are not course slides
  const present = matcher(where.keys());
  for (const f of scanFiles) {
    if (!f.scanned || f.duplicateOf || f.companionOf || skip.has(f.kind)) continue;
    let pages;
    try { pages = pagesOf(f); } catch (e) { findings.push({course: courseId, topic: '(course)', source_file: path.basename(f.rel), locator: '', kind: 'file could not be read', source_text: String(e.message).slice(0, 160), lesson_blocks: ''}); row.status = 'WARN'; continue; }
    pages.forEach((text, i) => {
      const hasText = text.replace(/\s/g, '').length >= 20;
      const nums = numbersIn(text);
      let miss = 0;
      row.pages_checked++; row.numbers_checked += nums.size;
      if (!hasText) { row.pages_without_text++; findings.push({course: courseId, topic: '(course)', source_file: path.basename(f.rel), locator: `page ${i + 1}`, kind: 'page has no text layer (needs OCR)', source_text: '', lesson_blocks: ''}); }
      for (const n of nums) if (!present(n)) {
        miss++; row.numbers_missing++;
        const line = text.split('\n').find(l => numbersIn(l).has(n)) || '';
        findings.push({course: courseId, topic: '(course)', source_file: path.basename(f.rel), locator: `page ${i + 1}`, kind: 'number not in any lesson', source_text: `${n} :: ${line.trim().slice(0, 160)}`, lesson_blocks: ''});
      }
      inventory.push({course: courseId, topic: '(course)', deck_page: '', source_file: path.basename(f.rel), source_page: i + 1, text_layer: hasText ? 'yes' : 'no', numbers: nums.size, numbers_missing: miss, counted: 'yes'});
    });
  }
  { const j = judge(row); row.status = row.status === 'WARN' ? 'WARN' : j.status; row.reason = j.parts.join('; '); }
  topics.push(row);
}

export const TOPIC_COLS = ['course', 'topic', 'name', 'status', 'reason', 'pages_checked', 'numbers_checked', 'numbers_missing', 'pages_without_text', 'sources_missing', 'sources_unreadable'];
export const FINDING_COLS = ['course', 'topic', 'source_file', 'locator', 'kind', 'source_text', 'lesson_blocks'];
export const INVENTORY_COLS = ['course', 'topic', 'deck_page', 'source_file', 'source_page', 'text_layer', 'numbers', 'numbers_missing', 'counted'];
