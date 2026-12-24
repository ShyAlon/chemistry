#!/usr/bin/env node
// Read-only provenance check. Using an independent worktree at the fixed
// cutover commit, reconstruct the entire migration in memory and compare it.
import fs from 'node:fs';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {loadTopicReviewMigration} from './check-coverage.mjs';
import {legacyReviewKey,topicAssets} from './lib/review-bindings.mjs';
const record=loadTopicReviewMigration(), [dir]=process.argv.slice(2);
if(!dir)throw new Error('Usage: node scripts/audit-topic-review-cutover.mjs /path/to/clean/cutover-worktree');
const base=fs.realpathSync(dir), here=fileURLToPath(new URL('..',import.meta.url));
const git=(...args)=>execFileSync('git',['-C',base,...args],{encoding:'utf8'}).trim();
if(git('rev-parse','HEAD')!==record.baselineCommit||git('status','--porcelain'))throw new Error('expected a clean worktree at '+record.baselineCommit);
const {checkAll}=await import(pathToFileURL(path.join(base,'scripts/check-coverage.mjs')));
const {default:catalogue}=await import(pathToFileURL(path.join(base,'scripts/content-store.mjs')));
const rows=checkAll({requireReview:true});
if(rows.some(r=>r.status==='fail'))throw new Error('cutover baseline fails its original release coverage checker');
const expected={};
for(const {course,topic,status} of rows){
 if(status!=='audited-reviewed')continue;
 const t=catalogue.courses.find(c=>c.id===course).topics.find(t=>t.id===topic);
 const {semanticReview}=JSON.parse(fs.readFileSync(path.join(base,'ingest',course,'coverage',topic+'.json'),'utf8'));
 const result=topicAssets(course,t,base);
 if(result.errors.length)throw new Error(course+'/'+topic+': '+result.errors.join('; '));
 expected[course+'/'+topic]={reviewSha256:legacyReviewKey(semanticReview),assetsSha256:result.hash};
}
const sorted=x=>Object.entries(x).sort(([a],[b])=>a.localeCompare(b));
if(JSON.stringify(sorted(expected))!==JSON.stringify(sorted(record.topics)))throw new Error('migration does not match the exact original attestations and asset bytes');
const fixed=new Set(sorted(expected).map(([key])=>key));
// New independent reviews can legitimately replace migrated ones. Do not rewrite
// the cutover table to add those topics or to make a later historical edit pass.
for(const row of rows.filter(r=>r.status==='audited-reviewed')){
 const found=path.join(here,'ingest',row.course,'coverage',row.topic+'.json');
 if(!fs.existsSync(found)||!fixed.has(row.course+'/'+row.topic))throw new Error('expected original topic map: '+row.course+'/'+row.topic);
}
console.log(`Cutover verified: ${Object.keys(expected).length} exact original review records and topic asset bindings.`);
