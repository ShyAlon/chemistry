#!/usr/bin/env node
// Read-only. Run on the exact independently reviewed source checkout. Supply
// the reviewer-reported Git tree ID, not a guessed HEAD or a stale report.
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {figureClosure,loadPolicy} from './check-coverage.mjs';
import {frameworkBinding} from './lib/review-bindings.mjs';
import {verifyFrameworkTree} from './lib/framework-tree-proof.mjs';
const base=fileURLToPath(new URL('..',import.meta.url));
const [sourceTree]=process.argv.slice(2);
if(!/^[a-f0-9]{40}$/.test(sourceTree||''))throw new Error('Usage: node scripts/create-framework-tree-proof.mjs <exact-reviewed-source-tree>');
const git=(...args)=>execFileSync('git',args,{cwd:base});
const binding=frameworkBinding(loadPolicy(),base,figureClosure);
if(binding.errors.length)throw new Error(binding.errors.join('; '));
const dirs=new Set(['']);
for(const f of binding.files){const p=f.split('/');for(let i=1;i<p.length;i++)dirs.add(p.slice(0,i).join('/'))}
const trees={};
for(const dir of [...dirs].sort()){
 const oid=dir?git('rev-parse',sourceTree+':'+dir).toString().trim():sourceTree;
 trees[oid]=git('cat-file','tree',oid).toString('base64');
}
const proof={schema:1,sourceTree,trees};
const error=verifyFrameworkTree(binding,sourceTree,proof);
if(error)throw new Error(error);
console.error('Verified framework inputs in reviewed tree: '+binding.files.length+'; framework digest '+binding.hash);
console.log(JSON.stringify(proof,null,1));
