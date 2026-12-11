import React,{lazy} from 'react';
import {bidiElement} from './bidi-display.js';

const modules=import.meta.glob('./content/*/topics/*.json',{import:'default'});
const components=new Map();
export function TopicContent({courseId,topic,children}){
 const key=courseId+'/'+topic.id;
 if(!components.has(key)){
  const load=modules['./content/'+courseId+'/topics/'+topic.id+'.json'];
  if(!load)throw new Error('Unknown topic: '+key);
  components.set(key,lazy(()=>load().then(data=>({
   default:({topic,children})=>children({...topic,...data,...data.content})
  }))));
 }
 const Content=components.get(key);
 return <Content topic={topic}>{children}</Content>;
}
