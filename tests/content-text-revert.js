import {readFileSync} from 'node:fs';
// Content-text sweep (page, recitation, lecture and slide names, period wording, typo fixes) rewrote
// strings in audited topics. The fixture holds the exact reviewed wording of every string that sweep changed,
// keyed by course, topic and JSON path, so the older baselines can still be reconstructed byte for byte.
const before=JSON.parse(readFileSync(new URL('./fixtures/content-text-before.json',import.meta.url)));
const apply=(root,list)=>{for(const [path,old] of list){let o=root;for(const k of path.slice(0,-1))o=o[k];o[path.at(-1)]=old}};
export function revertContentText(topic,courseId){
 const t=structuredClone(topic);
 // Later additive figure blocks (inorganic visuals) sit mid-array; the fixture paths address the array without them.
 if(t.content?.theory)t.content.theory=t.content.theory.filter(b=>!(b.style==='Figure'&&['pe-explorer','bohr-jump','debroglie-scale','qn-picker','node-counter','fill-walk','zeff-slater','ie-jump-group','xps-builder','ea-sign','ion-radius-picker'].includes(b.figure)));
 const keys=Object.keys(before.topics).filter(k=>k.split('|')[0].endsWith('/'+t.id)&&k.split('|')[1]===t.title&&(!courseId||k.startsWith(courseId+'/')));
 for(const k of keys)apply(t,before.topics[k]);
 return t;
}
export function revertCourseText(course){
 const c=structuredClone(course);const list=before.courses[c.id];if(list)apply(c,list);
 c.topics=c.topics.map(t=>revertContentText(t,c.id));return c;
}
