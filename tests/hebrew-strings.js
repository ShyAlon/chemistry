// Collects every Hebrew-bearing string the app can display: catalogue content, JSON data files and string
// literals / JSX text in source modules. Read-only helper for the bidi tests.
import fs from 'node:fs';import path from 'node:path';
const heb=/[\u0590-\u05ff]/;
export function scanLiterals(src){
 const out=[];let i=0;const n=src.length;
 const readQuoted=(q)=>{let s='';i++;while(i<n&&src[i]!==q&&src[i]!=='\n'){if(src[i]==='\\'){const c=src[i+1];s+=c==='n'?'\n':c==='u'&&/^[0-9a-fA-F]{4}$/.test(src.slice(i+2,i+6))?String.fromCharCode(parseInt(src.slice(i+2,i+6),16)):c;i+=c==='u'?6:2;continue}s+=src[i++]}i++;return s};
 while(i<n){const c=src[i];
  if(c==='/'&&src[i+1]==='/'){while(i<n&&src[i]!=='\n')i++;continue}
  if(c==='/'&&src[i+1]==='*'){i=src.indexOf('*/',i+2);if(i<0)break;i+=2;continue}
  if(c==='"'||c==="'"){out.push(readQuoted(c));continue}
  if(c==='`'){i++;let s='';while(i<n&&src[i]!=='`'){if(src[i]==='\\'){s+=src[i+1];i+=2;continue}
    if(src[i]==='$'&&src[i+1]==='{'){let d=1;i+=2;while(i<n&&d){if(src[i]==='{')d++;else if(src[i]==='}')d--;i++}out.push(s);s='';continue}
    s+=src[i++]}i++;out.push(s);continue}
  i++}
 // JSX text between tags
 for(const m of src.matchAll(/>([^<>{}=;]*[\u0590-\u05ff][^<>{}=;]*)</gu))out.push(m[1]);
 return out;
}
function walkJson(o,out){if(typeof o==='string')out.push(o);else if(Array.isArray(o))o.forEach(x=>walkJson(x,out));else if(o&&typeof o==='object')for(const k in o)walkJson(o[k],out)}
export function collectHebrewStrings(srcDir,catalogue){
 const found=[];const code=/\\[sdw]|\/g[,)]|\$\d|\[\^|\(\?:|\.\*|\.replace\(|\.split\(|=>|\breturn\b|\bcatch\b/;
 const add=(where,s)=>{const t=s.replace(/\s+/g,' ').trim();if(heb.test(t)&&!code.test(t))found.push({where,text:t})};
 const strs=[];walkJson(catalogue,strs);for(const s of strs)add('catalogue',s);
 const walk=d=>{for(const e of fs.readdirSync(d,{withFileTypes:true})){const p=path.join(d,e.name);
  if(e.isDirectory()){if(e.name!=='content'&&e.name!=='test-stubs')walk(p);continue}
  const rel=path.relative(srcDir,p);
  if(/\.json$/.test(e.name)){const a=[];try{walkJson(JSON.parse(fs.readFileSync(p,'utf8')),a)}catch{}for(const s of a)add(rel,s)}
  else if(/\.(js|jsx|mjs)$/.test(e.name))for(const s of scanLiterals(fs.readFileSync(p,'utf8')))add(rel,s)}};
 walk(srcDir);
 return found;
}
