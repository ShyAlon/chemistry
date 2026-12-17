import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import catalogue from '#catalogue';

const topic = id => catalogue.courses.find(c => c.id === 'solid-state').topics.find(t => t.id === id);
const map = id => JSON.parse(fs.readFileSync(new URL(`../ingest/solid-state/coverage/${id}.json`, import.meta.url)));
const unit = (id, page) => map(id).pages.find(p => p.page === page).units.find(u => u.id === `p${page}.u1`);

test('SS2 restores the four TA_2 NaCl/MgO rows and keeps measured values outside the table', () => {
  const theory = topic('SS2').content.theory;
  const i = theory.findIndex(p => p.id === 'SS2-ta2-melting-table');
  const table = theory[i].table;
  assert.deepEqual(table.columns.map(c => c.label), ['תכונה', 'NaCl', 'MgO']);
  assert.deepEqual(table.rows.map(row => row.slice(1).map(c => typeof c === 'object' ? c.text : c)), [
   ['+1, −1', '+2, −2'], ['1', '4'], ['≈ 283 pm', '≈ 212 pm'], ['נמוכה יותר', 'גבוהה יותר'],
  ]);
  assert.deepEqual(table.rows[2].slice(1).map(c => c.note), ['(102+181) pm', '(72+140) pm']);
  assert.match(theory[i + 1].text, /2852 °C.*801 °C/);
  assert.ok(unit('SS2', 27).targets.includes('theory:SS2-ta2-melting-table'));
  assert.ok(!unit('SS2', 28).targets.includes('theory:SS2-ta2-melting-table'));
 });

test('SS4 restores only the three TA_2 rows; the unverified TA_3 unit keeps its original targets', () => {
  const theory = topic('SS4').content.theory;
  const i = theory.findIndex(p => p.id === 'SS4-ta2-intermolecular-table');
  const table = theory[i].table;
  assert.deepEqual(table.rows.map(([force, mechanism, examples]) => [force, examples]), [
   ['כוחות פיזור לונדון', 'CH₄, I₂'], ['דיפול–דיפול', 'HCl'], ['קשר מימן', 'H₂O, HF'],
  ]);
  assert.match(theory[i + 1].text, /קוטביות ולא־קוטביות/);
  assert.ok(unit('SS4', 19).targets.includes('theory:SS4-ta2-intermolecular-table'));
  assert.deepEqual(unit('SS4', 38).targets, ['theory:SS4-t10', 'theory:SS4-t11', 'theory:SS4-t12', 'theory:SS4-t13']);
 });
