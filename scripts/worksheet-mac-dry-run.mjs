import {createFakeWorksheetMac,fakeScenarios} from '../operations/worksheet-mac/fake-runner.mjs';
const args=process.argv.slice(2);
if(args.length===1&&args[0]==='--help'){
 console.log('Synthetic only: node scripts/worksheet-mac-dry-run.mjs [--scenario SCENARIO]');
 console.log(fakeScenarios.join(', '));
}else if(args.length===0||(args.length===2&&args[0]==='--scenario'&&fakeScenarios.includes(args[1]))){
 const result=await createFakeWorksheetMac({scenario:args[1]??'ready'}).run();
 console.log(JSON.stringify(result));
}else{
 console.error('Only synthetic scenarios are supported. Run with --help.');
 process.exitCode=2;
}
