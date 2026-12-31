import test from 'node:test';
import assert from 'node:assert/strict';
import {shouldRetryRulesRun,DESYNC} from '../scripts/lib/emulator-retry.mjs';

test('a rules run is retried only for the emulator stream desync',()=>{
 const desync='@firebase/firestore: GrpcConnection RPC \'Listen\' error. Code: 8 Message: 8 RESOURCE_EXHAUSTED: Received message larger than max (276868779 vs 17825792)';
 assert.equal(shouldRetryRulesRun({code:1,output:desync,attempt:1}),true);
 assert.equal(DESYNC.test(desync),true);
});

test('a real assertion failure is never retried',()=>{
 const failed='AssertionError [ERR_ASSERTION]: B and anonymous cannot read, list, write or delete a result';
 assert.equal(shouldRetryRulesRun({code:1,output:failed,attempt:1}),false);
 assert.equal(shouldRetryRulesRun({code:1,output:'',attempt:1}),false);
});

test('a passing run and a second attempt are not retried',()=>{
 const desync='RESOURCE_EXHAUSTED: Received message larger than max (277 vs 17)';
 assert.equal(shouldRetryRulesRun({code:0,output:desync,attempt:1}),false);
 assert.equal(shouldRetryRulesRun({code:1,output:desync,attempt:2}),false);
 assert.equal(shouldRetryRulesRun({code:1,output:desync,attempt:1,maxAttempts:1}),false);
 assert.equal(shouldRetryRulesRun({code:1,output:desync}),false);
});

test('the retry loop runs the suite twice when the first attempt desyncs, and once otherwise',async()=>{
 const {runWithRetry}=await import('../scripts/lib/emulator-retry.mjs');
 const desync='RESOURCE_EXHAUSTED: Received message larger than max (276868779 vs 17825792)';
 let calls=[];const logs=[];
 const recovered=await runWithRetry(async attempt=>{calls.push(attempt);return attempt===1?{code:1,output:desync}:{code:0,output:'PASS'}},{log:m=>logs.push(m)});
 assert.deepEqual(calls,[1,2]);assert.equal(recovered.code,0);assert.equal(logs.length,1);
 calls=[];
 const assertion=await runWithRetry(async attempt=>{calls.push(attempt);return {code:1,output:'AssertionError [ERR_ASSERTION]: owner only'}});
 assert.deepEqual(calls,[1]);assert.equal(assertion.code,1);
 calls=[];
 const twice=await runWithRetry(async attempt=>{calls.push(attempt);return {code:1,output:desync}});
 assert.deepEqual(calls,[1,2]);assert.equal(twice.code,1);
});
