// Required: the JSX transform in this repo emits bidiElement calls for text, so every JSX file imports it.
import {bidiElement} from '../bidi-react.js';
import React,{useState} from 'react';
import {todayISO} from './model.js';
import {buildICS} from './ics.js';
import {buildSubjects,DEFAULT_WEEK,nextSunday,planWeek,validWeek} from './week.js';
import './week.css';
const DAY_NAMES=['ראשון','שני','שלישי','רביעי','חמישי','שישי','שבת'];
const download=blocks=>{const url=URL.createObjectURL(new Blob([buildICS(blocks)],{type:'text/calendar;charset=utf-8'}));const a=document.createElement('a');a.href=url;a.download='chemistry-week-plan.ics';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000)};
export function WeekPlan({courses=[]}){
 const subjects=buildSubjects(courses);
 const [sunday,setSunday]=useState(()=>nextSunday(todayISO()));
 const [s,setS]=useState(()=>({...DEFAULT_WEEK,subjects:subjects.filter(x=>x.on).map(x=>x.id)})),[plan,setPlan]=useState(null);
 const ok=validWeek(s,sunday,subjects);
 const edit=fn=>{setPlan(null);setS(fn)};
 const toggle=id=>edit(x=>({...x,subjects:x.subjects.includes(id)?x.subjects.filter(y=>y!==id):[...x.subjects,id]}));
 const fixedField=(d,k)=>e=>{const v=e.target.value;edit(x=>({...x,fixed:{...x.fixed,[d]:{...x.fixed[d],[k]:v}}}))};
 const timeField=k=>e=>{const v=e.target.value;edit(x=>({...x,[k]:v}))};
 return <section className="planner-plan panel week-plan" aria-label="תוכנית שבועית"><h2>תוכנית שבועית</h2>
  <p className="muted">מציעים שבוע לימוד סביב הפריטים הקבועים: מקטעים של חמישים דקות עם הפסקות, ועד שעת הסיום. התוכנית נשארת במכשיר. אפשר להוריד אותה כקובץ יומן.</p>
  <div className="week-fields">
   <label>יום ראשון של השבוע<input type="date" dir="ltr" value={sunday} onChange={e=>{setPlan(null);setSunday(e.target.value)}}/></label>
   <label>תחילת יום<input type="time" dir="ltr" value={s.start} onChange={timeField('start')}/></label>
   <label>סיום עד (איסוף)<input type="time" dir="ltr" value={s.end} onChange={timeField('end')}/></label>
   {[0,2].map(d=><React.Fragment key={d}><label>{'פריט קבוע, יום '+DAY_NAMES[d]+': התחלה'}<input type="time" dir="ltr" value={s.fixed[d].start} onChange={fixedField(d,'start')}/></label><label>{'פריט קבוע, יום '+DAY_NAMES[d]+': סיום'}<input type="time" dir="ltr" value={s.fixed[d].end} onChange={fixedField(d,'end')}/></label></React.Fragment>)}
  </div>
  <fieldset className="planner-days"><legend>מקצועות</legend>{subjects.map(x=><label key={x.id} className="planner-day"><input type="checkbox" checked={s.subjects.includes(x.id)} onChange={()=>toggle(x.id)}/><span>{x.label}</span></label>)}</fieldset>
  {!ok&&<p role="alert" className="warning">צריך תאריך של יום ראשון, שעות תקינות ולפחות מקצוע אחד.</p>}
  <button type="button" className="primary" disabled={!ok} onClick={()=>setPlan(planWeek({sunday,settings:s,subjects}))}>בניית שבוע</button>
  {plan&&!plan.blocks.length&&<p role="status" className="warning">לא נמצאו מקטעים פנויים בשעות האלה. אפשר להקדים את תחילת היום, לאחר את שעת הסיום או לשנות את שעות הפריטים הקבועים.</p>}
  {plan&&plan.blocks.length>0&&<><div className="week-days">{plan.days.filter(d=>d.blocks.length||d.fixed).map(d=><div key={d.date} className="week-day"><h3>{'יום '+DAY_NAMES[d.weekday]} <span dir="ltr" className="planner-date">{d.date}</span></h3>
   <ul className="planner-list planner-blocks">{[...d.blocks.map(b=>({t:b.start,el:<li key={b.start} className="planner-item"><div className="planner-item-main"><strong className="planner-title"><bdi>{b.title}</bdi></strong></div><div className="planner-when"><span className="planner-date" dir="ltr">{b.start}-{b.end}</span></div></li>})),...(d.fixed?[{t:d.fixed.start,el:<li key="fixed" className="planner-item week-fixed"><div className="planner-item-main"><strong className="planner-title">פריט קבוע</strong></div><div className="planner-when"><span className="planner-date" dir="ltr">{d.fixed.start}-{d.fixed.end}</span></div></li>}]:[])].sort((a,b)=>a.t.localeCompare(b.t)).map(x=>x.el)}</ul></div>)}</div>
   <p className="muted">הימים האחרים נשארים פנויים.</p>
   <button type="button" className="primary planner-download" disabled={!plan.blocks.length} onClick={()=>download(plan.blocks)}>הורדת קובץ יומן</button></>}
 </section>;
}
