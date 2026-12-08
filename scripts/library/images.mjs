// Page images for exercise pages whose text cannot be trusted: every page of a homework or exam
// file, and recitation pages with almost no text or read only by OCR. Pictures are shrunk
// (1000 px wide, grey) so a whole course stays small. Nothing is written into the repo.
import fs from 'node:fs';
import path from 'node:path';
import {execFileSync} from 'node:child_process';

export const IMAGE_WIDTH = 1000;
export const LITTLE_TEXT = 120;
const INVISIBLE = /[\s\u200e\u200f\u202a-\u202e_\-.]/g;

export function pagesNeedingImages(t) {
  if (path.extname(t.file).toLowerCase() !== '.pdf') return [];
  const out = [];
  t.pages.forEach((pg, i) => {
    const why = t.kind === 'homework' || t.kind === 'exam' ? 'homework or exam page'
      : t.ocr.includes(i) ? 'text read by OCR'
      : String(pg).replace(INVISIBLE, '').length < LITTLE_TEXT ? 'almost no text' : '';
    if (why) out.push({page: i + 1, why});
  });
  return out;
}

const safe = s => s.replace(/\.pdf$/i, '').replace(/[^\p{L}\p{N}._-]+/gu, '_').replace(/^_+|_+$/g, '').slice(0, 60) || 'file';

// texts: exercise files of all courses, each with its course id in `course`. Homework and exam pages
// are rendered first, then weak recitation pages, until the size budget is used.
// Returns {images: [{file, source, page, why, bytes}], failed: [..], skipped: n}. outDir is the exercise-text folder.
export function exportPageImages({texts, outDir, budgetBytes = 60 * 1048576, run = execFileSync}) {
  const images = [], failed = [], used = new Map();
  const jobs = [];
  for (const t of [...texts].sort((a, b) => (a.course + a.file).localeCompare(b.course + b.file, 'en', {numeric: true}))) {
    const pages = pagesNeedingImages(t);
    if (!pages.length) continue;
    let base = safe(path.basename(t.file));
    for (let n = 2; used.has(t.course + '/' + base); n++) base = safe(path.basename(t.file)) + '-' + n;
    used.set(t.course + '/' + base, true);
    for (const {page, why} of pages) jobs.push({t, base, page, why, first: why === 'homework or exam page' ? 0 : 1});
  }
  jobs.sort((a, b) => a.first - b.first);
  let total = 0, skipped = 0;
  for (const {t, base, page, why} of jobs) {
    if (total >= budgetBytes) { skipped++; continue; }
    const dir = path.join(outDir, 'images', t.course);
    fs.mkdirSync(dir, {recursive: true});
    const stem = path.join(dir, `${base}-p${String(page).padStart(2, '0')}`);
    try {
      run('pdftoppm', ['-f', String(page), '-l', String(page), '-scale-to-x', String(IMAGE_WIDTH), '-scale-to-y', '-1', '-gray', '-png', '-singlefile', t.abs, stem], {stdio: 'ignore'});
      const bytes = fs.statSync(stem + '.png').size;
      total += bytes;
      images.push({file: path.relative(outDir, stem + '.png'), source: path.basename(t.file), page, why, bytes});
    } catch (e) {
      if (e.code === 'ENOENT') throw new Error('pdftoppm is not installed. On a Mac: brew install poppler');
      failed.push(`${path.basename(t.file)} page ${page}`);
    }
  }
  return {images, failed, skipped};
}

export function imageIndex(images) {
  return ['image\tsource file\tpage\twhy', ...images.map(i => [i.file, i.source, i.page, i.why].join('\t'))].join('\n') + '\n';
}
