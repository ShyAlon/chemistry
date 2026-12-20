// Hermetic visual prototype. No provider, worksheet service, Firestore or network dependencies.
export const stages=Object.freeze(['uploading','processing','validating','done']);
export const scenarios=Object.freeze(['connected','disconnected','credits-before','credits-during','credit-unknown','reuse','private-only','validation-failure']);
export const idle=Object.freeze({phase:'idle',events:[]});
const auto={uploading:'loaded',lookup:'checked',generating:'generated',validating:'validated'};
export const nextDemoEvent=phase=>auto[phase]??null;
export function nextPhase(phase,event,scenario){
 switch(`${phase}:${event}`){
  case 'idle:start':return 'uploading';
  case 'uploading:loaded':return 'lookup';
  case 'lookup:checked':{
   if(scenario==='reuse')return 'validating';
   if(scenario==='credits-before')return 'credits-before';
   if(scenario==='credit-unknown')return 'credit-unknown';
   return 'offer';
  }
  case 'offer:generate':return scenario==='disconnected'?null:'generating';
  case 'generating:generated':return scenario==='credits-during'?'credits-during':'validating';
  case 'validating:validated':return scenario==='validation-failure'?'validation-failure':'done';
  default:return null;
 }
}
const sampleSolution=Object.freeze({
 steps:Object.freeze([Object.freeze({label:'מחברים את הכמויות',text:'מתחילים עם שלושה כדורים ומוסיפים שניים.',math:'3 + 2 = 5'})]),
 answer:'יש חמישה כדורים בקופסה.',check:'אם מוציאים את שני הכדורים שנוספו, נשארים שלושה.',uncertainties:Object.freeze([]),
});
const prompt='בקופסה יש 3 כדורים. הוסיפו 2. כמה כדורים יש עכשיו?';
const fixtures=Object.freeze({
 share:Object.freeze({revisionId:'r-6b4d2c17a0fe85e36f11b792',mode:'share',prompt,solution:sampleSolution,projection:sampleSolution}),
 private:Object.freeze({revisionId:'r-115d66ec4cbba59a7d332132',mode:'private',prompt,solution:sampleSolution,projection:null}),
 reuse:Object.freeze({revisionId:'r-72b415cad610eb32fc560e46',mode:'reuse',prompt,solution:sampleSolution,projection:null}),
});
export function demoDraft(scenario){return scenario==='connected'?fixtures.share:scenario==='private-only'?fixtures.private:scenario==='reuse'?fixtures.reuse:null;}
export function demoReviewStatus(state){
 const review=state.events.find(e=>e.event==='review-demo');
 const save=state.events.find(e=>e.event==='save-demo');
 const withdrawal=state.events.find(e=>e.event==='withdraw-demo');
 return {review,save,withdrawal};
}
const reviewEvents=new Set(['review-demo','save-demo','withdraw-demo']);
export function appendDemo(state,event,at,revisionId){
 if(!scenarios.includes(state.scenario)||!Number.isSafeInteger(at)||at<0||at>8640000000000000||at<(state.events.at(-1)?.at??0))return state;
 if(reviewEvents.has(event)){
  const draft=demoDraft(state.scenario),{review,save,withdrawal}=demoReviewStatus(state);
  if(!draft||revisionId!==draft.revisionId||!['done','saved'].includes(state.phase))return state;
  if(event==='review-demo'?review:event==='save-demo'?(!review||save):(!review||withdrawal||draft.mode!=='share'))return state;
  const phase=event==='save-demo'?'saved':state.phase;
  return {...state,phase,events:[...state.events,{event,phase,at,revisionId}]};
 }
 const phase=nextPhase(state.phase,event,state.scenario);
 return phase?{...state,phase,events:[...state.events,{event,phase,at}]}:state;
}
export function readDemo(record){
 if(!record||!scenarios.includes(record.scenario)||!Array.isArray(record.events)||record.events.length>9)return idle;
 let state={...idle,scenario:record.scenario};
 for(const e of record.events){const next=e&&appendDemo(state,e.event,e.at,e.revisionId);if(!next||next===state)return idle;state=next;}
 return state.events.length?state:idle;
}
export function demoTrail(state){
 const entries=Object.fromEntries(stages.map(id=>[id,{id,status:'pending'}]));
 for(const {phase,at,event} of state.events){
  if(reviewEvents.has(event))continue;
  const start={uploading:'uploading',lookup:'processing',validating:'validating',done:'done'}[phase];
  if(start){
   const prev=entries[stages[stages.indexOf(start)-1]];
   if(prev)Object.assign(prev,{status:'complete',end:at});
   Object.assign(entries[start],start==='done'?{status:'complete',start:at}:{status:'current',start:at});
  }
  if(phase==='credits-before'||phase==='credits-during'||phase==='credit-unknown')Object.assign(entries.processing,{status:'paused',end:at});
  if(phase==='validation-failure')Object.assign(entries.validating,{status:'failed',end:at});
 }
 return Object.values(entries);
}
// Built in solely for the fake UI. The picker accepts only identical bytes, never real coursework.
const pdfObjects=[
 '<< /Type /Catalog /Pages 2 0 R >>',
 '<< /Type /Pages /Count 1 /Kids [3 0 R] >>',
 '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 300 150] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>',
 '<< /Length 52 >>\nstream\nBT /F1 14 Tf 15 95 Td (Synthetic demo: 3 + 2) Tj ET\nendstream',
 '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
];
const demoPdf=(()=>{let body='%PDF-1.4\n';const offsets=pdfObjects.map((value,i)=>{const offset=body.length;body+=`${i+1} 0 obj\n${value}\nendobj\n`;return offset;});const xref=body.length;return body+`xref\n0 6\n0000000000 65535 f \n${offsets.map(offset=>`${String(offset).padStart(10,'0')} 00000 n \n`).join('')}trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`;})();
export const demoPdfBytes=()=>new TextEncoder().encode(demoPdf);
export async function acceptsDemoFile(file){
 const expected=demoPdfBytes();if(!file||file.size!==expected.length)return false;
 const bytes=new Uint8Array(await file.arrayBuffer());return bytes.length===expected.length&&bytes.every((x,i)=>x===expected[i]);
}
