import {normalizeBidiText} from './bidi.js';

// Use the direction parser only as a boundary finder. Reject rewrites and
// nested RTL parentheses: cutting a child run there would strand the fence.
const controls=/[\u2066-\u2069]/gu;
const authoredMarkup=/<[A-Za-z!/]|[`$]|https?:\/\/|www\.|\\[([]|\]\(/iu;
export function isolatedMathSpans(text){
 if(typeof text!=='string'||authoredMarkup.test(text))return [];
 const directed=normalizeBidiText(text);
 if(directed.replace(controls,'')!==text)return [];
 const out=[],stack=[];let offset=0;
 for(const char of directed){
  if(char==='\u2069'){
   const entry=stack.pop();
   if(!stack.length&&entry?.ltr&&offset>entry.start)out.push({start:entry.start,end:offset,source:text.slice(entry.start,offset)});
  }else if(/[\u2066-\u2068]/u.test(char))stack.push({ltr:char==='\u2066',start:offset});
  else offset+=char.length;
 }
 return out;
}
