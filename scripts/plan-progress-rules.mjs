import {createHash} from 'node:crypto';
import {readFile,writeFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
// Accept only the two exact generator grammars. The catalogue block is removed
// from the policy comparison only after every route and record is accounted for.
function registryFromLegacyRules(text){
 const lines=text.split(/\r?\n/),starts=lines.flatMap((l,i)=>/^\s*function questions\(/.test(l)?[i]:[]);
 if(starts.length!==1)throw Error('Expected one generated catalogue function');
 const [start]=starts,indent=lines[start].match(/^[ \t]*/)[0];let end=start+1;
 const records=Object.create(null),pair=/^id=="([A-Za-z0-9_-]{1,40}~[A-Za-z0-9_-]{1,40})"\?(\{[^{}]*\}):/;
 function readChain(rest,prefix){
  if(rest==='{}')throw Error('Empty generated catalogue chain');
  while(rest!=='{}'){
   const m=pair.exec(rest);if(!m||Object.hasOwn(records,m[1]))throw Error('Unrecognized generated catalogue');
   if(prefix!==undefined&&m[1].split('~')[0]!==prefix)throw Error('Catalogue record in wrong course');
   const q=JSON.parse(m[2]);if(!Object.keys(q).length||Object.entries(q).some(([k,v])=>!((k==='@practice'&&v===true&&Object.keys(q).length===1)||(/^[A-Za-z0-9_-]{1,48}$/.test(k)&&['mcq','ranking','written','numeric'].includes(v)))))throw Error('Invalid generated question type');
   records[m[1]]=q;rest=rest.slice(m[0].length);
  }
 }
 const line=lines[start].slice(indent.length);
 const legacy=/^function questions\(id\) \{ return (.*); \}$/.exec(line);
 const routed=/^function questions\(id\) \{ let p=id\.split\('~'\)\[0\]; return (.*) \}$/.exec(line);
 if(legacy)readChain(legacy[1]);
 else if(routed){
  let rest=routed[1];const prefixes=new Set(),names=new Set();
  while(rest!=='{}'){
   const m=/^p=="([A-Za-z0-9_-]{1,40})"\?(questions_[A-Za-z0-9_]+)\(id\):/.exec(rest);
   if(!m||prefixes.has(m[1])||names.has(m[2])||m[2]!=='questions_'+m[1].replace(/[^A-Za-z0-9]/g,'_'))throw Error('Unrecognized generated catalogue router');
   const helper=indent+`function ${m[2]}(id) { return `,child=lines[end++];
   if(!child?.startsWith(helper)||!child.endsWith(' }'))throw Error('Expected generated catalogue helper');
   readChain(child.slice(helper.length,-2),m[1]);
   prefixes.add(m[1]);names.add(m[2]);rest=rest.slice(m[0].length);
  }
 }else throw Error('Unrecognized generated catalogue function');
 if(lines.some((l,i)=>(i<start||i>=end)&&/^\s*function questions_/.test(l)))throw Error('Unrouted catalogue helper');
 if(!Object.keys(records).length||Object.keys(records).length>400)throw Error('Generated catalogue record limit');
 // Preserve exact bytes outside the catalogue; do not normalize line endings.
 const rawLines=text.split('\n');
 const marker=indent+'<generated catalogue>'+(rawLines[start].endsWith('\r')?'\r':'');
 const policy=[...rawLines.slice(0,start),marker,...rawLines.slice(end)].join('\n');
 return {schema:1,records,policy};
}

function ensureAdditive(prior,next){for(const [id,old] of Object.entries(prior.records))if(!next.records[id]||Object.entries(old).some(([k,v])=>next.records[id][k]!==v))throw Error('Catalogue entry removed or changed: '+id);}

const sha=text=>createHash('sha256').update(text).digest('hex');
const entries=({records})=>Object.entries(records).flatMap(([id,items])=>Object.entries(items).map(([key,type])=>({id,key,type}))).sort((a,b)=>(a.id+'/'+a.key).localeCompare(b.id+'/'+b.key,'en'));
export function planRules({live,candidate,expectedLiveSha}){
 if(!/^[a-f0-9]{64}$/.test(expectedLiveSha)||sha(live)!==expectedLiveSha)throw Error('Unexpected live Rules hash');
 const prior=registryFromLegacyRules(live),next=registryFromLegacyRules(candidate);
 if(prior.policy!==next.policy)throw Error('Difference outside the generated catalogue');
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
