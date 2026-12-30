import {removeWorksheetDraft} from '../../scripts/worksheet-draft-rule-patch.mjs';
import {toView} from '../../src/progress-model.js';
import {homeworkStore} from '../../src/homework/store.js';
import {testWorksheetRules} from './worksheet-rules.mjs';
import {testWorksheetBank} from './worksheet-bank-rules.mjs';
import fs from 'node:fs';import assert from 'node:assert/strict';import {initializeTestEnvironment,assertFails} from '@firebase/rules-unit-testing';import {doc,setDoc,getDoc,getDocs,query,limit,collection,deleteDoc,serverTimestamp,writeBatch} from 'firebase/firestore';import catalogue from '#catalogue';import {sessions} from '../../src/practice-sessions.js';import {buildManifest,recordId,LEGACY_NANO_PROGRESS_LIMIT} from '../../src/progress-model.js';import {firebaseProgressGateway} from '../../src/progress-firebase.js';import {firebaseMockExamGateway} from '../../src/mock-exam/firebase.js';import {templates84101} from '../../src/mock-exam/templates-84101.js';import {createAttempt,submitAttempt} from '../../src/mock-exam/attempt.js';import {firebaseCalibrationGateway} from '../../src/calibration/firebase.js';
const projectId='demo-chem-progress',host=process.env.FIRESTORE_EMULATOR_HOST;if(!/^127\.0\.0\.1:\d+$/.test(host))throw Error('Loopback emulator required');const [hostname,port]=host.split(':'),env=await initializeTestEnvironment({projectId,firestore:{host:hostname,port:Number(port),rules:fs.readFileSync('operations/firestore/progress.rules','utf8')}}),
 courses=catalogue.courses.map(c=>({...c,topics:c.topics.map(t=>({...t,...t.content}))})),manifest=buildManifest('progress-a',courses,sessions),
 A=env.authenticatedContext('progress-a').firestore(),B=env.authenticatedContext('progress-b').firestore(),N=env.unauthenticatedContext().firestore();let account={uid:'progress-a'},checks=0;
const ga=firebaseProgressGateway('progress-a',manifest,{db:A,account:()=>account}),[rid,m]=Object.entries(manifest).find(([,x])=>x.kind==='topic'),q=Object.keys(m.questions)[0],q2=Object.keys(m.questions)[1],at='2026-11-22T16:00:00.000Z',op=(item=q,correct=true)=>({record:rid,item,value:{correct,kind:m.questions[item],at}}),ref=doc(A,`users/progress-a/studyProgress/${rid}`),check=async(label,fn)=>{await fn();checks++;console.log('PASS '+label);},store=(c,id)=>doc(c,`users/progress-a/studyProgress/${id}`);
try{await env.clearFirestore();
 const legacyId=`${m.course}~${m.topic}`,legacyRef=store(A,legacyId);
 await check('a hash-keyed result saves and loads with no question list in the document',async()=>{
  assert.match(rid,/^p[0-9a-z]{13}$/);
  await ga.commit(op(),m);
  const stored=(await getDoc(ref)).data();
  assert.deepEqual(stored.answers[q],op().value);
  assert.equal(stored.schema,2);assert.equal(stored.loc,m.loc);
  assert.deepEqual(Object.keys(stored).sort(),['answers','changedQuestion','kind','loc','schema','updatedAt']);
  assert.equal((await ga.load())[rid].answers[q].correct,true);
 });
 await check('B and anonymous cannot read, list, write or delete a result',async()=>{for(const db of [B,N]){const r=doc(db,ref.path);await assertFails(getDoc(r));await assertFails(getDocs(collection(db,'users/progress-a/studyProgress')));await assertFails(setDoc(r,{schema:2}));await assertFails(deleteDoc(r));}});
 await check('shape and size are enforced without a published question list',async()=>{
  const other=store(A,'p0123456789abc');
  await setDoc(other,{schema:2,loc:'84102/P99',kind:'topic',answers:{'7':{correct:true,kind:'mcq',at}},changedQuestion:'7',updatedAt:serverTimestamp()});
  assert.equal((await getDoc(other)).data().loc,'84102/P99','an id this build does not know is still storable for its owner');
  const bad=d=>assertFails(setDoc(store(A,'p0123456789abd'),{...d,updatedAt:serverTimestamp()}));
  await bad({schema:2,loc:'84102/P99',kind:'topic',answers:{'7':{correct:'yes',kind:'mcq',at}},changedQuestion:'7'});
  await bad({schema:2,loc:'84102/P99',kind:'topic',answers:{'7':{correct:true,kind:'essay',at}},changedQuestion:'7'});
  await bad({schema:2,loc:'84102/P99',kind:'topic',answers:{'7':{correct:true,kind:'mcq',at:'2026-11-22'}},changedQuestion:'7'});
  await bad({schema:2,loc:'84102/P99',kind:'topic',answers:{'7':{correct:true,kind:'mcq',at,text:'draft'}},changedQuestion:'7'});
  await bad({schema:2,loc:'not a location',kind:'topic',answers:{'7':{correct:true,kind:'mcq',at}},changedQuestion:'7'});
  await bad({schema:2,loc:'84102/P99',kind:'topic',answers:{'7':{correct:true,kind:'mcq',at}},changedQuestion:'eight'});
  await bad({schema:2,loc:'84102/P99',kind:'topic',answers:{'7':{correct:true,kind:'mcq',at}},changedQuestion:'8'});
  await bad({schema:2,loc:'84102/P99',kind:'topic',answers:{'7':{correct:true,kind:'mcq',at}},changedQuestion:'7',extra:1});

  // Bypass the helper: it sets a server timestamp, which would neutralise this case.
  await assertFails(setDoc(store(A,'p0123456789abd'),{schema:2,loc:'84102/P99',kind:'topic',answers:{'7':{correct:true,kind:'mcq',at}},changedQuestion:'7',updatedAt:'client'}));
  const many=Object.fromEntries(Array.from({length:61},(_,i)=>[String(i+1),{correct:true,kind:'mcq',at}]));
  await assertFails(setDoc(store(A,'p0123456789abe'),{schema:2,loc:'84102/P99',kind:'topic',answers:many,changedQuestion:'1',updatedAt:serverTimestamp()}));
 });
 await check('a document id outside the key format is denied',async()=>{await assertFails(setDoc(store(A,'not-a-key'),{schema:2,loc:'84102/P99',kind:'topic',answers:{'1':{correct:true,kind:'mcq',at}},changedQuestion:'1',updatedAt:serverTimestamp()}));});
 await check('a second answer merges and cannot rewrite another key in the same write',async()=>{
  if(q2)await ga.commit(op(q2),m);
  const stored=(await getDoc(ref)).data();assert.ok(stored.answers[q]);if(q2)assert.ok(stored.answers[q2]);
  await assertFails(setDoc(ref,{schema:2,loc:m.loc,kind:'topic',answers:{[q]:{correct:false,kind:m.questions[q],at},'99':{correct:true,kind:'mcq',at}},changedQuestion:'99',updatedAt:serverTimestamp()}));
 });
 await check('a document written before the catalogue removal loads under the current key and is migrated',async()=>{
  await env.withSecurityRulesDisabled(async c=>{await deleteDoc(store(c.firestore(),legacyId));await deleteDoc(store(c.firestore(),rid));});
  await setDoc(legacyRef,{schema:1,course:m.course,topic:m.topic,kind:'topic',answers:{[q]:{correct:false,kind:m.questions[q],at}},changedQuestion:q,updatedAt:serverTimestamp()});
  assert.deepEqual((await ga.load())[rid].answers[q].correct,false,'the old document is visible immediately');
  for(let i=0;i<60&&(await getDoc(legacyRef)).exists();i++)await new Promise(r=>setTimeout(r,50));
  assert.equal((await getDoc(legacyRef)).exists(),false,'the old document is migrated and removed');
  const migrated=(await getDoc(ref)).data();assert.equal(migrated.schema,2);assert.equal(migrated.answers[q].correct,false);
 });
 await check('an older client keeps saving under the transition shape',async()=>{
  const old=store(A,legacyId);
  await setDoc(old,{schema:1,course:m.course,topic:m.topic,kind:'topic',answers:{[q]:{correct:true,kind:m.questions[q],at}},changedQuestion:q,updatedAt:serverTimestamp()});
  assert.equal((await getDoc(old)).data().answers[q].correct,true);
  await assertFails(setDoc(old,{schema:1,course:m.course,topic:m.topic,kind:'topic',answers:{[q]:{correct:'x',kind:m.questions[q],at}},changedQuestion:q,updatedAt:serverTimestamp()}));
  await assertFails(setDoc(store(A,'wrong~id'),{schema:1,course:m.course,topic:m.topic,kind:'topic',answers:{[q]:{correct:true,kind:m.questions[q],at}},changedQuestion:q,updatedAt:serverTimestamp()}));
 });
 await check('a document this build does not recognise is ignored instead of failing the load',async()=>{
  await env.withSecurityRulesDisabled(async c=>setDoc(store(c.firestore(),'unknown-legacy-id'),{schema:1,course:'gone',topic:'X',kind:'topic',answers:{'1':{correct:true,kind:'mcq',at}},updatedAt:serverTimestamp()}));
  const loaded=await ga.load();assert.ok(loaded[rid]);
 });
 await check('retired Nano generations stay unreadable and unwritable',async()=>{
  const oldId='nano~N1',old=store(A,oldId),value={schema:1,course:'nano',topic:'N1',kind:'topic',answers:{'1':{correct:true,kind:'mcq',at}},changedQuestion:'1',updatedAt:serverTimestamp()};
  await env.withSecurityRulesDisabled(async c=>{const b=writeBatch(c.firestore());for(let n=1;n<=LEGACY_NANO_PROGRESS_LIMIT;n++)b.set(store(c.firestore(),'nano~N'+n),{...value,topic:'N'+n});await b.commit();});
  const active=await ga.load();assert.ok(active[rid]);assert.ok(!active[recordId('progress-a','nano','N1')]);
  assert.ok((await getDoc(old)).exists(),'a rollout does not silently delete stored records');
  await assertFails(setDoc(old,{...value,changedQuestion:'1'}));
 });
 await check('every catalogued record saves under its own key',async()=>{for(const [id,meta] of Object.entries(manifest)){const item=meta.kind==='topic'?Object.keys(meta.questions)[0]:'result',value=meta.kind==='topic'?{correct:true,kind:meta.questions[item],at}:{choices:Array(10).fill(0),score:7,at,attempts:1};await ga.commit({record:id,item,value},meta);}assert.equal(Object.keys(await ga.load()).length,Object.keys(manifest).length);});
 await check('practice results are validated without a question list',async()=>{const [id,meta]=Object.entries(manifest).find(([,x])=>x.kind==='practice'),v={choices:Array(10).fill(4),score:7,at,attempts:1};await assertFails(ga.commit({record:id,item:'result',value:v},meta));await assertFails(ga.commit({record:id,item:'result',value:{...v,choices:Array(10).fill(0),draft:'private'}},meta));});
 await check('the account closure fence still blocks every write',async()=>{await env.withSecurityRulesDisabled(async c=>setDoc(doc(c.firestore(),'users/progress-a/studyAccess/closed'),{schema:1}));await assertFails(ga.commit(op(),m));await env.withSecurityRulesDisabled(async c=>deleteDoc(doc(c.firestore(),'users/progress-a/studyAccess/closed')));});
 await check('topic reset deletes the current and the old document and leaves the rest',async()=>{
  await setDoc(legacyRef,{schema:1,course:m.course,topic:m.topic,kind:'topic',answers:{[q]:{correct:true,kind:m.questions[q],at}},changedQuestion:q,updatedAt:serverTimestamp()});
  await ga.reset(`topic.${m.course}.${m.topic}`);
  assert.equal((await getDoc(ref)).exists(),false,'the current document is gone');
  assert.equal((await getDoc(legacyRef)).exists(),false,'the old document is gone too, so nothing migrates it back');
  assert.equal(Object.keys(await ga.load()).length,Object.keys(manifest).length-1);
 });
 await check('reset removes every shape, retired generation and leftover fixture',async()=>{
  await env.withSecurityRulesDisabled(async c=>{for(const id of ['unknown-legacy-id','p0123456789abc'])await deleteDoc(store(c.firestore(),id));});
  await ga.reset('all');assert.deepEqual(await ga.load(),{});assert.equal((await getDocs(collection(A,'users/progress-a/studyProgress'))).size,0);
 });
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
