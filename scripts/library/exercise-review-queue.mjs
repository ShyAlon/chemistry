// Advisory source-first extraction. This module cannot approve or emit lesson content.
import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {writePrivateFile} from './private-report.mjs';
const sha=b=>createHash('sha256').update(b).digest('hex');
const hex=/^[a-f0-9]{64}$/;
const exerciseKinds=new Set(['recitation','homework','exam']);
const answerMarker=/פתרון|תשוב(?:ה|ות)|\banswers?\s*:|\bsolutions?\b/i;
const questionMarker=/(?:^\s*(?:(?:שאלה|תרגיל|question|exercise)\s*)?([1-9]\d{0,2})\s*(?:[.):]|$))|(?:\.([1-9]\d{0,2})(?=\s*(?:נתונה|ידוע|כספית)))/i;
const subpart=/^\s*([א-תa-z])\s*[.)]/i;
const ask=/\?|הסבירו|קבעו|חשב(?:ו|\/י)|מצא(?:ו|\/י)|\b(?:calculate|determine|explain|find)\b/i;
const linesOf=b=>b.toString('utf8').replace(/\p{Cf}/gu,'').split(/\r?\n/);
const stable=(x)=>JSON.stringify(x);

export function exerciseReviewQueue({draft,indexBytes,pins,readPage}) {
 if(draft?.stage!=='source-draft-only'||!Array.isArray(draft.pages)||!Array.isArray(draft.inventory))throw Error('Invalid exercise intake index');
 const pinHashes=new Set(pins.map(x=>x.sha256));
 const eligible=new Set(draft.inventory.filter(f=>f.state==='matches-current-manifest'&&exerciseKinds.has(f.kindHint)&&pinHashes.has(f.sha256)).map(f=>f.sha256));
 const items=[],seen=new Set();
 const add=(locator,state,evidence)=>{
  const id=sha(stable(locator));if(seen.has(id))throw Error('Duplicate exercise review locator');seen.add(id);
  items.push({id,locator,state,evidence,question:null,solution:null,figures:[],review:null});
 };
 for(const p of draft.pages){
  if(!eligible.has(p.sourceSha256)||p.medium!=='pdf-page')continue;
  if(!hex.test(p.sourceSha256)||!hex.test(p.textSha256)||!Number.isInteger(p.physicalPage)||p.physicalPage<1||p.physicalPage>1000)throw Error('Invalid exercise source locator');
  const filename=`${p.sourceSha256}-p${String(p.physicalPage).padStart(4,'0')}.txt`;
  if(p.textFile!==filename)throw Error('Invalid retained exercise text path');
  const bytes=readPage(filename);
  if(!Buffer.isBuffer(bytes)||bytes.length>1024*1024||sha(bytes)!==p.textSha256)throw Error('Retained exercise text changed');
  const loc={sourceSha256:p.sourceSha256,physicalPage:p.physicalPage,textSha256:p.textSha256};
  const lines=linesOf(bytes);
  if(lines.some(line=>answerMarker.test(line))){add(loc,'held-possibly-mixed-page',null);continue;}
  const starts=lines.flatMap((line,i)=>{const m=questionMarker.exec(line);return m?[{i,question:m[1]??m[2]}]:[]});
  const leads=starts.flatMap(({i,question},idx)=>{
   const end=starts[idx+1]?.i??lines.length;
   if(!lines.slice(i,end).some(l=>ask.test(l)))return [];
   const parts=lines.slice(i+1,end).flatMap((l,offset)=>{const m=subpart.exec(l);return m?[{label:m[1],line:i+offset+2}]:[]});
   return [{question,lineStart:i+1,lineEnd:end,subpartHints:parts}];
  });
  if(!leads.length){add(loc,bytes.toString('utf8').trim()?'held-layout-review':'held-image-review',null);continue;}
  for(const lead of leads){
   const rawEvidence=lines.slice(lead.lineStart-1,lead.lineEnd).join('\n');
   add({...loc,question:lead.question,lineStart:lead.lineStart},'unapproved-intake',{
    lineStart:lead.lineStart,lineEnd:lead.lineEnd,subpartHints:lead.subpartHints,spanSha256:sha(rawEvidence),rawEvidence
   });
  }
 }
 return {schema:'spectra-exercise-review-queue-v1',course:draft.course,indexSha256:sha(indexBytes),items,
  notice:'Review leads only. Raw evidence is not a question. Independently verify the page, transcribe givens and task, label adaptations, and review the separate solution and any figure. A marker-free page may still contain answers.'};
}

// Invoked only after the maintained importer itself has produced the private retained draft.
export function writeExerciseReviewQueue({dir,pins}) {
 const indexBytes=fs.readFileSync(path.join(dir,'source-draft.json'));
 const q=exerciseReviewQueue({draft:JSON.parse(indexBytes),indexBytes,pins,readPage:name=>{
  const fd=fs.openSync(path.join(dir,name),fs.constants.O_RDONLY|fs.constants.O_NOFOLLOW|fs.constants.O_NONBLOCK);
  try{const st=fs.fstatSync(fd);if(!st.isFile()||st.size>1024*1024)throw Error('Invalid retained exercise text file');const b=Buffer.alloc(st.size);let offset=0;while(offset<b.length){const n=fs.readSync(fd,b,offset,b.length-offset,null);if(!n)throw Error('Retained exercise length changed');offset+=n;}return b;}
  finally{fs.closeSync(fd);}
 }});
 const data=JSON.stringify(q,null,1)+'\n';const file=`exercise-review-queue-v1-${sha(data)}.json`;
 writePrivateFile(path.join(dir,file),data);
 return {course:q.course,file,unapproved:q.items.filter(i=>i.state==='unapproved-intake').length,held:q.items.filter(i=>i.state!=='unapproved-intake').length};
}
