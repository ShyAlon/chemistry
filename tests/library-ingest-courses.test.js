import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {deflateRawSync} from 'node:zlib';
import {crc32,docxText,pptxTexts} from '../scripts/library/ooxml-text.mjs';
const script=fileURLToPath(new URL('../scripts/library/ingest-courses.mjs',import.meta.url));
const makePdf = (opts={}) => {
  const stream = opts.blank?'': 'BT /F1 12 Tf 10 140 Td (Synthetic test page) Tj ET';
  const objects = ['<< /Type /Catalog /Pages 2 0 R >>', '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${opts.dim??'240 180'}] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>`,
    `<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`, '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>'];
  let s = '%PDF-1.4\n';
  const offsets = objects.map((o,i) => {const offset = s.length;s += `${i+1} 0 obj\n${o}\nendobj\n`;return offset;});
  return s + `xref\n0 6\n0000000000 65535 f \n${offsets.map(n => `${String(n).padStart(10,'0')} 00000 n \n`).join('')}trailer\n<< /Root 1 0 R /Size 6 >>\nstartxref\n${s.length}\n%%EOF\n`;
};
const poppler=['pdfinfo','pdftotext','pdftoppm'].every(x=>spawnSync(x,['-v']).status===0);
function setup(t){
 const root=fs.mkdtempSync(path.join(fs.realpathSync(os.tmpdir()),'spectra-batch-'));
 t.after(()=>fs.rmSync(root,{recursive:true,force:true}));
 const sources=path.join(root,'sources'),out=path.join(root,'out'),aliases=path.join(root,'aliases.json');
 fs.mkdirSync(path.join(sources,'One'),{recursive:true});fs.mkdirSync(path.join(sources,'Two'));
 fs.writeFileSync(path.join(sources,'One','lecture.pdf'),makePdf());
 fs.writeFileSync(path.join(sources,'Two','lecture.pdf'),makePdf().replace('Synthetic test page','Different test page'));
 fs.writeFileSync(aliases,JSON.stringify({courses:{new1:{title:'One',folders:['One']},new2:{title:'Two',folders:['Two'],prefixes:['outside']}}}));
 const invoke=(more,opts={})=>spawnSync(process.execPath,[script,'--source-only','--sources',sources,'--out',opts.out??out,'--aliases',aliases,...more],{encoding:'utf8'});
 return {sources,out,invoke};
}
test('source-only stages editable extracts for multiple entirely new course IDs and never authors lessons',{skip:!poppler},t=>{
 const {invoke}=setup(t),r=invoke(['new1','new2']);assert.equal(r.status,0,r.stderr);
 const out=JSON.parse(r.stdout),report=JSON.parse(fs.readFileSync(path.join(out.out,'run.json')));assert.equal(report.stage,'source-draft-only');
 assert.deepEqual(out.summary.map(c=>[c.course,c.unverifiedCandidatePages,c.unverifiedSourceCandidates,c.teachingTopicsAuthored]),[['new1',1,1,0],['new2',1,1,0]]);
 assert.equal(fs.statSync(out.out).mode&0o077,0);
 for(const c of out.summary){const dir=path.join(out.out,c.course),draft=JSON.parse(fs.readFileSync(path.join(dir,'source-draft.json')));assert.deepEqual(draft.topicPlan,[]);assert.equal(draft.pages[0].role,'unclassified');assert.equal(draft.pages[0].topicId,null);assert.match(fs.readFileSync(path.join(dir,draft.pages[0].textFile),'utf8'),/test page/);assert.equal(fs.existsSync(path.join(dir,'staged')),false);}
});
test('source-only rejects output inside source folders and unknown course IDs before creating output',t=>{
 const {invoke,sources,out}=setup(t);const bad=path.join(sources,'bad');
 assert.equal(invoke(['new1'],{out:bad}).status,2);assert.equal(fs.existsSync(bad),false);
 assert.equal(invoke(['unknown']).status,2);assert.equal(fs.existsSync(out),false);
});


test('edited grouping cannot promote an unverified page into a course window', {skip:!poppler},t=>{
 const {invoke,sources}=setup(t),r=invoke(['new1']);assert.equal(r.status,0,r.stderr);
 fs.rmSync(sources,{recursive:true,force:true});
 const {out}=JSON.parse(r.stdout), wb=path.join(out,'workbook'), file=path.join(wb,'new1','course-plan.json');
 const plan=JSON.parse(fs.readFileSync(file,'utf8'));const page=plan.unassigned.pop();
 plan.units.push({id:'unit-88',pageIds:[page.id],reviewNote:'Hand-edited note'});fs.writeFileSync(file,JSON.stringify(plan));const before=fs.readFileSync(file);
 const refresh=()=>spawnSync(process.execPath,[fileURLToPath(new URL('../scripts/library/source-workbook.mjs',import.meta.url)),'--batch',out,'--out',wb,'--resume','new1'],{encoding:'utf8'});
 const update=refresh();assert.equal(update.status,0,update.stderr);const {view}=JSON.parse(update.stdout);
 const course=fs.readFileSync(path.join(path.dirname(view),'new1','index.html'),'utf8');
 assert.doesNotMatch(course,/Review window 88/);assert.match(course,/0 manifest-matched PDF pages/);assert.match(course,/1 PDF page\(s\) from 1 unverified file/);assert.match(course,/Extracted heading hint/);assert.equal(fs.existsSync(path.join(path.dirname(view),'new1','unit-88.html')),false);assert.deepEqual(fs.readFileSync(file),before);
 plan.unassigned.push(page);fs.writeFileSync(file,JSON.stringify(plan));const count=fs.readdirSync(wb).length;assert.equal(refresh().status,2);assert.equal(fs.readdirSync(wb).length,count);
});

test('workbook routes hint conflicts and known wrong-course files to discovery rather than course totals',async t=>{
 const {sources}=setup(t);
 const {scan,loadAliases}=await import('../scripts/library/scan.mjs');
 const {createHash}=await import('node:crypto');
 const root=path.join(sources,'routing');fs.mkdirSync(path.join(root,'Inorganic'),{recursive:true});
 const wrong=makePdf(),unknown=wrong.replace('Synthetic test page','Different test page');
 fs.writeFileSync(path.join(root,'Inorganic','wrong.pdf'),wrong);fs.writeFileSync(path.join(root,'Inorganic','gc1 - unknown.pdf'),unknown);
 const aliases=loadAliases(fileURLToPath(new URL('../scripts/library/aliases.json',import.meta.url)));
 const r=scan(root,aliases,{'solid-state':[{file:'matched.pdf',sha256:createHash('sha256').update(wrong).digest('hex')}]},{allowUnassigned:true,workbookMembership:true});
 assert.deepEqual(r.errors,[]);assert.deepEqual(r.files.map(f=>f.quarantine).sort(),['folder-prefix-conflict','manifest-route-conflict']);assert.ok(r.files.every(f=>f.course===null));
});

test('wide-net discovery accounts for unselected courses, unrouted files and exclusions',{skip:!poppler},t=>{
 const {invoke,sources}=setup(t);
 fs.mkdirSync(path.join(sources,'One Archive'));fs.writeFileSync(path.join(sources,'One Archive','extra.pdf'),makePdf());
 fs.writeFileSync(path.join(sources,'One','notes.xyz'),'x');
 const other=path.join(sources,'Two');
 fs.writeFileSync(path.join(other,'private-notes.xyz'),'x');
 fs.writeFileSync(path.join(other,'~$private.docx'),'x');
 fs.writeFileSync(path.join(sources,'One','outside - private-conflict.xyz'),'x');
 fs.writeFileSync(path.join(sources,'One','~$outside - private-temp.docx'),'x');
 fs.copyFileSync(path.join(other,'lecture.pdf'),path.join(other,'private-copy.pdf'));
 fs.writeFileSync(path.join(other,'private-large.pdf'),'');fs.truncateSync(path.join(other,'private-large.pdf'),129*1024*1024);
 const r=invoke(['new1']);assert.equal(r.status,0,r.stderr);
 const {out}=JSON.parse(r.stdout),report=JSON.parse(fs.readFileSync(path.join(out,'run.json'),'utf8'));
 assert.deepEqual(report.discovery.routedNotSelected.map(d=>[d.course,d.files,d.manifestVerified,d.unverifiedCandidates]),[['new2',3,0,2]]);
 assert.deepEqual(report.discovery.unrouted.map(u=>[u.rel,u.reason,u.suggestions]),[['One Archive/extra.pdf','no-course-evidence',['new1']]]);
 assert.deepEqual(report.discovery.excluded,[{rel:'One/notes.xyz',reason:'unsupported-extension',ext:'.xyz'}]);
 const top=fs.readFileSync(path.join(out,'workbook','index.html'),'utf8');
 assert.match(top,/Other known courses discovered \(not selected\)/);assert.match(top,/new2: 7 file\(s\) · 0 manifest-verified · 2 unverified · 1 not checked · 4 excluded · 1 duplicates · 1 oversized/);
 for(const p of ['run.json','extraction.json','workbook/index.html','workbook/new1/index.html'])assert.doesNotMatch(fs.readFileSync(path.join(out,p),'utf8'),/Two\/|private-(notes|copy|large|temp|conflict)|private\.docx/);
 assert.match(top,/One Archive\/extra\.pdf · no-course-evidence · possible course: new1/);assert.match(top,/Excluded from discovery \(1\)/);assert.match(top,/unsupported-extension: \.xyz: 1/);
});

const makeZip=(files,lieSizes=false)=>{const chunks=[],central=[];let off=0;
 for(const [name,data,declared,deflate] of files){const nb=Buffer.from(name),d=Buffer.from(data),packed=deflate?deflateRawSync(d):d;const cs=declared??(lieSizes?100*1024*1024:d.length),crc=crc32(d);
  const lh=Buffer.alloc(30);lh.writeUInt32LE(0x04034b50,0);lh.writeUInt16LE(20,4);lh.writeUInt32LE(crc,14);lh.writeUInt16LE(deflate?8:0,8);lh.writeUInt32LE(packed.length,18);lh.writeUInt32LE(cs,22);lh.writeUInt16LE(nb.length,26);
  const cd=Buffer.alloc(46);cd.writeUInt32LE(0x02014b50,0);cd.writeUInt16LE(20,6);cd.writeUInt32LE(crc,16);cd.writeUInt16LE(deflate?8:0,10);cd.writeUInt32LE(packed.length,20);cd.writeUInt32LE(cs,24);cd.writeUInt16LE(nb.length,28);cd.writeUInt32LE(off,42);
  central.push(Buffer.concat([cd,nb]));chunks.push(Buffer.concat([lh,nb,packed]));off+=30+nb.length+packed.length;}
 const cd=Buffer.concat(central),eo=Buffer.alloc(22);eo.writeUInt32LE(0x06054b50,0);eo.writeUInt16LE(central.length,8);eo.writeUInt16LE(central.length,10);eo.writeUInt32LE(cd.length,12);eo.writeUInt32LE(off,16);
 return Buffer.concat([...chunks,cd,eo]);};

test('docx and pptx text is extracted locally; unsupported or image-only files are explicit',{skip:!poppler},t=>{
 const {invoke,sources}=setup(t);
 fs.writeFileSync(path.join(sources,'One','hw.docx'),makeZip([['word/document.xml','<w:p><w:t>Hello docx</w:t></w:p><w:p><w:t>second para</w:t></w:p>']]));
 fs.writeFileSync(path.join(sources,'One','slides.pptx'),makeZip([['ppt/slides/slide2.xml','<a:p><a:t>Slide two</a:t></a:p>'],['ppt/slides/slide1.xml','<a:p><a:t>Slide one</a:t></a:p>'],['ppt/slides/slide10.xml','<a:p><a:t></a:t></a:p>'],['ppt/presentation.xml','<p:sldId r:id="r2"/><p:sldId r:id="r1"/><p:sldId r:id="r10"/>'],['ppt/_rels/presentation.xml.rels',[1,2,10].map(n=>`<Relationship Id="r${n}" Type="x/slide" Target="slides/slide${n}.xml"/>`).join('')]]));
 fs.writeFileSync(path.join(sources,'One','empty.docx'),makeZip([['word/document.xml','<w:p></w:p>']]));
 fs.writeFileSync(path.join(sources,'Two','old.doc'),Buffer.from([0xD0,0xCF,0x11,0xE0,1,2,3]));
 const r=invoke(['new1','new2']);assert.equal(r.status,1,r.stderr); // warnings: empty docx + legacy .doc
 const {out}=JSON.parse(r.stdout);
 const d1=JSON.parse(fs.readFileSync(path.join(out,'new1','source-draft.json'),'utf8'));
 const byFile=f=>d1.pages.filter(p=>p.sourceSha256===d1.inventory.find(x=>x.relativePath===f)?.sha256);
 const hw=byFile('One/hw.docx');assert.equal(hw.length,1);assert.match(fs.readFileSync(path.join(out,'new1',hw[0].textFile),'utf8'),/Hello docx\nsecond para/);
 const sl=byFile('One/slides.pptx');assert.deepEqual(sl.map(p=>[p.physicalPage,p.headingHint??'',p.needsImageCheck,p.previewFile??null]),[[1,'Slide two',false,null],[2,'Slide one',false,null],[3,'',true,null]]);
 assert.equal(byFile('One/empty.docx').length,0);
 assert.equal(hw[0].medium,'word-extract');assert.deepEqual(sl.map(p=>p.medium),['slide','slide','slide']);
 const s1=JSON.parse(r.stdout).summary.find(c=>c.course==='new1');
 assert.deepEqual([s1.unverifiedCandidatePages,s1.unverifiedOfficeExtracts],[1,4]);
 assert.match(fs.readFileSync(path.join(out,'workbook','index.html'),'utf8'),/0 manifest-matched PDF pages.*1 PDF page \+ 4 Office extracts/);
 assert.match(fs.readFileSync(path.join(out,'workbook','new1','index.html'),'utf8'),/whole-document text extract.*No rendered preview/);
 assert.ok(d1.warnings.some(w=>w.file==='One/empty.docx'&&/No readable text/.test(w.reason)));
 const d2=JSON.parse(fs.readFileSync(path.join(out,'new2','source-draft.json'),'utf8'));
 assert.equal(d2.pages.length,1); // only the pdf
 assert.ok(d2.warnings.some(w=>w.file==='Two/old.doc'&&/Not extractable/.test(w.reason)));
});

test('corrupt, oversized and duplicate discoveries fail explicitly and stay visible',{skip:!poppler},t=>{
 const {invoke,sources}=setup(t);
 const bad=Buffer.from(makeZip([['word/document.xml','<w:p><w:t>ok</w:t></w:p>']]));bad[55]^=0xFF;
 fs.writeFileSync(path.join(sources,'One','corrupt.docx'),bad);
 fs.writeFileSync(path.join(sources,'One','bloated.docx'),makeZip([['word/document.xml','<w:p><w:t>ok</w:t></w:p>']],true));
 const big=path.join(sources,'One','big.pdf');fs.writeFileSync(big,makePdf());fs.truncateSync(big,129*1024*1024);
 fs.writeFileSync(path.join(sources,'One','copy.pdf'),fs.readFileSync(path.join(sources,'One','lecture.pdf')));
 const r=invoke(['new1']);assert.equal(r.status,1,r.stderr);
 const {out}=JSON.parse(r.stdout),report=JSON.parse(fs.readFileSync(path.join(out,'run.json'),'utf8'));
 const nr=report.discovery.notRetained;
 assert.ok(nr.some(e=>e.rel==='One/big.pdf'&&e.reason==='over 128 MiB'),JSON.stringify(nr));
 assert.ok(nr.some(e=>e.reason==='exact duplicate'&&e.kept),JSON.stringify(nr));
 const d1=JSON.parse(fs.readFileSync(path.join(out,'new1','source-draft.json'),'utf8'));
 assert.ok(d1.warnings.some(w=>w.file==='One/corrupt.docx'&&/CRC mismatch/.test(w.reason)),JSON.stringify(d1.warnings));
 assert.ok(d1.warnings.some(w=>w.file==='One/bloated.docx'&&/too large/.test(w.reason)),JSON.stringify(d1.warnings));
 assert.ok(d1.warnings.some(w=>w.file==='One/big.pdf'&&/128 MiB/.test(w.reason)),JSON.stringify(d1.warnings));
 const top=fs.readFileSync(path.join(out,'workbook','index.html'),'utf8');
 assert.match(top,/Discovered but not retained \(2\)/);assert.match(top,/over 128 MiB/);assert.match(top,/exact duplicate/);
});

test('OOXML bounds actual inflate output as well as declared total and source reads', async t=>{
 assert.throws(()=>docxText(makeZip([['word/document.xml','longer than the declared size',1,true]])),/expanded entry exceeds/);
 const part=Buffer.alloc(64*1024*1024);
 assert.throws(()=>docxText(makeZip([['part1',part,undefined,true],['part2',part,undefined,true],['part3','x']])),/expanded archive too large/);
 const oversized=Buffer.alloc(128*1024*1024+1);assert.throws(()=>docxText(oversized),/archive too large/);
 const {sources}=setup(t), f=path.join(sources,'One','big.docx');fs.writeFileSync(f,'');fs.truncateSync(f,128*1024*1024+1);
 const {scan,loadAliases}=await import('../scripts/library/scan.mjs');
 const r=scan(sources,loadAliases(path.join(path.dirname(sources),'aliases.json')),{}, {allowUnassigned:true,workbookMembership:true});
 const big=r.files.find(x=>x.rel.endsWith('big.docx'));assert.equal(big.sha256,undefined);assert.equal(big.oversized,true);assert.equal(big.scanned,false);
});

test('pinned Office evidence does not inflate PDF totals',async t=>{
 const {sources}=setup(t);
 const root=path.dirname(sources), repo=path.join(root,'repo'), batch=path.join(root,'retained'), course='new1';
 fs.mkdirSync(path.join(repo,'ingest',course),{recursive:true});
 fs.mkdirSync(path.join(batch,course),{recursive:true,mode:0o700});fs.chmodSync(batch,0o700);
 const {createHash}=await import('node:crypto');
 const {sourceDraft}=await import('../scripts/library/source-draft.mjs');
 const {buildWorkbook}=await import('../scripts/library/source-workbook.mjs');
 const rel='One/work.docx', bytes=makeZip([['word/document.xml','<w:p><w:t>Pinned document</w:t></w:p>']]);
 fs.writeFileSync(path.join(sources,rel),bytes);
 const sha256=createHash('sha256').update(bytes).digest('hex'), pins=[{sha256,file:'work.docx'}];
 fs.writeFileSync(path.join(repo,'ingest',course,'sources.manifest.json'),JSON.stringify({sources:pins}));
 const result=sourceDraft({dest:path.join(batch,course),source:sources,course,files:[{rel,ext:'.docx',scanned:true,sha256}],pins});
 assert.deepEqual([result.verifiedCoursePages,result.verifiedOfficeExtracts],[0,1]);
 const out=path.join(batch,'workbook'), view=buildWorkbook({repo,batch,out,courses:[course]});
 assert.deepEqual([view.verifiedCoursePages,view.verifiedOfficeExtracts],[0,1]);
 assert.match(fs.readFileSync(view.view,'utf8'),/0 manifest-matched PDF pages \+ 1 matched Office extracts/);
 assert.equal(buildWorkbook({repo,batch,out,courses:[course],resume:true}).state,'existing-workbook-preserved');
});

test('PDF rendered preview stays within fixed dimensions and byte cap',{skip:!poppler},t=>{
 const {invoke,sources}=setup(t);
 fs.writeFileSync(path.join(sources,'One','poster.pdf'),makePdf({blank:true,dim:'2200 1800'}));
 const r=invoke(['new1']);assert.equal(r.status,0,r.stderr);
 const {out}=JSON.parse(r.stdout), dir=path.join(out,'new1');
 const index=JSON.parse(fs.readFileSync(path.join(dir,'source-draft.json'),'utf8'));
 const p=index.pages.find(p=>p.needsImageCheck);assert.ok(p?.previewFile);
 const png=fs.readFileSync(path.join(dir,p.previewFile));
 assert.equal(Math.max(png.readUInt32BE(16),png.readUInt32BE(20)),1600);
 assert.ok(png.length<=8*1024*1024);
});
function slidesZip(texts){
 const parts=texts.map((text,i)=>[`ppt/slides/slide${i+1}.xml`,`<a:p><a:t>${text}</a:t></a:p>`]);
 return makeZip([...parts,['ppt/presentation.xml',texts.map((_,i)=>`<p:sldId r:id="r${i+1}"/>`).join('')],['ppt/_rels/presentation.xml.rels',texts.map((_,i)=>`<Relationship Type="x/slide" Id="r${i+1}" Target="slides/slide${i+1}.xml"/>`).join('')]]);
}
test('Office limits count UTF-8 text across a source and resolved slides',()=>{
 assert.throws(()=>docxText(makeZip([['word/document.xml',`<w:p><w:t>${'é'.repeat(524289)}</w:t></w:p>`]])),/extracted text exceeds 1 MiB/);
 assert.throws(()=>pptxTexts(slidesZip(['a'.repeat(600000),'b'.repeat(500000)])),/extracted text exceeds 1 MiB/);
 assert.equal(pptxTexts(slidesZip(Array(1000).fill('x'))).length,1000);
 assert.throws(()=>pptxTexts(slidesZip(Array(1001).fill('x'))),/exceeds 1000 resolved slides/);
});
