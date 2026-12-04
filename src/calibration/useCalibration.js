// React binding for the calibration store: loads the device cache at once, syncs with the account in the background.
import React from 'react';
import {createCalibrationStore} from './sync.js';
import {firebaseCalibrationGateway} from './firebase.js';
import {auth,db} from '../firebase-init.js';
const fallbackStorage=()=>{try{return localStorage}catch{return {getItem(){throw Error('storage')},setItem(){throw Error('storage')}}}};
export function useCalibration(uid){
 const [snap,setSnap]=React.useState(null);
 const store=React.useMemo(()=>createCalibrationStore({uid,storage:fallbackStorage(),online:()=>navigator.onLine,gateway:firebaseCalibrationGateway(uid,{db,account:()=>auth.currentUser}),changed:setSnap}),[uid]);
 React.useEffect(()=>{
  void store.start();
  const refresh=()=>void store.refresh();
  for(const e of ['online','focus'])addEventListener(e,refresh);
  return()=>{store.close();for(const e of ['online','focus'])removeEventListener(e,refresh)};
 },[store]);
 return {entries:(snap||store.snapshot()).entries,status:(snap||store.snapshot()).phase,record:items=>store.record(items)};
}
