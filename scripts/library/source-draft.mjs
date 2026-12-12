// Cold source intake, separate from the trusted evidence store and release maps.
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {writePrivateFile} from './private-report.mjs';
import {BLOCKED_SOURCE} from '../import-lib.mjs';
import {readBoundedSource} from './bounded-source.mjs';
import {docxText,pptxTexts} from './ooxml-text.mjs';
const PREVIEW_DIMENSION=1600, PREVIEW_BYTES=8*1024*1024, COURSE_PREVIEW_BYTES=64*1024*1024;
const run=(tool,args,input,{encoding='utf8',maxBuffer=1024*1024}={})=>execFileSync(tool,args,{input,encoding,maxBuffer,timeout:20000,env:{...process.env,LC_ALL:'C'},stdio:['pipe','pipe','pipe']});
function pdfPreview(bytes,i){
 const png=run('pdftoppm',['-f',String(i),'-l',String(i),'-scale-to',String(PREVIEW_DIMENSION),'-png','-singlefile','-'],bytes,{encoding:'buffer',maxBuffer:PREVIEW_BYTES});
 if(png.length<24||png.length>PREVIEW_BYTES||png.toString('hex',0,8)!=='89504e470d0a1a0a'||png.toString('ascii',12,16)!=='IHDR')throw Error('Invalid bounded PNG preview');
 for(const offset of [16,20]){const n=png.readUInt32BE(offset);if(n<1||n>PREVIEW_DIMENSION)throw Error('PDF preview exceeds the rendered dimension limit');}
 return png;
}
const json=(p,data)=>writePrivateFile(p,JSON.stringify(data,null,1)+'\n');
export function sourceDraft({dest,source,course,files,pins}){
 const warnings=[],pages=[],inventory=[];
 const clock=Date.now();let previewBytes=0;
 for(const f of files.filter(f=>!f.duplicateOf).sort((a,b)=>a.rel.localeCompare(b.rel))){
  if(BLOCKED_SOURCE.test(f.rel)){warnings.push({file:f.rel,reason:'Excluded by course source policy'});continue;}
  const p=path.join(source,f.rel),key=f.sha256;
  if(f.oversized||!key){warnings.push({file:f.rel,reason:f.notReal??'Expected a regular file up to 128 MiB'});continue;}
  let bytes;
  try{bytes=readBoundedSource(p);}catch{warnings.push({file:f.rel,reason:'Source could not be read within the size limit'});continue;}
  const hash=createHash('sha256').update(bytes).digest('hex');
  if(hash!==key)throw new Error('Source changed after scan: '+f.rel);
  const state=pins.some(s=>s.sha256===key)?'matches-current-manifest':'unverified-source-candidate';
  const entry={relativePath:f.rel,sha256:key,kindHint:f.kind,state,extractedPages:0};inventory.push(entry);
  if(!f.scanned){warnings.push({file:f.rel,reason:f.notReal??`Not extractable (${f.ext}); convert or handle separately`});continue;}
  const addPage=(text,i,renderPreview,medium)=>{
   if(Date.now()-clock>=300000)throw new Error('Extraction time budget exceeded; use a smaller local batch');
   const name=`${key}-p${String(i).padStart(4,'0')}.txt`;
   writePrivateFile(path.join(dest,name),text);
   const hint=text.split('\n').map(s=>s.trim()).find(s=>/\p{L}/u.test(s))?.slice(0,120)??null;
   const page={sourceSha256:key,physicalPage:i,medium,role:'unclassified',headingHint:hint,textSha256:createHash('sha256').update(text).digest('hex'),needsImageCheck:!text.trim(),textFile:name,topicId:null,reviewNote:''};
   pages.push(page);
   if(page.needsImageCheck&&renderPreview){
    const stem=name.slice(0,-4);
    try{if(previewBytes>=COURSE_PREVIEW_BYTES)throw Error('Course preview budget exhausted');const png=pdfPreview(bytes,i);if(previewBytes+png.length>COURSE_PREVIEW_BYTES)throw Error('Course preview budget exhausted');writePrivateFile(path.join(dest,stem+'.png'),png);previewBytes+=png.length;page.previewFile=stem+'.png';}
    catch{warnings.push({file:f.rel,reason:`Page ${i}: bounded preview unavailable; inspect the original for visuals`});}
   }
   entry.extractedPages++;
  };
  if(f.ext==='.docx'||f.ext==='.pptx'){
   try{
    const texts=f.ext==='.docx'?[docxText(bytes)]:pptxTexts(bytes);
    texts.forEach((text,i)=>{if(text.trim()||f.ext==='.pptx')addPage(text,i+1,false,f.ext==='.docx'?'word-extract':'slide');});
    if(!texts.some(t=>t.trim()))warnings.push({file:f.rel,reason:'No readable text (image-only or unsupported content)'});
   }catch(e){warnings.push({file:f.rel,reason:`${f.ext.slice(1).toUpperCase()} extraction failed: ${e.message.split('\n')[0]}`});}
   continue;
  }
  if(f.ext!=='.pdf'){warnings.push({file:f.rel,reason:f.notReal??`Not extractable (${f.ext}); convert or handle separately`});continue;}
  try{
   const n=Number(run('pdfinfo',['-'],bytes).match(/^Pages:\s+(\d+)$/m)?.[1]);
   if(!Number.isInteger(n)||n<1||n>1000)throw new Error('PDF must have 1–1000 readable pages');
   for(let i=1;i<=n;i++)addPage(run('pdftotext',['-f',String(i),'-l',String(i),'-layout','-enc','UTF-8','-nopgbrk','-','-'],bytes),i,true,'pdf-page');
  }catch(e){warnings.push({file:f.rel,reason:e.message.split('\n')[0]});}
 }
 const draft={stage:'source-draft-only',course,notice:'No teaching content, approval, coverage, or review is inferred. Page headings come from the text layer and can be wrong. Inspect original images before classifying pages; text can omit equations, diagrams and scanned pages.',inventory,pages,warnings,topicPlan:[]};
 json(path.join(dest,'source-draft.json'),draft);
 const pinned=new Set(inventory.filter(f=>f.state==='matches-current-manifest').map(f=>f.sha256));
 const verified=pages.filter(p=>pinned.has(p.sourceSha256)), candidates=pages.filter(p=>!pinned.has(p.sourceSha256));
 const pdf=a=>a.filter(p=>p.medium==='pdf-page').length, office=a=>a.length-pdf(a);
 return {course,verifiedSourceFiles:inventory.filter(f=>pinned.has(f.sha256)).length,verifiedCoursePages:pdf(verified),verifiedOfficeExtracts:office(verified),verifiedPagesWithoutText:verified.filter(p=>p.medium==='pdf-page'&&p.needsImageCheck).length,unverifiedSourceCandidates:inventory.filter(f=>!pinned.has(f.sha256)).length,unverifiedCandidatePages:pdf(candidates),unverifiedOfficeExtracts:office(candidates),warnings:warnings.length,teachingTopicsAuthored:0};
}
