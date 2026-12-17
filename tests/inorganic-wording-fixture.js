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
