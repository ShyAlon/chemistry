import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
const script=fileURLToPath(new URL('../scripts/library/ingest-courses.mjs',import.meta.url));
const makePdf = () => {
  const stream = 'BT /F1 12 Tf 10 140 Td (Synthetic test page) Tj ET';
  const objects = ['<< /Type /Catalog /Pages 2 0 R >>', '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 240 180] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>',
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
 fs.writeFileSync(aliases,JSON.stringify({courses:{new1:{title:'One',folders:['One']},new2:{title:'Two',folders:['Two']}}}));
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
 assert.doesNotMatch(course,/Review window 88/);assert.match(course,/0 manifest-matched course pages/);assert.match(course,/1 pages from 1 unverified file/);assert.match(course,/Extracted heading hint/);assert.equal(fs.existsSync(path.join(path.dirname(view),'new1','unit-88.html')),false);assert.deepEqual(fs.readFileSync(file),before);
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
