// Study planner data model (version one): exam and quiz dates the student
// enters by hand. Pure functions, no network. Stored on this device per account.
export const SCHEMA=1,MAX_EVENTS=60,MAX_TITLE=80;
export const KINDS={exam:'בחינה',quiz:'בוחן',other:'אחר'};
export const plannerKey=uid=>'spectra-planner-v1:'+encodeURIComponent(uid);
export const pad=n=>String(n).padStart(2,'0');
export const todayISO=(d=new Date())=>`${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
export function validDate(s){
 if(typeof s!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(s))return false;
 const [y,m,d]=s.split('-').map(Number);if(y<2000||y>2100)return false;
 const t=new Date(Date.UTC(y,m-1,d));return t.getUTCFullYear()===y&&t.getUTCMonth()===m-1&&t.getUTCDate()===d;
}
export const validTime=s=>s===''||s==null||(typeof s==='string'&&/^([01]\d|2[0-3]):[0-5]\d$/.test(s));
export function daysUntil(date,today){
 const a=date.split('-').map(Number),b=today.split('-').map(Number);
 return Math.round((Date.UTC(a[0],a[1]-1,a[2])-Date.UTC(b[0],b[1]-1,b[2]))/86400000);
}
// Returns {ok:true,event} or {ok:false,error}. courseIds: ids the student may attach.
export function makeEvent(input,{courseIds,id}){
 const title=String(input?.title??'').replace(/\s+/g,' ').trim();
 if(!title)return {ok:false,error:'title'};
 if(title.length>MAX_TITLE)return {ok:false,error:'title-long'};
 if(!Object.hasOwn(KINDS,input?.kind))return {ok:false,error:'kind'};
 if(input.course!==''&&input.course!=null&&!courseIds.includes(input.course))return {ok:false,error:'course'};
 if(!validDate(input.date))return {ok:false,error:'date'};
 if(!validTime(input.time))return {ok:false,error:'time'};
 return {ok:true,event:{id,title,kind:input.kind,course:input.course||'',date:input.date,time:input.time||''}};
}
export const sortEvents=list=>[...list].sort((a,b)=>(a.date+(a.time||'99:99')+a.id).localeCompare(b.date+(b.time||'99:99')+b.id));
export function addEvent(list,event){
 if(list.length>=MAX_EVENTS)return {ok:false,error:'full'};
 return {ok:true,events:sortEvents([...list,event])};
}
export const removeEvent=(list,id)=>list.filter(e=>e.id!==id);
const clean=(e,courseIds)=>{const r=makeEvent(e,{courseIds,id:String(e?.id??'')});return r.ok&&r.event.id&&r.event.id.length<=64?r.event:null};
export function parseStored(raw,uid,courseIds){
 try{const o=JSON.parse(raw);if(o?.schema!==SCHEMA||o.uid!==uid||!Array.isArray(o.events))return [];
  const seen=new Set(),out=[];
  for(const e of o.events){const c=clean(e,courseIds);if(c&&!seen.has(c.id)){seen.add(c.id);out.push(c)}if(out.length>=MAX_EVENTS)break}
  return sortEvents(out);
 }catch{return []}
}
export const serialize=(uid,events)=>JSON.stringify({schema:SCHEMA,uid,events});
export function describeDays(n){
 if(n===0)return 'היום';if(n===1)return 'מחר';if(n===2)return 'מחרתיים';
 if(n>2)return `בעוד ${n} ימים`;if(n===-1)return 'אתמול';return `לפני ${-n} ימים`;
}
