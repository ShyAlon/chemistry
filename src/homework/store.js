import {collection,doc,getDocFromServer,getDocsFromServer,limit,query,runTransaction,serverTimestamp,where} from 'firebase/firestore';
import {homeworkId,parseHomework,linkedTopics} from './contract.js';
import {conceptMatches,conceptRecord} from '../concept-terms.js';
// No Firestore offline queue: the UI only calls a packet saved after the server acknowledges it.
// A private derived packet is stored; the original uploaded file never reaches Spectra or Firebase.
export function homeworkStore(uid,course,{db,account}){
 const rows=collection(db,'users',uid,'homework');
 const guard=()=>{if(account()?.uid!==uid)throw Error('account-changed');};
 const ref=id=>{if(!homeworkId(id))throw Error('packet-id');return doc(rows,id);};
 const from=(s,expected=course)=>{const d=s.data();if(!d||d.course!==expected||d.schema!==1||d.id!==s.id)throw Error('packet-identity');const p=parseHomework(d.payload,expected);if(p.id!==s.id||p.title!==d.title)throw Error('packet-identity');return p;};
 return {
  async list(topicId){guard();const ret=await getDocsFromServer(query(rows,where('course','==',course),limit(40)));guard();return ret.docs.map(s=>from(s)).filter(p=>!topicId||linkedTopics(p).includes(topicId)).map(({id,title})=>({id,title}));},
  async listForTerm(slug){guard();const ret=await getDocsFromServer(query(rows,limit(40)));guard();return ret.docs.map(s=>from(s,s.data().course)).filter(p=>conceptRecord(p.course,slug)?.course===course&&p.questions.some(q=>[q.prompt,q.answer,q.check,...q.steps.map(s=>s.text)].some(text=>conceptMatches(text,p.course,{allowed:[slug]}).some(m=>m.slug===slug)))).map(p=>({id:p.id,title:p.title,course:p.course}));},
  async get(id){guard();const s=await getDocFromServer(ref(id));guard();return s.exists()?from(s):null;},
  async save(input){guard();const payload=JSON.stringify(input),p=parseHomework(payload,course),r=ref(p.id);await runTransaction(db,async tx=>{guard();const old=await tx.get(r);guard();if(old.exists())throw Error('packet-already-exists');tx.set(r,{schema:1,id:p.id,course,title:p.title,payload,updatedAt:serverTimestamp()});});guard();},
  async remove(id){guard();const r=ref(id);await runTransaction(db,async tx=>{guard();const old=await tx.get(r);guard();if(old.exists())from(old);tx.delete(r);});guard();},
 };
}
