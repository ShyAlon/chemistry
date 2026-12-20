// Run from the existing browser gate, without changing shared build/review configuration.
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {spawnSync} from 'node:child_process';

const out=await mkdtemp(path.join(tmpdir(),'spectra-isolated-worksheet-'));
function run(script,args,env){
 const result=spawnSync(process.execPath,[script,...args],{stdio:'inherit',env});
 if(result.error)throw result.error;
 if(result.status!==0)throw Error(`Isolated worksheet check failed: ${script} (${result.status??result.signal})`);
}
try{
 run('node_modules/vite/bin/vite.js',['build','--config','scripts/worksheet-test.vite.mjs','--outDir',out],{...process.env,BROWSER_TEST_STUB:'1',SPECTRA_PRIVATE_HOMEWORK:'1'});
 const env={...process.env,DIST_DIR:out};
 delete env.WORKSHEET_EXPECT_DISABLED;
 run('scripts/test-worksheet-preview.mjs',[],env);
}finally{
 await rm(out,{recursive:true,force:true,maxRetries:4,retryDelay:200});
}
