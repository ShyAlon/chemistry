// Week plan: pure, deterministic, no network. Lays out study blocks for one Sunday-to-Saturday week
// around fixed items, a lunch and relax gap and a latest finish time (school pickup).
import {toMin,fromMin} from './plan.js';
import {validDate} from './model.js';
// Week-plan subjects are built from the site's course catalogue (buildSubjects), so a
// course added to the catalogue appears here with no planner code change. FOCUS lists
// the current default subjects in rotation order; a label override names the current
// task when it is narrower than the whole course (a poster, one homework set). Every
// other catalogue course is listed after them, unselected.
export const FOCUS=[
 {id:'84102',label:'כימיה אי-אורגנית'},
 {id:'solid-state',label:'מצב מוצק'},
 {id:'nuclear',label:'פוסטר גרעיני'},
 {id:'general-chemistry-2',label:'כימיה כללית 2: שיעורי בית 2'}
];
// Calendar-file UIDs keep the subject ids the first week plan exported, so downloading
// the same week again updates the same calendar entries instead of adding duplicates.
// A course without a legacy id exports under its catalogue id.
export const EXPORT_IDS={'84102':'inorganic','solid-state':'solid',nuclear:'nuclear','general-chemistry-2':'gc2hw2','84101':'gc1'};
// Returns [{id,label,on,exportId}] for the catalogue courses: FOCUS courses first, selected,
// in FOCUS order; the rest after them, unselected, in catalogue order. A FOCUS course that
// is missing from the catalogue is skipped. id is the selection id; exportId is the
// calendar-export identity.
export function buildSubjects(courses){
 const byId=new Map((courses||[]).map(c=>[c?.id,c]));
 const out=[],used=new Set();
 for(const f of FOCUS){const c=byId.get(f.id);if(c){out.push({id:c.id,label:f.label||c.name||'קורס ללא שם',on:true,exportId:EXPORT_IDS[c.id]||c.id});used.add(c.id)}}
 for(const c of courses||[]){if(c&&typeof c.id==='string'&&c.id&&!used.has(c.id)){used.add(c.id);out.push({id:c.id,label:c.name||'קורס ללא שם',on:false,exportId:EXPORT_IDS[c.id]||c.id})}}
 return out;
}
export const DEFAULT_WEEK={
 days:[0,2],start:'09:00',end:'16:15',block:50,pause:10,
 lunch:{start:'13:15',end:'14:15'},
 fixed:{0:{start:'12:45',end:'13:30'},2:{start:'11:00',end:'12:00'}}
};
export const addDays=(date,n)=>{const [y,m,d]=date.split('-').map(Number);const t=new Date(Date.UTC(y,m-1,d+n));return `${t.getUTCFullYear()}-${String(t.getUTCMonth()+1).padStart(2,'0')}-${String(t.getUTCDate()).padStart(2,'0')}`};
export const weekdayOf=date=>{const [y,m,d]=date.split('-').map(Number);return new Date(Date.UTC(y,m-1,d)).getUTCDay()};
// The Sunday that starts the next week (the coming Sunday, or the day after today if today is Saturday).
export const nextSunday=today=>addDays(today,7-weekdayOf(today));
export function validWeek(s,sunday,subjects){
 if(!validDate(sunday)||weekdayOf(sunday)!==0)return false;
 const ok=t=>!Number.isNaN(toMin(t));
 if(!ok(s.start)||!ok(s.end)||toMin(s.start)>=toMin(s.end))return false;
 if(!Number.isInteger(s.block)||s.block<15||s.block>180||!Number.isInteger(s.pause)||s.pause<0||s.pause>60)return false;
 if(!ok(s.lunch.start)||!ok(s.lunch.end)||toMin(s.lunch.start)>=toMin(s.lunch.end))return false;
 if(!Array.isArray(s.days)||s.days.some(d=>!Number.isInteger(d)||d<0||d>6))return false;
 for(const d of Object.keys(s.fixed||{})){const f=s.fixed[d];if(!ok(f.start)||!ok(f.end)||toMin(f.start)>=toMin(f.end))return false}
 return Array.isArray(s.subjects)&&s.subjects.length>0&&s.subjects.every(id=>(subjects||[]).some(x=>x.id===id));
}
// Returns {days:[{date,weekday,fixed,blocks:[{date,start,end,eventId,title}]}],blocks}. Blocks never overlap a fixed item or the lunch gap and end by s.end.
export function planWeek({sunday,settings=DEFAULT_WEEK,subjects=[]}){
 if(!validWeek(settings,sunday,subjects))return {days:[],blocks:[],error:'settings'};
 const list=subjects.filter(x=>settings.subjects.includes(x.id));
 const days=[],all=[];let k=0;
 for(let i=0;i<7;i++){
  const date=addDays(sunday,i),wd=i;
  if(!settings.days.includes(wd)){days.push({date,weekday:wd,fixed:null,blocks:[]});continue}
  const fx=settings.fixed?.[wd]||null;
  const busy=[[toMin(settings.lunch.start),toMin(settings.lunch.end),0]];
  if(fx)busy.push([toMin(fx.start),toMin(fx.end),settings.pause]);
  const blocks=[];let t=toMin(settings.start);const end=toMin(settings.end);
  while(t+settings.block<=end){
   const hit=busy.find(([a,b])=>t<b&&a<t+settings.block);
   if(hit){t=hit[1]+hit[2];continue}
   const sub=list[k%list.length];k++;
   const b={date,start:fromMin(t),end:fromMin(t+settings.block),eventId:sub.exportId,title:sub.label};
   blocks.push(b);all.push(b);t+=settings.block+settings.pause;
  }
  days.push({date,weekday:wd,fixed:fx,blocks});
 }
 return {days,blocks:all};
}
