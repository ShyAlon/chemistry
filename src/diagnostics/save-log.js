// Centralized save log: one bounded, local record of every save attempt and its
// outcome, so a report like "my results were not saved" can be answered without
// devtools. Identifier-only: a record id, a question index, an outcome and an
// error code. Never an answer, a prompt, an explanation or a written draft.
//
// Pure functions plus a guarded localStorage wrapper, in the style of
// src/calibration/log.js. Nothing here throws: a log write must never fail a save.
export const KEY='spectra-save-log-v1';
export const MAX_ENTRIES=200;
export const RETENTION_DAYS=14;
const DAY=86400000;
const KINDS=['env','answer','practice','mock','calibration','load','sync','enqueue','reset','storage'];
const OUTCOMES=['queued','saved','denied','error','invalid','skipped','device','attention','dropped','reset','migrated'];
export const logKey=uid=>KEY+':'+encodeURIComponent(String(uid||'anon'));
const clip=(value,length)=>value===undefined||value===null?'':String(value).slice(0,length);
const flag=value=>typeof value==='boolean'?value:undefined;
const count=value=>Number.isInteger(value)&&value>=0?value:undefined;

// One stored row, reduced to the fields the log owns and clipped to a fixed size.
export function normalizeEntry(raw,now=Date.now()){
 if(!raw||typeof raw!=='object')return null;
 const t=Number(raw.t);
 if(!Number.isFinite(t)||t<=0||t>now+DAY||now-t>RETENTION_DAYS*DAY)return null;
 const entry={t:Math.round(t),k:KINDS.includes(raw.k)?raw.k:'sync',o:OUTCOMES.includes(raw.o)?raw.o:'error'};
 for(const [key,value] of [['r',clip(raw.r,40)],['q',clip(raw.q,4)],['c',clip(raw.c,80)],['ph',clip(raw.ph,12)],['b',clip(raw.b,24)],['s',clip(raw.s,8)]])if(value)entry[key]=value;
 const ms=count(raw.ms);if(ms!==undefined)entry.ms=ms;
 const pe=count(raw.pe);if(pe!==undefined)entry.pe=pe;
 const bl=count(raw.bl);if(bl!==undefined)entry.bl=bl;
 const on=flag(raw.on);if(on!==undefined)entry.on=on;
 return entry;
}
export function appendEntry(entries,event,now=Date.now()){
 const entry=normalizeEntry({...event,t:event?.t??now},now);
 if(!entry)return entries;
 return [...entries,entry].slice(-MAX_ENTRIES);
}
export const serializeLog=entries=>JSON.stringify({v:1,e:entries.slice(-MAX_ENTRIES)});
export function parseLog(raw,now=Date.now()){
 let data;try{data=JSON.parse(raw)}catch{return []}
 if(!data||data.v!==1||!Array.isArray(data.e))return [];
 return data.e.map(entry=>normalizeEntry(entry,now)).filter(Boolean).slice(-MAX_ENTRIES);
}
const pad=n=>String(n).padStart(2,'0');
export const stamp=t=>{const d=new Date(t);return `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`};
const target=e=>[e.r,e.q?`#${e.q}`:''].filter(Boolean).join('');
export const describeEntry=e=>[stamp(e.t),e.k,target(e),e.o,e.c?`(${e.c})`:'',Number.isFinite(e.ms)?`${e.ms}ms`:'',e.pe!==undefined?`pending=${e.pe}`:'',e.bl?`blocked=${e.bl}`:''].filter(Boolean).join(' ');
// The failures a person can act on, newest first, grouped by record and code.
export function summarize(entries){
 const groups=new Map();
 for(const e of entries){if(e.o!=='denied'&&e.o!=='error'&&e.o!=='invalid')continue;const key=`${e.r||'-'}|${e.c||e.o}`;const group=groups.get(key)||{record:e.r||'',question:e.q||'',code:e.c||e.o,count:0,last:e.t};group.count++;if(e.t>=group.last){group.last=e.t;if(e.q)group.question=e.q}groups.set(key,group);}
 return [...groups.values()].sort((a,b)=>b.last-a.last);
}
export function logText({entries,uid,build,session,phase,pending,blocked}){
 const head=[`Spectra save log v1`,`account: ${uid||'unknown'}`,`build: ${build||'unknown'}`,`session: ${session||'unknown'}`,`state: ${phase||'unknown'} pending=${pending??'-'} blocked=${blocked??'-'}`,`entries: ${entries.length} (newest last)`];
 return [...head,'',...entries.map(describeEntry)].join('\n');
}
function safeStorage(){
 try{const s=globalThis.localStorage;s.setItem(KEY+':probe','1');s.removeItem(KEY+':probe');return s}catch{return null}
}
function sessionId(){
 try{const key=KEY+':session',current=sessionStorage.getItem(key);if(current)return current;const next=String(globalThis.crypto?.randomUUID?.()||Math.random().toString(36)).slice(0,8);sessionStorage.setItem(key,next);return next}catch{return 'no-session'}
}
function buildVersion(){
 try{return document.querySelector('meta[name="chemistry-app-version"]')?.content||''}catch{return ''}
}
// A log for one account. `storage` is injected so unit tests can use a fake.
export function createSaveLog({uid='anon',storage=safeStorage(),build=buildVersion(),session=sessionId(),now=Date.now}={}){
 const key=logKey(uid);
 let entries=[];
 try{const raw=storage?.getItem(key);if(raw)entries=parseLog(raw,now())}catch{}
 let storageFailed=!storage;
 const listeners=new Set();
 function persist(){
  if(!storage){storageFailed=true;return}
  try{storage.setItem(key,serializeLog(entries));storageFailed=false}
  catch{
   storageFailed=true;
   // One retry with half the rows, then keep working in memory.
   try{entries=entries.slice(-Math.floor(MAX_ENTRIES/2));storage.setItem(key,serializeLog(entries));storageFailed=false}catch{}
  }
 }
 function notify(){for(const listener of listeners)try{listener()}catch{}}
 function record(event){
  const before=entries.length;
  entries=appendEntry(entries,{b:build,s:session,...event},now());
  if(entries.length===before&&!event)return;
  persist();notify();
 }
 function clear(){entries=[];try{storage?.removeItem(key)}catch{}notify()}
 function read(){return entries.slice()}
 function text(extra={}){return logText({entries,uid,build,session,...extra})}
 return {record,clear,entries:read,text,subscribe(listener){listeners.add(listener);return()=>listeners.delete(listener)},get storageFailed(){return storageFailed},get uid(){return uid}};
}

// The app-wide log: created once the signed-in account is known, and handed to
// the stores as a stable callback so React memos do not churn.
let current=null,progressStore=null;
export const diagnostics={
 log(event){try{current?.record(event)}catch{}},
 attach({uid,storage,build,session}){if(current?.uid===uid)return current;current=createSaveLog({uid,storage,build,session});return current},
 attachStore(store){progressStore=store},
 detachStore(store){if(progressStore===store)progressStore=null},
 entries(){return current?.entries()||[]},
 text(extra){return current?.text(extra)||logText({entries:[],...extra})},
 clear(){current?.clear()},
 subscribe(listener){return current?current.subscribe(listener):()=>{}},
 get storageFailed(){return current?.storageFailed??true},
 snapshot(){return progressStore?.snapshot()||null},
 retry(){return progressStore?progressStore.retry():Promise.resolve()},
};
