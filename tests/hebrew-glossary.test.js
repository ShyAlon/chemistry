import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
// Scans every string under src for the banned Hebrew variants in docs/hebrew-glossary.json and fails with the place.
const root=new URL('../',import.meta.url).pathname;
const glossary=JSON.parse(fs.readFileSync(root+'docs/hebrew-glossary.json','utf8'));
const skipKeys=new Set(Object.keys(glossary.skipKeys||{}));
const exempt=new Set(Object.keys(glossary.exemptFiles));
const files=fs.readdirSync(root+'src',{recursive:true}).map(f=>'src/'+f).filter(f=>/\.(json|js|jsx)$/.test(f)&&!exempt.has(f)&&!f.endsWith('.tmp.js'));
const rules=glossary.terms.flatMap(t=>t.banned.map(b=>({term:t.id,preferred:t.preferred,re:new RegExp(b.pattern,'u'),note:b.note||''})));
const hits=[];
const check=(text,where)=>{if(!/[\u0590-\u05ff]/.test(text))return;for(const r of rules){const m=r.re.exec(text);if(m)hits.push(`${where}: [${r.term}] "${m[0]}" (use ${r.preferred}) ...${text.slice(Math.max(0,m.index-25),m.index+m[0].length+25).replace(/\n/g,' ')}`)}};
const walk=(v,where)=>{if(typeof v==='string')return check(v,where);if(Array.isArray(v))v.forEach((x,i)=>walk(x,where+'/'+i));else if(v&&typeof v==='object')for(const [k,x]of Object.entries(v)){if(skipKeys.has(k))continue;walk(x,where+'/'+k)}};
test('no banned Hebrew variant appears in any content or source string',()=>{
 for(const f of files){
  const text=fs.readFileSync(root+f,'utf8');
  if(f.endsWith('.json')){walk(JSON.parse(text),f);continue}
  // code files: scan each line, so the report names the line
  text.split('\n').forEach((line,i)=>check(line,f+':'+(i+1)));
 }
 assert.deepEqual(hits,[],'banned Hebrew variants found:\n'+hits.join('\n'));
});
test('every glossary term has a preferred wording, a source and valid patterns',()=>{
 for(const t of glossary.terms){assert.ok(t.preferred&&t.source&&t.banned.length,t.id);for(const b of t.banned)assert.doesNotThrow(()=>new RegExp(b.pattern,'u'),t.id)}
 assert.ok(glossary.pillRules.rules.length>=5);
});
