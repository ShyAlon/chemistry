// Calibration sync: the log in localStorage is the offline cache; Firestore holds one small document per item under
// users/{uid}/calibration/{id}. The latest outcome per item wins (compared by the outcome time t), so two devices
// that answered the same item settle on the newer answer. Pure logic: the gateway is injected, so unit tests use fakes.
import {isItemError,coolingDown} from '../progress-store.js';
import {MAX_ENTRIES,RETENTION_DAYS,logKey,loadLog,saveLog,recordOutcomes,latestByItem} from './log.js';

export const syncedKey=uid=>logKey(uid)+'.synced';
const DAY=86400000;
const safe=/^[A-Za-z0-9_.:~-]+$/;
// Document id for an item key: characters outside the Rules-safe set become ~hex~, long ids keep a hashed tail.
export function docId(k){
 let id=[...String(k)].map(c=>/[A-Za-z0-9_.:-]/.test(c)?c:'~'+c.codePointAt(0).toString(16)+'~').join('');
 if(id.length>120){let h=2166136261;for(const c of id){h^=c.codePointAt(0);h=Math.imul(h,16777619)>>>0}id=id.slice(0,100)+'~'+h.toString(16).padStart(8,'0')}
 return safe.test(id)&&id.length<=120?id:null;
}
// Merge two lists of entries by item: the newer outcome wins, an equal time keeps the first list's entry.
export function mergeLatest(first,second){
 const m=new Map();for(const e of [...second,...first]){const cur=m.get(e.k);if(!cur||e.t>=cur.t)m.set(e.k,e)}
 return [...m.values()].sort((a,b)=>a.t-b.t);
}
// Keep entries inside the retention window and at most MAX_ENTRIES newest items.
export function prune(entries,now){
 const fresh=entries.filter(e=>now-e.t<=RETENTION_DAYS*DAY);
 const keep=fresh.length>MAX_ENTRIES?fresh.slice(-MAX_ENTRIES):fresh;
 const kept=new Set(keep.map(e=>e.k));
 return {keep,drop:entries.filter(e=>!kept.has(e.k))};
}
function readSynced(storage,uid){try{const d=JSON.parse(storage.getItem(syncedKey(uid)));return d&&d.v===1&&d.m&&typeof d.m==='object'?d.m:{}}catch{return {}}}
function writeSynced(storage,uid,m){try{storage.setItem(syncedKey(uid),JSON.stringify({v:1,m}));return true}catch{return false}}

export function createCalibrationStore({uid,storage,gateway,online=()=>true,changed=()=>{},now=()=>Date.now(),log=()=>{}}){
 // A diagnostic must never fail a save.
 const trace=event=>{try{log(event)}catch{}};
 let closed=false,busy=false,again=false,lastOk=-Infinity;
 let entries=latestByItem(loadLog(storage,uid,now())).sort((a,b)=>a.t-b.t);
 let synced=readSynced(storage,uid),blocked=new Map();
 const state={phase:'loading',storageFailed:false,error:''};
 const dirty=()=>entries.filter(e=>(synced[e.k]??-1)<e.t);
 const snapshot=()=>({...state,pending:dirty().length,entries:entries.slice()});
 const emit=()=>{if(!closed)changed(snapshot())};
 const persist=()=>{const a=saveLog(storage,uid,entries),b=writeSynced(storage,uid,synced);state.storageFailed=!(a&&b)};

 async function sync(){
  if(closed)return;
  if(!online()){state.phase=state.storageFailed?'attention':'device';emit();return}
  if(busy){again=true;return}
  busy=true;state.phase='syncing';emit();
  try{
   const server=await gateway.load();if(closed)return;
   const serverEntries=server.filter(e=>docId(e.k)); // rows the gateway already validated; expired rows are included so prune removes them
   const serverT=new Map(serverEntries.map(e=>[e.k,e.t]));
   // 1) Merge: newer wins per item. Server rows that win become the local copy.
   let merged=mergeLatest(entries,serverEntries);
   const {keep,drop}=prune(merged,now());
   merged=keep;
   // 2) Push what the server lacks or has older, skipping items the server refused recently.
   const push=merged.filter(e=>(serverT.get(e.k)??-1)<e.t&&docId(e.k)&&!(blocked.has(e.k)&&coolingDown(blocked.get(e.k).at,now())));
   const refused=new Set();
   for(const e of push){try{await gateway.save(docId(e.k),e)}catch(err){if(closed)return;if(!isItemError(err))throw err;const code=String(err.code).replace(/^firestore\//,'');blocked.set(e.k,{code,at:now()});refused.add(e.k);trace({k:'calibration',r:e.k,o:'denied',c:code})}}
   // 3) Remove pruned rows from the server.
   const gone=drop.map(e=>docId(e.k)).filter(Boolean).filter((id,i,a)=>a.indexOf(id)===i);
   if(gone.length)await gateway.remove(gone);
   if(closed)return;
   // Outcomes recorded while this sync awaited the server are in `entries` but not in `merged`: keep them (newest wins per item).
   entries=prune(mergeLatest(entries,merged),now()).keep;
   synced={};for(const e of merged)if(!refused.has(e.k)&&((serverT.get(e.k)??-1)>=e.t||push.includes(e)))synced[e.k]=e.t;
   for(const k of [...blocked.keys()])if(!refused.has(k))blocked.delete(k);
   persist();
   state.error=blocked.size?'calibration/'+[...blocked.values()][0].code:'';
   state.phase=state.storageFailed||blocked.size?'attention':'synced';lastOk=now();
  }catch(e){
   if(closed)return;
   trace({k:'calibration',o:'error',c:e?.code||e?.message||'error'});
   state.error=e.code||'calibration/unavailable';
   state.phase=state.storageFailed||String(state.error).includes('permission')?'attention':'device';
  }finally{busy=false;emit();if(again&&!closed){again=false;void sync()}}
 }
 // Local write first, then push in the background when online.
 function record(items){
  if(closed)throw Error('Store closed');
  const before=entries.length;
  entries=latestByItem(recordOutcomes(entries,items,now())).sort((a,b)=>a.t-b.t).slice(-MAX_ENTRIES);
  persist();state.phase=state.storageFailed?'attention':'device';trace({k:'calibration',o:'queued',pe:entries.length});emit();void sync();
  return before;
 }
 // Focus and online events: skip the server read when nothing is waiting and the last good sync is recent.
 const REFRESH_MS=5*60000;
 function refresh(){if(closed||(dirty().length===0&&state.phase==='synced'&&now()-lastOk<REFRESH_MS))return Promise.resolve();return sync()}
 function retry(){if(closed)return Promise.resolve();blocked.clear();return sync()}
 return {start:sync,sync,refresh,retry,record,snapshot,close(){closed=true},storageChanged(){if(!closed)void sync()}};
}
