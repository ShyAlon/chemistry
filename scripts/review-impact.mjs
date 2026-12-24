#!/usr/bin/env node
// Before committing: which recorded semantic reviews do my changes invalidate, and why?
//   node scripts/review-impact.mjs [--base origin/main]
// Changed files = committed diff against the base, plus staged, unstaged and untracked files.
// It maps each file to the review bindings (framework closure, topic assets and content, unit map) and then prints the
// checker's real current verdict per topic, so the prediction and the truth sit side by side.
import fs from 'node:fs';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import catalogue from '#catalogue';
import {checkAll,figureClosure,loadPolicy} from './check-coverage.mjs';
import {frameworkBinding,topicAssetDir,topicAssets} from './lib/review-bindings.mjs';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const bi=process.argv.indexOf('--base');const base=bi<0?'origin/main':process.argv[bi+1];
const git=(...a)=>execFileSync('git',a,{cwd:root,encoding:'utf8'});
const changed=new Set();
try{git('diff','--name-only',base+'...HEAD').split('\n').filter(Boolean).forEach(f=>changed.add(f))}catch(e){console.error('cannot diff against '+base+': '+e.message.split('\n')[0]);process.exit(2)}
git('diff','--name-only','HEAD').split('\n').filter(Boolean).forEach(f=>changed.add(f));
git('ls-files','--others','--exclude-standard').split('\n').filter(Boolean).forEach(f=>changed.add(f));
const policy=loadPolicy();
const reasons=new Map(); // "course/topic" -> reasons[]
const note=(k,r)=>{if(!reasons.has(k))reasons.set(k,[]);reasons.get(k).push(r)};
const reviewed=(course,topic)=>{const f=path.join(root,'ingest',course,'coverage',topic+'.json');if(!fs.existsSync(f))return false;try{return JSON.parse(fs.readFileSync(f,'utf8')).semanticReview?.status==='done'}catch{return false}};
const framework=frameworkBinding(policy,root,figureClosure);
const bound=new Set(framework.files);
const affectsFramework=[...changed].filter(f=>bound.has(f));
if(affectsFramework.length)note('framework/figures','figure framework inputs: '+affectsFramework.join(', '));
for(const c of catalogue.courses)for(const t of c.topics){
 if(!reviewed(c.id,t.id))continue;
 const k=c.id+'/'+t.id;
 const assets=new Set(topicAssets(c.id,t,root).files);
 // Also match removals, which cannot appear in the current file inventory.
 if(t.orbital?.file)assets.add('public/orbitals/'+t.orbital.file);
 const hit=[...changed].filter(f=>assets.has(f)||f.startsWith(topicAssetDir(c.id,t.id)));
 if(hit.length)note(k,'topic assets: '+hit.join(', '));
 if(changed.has(`src/content/${c.id}/topics/${t.id}.json`))note(k,'lesson content changed');
 if(changed.has(`ingest/${c.id}/sources.manifest.json`))note(k,'source manifest changed (only referenced pins apply)');
 if(changed.has(`ingest/${c.id}/coverage/${t.id}.json`))note(k,'unit map file changed (a review-only edit may keep the bindings)');
}
console.log('changed files vs '+base+': '+changed.size);
if(!reasons.size)console.log('predicted: no recorded review is invalidated by these files');
else{console.log('predicted review invalidations: '+reasons.size+' review record(s)');for(const [k,r] of [...reasons].sort())console.log('  '+k+': '+r.join('; '))}
const rows=checkAll({requireReview:false}).filter(r=>r.status==='fail');
console.log('Prediction is from the current file inventory and may omit removed framework inputs; the checker verdict below is the authority.');
console.log(rows.length?'checker now fails '+rows.length+' record(s):':'checker now: no failing review record');
for(const r of rows)console.log('  '+r.course+'/'+r.topic+': '+r.errors.join(' | '));
process.exit(rows.length?1:0);
