import assert from 'node:assert/strict';
import {test} from 'node:test';
import {spawnSync} from 'node:child_process';
import {admitWorksheetAttempt} from '../operations/worksheet-mac/admission.mjs';
import {createFakeWorksheetMac} from '../operations/worksheet-mac/fake-runner.mjs';

const admissionInput=()=>({now:50000,job:{id:'job',ownerId:'owner',phase:'claimed',expiresAt:50001},
 consent:{jobId:'job',ownerId:'owner',accountId:'account',payerId:'payer',modelId:'model',expiresAt:50001,maxMilliCredits:1200,allowPaidOverage:false},
 evidence:{provider:'github-copilot',signedIn:true,accountId:'account',payerId:'payer',modelId:'model',observedAt:20000,quotaKind:'included-authoritative',
  acquired:true,includedRemainingMilliCredits:1200,paidOverageBlocked:true,capKind:'hard',hardCapMilliCredits:1200}});
test('admission requires a fresh, bound payer, account, model, hard cap and consent',()=>{
 assert.deepEqual(admitWorksheetAttempt(admissionInput()),{allowed:true,maxMilliCredits:1200});
 for(const [section,key,value] of [
  ['job','phase','ready'],['job','expiresAt',50000],['consent','expiresAt',50000],['consent','allowPaidOverage',true],
  ['consent','jobId','another-job'],['consent','ownerId','another-owner'],['consent','maxMilliCredits',1199],
  ['evidence','provider','other-provider'],['evidence','signedIn',false],['evidence','accountId','another-account'],['evidence','payerId','another-payer'],
  ['evidence','modelId','another-model'],['evidence','observedAt',50001],['evidence','observedAt',19999],['evidence','acquired',false],
  ['evidence','quotaKind','advisory-balance'],['evidence','paidOverageBlocked',false],['evidence','capKind','soft'],
  ['evidence','hardCapMilliCredits',Infinity],['evidence','includedRemainingMilliCredits','1200'],['evidence','includedRemainingMilliCredits',null],
  ['evidence','includedRemainingMilliCredits',-1],
 ]){
  const input=admissionInput();input[section][key]=value;
  assert.deepEqual(admitWorksheetAttempt(input),{allowed:false,reason:'credit-unverified'},`${section}.${key}`);
 }
});
test('only a known zero or an insufficient included balance is exhaustion',()=>{
 for(const amount of [0,1199]){
  const input=admissionInput();input.evidence.includedRemainingMilliCredits=amount;
  assert.deepEqual(admitWorksheetAttempt(input),{allowed:false,reason:'credit-exhausted'});
 }
});
test('fake worksheet phases are timed in order, with exactly one call and a validated draft',async()=>{
 const mac=createFakeWorksheetMac();const reading=mac.run();const duplicate=await mac.run();assert.equal(duplicate.phase,'processing');
 const result=await reading;
 assert.deepEqual(result.events.map(e=>e.phase),['queued','claimed','processing','validating','ready']);
 assert.deepEqual(result.events.map(e=>e.sequence),[1,2,3,4,5]);
 assert.ok(result.events.every((e,i,a)=>!i||e.at>a[i-1].at));
 assert.equal(result.providerCalls,1);assert.equal(result.attemptCommitted,true);assert.equal(result.draftReady,true);
 assert.deepEqual(await mac.run(),result);
 const output=mac.readDraft();assert.equal(output.questions[0].answer,'5');output.questions[0].answer='changed';assert.equal(mac.readDraft().questions[0].answer,'5');
 result.events[0].phase='altered';assert.equal(mac.summary().events[0].phase,'queued');
});
test('blocked scenarios never start an attempt or call the fake provider',async()=>{
 for(const [reason,scenarios] of Object.entries({
  'credit-unverified':['signed-out','wrong-account','wrong-payer','wrong-model','unknown-quota','stale-quota','no-consent','expired-consent','overage-enabled','soft-cap','cap-above-approval'],
  'credit-exhausted':['exhausted','insufficient'],'invalid-input':['invalid-input'],
 }))for(const scenario of scenarios){
  const mac=createFakeWorksheetMac({scenario});const result=await mac.run();
  assert.deepEqual(result.events.map(e=>e.phase),['queued','claimed','failed']);
  assert.equal(result.reason,reason,scenario);assert.equal(result.providerCalls,0);assert.equal(result.attemptCommitted,false);assert.equal(result.draftReady,false);
  assert.deepEqual(await mac.run(),result);
 }
});
test('validation errors, provider refusals and uncertain outcomes never silently retry',async()=>{
 for(const [scenario,reason] of Object.entries({
  'invalid-draft':'validation-failed','mismatched-draft':'validation-failed','provider-exhausted':'credit-exhausted',
  'provider-error':'provider-error',ambiguous:'provider-ambiguous',
 })){
  const mac=createFakeWorksheetMac({scenario});const result=await mac.run();assert.equal(result.phase,'failed');assert.equal(result.reason,reason);
  assert.equal(result.providerCalls,1);assert.equal(result.attemptCommitted,true);assert.equal(result.draftReady,false);assert.equal(mac.readDraft(),null);assert.deepEqual(await mac.run(),result);
 }
 const stopped=createFakeWorksheetMac({scenario:'interrupted'});const result=await stopped.run();
 assert.equal(result.phase,'processing');assert.equal(result.attemptCommitted,true);assert.equal(result.providerCalls,0);assert.deepEqual(await stopped.run(),result);
});
test('dry-run entry point ignores credential environment and cannot request live mode or private files',()=>{
 const script='scripts/worksheet-mac-dry-run.mjs';
 const invoke=(...args)=>spawnSync(process.execPath,['--permission','--allow-fs-read=.',script,...args],{
  encoding:'utf8',timeout:10000,env:{PATH:'',HOME:'/not-a-real-profile',GH_TOKEN:'test-token',GITHUB_TOKEN:'test-gh',COPILOT_GITHUB_TOKEN:'test-copilot'},
 });
 const proc=invoke('--scenario','ready');assert.equal(proc.status,0,proc.stderr);
 const result=JSON.parse(proc.stdout);assert.equal(result.mode,'synthetic-only');assert.equal(result.phase,'ready');
 assert.doesNotMatch(proc.stdout,/test-token|test-gh|test-copilot|fixture-payer|fixture-account|Add 2 and 3/);
 for(const args of [['--live'],['--input','anything'],['--scenario','live'],['--scenario','ready','--token','x']]){
  const refused=invoke(...args);assert.equal(refused.status,2);assert.equal(refused.stdout,'');assert.match(refused.stderr,/Only synthetic scenarios/);
 }
});
