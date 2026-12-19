// Keep the existing revealed mock-exam paragraph and equation boundaries
// available to both the UI and the corpus inventory.
const hebrewRun=/[\u0590-\u05ff]/u;
function splitSmart(text){
 const segs=[];let cur='',depth=0,heMode=null;
 const push=()=>{if(cur!=='')segs.push({he:heMode,s:cur});cur='';};
 for(const ch of String(text)){
  const he=hebrewRun.test(ch)&&depth===0;
  if(heMode===null||he!==heMode){push();heMode=he;}
  if('([{'.includes(ch))depth++;else if(')]}'.includes(ch))depth=Math.max(0,depth-1);
  cur+=ch;
 }
 push();return segs;
}
function topLevelSemicolons(s){
 const out=[];let cur='',depth=0;
 for(const ch of s){
  if('([{'.includes(ch))depth++;else if(')]}'.includes(ch))depth=Math.max(0,depth-1);
  if(ch===';'&&depth===0){out.push(cur);cur='';}else cur+=ch;
 }
 out.push(cur);return out;
}
export function revealedMockBlocks(text){
 const out=[];let prose='',carry='';
 const flush=()=>{const t=prose.trim();prose='';if(t)out.push({text:t});};
 for(const seg of splitSmart(text)){
  if(seg.he){prose+=carry+seg.s;carry='';continue;}
  let math=seg.s,lead='';
  const lm=math.match(/^[\s:;,.\u2013-]*=?[\s]*/);
  if(lm){lead=lm[0];math=math.slice(lead.length);}
  const tm=math.match(/[\s,;]+$/);let tail='';
  if(tm){tail=tm[0];math=math.slice(0,math.length-tail.length);}
  const worked=/[=\u221a\u2211\u222b]/.test(math)||math.trim().length>24;
  if(worked){
   prose+=carry+lead;carry='';flush();
   for(const step of topLevelSemicolons(math)){const st=step.trim();if(st)out.push({text:st,math:true});}
   carry=tail;
  }else{prose+=carry+seg.s;carry='';}
 }
 flush();return out;
}
