// Separate authored lesson assets from the executable figure layer. None of
// these digests attest to a review; the checked-in provenance is separate.
import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';

const sha=value=>createHash('sha256').update(value).digest('hex');
export const reviewRecordKey=review=>sha(JSON.stringify(review));
export const legacyReviewKey=reviewRecordKey;
const id=/^[a-z0-9_-]+$/i;
const basename=/^[a-z0-9][a-z0-9._-]*$/i;
const hex=/^[a-f0-9]{64}$/;
const gitId=/^[a-f0-9]{40}$/;
export const gitObjectId=(type,bytes)=>createHash('sha1').update(`${type} ${bytes.length}\0`).update(bytes).digest('hex');
export const topicAssetDir=(course,topic)=>`src/content/${course}/assets/${topic}/`;

function hashFiles(base,files){
 const errors=[],items=[],blobs={};
 for(const f of [...new Set(files)].sort())try{
  const full=path.join(base,f);
  if(!fs.lstatSync(full).isFile()||!fs.realpathSync(full).startsWith(fs.realpathSync(base)+path.sep))throw new Error('not a regular file within the checkout');
  const bytes=fs.readFileSync(full);
  items.push([f,sha(bytes)]);blobs[f]=gitObjectId('blob',bytes);
 }catch(e){errors.push(`${f}: ${e.code==='ENOENT'?'file missing':e.message}`)}
 return {hash:errors.length?null:sha(JSON.stringify(items)),files:items.map(([name])=>name),blobs,errors};
}
export function topicAssets(course,topic,base){
 const files=[],errors=[];
 if(!id.test(course)||!id.test(topic.id))return {hash:null,files,errors:['invalid course/topic asset path']};
 const key=topicAssetDir(course,topic.id);
 function walk(rel,optional=false){
  try{
   for(const name of fs.readdirSync(path.join(base,rel)).sort()){
    if(!basename.test(name)){errors.push('invalid topic asset name: '+rel+name);continue}
    const p=rel+name, stat=fs.lstatSync(path.join(base,p));
    if(stat.isDirectory())walk(p+'/');else files.push(p);
   }
  }catch(e){if(!(optional&&e.code==='ENOENT'))errors.push('cannot read topic assets: '+rel+' ('+(e.code??e.message)+')')}
 }
 // An optional dedicated directory, plus the catalogue's existing orbital image pointer.
 // Directory ancestors may not link to a different asset tree.
 for(const rel of ['src','src/content',`src/content/${course}`,`src/content/${course}/assets`,key.slice(0,-1)]){
  const stat=fs.lstatSync(path.join(base,rel),{throwIfNoEntry:false});
  if(stat&&!stat.isDirectory())errors.push('expected an actual topic asset directory: '+rel);
 }
 if(!errors.length)walk(key,true);
 if(topic.orbital!=null){
  if(typeof topic.orbital.file!=='string'||!basename.test(topic.orbital.file))errors.push('invalid orbital image file');
  else files.push('public/orbitals/'+topic.orbital.file);
 }
 const out=hashFiles(base,files);
 out.errors.unshift(...errors);
 if(out.errors.length)out.hash=null;
 return out;
}

// These roots include every figure implementation plus the custom interactive
// surfaces outside the shared host. Include the old declared roots, not their
// old per-topic binding, so a dependency previously protected is not dropped.
export function frameworkBinding(policy,base,figureClosure){
 const src=path.join(base,'src');
 const roots=new Set([
  'TopicFigure.jsx','anim-core.jsx','anim-figures.jsx','style.css','figure-palette.css','figure-series.css',
  'figure-palette-orbitals.css','InorganicQuizPrep.jsx','inorganic-prep-figures.jsx','inorganic-quiz-prep.css','SolidStateQuiz2.jsx','NanoBatteries.jsx',
  ...fs.readdirSync(src).filter(f=>/^figures(?:-|\.)[^/]*\.(?:jsx?|mjs)$/.test(f)||f==='figures.jsx'),
 ]);
 const proofRoots=['vite.config.js','scripts/test-figure-controls.mjs',
  ...['ai','app-check','app','auth','firestore'].map(name=>'src/test-stubs/firebase-'+name+'.js')];
 const extra=new Set(['package.json','package-lock.json','index.html','config/release-features.json',
  'src/inorganic-quiz-prep-data.json','src/catalogue.js','src/service-worker.template.js']);
 for(const b of [...Object.values(policy.figureBinding||{}),...Object.values(policy.topicFigureBinding||{})]){
  if(!Array.isArray(b.roots)||!b.roots.length)return {hash:null,files:[],errors:['invalid figure framework roots']};
  b.roots.forEach(f=>roots.add(f));(b.extraFiles||[]).forEach(f=>extra.add(f));
 }
 const closure=figureClosure([...roots],src);
 const proof=figureClosure(proofRoots,base,[],base,{allowProofScriptUrls:true});
 if(closure.errors.length||proof.errors.length)return {hash:null,files:[],errors:[...closure.errors,...proof.errors]};
 // The app entry wires TopicFigure and course components but intentionally uses
 // Vite's import.meta.glob via other routes. Bind its exact bytes without walking
 // its unrelated route graph. The browser inventory independently checks routing.
 extra.add('src/main.jsx');
 return hashFiles(base,[...closure.files.map(f=>'src/'+f),...proof.files,...extra]);
}

export function frameworkReviewErrors(binding,review,{normId,genuineReviewer,expandAuthorIds,aliases,anchor}){
 const e=[...binding.errors];
 if(!review||review.schema!==1)return [...e,'independent figure framework review not recorded'];
 if(!hex.test(review.frameworkSha256)||review.frameworkSha256!==binding.hash)e.push('figure framework changed since the independent review');
 if(!genuineReviewer(review.reviewer)||!Array.isArray(review.authoredBy)||!review.authoredBy.length||review.authoredBy.some(a=>!genuineReviewer(a))||expandAuthorIds(review.authoredBy,aliases).has(normId(review.reviewer)))e.push('figure framework needs a named independent reviewer and separate author(s)');
 const v=review.evidence;
 if(!v||!gitId.test(v.baseCommit)||!gitId.test(v.sourceTree)||!hex.test(v.sourcePatchSha256)||typeof v.reportRef!=='string'||!v.reportRef.trim()||typeof v.contract!=='string'||!v.contract.trim()||typeof v.focused!=='string'||!v.focused.trim()||!Array.isArray(v.captures)||!v.captures.length||v.captures.some(c=>!basename.test(c.name)||!hex.test(c.sha256)))e.push('figure framework evidence must identify the implementation, review report, contract run, focused checks and captures');
 if(reviewRecordKey(review)!==anchor.recordSha256||review.frameworkSha256!==anchor.frameworkSha256||v?.sourceTree!==anchor.sourceTree||v?.reportRef!==anchor.reportRef||review.reviewer!==anchor.reviewer)e.push('review record is not the exact independently verified framework approval anchor');
 return e;
}
