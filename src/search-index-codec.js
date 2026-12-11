// Store term IDs instead of repeating each word in every document's frequency
// table. Raw snippet text is kept once; normalized body text is derived on load.
import {normalizeText} from './search-text.js';
export function packSearchIndex(index){
 const terms=[...index.df.keys()],ids=new Map(terms.map((term,i)=>[term,i]));
 return {
  terms,df:terms.map(term=>index.df.get(term)),avg:index.avg,vocab:[...index.vocab],
  docs:index.docs.map(({frequencies,titleTokens,plainBody,...doc})=>({
   ...doc,titleTokens:titleTokens.map(term=>ids.get(term)),
   frequencies:Object.entries(frequencies).flatMap(([term,weight])=>[ids.get(term),weight])
  }))
 };
}
export function unpackSearchIndex(data){
 return {...data,df:new Map(data.terms.map((term,i)=>[term,data.df[i]])),vocab:new Map(data.vocab),
  docs:data.docs.map(doc=>{
   const frequencies=Object.create(null);
   for(let i=0;i<doc.frequencies.length;i+=2)frequencies[data.terms[doc.frequencies[i]]]=doc.frequencies[i+1];
   return {...doc,frequencies,titleTokens:doc.titleTokens.map(id=>data.terms[id]),plainBody:normalizeText(doc.body.join(' '))};
  })
 };
}
