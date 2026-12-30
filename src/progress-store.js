import {SCHEMA,clone,apply,toView,validValue,matchesScope,legacyKeyIndex} from './progress-model.js';
// One small account cache. Last successful same-answer write wins.
export const progressPrefix=uid=>'spectra-account-progress-v1:'+encodeURIComponent(uid)+':';
// Errors about this one entry (rules or data): isolate it. Everything else (network, auth, quota, unknown) is not entry-specific.
const ITEM_CODES=new Set(['permission-denied','invalid-argument','failed-precondition','not-found','already-exists','out-of-range']);
export const isItemError=e=>ITEM_CODES.has(String(e?.code||'').replace(/^firestore\//,''));
// A refused entry is tried again at most once per cooldown, and only when something already triggers a sync (focus, online, a new answer); there is no polling.
export const BLOCK_COOLDOWN_MS=10*60*1000;
// A device clock that moved backwards (negative elapsed time) counts as an expired cooldown, so a blocked item is never stuck waiting for the clock to catch up.
export const coolingDown=(at,t)=>{const d=t-at;return d>=0&&d<BLOCK_COOLDOWN_MS;};
export function createProgressStore({uid,storage,gateway,manifest,changed=()=>{},id=()=>crypto.randomUUID(),online=()=>true,now=()=>Date.now(),log=()=>{}}){
 // A diagnostic must never fail a save, whatever the caller passes.
 const trace=event=>{try{log(event)}catch{}};
 const key=progressPrefix(uid)+'cache';let closed=false,busy=false,resetting=false,again=false,records={},pending={},state={phase:'loading',storageFailed:false,error:''};
 // Keys written before the quiz catalogue was removed still load, and a queued
 // answer keeps its place: it is retried under the current hash key.
 const legacyKeys=legacyKeyIndex(manifest),translate=record=>Object.hasOwn(manifest,record)?record:legacyKeys[record];
 let translated=false;
 try{const c=JSON.parse(storage.getItem(key));if(c?.schema===SCHEMA&&c.uid===uid){
  for(const [raw,record] of Object.entries(c.records||{})){const id=translate(raw);if(!id)continue;if(id!==raw)translated=true;records[id]=record;}
  for(const o of Object.values(c.pending||{})){const record=translate(o.record);if(!record||!validValue(manifest[record],o.item,o.value))continue;if(record!==o.record)translated=true;pending[record+'/'+o.item]={id:o.id,record,item:o.item,value:o.value};}
 }}catch{state.storageFailed=true;}
 // A device that queued work under the old document ids keeps that work and
 // rewrites its cache under the current keys before anything else happens.
 if(translated)persist();
 function persist(){try{storage.setItem(key,JSON.stringify({schema:SCHEMA,uid,records,pending}));state.storageFailed=false;}catch{if(!state.storageFailed)trace({k:'storage',o:'error',c:'localStorage'});state.storageFailed=true;}}
 function snapshot(){const visible=clone(records);for(const o of Object.values(pending))visible[o.record]=apply(visible[o.record],o,manifest[o.record]);const blocked=Object.values(pending).filter(o=>o.blocked);return {...state,pending:Object.keys(pending).length,blocked:blocked.length,blockedItems:blocked.slice(-5).map(o=>({record:o.record,question:o.item,code:String(o.blocked.code)})),volatile:state.storageFailed&&Object.keys(pending).length>0,progress:toView(visible,manifest)};}
 const emit=()=>{if(!closed)changed(snapshot());};
 async function sync(refresh=true){if(closed)return;const phaseBefore=state.phase;if(!online()){state.phase=state.storageFailed?'attention':'device';emit();return;}if(busy||resetting){again=true;return;}busy=true;state.phase='syncing';emit();
  try{if(refresh){try{const r=await gateway.load();if(closed)return;records=r;}catch(e){if(closed)return;trace({k:'load',o:'error',c:e?.code||e?.message||'load'});throw e;}}
   for(const [k,o] of Object.entries(pending)){const kind=manifest[o.record]?.kind==='practice'?'practice':'answer';if(o.blocked&&coolingDown(o.blocked.at,now())){trace({k:'sync',r:o.record,q:o.item,o:'skipped',c:'cooldown'});continue;}delete o.blocked;
    const started=now();
    try{await gateway.commit(o,manifest[o.record]);}catch(e){if(closed)return;if(!isItemError(e))throw e;const code=String(e.code).replace(/^firestore\//,'');if(pending[k]?.id===o.id)pending[k].blocked={code,at:now()};trace({k:kind,r:o.record,q:o.item,o:'denied',c:code,ms:now()-started,pe:Object.keys(pending).length,bl:Object.values(pending).filter(x=>x.blocked).length});persist();continue;}
    trace({k:kind,r:o.record,q:o.item,o:'saved',ms:now()-started,pe:Object.keys(pending).length});
    if(closed)return;records[o.record]=apply(records[o.record],o,manifest[o.record]);if(pending[k]?.id===o.id)delete pending[k];persist();}
   persist();const bl=Object.values(pending).filter(o=>o.blocked);state.error=bl.length?'progress/'+bl[0].blocked.code:'';state.phase=state.storageFailed||bl.length?'attention':Object.keys(pending).length?'device':'saved';
  }catch(e){if(closed)return;trace({k:'sync',o:'error',c:e?.code||e?.message||'error'});state.error=e.code||'progress/unavailable';state.phase=state.storageFailed||state.error.includes('permission')?'attention':'device';}
  finally{busy=false;if(state.phase!==phaseBefore)trace({k:'sync',o:state.phase,ph:state.phase,pe:Object.keys(pending).length,bl:Object.values(pending).filter(o=>o.blocked).length});emit();if(again&&!closed){again=false;void sync();}}
 }
 function enqueue(record,item,value){if(closed||resetting){trace({k:'enqueue',r:record,q:String(item),o:'invalid',c:'closed'});throw Error('Account closed or reset in progress');}item=String(item);const m=manifest[record];if(m?.kind==='practice')value={...value,attempts:(snapshot().progress[m.course]?._practice?.[m.topic]?.attempts||0)+1};if(!validValue(m,item,value)){trace({k:'enqueue',r:record,q:item,o:'invalid',c:'invalid-value'});throw Error('Invalid progress');}const k=record+'/'+item;pending[k]={id:id(),record,item,value:clone(value)};persist();state.phase=state.storageFailed?'attention':'device';trace({k:m?.kind==='practice'?'practice':'answer',r:record,q:item,o:'queued',ph:state.phase,pe:Object.keys(pending).length});emit();void sync(false);return pending[k]?.id;}
 async function reset(scope){if(closed||busy||resetting||!online())throw Error('Connect and finish pending synchronization before reset');resetting=true;state.phase='syncing';emit();trace({k:'reset',o:'reset',c:String(scope)});try{await gateway.reset(scope);if(closed)return;records=await gateway.load();if(closed)return;for(const [k,o] of Object.entries(pending))if(matchesScope(manifest[o.record],scope))delete pending[k];persist();state.error='';state.phase=state.storageFailed?'attention':'saved';}catch(e){trace({k:'reset',o:'error',c:'reset-unconfirmed'});state.phase='attention';state.error='progress/reset-unconfirmed';throw e;}finally{resetting=false;emit();}}
 function retry(){if(closed)return Promise.resolve();for(const o of Object.values(pending))delete o.blocked;persist();return sync();}
 return {start:sync,sync,retry,enqueue,reset,snapshot,close(){closed=true;},storageChanged(){if(!closed)void sync();}};
}
