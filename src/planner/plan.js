// Study-plan proposer: pure, deterministic, no network. Works back from each
// upcoming exam or quiz and picks free study blocks. Busy intervals come from
// the student's own input today; later steps can feed Moodle or Google free/busy.
import {daysUntil,pad} from './model.js';
export const DEFAULT_SETTINGS={days:[0,1,2,3,4],start:'17:00',end:'21:00',blockMinutes:60,maxPerDay:2,lead:14,sessions:{exam:6,quiz:3,other:2}};
export const toMin=t=>{const m=/^(\d{2}):(\d{2})$/.exec(t);return m?Number(m[1])*60+Number(m[2]):NaN};
export const fromMin=n=>pad(Math.floor(n/60))+':'+pad(n%60);
const addDays=(date,n)=>{const [y,m,d]=date.split('-').map(Number);const t=new Date(Date.UTC(y,m-1,d+n));return `${t.getUTCFullYear()}-${pad(t.getUTCMonth()+1)}-${pad(t.getUTCDate())}`};
const weekday=date=>{const [y,m,d]=date.split('-').map(Number);return new Date(Date.UTC(y,m-1,d)).getUTCDay()};
export function validSettings(s){
 return Array.isArray(s.days)&&s.days.length>0&&s.days.every(d=>Number.isInteger(d)&&d>=0&&d<=6)&&toMin(s.start)<toMin(s.end)&&Number.isInteger(s.blockMinutes)&&s.blockMinutes>=15&&s.blockMinutes<=240&&Number.isInteger(s.maxPerDay)&&s.maxPerDay>=1&&s.maxPerDay<=6&&Number.isInteger(s.lead)&&s.lead>=1&&s.lead<=60;
}
// Free blocks on one date: slots of blockMinutes inside [start,end] that do not overlap any busy interval.
export function freeSlots(date,settings,busy){
 const out=[],a=toMin(settings.start),b=toMin(settings.end),len=settings.blockMinutes;
 const mine=busy.filter(x=>x.date===date).map(x=>[toMin(x.start),toMin(x.end)]).filter(([s,e])=>e>s);
 for(let s=a;s+len<=b;s+=len)if(!mine.some(([bs,be])=>s<be&&bs<s+len))out.push({start:fromMin(s),end:fromMin(s+len)});
 return out;
}
// Returns {blocks,short}: blocks sorted by date/time; short maps event id to how many blocks could not be placed.
export function proposePlan({events,today,settings=DEFAULT_SETTINGS,busy=[]}){
 if(!validSettings(settings))return {blocks:[],short:{},error:'settings'};
 const used=new Map(),blocks=[],short={};
 const upcoming=events.filter(e=>e.date>today).sort((x,y)=>(x.date+x.id).localeCompare(y.date+y.id));
 for(const ev of upcoming){
  const want=settings.sessions[ev.kind]??2,span=Math.min(daysUntil(ev.date,today),settings.lead);
  // Candidate days: tomorrow..day before the event, within the lead window, study days only.
  const days=[];for(let i=1;i<=span&&addDays(today,i)<ev.date;i++){const d=addDays(today,i);if(settings.days.includes(weekday(d)))days.push(d)}
  // Include today only if tomorrow does not exist (event is tomorrow): study today instead.
  if(!days.length&&daysUntil(ev.date,today)===1&&settings.days.includes(weekday(today)))days.push(today);
  let placed=0;const target=Math.min(want,days.length*settings.maxPerDay);
  // Round-robin over evenly spaced days, nearest-first spacing, so sessions spread out instead of piling up.
  const order=[];if(days.length){const k=Math.min(want,days.length);for(let i=0;i<k;i++)order.push(days[k===1?days.length-1:Math.round(i*(days.length-1)/(k-1))])}
  const rest=days.filter(d=>!order.includes(d));
  const queue=[...new Set(order),...rest];
  for(let pass=0;pass<settings.maxPerDay&&placed<want;pass++)for(const d of queue){
   if(placed>=want)break;
   const n=used.get(d)?.length||0;if(n>=settings.maxPerDay||(used.get(d)||[]).filter(x=>x.eventId===ev.id).length>pass)continue;
   const taken=new Set((used.get(d)||[]).map(x=>x.start));
   const slot=freeSlots(d,settings,busy).find(s=>!taken.has(s.start));
   if(!slot)continue;
   const b={date:d,start:slot.start,end:slot.end,eventId:ev.id,title:ev.title};
   used.set(d,[...(used.get(d)||[]),b]);blocks.push(b);placed++;
  }
  if(placed<want)short[ev.id]=want-placed;
  void target;
 }
 blocks.sort((x,y)=>(x.date+x.start+x.eventId).localeCompare(y.date+y.start+y.eventId));
 return {blocks,short};
}
