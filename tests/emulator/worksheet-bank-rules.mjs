import assert from 'node:assert/strict';
import {initializeTestEnvironment,assertFails} from '@firebase/rules-unit-testing';
import {collection,collectionGroup,deleteDoc,doc,getDoc,getDocs,limit,query,serverTimestamp,setDoc,Timestamp,writeBatch} from 'firebase/firestore';
import {encodeGenericFixture,exactFixtureLookup,fixtureAttestCheckedText,fixtureSha256,publishFixtureAfterReview,runFixtureChoice,withdrawFixture} from './worksheet-bank-fixture.mjs';

export async function testWorksheetBank({env,check,projectId,hostname,port,priorRules}){
 const bank='synthetic-cohort-1',otherBank='synthetic-cohort-2',course='84102',author='bank-author',reader='bank-reader',outside='bank-outsider',runner='bank-runner';
 const A=env.authenticatedContext(author).firestore(),B=env.authenticatedContext(reader).firestore(),C=env.authenticatedContext(outside).firestore(),R=env.authenticatedContext(runner).firestore(),N=env.unauthenticatedContext().firestore();
 const admin=fn=>env.withSecurityRulesDisabled(c=>fn(c.firestore()));
 const path=(db,col,id,scope=bank)=>doc(db,'worksheetBanks',scope,col,id);
 const member=(db,uid,scope=bank)=>doc(db,'users',uid,'worksheetBankAccess',scope);
 const scope=(db,id=bank)=>doc(db,'worksheetBankScopes',id);
 const key=(db,col,id,uid=author)=>doc(db,'users',uid,col,id);
 const root=(db,id)=>key(db,'worksheetJobs',id);
 const extra=(db,id,list,k)=>doc(root(db,id),list,k);
 const claim=(db,id)=>extra(db,id,'internal','claim');
 const event=(db,id,seq)=>extra(db,id,'events','event-'+seq);
 const proof=(db,id)=>extra(db,id,'bankProof','exact');
 const input=(db,id)=>extra(db,id,'input','checked');
 const expiry=()=>Timestamp.fromMillis(Date.now()+3600000);
 const enc=new TextEncoder(),raw=enc.encode('synthetic fixture bytes; original not stored'),different=enc.encode('synthetic fixture bytes; changed'),raw2=enc.encode('synthetic eligible worksheet 2');
 const digest=await fixtureSha256(raw),digest2=await fixtureSha256(raw2);
 const checked='Synthetic prompt with full context',checkedDigest=await fixtureSha256(enc.encode(checked));
 const source={schema:1,checkedTextSha256:checkedDigest};
 const allowed={schema:1,mode:'reuse'},realm={schema:1,mode:'worksheet-bank',course};
 const items=[{steps:[{label:'Add',text:'Add the two quantities.',math:'3 + 2'}],answer:'5',check:'Subtract 2 to get 3.',uncertainties:[]}];
 const payload=encodeGenericFixture(items,course);
 const select=(db,bytes=raw,area=bank)=>exactFixtureLookup(db,area,bytes,course);
 const ev=(id,seq,phase,actor)=>({schema:1,jobId:id,seq,phase,reason:'',actor,at:serverTimestamp()});
 const start=async id=>{
  const b=writeBatch(A);b.set(root(A,id),{schema:1,id,course,seq:1,phase:'queued',reason:'',lastEventId:'event-1',createdAt:serverTimestamp(),updatedAt:serverTimestamp(),expiresAt:expiry()});
  b.set(event(A,id,1),ev(id,1,'queued','owner'));b.set(input(A,id),{schema:1,checkedText:checked,createdAt:serverTimestamp()});await b.commit();
 };
 const step=async(db,id,seq,phase)=>{
  const b=writeBatch(db);b.update(root(db,id),{seq,phase,lastEventId:'event-'+seq,updatedAt:serverTimestamp()});
  b.set(event(db,id,seq),ev(id,seq,phase,db===A?'owner':'runner'));
  if(phase==='claimed')b.set(claim(db,id),{schema:1,runnerUid:runner,at:serverTimestamp()});
  await b.commit();
 };
 const prepare=async id=>{await start(id);await step(R,id,2,'claimed');await step(R,id,3,'processing');await step(R,id,4,'validating');};
 const record=(hash=digest,revision='fixture-rev',override={})=>({schema:1,bank,fileSha256:hash,checkedTextSha256:checkedDigest,revisionId:revision,payload,at:serverTimestamp(),...override});
 const pub=(db,id='reviewed-fixture',revision='fixture-rev',hash=digest,projection=payload)=>publishFixtureAfterReview(db,{bank,hash,revision,ownerUid:author,jobId:id,checkedTextSha256:checkedDigest,course,payload:projection});
 const receipt=(id,fileSha256=digest)=>({schema:1,ownerUid:author,jobId:id,fileSha256,checkedTextSha256:checkedDigest,course,at:serverTimestamp()});
 await admin(async db=>{
  const b=writeBatch(db);b.set(scope(db),realm);b.set(scope(db,otherBank),realm);
  b.set(member(db,author),allowed);b.set(member(db,reader),allowed);b.set(member(db,outside,otherBank),allowed);
  b.set(path(db,'eligible',digest),source);b.set(path(db,'eligible',digest2),source);
  b.set(key(db,'worksheetAccess','pilot'),{schema:1,mode:'worksheet-jobs',course});
  b.set(doc(db,'worksheetRunnerGrants',runner),{schema:1,mode:'worksheet-runner',ownerUid:author,expiresAt:expiry()});
  b.set(key(db,'homeworkAccess','import'),{schema:1,mode:'import'});
  b.set(key(db,'homework','private-fixture'),{note:'synthetic owner-only progress and notes'});await b.commit();
 });
 await check('bank lookup uses exact bytes and explicit cohort membership, not possession as authentication',async()=>{
  assert.equal(digest.length,64);assert.notEqual(digest,await fixtureSha256(different));
  assert.equal(await select(B),null);assert.equal(await select(A,different),null);
  for(const db of [C,N,R]){await assertFails(select(db));await assertFails(select(db,different));}
  await assertFails(select(B,raw,otherBank));assert.equal(await select(C,raw,otherBank),null);
  await assertFails(getDoc(path(B,'solutions','not-a-file-hash')));
 });
 await check('shared bank configuration, eligibility and listing cannot be read or altered by learners',async()=>{
  for(const db of [A,B,C,N]){
   await assertFails(getDoc(scope(db)));await assertFails(getDoc(member(db,author)));
   await assertFails(getDoc(path(db,'eligible',digest)));await assertFails(setDoc(path(db,'eligible',digest),source));
   await assertFails(setDoc(member(db,author),allowed));await assertFails(setDoc(scope(db),realm));
  }
  for(const db of [A,B,R]){
   await assertFails(getDocs(query(collection(db,'worksheetBanks',bank,'solutions'),limit(1))));
   await assertFails(getDocs(query(collectionGroup(db,'solutions'),limit(1))));
   await assertFails(getDocs(query(collection(db,'worksheetBanks',bank,'eligible'),limit(1))));
  }
  assert.equal((await getDoc(path(R,'eligible',digest))).data().checkedTextSha256,checkedDigest);
 });
 await check('bank source proof needs a scoped claimant and exact checked content from the eligibility record',async()=>{
  const id='reviewed-fixture';await prepare(id);
  assert.equal(await fixtureAttestCheckedText((await getDoc(input(R,id))).data().checkedText,checkedDigest),checkedDigest);
  await assert.rejects(fixtureAttestCheckedText('Different synthetic checked content',checkedDigest),/did not match/);
  await assertFails(setDoc(proof(A,id),record()));await assertFails(setDoc(proof(B,id),record()));
  await assertFails(setDoc(proof(R,id),record(digest,'fixture-rev',{checkedTextSha256:'0'.repeat(64)})));
  await assertFails(setDoc(proof(R,id),record(await fixtureSha256(different))));
  await assertFails(setDoc(proof(R,id),record(digest,'fixture-rev',{bank:otherBank})));
  await setDoc(proof(R,id),record());await assertFails(setDoc(proof(R,id),record()));
  for(const db of [A,B,C,N])await assertFails(getDoc(proof(db,id)));
 });
 await check('publication fails before standard review or when the eligibility record changes',async()=>{
  const id='reviewed-fixture';await assertFails(pub(R));await step(R,id,5,'ready');await assertFails(pub(R));
  await step(A,id,6,'reviewed');
  await admin(db=>setDoc(path(db,'eligible',digest),{...source,checkedTextSha256:'1'.repeat(64)}));
  await assertFails(pub(R));await admin(db=>setDoc(path(db,'eligible',digest),source));
  await assertFails(pub(A));await assertFails(pub(B));
 });
 await check('reviewed output publishes atomically as a generic, immutable projection and no private fields',async()=>{
  const id='reviewed-fixture',revision='fixture-rev';
  await assertFails(setDoc(path(R,'publications',revision),receipt(id)));
  await assertFails(setDoc(path(R,'solutions',digest),{schema:1,revisionId:revision,payload}));
  await assertFails(pub(R,id,'different-revision'));await assertFails(pub(R,id,revision,digest2));
  await assertFails(pub(R,id,revision,digest,encodeGenericFixture([{...items[0],answer:'6'}],course)));
  const b=writeBatch(R);b.set(path(R,'solutions',digest),{schema:1,revisionId:revision,payload,ownerUid:author});b.set(path(R,'publications',revision),receipt(id));await assertFails(b.commit());
  assert.throws(()=>encodeGenericFixture([{...items[0],notes:'never copied'}],course),/invalid generic solution/);
  assert.throws(()=>encodeGenericFixture([{...items[0],prompt:'never copied'}],course),/invalid generic solution/);
  await pub(R);await assertFails(pub(R));await assertFails(setDoc(path(R,'solutions',digest),{schema:1,revisionId:revision,payload}));
  await assertFails(deleteDoc(path(R,'solutions',digest)));await assertFails(getDoc(path(A,'publications',revision)));await assertFails(getDoc(path(B,'publications',revision)));
  assert.deepEqual(Object.keys((await getDoc(path(B,'solutions',digest))).data()).sort(),['payload','revisionId','schema']);
  await assertFails(getDoc(root(B,id)));await assertFails(getDoc(input(B,id)));await assertFails(getDoc(event(B,id,6)));
  await assertFails(getDoc(key(B,'homework','private-fixture')));
 });
 await check('an unpaired or unsafe projection is not exposed even if seeded outside client Rules',async()=>{
  await admin(db=>setDoc(path(db,'solutions',digest2),{schema:1,revisionId:'unpaired-rev',payload}));await assertFails(select(B,raw2));
  await admin(async db=>{const b=writeBatch(db);b.set(path(db,'solutions',digest2),{schema:1,revisionId:'unpaired-rev',payload,ownerUid:author});
   b.set(path(db,'publications','unpaired-rev'),receipt('reviewed-fixture',digest2));await b.commit();});
  await assertFails(select(B,raw2));await assertFails(getDoc(path(B,'solutions',digest2)));
  await admin(async db=>{await deleteDoc(path(db,'solutions',digest2));await deleteDoc(path(db,'publications','unpaired-rev'));});
 });
 await check('second authorized learner reuses the exact reviewed solution with zero fake generation calls',async()=>{
  let calls=0;const fakeGenerate=()=>{calls++;return {source:'fake-generate'};};
  const hit=await runFixtureChoice(()=>select(B),fakeGenerate);assert.equal(hit.source,'reuse');assert.deepEqual(hit.result.items,items);assert.equal(calls,0);
  assert.deepEqual(hit.result.reference,{bank,fileSha256:digest,revisionId:'fixture-rev'});
  assert.equal((await runFixtureChoice(()=>select(B,different),fakeGenerate)).source,'fake-generate');assert.equal(calls,1);
  await assertFails(select(C));await assertFails(select(B,raw,otherBank));
  await assertFails(getDocs(query(collectionGroup(B,'solutions'),limit(1))));
 });
 await check('entitlement and source changes deny further bank reads without exposing private states',async()=>{
  await admin(db=>deleteDoc(path(db,'eligible',digest)));await assertFails(select(A));await assertFails(select(B));
  await admin(db=>setDoc(path(db,'eligible',digest),{...source,checkedTextSha256:'1'.repeat(64)}));await assertFails(select(B));
  await admin(db=>setDoc(path(db,'eligible',digest),source));assert.ok(await select(B));
  await admin(db=>setDoc(scope(db),{...realm,course:'84101'}));await assertFails(select(B));
  await admin(db=>setDoc(scope(db),realm));assert.ok(await select(B));
  await admin(db=>setDoc(key(db,'studyAccess','closed',reader),{closed:true}));await assertFails(select(B));
  await admin(db=>deleteDoc(key(db,'studyAccess','closed',reader)));assert.ok(await select(B));
  await admin(db=>deleteDoc(member(db,reader)));await assertFails(select(B));
  await admin(db=>setDoc(member(db,reader),allowed));
 });
 await check('only the original publisher can withdraw in one write and both learners lose future reads',async()=>{
  const revision='fixture-rev';
  for(const db of [B,C,R,N])await assertFails(withdrawFixture(db,bank,revision));
  await assertFails(withdrawFixture(A,bank,'not-the-published-revision'));
  await admin(db=>deleteDoc(member(db,author)));await assertFails(select(A));await assertFails(getDoc(proof(R,'reviewed-fixture')));assert.ok(await select(B));
  await withdrawFixture(A,bank,revision);await assertFails(select(B));
  await admin(db=>setDoc(member(db,author),allowed));await assertFails(select(A));await assertFails(getDoc(path(A,'solutions',digest)));
  await assertFails(deleteDoc(path(A,'withdrawals',revision)));await assertFails(withdrawFixture(A,bank,revision));
  assert.ok((await getDoc(key(A,'homework','private-fixture'))).exists());
 });
 await check('a bank-only rollback preserves worksheets, private homework and existing published bytes',async()=>{
  const before=await initializeTestEnvironment({projectId,firestore:{host:hostname,port:Number(port),rules:priorRules}});
  try{
   const old=before.authenticatedContext(author).firestore(),otherDb=before.authenticatedContext(reader).firestore();
   assert.ok((await getDoc(root(old,'reviewed-fixture'))).exists());assert.ok((await getDoc(key(old,'homework','private-fixture'))).exists());
   await assertFails(select(otherDb));await assertFails(withdrawFixture(old,bank,'fixture-rev'));
   await before.withSecurityRulesDisabled(async c=>assert.ok((await getDoc(path(c.firestore(),'solutions',digest))).exists()));
  }finally{await before.cleanup();}
 });
}
