// Source coverage check. Verifies STRUCTURE and TRACEABILITY only: every source page
// has a verdict, every "covered" page points at real lesson blocks, and no source text
// is stored. It cannot prove the lesson is semantically complete; that needs the
// independent review recorded in semanticReview.
import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import catalogue from '#catalogue';
import {frameworkBinding,frameworkReviewErrors,legacyReviewKey,topicAssets} from './lib/review-bindings.mjs';
import {verifyFrameworkTree} from './lib/framework-tree-proof.mjs';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const TOP_KEYS=new Set(['schema','course','topic','source','authoredBy','semanticReview','pages','lessonAdditions','supportingSources']);
const ADDITION_KEYS=new Set(['id','targets','rationale']);
const REVIEW_KEYS=new Set(['status','reviewer','sourceSha256','contentSha256','unitMapSha256','figuresSha256','topicAssetsSha256','adminPagesAttested']);
const ADMIN_KINDS=new Set(['title','outline','divider','marker']);
const PH_WORDS=['pending','tbd','todo','dummy','placeholder','fake','sample','example','none','unknown','test','needed'];
// Placeholder check is per token and by prefix, so a random legitimate id that merely contains these letters passes.
const isPlaceholder=v=>String(v).split(/[^A-Za-z0-9]+/).filter(Boolean).some(tok=>PH_WORDS.some(w=>tok.toLowerCase().startsWith(w)));
export function expandAuthorIds(authors,aliases=[]){
 const ids=new Set(authors.map(normId));
 let size;
 do{size=ids.size;for(const g of aliases){const group=g.map(normId);if(group.some(i=>ids.has(i)))group.forEach(i=>ids.add(i))}}while(ids.size!==size);
 return ids;
}
export const normId=v=>String(v??'').trim().toLowerCase().replace(/^(chat|agent)-/,'');// chat-<ULID> and agent-<ULID> of the same actor compare equal
// Format screen only. An approval ref is evidence that must be verified externally against the owner's message; the regex cannot prove it.
export const genuineApproval=a=>typeof a==='string'&&/^(whatsapp|imessage|email):[A-Za-z0-9._=@-]{12,}$/.test(a)&&!isPlaceholder(a.split(':')[1]);
export const genuineReviewer=r=>typeof r==='string'&&/^[A-Za-z0-9._-]{3,64}$/.test(r)&&!isPlaceholder(r);
const PAGE_KEYS=new Set(['page','imageSha256','units']);
const UNIT_KEYS=new Set(['id','kind','disposition','label','targets','rationale','approval']);
const KINDS=new Set(['concept','equation','table','figure','exercise','claim','title','outline','divider','marker']);
const DISPOSITIONS=new Set(['covered','adapted','corrected','excluded','admin']);
const sha=v=>createHash('sha256').update(v).digest('hex');
// Hash of the exact lesson content a review applies to.
export const contentHash=topic=>sha(JSON.stringify(topic));
// Hash of the unit map itself (source + pages), so a review cannot survive edits to the map.
// Hash of the figure implementation file the lesson's figure blocks render through.
export const figuresHash=(files=['figures-nuclear.jsx','figures.jsx'].map(f=>path.join(root,'src',f)))=>sha(files.map(f=>fs.readFileSync(f,'utf8')).join('\n--file--\n'));
// Per-course figure binding (policy.figureBinding[courseId]={roots:[...]}). The hash covers the import closure
// of the roots under src/, so an imported renderer file cannot be left out. Fails closed on a missing root or
// an unresolvable relative import. Courses without a binding keep the legacy two-file hash above.
export function figureClosure(roots,srcDir=path.join(root,'src'),extra=[],baseDir=path.dirname(srcDir),{allowProofScriptUrls=false}={}){
 const seen=new Map(),errs=[];
 const staticUrl=/new URL\(\s*(['"])(\.[^'"]*)\1\s*,\s*import\.meta\.url\s*\)/g;
 const proofFile=f=>allowProofScriptUrls&&!f.startsWith('src/');
 const allowedDir=(f,value)=>(f==='scripts/test-figure-controls.mjs'&&value==='../src/')||(f==='scripts/content-store.mjs'&&value==='../src/content/');
 const unsupported=(f,text)=>{
  const bad=[];
  if(/\brequire\s*\(/.test(text))bad.push('require()');
  if(/import\.meta\.glob/.test(text)||/import\.meta\.url/.test(proofFile(f)?text.replace(staticUrl,''):text))bad.push('import.meta.glob/url');
  for(const m of text.matchAll(/\bimport\s*\(\s*([^)]*)\)/g))if(!/^(['"])\.[^'"]*\1\s*$/.test(m[1].trim())&&!/^(['"])[^.'"][^'"]*\1\s*$/.test(m[1].trim()))bad.push('non-literal dynamic import');
  if(/\bimport\s*\(\s*`/.test(text))bad.push('template-literal dynamic import');
  for(const b of new Set(bad))errs.push('unsupported dependency form in '+f+': '+b);
 };
 const visit=f=>{
  if(seen.has(f))return;
  const full=path.join(srcDir,f);
  if(!fs.existsSync(full)){errs.push('figure dependency missing: '+f);return}
  const text=fs.readFileSync(full,'utf8');seen.set(f,text);
  const rels=[];
  if(/\.css$/.test(f)){
   for(const m of text.matchAll(/@import\s+(?:url\(\s*)?['"]?([^'")\s;]+)/g))rels.push(m[1]);
   for(const m of text.matchAll(/url\(\s*['"]?([^'")\s]+)/g))if(!/^(data:|https?:|#|\/)/.test(m[1]))rels.push(m[1]);
  }else{
   unsupported(f,text);
   if(proofFile(f))for(const m of text.matchAll(staticUrl))if(!allowedDir(f,m[2]))rels.push(m[2]);
   for(const m of text.matchAll(/\b(?:import|export)\b[^;'"`]*?\bfrom\s*['"]([^'"]+)['"]|\bimport\s*['"]([^'"]+)['"]|\bimport\(\s*['"]([^'"]+)['"]\s*\)/g))rels.push(m[1]||m[2]||m[3]);
  }
  for(const rel of rels){
   // Vite and Node resolve this one known alias to the two separately bound loaders.
   if(allowProofScriptUrls&&rel==='#catalogue')continue;
   if(/^(#|\/|~|@\/)/.test(rel)||/\?/.test(rel)){errs.push('unsupported dependency form in '+f+': alias/absolute/query specifier '+rel);continue}
   if(!rel.startsWith('.'))continue; // bare package: bound through package.json and the lockfile
   const t=path.normalize(path.join(path.dirname(f),rel));
   if(t.startsWith('..')){errs.push('figure dependency escapes src/: '+rel);continue}
   visit(t);
  }
 };
 for(const r of roots)visit(path.normalize(r));
 const extras=new Map();
 for(const x of extra){const full=path.join(baseDir,x);if(!fs.existsSync(full))errs.push('figure dependency missing: '+x);else extras.set(x,fs.readFileSync(full,'utf8'))}
 return {files:[...seen.keys()].sort(),texts:seen,extras,errors:errs};
}
// Legacy binding: retained for auditing the pre-split baseline, not used by the review gate.
export function figuresHashFor(courseId,policy,srcDir=path.join(root,'src'),topicId){
 // Per-topic binding (policy.topicFigureBinding['<course>/<topic>']): same closure rule, for topics whose figures
 // render through a module outside the course-wide binding. Other topics keep their recorded hashes.
 const b=((policy.topicFigureBinding||{})[courseId+'/'+topicId])||(policy.figureBinding||{})[courseId];
 if(!b)return {hash:figuresHash(),files:null,errors:[]};
 if(!Array.isArray(b.roots)||!b.roots.length)return {hash:null,files:[],errors:['figureBinding for '+courseId+' needs roots']};
 const c=figureClosure(b.roots,srcDir,b.extraFiles||[]);
 if(c.errors.length)return {hash:null,files:c.files,errors:c.errors};
 const parts=c.files.map(f=>'src/'+f+'\n'+c.texts.get(f)).concat([...c.extras.keys()].sort().map(x=>x+'\n'+c.extras.get(x)));
 return {hash:sha(parts.join('\n--file--\n')),files:[...c.files.map(f=>'src/'+f),...[...c.extras.keys()].sort()],errors:[]};
}
// lessonAdditions enter the hash only when present, so every map without them keeps its recorded review binding.
export const unitMapHash=cov=>sha(JSON.stringify({source:cov.source,pages:cov.pages,...(cov.lessonAdditions===undefined?{}:{lessonAdditions:cov.lessonAdditions}),...(cov.supportingSources===undefined?{}:{supportingSources:cov.supportingSources})}));
// Targets are same-topic by default. A cross-topic target takes an explicit
// "<TOPIC>/" prefix (e.g. "SS2/theory:SS2-t14") and resolves only when loadTopic
// returns that topic's content; without a loader the ref fails closed.
export function blockExists(topic,ref,loadTopic){
 const m=/^(?:([A-Za-z0-9_-]+)\/)?(theory|worked|quiz):(.+)$/.exec(ref);if(!m)return false;
 if(m[1]!==undefined){
  const other=loadTopic?loadTopic(m[1]):null;
  if(!other||!other.content)return false;
  return blockExists(other,m[2]+':'+m[3]);
 }
 const arr=topic.content[m[2]];
 if(m[2]==='theory')return arr.some(b=>b.id===m[3]);
 if(m[2]==='worked')return /^\d+$/.test(m[3])&&arr[Number(m[3])-1]!==undefined;
 return arr.some(q=>String(q.id)===m[3]);
}
// Structure and traceability only. Returns {errors, pendingApprovals, unmapped}.
// Pages whose units are all admin: the reviewer must attest each one was viewed.
export const adminPages=cov=>(cov.pages||[]).filter(p=>p.units?.length&&p.units.every(u=>u.disposition==='admin')).map(p=>p.page);
export function checkTopic(topic,cov,{loadTopic}={}){
 const errors=[],pending=[];const e=m=>errors.push(m);
 for(const k of Object.keys(cov))if(!TOP_KEYS.has(k))e('unexpected field '+k);
 if(cov.schema!==2)e('schema must be 2');
 if(!Array.isArray(cov.authoredBy)||!cov.authoredBy.length)e('authoredBy must list the author(s)');
 for(const k of Object.keys(cov.semanticReview||{}))if(!REVIEW_KEYS.has(k))e('unexpected review field '+k);
 if(!/^[0-9a-f]{64}$/.test(cov.source?.sha256||''))e('source.sha256 must be a 64-hex hash');
 const n=cov.source?.pageCount;if(!Number.isInteger(n)||n<1)e('source.pageCount invalid');
 // Multi-file decks: the descriptor is the deck. Spans, ordering and the digest are all enforced,
 // so a wrong span, a reordered file or a stale digest fails closed instead of passing as 64-hex.
 if(cov.source?.files!==undefined){
  const files=cov.source.files;
  if(!Array.isArray(files)||!files.length)e('source.files must be a non-empty list when present');
  const hex64=/^[0-9a-f]{64}$/;let expect=1,total=0;
  for(const f of Array.isArray(files)?files:[]){
   const w='source.files '+(f&&f.file||'?')+': ';
   if(!f||typeof f.file!=='string'||!f.file.trim())e(w+'needs a file name');
   if(!hex64.test(f&&f.sha256||''))e(w+'sha256 must be a 64-hex hash');
   let span=0,ok=true;
   for(const part of String(f&&f.pages||'').split(',')){
    const m=/^(\d+)(?:-(\d+))?$/.exec(part.trim());
    if(!m){ok=false;break}
    const a=+m[1],b=m[2]===undefined?a:+m[2];
    if(a<1||b<a){ok=false;break}
    span+=b-a+1;
   }
   if(!ok||!span)e(w+'pages must be a span like "3-6,9"');
   if(f&&f.firstPage!==expect)e(w+'firstPage must be '+expect+' (spans concatenate in file order)');
   expect+=span;total+=span;
  }
  if(Number.isInteger(n)&&total&&total!==n)e('source.pageCount must equal the total of the source.files spans ('+total+')');
  if(hex64.test(cov.source?.sha256||'')&&Array.isArray(files)&&files.length&&cov.source.sha256!==sha(JSON.stringify(files)))e('source.sha256 must equal sha256(JSON.stringify(source.files))');
 }
 const seen=new Set(),ids=new Set(),used=new Set();
 for(const p of cov.pages||[]){
  for(const k of Object.keys(p))if(!PAGE_KEYS.has(k))e('page '+p.page+': unexpected field '+k);
  if(!Number.isInteger(p.page)||p.page<1||p.page>n){e('bad page '+p.page);continue}
  if(seen.has(p.page))e('duplicate page '+p.page);seen.add(p.page);
  if(!/^[0-9a-f]{64}$/.test(p.imageSha256||''))e('page '+p.page+': imageSha256 (fingerprint of the reviewed slide image) required');
  if(!p.units?.length)e('page '+p.page+': no units');
  for(const u of p.units||[]){
   const w='unit '+u.id+': ';
   for(const k of Object.keys(u))if(!UNIT_KEYS.has(k))e(w+'unexpected field '+k+' (no source text allowed)');
   if(!u.id||ids.has(u.id))e(w+'missing or duplicate id');ids.add(u.id);
   if(!u.id?.startsWith('p'+String(p.page).padStart(2,'0')+'.'))e(w+'id must start with its page locator');
   if(!KINDS.has(u.kind))e(w+'bad kind');
   if(!DISPOSITIONS.has(u.disposition))e(w+'bad disposition');
   if(!(u.label||'').trim()||u.label.length>80)e(w+'label required, max 80 chars (own words, not slide text)');
   if((u.rationale||'').length>200)e(w+'rationale too long');
   const d=u.disposition;
   if(d==='admin'&&!ADMIN_KINDS.has(u.kind))e(w+'admin disposition is only for title/outline/divider/marker units');
   if(ADMIN_KINDS.has(u.kind)&&d!=='admin')e(w+'non-content units must be admin');
   if(d==='admin'){if(u.targets?.length)e(w+'admin units have no targets');if(!(u.rationale||'').trim())e(w+'admin needs rationale')}
   else if(d==='excluded'){if(u.targets?.length)e(w+'excluded units have no targets')}
   else{
    if(!u.targets?.length)e(w+d+' needs targets');
    for(const t of u.targets||[]){if(!blockExists(topic,t,loadTopic))e(w+'target not found '+t);used.add(t)}
   }
   if(['adapted','corrected','excluded'].includes(d)&&!(u.rationale||'').trim())e(w+d+' needs rationale');
   if(d==='excluded'){
    if(!(u.approval||'').trim())e(w+'excluded needs approval reference');
    else if(!genuineApproval(u.approval)){pending.push(u.id);e(w+'approval is not a genuine owner-message reference (whatsapp:/imessage:/email: id)')}
   }
  }
 }
 for(let i=1;i<=n;i++)if(!seen.has(i))e('page '+i+' has no units');
 // Lesson additions: authored material with no source page. Never source coverage; reviewed and hash-bound with the map.
 const added=new Set();
 if(cov.lessonAdditions!==undefined){
  if(!Array.isArray(cov.lessonAdditions)||!cov.lessonAdditions.length)e('lessonAdditions must be a non-empty list when present');
  const aids=new Set();
  for(const a of Array.isArray(cov.lessonAdditions)?cov.lessonAdditions:[]){
   const w='addition '+a?.id+': ';
   for(const k of Object.keys(a||{}))if(!ADDITION_KEYS.has(k))e(w+'unexpected field '+k);
   if(!/^a\d+$/.test(a?.id||'')||aids.has(a.id))e(w+'id must be a unique aNN');aids.add(a?.id);
   if(!(a?.rationale||'').trim()||a.rationale.length>200)e(w+'rationale required, max 200 chars');
   if(!a?.targets?.length)e(w+'needs targets');
   for(const t of a?.targets||[]){
    if(!blockExists(topic,t))e(w+'target not found '+t);
    else if(used.has(t))e(w+'target is already credited as source coverage '+t);
    if(added.has(t))e(w+'target listed twice '+t);added.add(t);
   }
  }
 }
 // Supporting sources: extra exercise files (homework, sample exams) that justify authored methods. This block is provenance, not
 // source coverage. The checker verifies shape, that every declared hash is pinned in sources.manifest.json (checkAll) and that every
 // target exists. not-covered items record a source question that no item uses, with the reason. It does NOT read the files: that each ref is the right question is asserted by the author and checked by the reviewer.
 if(cov.supportingSources!==undefined){
  const list=cov.supportingSources;
  if(!Array.isArray(list)||!list.length)e('supportingSources must be a non-empty list when present');
  const seenRef=new Set();
  for(const s of Array.isArray(list)?list:[]){
   const w='supportingSource '+(s&&s.file||'?')+': ';
   for(const k of Object.keys(s||{}))if(!['file','sha256','items'].includes(k))e(w+'unexpected field '+k);
   if(!s||typeof s.file!=='string'||!s.file.trim())e(w+'needs a file name');
   if(!/^[0-9a-f]{64}$/.test(s?.sha256||''))e(w+'sha256 must be a 64-hex hash');
   if(!Array.isArray(s?.items)||!s.items.length)e(w+'needs items');
   for(const it of Array.isArray(s?.items)?s.items:[]){
    const wi=w+'item '+(it&&it.ref)+': ';
    for(const k of Object.keys(it||{}))if(!['ref','use','targets','reason'].includes(k))e(wi+'unexpected field '+k);
    if(!/^(?:Q\d{1,2}(?:[א-ת]{1,2}(?:-[א-ת]{1,2})?)?|p\d{1,3}(?:-\d{1,3})?)$/u.test(it?.ref||''))e(wi+'ref must be a question label such as Q6, Q3א or Q1יא, or a page locator such as p2 or p4-6');
    if(!['data-and-method','adapted-source','method-only','not-covered'].includes(it?.use))e(wi+'use must be data-and-method, adapted-source, method-only or not-covered');
    const key=(s&&s.file)+'|'+(it&&it.ref)+'|'+(it&&it.use);if(seenRef.has(key))e(wi+'listed twice');seenRef.add(key);
    if(it?.use==='not-covered'){
     if(typeof it.reason!=='string'||it.reason.trim().length<10)e(wi+'not-covered needs a reason');
     if(it.targets?.length)e(wi+'not-covered must not list targets');
    }else{
     if(it?.reason!==undefined)e(wi+'reason is only for not-covered items');
     if(!it?.targets?.length)e(wi+'needs targets');
    }
    for(const t of it?.targets||[])if(!blockExists(topic,t,loadTopic))e(wi+'target not found '+t);
   }
  }
 }
 const missingIds=topic.content.theory.filter(b=>b.id===undefined&&!(b.style||'').startsWith('Heading')).length;
 if(missingIds)e(missingIds+' theory blocks lack ids');
 const unmapped=topic.content.theory.filter(b=>b.id&&b.style!=='Heading'&&!used.has('theory:'+b.id)&&!added.has('theory:'+b.id)).map(b=>b.id);
 return {errors,pending,unmapped,additions:added.size};
}
export const parseSpan=s=>{const out=[];for(const part of String(s||'').split(',')){const m=/^(\d+)(?:-(\d+))?$/.exec(part.trim());if(!m)return null;const a=+m[1],b=m[2]===undefined?a:+m[2];if(a<1||b<a)return null;for(let i=a;i<=b;i++)out.push(i)}return out};
// Deck-to-source binding and cross-topic partition, pure core. decks: [{topic,file,sha256,pages:[int]}].
// Every deck file must be pinned by sources.manifest.json; spans may not pass the file's real page count;
// every real page must sit in at least one deck, and a page in more than one deck needs an explicit shared declaration.
export function sourceBindingErrors({decks,manifest,partition}){
 const e=[];
 const mset=manifest?new Map(manifest.map(s=>[s.file,s.sha256])):null;
 const counts=new Map((partition?.files||[]).map(f=>[f.file,f.pageCount]));
 const seenByTopicFile=new Map();
 for(const d of decks){
  const w='deck '+(d.topic||'?')+' '+(d.file||'?')+': ';
  if(mset){
   if(!mset.has(d.file))e.push(w+'file is not in sources.manifest.json');
   else if(mset.get(d.file)!==d.sha256)e.push(w+'sha256 differs from sources.manifest.json');
  }else e.push(w+'multi-file deck but no sources.manifest.json');
  const pc=counts.get(d.file);
  if(pc!==undefined){const over=(d.pages||[]).filter(p=>p>pc);if(over.length)e.push(w+'span page '+over[0]+' exceeds the real page count '+pc)}
  // A physical page may appear once per (topic,file): repeated within one entry or split across two entries both fail.
  const key=(d.topic||'?')+'|'+(d.file||'?');
  if(!seenByTopicFile.has(key))seenByTopicFile.set(key,new Set());
  const seen=seenByTopicFile.get(key);
  for(const pg of d.pages||[]){if(seen.has(pg)){e.push(w+'page '+pg+' appears twice for the same topic and file');break}seen.add(pg)}
 }
 for(const pf of partition?.files||[]){
  const cover=new Map();
  for(const d of decks.filter(x=>x.file===pf.file))for(const pg of d.pages||[]){
   if(!cover.has(pg))cover.set(pg,new Set());cover.get(pg).add(d.topic)
  }
  for(let pg=1;pg<=pf.pageCount;pg++)if(!cover.has(pg))e.push(pf.file+' page '+pg+' is not in any topic deck');
  const declared=new Map((partition.shared||[]).filter(s=>s.file===pf.file).map(s=>[s.page,[...s.topics].sort()]));
  for(const [pg,topics] of [...cover.entries()].sort((a,b)=>a[0]-b[0])){
   const ts=[...topics].sort();
   if(ts.length>1){
    const decl=declared.get(pg);
    if(!decl||JSON.stringify(decl)!==JSON.stringify(ts))e.push(pf.file+' page '+pg+' is in '+ts.join('+')+' without a matching shared declaration');
    declared.delete(pg);
   }
  }
  for(const [pg] of declared)e.push(pf.file+' shared declaration for page '+pg+' has no multi-topic coverage');
 }
 return e;
}
export function loadPolicy(dir=path.join(root,'ingest')){return JSON.parse(fs.readFileSync(path.join(dir,'coverage-policy.json'),'utf8'))}
const recordPath=name=>path.join(root,'ingest',name);
const readRecord=name=>JSON.parse(fs.readFileSync(recordPath(name),'utf8'));
const CUTOVER_BASE='cca62a37ccb26daa7aace12f977678d7744d16cf';
const CUTOVER_SHA256='c4e098376f4a5163ff06dc4709d1ce746cd7fe4f7fe9196ece808fe0ff72cf3b';
export function verifyTopicReviewMigration(raw){
 if(sha(raw)!==CUTOVER_SHA256)throw new Error('topic review migration differs from the one-time audited cutover table');
 const migration=JSON.parse(String(raw));
 if(migration.schema!==1||migration.baselineCommit!==CUTOVER_BASE||!migration.topics||Array.isArray(migration.topics))throw new Error('invalid topic review migration schema or baseline');
 return migration;
}
export const loadTopicReviewMigration=()=>verifyTopicReviewMigration(fs.readFileSync(recordPath('topic-review-migration.json')));
// Fixed trust anchors from the independently checked reports. Do not change
// these as part of refreshing a digest. Review approval is external to CI.
const FRAMEWORK_APPROVAL=Object.freeze({
 reviewer:'agent-01M8GEVBDSEA5PPXE7N970KQYF',
 reportRef:'ss13-3d-defects-framework-independent-20261228-1437',
 sourceTree:'49b93d03513616b3fd2b4800dded959e91c80291',
 frameworkSha256:'a54733fa76371e357730e3c2caf9a45f373b0f2c47521118db0b54088002341b',
 recordSha256:'5fa0d7a8c322d28d3853c23b117ac7a884fef2c6ec1809249205a6d8d4221beb',
});
export function checkFrameworkApproval(binding,review,proof,policy){
 const e=frameworkReviewErrors(binding,review,{normId,genuineReviewer,expandAuthorIds,aliases:policy.authorAliases,anchor:FRAMEWORK_APPROVAL});
 if(!binding.errors.length){
  const proofError=verifyFrameworkTree(binding,FRAMEWORK_APPROVAL.sourceTree,proof);
  if(proofError)e.push(proofError);
 }
 return e;
}
export function topicReviewAssetErrors(course,topic,review,migration,base=root){
 const assets=topicAssets(course,topic,base);
 if(assets.errors.length)return assets.errors;
 if(Object.hasOwn(review,'topicAssetsSha256')){
  if(Object.hasOwn(review,'figuresSha256'))return ['semantic review mixes legacy and topic asset bindings'];
  return review.topicAssetsSha256===assets.hash?[]:['topic-local assets changed since the review; re-review required'];
 }
 const pin=migration.topics[course+'/'+topic.id];
 if(!pin||pin.reviewSha256!==legacyReviewKey(review))return ['legacy figure stamp is not the exact migrated review; record a new independent review'];
 return pin.assetsSha256===assets.hash?[]:['topic-local assets changed since the legacy review cutover; re-review required'];
}
export function checkAll({cat=catalogue,dir=path.join(root,'ingest'),requireReview=false,policy=loadPolicy(dir)}={}){
 const migration=loadTopicReviewMigration();
 const allow=new Set(policy.legacyUnaudited||[]);
 const rows=[];
 for(const c of cat.courses)for(const t of c.topics){
  const f=path.join(dir,c.id,'coverage',t.id+'.json');
  const listed=allow.has(c.id+'/'+t.id);
  if(!fs.existsSync(f)){rows.push(listed?{course:c.id,topic:t.id,status:'unaudited',errors:[]}:{course:c.id,topic:t.id,status:'fail',errors:['no coverage map and not on the legacy-unaudited allowlist (ingest/coverage-policy.json)']});continue}
  if(listed){rows.push({course:c.id,topic:t.id,status:'fail',errors:['has a coverage map but is still on the legacy-unaudited allowlist; remove it']});continue}
  const cov=JSON.parse(fs.readFileSync(f,'utf8'));
  const r=checkTopic(t,cov,{loadTopic:tid=>((cat.courses.find(x=>x.id===c.id)||{}).topics||[]).find(x=>x.id===tid)}),errors=[...r.errors];
  if(cov.course!==c.id||cov.topic!==t.id)errors.push('course/topic mismatch');
  const rv=cov.semanticReview||{};
  const reviewed=rv.status==='done';
  if(reviewed){
   if(!genuineReviewer(rv.reviewer))errors.push('reviewer is missing or a placeholder');
   const authors=expandAuthorIds(cov.authoredBy||[],policy.authorAliases);
   if(authors.has(normId(rv.reviewer)))errors.push('self-review: reviewer is also an author');
   if(rv.sourceSha256!==cov.source?.sha256)errors.push('review is not bound to this source hash');
   if(rv.contentSha256!==contentHash(t))errors.push('lesson content changed since the review; re-review required');
   if(JSON.stringify([...(rv.adminPagesAttested||[])].sort((a,b)=>a-b))!==JSON.stringify(adminPages(cov)))errors.push('adminPagesAttested must list exactly the all-admin pages the reviewer viewed');
   errors.push(...topicReviewAssetErrors(c.id,t,rv,migration));
   if(rv.unitMapSha256!==unitMapHash(cov))errors.push('unit map changed since the review; re-review required');
  }else if(rv.status!=='pending')errors.push('semanticReview.status must be pending or done');
  if(requireReview){
   if(!reviewed)errors.push('independent semantic review not recorded');
   if(r.pending.length)errors.push('exclusions awaiting genuine owner approval: '+r.pending.join(', '));
   if(r.unmapped.length)errors.push('theory blocks not traced to any source unit: '+r.unmapped.join(', '));
  }
  rows.push({course:c.id,topic:t.id,status:errors.length?'fail':reviewed?'audited-reviewed':'audited-review-pending',errors,pending:r.pending,unmapped:r.unmapped});
 }
 for(const c of cat.courses){
  const part=(policy.sourcePartition||{})[c.id];
  const mp=path.join(dir,c.id,'sources.manifest.json');
  const manifest=fs.existsSync(mp)?(JSON.parse(fs.readFileSync(mp,'utf8')).sources||[]):null;
  const decks=[];
  for(const t of c.topics){
   const f=path.join(dir,c.id,'coverage',t.id+'.json');
   if(!fs.existsSync(f))continue;
   const cov=JSON.parse(fs.readFileSync(f,'utf8'));
   for(const sf of cov.source?.files||[])decks.push({topic:t.id,file:sf.file,sha256:sf.sha256,pages:parseSpan(sf.pages)||[]});
   for(const ss of cov.supportingSources||[]){
    const pin=manifest&&manifest.find(m=>m.file===ss.file);
    if(!pin)rows.push({course:c.id,topic:t.id,status:'fail',errors:['supportingSource '+ss.file+': file is not in sources.manifest.json'],pending:[],unmapped:[]});
    else if(pin.sha256!==ss.sha256)rows.push({course:c.id,topic:t.id,status:'fail',errors:['supportingSource '+ss.file+': sha256 differs from sources.manifest.json'],pending:[],unmapped:[]});
   }
  }
  if(decks.length||part){
   const errs=sourceBindingErrors({decks,manifest,partition:part});
   if(errs.length)rows.push({course:c.id,topic:'*',status:'fail',errors:errs});
  }
 }
 const frameErrors=checkFrameworkApproval(frameworkBinding(policy,root,figureClosure),readRecord('figure-framework-review.json'),readRecord('figure-framework-tree-proof.json'),policy);
 if(frameErrors.length)rows.push({course:'framework',topic:'figures',status:'fail',errors:frameErrors});
 for(const k of Object.keys(policy.topicFigureBinding||{}))if(!cat.courses.some(c=>c.topics.some(t=>c.id+'/'+t.id===k)))rows.push({course:k.split('/')[0],topic:k.split('/')[1],status:'fail',errors:['topicFigureBinding names a topic that does not exist']});
 for(const k of Object.keys(policy.figureBinding||{}))if(!cat.courses.some(c=>c.id===k))rows.push({course:k,topic:'*',status:'fail',errors:['figureBinding names a course that does not exist']});
 for(const k of allow)if(!cat.courses.some(c=>c.topics.some(t=>c.id+'/'+t.id===k)))rows.push({course:k.split('/')[0],topic:k.split('/')[1],status:'fail',errors:['allowlist entry names a topic that does not exist']});
 return rows;
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
 const rows=checkAll({requireReview:process.argv.includes('--require-review')||process.argv.includes('--release')});
 const bad=rows.filter(r=>r.status==='fail');
 const count=s=>rows.filter(r=>r.status===s).length;
 for(const r of rows.filter(r=>r.status!=='unaudited'))console.log(r.course+'/'+r.topic+': '+r.status+(r.errors.length?'\n  '+r.errors.join('\n  '):''));
 console.log('unaudited: '+count('unaudited')+' | review-pending: '+count('audited-review-pending')+' | reviewed: '+count('audited-reviewed')+' | failed: '+bad.length);
 process.exit(bad.length?1:0);
}
