import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import catalogue from '#catalogue';
import {checkAll,checkFrameworkApproval,figureClosure,loadPolicy,loadTopicReviewMigration,topicReviewAssetErrors,verifyTopicReviewMigration} from '../scripts/check-coverage.mjs';
import {frameworkBinding,legacyReviewKey,topicAssets} from '../scripts/lib/review-bindings.mjs';
const base=fileURLToPath(new URL('..',import.meta.url));
const record=JSON.parse(fs.readFileSync(path.join(base,'ingest/figure-framework-review.json'),'utf8'));
const policy=loadPolicy(), migration=loadTopicReviewMigration();
const readMap=(c,t)=>JSON.parse(fs.readFileSync(path.join(base,'ingest',c,'coverage',t+'.json'),'utf8'));
const topic=(c,t)=>catalogue.courses.find(x=>x.id===c).topics.find(x=>x.id===t);
const sourceProof=JSON.parse(fs.readFileSync(path.join(base,'ingest/figure-framework-tree-proof.json'),'utf8'));
const validate=(b,r,p=sourceProof)=>checkFrameworkApproval(b,r,p,policy);
function temp(t){const d=fs.mkdtempSync(path.join(os.tmpdir(),'review-scope-'));t.after(()=>fs.rmSync(d,{recursive:true,force:true}));return d}
function copy(src,f){const to=path.join(src,f);fs.mkdirSync(path.dirname(to),{recursive:true});fs.copyFileSync(path.join(base,f),to)}

test('the review split preserves the current earned review scope without changing old stamps',()=>{
 const rows=checkAll({requireReview:true});
 assert.deepEqual(rows.filter(r=>r.status==='fail'),[]);
 // Future, newly reviewed topics do not need entries in the one-time migration.
 for(const row of rows.filter(r=>r.status==='audited-reviewed')){
  const rv=readMap(row.course,row.topic).semanticReview;
  if(!Object.hasOwn(rv,'topicAssetsSha256'))assert.ok(migration.topics[row.course+'/'+row.topic]);
 }
 const rv=readMap('84102','P9').semanticReview;
 assert.deepEqual(topicReviewAssetErrors('84102',topic('84102','P9'),rv,migration),[]);
 assert.match(topicReviewAssetErrors('84102',topic('84102','P9'),{...rv,figuresSha256:'0'.repeat(64)},migration).join(),/not the exact migrated review/);
 assert.match(topicReviewAssetErrors('84102',topic('84102','P9'),{...rv,reviewer:'some-other-reviewer'},migration).join(),/not the exact migrated review/);
 assert.match(topicReviewAssetErrors('84102',topic('84102','P9'),rv,{...migration,topics:{}}).join(),/not the exact migrated review/);
 const altered={...rv,reviewer:'replacement-reviewer'},both=structuredClone(migration);
 both.topics['84102/P9'].reviewSha256=legacyReviewKey(altered);
 assert.deepEqual(topicReviewAssetErrors('84102',topic('84102','P9'),altered,both),[],'the per-topic check alone cannot authenticate a mutable pin');
 assert.throws(()=>verifyTopicReviewMigration(Buffer.from(JSON.stringify(both,null,1)+'\n')),/one-time audited cutover/);
});

test('topic assets bind real bytes and fail on edits, additions, missing references and mixed schemas',t=>{
 const d=temp(t),c='84102',l=topic(c,'P9');
 const original=topicAssets(c,l,base);for(const f of original.files)copy(d,f);
 const rv=readMap(c,l.id).semanticReview;
 assert.deepEqual(topicReviewAssetErrors(c,l,rv,migration,d),[]);
 const now={topicAssetsSha256:original.hash};
 assert.deepEqual(topicReviewAssetErrors(c,l,now,migration,d),[]);
 assert.match(topicReviewAssetErrors(c,l,{...rv,...now},migration,d).join(),/mixes legacy/);
 const asset=path.join(d,original.files[0]);fs.appendFileSync(asset,'x');
 assert.match(topicReviewAssetErrors(c,l,rv,migration,d).join(),/assets changed/);
 assert.match(topicReviewAssetErrors(c,l,now,migration,d).join(),/assets changed/);
 fs.unlinkSync(asset);
 assert.match(topicReviewAssetErrors(c,l,now,migration,d).join(),/file missing/);
 copy(d,original.files[0]);
 const added=path.join(d,`src/content/${c}/assets/${l.id}/example.svg`);
 fs.mkdirSync(path.dirname(added),{recursive:true});fs.writeFileSync(added,'<svg/>');
 assert.match(topicReviewAssetErrors(c,l,now,migration,d).join(),/assets changed/);
});

test('one framework review binds renderer, figure inventory, exact contract and npm wiring, not lesson assets',t=>{
 const original=frameworkBinding(policy,base,figureClosure);
 assert.deepEqual(validate(original,record),[]);
 assert.match(validate(original,null).join(),/not recorded/);
 assert.match(validate(original,{...record,reviewer:record.authoredBy[0]}).join(),/independent reviewer/);
 const [author,reviewer]=policy.authorAliases[0];
 assert.match(validate(original,{...record,authoredBy:[author],reviewer}).join(),/independent reviewer/);
 const wrongTree='1'.repeat(40);
 assert.match(validate(original,{...record,evidence:{...record.evidence,sourceTree:wrongTree}}).join(),/approval anchor/);
 assert.match(validate(original,record,{...sourceProof,sourceTree:wrongTree}).join(),/wrong reviewed Git source tree/);
 const omitted=structuredClone(sourceProof);delete omitted.trees[omitted.sourceTree];
 assert.match(validate(original,record,omitted).join(),/unresolvable reviewed tree/);
 const fabricated=structuredClone(sourceProof);fabricated.trees[fabricated.sourceTree]=Buffer.from('not a tree').toString('base64');
 assert.match(validate(original,record,fabricated).join(),/invalid reviewed tree bytes/);
 assert.match(validate(original,{...record,evidence:{...record.evidence,contract:'claimed run',reportRef:'other-message'}}).join(),/approval anchor/);
 assert.match(validate(original,{...record,evidence:{...record.evidence,captures:[]}}).join(),/evidence/);
 const d=temp(t);for(const f of original.files)copy(d,f);
 const bind=()=>frameworkBinding(policy,d,figureClosure);
 assert.deepEqual(validate(bind(),record),[]);
 const l=topic('84102','P9');for(const f of topicAssets('84102',l,base).files)copy(d,f);
 assert.deepEqual(validate(bind(),record),[]);
 for(const f of ['src/TopicFigure.jsx','src/style.css','package.json','scripts/figure-control-witnesses.json','scripts/test-figure-controls.mjs','scripts/content-store.mjs','scripts/launch-chrome.mjs','scripts/lib/test-lanes.mjs']){
  fs.appendFileSync(path.join(d,f),'\n');
  const changed=bind();
  assert.match(validate(changed,record).join(),/framework changed/,f);
  const renewed={...record,frameworkSha256:changed.hash};
  const denied=validate(changed,renewed).join();
  assert.match(denied,/approval anchor/,f);assert.match(denied,/does not contain the bound bytes/,f);
  // A shared edit does not contaminate this topic's exact original review.
  assert.deepEqual(topicReviewAssetErrors('84102',l,readMap('84102',l.id).semanticReview,migration,d),[]);
  copy(d,f);
 }
 fs.writeFileSync(path.join(d,'src/figures-new.jsx'),'export const added = true;\n');
 const added=bind();
 assert.match(validate(added,record).join(),/framework changed/);
 assert.match(validate(added,{...record,frameworkSha256:added.hash}).join(),/approval anchor.*does not contain the bound bytes/);
 fs.rmSync(path.join(d,'src/figures-new.jsx'));
 fs.rmSync(path.join(d,'src/figures-supplement.jsx'));
 assert.match(validate(bind(),record).join(),/framework changed|dependency missing/);
});
