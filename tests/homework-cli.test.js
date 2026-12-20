import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdir,mkdtemp,readFile,stat,rm,writeFile} from 'node:fs/promises';
import {spawnSync} from 'node:child_process';
import {join,resolve} from 'node:path';
import {tmpdir} from 'node:os';
const cmd=resolve('scripts/homework-draft.mjs');
test('private homework bridge prepares locally, requires opt-in, and separates Copilot account environment',async()=>{
 const dir=await mkdtemp(join(tmpdir(),'hw-cli-test-'));try{
  const src=join(dir,'source.txt'),prompt=join(dir,'prompt.txt'),out=join(dir,'draft.json');await writeFile(src,'Synthetic isolated test input.');
  const invoke=(mode,output,extra=[],env=process.env)=>spawnSync(process.execPath,[cmd,mode,'--input',src,'--course','84102','--title','Synthetic-only','--id','sample-1','--out',output,...extra],{env,cwd:process.cwd(),encoding:'utf8',timeout:10000});
  const prepared=invoke('prepare',prompt);assert.equal(prepared.status,0,prepared.stderr);assert.equal((await stat(prompt)).mode&0o777,0o600);const preparedText=await readFile(prompt,'utf8');assert.match(preparedText,/Synthetic isolated test input/);for(const label of ['ORBITAL COUNT CHECK','ORBITAL ORDER CHECK','ORBITAL AXIS CHECK','EVIDENCE AND CAVEATS CHECK'])assert.ok(preparedText.indexOf(label)>=0&&preparedText.indexOf(label)<preparedText.indexOf('SOURCE_TEXT (JSON string)'));
  assert.notEqual(invoke('prepare',prompt).status,0);assert.notEqual(invoke('prepare',resolve('blocked-homework-test.txt')).status,0);
  assert.match(invoke('github',out).stderr,/--send-to-github-copilot/);
  const fake=join(dir,'copilot');await writeFile(fake,`#!${process.execPath}
const fs=require('node:fs');
if(process.argv.includes('--version')){console.log('GitHub Copilot CLI 1.0.129.');process.exit(0);}
const input=fs.readFileSync(0,'utf8'),args=process.argv.slice(2);
if(!args.includes('--disable-builtin-mcps')||!args.includes('--sync-session=off')||!args.includes('--no-ask-user')||!args.includes('--available-tools=ask_user')||args.some(a=>a==='-p'||a==='--prompt'||a.startsWith('--prompt='))||!args.includes('--trust-folder')||args.join(' ').includes('Synthetic isolated test input')||!input.includes('Synthetic isolated test input')||process.env.GH_TOKEN||process.env.GITHUB_TOKEN||process.env.COPILOT_GITHUB_TOKEN)process.exit(5);
console.log(JSON.stringify({version:1,id:'sample-1',course:'84102',title:'Synthetic-only',provider:'github-copilot',questions:[{id:'q-1',title:'Fixture',prompt:'Fixture',steps:[{label:'Fixture',text:'Fixture'}],answer:'Fixture',check:'Fixture',uncertainties:[]}]}));
`,{mode:0o700});
  const env={...process.env,HOME:dir,PATH:dir+':'+process.env.PATH,GH_TOKEN:'not-real-test-only',GITHUB_TOKEN:'not-real-test-only',COPILOT_GITHUB_TOKEN:'not-real-test-only'};
  const profile=join(dir,'.spectra-copilot');await mkdir(profile);await writeFile(join(profile,'mcp-config.json'),'{}');assert.match(invoke('github',out,['--send-to-github-copilot'],env).stderr,/extra configuration/);await rm(join(profile,'mcp-config.json'));
  const generated=invoke('github',out,['--send-to-github-copilot'],env);assert.equal(generated.status,0,generated.stderr);assert.equal(JSON.parse(await readFile(out,'utf8')).provider,'github-copilot');assert.equal((await stat(out)).mode&0o777,0o600);
 }finally{await rm(dir,{recursive:true,force:true});}
});
