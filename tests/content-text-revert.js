import {readFileSync} from 'node:fs';
// Content-text sweep (page, recitation, lecture and slide names, period wording, typo fixes) rewrote
// strings in audited topics. The fixture holds the exact reviewed wording of every string that sweep changed,
// keyed by course, topic and JSON path, so the older baselines can still be reconstructed byte for byte.
const before=JSON.parse(readFileSync(new URL('./fixtures/content-text-before.json',import.meta.url)));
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
 const t=structuredClone(topic);
 // Later additive figure blocks (inorganic visuals) sit mid-array; the fixture paths address the array without them.
 if(t.content?.theory)t.content.theory=t.content.theory.filter(b=>!(b.style==='Figure'&&['pe-explorer','bohr-jump','debroglie-scale','qn-picker','node-counter','fill-walk','zeff-slater','ie-jump-group','xps-builder','ea-sign','ion-radius-picker','band-gap-picker','photon-gap-picker','carrier-temperature','doping-count','isotope-average','dalton-mix','vapor-pressure-curve','vant-hoff-count','coulomb-melting','born-haber-steps','ratio-pick','hydride-pairs','qd-bulk-gap','cdse-size-color'].includes(b.figure)));
 const keys=Object.keys(before.topics).filter(k=>k.split('|')[0].endsWith('/'+t.id)&&k.split('|')[1]===t.title&&(!courseId||k.startsWith(courseId+'/')));
 for(const k of keys)apply(t,before.topics[k]);
 restoreP8Quiz4(t,courseId);
 return t;
}
export function revertCourseText(course){
 const c=structuredClone(course);const list=before.courses[c.id];if(list)apply(c,list);
 c.topics=c.topics.map(t=>revertContentText(t,c.id));return c;
}
