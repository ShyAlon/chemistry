import {parseHomework} from '../../src/homework/contract.js';
import {admitWorksheetAttempt} from './admission.mjs';

// No adapter for a real provider, local account, network, filesystem or child
// process exists in this entry point. The input, evidence and reply are synthetic.
const fixture={version:1,id:'synthetic-mac-draft',course:'84102',title:'Synthetic worksheet',provider:'manual',questions:[
 {id:'q1',title:'Synthetic exercise',prompt:'Add 2 and 3.',steps:[{label:'Add',text:'Combine the two quantities.',math:'2 + 3 = 5'}],answer:'5',check:'Subtract 2 to get 3.',uncertainties:[]},
]};
export const fakeScenarios=Object.freeze([
 'ready','signed-out','wrong-account','wrong-payer','wrong-model','unknown-quota','stale-quota','exhausted','insufficient',
 'no-consent','expired-consent','overage-enabled','soft-cap','cap-above-approval','invalid-input','invalid-draft','mismatched-draft','provider-exhausted','provider-error','ambiguous','interrupted',
]);
const startAt=1_800_000_000_000;
const secretlessEvidence={provider:'github-copilot',signedIn:true,accountId:'fixture-account',payerId:'fixture-payer',modelId:'fixture-model',
 quotaKind:'included-authoritative',acquired:true,includedRemainingMilliCredits:5000,paidOverageBlocked:true,capKind:'hard',hardCapMilliCredits:1000};
const transitionTable={queued:['claimed'],claimed:['processing','failed'],processing:['validating','failed'],validating:['ready','failed']};

export function createFakeWorksheetMac({scenario='ready'}={}){
 if(!fakeScenarios.includes(scenario))throw Error('unknown-fake-scenario');
 let at=startAt,active=false,providerCalls=0,attemptCommitted=false,draft=null;
 const job={id:'synthetic-mac-draft',ownerId:'synthetic-owner',course:'84102',expiresAt:at+60_000,phase:'queued'};
 const events=[{sequence:1,phase:'queued',at,reason:null}];
 const transition=(phase,reason=null)=>{
  if(!transitionTable[job.phase]?.includes(phase))throw Error('invalid-fake-transition');
  job.phase=phase;events.push({sequence:events.length+1,phase,at:++at,reason});
 };
 const summary=()=>({mode:'synthetic-only',phase:job.phase,reason:events.at(-1).reason,providerCalls,attemptCommitted,draftReady:draft!==null,
  events:events.map(event=>({...event}))});
 const consent={jobId:job.id,ownerId:job.ownerId,accountId:'fixture-account',payerId:'fixture-payer',modelId:'fixture-model',
  expiresAt:scenario==='expired-consent'?at:at+45_000,maxMilliCredits:1000,allowPaidOverage:false};
 const evidence={...secretlessEvidence,observedAt:at,...({
  'signed-out':{signedIn:false},'wrong-account':{accountId:'other-fixture-account'},'wrong-payer':{payerId:'other-fixture-payer'},
  'wrong-model':{modelId:'other-fixture-model'},'unknown-quota':{acquired:false,includedRemainingMilliCredits:null},
  'stale-quota':{observedAt:at-31_000},exhausted:{includedRemainingMilliCredits:0},insufficient:{includedRemainingMilliCredits:999},
  'overage-enabled':{paidOverageBlocked:false},'soft-cap':{capKind:'soft'},'cap-above-approval':{hardCapMilliCredits:1001},
 })[scenario]};
 const previewAdmission=()=>admitWorksheetAttempt({job:{...job,phase:'claimed'},consent:scenario==='no-consent'?null:consent,evidence,now:at});
 const generate=async ({maxMilliCredits})=>{
  if(!attemptCommitted||job.phase!=='processing'||maxMilliCredits!==1000||providerCalls)throw Error('unexpected-fake-provider-call');
  providerCalls++;
  if(scenario==='ambiguous')throw Error('unreported-provider-outcome');
  if(scenario==='provider-exhausted')return {kind:'refused-credit'};
  if(scenario==='provider-error')return {kind:'refused-unavailable'};
  return {kind:'draft',packet:scenario==='invalid-draft'?'{"questions":[]}' : JSON.stringify(scenario==='mismatched-draft'?{...fixture,id:'wrong-synthetic-job'}:fixture)};
 };
 async function run(){
  // Compare-and-set is only an in-process stand-in. No persisted or cross-device
  // guarantee is implied; production would need the durable Firestore transition.
  if(active||job.phase!=='queued')return summary();
  active=true;
  try{
   transition('claimed');
   if(scenario==='invalid-input'){transition('failed','invalid-input');return summary();}
   const gate=previewAdmission();
   if(!gate.allowed){transition('failed',gate.reason);return summary();}
   transition('processing');attemptCommitted=true;
   // A stopped run can leave a marker with no proof of the external outcome.
   if(scenario==='interrupted')return summary();
   let answer;
   try{answer=await generate(gate);}
   catch{transition('failed','provider-ambiguous');return summary();}
   if(answer?.kind!=='draft'){
    transition('failed',answer?.kind==='refused-credit'?'credit-exhausted':answer?.kind==='refused-unavailable'?'provider-error':'provider-ambiguous');
    return summary();
   }
   transition('validating');
   try{
    const result=parseHomework(answer.packet,job.course);
    if(result.id!==job.id||result.provider!=='manual'||result.title!==fixture.title)throw Error('unexpected fixture binding');
    draft=result;
   }catch{transition('failed','validation-failed');return summary();}
   transition('ready');return summary();
  }finally{active=false;}
 }
 return Object.freeze({run,summary,previewAdmission,readDraft:()=>job.phase==='ready'?structuredClone(draft):null});
}
