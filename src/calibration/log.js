// Calibration log: the user marks sure / unsure before an answer is revealed, and the log keeps the latest outcome
// per item so confident-but-wrong answers can be listed. Pure functions plus a guarded localStorage wrapper. The
// local copy is the offline cache; sync.js keeps it in step with the signed-in account.
export const KEY='chem.calibration.v1';
export const logKey=uid=>KEY+'.'+String(uid||'anon').slice(0,80);
export const RETENTION_DAYS=90;
export const MAX_ENTRIES=300;
const DAY=86400000;
const clip=(v,n)=>typeof v==='string'?v.slice(0,n):'';
const valid=e=>e&&typeof e==='object'&&typeof e.k==='string'&&e.k.length>0&&e.k.length<=120&&(e.c===0||e.c===1)&&(e.ok===0||e.ok===1)&&Number.isFinite(e.t);
// Parse stored text: drops malformed rows and rows older than the retention window, keeps the newest MAX_ENTRIES.
export function parseLog(raw,now=Date.now()){
 let data;try{data=JSON.parse(raw)}catch{return []}
 if(!data||data.v!==1||!Array.isArray(data.e))return [];
 return data.e.filter(valid).filter(e=>now-e.t<=RETENTION_DAYS*DAY&&e.t<=now+DAY).map(e=>({k:e.k,c:e.c,ok:e.ok,t:e.t,q:clip(e.q,300),a:clip(e.a,160),x:clip(e.x,500),g:clip(e.g,40)})).slice(-MAX_ENTRIES);
}
export const serializeLog=entries=>JSON.stringify({v:1,e:entries.slice(-MAX_ENTRIES)});
// Add outcomes for one finished attempt. item: {key,confident:boolean,correct:boolean,prompt,answer,explanation,group}.
// Items without a confidence mark are not recorded: the log only holds what the user actually judged.
export function recordOutcomes(entries,items,now=Date.now()){
 const add=items.filter(i=>i&&typeof i.key==='string'&&typeof i.confident==='boolean'&&typeof i.correct==='boolean')
  .map(i=>({k:i.key.slice(0,120),c:i.confident?1:0,ok:i.correct?1:0,t:now,q:clip(i.prompt,300),a:clip(i.answer,160),x:clip(i.explanation,500),g:clip(i.group,40)}));
 return [...entries,...add].slice(-MAX_ENTRIES);
}
// Latest entry per item.
export function latestByItem(entries){const m=new Map();for(const e of entries)if(!m.has(e.k)||m.get(e.k).t<=e.t)m.set(e.k,e);return [...m.values()]}
// Items whose latest attempt was marked sure and was wrong, newest first.
export const confidentWrong=entries=>latestByItem(entries).filter(e=>e.c===1&&e.ok===0).sort((a,b)=>b.t-a.t);
// Calibration summary over the latest entries: how often "sure" was right and "unsure" was right.
export function summary(entries){
 const l=latestByItem(entries),sure=l.filter(e=>e.c===1),unsure=l.filter(e=>e.c===0);
 return {sure:sure.length,sureRight:sure.filter(e=>e.ok).length,unsure:unsure.length,unsureRight:unsure.filter(e=>e.ok).length};
}
export function loadLog(storage,uid,now=Date.now()){try{const raw=storage.getItem(logKey(uid));return raw?parseLog(raw,now):[]}catch{return []}}
export function saveLog(storage,uid,entries){try{storage.setItem(logKey(uid),serializeLog(entries));return true}catch{return false}}
// Marks for a paper that is still open live apart from the log, so they survive a reload before submission.
export const pendingKey=uid=>KEY+'.pending.'+String(uid||'anon').slice(0,80);
export function loadPending(storage,uid){try{const raw=storage.getItem(pendingKey(uid));const d=raw?JSON.parse(raw):{};return d&&typeof d==='object'&&!Array.isArray(d)?d:{}}catch{return {}}}
export function savePending(storage,uid,all){try{const ids=Object.keys(all).slice(-5);const out={};for(const id of ids)out[id]=all[id];storage.setItem(pendingKey(uid),JSON.stringify(out));return true}catch{return false}}
