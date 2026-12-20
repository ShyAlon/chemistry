import {initializeTestEnvironment} from '@firebase/rules-unit-testing';
import {doc,runTransaction,serverTimestamp} from 'firebase/firestore';
export const projectId='demo-chem-progress',course='84102',bank='loopback-cohort',author='loopback-author',reader='loopback-reader',outside='loopback-outsider';
export const workerUid='loopback-worker',competitorUid='loopback-competitor',checkedText='Synthetic demo: 3 + 2';
export function environment(){
 const address=process.env.FIRESTORE_EMULATOR_HOST??'';
 if(!/^127\.0\.0\.1:[1-9][0-9]{0,4}$/.test(address))throw Error('A pinned loopback emulator is required');
 const port=Number(address.split(':')[1]);if(port>65535)throw Error('Invalid loopback port');
 return initializeTestEnvironment({projectId,firestore:{host:'127.0.0.1',port}});
}
export const row=(db,id)=>doc(db,'users',author,'worksheetJobs',id);
export const input=(db,id)=>doc(row(db,id),'input','checked');
export const event=(db,id,seq)=>doc(row(db,id),'events','event-'+seq);
export const proof=(db,id)=>doc(row(db,id),'bankProof','exact');
export const draft=(db,id)=>doc(row(db,id),'draft','exact');
export const bankDoc=(db,name,id)=>doc(db,'worksheetBanks',bank,name,id);
export const actorEvent=(id,seq,phase,actor,reason='')=>({schema:1,jobId:id,seq,phase,actor,reason,at:serverTimestamp()});
export function transition(db,id,from,phase,{actor='runner',reason='',claimUid,review}={}){
 return runTransaction(db,async tx=>{
  const ref=row(db,id),r=await tx.get(ref),state=r.data();if(state?.phase!==from)return false;
  const seq=state.seq+1;tx.update(ref,{phase,reason,seq,lastEventId:'event-'+seq,updatedAt:serverTimestamp(),...(review?{review}:{})});
  tx.set(event(db,id,seq),actorEvent(id,seq,phase,actor,reason));
  if(claimUid)tx.set(doc(ref,'internal','claim'),{schema:1,runnerUid:claimUid,at:serverTimestamp()});
  return true;
 });
}
