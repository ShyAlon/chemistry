import {removeWorksheetDraft} from '../../scripts/worksheet-draft-rule-patch.mjs';
import {toView} from '../../src/progress-model.js';
import {homeworkStore} from '../../src/homework/store.js';
import {testWorksheetRules} from './worksheet-rules.mjs';
import {testWorksheetBank} from './worksheet-bank-rules.mjs';
import fs from 'node:fs';import assert from 'node:assert/strict';import {initializeTestEnvironment,assertFails} from '@firebase/rules-unit-testing';import {doc,setDoc,getDoc,getDocs,query,limit,collection,deleteDoc,serverTimestamp,writeBatch} from 'firebase/firestore';import catalogue from '#catalogue';import {sessions} from '../../src/practice-sessions.js';import {buildManifest,recordId,LEGACY_NANO_PROGRESS_LIMIT} from '../../src/progress-model.js';import {firebaseProgressGateway} from '../../src/progress-firebase.js';import {firebaseMockExamGateway} from '../../src/mock-exam/firebase.js';import {templates84101} from '../../src/mock-exam/templates-84101.js';import {createAttempt,submitAttempt} from '../../src/mock-exam/attempt.js';import {firebaseCalibrationGateway} from '../../src/calibration/firebase.js';
const projectId='demo-chem-progress',host=process.env.FIRESTORE_EMULATOR_HOST;if(!/^127\.0\.0\.1:\d+$/.test(host))throw Error('Loopback emulator required');const [hostname,port]=host.split(':'),env=await initializeTestEnvironment({projectId,firestore:{host:hostname,port:Number(port),rules:fs.readFileSync('operations/firestore/progress.rules','utf8')}}),manifest=buildManifest(catalogue.courses.map(c=>({...c,topics:c.topics.map(t=>({...t,...t.content}))})),sessions),A=env.authenticatedContext('progress-a').firestore(),B=env.authenticatedContext('progress-b').firestore(),N=env.unauthenticatedContext().firestore();let account={uid:'progress-a'},checks=0;const ga=firebaseProgressGateway('progress-a',manifest,{db:A,account:()=>account}),[rid,m]=Object.entries(manifest).find(([,m])=>m.kind==='topic'),q=Object.keys(m.questions)[0],q2=Object.keys(m.questions)[1],at='2026-11-22T16:00:00.000Z',op=(item=q,correct=true)=>({record:rid,item,value:{correct,kind:m.questions[item],at}}),ref=doc(A,`users/progress-a/studyProgress/${rid}`),check=async(label,fn)=>{await fn();checks++;console.log('PASS '+label);};
try{await env.clearFirestore();
 const originalE9=JSON.parse(fs.readFileSync('tests/fixtures/nuclear-E9-before-standalone.json','utf8'));
 const e9Record=recordId('nuclear','E9'),e9Current=manifest[e9Record];
 const e9Legacy=buildManifest([{id:'nuclear',topics:[{id:'E9',quiz:originalE9.content.quiz}]}],[])[e9Record];
 const quizCatalogue=Object.fromEntries(Object.entries(manifest).map(([id,m])=>[id,m.kind==='practice'?{'@practice':true}:m.questions]));
 const publishFixture=async questions=>env.withSecurityRulesDisabled(async context=>setDoc(doc(context.firestore(),'quizCatalogue/published'),{schema:1,questions}));
 await publishFixture({...quizCatalogue,[e9Record]:e9Legacy.questions});
 await check('E9 replacement IDs require an additive quiz catalogue and preserve saved answers',async()=>{
  const uid='synthetic-e9-owner',db=env.authenticatedContext(uid).firestore(),user=()=>({uid});
  const legacy=firebaseProgressGateway(uid,{[e9Record]:e9Legacy},{db,account:user});
  const current=firebaseProgressGateway(uid,{[e9Record]:e9Current},{db,account:user});
  const write=(gw,meta,item)=>gw.commit({record:e9Record,item,value:{correct:true,kind:meta.questions[item],at}},meta);
  await write(legacy,e9Legacy,'11');
  await write(legacy,e9Legacy,'10');
  await assertFails(write(current,e9Current,'21'));
  await publishFixture(quizCatalogue);
  await assertFails(write(current,e9Current,'21'));
  await publishFixture({...quizCatalogue,[e9Record]:{...e9Legacy.questions,...e9Current.questions}});
  for(const item of ['20','21','22','23','24'])await write(current,e9Current,item);
  await write(legacy,e9Legacy,'9');
  const records=await current.load(),legacyRecords=await legacy.load();
  assert.equal(records[e9Record].answers['11'].kind,'numeric');
  assert.equal(records[e9Record].answers['21'].kind,'mcq');
  const visible=toView(records,{[e9Record]:e9Current}).nuclear.E9.answers;
  assert.deepEqual(Object.keys(visible),['10','20','21','22','23','24']);
  assert.deepEqual(Object.keys(toView(legacyRecords,{[e9Record]:e9Legacy}).nuclear.E9.answers),['9','10','11']);
 });
 await check('published validation catalogue is admin-only',async()=>{await assertFails(getDoc(doc(A,'quizCatalogue/published')));await assertFails(setDoc(doc(B,'quizCatalogue/published'),{schema:1,questions:{}}));});
 await check('real adapter saves and loads owned progress',async()=>{await ga.commit(op(),m);assert.equal((await ga.load())[rid].answers[q].correct,true);});
 await check('B and anonymous reads, lists, writes and deletes are denied',async()=>{for(const db of [B,N]){const r=doc(db,ref.path);await assertFails(getDoc(r));await assertFails(getDocs(collection(db,'users/progress-a/studyProgress')));await assertFails(setDoc(r,{schema:1}));await assertFails(deleteDoc(r));}});
 await check('different question writes merge and same-answer latest write wins',async()=>{if(q2)await ga.commit(op(q2),m);await ga.commit(op(q,false),m);const d=(await ga.load())[rid];assert.equal(d.answers[q].correct,false);if(q2)assert.ok(d.answers[q2]);});
 await check('exact uncertain acknowledgement retry does not add metadata',async()=>{await ga.commit(op(q,false),m);const d=(await ga.load())[rid];assert.equal(d.answers[q].revision,undefined);assert.equal(d.answers[q].operationId,undefined);});
 await check('typed fields, unknown questions, unknown records and activity paths denied',async()=>{await assertFails(ga.commit({...op(),value:{...op().value,text:'private'}},m));await assertFails(ga.commit({...op(),item:'unknown'},m));await assertFails(ga.commit({...op(),record:'unknown'},m));await assertFails(setDoc(doc(A,'users/progress-a/activity/today'),{visits:1}));});
 await check('server timestamps, schema and answer kinds enforced',async()=>{const d=(await getDoc(ref)).data();await assertFails(setDoc(ref,{...d,updatedAt:'client'}));await assertFails(setDoc(ref,{...d,schema:99,updatedAt:serverTimestamp()}));await assertFails(ga.commit({...op(),value:{...op().value,kind:'wrong'}},m));});
 await check('old Nano progress is retired without touching other courses or allowing legacy writes',async()=>{
  const oldId='nano~N1',old=doc(A,'users/progress-a/studyProgress/'+oldId);
  const value={schema:1,course:'nano',topic:'N1',kind:'topic',answers:{'1':{correct:true,kind:'mcq',at}},updatedAt:serverTimestamp()};
  await env.withSecurityRulesDisabled(async context=>{
   const db=context.firestore(),b=writeBatch(db);
   for(let n=1;n<=LEGACY_NANO_PROGRESS_LIMIT;n++)b.set(doc(db,'users/progress-a/studyProgress/nano~N'+n),{...value,topic:'N'+n});
   await b.commit();
  });
  const active=await ga.load();
  assert.ok(active[rid].answers[q]);assert.ok(!active[oldId]);assert.ok(!active[recordId('nano','N1')]);
  assert.ok((await getDoc(old)).exists(),'rollout does not silently delete stored records');
  await assertFails(setDoc(old,{...value,changedQuestion:'1'}));
 });
 const catalogueRecords=Object.keys(manifest).length;
 await check('all '+catalogueRecords+' catalogue records fit Rules validation limits',async()=>{for(const [id,meta] of Object.entries(manifest)){const item=meta.kind==='topic'?Object.keys(meta.questions)[0]:'result',value=meta.kind==='topic'?{correct:true,kind:meta.questions[item],at}:{choices:Array(10).fill(0),score:7,at,attempts:1};await ga.commit({record:id,item,value},meta);}assert.equal(Object.keys(await ga.load()).length,catalogueRecords);});
 await check('new Nano N21–N28 save self-assessed answers and reject unlisted questions',async()=>{
  for(let n=21;n<=28;n++){const id=recordId('nano','N'+n),meta=manifest[id];assert.equal(meta.questions['1'],'written');const value={correct:true,kind:'written',at};await ga.commit({record:id,item:'1',value},meta);assert.equal((await getDoc(doc(A,'users/progress-a/studyProgress/'+id))).data().answers['1'].kind,'written');await assertFails(ga.commit({record:id,item:'999',value},meta));}
 });
 await check('Nano PV N14–N20 accept owner quiz 1 and deny all foreign access',async()=>{
  for(const topic of ['N14','N15','N16','N17','N18','N19','N20']){
   const id=recordId('nano',topic),meta=manifest[id],value={correct:true,kind:'mcq',at};
   assert.equal(meta.questions['1'],'mcq');
   assert.equal(Object.keys(meta.questions).length,5);
   const own=doc(A,`users/progress-a/studyProgress/${id}`);
   await ga.commit({record:id,item:'1',value},meta);
   assert.deepEqual((await getDoc(own)).data().answers['1'],value);
   await assertFails(ga.commit({record:id,item:'999',value},meta));
   await assertFails(ga.commit({record:id,item:'1',value:{...value,kind:'written'}},meta));
   const valid=(await getDoc(own)).data();
   for(const db of [B,N]){
    const other=doc(db,own.path);
    await assertFails(getDoc(other));
    await assertFails(setDoc(other,{...valid,updatedAt:serverTimestamp()}));
    await assertFails(deleteDoc(other));
   }
   assert.deepEqual((await getDoc(own)).data().answers['1'],value);
  }
 });
 await check('practice invalid choices or unapproved fields denied',async()=>{const [id,meta]=Object.entries(manifest).find(([,m])=>m.kind==='practice'),v={choices:Array(10).fill(4),score:7,at,attempts:1};await assertFails(ga.commit({record:id,item:'result',value:v},meta));await assertFails(ga.commit({record:id,item:'result',value:{...v,choices:Array(10).fill(0),draft:'private'}},meta));});
 await check('topic reset deletes target, retains other records and creates no history',async()=>{await ga.reset(`topic.${m.course}.${m.topic}`);assert.equal((await getDoc(ref)).exists(),false);assert.equal(Object.keys(await ga.load()).length,catalogueRecords-1);await env.withSecurityRulesDisabled(async c=>assert.equal((await getDocs(collection(c.firestore(),'users/progress-a/studyEpochs'))).size,0));});
 await check('reset batch verifies all active and retired progress physically removed',async()=>{await ga.reset('all');assert.deepEqual(await ga.load(),{});assert.equal((await getDocs(collection(A,'users/progress-a/studyProgress'))).size,0);});
 await check('existing adult declaration and write-only reports unchanged',async()=>{await setDoc(doc(A,'users/progress-a'),{adultConfirmed:true});await getDoc(doc(A,'users/progress-a'));await assertFails(getDoc(doc(B,'users/progress-a')));await setDoc(doc(A,'misses/progress-fixture'),{question:'synthetic',uid:'progress-a'});await assertFails(getDoc(doc(A,'misses/progress-fixture')));});
 await check('account switch fences old gateway',async()=>{account={uid:'progress-b'};await assert.rejects(ga.commit(op(),m),e=>e.code==='progress/account-changed');account={uid:'progress-a'};});
 const mg=firebaseMockExamGateway('progress-a',{db:A,account:()=>account}),attempt=createAttempt(templates84101,{seed:'rules-demo',id:'mock-1'});
 await check('mock-exam gateway saves, lists and loads an owned attempt',async()=>{await mg.save(attempt);const all=await mg.load();assert.equal(all.length,1);assert.equal(all[0].id,'mock-1');assert.equal(all[0].questions.length,5);});
 await check('mock-exam B and anonymous access denied, owner delete allowed',async()=>{for(const db of [B,N]){const r=doc(db,'users/progress-a/mockExam/mock-1');await assertFails(getDoc(r));await assertFails(getDocs(collection(db,'users/progress-a/mockExam')));await assertFails(setDoc(r,{schema:1}));await assertFails(deleteDoc(r));}await mg.save(submitAttempt(attempt,new Date('2026-11-23T07:00:00.000Z')));await mg.remove(['mock-1']);assert.equal((await mg.load()).length,0);});
 await check('mock-exam rejects bad status, stale timestamps, oversize and id mismatch',async()=>{const bad={...attempt,questions:JSON.stringify(attempt.questions)};await assertFails(setDoc(doc(A,'users/progress-a/mockExam/mock-2'),{...bad,id:'mock-2',status:'graded',_ts:serverTimestamp()}));await assertFails(setDoc(doc(A,'users/progress-a/mockExam/mock-2'),{...bad,id:'mock-2',_ts:'client'}));await assertFails(setDoc(doc(A,'users/progress-a/mockExam/mock-2'),{...bad,id:'mock-2',questions:'x'.repeat(61000),_ts:serverTimestamp()}));await assertFails(setDoc(doc(A,'users/progress-a/mockExam/other'),{...bad,id:'mock-2',_ts:serverTimestamp()}));});
 await check('mock-exam account switch fences old gateway',async()=>{account={uid:'progress-b'};await assert.rejects(mg.save(attempt),e=>e.code==='mock-exam/account-changed');await assert.rejects(mg.load(),e=>e.code==='mock-exam/account-changed');account={uid:'progress-a'};});
 await check('retained study-day task rules allow owners and validate fields',async()=>{const task=doc(A,'users/progress-a/studyTasks/task-1');await setDoc(task,{schema:1,course:'84102',title:'review',minutes:50,deadline:'2026-12-06',status:'open',order:1,updatedAt:serverTimestamp()});assert.equal((await getDoc(task)).data().title,'review');await assertFails(setDoc(doc(A,'users/progress-a/studyTasks/bad'),{schema:1,course:'84102',title:'x',minutes:1000,deadline:'2026-12-06',status:'open',order:16,updatedAt:serverTimestamp()}));await assertFails(setDoc(doc(A,'users/progress-a/studyTasks/bad'),{schema:1,course:'84102',title:'x',minutes:50,deadline:'2026-12-06',status:'archived',order:16,updatedAt:serverTimestamp()}));await assertFails(setDoc(doc(A,'users/progress-a/studyTasks/bad'),{schema:1,course:'84102',title:'x',minutes:50,deadline:'06-12-2026',status:'open',order:16,updatedAt:serverTimestamp()}));await assertFails(setDoc(doc(A,'users/progress-a/studyTasks/bad'),{schema:1,course:'84102',title:'x',minutes:50,deadline:'2026-12-06',status:'open',order:16,note:'private',updatedAt:serverTimestamp()}));});
 await check('study-day task and day docs are owner-only',async()=>{for(const db of [B,N]){await assertFails(getDocs(collection(db,'users/progress-a/studyTasks')));await assertFails(getDocs(collection(db,'users/progress-a/studyDays')));await assertFails(setDoc(doc(db,'users/progress-a/studyTasks/t1'),{schema:1,course:'84102',title:'x',minutes:50,deadline:'2026-12-06',status:'open',order:1,updatedAt:serverTimestamp()}));await assertFails(setDoc(doc(db,'users/progress-a/studyDays/2026-12-06'),{schema:1,date:'2026-12-06',blocks:{},updatedAt:serverTimestamp()}));}});
 await check('study-day day doc validates id, blocks and block fields',async()=>{const record=doc(A,'users/progress-a/studyDays/2026-12-06');await setDoc(record,{schema:1,date:'2026-12-06',blocks:{B1:{taskId:'task-1',status:'done',focusSec:2400,note:'ok'}},updatedAt:serverTimestamp()});const day=(await getDoc(record)).data();assert.equal(day.blocks.B1.focusSec,2400);await assertFails(setDoc(doc(A,'users/progress-a/studyDays/2026-12-07'),{schema:1,date:'2026-12-06',blocks:{},updatedAt:serverTimestamp()}));await assertFails(setDoc(doc(A,'users/progress-a/studyDays/2026-12-07'),{schema:1,date:'2026-12-07',blocks:{B9:{taskId:'task-1',status:'done',focusSec:1,note:''}},updatedAt:serverTimestamp()}));await assertFails(setDoc(doc(A,'users/progress-a/studyDays/2026-12-07'),{schema:1,date:'2026-12-07',blocks:{B1:{taskId:'task-1',status:'halfway',focusSec:1,note:''}},updatedAt:serverTimestamp()}));await assertFails(setDoc(doc(A,'users/progress-a/studyDays/2026-12-07'),{schema:1,date:'2026-12-07',blocks:{B1:{taskId:'task-1',status:'done',focusSec:-1,note:''}},updatedAt:serverTimestamp()}));await assertFails(setDoc(doc(A,'users/progress-a/studyDays/2026-12-07'),{schema:1,date:'2026-12-07',blocks:{B1:{taskId:'task-1',status:'done',focusSec:1,note:'x'.repeat(201)}},updatedAt:serverTimestamp()}));});
 await check('calibration docs: owner gateway syncs, latest wins, B and anonymous denied, bad shapes denied',async()=>{const cg=firebaseCalibrationGateway('progress-a',{db:A,account:()=>account}),e={k:'practice:x:1',c:1,ok:0,t:Date.now(),q:'q',a:'a',x:'x',g:'g'};account={uid:'progress-a'};await cg.save('p1',e);await cg.save('p1',{...e,t:e.t+5,ok:1});assert.equal((await cg.load()).find(r=>r.k===e.k).ok,1);await assertFails(cg.save('p1',{...e,t:e.t-1000}));await assertFails(cg.save('p2',{...e,t:Date.now()+3*86400000}));await assertFails(cg.save('p3',{...e,c:2}));await assertFails(setDoc(doc(A,'users/progress-a/calibration/p4'),{...e,schema:1,extra:1,updatedAt:serverTimestamp()}));await assertFails(setDoc(doc(A,'users/progress-a/calibration/p5'),{...e,schema:1,q:'x'.repeat(301),updatedAt:serverTimestamp()}));for(const db of [B,N]){await assertFails(getDocs(collection(db,'users/progress-a/calibration')));await assertFails(getDoc(doc(db,'users/progress-a/calibration/p1')));await assertFails(setDoc(doc(db,'users/progress-a/calibration/p1'),{...e,schema:1,updatedAt:serverTimestamp()}));await assertFails(deleteDoc(doc(db,'users/progress-a/calibration/p1')))}await cg.remove(['p1']);assert.equal((await cg.load()).length,0);account={uid:'progress-b'};await assert.rejects(cg.save('p1',e),x=>x.code==='calibration/account-changed');account={uid:'progress-a'}});
 const hwGrant=(db,uid)=>doc(db,'users',uid,'homeworkAccess','import');
 const putGrant=(uid,mode='import',schema=1)=>env.withSecurityRulesDisabled(async context=>setDoc(hwGrant(context.firestore(),uid),{schema,mode}));
 const C=env.authenticatedContext('not-entitled').firestore();
 await check('homework pilot grant can only be issued by an admin and scoped to the owner',async()=>{
  assert.ok(!(await getDoc(hwGrant(A,'progress-a'))).exists());
  await assertFails(setDoc(hwGrant(A,'progress-a'),{schema:1,mode:'import'}));await assertFails(setDoc(hwGrant(C,'not-entitled'),{schema:1,mode:'import'}));
  await assertFails(getDocs(collection(A,'users/progress-a/homeworkAccess')));
  const h=homeworkStore('progress-a','84102',{db:A,account:()=>account});
  await assertFails(h.list());await putGrant('progress-a','other');await assertFails(h.list());
  await putGrant('progress-a','import',9);await assertFails(h.list());
  await putGrant('progress-a');await putGrant('progress-b');assert.equal((await getDoc(hwGrant(A,'progress-a'))).data().mode,'import');
  await assertFails(getDoc(hwGrant(B,'progress-a')));await assertFails(getDoc(hwGrant(N,'progress-a')));await assertFails(deleteDoc(hwGrant(A,'progress-a')));assert.ok((await h.list()).length===0);
 });
 await check('private homework owner saves/lists/opens, cannot overwrite, and can delete',async()=>{
  const h=homeworkStore('progress-a','general-chemistry-2',{db:A,account:()=>account});
  const p={version:1,id:'rules-fixture',course:'general-chemistry-2',title:'Synthetic fixture',provider:'manual',questions:[{id:'q-1',title:'Synthetic',prompt:'fixture',steps:[{label:'Step',text:'fixture'}],answer:'fixture',check:'fixture',uncertainties:[]}]};
  await h.save(p);assert.deepEqual(await h.list(),[{id:p.id,title:p.title}]);assert.deepEqual(await h.get(p.id),p);
  await assert.rejects(h.save({...p,title:'replace'}),/packet-already-exists/);
  const own=doc(A,'users/progress-a/homework/'+p.id),raw=(await getDoc(own)).data();
  await assertFails(setDoc(own,{...raw,title:'replace',updatedAt:serverTimestamp()}));
  await assertFails(getDocs(collection(A,'users/progress-a/homework')));
  for(const db of [B,N]){
   const r=doc(db,own.path);await assertFails(getDoc(r));await assertFails(getDocs(query(collection(db,'users/progress-a/homework'),limit(40))));
   await assertFails(setDoc(doc(db,'users/progress-a/homework/foreign-fixture'),{...raw,id:'foreign-fixture',updatedAt:serverTimestamp()}));await assertFails(deleteDoc(r));
  }
  for(const extra of [{id:'mismatch'},{credential:'no'},{course:'unknown'},{payload:'ü'.repeat(160001)},{updatedAt:'client'}]){
   const key='bad-fixture';await assertFails(setDoc(doc(A,'users/progress-a/homework/'+key),{...raw,id:key,updatedAt:serverTimestamp(),...extra}));
  }
  const cOwn=doc(C,'users/not-entitled/homework/'+p.id);
  await assertFails(setDoc(cOwn,{...raw,updatedAt:serverTimestamp()}));await assertFails(getDoc(cOwn));await assertFails(deleteDoc(cOwn));
  await assertFails(getDocs(query(collection(C,'users/not-entitled/homework'),limit(40))));
  await env.withSecurityRulesDisabled(async context=>deleteDoc(hwGrant(context.firestore(),'progress-a')));
  await assertFails(h.get(p.id));await assertFails(h.list());await assertFails(h.remove(p.id));await putGrant('progress-a');assert.ok((await h.get(p.id))?.id===p.id);
  account={uid:'progress-b'};await assert.rejects(h.get(p.id),/account-changed/);account={uid:'progress-a'};
  await h.remove(p.id);assert.equal(await h.get(p.id),null);
 });
 if(process.env.HOMEWORK_PRIVATE_PACKET)await check('exact reviewed packet stays owner-only on loopback and deletes cleanly',async()=>{
  const local=fs.realpathSync(process.env.HOMEWORK_PRIVATE_PACKET);assert.ok(!local.startsWith(process.cwd()+'/'));
  const p=JSON.parse(fs.readFileSync(local,'utf8'));assert.ok(p.provider==='manual'&&p.questions.length===4);
  const h=homeworkStore('progress-a',p.course,{db:A,account:()=>account});
  await h.save(p);assert.ok(JSON.stringify(await h.get(p.id))===JSON.stringify(p),'The exact packet should round trip unchanged.');
  assert.ok((await h.list('P16')).some(x=>x.id===p.id));
  const own=doc(A,'users/progress-a/homework/'+p.id);
  for(const db of [B,N]){await assertFails(getDoc(doc(db,own.path)));await assertFails(getDocs(query(collection(db,'users/progress-a/homework'),limit(40))));}
  await h.remove(p.id);assert.ok(await h.get(p.id)===null);
 });
 await check('privacy closure fence blocks stale sessions and cannot be removed by clients',async()=>{await ga.commit(op(),m);await env.withSecurityRulesDisabled(async context=>setDoc(doc(context.firestore(),'users/progress-a/studyAccess/closed'),{closed:true}));await assertFails(ga.commit(op(),m));await assertFails(ga.load());await assertFails(getDoc(hwGrant(A,'progress-a')));await assertFails(getDocs(query(collection(A,'users/progress-a/homework'),limit(40))));await assertFails(deleteDoc(doc(A,'users/progress-a/studyAccess/closed')));await env.withSecurityRulesDisabled(async context=>{const db=context.firestore(),all=await getDocs(collection(db,'users/progress-a/studyProgress')),b=writeBatch(db);for(const d of all.docs)b.delete(d.ref);await b.commit();assert.equal((await getDocs(collection(db,'users/progress-a/studyProgress'))).size,0);});});
 const installed=fs.readFileSync('operations/firestore/progress.rules','utf8'),worksheetAddition=fs.readFileSync('operations/firestore/worksheet-jobs.addition.rules','utf8'),bankAddition=fs.readFileSync('operations/firestore/worksheet-bank.addition.rules','utf8');
 const draftAddition=fs.readFileSync('operations/firestore/worksheet-draft.addition.rules','utf8'),prior=removeWorksheetDraft(installed,draftAddition);
 assert.equal(prior.split(worksheetAddition).length,2,'Worksheet addition must occur exactly once');
 assert.equal(prior.split(bankAddition).length,2,'Shared bank addition must occur exactly once');
 // Each rollback installs the next older Rules only on this demo emulator.
 const withoutBank=prior.replace(bankAddition,'');
 await testWorksheetBank({env,check,projectId,hostname,port,priorRules:withoutBank,priorDraftRules:prior,installed});
 await testWorksheetRules({env,check,projectId,hostname,port,priorRules:withoutBank.replace(worksheetAddition,'')});
 if(process.env.HOMEWORK_ROLLBACK_BASELINE)await check('exact rollback restores existing progress and closes homework without deleting data',async()=>{
  const baseline=fs.readFileSync(process.env.HOMEWORK_ROLLBACK_BASELINE,'utf8');
  const id='rollback-learner',R=env.authenticatedContext(id).firestore();
  await env.withSecurityRulesDisabled(c=>setDoc(doc(c.firestore(),'users',id,'homeworkAccess','import'),{schema:1,mode:'import'}));
  const local=homeworkStore(id,'84102',{db:R,account:()=>({uid:id})});
  const packet={version:1,id:'rollback-fixture',course:'84102',title:'Synthetic only',provider:'manual',questions:[{id:'q-1',title:'Q',prompt:'Q',steps:[{label:'S',text:'S'}],answer:'A',check:'C',uncertainties:[]}]};
  await local.save(packet);assert.ok((await local.get(packet.id)).id===packet.id);
  const progressBefore=firebaseProgressGateway(id,manifest,{db:R,account:()=>({uid:id})});await progressBefore.commit(op(),m);assert.ok((await progressBefore.load())[rid]);
  const restore=await initializeTestEnvironment({projectId,firestore:{host:hostname,port:Number(port),rules:baseline}});
  try{
   const RR=restore.authenticatedContext(id).firestore(),after=homeworkStore(id,'84102',{db:RR,account:()=>({uid:id})});
   await assertFails(after.get(packet.id));await assertFails(after.list());await assertFails(after.remove(packet.id));await assertFails(getDoc(doc(RR,'users',id,'homeworkAccess','import')));
   const progressAfter=firebaseProgressGateway(id,manifest,{db:RR,account:()=>({uid:id})});assert.ok((await progressAfter.load())[rid]);await progressAfter.commit(op(q,false),m);
   assert.ok((await progressAfter.load())[rid].answers[q].correct===false);
   await restore.withSecurityRulesDisabled(async c=>assert.ok((await getDoc(doc(c.firestore(),'users',id,'homework',packet.id))).exists()));
  }finally{await restore.cleanup();}
 });
 console.log(JSON.stringify({checks,projectId,host,liveAccess:false}));
}finally{await env.cleanup();}
