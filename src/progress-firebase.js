import {doc,collection,query,limit,getDocsFromServer,setDoc,deleteDoc,writeBatch,serverTimestamp} from 'firebase/firestore';
import {SCHEMA,DOC_SCHEMA,MAX_RECORDS,MAX_STORED_RECORDS,retiredNanoProgress,matchesScope,legacyKeyIndex,legacyRecordId} from './progress-model.js';
// One document per quiz location, identified by an opaque key (see progress-keys.js).
// Documents written before the quiz catalogue was removed keep loading, and are
// migrated to the hash-keyed shape in the background one answer at a time, so an
// interrupted migration can only leave the old document in place for the next load.
export function firebaseProgressGateway(uid,manifest,{db,account,log=()=>{}}){
 const records=collection(db,`users/${uid}/studyProgress`),own=()=>{if(account()?.uid!==uid)throw Object.assign(Error('Account changed'),{code:'progress/account-changed'});};
 const legacyKeys=legacyKeyIndex(manifest);
 let migrating=false;
 function document(op,m){return {schema:DOC_SCHEMA,loc:m.loc||`${m.course}/${m.topic}`,kind:m.kind,updatedAt:serverTimestamp(),...(m.kind==='topic'?{answers:{[op.item]:op.value},changedQuestion:op.item}:{value:op.value})};}
 async function commit(op,m){own();await setDoc(doc(records,op.record),document(op,m),{merge:true});own();}
 async function migrate(list){
  if(migrating||!list.length)return;migrating=true;
  try{
   for(const {id,key,data} of list){
    const m=manifest[key],entries=m.kind==='topic'?Object.entries(data.answers||{}):[['result',data.value]];
    try{
     for(const [item,value] of entries){if(!value)continue;own();await setDoc(doc(records,key),document({item,value},m),{merge:true});}
     own();await deleteDoc(doc(records,id));
    }catch(e){if(!closed())log({k:'load',o:'error',c:'migration/'+(e.code||'failed'),r:key});}
   }
  }finally{migrating=false;}
 }
 const closed=()=>account()?.uid!==uid;
 async function readRecords(){
  own();const s=await getDocsFromServer(query(records,limit(MAX_STORED_RECORDS+1)));own();
  if(s.size>MAX_STORED_RECORDS)throw Object.assign(Error('Unexpected progress size'),{code:'progress/unsupported-size'});
  const active={},legacy=[],retired=[];
  for(const d of s.docs){
   const data=d.data();
   if(retiredNanoProgress(d.id)){retired.push(d.id);continue;}
   if(manifest[d.id]){active[d.id]=data;continue;}
   const key=legacyKeys[d.id];
   if(key&&data.schema===SCHEMA&&(data.kind==='topic'||data.kind==='practice')){active[key]={...data};legacy.push({id:d.id,key,data});continue;}
   // A document this build does not recognise is not an error: it can belong to a
   // quiz that was removed, or to a newer build running on another device.
  }
  if(Object.keys(active).length>MAX_RECORDS)throw Object.assign(Error('Unexpected active progress size'),{code:'progress/unsupported-size'});
  return {active,legacy,retired};
 }
 async function load(){const {active,legacy}=await readRecords();void migrate(legacy);return active;}
 async function reset(scope){
  own();if(scope!=='all'&&!Object.values(manifest).some(m=>matchesScope(m,scope)))throw Error('Unknown reset scope');
  const inScope=id=>matchesScope({course:'nano',topic:id.split('~')[1]},scope);
  const {retired}=await readRecords(),batch=writeBatch(db);
  // Delete both shapes for every record in scope, whether or not the old document
  // is in this snapshot: a leftover one would be migrated back on the next load,
  // and a reset that comes back is not a reset.
  for(const [key,m] of Object.entries(manifest))if(matchesScope(m,scope)){batch.delete(doc(records,key));batch.delete(doc(records,legacyRecordId(m.course,m.topic)));}
  // Only an explicit, account-scoped reset deletes retired records too.
  for(const id of retired)if(inScope(id))batch.delete(doc(records,id));
  own();await batch.commit();own();const after=await readRecords();
  if(Object.keys(after.active).some(id=>manifest[id]&&matchesScope(manifest[id],scope))||after.retired.some(inScope)||after.legacy.some(({key})=>manifest[key]&&matchesScope(manifest[key],scope)))throw Error('Reset raced with another device; retry');
 }

 return {load,commit,reset};
}
