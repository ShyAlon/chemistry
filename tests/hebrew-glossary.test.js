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
// This original study guide cites the published journal article, not course slides.
// Only the known journal folios get a pass; Hebrew spelling and course references
// continue to be checked throughout those same files.
const nuclearPaperCitationFiles=new Set(['src/paper-nuclear-co2.js','src/PaperNuclearFigures.jsx','src/PaperDiscussion.jsx']);
const perovskiteCitationFiles=new Set(['src/paper-nano-perovskite.js','src/PaperPerovskiteFigures.jsx']);
const check=(text,where)=>{if(!/[\u0590-\u05ff]/.test(text))return;for(const r of rules){
 const file=where.split(':')[0];
 const candidate=r.term!=='slide'?text:nuclearPaperCitationFiles.has(file)?text.replace(/עמ׳ 42[4-9](?!\d)/g,''):perovskiteCitationFiles.has(file)?text.replace(/עמ׳ 60[0-6](?!\d)/g,''):text;
 const m=r.re.exec(candidate);if(m)hits.push(`${where}: [${r.term}] "${m[0]}" (use ${r.preferred}) ...${candidate.slice(Math.max(0,m.index-25),m.index+m[0].length+25).replace(/\n/g,' ')}`);
}};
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

// Source mistakes are corrected quietly: no lesson, exam, enrichment or course string may point out that the course material is wrong.
const callOut=[/בטעות/u,/שגיאת הקלדה/u,/הערת תיקון/u,/הערה על המקור/u,/אבל מוצגים שם/u,/אינו מתאים למסות/u,/אינו עקבי|לא עקבי בחומרי/u,/בחומרי הקורס[^.]{0,60}(כתוב|נכתב|נכתבה|כותבים|מופיע|נקרא)[^.]{0,80}(שגיאה|טעות|לא עקבי|לא מדויק|לא מתיישב|אך בפועל|ובפועל|אבל)/u,/(הכיתוב|המספר|הערך|הטבלה) בחומרי הקורס[^.]{0,80}(אינו|אינה|לא )/u];
test('no lesson string calls out a mistake in the source material',()=>{
 const found=[];
 const scan=(text,where)=>{if(!/[\u0590-\u05ff]/.test(text))return;for(const re of callOut){const m=re.exec(text);if(m)found.push(`${where}: ${text.slice(Math.max(0,m.index-20),m.index+m[0].length+20).replace(/\n/g,' ')}`)}};
 const w=(v,where)=>{if(typeof v==='string')return scan(v,where);if(Array.isArray(v))v.forEach((x,i)=>w(x,where+'/'+i));else if(v&&typeof v==='object')for(const [k,x]of Object.entries(v)){if(skipKeys.has(k))continue;w(x,where+'/'+k)}};
 for(const f of files){const t=fs.readFileSync(root+f,'utf8');if(f.endsWith('.json'))w(JSON.parse(t),f);else t.split('\n').forEach((l,i)=>scan(l,f+':'+(i+1)))}
 assert.deepEqual(found,[],'source-mistake call-outs found:\n'+found.join('\n'));
});
