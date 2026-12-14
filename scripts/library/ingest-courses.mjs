#!/usr/bin/env node
// Offline batch preparation of editable course staging files, never a publish/apply step.
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {parseArgs} from 'node:util';
import {loadAliases,scan,readManifests,norm} from './scan.mjs';
import {createPrivateReport,privateOutputRoot,writePrivateFile} from './private-report.mjs';
import {sourceDraft} from './source-draft.mjs';
import {BLOCKED_SOURCE} from '../import-lib.mjs';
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
 const {values,positionals}=parseArgs({allowPositionals:true,options:{sources:{type:'string'},out:{type:'string'},'source-only':{type:'boolean'},'exercise-review-queue':{type:'boolean'},aliases:{type:'string'},help:{type:'boolean',short:'h'}}});
 if(values.help){console.log('Usage: node scripts/library/ingest-courses.mjs --sources COURSE_ROOT --out PRIVATE_RUNS COURSE_ID [COURSE_ID ...] [--exercise-review-queue]');process.exit(0);}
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
 // Wide-net discovery: every walked file is accounted for. Discovery is by
 // extension and folder only; course membership stays manifest-hash-only.
 const suggest=rel=>{
  const dirs=rel.split('/').slice(0,-1).map(d=>new Set(norm(d).split(' ').filter(Boolean)));
  const hits=new Set();
  for(const [alias,cid] of aliases.folderMap){
   const at=[...new Set(alias.split(' ').filter(Boolean))];
   if(at.length&&dirs.some(dt=>at.every(t=>dt.has(t))))hits.add(cid);
  }
  return [...hits].sort();
 };
 const selectedSet=new Set(ids), routedNotSelected=new Map();
 const hidden=new Set();
 const addOther=(course,kind)=>{
  const d=routedNotSelected.get(course)??{course,files:0,manifestVerified:0,unverifiedCandidates:0,notVerified:0,excluded:0,duplicates:0,oversized:0,conflicts:0};
  d[kind]++;routedNotSelected.set(course,d);return d;
 };
 for(const f of scanned.files){
  const outside=[f.course,f.courseHint,f.quarantine?f.conflictingPrefix:null,...(f.manifestCourses??[])].filter(c=>c&&!selectedSet.has(c));
  if(!outside.length)continue;
  hidden.add(f.rel);
  const d=addOther(outside[0],'files');
  const key=f.listed?'manifestVerified':f.sha256?'unverifiedCandidates':'notVerified'; d[key]++;
  if(f.duplicateOf)d.duplicates++;
  if(f.oversized)d.oversized++;
  if(f.quarantine)d.conflicts++;
 }
 const excluded=[];
 for(const f of scanned.skipped){
  const outside=[f.course,f.prefix].find(c=>c&&!selectedSet.has(c));
  if(outside)addOther(outside,'excluded');
  else {const {course:_course,prefix:_prefix,...item}=f;excluded.push(item);}
 }
 const visible=scanned.files.filter(f=>!hidden.has(f.rel));
 const unrouted=visible.filter(f=>!f.course);
 const notRetained=visible.flatMap(f=>{
  if(f.oversized)return [{rel:f.rel,reason:'over 128 MiB'}];
  if(!f.sha256)return [{rel:f.rel,reason:'could not read within size limit'}];
  if(BLOCKED_SOURCE.test(f.rel))return [{rel:f.rel,reason:'excluded by course source policy'}];
  if(f.duplicateOf)return [{rel:f.rel,reason:'exact duplicate',...(hidden.has(f.duplicateOf)?{}:{kept:f.duplicateOf})}];
  return [];
 });
 const discovery={routedNotSelected:[...routedNotSelected.values()].sort((a,b)=>a.course.localeCompare(b.course)),unrouted:unrouted.map(f=>({rel:f.rel,reason:f.quarantine??'no-course-evidence',suggestions:suggest(f.rel)})),excluded,notRetained};
 const out=createPrivateReport(values.out,repo,source), summary=[];
 for(const course of ids)summary.push(sourceDraft({dest:mkdir(path.join(out,course)),source,course,files:visible.filter(f=>f.course===course),pins:manifests[course]??[]}));
 const result={stage:'source-draft-only',summary,unassigned:unrouted.map(f=>f.quarantine?`${f.rel} [${f.quarantine}]`:f.rel),discovery};
 if(values['exercise-review-queue']){
  const {writeExerciseReviewQueue}=await import('./exercise-review-queue.mjs');
  result.exerciseReviewQueues=ids.map(course=>writeExerciseReviewQueue({dir:path.join(out,course),pins:manifests[course]??[]}));
 }
 json(path.join(out,'extraction.json'),result);
 result.workbook=buildWorkbook({repo,batch:out,out:path.join(out,'workbook'),courses:ids,sourceRoot:source,unassigned:result.unassigned,discovery});
 json(path.join(out,'run.json'),result);
 console.log(JSON.stringify({out,summary,workbook:result.workbook,...(result.exerciseReviewQueues?{exerciseReviewQueues:result.exerciseReviewQueues}:{})},null,1));
 if(summary.some(c=>(!c.verifiedCoursePages&&!c.unverifiedCandidatePages&&!c.verifiedOfficeExtracts&&!c.unverifiedOfficeExtracts)||c.warnings))process.exitCode=1;
}catch(e){console.error(e.message);process.exitCode=2;}
