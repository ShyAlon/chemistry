// Hermetic browser-only Firebase double. Production never includes this module.
let cloud=new Map();try{cloud=new Map(JSON.parse(sessionStorage.getItem('stub-progress-cloud')||'[]'))}catch{}
const snapshots=new Map();
const notify=path=>{for(const cb of snapshots.get(path)||[])queueMicrotask(cb);};
const save=()=>sessionStorage.setItem('stub-progress-cloud',JSON.stringify([...cloud]));
let failure=null;try{failure=sessionStorage.getItem('stub-progress-failure')}catch{}let delay=0;const gate=async()=>{if(delay)await new Promise(r=>setTimeout(r,delay));if(failure)throw Object.assign(Error(failure),{code:failure});};
if(typeof window!=='undefined')window.__progressTest={fail:code=>{failure=code;if(code)sessionStorage.setItem('stub-progress-failure',code);else sessionStorage.removeItem('stub-progress-failure')},delay:n=>{delay=n},cloud:()=>Object.fromEntries(cloud),seed:(path,value)=>{cloud.set(path,structuredClone(value));save();notify(path);},clear:()=>{cloud.clear();save();for(const path of snapshots.keys())notify(path);}};
export function getFirestore(){return {stub:true}}
const pathOf=args=>args.flatMap(x=>typeof x==='string'?[x]:x?.path?[x.path]:[]).join('/');
export function doc(...args){return {stub:true,path:pathOf(args)}}
export function collection(...args){return {stub:true,path:pathOf(args)}}
export function query(ref,...constraints){return {...ref,constraints}}
export function orderBy(field,dir){return {orderBy:[field,dir]}}
export function where(field,operator,value){return {where:[field,operator,value]}}
export function limit(n){return {limit:n}}
export function serverTimestamp(){return {stub:'serverTimestamp'}}
const snap=ref=>({metadata:{fromCache:false},id:ref.path.split('/').at(-1),exists:()=>cloud.has(ref.path),data:()=>structuredClone(cloud.get(ref.path))});
export function onSnapshot(ref,_options,next){
 const set=snapshots.get(ref.path)||new Set();snapshots.set(ref.path,set);const update=()=>{if(set.has(update))next(snap(ref));};set.add(update);queueMicrotask(update);
 return ()=>{set.delete(update);if(!set.size)snapshots.delete(ref.path);};
}
export async function getDoc(ref){return ref.path?.split('/').length===2?{exists:()=>true,data:()=>({adultConfirmed:true})}:snap(ref)}
export async function getDocFromServer(ref){await gate();return snap(ref)}
export async function getDocsFromServer(ref){await gate();const docs=[...cloud].filter(([p])=>p.startsWith(ref.path+'/')&&!p.slice(ref.path.length+1).includes('/')).filter(([,value])=>!(ref.constraints||[]).some(c=>c.where&&(c.where[1]!=='=='||value[c.where[0]]!==c.where[2]))).slice(0,ref.constraints?.find(c=>c.limit)?.limit||1000).map(([path])=>snap({path}));return {docs,size:docs.length,empty:docs.length===0};}
export async function setDoc(ref,value,options={}){await gate();const merge=(a,b)=>Object.fromEntries([...new Set([...Object.keys(a||{}),...Object.keys(b)])].map(k=>[k,k in b?(b[k]&&typeof b[k]==='object'&&!Array.isArray(b[k])?merge(a?.[k],b[k]):structuredClone(b[k])):a[k]]));cloud.set(ref.path,options.merge?merge(cloud.get(ref.path),value):structuredClone(value));save();}
export function writeBatch(){const ops=[];return {set:(ref,value)=>ops.push(()=>cloud.set(ref.path,structuredClone(value))),delete:ref=>ops.push(()=>cloud.delete(ref.path)),commit:async()=>{await gate();for(const op of ops)op();save();}};}
export function addDoc(){return Promise.resolve({id:'stub-miss'})}
export async function deleteDoc(ref){await gate();cloud.delete(ref.path);save();}
let tail=Promise.resolve();
export function runTransaction(_db,callback){const run=tail.then(async()=>{await gate();const writes=[];const result=await callback({get:async ref=>snap(ref),set:(ref,value)=>writes.push(()=>cloud.set(ref.path,structuredClone(value))),delete:ref=>writes.push(()=>cloud.delete(ref.path))});writes.forEach(f=>f());save();return result;});tail=run.catch(()=>{});return run;}
