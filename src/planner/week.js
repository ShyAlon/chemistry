// Week plan: pure, deterministic, no network. Lays out study blocks for one Sunday-to-Saturday week
// around fixed items, a lunch and relax gap and a latest finish time (school pickup).
import {toMin,fromMin} from './plan.js';
import {validDate} from './model.js';
export const SUBJECTS=[
 {id:'inorganic',label:'כימיה אי-אורגנית',on:true},
 {id:'solid',label:'מצב מוצק',on:true},
 {id:'nuclear',label:'פוסטר גרעיני',on:true},
 {id:'gc2hw2',label:'כימיה כללית 2: שיעורי בית 2',on:true},
 {id:'gc1',label:'כימיה כללית 1',on:false}
];
export const DEFAULT_WEEK={
 days:[0,2],start:'09:00',end:'16:15',block:50,pause:10,
 lunch:{start:'13:15',end:'14:15'},
 fixed:{0:{start:'12:45',end:'13:30'},2:{start:'11:00',end:'12:00'}},
 subjects:SUBJECTS.filter(s=>s.on).map(s=>s.id)
};
export const addDays=(date,n)=>{const [y,m,d]=date.split('-').map(Number);const t=new Date(Date.UTC(y,m-1,d+n));return `${t.getUTCFullYear()}-${String(t.getUTCMonth()+1).padStart(2,'0')}-${String(t.getUTCDate()).padStart(2,'0')}`};
export const weekdayOf=date=>{const [y,m,d]=date.split('-').map(Number);return new Date(Date.UTC(y,m-1,d)).getUTCDay()};
// The Sunday that starts the next week (the coming Sunday, or the day after today if today is Saturday).
export const nextSunday=today=>addDays(today,7-weekdayOf(today));
export function validWeek(s,sunday){
 if(!validDate(sunday)||weekdayOf(sunday)!==0)return false;
 const ok=t=>!Number.isNaN(toMin(t));
 if(!ok(s.start)||!ok(s.end)||toMin(s.start)>=toMin(s.end))return false;
 if(!Number.isInteger(s.block)||s.block<15||s.block>180||!Number.isInteger(s.pause)||s.pause<0||s.pause>60)return false;
 if(!ok(s.lunch.start)||!ok(s.lunch.end)||toMin(s.lunch.start)>=toMin(s.lunch.end))return false;
 if(!Array.isArray(s.days)||s.days.some(d=>!Number.isInteger(d)||d<0||d>6))return false;
 for(const d of Object.keys(s.fixed||{})){const f=s.fixed[d];if(!ok(f.start)||!ok(f.end)||toMin(f.start)>=toMin(f.end))return false}
 return Array.isArray(s.subjects)&&s.subjects.length>0&&s.subjects.every(id=>SUBJECTS.some(x=>x.id===id));
}
// Returns {days:[{date,weekday,fixed,blocks:[{date,start,end,eventId,title}]}],blocks}. Blocks never overlap a fixed item or the lunch gap and end by s.end.
export function planWeek({sunday,settings=DEFAULT_WEEK}){
 if(!validWeek(settings,sunday))return {days:[],blocks:[],error:'settings'};
 const subjects=SUBJECTS.filter(x=>settings.subjects.includes(x.id));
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
   const sub=subjects[k%subjects.length];k++;
   const b={date,start:fromMin(t),end:fromMin(t+settings.block),eventId:sub.id,title:sub.label};
   blocks.push(b);all.push(b);t+=settings.block+settings.pause;
  }
  days.push({date,weekday:wd,fixed:fx,blocks});
 }
 return {days,blocks:all};
}
