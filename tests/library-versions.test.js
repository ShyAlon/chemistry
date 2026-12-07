import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {loadAliases, scan} from '../scripts/library/scan.mjs';
import {familyKey, versionFamilies, orderVersions, compareVersions, versionsCsv} from '../scripts/library/versions.mjs';

const al = loadAliases(new URL('../scripts/library/aliases.json', import.meta.url).pathname);
function tree(files) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'ver-'));
  for (const [rel, body] of Object.entries(files)) { const p = path.join(root, rel); fs.mkdirSync(path.dirname(p), {recursive: true}); fs.writeFileSync(p, '%PDF-' + body); }
  return root;
}
const D = 'General Chemistry 2/Lectures/';
const root = tree({
  [D + 'Equilibrium תשפו.pdf']: 'old', [D + 'Equilibrium תשפז.pdf']: 'new', [D + 'Redox.pdf']: 'redox', [D + 'Kinetics 2025.pdf']: 'k1', [D + 'Kinetics 2026 (1).pdf']: 'k2', [D + 'Same תשפו.pdf']: 'same', [D + 'Same תשפז.pdf']: 'same'
});
const files = scan(root, al, {}).files;
const text = {'Equilibrium תשפו.pdf': ['Ka = 1.8e-5\npH 4.74', 'slide 2 text'], 'Equilibrium תשפז.pdf': ['Ka = 1.8e-5\npH 4.75', 'slide 2 text', 'new slide 3.14 value 6.02'], 'Kinetics 2025.pdf': ['k 0.25'], 'Kinetics 2026 (1).pdf': ['k 0.25']};
const extract = abs => text[path.basename(abs)] || ['x'];

test('family key ignores year tags and copy marks', () => {
  assert.equal(familyKey('a/Equilibrium תשפו.pdf'), familyKey('b/Equilibrium תשפז.pdf'));
  assert.equal(familyKey('Kinetics 2025.pdf'), familyKey('Kinetics 2026 (1).pdf'));
  assert.notEqual(familyKey('Redox.pdf'), familyKey('Kinetics.pdf'));
});
test('identical content is a duplicate, not a version pair; single files are skipped', () => {
  const fams = versionFamilies(files).map(f => f.map(x => path.basename(x.rel)).sort());
  assert.equal(fams.length, 2);
  assert.ok(!fams.some(f => f[0].startsWith('Same') || f[0].startsWith('Redox')));
});
test('older is first by Hebrew year, then by year', () => {
  const eq = versionFamilies(files).find(f => f[0].rel.includes('Equilibrium'));
  assert.deepEqual(orderVersions(eq.slice().reverse()).map(f => path.basename(f.rel)), ['Equilibrium תשפו.pdf', 'Equilibrium תשפז.pdf']);
});
test('pairs report changed pages and numbers, warnings only', () => {
  const rows = compareVersions({files, root, extract});
  const eq = rows.find(r => r.family === 'equilibrium');
  assert.equal(eq.status, 'WARN');
  assert.equal(eq.older_pages, 2); assert.equal(eq.newer_pages, 3);
  assert.equal(eq.pages_changed, '1 3');
  assert.match(eq.numbers_only_in_newer, /4\.75/); assert.match(eq.numbers_only_in_older, /4\.74/);
  assert.equal(rows.find(r => r.family === 'kinetics').status, 'OK');
  assert.ok(versionsCsv(rows).startsWith('\ufeff'));
});
test('an unreadable file gives a note, never a crash', () => {
  const rows = compareVersions({files, root, extract: () => { throw new Error('boom\nmore'); }});
  assert.ok(rows.every(r => r.status === 'WARN' && /could not compare: boom/.test(r.note)));
});
