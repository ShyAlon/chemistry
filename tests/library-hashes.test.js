import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import {loadAliases, scan} from '../scripts/library/scan.mjs';
import {manifestsFromScan} from '../scripts/library/hashes.mjs';

const al = loadAliases(new URL('../scripts/library/aliases.json', import.meta.url).pathname);
const sha = s => crypto.createHash('sha256').update(s).digest('hex');
const root = fs.mkdtempSync(path.join(os.tmpdir(), 'hs-'));
const put = (rel, body) => { const p = path.join(root, rel); fs.mkdirSync(path.dirname(p), {recursive: true}); fs.writeFileSync(p, body); };
put('Nano/Intro.pdf', '%PDF-a'); put('Nano/copy of Intro.pdf', '%PDF-a'); put('Nano/Part 2.pdf', '%PDF-b'); put('Nano/sub/Part 2.pdf', '%PDF-c');
put('Nano/Cartoon Guide to Chemistry.pdf', '%PDF-g'); put('Nuclear/Fission.pptx', 'ppt');

test('manifest lists names and hashes only, in importer shape', () => {
  const r = scan(root, al, {});
  const m = manifestsFromScan(r.files, al.courses, ['nano', 'nuclear', 'solid-state']);
  assert.deepEqual(Object.keys(m).sort(), ['nano', 'nuclear']);
  const nano = m.nano.manifest;
  assert.equal(nano.version, 1); assert.equal(nano.course, 'nano');
  assert.deepEqual(Object.keys(nano.sources[0]).sort(), ['file', 'sha256']);
  assert.ok(nano.sources.some(s => s.sha256 === sha('%PDF-a')));
  assert.ok(!nano.sources.some(s => /cartoon/i.test(s.file)));
  assert.equal(nano.sources.filter(s => s.file === 'Part 2.pdf').length, 1);
  assert.ok(m.nano.warnings.some(w => /same content/.test(w)) && m.nano.warnings.some(w => /same file name/.test(w)));
  assert.equal(m.nuclear.manifest.sources[0].file, 'Fission.pptx');
});
