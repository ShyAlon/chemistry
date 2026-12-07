#!/usr/bin/env node
// Course-materials library. Step 1: `plan` shows how a folder tree is read.
// Usage: node scripts/library/run-all.mjs plan ROOT [--aliases FILE] [--allow-unassigned]
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {loadAliases, scan, readManifests, planText} from './scan.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(here, '..', '..');
const args = process.argv.slice(2);
const val = n => { const i = args.indexOf('--' + n); return i < 0 ? undefined : args[i + 1]; };
const [cmd, root] = args;
if (cmd !== 'plan' || !root) { console.error('usage: run-all.mjs plan ROOT [--aliases FILE] [--allow-unassigned]'); process.exit(2); }
const al = loadAliases(val('aliases') || path.join(here, 'aliases.json'));
const r = scan(path.resolve(root), al, readManifests(repoRoot), {allowUnassigned: args.includes('--allow-unassigned')});
console.log(planText(r));
process.exit(r.errors.length ? 1 : 0);
