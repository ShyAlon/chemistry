import {readFileSync} from 'node:fs';

export const inorganicWording=JSON.parse(readFileSync(new URL('./fixtures/inorganic-wording.json',import.meta.url)));
export const readField=(topic,parts)=>parts.reduce((v,k)=>v?.[k],topic);

// Older catalogue digests still check the whole topic. Reverse only the exact
// reviewed strings, before any older fixture prunes or reorders its blocks.
// A separate assertion requires each revised value in the unmodified catalogue.
export function restoreInorganicWording(topic,courseId){
 if(courseId&&courseId!=='84102')return;
 const entry=inorganicWording[topic.id];
 if(!entry||entry.title!==topic.title)return;
 for(const {path,before,after} of entry.fields){
  const holder=readField(topic,path.slice(0,-1)),key=path.at(-1);
  if(holder?.[key]===after)holder[key]=before;
 }
}

// Restore only the new stable IDs and explicit additive lesson blocks in the
// historical fixture. P9/P10 content and maps have their own positive tests.
export function restorePreP9P10Coverage(topic){
 if(topic.id==='P9'){
  topic.content.theory=topic.content.theory.filter(b=>!['P9-t31','P9-t32','P9-t33','P9-t34','P9-t35'].includes(b.id));
  topic.content.worked=topic.content.worked.filter(w=>w.title!=='חמצן: הקפיצה בין אלקטרוני ערכיות לאלקטרוני ליבה');
 }
 if(topic.id==='P10'){
  topic.content.theory=topic.content.theory.filter(b=>b.id!=='P10-t23');
  delete topic.content.worked[1].recitationSolution;
  delete topic.content.worked[3].recitationPrompt;
  delete topic.content.worked[5].recitationPrompt;
  delete topic.content.worked[5].recitationSolution;
 }
 if(topic.id==='P9'||topic.id==='P10'){
  const legacyCount=topic.id==='P9'?30:22;
  const ids=new Set(Array.from({length:legacyCount},(_,i)=>`${topic.id}-t${String(i+1).padStart(2,'0')}`));
  for(const b of topic.content.theory)if(ids.has(b.id))delete b.id;
 }
}
