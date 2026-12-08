import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {pagesNeedingImages, exportPageImages, imageIndex} from '../scripts/library/images.mjs';

test('which pages get a picture: all homework and exam pages, weak recitation pages only', () => {
  const long = 'x'.repeat(300);
  assert.deepEqual(pagesNeedingImages({file: 'a.pdf', kind: 'homework', pages: [long, long], ocr: []}).map(p => p.page), [1, 2]);
  assert.deepEqual(pagesNeedingImages({file: 'a.pdf', kind: 'exam', pages: [long], ocr: []}).map(p => p.page), [1]);
  const rec = pagesNeedingImages({file: 'r.pdf', kind: 'recitation', pages: [long, '  \u202b 1 \u202c ', long, long], ocr: [3]});
  assert.deepEqual(rec.map(p => [p.page, p.why]), [[2, 'almost no text'], [4, 'text read by OCR']]);
  assert.deepEqual(pagesNeedingImages({file: 'w.docx', kind: 'homework', pages: ['q'], ocr: []}), []);
});

test('export renders each chosen page small and grey, names are stable and safe', () => {
  const out = fs.mkdtempSync(path.join(os.tmpdir(), 'img-'));
  const calls = [];
  const run = (bin, args) => { calls.push([bin, args]); fs.writeFileSync(args[args.length - 1] + '.png', 'png'); };
  const texts = [{course: 'c1', file: 'x/תרגיל בית 1.pdf', abs: '/tree/x/hw1.pdf', kind: 'homework', pages: ['a', 'b'], ocr: []},
    {course: 'c1', file: 'y/תרגיל בית 1.pdf', abs: '/tree/y/hw1.pdf', kind: 'homework', pages: ['a'], ocr: []},
    {course: 'c1', file: 'z/deck.pdf', abs: '/tree/z/deck.pdf', kind: 'recitation', pages: ['x'.repeat(500)], ocr: []}];
  const {images, failed} = exportPageImages({texts, outDir: out, run});
  assert.equal(failed.length, 0);
  assert.equal(images.length, 3);
  assert.equal(new Set(images.map(i => i.file)).size, 3);
  assert.ok(images.every(i => /^images\/c1\/[^/]+-p\d\d\.png$/.test(i.file)));
  assert.ok(calls.every(([bin, a]) => bin === 'pdftoppm' && a.includes('-gray') && a.includes('1000')));
  assert.match(imageIndex(images), /^image\tsource file\tpage\twhy\n/);
  fs.rmSync(out, {recursive: true});
});

test('a failed page is reported, a missing pdftoppm stops with a clear message', () => {
  const out = fs.mkdtempSync(path.join(os.tmpdir(), 'img-'));
  const t = [{course: 'c', file: 'a.pdf', abs: '/a.pdf', kind: 'homework', pages: ['a'], ocr: []}];
  const bad = () => { throw Object.assign(new Error('boom'), {status: 1}); };
  assert.deepEqual(exportPageImages({texts: t, outDir: out, run: bad}).failed, ['a.pdf page 1']);
  const none = () => { throw Object.assign(new Error('x'), {code: 'ENOENT'}); };
  assert.throws(() => exportPageImages({texts: t, outDir: out, run: none}), /brew install poppler/);
  fs.rmSync(out, {recursive: true});
});

test('size budget: homework and exam pages first, weak recitation pages dropped when full', () => {
  const out = fs.mkdtempSync(path.join(os.tmpdir(), 'img-'));
  const run = (bin, args) => fs.writeFileSync(args[args.length - 1] + '.png', 'x'.repeat(100));
  const texts = [{course: 'c', file: 'a-deck.pdf', abs: '/d', kind: 'recitation', pages: ['', '', ''], ocr: []},
    {course: 'c', file: 'z-hw.pdf', abs: '/h', kind: 'homework', pages: ['q', 'q'], ocr: []}];
  const r = exportPageImages({texts, outDir: out, budgetBytes: 250, run});
  assert.deepEqual(r.images.map(i => i.source + i.page), ['z-hw.pdf1', 'z-hw.pdf2', 'a-deck.pdf1']);
  assert.equal(r.skipped, 2);
  fs.rmSync(out, {recursive: true});
});
