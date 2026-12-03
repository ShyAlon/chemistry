import {doc,collection,getDocsFromServer,setDoc,deleteDoc,writeBatch,serverTimestamp} from 'firebase/firestore';
import {STARTER_TASKS,newTask,dayKey,staleDayIds} from './model.js';

// Study Day persistence: two owner-scoped collections.
//   users/{uid}/studyTasks/{taskId}  editable task list (seeded once)
//   users/{uid}/studyDays/{date}    one bounded doc per study day
export function studyDayGateway(uid,{db,account}){
 const tasksCol=collection(db,`users/${uid}/studyTasks`),daysCol=collection(db,`users/${uid}/studyDays`);
 const own=()=>{if(account()?.uid!==uid)throw Object.assign(Error('Account changed'),{code:'study-day/account-changed'})};

 async function loadTasks(){
  own();const s=await getDocsFromServer(tasksCol);own();
  if(s.empty){ // first use: seed the starter list in one batch
   const batch=writeBatch(db);
   STARTER_TASKS.forEach((t,i)=>batch.set(doc(tasksCol,'task-'+(i+1)),{...newTask(t,i+1),updatedAt:serverTimestamp()}));
   own();await batch.commit();own();
   return Object.fromEntries(STARTER_TASKS.map((t,i)=>['task-'+(i+1),newTask(t,i+1)]));
  }
  const out={};for(const d of s.docs){if(d.data().schema!==1)throw Error('Unexpected task schema');out[d.id]=d.data()}
  return out;
 }
 async function saveTask(id,fields){own();await setDoc(doc(tasksCol,id),{...fields,schema:1,updatedAt:serverTimestamp()},{merge:true});own()}
 async function deleteTask(id){own();await deleteDoc(doc(tasksCol,id));own()}

 async function loadDay(dateKey){ // returns {} when absent
  own();const s=await getDocsFromServer(daysCol);own();
  const out={};for(const d of s.docs){if(d.data().schema!==1)throw Error('Unexpected day schema');out[d.id]=d.data()}
  // 3-month retention: prune old day docs in the background, best effort.
  const stale=staleDayIds(out,Date.now());
  if(stale.length){const batch=writeBatch(db);for(const id of stale)batch.delete(doc(daysCol,id));own();batch.commit().catch(()=>{})}
  return out;
 }
 async function saveDay(dateKey,data){own();await setDoc(doc(daysCol,dateKey),{...data,schema:1,date:dateKey,updatedAt:serverTimestamp()},{merge:true});own()}

 return {loadTasks,saveTask,deleteTask,loadDay,saveDay};
}
