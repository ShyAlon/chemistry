// Firestore gateway for the calibration log: one bounded document per item at users/{uid}/calibration/{id}.
// Mirrors the mock-exam gateway: account-bound reads and writes, no shared collections.
import {doc,collection,query,orderBy,limit,getDocsFromServer,setDoc,writeBatch,serverTimestamp} from 'firebase/firestore';
import {MAX_ENTRIES} from './log.js';
const DAY=86400000,clip=(v,n)=>typeof v==='string'?v.slice(0,n):'';
const valid=e=>e&&typeof e.k==='string'&&e.k.length>0&&e.k.length<=120&&(e.c===0||e.c===1)&&(e.ok===0||e.ok===1)&&Number.isInteger(e.t);
export const SCHEMA=1;
export function firebaseCalibrationGateway(uid,{db,account}){
 const col=collection(db,`users/${uid}/calibration`);
 const own=()=>{if(account()?.uid!==uid)throw Object.assign(Error('Account changed'),{code:'calibration/account-changed'})};
 async function load(){
  // Newest first, so a long tail of expired documents can never hide live ones. Expired rows are returned too: the store prunes and deletes them.
  own();const s=await getDocsFromServer(query(col,orderBy('t','desc'),limit(MAX_ENTRIES+100)));own();
  const now=Date.now();
  return s.docs.map(d=>{const {schema,updatedAt,...e}=d.data();return schema===SCHEMA&&valid(e)&&e.t<=now+DAY?{k:e.k,c:e.c,ok:e.ok,t:e.t,q:clip(e.q,300),a:clip(e.a,160),x:clip(e.x,500),g:clip(e.g,40)}:null}).filter(Boolean);
 }
 async function save(id,e){own();await setDoc(doc(col,id),{schema:SCHEMA,k:e.k,c:e.c,ok:e.ok,t:e.t,q:e.q||'',a:e.a||'',x:e.x||'',g:e.g||'',updatedAt:serverTimestamp()});own()}
 async function remove(ids){own();for(let i=0;i<ids.length;i+=400){const b=writeBatch(db);for(const id of ids.slice(i,i+400))b.delete(doc(col,id));await b.commit()}own()}
 return {load,save,remove};
}
