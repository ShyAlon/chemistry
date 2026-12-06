// Study Day v1: pure model. No Firebase, no DOM — hermetically testable.
// Config-driven: the day's blocks, study weekdays and retention live here.

// Weekday numbers follow Date.getDay(): 0 = Sunday, 2 = Tuesday.
export const STUDY_WEEKDAYS=[0,2];
export const TARGET_DATE='2026-12-31'; // Inorganic quiz + GC1 retake day
export const RETENTION_DAYS=90;
export const DONE_RATIO=0.75;
export const BLOCK_MINUTES=50;

export const BLOCKS=[
 {id:'B1',start:'09:00',end:'09:50',kind:'study'},
 {id:'B2',start:'10:00',end:'10:50',kind:'study'},
 {id:'B3',start:'11:10',end:'12:00',kind:'study',standingOverlap:'פגישה שבועית קבועה 11:00-12:00'},
 {id:'LUNCH',start:'12:00',end:'13:20',kind:'lunch',label:'ארוחת צהריים + חצי שעה מנוחה'},
 {id:'B4',start:'13:20',end:'14:10',kind:'study'},
 {id:'B5',start:'14:20',end:'15:10',kind:'study'},
 {id:'B6',start:'15:20',end:'16:10',kind:'study'},
];

export const STUDY_BLOCKS=BLOCKS.filter(b=>b.kind==='study');

export const MIN=60000;
export const dayKey=d=>{const p=n=>String(n).padStart(2,'0');return d.getFullYear()+'-'+p(d.getMonth()+1)+'-'+p(d.getDate())};
export const parseDay=key=>{const [y,m,d]=key.split('-').map(Number);return new Date(y,m-1,d)};
export const atTime=(day,hhmm)=>{const [h,m]=hhmm.split(':').map(Number);const d=parseDay(typeof day==='string'?day:dayKey(day));d.setHours(h,m,0,0);return d};
export const isStudyDay=d=>STUDY_WEEKDAYS.includes((typeof d==='string'?parseDay(d):d).getDay());
export function nextStudyDay(from){const d=new Date(from);for(let i=0;i<8;i++){if(isStudyDay(d)&&d.getTime()>=from)return d;d.setDate(d.getDate()+1);d.setHours(0,0,0,0)}return d}
export function previousStudyDay(from){const d=new Date(from);d.setDate(d.getDate()-1);for(let i=0;i<8;i++){if(isStudyDay(d))return d;d.setDate(d.getDate()-1)}return null}
export const daysTo=(target,now)=>Math.ceil((atTime(target,'00:00').getTime()-now)/ (24*60*MIN));

// A task: {id, course, title, minutes, deadline, status:'open'|'done', order}
// A block record inside a studyDay doc: {taskId, status:'pending'|'active'|'done'|'missed'|'skipped', focusSec, note, skippedReason}

export function blockMinutes(def){return (atTime('2000-01-01',def.end)-atTime('2000-01-01',def.start))/MIN}

// Current display state of one block on a given day. An active block expires
// at its block end, exactly like a pending one: settle before the end or the
// block is missed. This is the accountability core - a forgotten block can
// never drift past the 75% rule on wall-clock time.
export function classify(rec,def,day,now){
 if(rec&&['done','missed','skipped'].includes(rec.status))return rec.status;
 if(now>atTime(day,def.end).getTime())return 'missed';
 if(rec&&rec.status==='active')return 'active';
 return 'pending';
}

// Focus seconds recorded for a block. A block nobody planned has no record, and once its time has passed it is shown as missed,
// so the record can be missing here.
export const recordedFocus=rec=>rec?.focusSec||0;

// Settle a block the user finishes or that expires: done only when the
// recorded focus seconds cover DONE_RATIO of the block length.
export function settle(focusSec,def){return focusSec>=DONE_RATIO*blockMinutes(def)*60?'done':'missed'}

// Interleave courses round-robin, keeping each course's tasks in deadline order.
export function interleave(tasks){
 const byCourse={};for(const t of tasks)(byCourse[t.course]=byCourse[t.course]||[]).push(t);
 for(const c of Object.keys(byCourse))byCourse[c].sort((a,b)=>a.deadline.localeCompare(b.deadline)||a.order-b.order);
 const out=[],courses=Object.keys(byCourse).sort();
 let moved=true;
 while(moved){moved=false;for(const c of courses){const t=byCourse[c].shift();if(t){out.push(t);moved=true}}}
 return out;
}

// Weekend picker pool: open tasks with the nearest deadlines first, then
// carry-overs (open tasks assigned on the previous study day but not done).
export function pickerPool(tasks,{carryOverIds=[],limit=5}={}){
 const open=tasks.filter(t=>t.status==='open');
 const carry=carryOverIds.map(id=>open.find(t=>t.id===id)).filter(Boolean);
 const rest=open.filter(t=>!carryOverIds.includes(t.id)).sort((a,b)=>a.deadline.localeCompare(b.deadline)||a.order-b.order);
 const pool=[...carry];
 for(const t of rest){if(pool.length>=limit)break;pool.push(t)}
 return {pool,carryOvers:carry};
}

// Assign the confirmed pool to the day's study blocks, interleaved by course.
export function assignBlocks(pool){
 const ordered=interleave(pool),out={};
 STUDY_BLOCKS.forEach((b,i)=>{if(ordered[i])out[b.id]={taskId:ordered[i].id,status:'pending',focusSec:0,note:''}});
 return out;
}

// Focus-seconds accumulator: call with the stored record and a timestamp.
// With a block definition, accrued seconds are capped at the block length, so
// no block can ever record more focus than it had minutes.
export function accrue(rec,now,def){
 if(!rec||rec.status!=='active'||!rec.runningSince)return rec;
 const add=Math.max(0,Math.round((now-rec.runningSince)/1000));
 let focusSec=(rec.focusSec||0)+add;
 if(def)focusSec=Math.min(focusSec,blockMinutes(def)*60);
 return {...rec,focusSec,runningSince:now};
}
export const startBlock=(rec,now)=>({...rec,status:'active',runningSince:now});
export function pauseBlock(rec,now,def){const a=accrue(rec,now,def);return {taskId:a.taskId,status:'pending',focusSec:a.focusSec,note:a.note||''}}

// Day summary. With day+now given, blocks are counted by their live
// classification, so an expired active block counts as missed, not pending.
export function summarize(dayDoc,defs=STUDY_BLOCKS,day,now){
 const blocks=dayDoc?.blocks||{};const out={done:0,missed:0,skipped:0,pending:0,focusSec:0};
 for(const d of defs){
  const r=blocks[d.id];if(!r){out.pending++;continue}
  const st=day!=null&&now!=null?classify(r,d,day,now):r.status;
  out[st==='done'?'done':st==='missed'?'missed':st==='skipped'?'skipped':'pending']++;
  out.focusSec+=r.focusSec||0;
 }
 return out;
}

// 3-month retention: ids of studyDay docs older than RETENTION_DAYS.
export function staleDayIds(dayDocs,now){
 return Object.keys(dayDocs).filter(key=>now-parseDay(key).getTime()>RETENTION_DAYS*24*60*MIN);
}

export const newTask=(fields,order)=>({schema:1,status:'open',order,...fields});

// Starter list: 15 tasks seeded once per account, editable afterwards.
export const STARTER_TASKS=[
 {course:'84102',title:'P15 - לעבור על הנושא החדש',minutes:90,deadline:'2026-12-06'},
 {course:'84102',title:'P15 - שאלות תרגול',minutes:60,deadline:'2026-12-06'},
 {course:'84102',title:'P16 - קריאה ראשונה',minutes:90,deadline:'2026-12-07'},
 {course:'84102',title:'P16 - שאלות תרגול',minutes:60,deadline:'2026-12-08'},
 {course:'84102',title:'חזרה על מבנה לואיס, רזוננס, VSEPR וקוטביות',minutes:45,deadline:'2026-12-06'},
 {course:'84101',title:'מבחן 2024 א - ניפח ו-d',minutes:60,deadline:'2026-12-08'},
 {course:'84101',title:'מבחן 2024 א - שאלה 2',minutes:60,deadline:'2026-12-09'},
 {course:'84101',title:'סט תרגול 1 למבחן החוזר',minutes:75,deadline:'2026-12-10'},
 {course:'84101',title:'סט תרגול 2 למבחן החוזר',minutes:75,deadline:'2026-12-13'},
 {course:'84101',title:'סט תרגול 3 למבחן החוזר',minutes:75,deadline:'2026-12-15'},
 {course:'84101',title:'חזרת נוסחאות - דף העיון',minutes:30,deadline:'2026-12-16'},
 {course:'84101',title:'מבחן לדוגמה בתנאי זמן',minutes:120,deadline:'2026-12-20'},
 {course:'84101',title:'תכנית חזרה שבועית ל-31.12',minutes:20,deadline:'2026-12-07'},
 {course:'general',title:'מפגש קבוצה - להכין שאלות',minutes:30,deadline:'2026-12-08'},
 {course:'general',title:'לרשום מטלות חדשות מהשיעור',minutes:15,deadline:'2026-12-06'},
];

// Task type, derived from the title so no stored field (and no rules change) is needed.
export const TASK_TYPES=['תרגילים','הכנה למבחן','חזרה','לימוד','אחר'];
export function taskType(t){
 const x=(t&&t.title)||'';
 if(/תרגול|שאלות|סט /.test(x))return 'תרגילים';
 if(/מבחן/.test(x))return 'הכנה למבחן';
 if(/חזרה|חזרת/.test(x))return 'חזרה';
 if(/קריאה|נושא|לעבור/.test(x))return 'לימוד';
 return 'אחר';
}
export function filterTasks(list,{q='',course='',type=''}={}){
 const n=q.trim().toLowerCase();
 return list.filter(t=>(!course||t.course===course)&&(!type||taskType(t)===type)&&(!n||t.title.toLowerCase().includes(n)));
}
