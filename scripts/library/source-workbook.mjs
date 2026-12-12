// Model-free course refinement workbook. This never creates reviewed lessons.
import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {parseArgs} from 'node:util';
import {privateOutputRoot,writePrivateFile} from './private-report.mjs';
const sha=x=>createHash('sha256').update(x).digest('hex');
const get=p=>JSON.parse(fs.readFileSync(p,'utf8'));
const write=(dir,n,d)=>writePrivateFile(path.join(dir,n),JSON.stringify(d,null,1)+'\n');
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const doc=(title,body)=>`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'"><title>${esc(title)}</title><style>body{font:16px/1.5 system-ui;color:#213547;background:#f6f8fb;max-width:950px;margin:2rem auto;padding:0 1rem}article{padding:12px;border:1px solid #ccd8e0;background:white;margin:.7rem 0}pre{white-space:pre-wrap;overflow-wrap:anywhere}li{margin:.35em 0}.flag{background:#fff3d6;padding:6px}</style><h1>${esc(title)}</h1><p>Private source workbook · unreviewed · not teaching content or a release record.</p>${body}</html>`;
const exact=(p,dir=false)=>{const s=fs.lstatSync(p);if(s.uid!==process.getuid()||(s.mode&0o077)||(dir?!s.isDirectory():!s.isFile()))throw Error('WORKBOOK_PRIVATE_INPUT');return p;};
function safeDest(out,repo,batch){
 for(let p=path.resolve(out);;p=path.dirname(p)){if(fs.existsSync(path.join(p,'.git'))||['HEAD','objects'].every(n=>fs.existsSync(path.join(p,n))))throw Error('WORKBOOK_OUTPUT_IN_REPO');if(path.dirname(p)===p)break;}
 return privateOutputRoot(out,repo,path.resolve(out)===path.join(batch,'workbook')?repo:batch,{create:false});
}
function validatePlan(plan,course,cards){
 if(plan?.stage!=='editable-course-plan'||plan.publishable!==false||plan.course!==course||!Array.isArray(plan.units)||!Array.isArray(plan.unassigned))throw Error('WORKBOOK_PLAN_SCHEMA');
 const map=new Map(cards.map(c=>[c.id,c])),used=new Set(),windows=new Set();
 const add=id=>{const p=map.get(id);if(!p||used.has(id))throw Error('WORKBOOK_PLAN_PAGE_UNKNOWN_OR_DUPLICATE');used.add(id);return p;};
 const units=plan.units.map(u=>{
  if(!/^unit-[1-9]\d{0,5}$/.test(u.id)||windows.has(u.id)||!Array.isArray(u.pageIds)||!u.pageIds.length||typeof u.reviewNote!=='string')throw Error('WORKBOOK_PLAN_WINDOW');
  windows.add(u.id);return {...u,cards:u.pageIds.map(add)};
 });
 const lane=plan.unassigned.map(u=>add(u.id));
 if(used.size!==map.size)throw Error('WORKBOOK_PLAN_PAGE_MISSING');
 return {units,lane};
}
const pageLabel=c=>c.medium==='word-extract'?'whole-document text extract (no fixed pagination)':c.medium==='slide'?`slide ${c.physicalPage}`:`physical page ${c.physicalPage}`;
const cardHtml=c=>`<article><strong>${esc(c.file)} · ${pageLabel(c)}</strong>${!c.previewPath&&(c.medium!=='pdf-page'||c.imageReview==='image-required')?'<p class="flag">No rendered preview; inspect the original file for visuals.</p>':''}<p class="flag">${esc(c.imageReview)} · ${esc(c.pinStatus)}</p>${c.headingHint?`<p>Extracted heading hint: <bdi>${esc(c.headingHint)}</bdi></p>`:''}${c.excerpt.trim()?`<details open><summary>Extract from source (not teaching prose)</summary><pre dir="auto">${esc(c.excerpt)}</pre></details>`:'<p>No usable text layer.</p>'}<a href="${esc(pathToFileURL(c.extractPath).href)}">Exact retained extract</a>${c.previewPath?` · <a href="${esc(pathToFileURL(c.previewPath).href)}">Page image preview</a>`:''}</article>`;
const matched=c=>c.pinStatus==='manifest-matched-at-intake';
const reportCounts=g=>{const pdf=(x,f)=>x.cards.filter(c=>f(c)&&c.medium==='pdf-page').length,office=(x,f)=>x.cards.filter(c=>f(c)&&c.medium!=='pdf-page').length;return {verifiedCoursePages:g.reduce((n,x)=>n+pdf(x,matched),0),verifiedOfficeExtracts:g.reduce((n,x)=>n+office(x,matched),0),unverifiedCandidatePages:g.reduce((n,x)=>n+pdf(x,c=>!matched(c)),0),unverifiedOfficeExtracts:g.reduce((n,x)=>n+office(x,c=>!matched(c)),0)};};
function discoveryHtml(unassigned,discovery){
 const items=discovery?.unrouted?discovery.unrouted.map(u=>`<li>${esc(u.rel)} · ${esc(u.reason)}${u.suggestions?.length?` · possible course: ${u.suggestions.map(esc).join(', ')} (unverified guess from folder name)`:' · no course evidence'}</li>`).join(''):unassigned.map(x=>`<li>${esc(x)}</li>`).join('');
 let h=`<ul>${items}</ul>`;
 const rns=discovery?.routedNotSelected??[];
 if(rns.length)h+=`<h2>Other known courses discovered (not selected)</h2><p>Files were counted for discovery only. No pages or extracts from these courses entered course totals.</p><ul>${rns.map(d=>`<li>${esc(d.course)}: ${d.files+(d.excluded??0)} file(s) · ${d.manifestVerified} manifest-verified · ${d.unverifiedCandidates} unverified${[['notVerified','not checked'],['excluded','excluded'],['duplicates','duplicates'],['oversized','oversized'],['conflicts','conflicts']].filter(([key])=>d[key]).map(([key,label])=>` · ${d[key]} ${label}`).join('')}</li>`).join('')}</ul>`;
 const nr=discovery?.notRetained??[];
 if(nr.length)h+=`<h2>Discovered but not retained (${nr.length})</h2><ul>${nr.map(e=>`<li>${esc(e.rel)} · ${esc(e.reason)}${e.kept?` (kept: ${esc(e.kept)})`:''}</li>`).join('')}</ul>`;
 const ex=discovery?.excluded??[];
 if(ex.length){const by={};for(const e of ex){const k=e.ext?`${e.reason}: ${e.ext}`:e.reason;by[k]=(by[k]??0)+1;}
  h+=`<h2>Excluded from discovery (${ex.length})</h2><ul>${Object.entries(by).sort().map(([k,n])=>`<li>${esc(k)}: ${n}</li>`).join('')}</ul><details><summary>Excluded paths</summary><ul>${ex.map(e=>`<li>${esc(e.rel)}</li>`).join('')}</ul></details>`;}
 return h;
}
function renderPlans(dir,gathered,plans,unassigned,discovery){
 const root=[];
 for(const [i,{course,cards,inventory,pinnedShas,warnings}] of gathered.entries()){
  const dst=path.join(dir,course);if(!fs.existsSync(dst))fs.mkdirSync(dst,{mode:0o700});
  const {units,lane}=plans[i];
  const verified=cards.filter(matched), candidates=cards.filter(c=>!matched(c));
  const candidateFiles=inventory.filter(f=>!pinnedShas.has(f.sha256));
  const noPage=candidateFiles.filter(f=>!candidates.some(c=>c.pdfSha256===f.sha256));
  const matchedNoPage=inventory.filter(f=>pinnedShas.has(f.sha256)&&!verified.some(c=>c.pdfSha256===f.sha256));
  const visuals=verified.filter(c=>c.imageReview==='image-required');
  const vPdf=verified.filter(c=>c.medium==='pdf-page').length, vOff=verified.length-vPdf;
  const cPdf=candidates.filter(c=>c.medium==='pdf-page').length, cOff=candidates.length-cPdf;
  const visible=units.map(u=>({...u,cards:u.cards.filter(c=>matched(c)&&c.imageReview!=='image-required')})).filter(u=>u.cards.length);
  for(const u of visible)writePrivateFile(path.join(dst,u.id+'.html'),doc(`Review window ${u.id.slice(5)}`,`<p>Provisional grouping, not a lesson or a lesson title. Review boundaries, diagrams and maths.</p>${u.reviewNote?`<p>Reviewer note: <bdi>${esc(u.reviewNote)}</bdi></p>`:''}`+u.cards.map(cardHtml).join('')));
  const laneHtml=(title,list)=>`<h2>${title}</h2>${list.map(cardHtml).join('')||'<p>No extracts in this lane.</p>'}`;
  writePrivateFile(path.join(dst,'index.html'),doc(course,`<p>${vPdf} manifest-matched PDF pages${vOff?` plus ${vOff} matched slide/Word text extracts`:''}. ${cPdf} PDF page(s)${cOff?` plus ${cOff} slide/Word text extracts`:''} from ${candidateFiles.length} unverified file(s) are excluded from that count. ${visuals.length} matched extracts need visual review because there is no readable text.</p><ul>${visible.map(u=>`<li><a href="${u.id}.html">Review window ${u.id.slice(5)}</a> · ${u.cards.filter(c=>c.medium==='pdf-page').length} PDF page(s) / ${u.cards.filter(c=>c.medium!=='pdf-page').length} Office extract(s) · uncertain boundary</li>`).join('')}</ul>${laneHtml('Unverified discoveries (not assigned to this course)',candidates)}${noPage.length?`<h3>Unverified files without retained extracts</h3><ul>${noPage.map(f=>`<li>${esc(f.relativePath)}</li>`).join('')}</ul>`:''}${matchedNoPage.length?`<h3>Matched files without retained extracts (extraction incomplete at intake)</h3><ul>${matchedNoPage.map(f=>`<li>${esc(f.relativePath)}</li>`).join('')}</ul>`:''}${laneHtml('Matched extracts needing visual review',visuals)}${laneHtml('Other unassigned matched extracts',lane.filter(c=>matched(c)&&c.imageReview!=='image-required'))}${warnings?.length?`<h2>Intake warnings</h2><ul>${warnings.map(w=>`<li>${esc(w.file)} · ${esc(w.reason)}</li>`).join('')}</ul>`:''}`));
  root.push(`<li><a href="${esc(course)}/index.html">${esc(course)}</a>: ${vPdf} manifest-matched PDF pages${vOff?` + ${vOff} matched Office extracts`:""} · ${candidateFiles.length} unverified files / ${cPdf} PDF ${cPdf===1?'page':'pages'}${cOff?` + ${cOff} Office extracts`:""} (excluded)</li>`);

 }
 writePrivateFile(path.join(dir,'index.html'),doc('Course refinement workbooks',`<ul>${root.join('')}</ul><h2>Files with no course assignment (${unassigned.length})</h2><p>These files are not included in any course total. Older runs may not retain routing details.</p>${discoveryHtml(unassigned,discovery)}`));
}
export function buildWorkbook({repo,batch,out,courses,unassigned=[],sourceRoot,resume=false,discovery=null}){
 exact(batch,true);
 if(fs.realpathSync(batch)!==path.resolve(batch)||new Set(courses).size!==courses.length||!courses.length)throw Error('WORKBOOK_INPUT');
 if(sourceRoot)privateOutputRoot(out,repo,sourceRoot,{create:false});
 // Inline output is intentionally restricted to the one dedicated sibling of course extracts.
 safeDest(out,repo,batch);
 if(!fs.existsSync(path.dirname(out)))throw Error('WORKBOOK_OUTPUT_PARENT_MISSING');
 const gathered=[];
 for(const course of courses){
  if(!/^[a-zA-Z0-9][a-zA-Z0-9_-]*$/.test(course)||course==='workbook')throw Error('WORKBOOK_COURSE');
  const dir=exact(path.join(batch,course),true), index=get(exact(path.join(dir,'source-draft.json')));
  if(index.course!==course||index.stage!=='source-draft-only')throw Error('WORKBOOK_INDEX');
  const manifestPath=path.join(repo,'ingest',course,'sources.manifest.json');
  const pins=fs.existsSync(manifestPath)?get(manifestPath).sources:[];
  const pinnedShas=new Set(pins.map(x=>x.sha256));
  const ids=new Set();const cards=[],cores=[];
  for(const p of index.pages){
   const digest=p.sourceSha256, physicalPage=p.physicalPage, id=`${digest}:p${physicalPage}`;
   if(!/^[a-f0-9]{64}$/.test(digest)||!Number.isInteger(physicalPage)||physicalPage<1||ids.has(id))throw Error('WORKBOOK_PAGE_ID');
   ids.add(id);
   const src=index.inventory.find(x=>x.sha256===digest);if(!src)throw Error('WORKBOOK_SOURCE');
   const pin=pins.find(x=>x.sha256===digest);
   if(src.state==='matches-current-manifest'&&!pin)throw Error('WORKBOOK_PIN_CHANGED');
   const stem=`${digest}-p${String(physicalPage).padStart(4,'0')}`;
   if(p.textFile!==`${stem}.txt`||(p.previewFile&&p.previewFile!==`${stem}.png`))throw Error('WORKBOOK_LOCATOR');
   const textPath=exact(path.join(dir,p.textFile)), bytes=fs.readFileSync(textPath);
   if(sha(bytes)!==p.textSha256)throw Error('WORKBOOK_EXTRACT_CHANGED');
   const text=bytes.toString('utf8'), preview=p.previewFile?exact(path.join(dir,p.previewFile)):null;
   const card={medium:p.medium??'pdf-page',id,pdfSha256:digest,physicalPage,file:pin?.file??src.relativePath,pinStatus:pin?'manifest-matched-at-intake':'unverified-source-candidate',textSha256:p.textSha256,headingHint:p.headingHint??null,extractPath:textPath,previewPath:preview,previewSha256:preview?sha(fs.readFileSync(preview)):null,imageReview:!text.trim()?'image-required':'check-original-visuals',excerpt:text.split(/\r?\n/).slice(0,16).join('\n').slice(0,1200),lane:!pin||!text.trim()?'unassigned':'provisional-unit'};
   const {medium:_m,...core}=card;cores.push(core);cards.push(card);
  }
  const sig=sha(JSON.stringify({cards:index.pages.some(p=>p.medium)?cards:cores,inventory:index.inventory,warnings:index.warnings}));
  gathered.push({course,cards,sig,inventory:index.inventory,pinnedShas,warnings:index.warnings});
 }
 const binding={stage:'source-first-workbook',batch,courses:gathered.map(x=>[x.course,x.sig]),unassigned};
 const marker=path.join(out,'workbook-evidence.json');
 if(fs.existsSync(out)){
  exact(out,true);
  if(!resume||!fs.existsSync(marker))throw Error('WORKBOOK_OUTPUT_EXISTS');
  if(JSON.stringify(get(exact(marker)))!==JSON.stringify(binding))throw Error('WORKBOOK_INPUT_CHANGED_NEW_OUTPUT_REQUIRED');
  const plans=gathered.map(g=>validatePlan(get(exact(path.join(exact(path.join(out,g.course),true),'course-plan.json'))),g.course,g.cards));
  const view=fs.mkdtempSync(path.join(out,'view-'));
  renderPlans(view,gathered,plans,unassigned,discovery);
  return {state:'existing-workbook-preserved',view:path.join(view,'index.html'),courses:courses.length,...reportCounts(gathered)};
 }
 // The marker is written last; a failed run is distinguishable from a completed workbook.
 fs.mkdirSync(out,{mode:0o700});
 const plans=[];
 for(const {course,cards,warnings} of gathered){
  const dst=path.join(out,course);fs.mkdirSync(dst,{mode:0o700});
  const units=[];
  for(const card of cards.filter(c=>c.lane==='provisional-unit')){
   let u=units.at(-1);
   if(!u||u.cards.length===4||u.digest!==card.pdfSha256||u.cards.at(-1).physicalPage+1!==card.physicalPage){u={id:`unit-${units.length+1}`,digest:card.pdfSha256,cards:[]};units.push(u);}
   u.cards.push(card);
  }
  const lane=cards.filter(c=>c.lane==='unassigned');
  const plan={stage:'editable-course-plan',publishable:false,course,units:units.map(u=>({id:u.id,boundaries:'uncertain',pageIds:u.cards.map(c=>c.id),reviewNote:''})),unassigned:lane.map(c=>({id:c.id,reason:c.pinStatus!=='manifest-matched-at-intake'?'source-admission-needed':'image-review-required',disposition:'undecided'})),intakeWarnings:warnings};
  write(dst,'source-evidence.json',cards.map(({excerpt,...rest})=>rest));write(dst,'course-plan.json',plan);
  for(const u of units)write(dst,u.id+'.json',{stage:'unreviewed-unit-workbook',publishable:false,windowId:u.id,order:units.indexOf(u)+1,boundaries:'uncertain',explanation:'',workedPractice:'',gapNotes:'',sources:u.cards.map(c=>({id:c.id,physicalPage:c.physicalPage,pdfSha256:c.pdfSha256,textSha256:c.textSha256,excerpt:c.excerpt,disposition:'undecided',reviewNote:''}))});
  plans.push(validatePlan(plan,course,cards));
 }
 renderPlans(out,gathered,plans,unassigned,discovery);
 write(out,'workbook-evidence.json',binding);
 return {state:'workbook-created',view:path.join(out,'index.html'),courses:courses.length,...reportCounts(gathered)};
}

if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 try{
  process.umask(0o077);
  const {values:v,positionals:courses}=parseArgs({allowPositionals:true,options:{batch:{type:'string'},out:{type:'string'},resume:{type:'boolean'}}});
  if(!v.batch||!v.out||!courses.length)throw Error('Usage: source-workbook.mjs --batch RETAINED_RUN --out PRIVATE_DIR [--resume] COURSE_ID [...]');
  const batch=path.resolve(v.batch);
  const inv=get(exact(path.join(batch,'extraction.json')));
  if(inv.stage!=='source-draft-only'||!Array.isArray(inv.unassigned))throw Error('WORKBOOK_BATCH_INDEX');
  console.log(JSON.stringify(buildWorkbook({repo:fileURLToPath(new URL('../../',import.meta.url)),batch,out:path.resolve(v.out),courses,unassigned:inv.unassigned,resume:v.resume,discovery:inv.discovery??null})));
 }catch(e){console.error(e.message);process.exitCode=2;}
}
