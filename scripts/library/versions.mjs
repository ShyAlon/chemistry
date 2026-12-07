// Version compare: files of one course that look like two versions of the same deck
// (same name apart from a year tag such as תשפו / תשפז / 2025, "v2", "copy", "(1)").
// Differences are reported as warnings only; versions changing is normal.
import path from 'node:path';
import {extractPages, numbersIn, toCsv} from './check.mjs';

export const VERSION_COLS = ['course', 'family', 'older_file', 'newer_file', 'older_pages', 'newer_pages', 'numbers_only_in_older', 'numbers_only_in_newer', 'pages_changed', 'status', 'note'];

const YEAR = /תש[א-ת]{1,2}["'׳״]?[א-ת]?|\b(?:19|20)\d\d(?:[-/](?:\d\d|\d{4}))?\b/g;
const TAGS = /\b(?:v|ver|version)\s*\d+\b|\bcopy\b|\bfinal\b|\bnew\b|\bupdated?\b|העתק|עדכון|מעודכן|\(\s*\d+\s*\)/gi;
export function familyKey(rel) {
  const base = path.basename(rel, path.extname(rel));
  return base.replace(YEAR, ' ').replace(TAGS, ' ').replace(/[\s_\-.,()]+/g, ' ').trim().toLowerCase();
}
const hebYear = s => { const m = String(s).match(/תש([א-ת]{1,2})/); return m ? m[1] : null; };

// Group scanned, non-duplicate, non-companion files by course and family; keep families with 2+ distinct contents.
export function versionFamilies(files) {
  const g = new Map();
  for (const f of files) {
    if (!f.scanned || f.duplicateOf || f.companionOf || !f.course) continue;
    const key = f.course + '|' + path.dirname(f.rel) + '|' + f.ext + '|' + familyKey(f.rel);
    if (!g.has(key)) g.set(key, []);
    g.get(key).push(f);
  }
  return [...g.values()].filter(l => l.length > 1 && new Set(l.map(f => f.sha256)).size > 1 && familyKey(l[0].rel).length >= 3);
}

// Older first: by the Hebrew year tag when both have one, otherwise by the 4-digit year, otherwise by name.
export function orderVersions(list) {
  const rank = f => { const h = hebYear(f.rel); if (h) return [0, h.length, h]; const y = f.rel.match(/\b(?:19|20)\d\d\b/); return [1, 0, y ? y[0] : '']; };
  return [...list].sort((a, b) => { const x = rank(a), y = rank(b); return x[0] - y[0] || x[1] - y[1] || (x[2] < y[2] ? -1 : x[2] > y[2] ? 1 : 0) || a.rel.localeCompare(b.rel); });
}

export function comparePair(older, newer, extract) {
  const po = extract(older.abs), pn = extract(newer.abs);
  const no = po.map(t => numbersIn(t, {source: true})), nn = pn.map(t => numbersIn(t, {source: true}));
  const uo = new Set(no.flatMap(s => [...s])), un = new Set(nn.flatMap(s => [...s]));
  const onlyOld = [...uo].filter(n => !un.has(n)), onlyNew = [...un].filter(n => !uo.has(n));
  const norm = t => t.replace(/\s+/g, ' ').trim();
  const changed = [];
  for (let i = 0; i < Math.max(po.length, pn.length); i++) if (norm(po[i] || '') !== norm(pn[i] || '')) changed.push(i + 1);
  return {olderPages: po.length, newerPages: pn.length, onlyOld, onlyNew, changed};
}

export function compareVersions({files, root, extract = extractPages}) {
  const rows = [];
  for (const fam of versionFamilies(files)) {
    const list = orderVersions(fam).map(f => ({...f, abs: path.join(root, f.rel)}));
    for (let i = 0; i + 1 < list.length; i++) {
      const a = list[i], b = list[i + 1];
      const row = {course: a.course, family: familyKey(a.rel), older_file: a.rel, newer_file: b.rel, older_pages: '', newer_pages: '', numbers_only_in_older: '', numbers_only_in_newer: '', pages_changed: '', status: 'WARN', note: ''};
      try {
        const r = comparePair(a, b, extract);
        Object.assign(row, {older_pages: r.olderPages, newer_pages: r.newerPages, numbers_only_in_older: r.onlyOld.slice(0, 40).join(' '), numbers_only_in_newer: r.onlyNew.slice(0, 40).join(' '), pages_changed: r.changed.length ? r.changed.slice(0, 60).join(' ') : ''});
        row.note = r.changed.length ? `${r.changed.length} of ${Math.max(r.olderPages, r.newerPages)} pages differ; the newer file is the one to check against the lessons` : 'same text on every page';
        row.status = r.changed.length ? 'WARN' : 'OK';
      } catch (e) { row.note = 'could not compare: ' + e.message.split('\n')[0]; }
      rows.push(row);
    }
  }
  return rows;
}
export const versionsCsv = rows => toCsv(VERSION_COLS, rows);

export function versionsText(rows) {
  if (!rows.length) return 'No two versions of the same file found.';
  return rows.map(r => `${r.course}: ${r.older_file} -> ${r.newer_file}: ${r.note}` + (r.numbers_only_in_newer ? `; new numbers: ${r.numbers_only_in_newer.split(' ').slice(0, 8).join(' ')}` : '')).join('\n');
}
