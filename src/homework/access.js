import {useEffect,useState} from 'react';
import {doc,onSnapshot} from 'firebase/firestore';

// A cached entitlement is never authority. Only a current-account, backend
// snapshot can expose the UI. The server Rules independently check every write/read.
export function useHomeworkEntitlement(enabled,uid,{db,account}){
 const [state,setState]=useState({uid:null,status:'checking'});
 useEffect(()=>{
  if(!enabled)return;
  let active=true;
  const report=status=>{if(active&&account.currentUser?.uid===uid)setState({uid,status});};
  const close=onSnapshot(doc(db,'users',uid,'homeworkAccess','import'),{includeMetadataChanges:true},snap=>{
   if(snap.metadata.fromCache){report('closed');return;}
   const data=snap.data();
   report(snap.exists()&&data?.schema===1&&data?.mode==='import'?'granted':'closed');
  },()=>report('closed'));
  return()=>{active=false;close();};
 },[enabled,uid,db,account]);
 return !enabled?'closed':state.uid===uid?state.status:'checking';
}
