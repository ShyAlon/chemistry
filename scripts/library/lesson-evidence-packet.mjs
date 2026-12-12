#!/usr/bin/env node
// Prepare selected evidence for manual lesson authoring. No lesson is generated.
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {parseArgs} from 'node:util';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {createPrivateReport,privateOutputRoot,writePrivateFile} from './private-report.mjs';
import {readBoundedSource} from './bounded-source.mjs';
const repo=fileURLToPath(new URL('../../',import.meta.url));
const sha=b=>createHash('sha256').update(b).digest('hex');
const json=v=>JSON.stringify(v,null,1)+'\n';
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const check=(test,msg)=>{if(!test)throw Error(msg);};
const privateFile=(p,dir=false)=>{const s=fs.lstatSync(p);check(s.uid===process.getuid()&&!(s.mode&0o077)&&(dir?s.isDirectory():s.isFile()),'Evidence must be private and not linked');return p;};
const MIB=1024*1024;
function readCapped(p,max){
 const fd=fs.openSync(p,fs.constants.O_RDONLY|fs.constants.O_NOFOLLOW|fs.constants.O_NONBLOCK);
 try{
  const st=fs.fstatSync(fd);check(st.isFile()&&st.size<=max,'Non-regular or oversized input');
  const b=Buffer.allocUnsafe(st.size);let offset=0;
  while(offset<b.length){const n=fs.readSync(fd,b,offset,b.length-offset,null);check(n>0,'Input size changed');offset+=n;}
  check(!fs.readSync(fd,Buffer.alloc(1),0,1,null),'Input size changed');return b;
 }finally{fs.closeSync(fd);}
}
const get=(f,max)=>JSON.parse(readCapped(f,max).toString('utf8'));
const digest=s=>typeof s==='string'&&/^[a-f0-9]{64}$/.test(s);
const within=(a,b)=>{const r=path.relative(a,b);return r===''||(!path.isAbsolute(r)&&r!=='..'&&!r.startsWith('..'+path.sep));};
const under=fs.realpathSync;
const xmlTextMax=1024*1024;
try{
 process.umask(0o077);
 const {values:v}=parseArgs({options:{batch:{type:'string'},course:{type:'string'},out:{type:'string'},'pdf-dir':{type:'string'},window:{type:'string',multiple:true}}});
 check(v.batch&&v.out&&/^[a-zA-Z0-9][a-zA-Z0-9_-]*$/.test(v.course??'')&&v.window?.length>0&&v.window.length<=8,'Usage: lesson-evidence-packet.mjs --batch RETAINED_RUN --course COURSE --window "manifest PDF filename:3-10" [--window ...] [--pdf-dir LOCAL_PDFS] --out PRIVATE_DIR');
 const batch=privateFile(under(v.batch),true),dir=privateFile(path.join(batch,v.course),true);
 const pdfDir=v['pdf-dir']?under(v['pdf-dir']):null, output=path.resolve(v.out);
 for(const root of [batch,pdfDir,under(repo)].filter(Boolean)){
  check(!within(root,output)&&!within(output,root),'Output must be separate from inputs and repository, not an ancestor or descendant');
 }
 privateOutputRoot(v.out,repo,batch,{create:false});
 const index=get(privateFile(path.join(dir,'source-draft.json')),16*MIB);
 check(index?.stage==='source-draft-only'&&index.course===v.course&&Array.isArray(index.inventory)&&index.inventory.length<=10000&&Array.isArray(index.pages)&&index.pages.length<=24000,'Invalid retained intake index');
 check(index.inventory.every(x=>x&&digest(x.sha256)&&['matches-current-manifest','unverified-source-candidate'].includes(x.state))&&index.pages.every(x=>x&&digest(x.sourceSha256)&&digest(x.textSha256)&&Number.isInteger(x.physicalPage)&&x.physicalPage>=1&&x.physicalPage<=1000&&typeof x.textFile==='string'&&(x.previewFile===undefined||typeof x.previewFile==='string')),'Invalid retained page or inventory schema');
 const manifest=get(path.join(repo,'ingest',v.course,'sources.manifest.json'),2*MIB)?.sources;
 check(Array.isArray(manifest)&&manifest.length<=10000&&manifest.every(x=>x&&typeof x.file==='string'&&digest(x.sha256)),'Invalid source manifest schema');
 const windows=v.window.map(s=>{
  const m=/^([^/\\]+\.pdf):([1-9]\d{0,3})(?:-([1-9]\d{0,3}))?$/i.exec(s);
  check(m,'Invalid page window');let [,file,a,b]=m;const first=Number(a),last=Number(b??a);
  const pins=manifest.filter(p=>p.file===file&&/^[a-f0-9]{64}$/.test(p.sha256));
  check(first<=last&&last<=1000&&pins.length===1,'Window needs an unambiguous manifest PDF and valid pages');
  const hash=pins[0].sha256;check(index.inventory.filter(f=>f.sha256===hash&&f.state==='matches-current-manifest').length===1,'Source was not uniquely retained as manifest-matched');
  return {file,sourceSha256:hash,first,last};
 });
 check(windows.reduce((n,w)=>n+w.last-w.first+1,0)<=24,'Select at most 24 review pages');
 const ids=new Map(),pages=[],seen=new Set();
 for(const w of windows){
  const hash=w.sourceSha256, sourceLabel=ids.get(hash)??`S${ids.size+1}`;ids.set(hash,sourceLabel);
  for(let n=w.first;n<=w.last;n++){
   const id=`${hash}:p${n}`;
   check(!seen.has(id),'Overlapping page windows');seen.add(id);
   const matches=index.pages.filter(x=>x.sourceSha256===hash&&x.physicalPage===n&&(x.medium??'pdf-page')==='pdf-page');
   check(matches.length===1,'Missing or ambiguous retained physical page');
   const p=matches[0],stem=`${hash}-p${String(n).padStart(4,'0')}`;
   check(p.textFile===stem+'.txt'&&(!p.previewFile||p.previewFile===stem+'.png'),'Invalid retained evidence locator');
   const textFile=privateFile(path.join(dir,p.textFile));
   const bytes=readCapped(textFile,xmlTextMax);check(sha(bytes)===p.textSha256,'Retained extract changed');
   pages.push({id,handle:`${sourceLabel}:${n}`,file:w.file,physicalPage:n,textSha256:p.textSha256,text:bytes.toString('utf8'),previewFile:p.previewFile,retainedStem:stem});
  }
 }
 const pngCap=4*1024*1024, hardTotal=16*1024*1024;
 const pngOK=b=>b.length>=24&&b.length<=pngCap&&b.toString('hex',0,8)==='89504e470d0a1a0a'&&b.toString('ascii',12,16)==='IHDR'&&[16,20].every(i=>b.readUInt32BE(i)>0&&b.readUInt32BE(i)<=1600);
 let imageBytes=0;
 for(const [hash] of ids){
  const own=pages.filter(p=>p.id.startsWith(hash+':'));
  let pdf;
  if(pdfDir){
   const file=path.join(pdfDir,own[0].file);
   let st;try{st=fs.lstatSync(file);}catch(e){if(e.code!=='ENOENT')throw e;}
   if(st){check(st.isFile(),'Supplied PDF must be a regular file, not a link');pdf=readBoundedSource(file);check(sha(pdf)===hash,'Local PDF differs from the pinned source: '+own[0].file);}
  }
  for(const p of own){
   let png,why=pdf?'Fresh page render failed.':'Original PDF not available to this packet.';
   if(pdf){
    try{const b=execFileSync('pdftoppm',['-f',String(p.physicalPage),'-l',String(p.physicalPage),'-scale-to','1200','-png','-singlefile','-'],{input:pdf,timeout:15000,maxBuffer:pngCap,stdio:['pipe','pipe','pipe']});if(pngOK(b)){png=b;p.visual='fresh-render-from-matched-pdf';}else why='Fresh preview was invalid or oversized.';}
    catch{ /* A bounded saved preview may still be available below. */ }
   }
   if(!png&&p.previewFile){
    const f=path.join(dir,p.previewFile);
    let st;try{st=fs.lstatSync(f);}catch(e){if(e.code!=='ENOENT')throw e;}
    if(!st)why+=' Saved preview file is missing.';
    else {
     privateFile(f);
     if(st.size>pngCap)why+=' Saved preview exceeded the size limit.';
     else {const b=readCapped(f,pngCap);if(pngOK(b)){png=b;p.visual='retained-preview-not-reverified-against-pdf';p.visualNote=why;}else why+=' Saved preview is invalid.';}
    }
   }
   if(png&&imageBytes+png.length<=hardTotal){imageBytes+=png.length;p.image=png;}
   else {p.visual='missing-visual-review-required';p.visualNote=png?'Packet image budget reached.':why;}

  }
 }
 const evidence=pages.map(({text,image,previewFile,retainedStem,...p})=>({...p,...(image?{imageSha256:sha(image)}:{})}));
 const skeleton=Object.fromEntries(['objectives','explanation','examples','practice','answers','gaps'].map(key=>[key,[{kind:'',text:'',refs:[]}]]));
 const outline={origin:'evidence-outline-not-a-lesson',title:'',scope:{windows:windows.map(({file,...w})=>w),included:'',excluded:''},...skeleton,figures:[{file:'',title:'',kind:'',refs:[],beforeExplanation:0,alt:'',purpose:''}],referenceHandles:Object.fromEntries(evidence.map(p=>[p.handle,p.id])),review:{status:'pending',claims:'Compare every claim and calculation with its evidence.',figures:'Inspect original visuals, author figures and check scientific meaning, legibility and alt text.'}};
 const visualLabel={'fresh-render-from-matched-pdf':'Rendered from the hash-matched original PDF','retained-preview-not-reverified-against-pdf':'Saved preview only; not checked against the original PDF','missing-visual-review-required':'No page image available. Open the original PDF to check equations and diagrams.'};
 const body=pages.map(p=>`<article><h2>${esc(p.handle)} · <bdi>${esc(p.file)}</bdi></h2><p>Copyable reference: <code>${esc(p.id)}</code></p><div class="pair"><div><h3>Raw text extract</h3><p>Potentially lossy or reordered. Use the page image to check equations and diagrams.</p><pre>${esc(p.text||'No retained text. Inspect the original.')}</pre></div><div>${p.image?`<img alt="Source render for ${esc(p.handle)}" src="data:image/png;base64,${p.image.toString('base64')}">`:''}<p>${esc(visualLabel[p.visual])}${p.visualNote?' '+esc(p.visualNote):''}</p></div></div></article>`).join('');
 const html=`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; img-src data:"><title>Lesson evidence packet</title><style>body{font:16px/1.5 system-ui;max-width:1150px;margin:1.5rem auto;padding:0 1rem;background:#f5f7fa;color:#15283d}article{padding:1rem;background:white;border:1px solid #d6e1ed;margin-block:1rem}h2{font-size:1.1rem}img{width:100%;height:auto}pre,code{white-space:pre-wrap;overflow-wrap:anywhere}pre{margin:0;padding:1rem;background:#f2f6fb} .pair{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:1rem}.warn{background:#fff0ca;padding:.75rem}@media(max-width:730px){.pair{grid-template-columns:1fr}}</style><h1>Lesson evidence packet</h1><p class="warn">Source review only. This is not a lesson. No claims, prose, or teaching figures were authored or approved.</p>${body}`;
 const files={'evidence.html':html,'evidence.json':json({stage:'evidence-preparation-only',publishable:false,course:v.course,windows,evidence}),'outline.json':json(outline)};
 check(Object.values(files).reduce((sum,s)=>sum+Buffer.byteLength(s),0)<=40*MIB,'Final packet exceeds 40 MiB; use fewer pages');
 const out=createPrivateReport(v.out,repo,batch);
 for(const [name,data] of Object.entries(files))writePrivateFile(path.join(out,name),data);
 console.log(json({stage:'evidence-preparation-only',out,selectedPages:pages.length,freshVisuals:pages.filter(p=>p.visual==='fresh-render-from-matched-pdf').length,missingVisuals:pages.filter(p=>!p.image).length,retainedUnverifiedVisuals:pages.filter(p=>p.visual==='retained-preview-not-reverified-against-pdf').length,authoredByCLI:false}));
}catch(e){console.error(e.message);process.exitCode=1;}
