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
export function createProgressStore({uid,storage,gateway,manifest,changed=()=>{},id=()=>crypto.randomUUID(),online=()=>true,now=()=>Date.now()}){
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
 function persist(){try{storage.setItem(key,JSON.stringify({schema:SCHEMA,uid,records,pending}));state.storageFailed=false;}catch{state.storageFailed=true;}}
 function snapshot(){const visible=clone(records);for(const o of Object.values(pending))visible[o.record]=apply(visible[o.record],o,manifest[o.record]);return {...state,pending:Object.keys(pending).length,blocked:Object.values(pending).filter(o=>o.blocked).length,volatile:state.storageFailed&&Object.keys(pending).length>0,progress:toView(visible,manifest)};}
 const emit=()=>{if(!closed)changed(snapshot());};
 async function sync(refresh=true){if(closed)return;if(!online()){state.phase=state.storageFailed?'attention':'device';emit();return;}if(busy||resetting){again=true;return;}busy=true;state.phase='syncing';emit();
  try{if(refresh){const r=await gateway.load();if(closed)return;records=r;}
   for(const [k,o] of Object.entries(pending)){if(o.blocked&&coolingDown(o.blocked.at,now()))continue;delete o.blocked;
    try{await gateway.commit(o,manifest[o.record]);}catch(e){if(closed)return;if(!isItemError(e))throw e;if(pending[k]?.id===o.id)pending[k].blocked={code:String(e.code).replace(/^firestore\//,''),at:now()};persist();continue;}
    if(closed)return;records[o.record]=apply(records[o.record],o,manifest[o.record]);if(pending[k]?.id===o.id)delete pending[k];persist();}
   persist();const bl=Object.values(pending).filter(o=>o.blocked);state.error=bl.length?'progress/'+bl[0].blocked.code:'';state.phase=state.storageFailed||bl.length?'attention':Object.keys(pending).length?'device':'saved';
  }catch(e){if(closed)return;state.error=e.code||'progress/unavailable';state.phase=state.storageFailed||state.error.includes('permission')?'attention':'device';}
  finally{busy=false;emit();if(again&&!closed){again=false;void sync();}}
 }
 function enqueue(record,item,value){if(closed||resetting)throw Error('Account closed or reset in progress');item=String(item);const m=manifest[record];if(m?.kind==='practice')value={...value,attempts:(snapshot().progress[m.course]?._practice?.[m.topic]?.attempts||0)+1};if(!validValue(m,item,value))throw Error('Invalid progress');const k=record+'/'+item;pending[k]={id:id(),record,item,value:clone(value)};persist();state.phase=state.storageFailed?'attention':'device';emit();void sync(false);return pending[k]?.id;}
 async function reset(scope){if(closed||busy||resetting||!online())throw Error('Connect and finish pending synchronization before reset');resetting=true;state.phase='syncing';emit();try{await gateway.reset(scope);if(closed)return;records=await gateway.load();if(closed)return;for(const [k,o] of Object.entries(pending))if(matchesScope(manifest[o.record],scope))delete pending[k];persist();state.error='';state.phase=state.storageFailed?'attention':'saved';}catch(e){state.phase='attention';state.error='progress/reset-unconfirmed';throw e;}finally{resetting=false;emit();}}
 function retry(){if(closed)return Promise.resolve();for(const o of Object.values(pending))delete o.blocked;persist();return sync();}
 return {start:sync,sync,retry,enqueue,reset,snapshot,close(){closed=true;},storageChanged(){if(!closed)void sync();}};
}
