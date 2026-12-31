import {readFile,mkdir,writeFile} from 'node:fs/promises';import {createServer,connect} from 'node:net';import {spawn} from 'node:child_process';
import {emulatorJar,emulatorSha,digest} from './setup-progress-emulator.mjs';
import {runWithRetry} from './lib/emulator-retry.mjs';
const args=process.argv.slice(2);
if(args.length>1||(args.length===1&&args[0]!=='--worksheet-loopback'))throw Error('Unknown Rules test mode');
const suite=args.length?'tests/emulator/worksheet-loopback.mjs':'tests/emulator/progress-rules.mjs';
let bytes;try{bytes=await readFile(process.env.FIRESTORE_EMULATOR_JAR||emulatorJar)}catch{throw Error('Run npm run setup:rules first. Java 11+ is required.');}if(digest(bytes)!==emulatorSha)throw Error('Unreviewed emulator binary; run npm run setup:rules');
const reservation=createServer();await new Promise(r=>reservation.listen(0,'127.0.0.1',r));const port=reservation.address().port;await new Promise(r=>reservation.close(r));
// One attempt: start the emulator, wait for the port, run the suite with its output both
// streamed and captured, and stop the emulator. The captured text is what decides whether a
// failure is the emulator's stream desync and may be retried once.
async function attempt(){
 const child=spawn('java',['-jar',process.env.FIRESTORE_EMULATOR_JAR||emulatorJar.pathname,'--host','127.0.0.1','--port',String(port),'--project_id','demo-chem-progress','--single_project_mode','true','--single_project_mode_error','true','--rules','operations/firestore/progress.rules'],{stdio:['ignore','pipe','pipe']});let output='',failure;child.on('error',e=>failure=e);for(const stream of [child.stdout,child.stderr])stream.on('data',s=>output=(output+s).slice(-40000));
 try{
 let ready=false;for(let i=0;i<150;i++){if(failure)throw failure;if(child.exitCode!==null)throw Error('Emulator stopped: '+output.slice(-3000));ready=await new Promise(r=>{const s=connect(port,'127.0.0.1');s.once('connect',()=>{s.destroy();r(true)});s.once('error',()=>r(false));});if(ready)break;await new Promise(r=>setTimeout(r,100));}if(!ready)throw Error('Loopback emulator did not start');
  const run=spawn(process.execPath,[suite],{stdio:['ignore','pipe','pipe'],env:{...process.env,FIRESTORE_EMULATOR_HOST:`127.0.0.1:${port}`}});let suiteOut='';
  for(const stream of [run.stdout,run.stderr])stream.on('data',s=>{process.stdout.write(s);suiteOut=(suiteOut+s).slice(-40000);});
  const code=await new Promise((r,j)=>{run.on('exit',r);run.on('error',j)});
  return {code,output:output+'\n'+suiteOut};
 }finally{child.kill('SIGTERM');await Promise.race([new Promise(r=>child.once('exit',r)),new Promise(r=>setTimeout(()=>{child.kill('SIGKILL');r()},3000))]);await mkdir('.local-test',{recursive:true});await writeFile('.local-test/emulator.log',output);}
}
const result=await runWithRetry(attempt,{log:message=>console.log(message)});
if(result.code)process.exitCode=result.code;
