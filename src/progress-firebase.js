import {doc,collection,query,limit,getDocsFromServer,setDoc,writeBatch,serverTimestamp} from 'firebase/firestore';
import {SCHEMA,MAX_RECORDS,MAX_STORED_RECORDS,retiredNanoProgress,matchesScope} from './progress-model.js';
export function firebaseProgressGateway(uid,manifest,{db,account}){
 const records=collection(db,`users/${uid}/studyProgress`),own=()=>{if(account()?.uid!==uid)throw Object.assign(Error('Account changed'),{code:'progress/account-changed'});};
 async function readRecords(){
  own();const s=await getDocsFromServer(query(records,limit(MAX_STORED_RECORDS+1)));own();
  if(s.size>MAX_STORED_RECORDS)throw Error('Unexpected progress size');
  const active={},retired=[];
  for(const d of s.docs){
   if(retiredNanoProgress(d.id)){retired.push(d.id);continue;}
   if(!manifest[d.id]||d.data().schema!==SCHEMA)throw Error('Unexpected progress schema');
   active[d.id]=d.data();
  }
  if(Object.keys(active).length>MAX_RECORDS)throw Error('Unexpected active progress size');
  return {active,retired};
 }
 async function load(){return (await readRecords()).active;}
 async function commit(op,m){own();const patch={schema:SCHEMA,course:m.course,topic:m.topic,kind:m.kind,updatedAt:serverTimestamp(),...(m.kind==='topic'?{answers:{[op.item]:op.value},changedQuestion:op.item}:{value:op.value})};await setDoc(doc(records,op.record),patch,{merge:true});own();}
 async function reset(scope){
  own();if(scope!=='all'&&!Object.values(manifest).some(m=>matchesScope(m,scope)))throw Error('Unknown reset scope');
  const inScope=id=>matchesScope({course:'nano',topic:id.split('~')[1]},scope);
  const {active,retired}=await readRecords(),batch=writeBatch(db);
  for(const [id,r] of Object.entries(active))if(matchesScope(r,scope))batch.delete(doc(records,id));
  // Only an explicit, account-scoped reset deletes retired records too.
  for(const id of retired)if(inScope(id))batch.delete(doc(records,id));
  own();await batch.commit();own();const after=await readRecords();
  if(Object.values(after.active).some(r=>matchesScope(r,scope))||after.retired.some(inScope))throw Error('Reset raced with another device; retry');
 }

 return {load,commit,reset};
}
