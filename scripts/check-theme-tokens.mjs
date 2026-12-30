// Colour literals live in one place: src/theme/tokens.css.
// Every other stylesheet refers to a role. This check fails on a new literal and on
// a stale allowlist entry, so the debt list can only shrink. --write regenerates it.
import {readFile,writeFile} from 'node:fs/promises';
import {readdirSync} from 'node:fs';
import {join,relative} from 'node:path';

const ALLOW='config/theme-colour-allowlist.json';
const TOKENS='src/theme/tokens.css';
const LITERAL=/#[0-9a-fA-F]{3,8}\b|\brgba?\([^)]*\)|\bhsla?\([^)]*\)/g;

const cssFiles=dir=>readdirSync(dir,{withFileTypes:true}).flatMap(e=>e.isDirectory()?cssFiles(join(dir,e.name)):e.name.endsWith('.css')?[join(dir,e.name)]:[]);
const scan=async file=>{
 const text=await readFile(file,'utf8');
 const clean=text.replace(/\/\*[\s\S]*?\*\//g,'');
 return (clean.match(LITERAL)||[]).map(x=>x.replace(/\s+/g,'').toLowerCase());
};

const files=cssFiles('src').filter(f=>f.replace(/\\/g,'/')!==TOKENS);
const actual={};
for(const f of files){
 const found=await scan(f);
 if(found.length)actual[relative('.',f).replace(/\\/g,'/')]=found;
}
if(process.argv.includes('--write')){
 const sorted=Object.fromEntries(Object.keys(actual).sort().map(k=>[k,actual[k].sort()]));
 await writeFile(ALLOW,JSON.stringify(sorted,null,1)+'\n');
 const total=Object.values(sorted).reduce((n,a)=>n+a.length,0);
 console.log(`Wrote ${ALLOW}: ${total} literals in ${Object.keys(sorted).length} files.`);
 process.exit(0);
}
const allowed=JSON.parse(await readFile(ALLOW,'utf8'));
const problems=[];
for(const [file,found] of Object.entries(actual)){
 const allow=(allowed[file]||[]).slice();
 const counts=new Map();
 for(const lit of found)counts.set(lit,(counts.get(lit)||0)+1);
 for(const [lit,n] of counts){
  const have=allow.filter(x=>x===lit).length;
  if(n>have)problems.push(`${file}: ${n-have} new colour literal(s) ${lit}`);
 }
 for(const lit of allow){
  if(!counts.has(lit))problems.push(`${file}: allowlist entry ${lit} no longer in the file (remove it)`);
 }
}
for(const file of Object.keys(allowed))if(!actual[file])problems.push(`${file}: allowlisted but no longer has literals (remove the entry)`);
const total=Object.values(actual).reduce((n,a)=>n+a.length,0);
if(problems.length){
 console.error('Colour literals outside '+TOKENS+':');
 for(const p of problems.slice(0,40))console.error('  '+p);
 if(problems.length>40)console.error(`  ... ${problems.length-40} more`);
 console.error(`\n${total} literals remain in ${Object.keys(actual).length} files. Use a role from ${TOKENS} instead.`);
 process.exit(1);
}
console.log(`PASS no new colour literals; ${total} remain in ${Object.keys(actual).length} files (allowlist may only shrink).`);
