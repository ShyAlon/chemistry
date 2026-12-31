#!/usr/bin/env node
// Runs the same release build `npm run build` runs, one timed step at a time, so every CI
// run and every local build prints where its minutes go. The chain is read from
// package.json's build script and split on its `&&` separators: the commands, their order
// and their environment are exactly the ones npm would run, and package.json itself is not
// edited (its hash is bound by the content reviews). A failing step stops the chain with
// its own exit code, as the inline chain did.
//   node scripts/build-timed.mjs            run the chain, timing each step
//   node scripts/build-timed.mjs --list     print the steps without running them
import {spawnSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const pkg=JSON.parse(readFileSync(path.join(root,'package.json'),'utf8'));
const chain=pkg.scripts?.build;
if(typeof chain!=='string'||!chain.trim())throw Error('package.json has no build script to follow');

// `npm run build` is a flat && chain of commands. Splitting it and running each segment in
// its own bash keeps every segment's env prefix and its own exit code, in order.
const commands=chain.split(' && ').map(s=>s.trim()).filter(Boolean);
const label=(cmd)=>{
 const named=/npm run ([\w:-]+)/u.exec(cmd);
 if(named)return named[1];
 return cmd.replace(/^\w+=\S+ /u,'').trim();
};
// Two segments can run the same script against a different DIST_DIR; keep those distinct.
const steps=commands.map(cmd=>{const id=label(cmd);const dir=/DIST_DIR=(\S+)/u.exec(cmd)?.[1];return {id:dir?id+'@'+dir:id,cmd};});

if(process.argv.includes('--list')){
 for(const s of steps)console.log(s.id.padEnd(24)+s.cmd);
 process.exit(0);
}

const started=Date.now();
const results=[];
for(const s of steps){
 const t0=Date.now();
 // npm puts node_modules/.bin on PATH for a script; running the same commands through bash
 // directly does not, so give every step the PATH npm would have given it.
 const bin=path.join(root,'node_modules','.bin');
 const env={...process.env,PATH:bin+path.delimiter+(process.env.PATH??'')};
 const r=spawnSync('bash',['-c',s.cmd],{cwd:root,env,stdio:'inherit'});
 const sec=Math.round((Date.now()-t0)/1000);
 results.push({id:s.id,code:r.status??1,sec});
 console.log(`\n[build] ${(r.status===0?'ok   ':'FAIL ')+s.id.padEnd(24)}${String(sec).padStart(4)}s`);
 if(r.status!==0)break;
}
const total=Math.round((Date.now()-started)/1000);
const failed=results.filter(r=>r.code!==0);
console.log('\n[build] step timings, slowest first:');
for(const r of [...results].sort((a,b)=>b.sec-a.sec))console.log(`[build]   ${r.id.padEnd(24)}${String(r.sec).padStart(4)}s${r.code===0?'':' (failed)'}`);
console.log(`[build] ${failed.length?'failed at '+failed[0].id:'all '+results.length+' steps passed'} in ${total}s`);
process.exit(failed.length?failed[0].code:0);
