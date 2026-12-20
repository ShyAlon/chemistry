// Hermetic visual prototype. No provider, worksheet service, Firestore or network dependencies.
export const stages=Object.freeze(['uploading','processing','validating','done']);
export const scenarios=Object.freeze(['connected','disconnected','credits-before','credits-during','credit-unknown','reuse','validation-failure']);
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
  case 'done:save-demo':return 'saved';
  default:return null;
 }
}
export function appendDemo(state,event,at){
 const phase=nextPhase(state.phase,event,state.scenario);
 if(!phase||!scenarios.includes(state.scenario)||!Number.isSafeInteger(at)||at<0||at>8640000000000000||at<(state.events.at(-1)?.at??0))return state;
 return {...state,phase,events:[...state.events,{event,phase,at}]};
}
export function readDemo(record){
 if(!record||!scenarios.includes(record.scenario)||!Array.isArray(record.events)||record.events.length>8)return idle;
 let state={...idle,scenario:record.scenario};
 for(const e of record.events){const next=e&&appendDemo(state,e.event,e.at);if(!next||next===state)return idle;state=next;}
 return state.events.length?state:idle;
}
export function demoTrail(state){
 const entries=Object.fromEntries(stages.map(id=>[id,{id,status:'pending'}]));
 for(const {phase,at} of state.events){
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
