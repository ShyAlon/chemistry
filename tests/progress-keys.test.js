import test from 'node:test';import assert from 'node:assert/strict';
import {progressKey,KEY_PATTERN} from '../src/progress-keys.js';
import {buildManifest,recordId,legacyRecordId,recordLocation,legacyKeyIndex} from '../src/progress-model.js';

test('a progress key is stable, opaque and scoped to the account',()=>{
 const key=progressKey('u1','84102','P18');
 assert.match(key,KEY_PATTERN);
 assert.equal(key.length,14);
 assert.equal(key,progressKey('u1','84102','P18'),'deterministic across builds and devices');
 assert.notEqual(key,progressKey('u2','84102','P18'),'one account cannot derive another account key');
 assert.notEqual(key,progressKey('u1','84102','P19'),'different question set, different key');
 assert.notEqual(key,progressKey('u1','84101','P18'),'different course, different key');
 assert.ok(!key.includes('84102')&&!key.includes('P18'),'the key carries no readable content');
});

test('a realistic catalogue does not collide',()=>{
 const keys=new Set();
 for(const course of ['84101','84102','nano','nuclear','solid-state','general-chemistry-2'])
  for(let t=1;t<=40;t++)keys.add(progressKey('u1',course,'T'+t));
 assert.equal(keys.size,240);
});

test('the manifest is keyed by the new key and remembers where each result lives',()=>{
 const manifest=buildManifest('u1',[{id:'84102',topics:[{id:'P18',quiz:[{id:1,type:'mcq'},{id:2,type:'written'}]}]}],[{id:'quiz19-session-1',questions:[{id:1}]}]);
 const key=recordId('u1','84102','P18');
 assert.deepEqual(Object.keys(manifest).sort(),[key,recordId('u1','84102','quiz19-session-1')].sort());
 assert.equal(manifest[key].loc,'84102/P18');
 assert.deepEqual(manifest[key].questions,{'1':'mcq','2':'written'});
 assert.equal(manifest[recordId('u1','84102','quiz19-session-1')].loc,'84102/practice.quiz19-session-1');
});

test('documents written before the removal still map onto their current key',()=>{
 const manifest=buildManifest('u1',[{id:'84102',topics:[{id:'P18',quiz:[{id:1,type:'mcq'}]}]}],[{id:'quiz19-session-1',questions:[{id:1}]}]);
 const key=recordId('u1','84102','P18');
 assert.deepEqual(legacyKeyIndex(manifest),{'84102~P18':key,'84102~quiz19-session-1':recordId('u1','84102','quiz19-session-1')});
 assert.equal(legacyRecordId('84102','P18'),'84102~P18');
 assert.equal(legacyRecordId('nano','N5'),'nano~N5~v2','the Nano generation stays in the legacy id');
 assert.equal(recordLocation('nano','N5'),'nano/N5.v2','and in the location, so a rewrite starts clean');
 assert.equal(legacyRecordId('solid-state','SS14'),'solid-state~SS14');
});
