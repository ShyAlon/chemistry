import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {spawnSync} from 'node:child_process';
import {ingestSources, verifyTopic, exportArchive, restoreArchives} from '../scripts/library/source-store.mjs';

const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const write = (file, value) => fs.writeFileSync(file, JSON.stringify(value));
const makePdf = () => {
  const stream = 'BT /F1 12 Tf 10 140 Td (Synthetic test page) Tj ET';
  const objects = ['<< /Type /Catalog /Pages 2 0 R >>', '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 240 180] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>',
    `<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`, '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>'];
  let s = '%PDF-1.4\n';
  const offsets = objects.map((o,i) => {const offset = s.length;s += `${i+1} 0 obj\n${o}\nendobj\n`;return offset;});
  return s + `xref\n0 6\n0000000000 65535 f \n${offsets.map(n => `${String(n).padStart(10,'0')} 00000 n \n`).join('')}trailer\n<< /Root 1 0 R /Size 6 >>\nstartxref\n${s.length}\n%%EOF\n`;
};
const poppler = ['pdfinfo','pdftotext','pdftoppm'].every(exe => spawnSync(exe, ['-v']).status === 0);
function fixture(t, count = 1) {
  // macOS /var may be a public symlink. Use the actual temporary parent.
  const base = fs.mkdtempSync(path.join(fs.realpathSync(os.tmpdir()), 'spectra-source-test-'));
  t.after(() => fs.rmSync(base, {recursive: true, force: true}));
  const repo = path.join(base, 'repo'), store = path.join(base, 'store');
  const dir = path.join(repo, 'ingest', 'demo');
  fs.mkdirSync(path.join(dir, 'coverage'), {recursive: true});
  const input = path.join(base, 'transport-filename.pdf'), bytes = makePdf();
  fs.writeFileSync(input, bytes);
  const file = 'authoritative name.pdf', sha256 = sha(bytes);
  write(path.join(dir, 'sources.manifest.json'), {course:'demo', sources:[{file,sha256}]});
  write(path.join(repo, 'ingest/coverage-policy.json'), {sourcePartition:{demo:{files:[{file,pageCount:count}]}}});
  const opts = {course:'demo', topic:'A1', repo, store, inputs:[input]};
  const saveMap = (imageSha256, pages = '1') => {
    const files = [{file,sha256,firstPage:1,pages}];
    write(path.join(dir,'coverage/A1.json'), {course:'demo',topic:'A1',source:{sha256:sha(JSON.stringify(files)),files,pageCount:1},pages:[{page:1,imageSha256}]});
  };
  return {opts,base,input,saveMap,sha256};
}

test('imports exact bytes once, verifies map bounds and image digests without the original input, and rejects tampered cache', {skip:!poppler}, t => {
  const {opts,input,saveMap,sha256} = fixture(t);
  assert.deepEqual(ingestSources(opts), [{files:['authoritative name.pdf'],sha256,pages:1,reused:false}]);
  const item = path.join(opts.store, fs.readdirSync(opts.store)[0]);
  const text = path.join(item,'page-0001.txt'), image = path.join(item,'page-0001.png');
  assert.match(fs.readFileSync(text,'utf8'), /Synthetic test page/);
  const digest = sha(fs.readFileSync(image)), stamp = fs.statSync(image).mtimeMs;
  assert.equal(ingestSources(opts)[0].reused,true);
  assert.equal(fs.statSync(image).mtimeMs,stamp);
  fs.unlinkSync(input);
  saveMap(digest);
  assert.equal(verifyTopic(opts).pages[0].image,image);
  assert.equal(verifyTopic(opts).matches,1);
  saveMap('f'.repeat(64));
  assert.equal(verifyTopic(opts).pages[0].state,'mismatch');
  saveMap(digest,'2');
  assert.throws(() => verifyTopic(opts), /exceeds declared/);
  saveMap(digest);
  fs.appendFileSync(text,'drift');
  assert.throws(() => verifyTopic(opts), /Stored page 1 did not verify/);
  fs.renameSync(item,item+'-old');
  assert.equal(verifyTopic(opts).pages[0].state,'missing');
  fs.symlinkSync(item+'-old',item);
  assert.throws(() => verifyTopic(opts), /symlinks are not allowed/);
});

test('rejects unknown source bytes and checked-out or linked destinations', t => {
  const {opts,base,input} = fixture(t);
  assert.throws(() => ingestSources({...opts,store:path.join(opts.repo,'out')}), /inside the repo/);
  assert.equal(fs.existsSync(path.join(opts.repo,'out')),false);
  const elsewhere = path.join(base,'other');
  fs.mkdirSync(elsewhere);fs.mkdirSync(path.join(elsewhere,'.git'));
  assert.throws(() => ingestSources({...opts,store:path.join(elsewhere,'out')}), /outside Git checkouts/);
  const link = path.join(base,'link');fs.symlinkSync(elsewhere,link);
  assert.throws(() => ingestSources({...opts,store:link}), /symlink|outside Git checkouts/);
  const changed = path.join(base,'changed.pdf'); fs.copyFileSync(input,changed);fs.appendFileSync(changed,'drift');
  assert.throws(() => ingestSources({...opts,inputs:[input,changed]}), /does not match/);
  assert.equal(fs.existsSync(opts.store),false);
});

test('count mismatch leaves no published store object', {skip:!poppler}, t => {
  const {opts} = fixture(t,2);
  assert.throws(() => ingestSources(opts), /page count does not match/);
  assert.deepEqual(fs.readdirSync(opts.store),[]);
});

const python = spawnSync('python3', ['-V']).status === 0;
test('portable ZIP restore needs only the archive, verifies original and exact pages, and reuses a restored store', {skip:!poppler || !python}, t => {
  const {opts,base,input,saveMap,sha256} = fixture(t);
  ingestSources(opts);
  const item = path.join(opts.store, fs.readdirSync(opts.store)[0]);
  const image = fs.readFileSync(path.join(item,'page-0001.png'));
  saveMap(sha(image));
  const archiveDir = path.join(base,'backups');
  const zipped = exportArchive({...opts,archiveDir,digest:sha256});
  const bytes = fs.readFileSync(zipped.archive);
  assert.equal(fs.statSync(zipped.archive).mode & 0o777,0o600);
  assert.throws(() => exportArchive({...opts,archiveDir,digest:sha256}), /EEXIST/);
  assert.deepEqual(fs.readFileSync(zipped.archive),bytes);
  fs.unlinkSync(input);fs.rmSync(opts.store,{recursive:true});
  const fresh = {...opts,store:path.join(base,'fresh'),inputs:[zipped.archive]};
  assert.deepEqual(restoreArchives(fresh),[{sha256,pages:1,reused:false}]);
  assert.equal(restoreArchives(fresh)[0].reused,true);
  const r = verifyTopic(fresh);
  assert.equal(r.matches,1);
  assert.equal(sha(fs.readFileSync(path.join(path.dirname(r.pages[0].image),'source.pdf'))),sha256);
  assert.deepEqual(fs.readFileSync(r.pages[0].image),image);
  const bad = path.join(base,'bad.zip');
  assert.equal(spawnSync('python3',['-c',"import sys,zipfile; z=zipfile.ZipFile(sys.argv[1],'w'); z.writestr('not-a-source-file',b'no'); z.close()",bad]).status,0);
  const rejected = {...fresh,store:path.join(base,'rejected'),inputs:[bad]};
  assert.throws(() => restoreArchives(rejected), /unexpected ZIP member/);
  assert.deepEqual(fs.readdirSync(rejected.store),[]);
  const tampered = path.join(base,'tampered.zip');
  assert.equal(spawnSync('python3',['-c',"import sys,zipfile; a=zipfile.ZipFile(sys.argv[1]); b=zipfile.ZipFile(sys.argv[2],'w'); [(b.writestr(n, a.read(n)+(b'x' if n=='source.pdf' else b''))) for n in a.namelist()]; b.close()",zipped.archive,tampered]).status,0);
  assert.throws(() => restoreArchives({...rejected,inputs:[tampered]}), /PDF did not verify/);
  assert.deepEqual(fs.readdirSync(rejected.store),[]);
});


test('verify is read-only for a missing store and refuses empty bare Git ancestry', t => {
  const {opts,base,saveMap} = fixture(t);
  saveMap('a'.repeat(64));
  const parent = path.join(base,'not-created'), store = path.join(parent,'nested');
  assert.equal(verifyTopic({...opts,store}).pages[0].state,'missing');
  assert.equal(fs.existsSync(parent),false);
  const bare = path.join(base,'private.git');
  assert.equal(spawnSync('git',['init','--bare',bare]).status,0);
  const inside = path.join(bare,'nested','store');
  const failsClosed = () => {
    assert.throws(() => verifyTopic({...opts,store:inside}), /bare repositories/);
    assert.throws(() => ingestSources({...opts,store:inside}), /bare repositories/);
    assert.throws(() => restoreArchives({...opts,store:inside}), /bare repositories/);
    assert.equal(fs.existsSync(path.dirname(inside)),false);
  };
  failsClosed();
  fs.unlinkSync(path.join(bare,'config'));
  const env = Object.fromEntries(Object.entries(process.env).filter(([key]) => !key.startsWith('GIT_')));
  const recognized = spawnSync('git',['-C',bare,'rev-parse','--is-bare-repository'],{env,encoding:'utf8'});
  assert.equal(recognized.status,0);
  assert.equal(recognized.stdout.trim(),'true');
  failsClosed();
});
