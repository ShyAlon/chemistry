import {readFileSync} from 'node:fs';
import {restoreInorganicWording} from './inorganic-wording-fixture.js';
// Content-text sweep (page, recitation, lecture and slide names, period wording, typo fixes) rewrote
// strings in audited topics. The fixture holds the exact reviewed wording of every string that sweep changed,
// keyed by course, topic and JSON path, so the older baselines can still be reconstructed byte for byte.
const solidStateBefore=JSON.parse(readFileSync(new URL('./fixtures/solid-state-before-expansion.json',import.meta.url)));
const nanoBefore=JSON.parse(readFileSync(new URL('./fixtures/nano-before-expansion.json',import.meta.url)));
const nuclearE9Before=JSON.parse(readFileSync(new URL('./fixtures/nuclear-E9-before-standalone.json',import.meta.url)));
const before=JSON.parse(readFileSync(new URL('./fixtures/content-text-before.json',import.meta.url)));
const baselineFigures=new Set(JSON.parse(readFileSync(new URL('./fixtures/content-text-baseline-figures.json',import.meta.url))));
// A removed topic-level source line comes back right after the title, where it sat in the reviewed baseline.
const putBack=(o,key,old)=>{if(key!=='source'||'source' in o||typeof o.title!=='string'){o[key]=old;return}const rest=Object.entries(o);for(const [k] of rest)delete o[k];for(const [k,v] of rest){o[k]=v;if(k==='title')o.source=old}};
const apply=(root,list)=>{for(const [path,old] of list){let o=root;for(const k of path.slice(0,-1))o=o[k];putBack(o,path.at(-1),old)}};
// 84102/P8 quiz 4 (Z_eff down a group) was reworded to match the theory block; the older baselines keep the earlier wording.
export function restoreP8Quiz4(t,courseId){
 if(t.id!=='P8'||(courseId&&courseId!=='84102'))return t;
 const q=t.content?.quiz?.find(x=>x.id===4&&x.type==='mcq'&&x.correct===2&&x.options?.[2]==='כמעט לא משתנה');if(!q)return t;
 q.options=['עולה','יורד','לא משתנה','הופך לאפס'];q.correct=1;
 q.answer='ב) יורד. ככל שיורדים בטור n גדל, יש יותר רמות אלקטרונים ממסכות, והאלקטרון החיצון רחוק יותר ← Z_eff קטן. (זו הסיבה ש-IE יורד בטור.)';
 return t;
}
export function revertContentText(topic,courseId){
 // Keep the exact pre-expansion courses for historical baseline proofs.
 // Live-content tests separately protect the expanded lessons and assessments.
 const solidHistorical=(/^SS\d+$/.test(topic.id)&&(!courseId||courseId==='solid-state'))?solidStateBefore.topics.find(t=>t.id===topic.id):null;
 const isNuclearE9=topic.id==='E9'&&(!courseId||courseId==='nuclear')&&topic.title===nuclearE9Before.title;
 const historical=solidHistorical||((/^N\d+$/.test(topic.id)&&(!courseId||courseId==='nano'))?nanoBefore.topics.find(t=>t.id===topic.id):null)||(isNuclearE9?nuclearE9Before:null);
 const t=structuredClone(historical||topic);
 restoreInorganicWording(t,courseId);
 // Figure blocks added after the baseline list was frozen sit mid-array; the fixture paths address the array without them. Every figure id not in the frozen baseline list is therefore removed, so later additive figures need no registration here.
 if(t.content?.theory)t.content.theory=t.content.theory.filter(b=>!(b.style==='Figure'&&!baselineFigures.has(b.figure)));
 // SS3's four prose blocks became one table; older fixture paths still address the prose array.
 if((!courseId||courseId==='solid-state')&&t.id==='SS3'){
  const i=t.content.theory.findIndex(b=>b.id==='SS3-t05'&&b.style==='Table'&&b.table);
  if(i>=0)t.content.theory.splice(i,1,...JSON.parse(readFileSync(new URL('./fixtures/solid-state-SS3-before-table.json',import.meta.url))));
 }
 // Remove only the two additive TA_2 tables in the historical baseline view.
 // SS2 also shortened the prose immediately below its table; put back the exact prior block.
 if((!courseId||courseId==='solid-state')&&t.content?.theory&&['SS2','SS4'].includes(t.id)){
  const id=t.id==='SS2'?'SS2-ta2-melting-table':'SS4-ta2-intermolecular-table';
  const i=t.content.theory.findIndex(b=>b.id===id&&b.style==='Table'&&b.table);
  if(i>=0){
   t.content.theory.splice(i,1);
   if(t.id==='SS2'){
    const prior=t.content.theory.findIndex(b=>b.id==='SS2-t13');
    if(prior>=0)t.content.theory[prior]=JSON.parse(readFileSync(new URL('./fixtures/solid-state-SS2-before-ta2-table.json',import.meta.url)));
   }else{
    const original=JSON.parse(readFileSync(new URL('./fixtures/solid-state-SS4-before-ta2-table.json',import.meta.url)));
    t.content.theory=t.content.theory.map(block=>original.find(b=>b.id===block.id)||block);
   }
  }
 }
 const keys=Object.keys(before.topics).filter(k=>k.split('|')[0].endsWith('/'+t.id)&&k.split('|')[1]===t.title&&(!courseId||k.startsWith(courseId+'/')));
 for(const k of keys)apply(t,before.topics[k]);
 restoreP8Quiz4(t,courseId);
 return t;
}
export function revertCourseText(course){
 const c=structuredClone(course.id==='solid-state'?solidStateBefore:course.id==='nano'?nanoBefore:course);const list=before.courses[c.id];if(list)apply(c,list);
 c.topics=c.topics.map(t=>revertContentText(t,c.id));return c;
}
