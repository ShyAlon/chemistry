import {getDocFromServer,setDoc,serverTimestamp} from 'firebase/firestore';
import {createFakeWorksheetMac} from '../../operations/worksheet-mac/fake-runner.mjs';
import {encodeGenericFixture,fixtureAttestCheckedText} from './worksheet-bank-fixture.mjs';
import {bank,bankDoc,checkedText,competitorUid,course,draft,environment,input,proof,row,transition,workerUid} from './worksheet-loopback-transport.mjs';

// Invoked only as a child of the test fixture. Never invokes Copilot or a shell.
const [uid,id,hash,revision,scenario]=process.argv.slice(2);
if(![workerUid,competitorUid].includes(uid)||!/^loopback-[a-z-]+$/.test(id)||!/^[a-f0-9]{64}$/.test(hash)||!/^r-[a-f0-9]{24}$/.test(revision)||!['ready','unknown-quota','exhausted','invalid-draft','provider-exhausted','ambiguous','interrupted'].includes(scenario)||!process.send)throw Error('Synthetic worksheet fixture only');
const report=body=>new Promise((resolve,reject)=>process.send(body,error=>error?reject(error):resolve()));
const env=await environment();
try{
 const db=env.authenticatedContext(uid).firestore();
 let claimed;
 try{claimed=await transition(db,id,'queued','claimed',{claimUid:uid});}
 catch(error){
  if(error.code!=='permission-denied')throw error;
  const state=(await getDocFromServer(row(db,id))).data()?.phase;
  if(!['claimed','processing','validating','ready','reviewed','failed'].includes(state))throw error;
  claimed=false;
 }
 if(!claimed){await report({phase:'held',calls:0});}
 else{
  const text=(await getDocFromServer(input(db,id))).data()?.checkedText;
  if(text!==checkedText)throw Error('Not the fixed synthetic text');
  const fake=createFakeWorksheetMac({scenario}),gate=fake.previewAdmission();
  if(!gate.allowed){
   if(!await transition(db,id,'claimed','failed',{reason:gate.reason}))throw Error('Preflight refusal did not land');
   await report({phase:'failed',reason:gate.reason,calls:fake.summary().providerCalls});
  }else{
   if(!await transition(db,id,'claimed','processing'))throw Error('Expected pre-call marker');
   if(scenario==='interrupted'){
    await report({phase:'processing',calls:0});
    // Simulate abrupt process loss after confirmed marker and before provider work.
    await new Promise(()=>{setInterval(()=>{},30000);});
   }
   const result=await fake.run();
   if(['provider-ambiguous','credit-exhausted'].includes(result.reason)){
    if(!await transition(db,id,'processing','failed',{reason:result.reason}))throw Error('Provider uncertainty did not land');
    await report({phase:'failed',reason:result.reason,calls:result.providerCalls});
   }else{
    if(!await transition(db,id,'processing','validating'))throw Error('Validating transition did not land');
    const packet=fake.readDraft();
    if(!packet){
     if(!await transition(db,id,'validating','failed',{reason:'validation-failed'}))throw Error('Validation refusal did not land');
     await report({phase:'failed',reason:'validation-failed',calls:result.providerCalls});
    }else{
     const source=(await getDocFromServer(bankDoc(db,'eligible',hash))).data();
     const checkedTextSha256=await fixtureAttestCheckedText(text,source?.checkedTextSha256);
     const payload=encodeGenericFixture(packet.questions.map(({steps,answer,check,uncertainties})=>({steps,answer,check,uncertainties})),course);
     await setDoc(proof(db,id),{schema:1,bank,fileSha256:hash,checkedTextSha256,revisionId:revision,payload,at:serverTimestamp()});
     await setDoc(draft(db,id),{schema:1,revisionId:revision,privatePacket:JSON.stringify(packet),sharedProjection:payload,at:serverTimestamp()});
     if(!await transition(db,id,'validating','ready'))throw Error('Ready transition did not land');
     await report({phase:'ready',calls:result.providerCalls,checkedTextSha256,uid});
    }
   }
  }
 }
}finally{await env.cleanup();process.disconnect();}
