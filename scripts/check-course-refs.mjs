#!/usr/bin/env node
// Report-only scan for student-facing text that refers to the course, its materials, lectures, slides or locators.
//   node scripts/check-course-refs.mjs                 per-course counts and a few examples
//   node scripts/check-course-refs.mjs --list          every hit, one per line
//   node scripts/check-course-refs.mjs --course nano   one course only
//   node scripts/check-course-refs.mjs --json          machine-readable
//   node scripts/check-course-refs.mjs --strict        exit 1 when any "definite" hit exists (off by default)
// Reads the repo, writes nothing.
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {scanRepo, summarize} from './course-refs.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const val = n => { const i = args.indexOf('--' + n); return i < 0 ? null : args[i + 1]; };
let hits = scanRepo(root);
if (val('course')) hits = hits.filter(h => h.course === val('course') || h.course.startsWith(val('course') + ' '));
const sum = summarize(hits);
if (args.includes('--json')) console.log(JSON.stringify({summary: sum, hits}, null, 1));
else {
  console.log('course references in student-facing text (definite / review):');
  for (const [c, n] of Object.entries(sum).sort()) console.log('  ' + c.padEnd(32) + String(n.definite).padStart(5) + ' /' + String(n.review).padStart(5));
  const total = hits.filter(h => h.tier === 'definite').length;
  console.log('  total definite: ' + total + ', review: ' + (hits.length - total));
  const shown = args.includes('--list') ? hits : hits.filter(h => h.tier === 'definite').slice(0, 5);
  for (const h of shown) console.log((args.includes('--list') ? '' : 'e.g. ') + h.tier + ' ' + h.rule + ' ' + h.file + h.path + ' | ' + h.excerpt);
}
process.exitCode = args.includes('--strict') && hits.some(h => h.tier === 'definite') ? 1 : 0;
