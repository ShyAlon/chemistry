import {spawnSync} from 'node:child_process';
const files=['catalogue','loading','search','ionic-notation','lewis'].map(name=>'tests/'+name+'.test.js');
const result=spawnSync(process.execPath,['--test',...files],{stdio:'inherit'});
if(result.error)throw result.error;
process.exitCode=result.status??1;
