import assert from 'node:assert/strict';
import {initializeTestEnvironment,assertFails} from '@firebase/rules-unit-testing';
import {collection,collectionGroup,deleteDoc,doc,getDoc,getDocs,limit,query,runTransaction,serverTimestamp,setDoc,Timestamp,where,writeBatch} from 'firebase/firestore';

// Called by the pinned, loopback-only progress Rules harness. All accounts/transcripts are synthetic.
export async function testWorksheetRules({env,check,projectId,hostname,port,priorRules}){
 const uid='worksheet-owner-a',other='worksheet-owner-b',importOnly='worksheet-import-only',runner='worksheet-runner-a',backup='worksheet-runner-backup',foreign='worksheet-runner-b',roleless='worksheet-runner-no-access';
 const owner=env.authenticatedContext(uid).firestore(),ownerOther=env.authenticatedContext(other).firestore(),legacy=env.authenticatedContext(importOnly).firestore();
 const worker=env.authenticatedContext(runner).firestore(),second=env.authenticatedContext(backup).firestore(),foreignDB=env.authenticatedContext(foreign).firestore(),noRole=env.authenticatedContext(roleless).firestore(),anon=env.unauthenticatedContext().firestore();
 const admin=fn=>env.withSecurityRulesDisabled(c=>fn(c.firestore()));
 const job=(db,id,user=uid)=>doc(db,'users',user,'worksheetJobs',id);
 const events=(db,id,user=uid)=>collection(job(db,id,user),'events');
 const event=(db,id,seq,user=uid)=>doc(events(db,id,user),'event-'+seq);
 const inp=(db,id,user=uid)=>doc(job(db,id,user),'input','checked');
 const claim=(db,id,user=uid)=>doc(job(db,id,user),'internal','claim');
 const pilot=(db,user)=>doc(db,'users',user,'worksheetAccess','pilot');
 const grant=(db,id)=>doc(db,'worksheetRunnerGrants',id);
 const close=(db,user)=>doc(db,'users',user,'studyAccess','closed');
 const future=()=>Timestamp.fromMillis(Date.now()+3600000);
 const registered={schema:1,mode:'worksheet-jobs',course:'84102'};
 const rig=(ownerUid=uid)=>({schema:1,mode:'worksheet-runner',ownerUid,expiresAt:future()});
 const start=(id,patch={})=>({schema:1,id,course:'84102',phase:'queued',reason:'',seq:1,lastEventId:'event-1',createdAt:serverTimestamp(),updatedAt:serverTimestamp(),expiresAt:future(),...patch});
 const stubInput={schema:1,checkedText:'Synthetic exercise: add two small integers.',createdAt:serverTimestamp()};
 const stateEvent=(id,seq,phase,actor,reason='')=>({schema:1,jobId:id,seq,phase,reason,actor,at:serverTimestamp()});
 const submit=(db,id,user=uid,{jobPatch={},inputPatch={},eventPatch={},omit=[]}={})=>{
  const b=writeBatch(db);
  if(!omit.includes('job'))b.set(job(db,id,user),start(id,jobPatch));
  if(!omit.includes('input'))b.set(inp(db,id,user),{...stubInput,...inputPatch});
  if(!omit.includes('event'))b.set(event(db,id,1,user),{...stateEvent(id,1,'queued','owner'),...eventPatch});
  return b.commit();
 };
 const move=(db,id,seq,phase,actor,{runnerUid,reason='',jobPatch={},eventPatch={},omit=[]}={})=>{
  const b=writeBatch(db);
  if(!omit.includes('job'))b.update(job(db,id),{phase,reason,seq,lastEventId:'event-'+seq,updatedAt:serverTimestamp(),...jobPatch});
  if(!omit.includes('event'))b.set(event(db,id,seq),{...stateEvent(id,seq,phase,actor,reason),...eventPatch});
  if(runnerUid)b.set(claim(db,id),{schema:1,runnerUid,at:serverTimestamp()});
  return b.commit();
 };
 await admin(async db=>{
  const b=writeBatch(db);b.set(pilot(db,uid),registered);b.set(pilot(db,other),registered);
  b.set(grant(db,runner),rig());b.set(grant(db,backup),rig());b.set(grant(db,foreign),rig(other));
  for(const user of [uid,importOnly])b.set(doc(db,'users',user,'homeworkAccess','import'),{schema:1,mode:'import'});
  await b.commit();
 });
 await check('worksheet pilot and separate runner grants are never client-writable',async()=>{
  assert.equal((await getDoc(pilot(owner,uid))).data().mode,'worksheet-jobs');
  assert.equal((await getDoc(pilot(legacy,importOnly))).exists(),false);
  for(const d of [owner,worker,ownerOther,noRole,anon]){
   await assertFails(setDoc(pilot(d,uid),registered));await assertFails(deleteDoc(pilot(d,uid)));
   await assertFails(getDoc(grant(d,runner)));await assertFails(setDoc(grant(d,runner),rig()));
  }
  await assertFails(getDoc(pilot(ownerOther,uid)));await assertFails(getDocs(collection(owner,'users',uid,'worksheetAccess')));
  await assertFails(submit(legacy,'import-is-not-worksheet',importOnly));
 });
 await check('the owner can create a scoped job only with input and initial event atomically',async()=>{
  for(const [id,omit] of [['missing-job',['job']],['missing-input',['input']],['missing-event',['event']]])await assertFails(submit(owner,id,uid,{omit}));
  await assertFails(submit(anon,'anonymous'));
  await assertFails(submit(ownerOther,'other-account'));
  await assertFails(submit(owner,'wrong-course',uid,{jobPatch:{course:'solid-state'}}));
  await submit(owner,'worksheet-alpha');
  const r=(await getDoc(job(owner,'worksheet-alpha'))).data();assert.equal(r.seq,1);assert.equal(r.phase,'queued');assert.equal(r.createdAt.toMillis(),r.updatedAt.toMillis());
  const e=(await getDoc(event(owner,'worksheet-alpha',1))).data();assert.equal(e.actor,'owner');assert.ok(e.at.isEqual(r.createdAt));
  await assertFails(submit(owner,'worksheet-alpha'));
 });
 await check('worksheet schema rejects extra fields, oversized input and client-forged clock or status',async()=>{
  await assertFails(submit(owner,'raw-field',uid,{inputPatch:{rawPdf:'not accepted'}}));
  await assertFails(submit(owner,'extra-title',uid,{jobPatch:{ownerMemo:'not allowed'}}));
  await assertFails(submit(owner,'extra-event',uid,{eventPatch:{payload:'not allowed'}}));
  await assertFails(submit(owner,'too-large',uid,{inputPatch:{checkedText:'x'.repeat(24001)}}));
  await assertFails(submit(owner,'not-text',uid,{inputPatch:{checkedText:{x:'no'}}}));
  await assertFails(submit(owner,'forged-time',uid,{jobPatch:{createdAt:Timestamp.fromMillis(1)}}));
  await assertFails(submit(owner,'forged-event-time',uid,{eventPatch:{at:Timestamp.fromMillis(1)}}));
  await assertFails(submit(owner,'expired-time',uid,{jobPatch:{expiresAt:Timestamp.fromMillis(1)}}));
  await assertFails(submit(owner,'long-expiry',uid,{jobPatch:{expiresAt:Timestamp.fromMillis(Date.now()+86400000+60000)}}));
  await assertFails(submit(owner,'spurious-ready',uid,{jobPatch:{phase:'ready'}}));
  await assertFails(submit(owner,'bad-event-id',uid,{jobPatch:{lastEventId:'Malformed!'}}));
 });
 await check('worksheet cross-owner access, group queries, unknown runners and oversized list are denied',async()=>{
  for(const db of [ownerOther,foreignDB,noRole,anon]){
   await assertFails(getDoc(job(db,'worksheet-alpha')));await assertFails(getDoc(inp(db,'worksheet-alpha')));await assertFails(getDoc(event(db,'worksheet-alpha',1)));
   await assertFails(getDocs(query(collection(db,'users',uid,'worksheetJobs'),limit(2))));
   await assertFails(getDocs(query(events(db,'worksheet-alpha'),limit(1))));
  }
  assert.equal((await getDocs(query(collection(owner,'users',uid,'worksheetJobs'),where('course','==','84102'),limit(2)))).size,1);
  assert.equal((await getDocs(query(collection(worker,'users',uid,'worksheetJobs'),where('course','==','84102'),limit(2)))).size,1);
  await assertFails(getDocs(query(collection(worker,'users',uid,'worksheetJobs'),limit(2))));
  await assertFails(getDocs(query(collection(worker,'users',uid,'worksheetJobs'),where('course','==','84102'))));
  await assertFails(getDocs(collection(owner,'users',uid,'worksheetJobs')));
  await assertFails(getDocs(query(collection(worker,'users',uid,'worksheetJobs'),where('course','==','84102'),limit(26))));
  await assertFails(getDocs(query(collectionGroup(owner,'worksheetJobs'),limit(2))));
  await assertFails(getDocs(query(collectionGroup(owner,'events'),limit(2))));
  await assertFails(getDocs(query(events(owner,'worksheet-alpha'),limit(9))));
  await assertFails(getDoc(inp(worker,'worksheet-alpha')));
  assert.equal((await getDoc(inp(owner,'worksheet-alpha'))).data().checkedText,stubInput.checkedText);
 });
 await check('owner cannot fabricate status or events or bind a Mac claim',async()=>{
  const id='worksheet-alpha';
  await assertFails(move(owner,id,2,'processing','owner'));await assertFails(move(owner,id,2,'ready','runner'));
  await assertFails(move(owner,id,2,'claimed','owner',{runnerUid:uid}));
  await assertFails(move(owner,id,2,'reviewed','owner'));await assertFails(move(owner,id,2,'cancelled','owner',{omit:['event']}));
  await assertFails(move(owner,id,2,'cancelled','owner',{omit:['job']}));
  await assertFails(move(owner,id,3,'cancelled','owner'));
  await assertFails(move(owner,id,2,'cancelled','owner',{eventPatch:{phase:'ready'}}));
  await assertFails(move(owner,id,2,'cancelled','owner',{eventPatch:{actor:'runner'}}));
  await assertFails(deleteDoc(job(owner,id)));await assertFails(deleteDoc(event(owner,id,1)));await assertFails(setDoc(inp(owner,id),stubInput));
 });
 await check('owner can cancel a queued job; no runner can claim it afterward',async()=>{
  const id='worksheet-cancel';await submit(owner,id);await move(owner,id,2,'cancelled','owner');
  assert.equal((await getDoc(job(owner,id))).data().phase,'cancelled');await assertFails(move(worker,id,3,'claimed','runner',{runnerUid:runner}));
 });
 await check('runner must pair claim with the transition and cannot act as the owner',async()=>{
  const id='worksheet-alpha';
  await assertFails(submit(worker,'worker-cannot-submit'));
  await assertFails(move(worker,id,2,'claimed','runner'));await assertFails(move(worker,id,2,'claimed','runner',{runnerUid:backup}));
  await assertFails(setDoc(claim(worker,id),{schema:1,runnerUid:runner,at:serverTimestamp()}));
  await assertFails(move(worker,id,2,'cancelled','runner'));
  await move(worker,id,2,'claimed','runner',{runnerUid:runner});
  assert.equal((await getDoc(inp(worker,id))).data().checkedText,stubInput.checkedText);
  await assertFails(move(owner,id,3,'cancelled','owner'));await assertFails(getDoc(claim(owner,id)));
  await assertFails(getDoc(claim(second,id)));await assertFails(getDoc(inp(second,id)));
  await assertFails(move(second,id,3,'processing','runner'));
 });
 await check('two trusted concurrent claims produce one job winner, with no effect in a retried transaction',async()=>{
  const id='worksheet-race';await submit(owner,id);let committed=0;
  const take=(db,runnerUid)=>runTransaction(db,async tx=>{
   if((await tx.get(job(db,id))).data().phase!=='queued')throw Error('already claimed');
   tx.update(job(db,id),{phase:'claimed',seq:2,lastEventId:'event-2',updatedAt:serverTimestamp()});
   tx.set(event(db,id,2),stateEvent(id,2,'claimed','runner'));
   tx.set(claim(db,id),{schema:1,runnerUid,at:serverTimestamp()});
  }).then(()=>{committed++;});
  const outcomes=await Promise.allSettled([take(worker,runner),take(second,backup)]);
  assert.equal(outcomes.filter(x=>x.status==='fulfilled').length,1);assert.equal(committed,1);
  assert.equal((await getDocs(query(events(owner,id),limit(8)))).size,2);
 });
 await check('verified runner lifecycle keeps immutable, server-timestamped events; owner review is separate',async()=>{
  const id='worksheet-alpha';await assertFails(move(worker,id,3,'ready','runner'));
  await move(worker,id,3,'processing','runner');await move(worker,id,4,'validating','runner');await move(worker,id,5,'ready','runner');
  await assertFails(getDoc(inp(worker,id)));await assertFails(move(worker,id,6,'reviewed','runner'));
  await move(owner,id,6,'reviewed','owner');await assertFails(move(owner,id,7,'reviewed','owner'));
  const all=(await getDocs(query(events(owner,id),limit(8)))).docs.map(x=>x.data()).sort((a,b)=>a.seq-b.seq);
  assert.deepEqual(all.map(x=>x.phase),['queued','claimed','processing','validating','ready','reviewed']);
  assert.deepEqual(all.map(x=>x.actor),['owner','runner','runner','runner','runner','owner']);
  assert.ok(all.every((x,n)=>!n||x.at.toMillis()>=all[n-1].at.toMillis()));
  await assertFails(setDoc(event(worker,id,3),stateEvent(id,3,'processing','runner')));
  await assertFails(deleteDoc(event(worker,id,3)));await deleteDoc(inp(worker,id));
 });
 await check('credit failure and ambiguous outcomes are explicit and never permit a silent second claim',async()=>{
  for(const [id,reason,during] of [['credits-before','credit-exhausted',false],['credits-during','credit-exhausted',true],['unverified','credit-unverified',false],['ambiguous','provider-ambiguous',true]]){
   await submit(owner,id);await move(worker,id,2,'claimed','runner',{runnerUid:runner});
   if(during)await move(worker,id,3,'processing','runner');const seq=during?4:3;
   await assertFails(move(worker,id,seq,'failed','runner',{reason:'free text not allowed'}));
   await move(worker,id,seq,'failed','runner',{reason});assert.equal((await getDoc(job(owner,id))).data().reason,reason);
   await assertFails(move(worker,id,seq+1,'processing','runner'));
   await assertFails(move(second,id,seq+1,'claimed','runner',{runnerUid:backup}));
  }
 });
 await check('input deletion, expiry, and loss of a grant prevent future private input access or new work',async()=>{
  const id='input-withdrawn';await submit(owner,id);await deleteDoc(inp(owner,id));await assertFails(move(worker,id,2,'claimed','runner',{runnerUid:runner}));
  const stale='stale-job';await submit(owner,stale);await move(worker,stale,2,'claimed','runner',{runnerUid:runner});
  await admin(db=>setDoc(job(db,stale),{expiresAt:Timestamp.fromMillis(1)},{merge:true}));
  await assertFails(getDoc(inp(owner,stale)));await assertFails(getDoc(inp(worker,stale)));await assertFails(move(worker,stale,3,'processing','runner'));
  assert.equal((await getDoc(job(owner,stale))).data().phase,'claimed');await deleteDoc(inp(worker,stale));
  await admin(db=>setDoc(grant(db,runner),{expiresAt:Timestamp.fromMillis(1)},{merge:true}));
  await assertFails(getDoc(job(worker,'worksheet-race')));await assertFails(getDoc(event(worker,'worksheet-race',1)));await admin(db=>setDoc(grant(db,runner),rig()));
  await admin(db=>deleteDoc(pilot(db,uid)));await assertFails(getDoc(job(owner,'worksheet-race')));await assertFails(getDoc(job(worker,'worksheet-race')));
  assert.ok((await getDoc(doc(owner,'users',uid,'homeworkAccess','import'))).exists());await admin(db=>setDoc(pilot(db,uid),registered));
 });
 await check('retargeting the course grant fails closed for existing jobs, event and runner claim data',async()=>{
  const id='worksheet-race';await admin(db=>setDoc(pilot(db,uid),{...registered,course:'84101'}));
  for(const db of [owner,worker,second]){
   await assertFails(getDoc(job(db,id)));await assertFails(getDoc(inp(db,id)));await assertFails(getDoc(event(db,id,1)));
   await assertFails(getDocs(query(collection(db,'users',uid,'worksheetJobs'),where('course','==','84102'),limit(2))));
  }
  for(const db of [worker,second])await assertFails(getDoc(claim(db,id)));
  await assertFails(move(owner,id,3,'cancelled','owner'));await admin(db=>setDoc(pilot(db,uid),registered));
 });
 await check('closure blocks owner and Mac sessions; no bank, credentials or provider path opened',async()=>{
  await admin(db=>setDoc(close(db,uid),{closed:true}));
  for(const d of [owner,worker,second]){await assertFails(getDoc(job(d,'worksheet-race')));await assertFails(getDoc(event(d,'worksheet-race',1)));}
  await assertFails(submit(owner,'cannot-resurrect'));
  await admin(db=>deleteDoc(close(db,uid)));await admin(db=>setDoc(close(db,runner),{closed:true}));
  await assertFails(getDoc(job(worker,'worksheet-alpha')));
  for(const p of ['worksheetBank/demo','users/'+uid+'/worksheetProvider/github','users/'+uid+'/worksheetJobs/worksheet-alpha/input/pdf','users/'+uid+'/worksheetJobs/worksheet-alpha/output/result']){
   for(const db of [owner,worker]){await assertFails(getDoc(doc(db,p)));await assertFails(setDoc(doc(db,p),{value:'not allowed'}));}
  }
 });
 await check('worksheet-only rollback preserves the earlier Homework import grant and stored job bytes',async()=>{
  const before=await initializeTestEnvironment({projectId,firestore:{host:hostname,port:Number(port),rules:priorRules}});
  try{
   const old=before.authenticatedContext(uid).firestore(),oldWorker=before.authenticatedContext(backup).firestore();
   assert.ok((await getDoc(doc(old,'users',uid,'homeworkAccess','import'))).exists());
   await assertFails(getDoc(job(old,'worksheet-alpha')));await assertFails(getDoc(job(oldWorker,'worksheet-alpha')));
   await before.withSecurityRulesDisabled(async c=>assert.ok((await getDoc(job(c.firestore(),'worksheet-alpha'))).exists()));
  }finally{await before.cleanup();}
 });
}
