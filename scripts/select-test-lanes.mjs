import {execFileSync} from 'node:child_process';
import {appendFileSync} from 'node:fs';
import {laneNames,lanesForPaths,formatTestLanes} from './lib/test-lanes.mjs';

const root=new URL('../',import.meta.url);
const sha=/^[0-9a-f]{40}$/u;
const gitAt=cwd=>(...args)=>execFileSync('git',args,{cwd,encoding:'utf8',maxBuffer:16*1024*1024,stdio:['ignore','pipe','pipe']});
const changed=(git,base,head)=>git('diff','--no-ext-diff','--no-textconv','--no-renames','--name-only','-z',base,head,'--').split('\0').filter(Boolean);

export function selectLocalTestLanes(baseRef='origin/main',cwd=root){
 const git=gitAt(cwd);
 try{
  const head=git('rev-parse','HEAD').trim();
  const ref=git('rev-parse','--verify','--end-of-options',baseRef+'^{commit}').trim();
  if(!sha.test(head)||!sha.test(ref))return {lanes:[...laneNames],reason:'base unavailable; using all packs'};
  // Include staged and unstaged work in local feedback. Unknown untracked files
  // also trigger all packs unless covered by an explicit harmless path rule.
  const base=git('merge-base',ref,head).trim();
  if(!sha.test(base))return {lanes:[...laneNames],reason:'merge base unavailable; using all packs'};
  const tracked=changed(git,base,head);
  const pending=git('diff','--no-ext-diff','--no-textconv','--no-renames','--name-only','-z',head,'--').split('\0').filter(Boolean);
  const untracked=git('ls-files','--others','--exclude-standard','-z').split('\0').filter(Boolean);
  return {lanes:lanesForPaths([...new Set([...tracked,...pending,...untracked])]),reason:'local merge base and working tree'};
 }catch{return {lanes:[...laneNames],reason:'local diff unavailable; using all packs'};}
}

export function selectHostedTestLanes({event,base,head},cwd=root){
 const git=gitAt(cwd);
 if(event!=='pull_request')return {lanes:[...laneNames],reason:'complete main validation'};
 if(sha.test(base??'')&&sha.test(head??''))try{
  const parents=git('show','-s','--format=%P','HEAD').trim().split(' ');
  if(parents.length===2&&parents[0]===base&&parents[1]===head)return {lanes:lanesForPaths(changed(git,base,'HEAD')),reason:'verified synthetic merge against its exact base'};
 }catch{/* Incomplete checkout or unreadable diff. Do not skip a pack. */}
 return {lanes:[...laneNames],reason:'PR merge parents or diff unverifiable; using all packs'};
}

if(process.argv[2]==='--github'){
 const {lanes,reason}=selectHostedTestLanes({event:process.env.GITHUB_EVENT_NAME,base:process.env.PR_BASE_SHA,head:process.env.PR_HEAD_SHA});
 const profile=formatTestLanes(lanes);
 console.log('Browser profile: '+profile+' ('+reason+'). Routine checks always run.');
 appendFileSync(process.env.GITHUB_OUTPUT,'lanes='+profile+'\n');
}
