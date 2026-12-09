// Shared checker for student-facing text that refers to the course, its materials, lectures, slides or locators.
// Used by scripts/check-course-refs.mjs (repo scan) and by scripts/import-course.mjs (staged content).
// Two tiers: "definite" is wording that must not appear; "review" is wording that may be legitimate and needs a look.
// Read-only: nothing here writes to the repo.
import fs from 'node:fs';
import path from 'node:path';

const HEB_PREFIX = '(?:[הבמלשכו]|וה|שה|מה)?';
const B = '(?<![א-ת])';
const E = '(?![א-ת])';
export const RULES = [
  {id: 'course-hebrew', tier: 'definite', re: new RegExp(B + HEB_PREFIX + 'קורס(?:ים)?' + E + '|' + B + 'חומרי?\\s+ה?קורס' + E, 'u')},
  {id: 'lecture-hebrew', tier: 'definite', re: new RegExp(B + HEB_PREFIX + 'הרצא(?:ה|ות|ת)' + E, 'u')},
  {id: 'slide-hebrew', tier: 'definite', re: new RegExp(B + '[הבמו]?(?:שקף|שקפים|שקפי|מצגת|מצגות)' + E, 'u')},
  {id: 'locator-hebrew', tier: 'definite', re: /(?:עמ׳|עמוד|שקף|שקפים|שקפי)\s*\d/u},
  {id: 'course-english', tier: 'definite', re: /\bcourse\b|\bsyllabus\b/i},
  {id: 'lecture-english', tier: 'definite', re: /\blectures?\b|\bslides?\b|\brecitations?\b/i},
  {id: 'locator-english', tier: 'definite', re: /\b(?:page|pages|pp?\.)\s*\d/i},
  {id: 'recitation-hebrew', tier: 'review', re: new RegExp(B + '[הבמ]?תרגול(?:ים)?' + E, 'u')},
  {id: 'teacher-hebrew', tier: 'review', re: new RegExp(B + '[הבמל]?(?:מרצה|פרופסור|דוקטור)' + E, 'u')},
  {id: 'materials-hebrew', tier: 'review', re: /חומרי\s+(?:הלימוד|העזר)|חומר\s+הלימוד/u},
];
// Phrases that contain a matching root but are ordinary words. Removed before matching.
export const ALLOW = ['אומדן קורס גס', 'לשקף', 'משקף', 'משקפת', 'משקפים'];

const cleanAllowed = s => ALLOW.reduce((t, a) => t.split(a).join(' '.repeat(a.length)), s);

export function scanText(text) {
  const t = cleanAllowed(String(text));
  const hits = [];
  for (const r of RULES) {
    const m = r.re.exec(t);
    if (m) hits.push({rule: r.id, tier: r.tier, match: m[0], excerpt: String(text).slice(Math.max(0, m.index - 30), m.index + m[0].length + 30).replace(/\s+/g, ' ')});
  }
  return hits;
}

const SKIP_KEYS = new Set(['provenance', 'id', 'topic', 'course']);
export function* walkStrings(o, p = '') {
  if (typeof o === 'string') yield [p, o];
  else if (Array.isArray(o)) for (let i = 0; i < o.length; i++) yield* walkStrings(o[i], p + '[' + i + ']');
  else if (o && typeof o === 'object') for (const [k, v] of Object.entries(o)) { if (!p && SKIP_KEYS.has(k)) continue; yield* walkStrings(v, p + '.' + k); }
}

export function scanDoc(doc, file) {
  const out = [];
  for (const [p, s] of walkStrings(doc)) for (const h of scanText(s)) out.push({file, path: p, ...h});
  return out;
}

// In code, English words are identifiers and imports, and a bare "course" or "courses" in Hebrew is app navigation.
// Page locators here cite the pages of the actual research papers, which students use, not the course.
export const FILE_ALLOW = {'src/paper-discussions.js': ['locator-hebrew']};
const codeRelevant = (h, file) => !(FILE_ALLOW[file] || []).includes(h.rule) && !h.rule.endsWith('-english') && !/^(?:[הבמלשכו]|וה|שה|מה)?קורסים$/u.test(h.match) && h.match !== 'קורס';

// Code files: only string and JSX text on non-comment lines.
export function scanCode(src, file) {
  const out = [];
  let inBlock = false;
  src.split('\n').forEach((line, i) => {
    let l = line;
    if (inBlock) { const e = l.indexOf('*/'); if (e < 0) return; l = l.slice(e + 2); inBlock = false; }
    l = l.replace(/\/\*.*?\*\//g, ' ');
    const b = l.indexOf('/*'); if (b >= 0) { inBlock = true; l = l.slice(0, b); }
    const c = l.search(/(^|\s)\/\/(?!\/)/); if (c >= 0) l = l.slice(0, c);
    for (const h of scanText(l)) if (codeRelevant(h, file)) out.push({file, path: ':' + (i + 1), ...h});
  });
  return out;
}

const readJson = f => JSON.parse(fs.readFileSync(f, 'utf8'));
export function scanRepo(root) {
  const out = [];
  const content = path.join(root, 'src', 'content');
  for (const c of fs.existsSync(content) ? fs.readdirSync(content).sort() : []) {
    const dir = path.join(content, c, 'topics');
    if (!fs.existsSync(dir)) continue;
    for (const f of fs.readdirSync(dir).filter(x => x.endsWith('.json')).sort())
      for (const h of scanDoc(readJson(path.join(dir, f)), 'src/content/' + c + '/topics/' + f)) out.push({course: c, ...h});
  }
  const src = path.join(root, 'src');
  for (const f of fs.readdirSync(src).sort()) {
    if (/^course-exercises-.*\.json$/.test(f)) for (const h of scanDoc(readJson(path.join(src, f)), 'src/' + f)) out.push({course: f.slice(17, -5) + ' (exercises)', ...h});
    else if (/\.(jsx?|mjs)$/.test(f)) for (const h of scanCode(fs.readFileSync(path.join(src, f), 'utf8'), 'src/' + f)) out.push({course: 'app code', ...h});
  }
  return out;
}

export function summarize(hits) {
  const by = {};
  for (const h of hits) { const c = by[h.course || 'staged'] ||= {definite: 0, review: 0}; c[h.tier]++; }
  return by;
}
