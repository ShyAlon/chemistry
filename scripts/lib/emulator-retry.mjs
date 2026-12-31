// The Firestore emulator occasionally desyncs a Listen stream and reports a frame far
// larger than any document the suite writes ("RESOURCE_EXHAUSTED: Received message larger
// than max", seen at 277 MB and 3.6 GB against a 17 MB limit). Nothing in the rules test
// produces that data, so it is a transport fault, not a rules failure. A real assertion
// failure never carries that code, which is what makes a bounded retry safe: only this
// signature is retried, once, and only on the first attempt.
export const DESYNC=/RESOURCE_EXHAUSTED: Received message larger than max/u;
export function shouldRetryRulesRun({code,output,attempt,maxAttempts=2}={}){
 if(code===0||typeof code!=='number')return false;
 if(!Number.isInteger(attempt)||attempt<1||attempt>=maxAttempts)return false;
 return DESYNC.test(String(output??''));
}

// Runs the suite, and runs it once more only when the emulator dropped its stream.
// `runAttempt` is injected so the loop itself can be tested without a real emulator.
export async function runWithRetry(runAttempt,{maxAttempts=2,log=()=>{}}={}){
 let result=await runAttempt(1);
 if(shouldRetryRulesRun({code:result.code,output:result.output,attempt:1,maxAttempts})){
  log('[rules] the emulator dropped its stream (RESOURCE_EXHAUSTED); restarting it and running the suite once more');
  result=await runAttempt(2);
 }
 return result;
}
