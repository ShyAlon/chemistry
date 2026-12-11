import {createHash} from 'node:crypto';
import {readFile,writeFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
function registryFromLegacyRules(text){
 const lines=text.split(/\r?\n/).filter(l=>l.trim().startsWith('function questions(id) { return '));
 if(lines.length!==1)throw Error('Expected one legacy catalogue function');
 let rest=lines[0].trim().slice('function questions(id) { return '.length),records={};
 const pair=/^id=="([A-Za-z0-9_-]{1,40}~[A-Za-z0-9_-]{1,40})"\?(\{[^{}]*\}):/;
 while(rest!=='{}; }'){
  const m=pair.exec(rest);if(!m||Object.hasOwn(records,m[1]))throw Error('Unrecognized legacy catalogue');
  const q=JSON.parse(m[2]);if(!Object.keys(q).length||Object.entries(q).some(([k,v])=>!((k==='@practice'&&v===true&&Object.keys(q).length===1)||(/^[A-Za-z0-9_-]{1,48}$/.test(k)&&['mcq','ranking','written','numeric'].includes(v)))))throw Error('Invalid legacy question type');
  records[m[1]]=q;rest=rest.slice(m[0].length);
 }
 if(!Object.keys(records).length||Object.keys(records).length>400)throw Error('Legacy catalogue record limit');
 return {schema:1,records};
}

function ensureAdditive(prior,next){for(const [id,old] of Object.entries(prior.records))if(!next.records[id]||Object.entries(old).some(([k,v])=>next.records[id][k]!==v))throw Error('Catalogue entry removed or changed: '+id);}

const sha=text=>createHash('sha256').update(text).digest('hex');
const withoutSpec=text=>text.replace(/^([ \t]*)function questions\(id\) \{ return .*$/m,'$1<generated catalogue>');
const entries=({records})=>Object.entries(records).flatMap(([id,items])=>Object.entries(items).map(([key,type])=>({id,key,type}))).sort((a,b)=>(a.id+'/'+a.key).localeCompare(b.id+'/'+b.key,'en'));
export function planRules({live,candidate,expectedLiveSha}){
 if(!/^[a-f0-9]{64}$/.test(expectedLiveSha)||sha(live)!==expectedLiveSha)throw Error('Unexpected live Rules hash');
 const prior=registryFromLegacyRules(live),next=registryFromLegacyRules(candidate);
 if(withoutSpec(live)!==withoutSpec(candidate))throw Error('Difference outside the generated catalogue');
 ensureAdditive(prior,next);
 const additions=entries(next).filter(({id,key})=>!Object.hasOwn(prior.records[id]??{},key));
 return {mode:'local-report-only',status:additions.length?'HOLD: deployment not authorized; review historical-client compatibility':'NO_CHANGE: no new permissions',expectedLiveSha,candidateSha:sha(candidate),priorRecords:Object.keys(prior.records).length,candidateRecords:Object.keys(next.records).length,additions,mayActivate:false,rollback:'Keep the current permissions if new outcomes could exist; removing an authorised answer can block subsequent unrelated updates to its record. No automated Rules rollback.'};
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
 const [src,build,expectedLiveSha,out,...rest]=process.argv.slice(2);
 if(!out||rest.length)throw Error('Usage: node scripts/plan-progress-rules.mjs LIVE_RULES GENERATED_RULES EXPECTED_LIVE_SHA OUTPUT_JSON');
 const [live,candidate]=await Promise.all([readFile(src,'utf8'),readFile(build,'utf8')]);
 const plan=planRules({live,candidate,expectedLiveSha});await writeFile(out,JSON.stringify(plan,null,2)+'\n',{flag:'wx'});console.log(plan.status);
}
