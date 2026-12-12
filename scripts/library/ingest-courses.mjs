#!/usr/bin/env node
// Offline batch preparation of editable course staging files, never a publish/apply step.
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {parseArgs} from 'node:util';
import {loadAliases,scan,readManifests} from './scan.mjs';
import {createPrivateReport,privateOutputRoot,writePrivateFile} from './private-report.mjs';
import {sourceDraft} from './source-draft.mjs';
import {buildWorkbook} from './source-workbook.mjs';
const repo=fileURLToPath(new URL('../../',import.meta.url));
const read=p=>JSON.parse(fs.readFileSync(p,'utf8'));
const json=(p,v)=>writePrivateFile(p,JSON.stringify(v,null,1)+'\n');
const mkdir=p=>{fs.mkdirSync(p,{mode:0o700});return p};
const safeId=/^[a-zA-Z0-9][a-zA-Z0-9_-]*$/;
function external(p){
 for(let q=path.resolve(p);;q=path.dirname(q)){
  if(fs.existsSync(path.join(q,'.git'))||['HEAD','objects'].every(n=>fs.existsSync(path.join(q,n))))throw new Error('Output and store must be outside Git checkouts');
  if(path.dirname(q)===q)break;
 }
}
try {
 process.umask(0o077);
 const {values,positionals}=parseArgs({allowPositionals:true,options:{sources:{type:'string'},out:{type:'string'},'source-only':{type:'boolean'},aliases:{type:'string'},help:{type:'boolean',short:'h'}}});
 if(values.help){console.log('Usage: node scripts/library/ingest-courses.mjs --sources COURSE_ROOT --out PRIVATE_RUNS COURSE_ID [COURSE_ID ...]');process.exit(0);}
 if(!values.sources||!values.out||!positionals.length)throw Error('Pass --sources, --out and one or more course IDs');
 const ids=[...new Set(positionals)],source=fs.realpathSync(values.sources);
 const {courses}=read(path.join(repo,'src/content/courses.json'));
 const aliases=loadAliases(values.aliases??path.join(repo,'scripts/library/aliases.json'),courses),manifests=readManifests(repo);
 if(aliases.errors.length)throw Error(aliases.errors.join('\n'));
 for(const course of ids)if(!safeId.test(course)||course==='workbook'||!Object.hasOwn(aliases.courses,course))throw Error('Unknown course ID: '+course);
 external(values.out);
 privateOutputRoot(values.out,repo,source,{create:false});
 const scanned=scan(source,aliases,manifests,{allowUnassigned:true,workbookMembership:true});
 if(scanned.errors.length)throw new Error(scanned.errors.join('\n'));
 const out=createPrivateReport(values.out,repo,source), summary=[];
 for(const course of ids)summary.push(sourceDraft({dest:mkdir(path.join(out,course)),source,course,files:scanned.files.filter(f=>f.course===course),pins:manifests[course]??[]}));
 const result={stage:'source-draft-only',summary,unassigned:scanned.files.filter(f=>!f.course).map(f=>f.quarantine?`${f.rel} [${f.quarantine}]`:f.rel)};
 json(path.join(out,'extraction.json'),result);
 result.workbook=buildWorkbook({repo,batch:out,out:path.join(out,'workbook'),courses:ids,sourceRoot:source,unassigned:result.unassigned});
 json(path.join(out,'run.json'),result);
 console.log(JSON.stringify({out,summary,workbook:result.workbook},null,1));
 if(summary.some(c=>(!c.verifiedCoursePages&&!c.unverifiedCandidatePages)||c.warnings))process.exitCode=1;
}catch(e){console.error(e.message);process.exitCode=2;}
