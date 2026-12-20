import assert from 'node:assert/strict';
import {fork} from 'node:child_process';
import {createServer} from 'node:http';
import {mkdtemp,readFile,rm} from 'node:fs/promises';
import {randomBytes} from 'node:crypto';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {assertFails} from '@firebase/rules-unit-testing';
import {collection,doc,getDocFromServer,getDocsFromServer,limit,query,serverTimestamp,Timestamp,writeBatch} from 'firebase/firestore';
import {launchChrome} from '../../scripts/launch-chrome.mjs';
import {demoPdfBytes} from '../../src/homework/worksheet-preview.js';
import {parseHomework} from '../../src/homework/contract.js';
import {homeworkStore} from '../../src/homework/store.js';
import {fixtureSha256,publishFixtureAfterReview,withdrawFixture} from './worksheet-bank-fixture.mjs';
import {actorEvent,author,bank,bankDoc,checkedText,competitorUid,course,draft,environment,event,input,outside,proof,reader,row,transition,workerUid} from './worksheet-loopback-transport.mjs';

const env=await environment();
const A=env.authenticatedContext(author).firestore(),B=env.authenticatedContext(reader).firestore(),C=env.authenticatedContext(outside).firestore();
const dbFor={author:A,reader:B,outside:C},school=id=>env.authenticatedContext(id).firestore();
const demoHash=await fixtureSha256(demoPdfBytes());
const changedHash=await fixtureSha256(new Uint8Array([...demoPdfBytes(),10]));assert.notEqual(demoHash,changedHash);
const checkedHash=await fixtureSha256(new TextEncoder().encode(checkedText));
const validHash=value=>typeof value==='string'&&/^[a-f0-9]{64}$/.test(value);
const newRevision=()=>`r-${randomBytes(12).toString('hex')}`;
const proofJob='loopback-ready',revision=newRevision();
const privateSave=homeworkStore(author,course,{db:A,account:()=>({uid:author})});
const children=new Set(),requests=[],egress=[];
const sockets=[];
let chrome,profile,server,winner,activated=false,firstCalls=0;
const expires=()=>Timestamp.fromMillis(Date.now()+600000);
async function queue(id){
 const b=writeBatch(A);b.set(row(A,id),{schema:1,id,course,phase:'queued',seq:1,reason:'',lastEventId:'event-1',createdAt:serverTimestamp(),updatedAt:serverTimestamp(),expiresAt:expires()});
 b.set(input(A,id),{schema:1,checkedText,createdAt:serverTimestamp()});b.set(event(A,id,1),actorEvent(id,1,'queued','owner'));await b.commit();
}
function worker(uid,id,rev,scenario){
 return new Promise((resolve,reject)=>{
  let report;
  const child=fork(new URL('./worksheet-loopback-worker.mjs',import.meta.url),[uid,id,demoHash,rev,scenario],
   {env:{FIRESTORE_EMULATOR_HOST:process.env.FIRESTORE_EMULATOR_HOST},execArgv:[],stdio:['ignore','ignore','inherit','ipc']});
  children.add(child);
  const timeout=setTimeout(()=>child.kill('SIGKILL'),25000);
  child.on('error',reject);
  child.on('message',data=>{report=data;if(scenario==='interrupted'&&data.phase==='processing')child.kill('SIGKILL');});
  child.once('exit',(code,signal)=>{
   clearTimeout(timeout);children.delete(child);
   if(report&&(code===0||(scenario==='interrupted'&&report.phase==='processing'&&signal==='SIGKILL')))resolve(report);
   else reject(Error('Fixture worker did not complete the expected path'));
  });
 });
}
async function privateDraft(){
 const value=(await getDocFromServer(draft(A,proofJob))).data();
 assert.equal(value.revisionId,revision);
 return {revisionId:value.revisionId,packet:parseHomework(value.privatePacket,course),payload:value.sharedProjection};
}
async function fixture(body){
 const {op,actor,hash}=body,db=Object.hasOwn(dbFor,actor)?dbFor[actor]:null;
 const keys=(...expected)=>assert.deepEqual(Object.keys(body).sort(),['op','actor',...expected].sort());
 assert.ok(db,'Synthetic actors only');
 if(op==='lookup'){
  keys('hash');assert.ok(validHash(hash));
  try{
   const snapshot=await getDocFromServer(bankDoc(db,'solutions',hash));
   return snapshot.exists()?{status:'hit',payload:snapshot.data().payload}:{status:'miss'};
  }catch(error){if(error.code==='permission-denied')return {status:'unavailable'};throw error;}
 }
 assert.equal(actor,'author');
 if(op==='generate'){
  keys('hash','checkedText');assert.equal(hash,demoHash);assert.equal(body.checkedText,checkedText);assert.equal(activated,false);activated=true;
  await queue(proofJob);
  const outcome=await Promise.all([worker(workerUid,proofJob,revision,'ready'),worker(competitorUid,proofJob,revision,'ready')]);
  assert.deepEqual(outcome.map(x=>x.phase).sort(),['held','ready']);firstCalls=outcome.reduce((sum,x)=>sum+x.calls,0);assert.equal(firstCalls,1);
  winner=Object.freeze(outcome.find(x=>x.phase==='ready'));
  assert.deepEqual(Object.keys(winner).sort(),['calls','checkedTextSha256','phase','uid']);
  const staged=await privateDraft();
  const read=async seq=>{const fields=(await getDocFromServer(event(A,proofJob,seq))).data();return {phase:fields.phase,at:fields.at.toDate().toISOString()};};
  const events=await Promise.all([1,2,3,4,5].map(read));
  assert.deepEqual(events.map(e=>e.phase),['queued','claimed','processing','validating','ready']);
  assert.ok(events.every((e,i)=>!i||e.at>=events[i-1].at));
  return {phase:'ready',revision,payload:staged.payload,answer:staged.packet.questions[0].answer,events};
 }
 assert.ok(winner,'Draft required');
 const staged=await privateDraft();
 if(op==='review'){
  keys('revision','displayed');
  if(body.revision!==revision||body.displayed!==staged.payload)return {accepted:false};
  assert.ok(await transition(A,proofJob,'ready','reviewed',{actor:'owner',review:{revisionId:body.revision,shared:staged.payload!=null}}));
  await publishFixtureAfterReview(school(winner.uid),{bank,hash:demoHash,revision,ownerUid:author,jobId:proofJob,course,payload:staged.payload,checkedTextSha256:winner.checkedTextSha256});
  return {accepted:true};
 }
 if(op==='save'){
  keys();assert.equal((await getDocFromServer(row(A,proofJob))).data().phase,'reviewed');
  await privateSave.save(staged.packet);return {saved:true};
 }
 if(op==='withdraw'){
  keys('revision');assert.equal(body.revision,revision);await withdrawFixture(A,bank,revision);return {withdrawn:true};
 }
 throw Error('Unknown synthetic fixture action');
}
const html=`<!doctype html><meta charset="utf-8"><title>Synthetic worksheet acceptance</title><h1>Worksheet loopback fixture</h1>
<label>Synthetic worksheet<input id="file" type="file"></label><p id="checked">${checkedText}</p><p id="status" role="status"></p>
<button hidden id="generate">Simulate Generate</button><ol id="trail"></ol><p id="draft"></p><pre id="projection"></pre>
<button hidden id="review">Review the displayed generic draft</button><button hidden id="save">Save privately</button><button hidden id="withdraw">Withdraw reuse</button>
<script type="module" src="/fixture.js"></script>`;
try{
 await env.withSecurityRulesDisabled(async context=>{
  const db=context.firestore(),b=writeBatch(db);b.set(doc(db,'worksheetBankScopes',bank),{schema:1,mode:'worksheet-bank',course});
  for(const uid of [author,reader])b.set(doc(db,'users',uid,'worksheetBankAccess',bank),{schema:1,mode:'reuse'});
  b.set(doc(db,'users',author,'worksheetAccess','pilot'),{schema:1,mode:'worksheet-jobs',course});
  b.set(doc(db,'users',author,'homeworkAccess','import'),{schema:1,mode:'import'});
  for(const uid of [workerUid,competitorUid])b.set(doc(db,'worksheetRunnerGrants',uid),{schema:1,mode:'worksheet-runner',ownerUid:author,expiresAt:expires()});
  b.set(bankDoc(db,'eligible',demoHash),{schema:1,checkedTextSha256:checkedHash});await b.commit();
 });
 const browser=await readFile(new URL('./worksheet-loopback-browser.mjs',import.meta.url));
 const preview=await readFile(new URL('../../src/homework/worksheet-preview.js',import.meta.url));
 let serverError;
 server=createServer(async(req,res)=>{
  res.setHeader('Content-Security-Policy',"default-src 'none'; script-src 'self'; connect-src 'self'; form-action 'none'; base-uri 'none'");
  res.setHeader('Cache-Control','no-store');
  const path=req.url.split('?')[0];
  try{
   if(req.method==='POST'&&path==='/fixture'){
    let raw='';for await(const piece of req){raw+=piece;if(raw.length>2048)throw Error('Fixture request too large');}
    const body=JSON.parse(raw);requests.push(body);const result=await fixture(body);
    res.setHeader('Content-Type','application/json');res.end(JSON.stringify(result));
   }else if(req.method==='GET'&&path==='/'){res.setHeader('Content-Type','text/html; charset=utf-8');res.end(html);}
   else if(req.method==='GET'&&['/fixture.js','/preview.js'].includes(path)){res.setHeader('Content-Type','text/javascript');res.end(path==='/fixture.js'?browser:preview);}
   else {res.statusCode=404;res.end();}
  }catch(error){serverError=error;res.statusCode=500;res.end();}
 });
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));const origin=`http://127.0.0.1:${server.address().port}`;
 profile=await mkdtemp(join(tmpdir(),'worksheet-loopback-'));const session=await launchChrome(profile,{loopbackOnly:true});chrome=session.chrome;
 const endpoint=new URL(session.endpoint);assert.ok(['127.0.0.1','localhost'].includes(endpoint.hostname));
 const debugHttp=`http://127.0.0.1:${endpoint.port}`;
 const tabs=await (await fetch(debugHttp+'/json/list')).json();
 async function tab(info){
  const page=new URL(info.webSocketDebuggerUrl);assert.ok(['127.0.0.1','localhost'].includes(page.hostname));
  const ws=new WebSocket(page);sockets.push(ws);
  await new Promise((resolve,reject)=>{ws.addEventListener('open',resolve,{once:true});ws.addEventListener('error',reject,{once:true});});
  let seq=0;const replies=new Map();
  ws.addEventListener('message',event=>{const message=JSON.parse(event.data);if(message.id){replies.get(message.id)?.(message);replies.delete(message.id);}
   if(message.method==='Network.requestWillBeSent'&&!message.params.request.url.startsWith(origin+'/'))egress.push(message.params.request.url);});
  const cdp=(method,params={})=>new Promise((resolve,reject)=>{const id=++seq;replies.set(id,message=>{clearTimeout(timeout);if(message.error)reject(Error(method));else resolve(message.result);});
   const timeout=setTimeout(()=>{replies.delete(id);reject(Error('Chromium timeout: '+method));},25000);ws.send(JSON.stringify({id,method,params}));});
  const evalJs=async expression=>{
   const result=await cdp('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});
   assert.ok(!result.exceptionDetails,expression);return result.result.value;
  };
  const wait=async expression=>{for(let i=0;i<300;i++){if(serverError)throw serverError;if(await evalJs(expression))return;await new Promise(r=>setTimeout(r,50));}throw Error('Browser state did not arrive: '+expression);};
  const phase=name=>wait(`document.body?.dataset.phase===${JSON.stringify(name)}`);
  const navigate=async actor=>{await cdp('Page.navigate',{url:origin+'/?actor='+actor});await wait(`location.search==='?actor=${actor}'&&document.body?.dataset.phase==='idle'`);};
  await cdp('Network.enable');await cdp('Page.enable');return {evalJs,phase,navigate};
 }
 const {evalJs,phase,navigate}=await tab(tabs.find(t=>t.type==='page'));
 const response=await fetch(debugHttp+'/json/new?about:blank',{method:'PUT'});assert.ok(response.ok);
 const other=await tab(await response.json());
 await navigate('author');await evalJs('fixturePick({changed:true})');await phase('rejected');assert.equal(requests.length,0);
 await evalJs('fixturePick()');await phase('miss');assert.equal(activated,false);assert.equal(requests[0].hash,demoHash);
 await evalJs("document.getElementById('generate').click()");await phase('ready');
 const staged=await privateDraft();await assertFails(getDocFromServer(draft(B,proofJob)));
 assert.equal(await evalJs("document.querySelectorAll('#trail time[datetime]').length"),5);
 assert.equal(await evalJs("document.getElementById('draft').textContent"),'5');
 assert.equal((await getDocFromServer(input(A,proofJob))).data().checkedText,checkedText);
 assert.deepEqual(Object.keys((await getDocFromServer(input(A,proofJob))).data()).sort(),['checkedText','createdAt','schema']);
 assert.equal((await getDocFromServer(bankDoc(B,'solutions',demoHash))).exists(),false);
 assert.equal(await privateSave.get(staged.packet.id),null);await assertFails(getDocFromServer(proof(A,proofJob)));
 await evalJs("document.getElementById('projection').textContent+=' ' ;document.getElementById('review').click()");await phase('review-rejected');
 assert.equal((await getDocFromServer(row(A,proofJob))).data().phase,'ready');
 await evalJs("document.getElementById('projection').textContent=document.getElementById('projection').textContent.trim();document.getElementById('review').click()");await phase('reviewed');
 assert.deepEqual((await getDocFromServer(row(A,proofJob))).data().review,{revisionId:revision,shared:true});
 assert.equal(await privateSave.get(staged.packet.id),null);
 await evalJs("document.getElementById('save').click()");await phase('saved');assert.deepEqual(await privateSave.get(staged.packet.id),staged.packet);
 await assertFails(getDocFromServer(doc(B,'users',author,'homework',staged.packet.id)));
 await other.navigate('reader');await other.evalJs('fixturePick()');await other.phase('hit');assert.equal(await other.evalJs("document.getElementById('projection').textContent"),staged.payload);
 assert.deepEqual(Object.keys((await getDocFromServer(bankDoc(B,'solutions',demoHash))).data()).sort(),['payload','revisionId','schema']);
 await assertFails(getDocFromServer(bankDoc(B,'publications',revision)));
 assert.equal(firstCalls,1);assert.equal(requests.filter(r=>r.op==='generate').length,1);
 await other.evalJs('fixtureChangedLookup()');await other.phase('miss');assert.equal(requests.at(-1).hash,changedHash);
 await assertFails(getDocsFromServer(query(collection(B,'worksheetBanks',bank,'solutions'),limit(1))));
 await other.navigate('outside');await other.evalJs('fixturePick()');await other.phase('unavailable');assert.equal(await other.evalJs("document.getElementById('generate').hidden"),true);
 await evalJs("document.getElementById('withdraw').click()");await phase('withdrawn');
 await other.navigate('reader');await other.evalJs('fixturePick()');await other.phase('unavailable');
 assert.equal(await other.evalJs("document.getElementById('generate').hidden"),true);assert.deepEqual(await privateSave.get(staged.packet.id),staged.packet);
 for(const [scenario,reason,calls] of [['unknown-quota','credit-unverified',0],['exhausted','credit-exhausted',0],['invalid-draft','validation-failed',1],['provider-exhausted','credit-exhausted',1],['ambiguous','provider-ambiguous',1]]){
  const id='loopback-'+scenario;await queue(id);const result=await worker(workerUid,id,newRevision(),scenario);
  assert.deepEqual(result,{phase:'failed',reason,calls});assert.equal((await getDocFromServer(row(A,id))).data().reason,reason);
 }
 const broken='loopback-interrupted',brokenRev=newRevision();await queue(broken);
 assert.deepEqual(await worker(workerUid,broken,brokenRev,'interrupted'),{phase:'processing',calls:0});
 assert.deepEqual(await worker(workerUid,broken,brokenRev,'ready'),{phase:'held',calls:0});
 assert.equal((await getDocFromServer(row(A,broken))).data().phase,'processing');
 assert.deepEqual(egress,[]);
 assert.ok(!JSON.stringify(requests).includes('synthetic-local-only.pdf')&&!JSON.stringify(requests).includes('%PDF'));
 console.log('PASS synthetic worksheet loopback: real Chromium + demo Firestore; owner-only immutable Firestore draft and revision-bound review; exact reuse, withdrawal, one worker, no restart retry; no off-origin page requests');
}finally{
 for(const child of children)child.kill('SIGKILL');
 for(const ws of sockets)ws.close();if(chrome&&chrome.exitCode===null){const exited=new Promise(resolve=>chrome.once('exit',resolve));chrome.kill('SIGKILL');await exited;}
 if(server)await new Promise(resolve=>server.close(resolve));if(profile)await rm(profile,{recursive:true,force:true});await env.cleanup();
}
