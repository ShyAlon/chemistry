import {execFileSync} from 'node:child_process';
import {existsSync,readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {isDeepStrictEqual} from 'node:util';
import {conceptPillMatches,planTopicConcepts} from '../src/concept-terms.js';
import {prepTermData} from '../src/inorganic-prep-terms.js';
import {guideConceptFields,lessonConceptBlocks,checkConceptCoverage} from './concept-coverage.mjs';

const root=fileURLToPath(new URL('../',import.meta.url));
const git=(...args)=>execFileSync('git',args,{cwd:root,encoding:'utf8',maxBuffer:16*1024*1024,stdio:['ignore','pipe','pipe']});
const revision=value=>git('rev-parse','--verify','--end-of-options',value+'^{commit}').trim();
const args=process.argv.slice(2);
let base;
try{
 if(args[0]==='--github'&&args.length===1){
  const {GITHUB_EVENT_NAME,PR_BASE_SHA,PR_HEAD_SHA}=process.env;
  if(GITHUB_EVENT_NAME!=='pull_request')throw Error('expected a pull request');
  const parents=git('show','-s','--format=%P','HEAD').trim().split(' ');
  if(parents.length!==2||parents[0]!==PR_BASE_SHA||parents[1]!==PR_HEAD_SHA)throw Error('cannot verify the exact PR base and head');
  base=revision(PR_BASE_SHA);
 }else if(args[0]==='--base'&&args.length===2)base=revision(args[1]);
 else throw Error('usage: node scripts/check-concept-coverage.mjs --base <ref> (includes working-tree edits)');
}catch(e){console.error('Concept coverage not checked: '+e.message);process.exit(2);}

const documents=new Map([
 ['src/inorganic-quiz-prep-data.json',{kind:'inorganic',course:'prep',data:prepTermData}],
 ['src/solid-state-quiz2-data.json',{kind:'solid-state',course:'solid-state'}],
]);
const lessonPath=/^src\/content\/([^/]+)\/topics\/([^/]+)\.json$/u;
const options=['--no-ext-diff','--no-textconv','--no-renames','--name-only','-z'];
const paths=new Set([...git('diff',...options,base,'--').split('\0'),...git('ls-files','--others','--exclude-standard','-z').split('\0')].filter(Boolean));
let checked=0,errors=0;
const reported=new Set();
function audit(location,fields,options){
 checked++;
 const result=checkConceptCoverage(fields,options);
 for(const [level,hits] of [['error',result.errors],['review',result.review]])for(const hit of hits){
  const message=location+(hit.field?'/'+hit.field:'')+' ['+hit.code+'] '+(hit.form?JSON.stringify(hit.form)+' ':'')+(hit.slug??(hit.slugs??hit.refs??[]).toString());
  const signature=JSON.stringify([level,location,hit.code,hit.slug,hit.form]);
  if(reported.has(signature))continue;
  reported.add(signature);
  console.log('Concept '+level+': '+message);
  if(level==='error')errors++;
 }
}
for(const path of paths){
 const doc=new URL(path, new URL('../',import.meta.url));
 const guide=documents.get(path),match=lessonPath.exec(path);
 if((!guide&&!match)||!existsSync(doc))continue;
 const current=JSON.parse(readFileSync(doc,'utf8'));
 const before=git('ls-tree',base,'--',path)?JSON.parse(git('show',base+':'+path)):null;
 if(guide){
  const prior=new Map(guideConceptFields(guide.kind,before).map(f=>[f.key,f]));
  for(const field of guideConceptFields(guide.kind,current))if(!isDeepStrictEqual(field,prior.get(field.key)))audit(path+'#'+field.key,[{field:'text',text:field.text}],{...guide,topic:field.topic,refs:field.refs});
 }else{
  const [,course,topic]=match;
  const prior=new Map(lessonConceptBlocks(before).map(b=>[b.key,b]));
  const plan=planTopicConcepts(course,current.content,topic);
  for(const block of lessonConceptBlocks(current)){
   const old=prior.get(block.key);
   if(old&&isDeepStrictEqual(old.fields,block.fields)&&isDeepStrictEqual(old.refs,block.refs))continue;
   const allowed=plan[block.array][block.index];
   audit(path+'#'+block.key,block.fields,{course,topic,refs:block.refs,rendered:(_field,text)=>conceptPillMatches(text,course,allowed,topic)});
  }
 }
}
console.log(`Concept coverage: ${checked} new or changed prose entries checked, ${errors} errors.`);
if(errors)process.exitCode=1;
