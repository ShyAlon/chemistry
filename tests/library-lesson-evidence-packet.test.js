import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
const sha=b=>createHash('sha256').update(b).digest('hex');
const root=fileURLToPath(new URL('../',import.meta.url));
const filename='Synthetic notes.pdf', pdf=Buffer.from('synthetic PDF bytes for hash check');
const h=sha(pdf),text='Synthetic formula <x> & diagram';
const png=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aG3sAAAAASUVORK5CYII=','base64');
const json=(p,x)=>fs.writeFileSync(p,JSON.stringify(x),{mode:0o600});
function setup(t){
 const d=fs.mkdtempSync(path.join(fs.realpathSync(os.tmpdir()),'packet-'));
 t.after(()=>fs.rmSync(d,{recursive:true,force:true}));
 const repo=path.join(d,'repo'),batch=path.join(d,'retained'),source=path.join(d,'pdf'),dest=path.join(d,'out'),dir=path.join(batch,'sample'),lib=path.join(repo,'scripts/library');
 for(const p of [path.join(repo,'ingest/sample'),lib,dir,source])fs.mkdirSync(p,{recursive:true,mode:0o700});
 for(const f of ['lesson-evidence-packet.mjs','bounded-source.mjs','private-report.mjs'])fs.copyFileSync(path.join(root,'scripts/library',f),path.join(lib,f));
 const manifest=path.join(repo,'ingest/sample/sources.manifest.json'),index=path.join(dir,'source-draft.json');
 json(manifest,{sources:[{file:filename,sha256:h}]});
 const stem=`${h}-p0001`,extract=path.join(dir,stem+'.txt'),preview=path.join(dir,stem+'.png');
 const model={course:'sample',stage:'source-draft-only',inventory:[{sha256:h,state:'matches-current-manifest'}],pages:[{sourceSha256:h,textSha256:sha(text),physicalPage:1,medium:'pdf-page',textFile:stem+'.txt',previewFile:stem+'.png'}]};
 json(index,model);fs.writeFileSync(extract,text,{mode:0o600});fs.writeFileSync(path.join(source,filename),pdf,{mode:0o600});
 const run=(opts={})=>spawnSync(process.execPath,[path.join(lib,'lesson-evidence-packet.mjs'),'--batch',batch,'--course','sample','--window',opts.window??filename+':1','--out',opts.dest??dest,...(opts.original?['--pdf-dir',source]:[]),...(opts.extra??[])],{encoding:'utf8',env:{...process.env,PATH:path.join(d,'no-tools')}});
 return {batch,source,dest,index,manifest,extract,preview,model,run,d};
}
const read=r=>{assert.equal(r.status,0,r.stderr);const res=JSON.parse(r.stdout);return [res,fs.readFileSync(path.join(res.out,'evidence.html'),'utf8'),JSON.parse(fs.readFileSync(path.join(res.out,'evidence.json'),'utf8')),JSON.parse(fs.readFileSync(path.join(res.out,'outline.json'),'utf8'))];};
test('packet reports fallback as unverified and leaves an empty manual outline',t=>{
 const f=setup(t);fs.writeFileSync(f.preview,png,{mode:0o600});
 const [r,html,e,outline]=read(f.run({original:true}));
 assert.deepEqual([r.selectedPages,r.freshVisuals,r.retainedUnverifiedVisuals,r.missingVisuals,r.authoredByCLI],[1,0,1,0,false]);
 assert.match(html,/Raw text extract/);assert.match(html,/not a lesson/);assert.match(html,/&lt;x&gt; &amp; diagram/);assert.match(html,/not checked against the original PDF/);
 assert.deepEqual(outline.referenceHandles,{'S1:1':`${h}:p1`});assert.equal(outline.explanation[0].text,'');assert.equal(outline.review.status,'pending');assert.equal(e.evidence[0].imageSha256,sha(png));
 assert.equal(fs.statSync(r.out).mode&0o777,0o700);for(const n of fs.readdirSync(r.out))assert.equal(fs.statSync(path.join(r.out,n)).mode&0o777,0o600);
});
test('absent, invalid or oversized preview leaves valid source text usable',t=>{
 const f=setup(t);let [r,,e]=read(f.run());assert.equal(r.missingVisuals,1);assert.match(e.evidence[0].visualNote,/missing/);assert.match(fs.readFileSync(path.join(r.out,"evidence.html"),"utf8"),/Open the original PDF/);
 fs.writeFileSync(f.preview,'not an image',{mode:0o600});[r,,e]=read(f.run());assert.equal(r.missingVisuals,1);assert.match(e.evidence[0].visualNote,/invalid/);
 fs.truncateSync(f.preview,4*1024*1024+1);[r,,e]=read(f.run());assert.equal(r.missingVisuals,1);assert.match(e.evidence[0].visualNote,/size limit/);
});
test('packet refuses wrong input bytes, bad windows, unsafe outputs and oversized metadata',t=>{
 const f=setup(t);const reject=(r,why)=>{assert.notEqual(r.status,0);assert.match(r.stderr,why);assert.equal(fs.existsSync(f.dest),false);};
 reject(f.run({window:filename+':2'}),/Missing or ambiguous/);
 reject(f.run({extra:['--window',filename+':1']}),/Overlapping/);
 reject(f.run({window:filename+':1-25'}),/at most 24/);
 for(const dest of [f.batch,path.join(f.batch,'out'),f.source,f.d])reject(f.run({dest,original:true}),/not an ancestor or descendant/);
 fs.symlinkSync(f.batch,f.dest);const link=f.run({dest:path.join(f.dest,'out')});assert.match(link.stderr,/symlink/);fs.unlinkSync(f.dest);
 fs.symlinkSync(f.extract,f.preview);reject(f.run(),/not linked/);fs.unlinkSync(f.preview);
 fs.writeFileSync(path.join(f.source,filename),'changed');reject(f.run({original:true}),/differs from the pinned/);
 fs.writeFileSync(f.extract,'changed');reject(f.run(),/Retained extract changed/);fs.writeFileSync(f.extract,text);
 fs.truncateSync(f.manifest,2*1024*1024+1);reject(f.run(),/oversized input/);json(f.manifest,{sources:[{file:filename,sha256:h}]});
 fs.truncateSync(f.index,16*1024*1024+1);reject(f.run(),/oversized input/);
 f.model.pages[0].textSha256='wrong';json(f.index,f.model);reject(f.run(),/Invalid retained page or inventory schema/);
});
test('packet checks escaped output byte size before creating a destination',t=>{
 const f=setup(t), chunk='&'.repeat(1024*1024), parent=path.dirname(f.extract);
 f.model.pages=Array.from({length:9},(_,i)=>{
  const physicalPage=i+1,textFile=`${h}-p${String(physicalPage).padStart(4,'0')}.txt`;
  fs.writeFileSync(path.join(parent,textFile),chunk,{mode:0o600});
  return {sourceSha256:h,textSha256:sha(chunk),physicalPage,medium:'pdf-page',textFile};
 });
 json(f.index,f.model);const r=f.run({window:filename+':1-9'});assert.notEqual(r.status,0);assert.match(r.stderr,/Final packet exceeds 40 MiB/);assert.equal(fs.existsSync(f.dest),false);
});
