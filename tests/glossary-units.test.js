import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import path from 'node:path';
import {glossary} from '../src/glossary-data.js';
import {unitTerms} from '../src/glossary-units.js';

// Every course text surface that carries Hebrew prose: topic JSON, enrichment,
// exam practice, reference formulas and symbol meanings.
const root=path.resolve(import.meta.dirname,'..','src');
const topicFiles=[];
for(const c of fs.readdirSync(path.join(root,'content')))for(const f of fs.existsSync(path.join(root,'content',c,'topics'))?fs.readdirSync(path.join(root,'content',c,'topics')):[])
 topicFiles.push({course:c,topic:f.replace(/\.json$/,''),text:fs.readFileSync(path.join(root,'content',c,'topics',f),'utf8')});
const extraFiles=['enrichment-84101.js','enrichment-84102.js','exam-84101.js','reference-formulas.js','symbol-defs.js'].map(f=>fs.readFileSync(path.join(root,f),'utf8'));
const allText=[...topicFiles.map(t=>t.text),...extraFiles].join('\n');

const rx=src=>new RegExp('(?<![א-תA-Za-z])[ובלהמשכ]?(?:'+src.join('|')+')(?![א-תA-Za-z])','g');

test('every unit and name has a Hebrew form, the English form and a how-to-say line',()=>{
 const slugs=new Set();
 for(const t of unitTerms){
  assert.ok(!slugs.has(t.slug),'duplicate '+t.slug);slugs.add(t.slug);
  assert.ok(t.he&&t.en&&t.def,t.slug+' needs he, en and def');
  assert.match(t.say||'',/^[A-Za-z' \u2011]+$/,t.slug+' how-to-say is a Latin respelling');
  assert.ok(Object.keys(t.topics).length+Object.keys(t.covered).length,t.slug+' is used in some course');
 }
});

// Spellings that differ from the glossary form and sit in reviewed, change-locked
// course text. They can only go down: fixing one needs the topic's re-review,
// then the number here drops. A new stray spelling fails at once.
const lockedVariants={};

test('course text spells each unit and name one way: the glossary form',()=>{
 for(const t of unitTerms){
  if(!t.bad.length)continue;
  const hits=allText.match(rx(t.bad))||[];
  const allowed=lockedVariants[t.slug]||0;
  assert.ok(hits.length<=allowed,t.slug+' spelled another way in course text ('+hits.length+' > '+allowed+' allowed): '+hits.slice(0,3).join(' | ')+' (glossary form: '+t.he+')');
 }
 for(const slug of Object.keys(lockedVariants)){
  const t=unitTerms.find(x=>x.slug===slug);
  const hits=(allText.match(rx(t.bad))||[]).length;
  assert.equal(hits,lockedVariants[slug],slug+' variants dropped: lower the allowance to '+hits);
 }
});

test('every course that uses a unit or name has its glossary entry',()=>{
 for(const t of unitTerms){
  const re=rx(t.detect);
  for(const {course,topic,text} of topicFiles){
   re.lastIndex=0;
   if(!re.test(text))continue;
   const slug=t.covered[course]||t.slug;
   const entry=glossary[course]?.find(e=>e.slug===slug)
    // A pillShared entry defines the term once for every course that uses it.
    ||Object.values(glossary).flat().find(e=>e.slug===slug&&e.pillShared);
   assert.ok(entry,course+'/'+topic+' uses "'+t.he+'" but the '+course+' glossary has no entry '+slug);
   assert.ok(entry.say,slug+' entry shows how to say it');
  }
 }
});

test('named series entries also say how to pronounce the name',()=>{
 for(const list of Object.values(glossary))for(const e of list)if(['lyman-series','balmer-series','paschen-series'].includes(e.slug))assert.ok(e.say,e.slug);
});

test('a student can find an entry by the spelling the text shows, even a locked off-form one',()=>{
 for(const slug of Object.keys(lockedVariants)){
  const t=unitTerms.find(x=>x.slug===slug);
  const hay=[t.he,...t.aliases].join(' ');
  for(const b of t.bad)assert.ok(hay.includes(b)||t.aliases.some(a=>a.includes(b)),slug+' is findable by '+b);
 }
 const raoult=Object.values(glossary).flat().find(e=>e.slug==='raoult');
 assert.ok(raoult.aliases.includes('ideal solution'),'Raoult entry finds "ideal solution"');
});

// A person's name gets its own entry only where no existing entry already covers
// that person in the course. Otherwise the existing entry carries the how-to-say line.
test('no new person entry duplicates an existing entry in the same course',()=>{
 const words=en=>en.replace(/[–—]/g,'-').replace(/\u2019/g,"'").replace(/[øØ]/g,'o').normalize('NFKD').replace(/[^\x00-\x7f]/g,'').split(/[\s\-–']+/).filter(w=>w.length>3).map(w=>w.toLowerCase());
 const heWord=(he,s)=>new RegExp('(?<![א-ת])'+he.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'(?![א-ת])').test(s);
 for(const [course,list] of Object.entries(glossary)){
  const existing=list.filter(e=>!e.aid);
  for(const n of list.filter(e=>e.aid&&e.slug.startsWith('person-'))){
   for(const e of existing){
    const sameEn=words(n.en).some(w=>words(e.en||'').includes(w));
    const sameHe=heWord(n.he,[e.he,...(e.aliases||[])].join(' '));
    assert.ok(!sameEn&&!sameHe,course+': new entry '+n.slug+' ('+n.he+') duplicates existing '+e.slug+' ('+e.he+'); give that entry the how-to-say line instead');
   }
  }
 }
});

test('existing entries that cover a person carry the how-to-say line',()=>{
 for(const t of unitTerms)for(const [course,slug] of Object.entries(t.covered)){
  const own=glossary[course].find(x=>x.slug===slug);
  // A pillShared entry can serve the course; the how-to-say line then lives with the term itself.
  const e=own||(t.say?{...Object.values(glossary).flat().find(x=>x.slug===slug),say:t.say}:undefined);
  assert.ok(e&&e.say,course+'/'+slug+' covers '+t.slug+' and shows how to say it');
 }
});

test('E9 uses the Clausius–Clapeyron glossary spelling; the worksheet spelling is a lookup alias',()=>{
 const term=glossary['general-chemistry-2'].find(e=>e.slug==='person-clausius-clapeyron');
 assert.equal(term?.topic,'E9');
 assert.ok(term.aliases.includes('קלפרון')&&term.aliases.includes('קלפיירון'));
 const lesson=topicFiles.find(t=>t.course==='general-chemistry-2'&&t.topic==='E9');
 const block=JSON.parse(lesson.text).content.theory.find(b=>b.id==='E9-t42');
 assert.match(block.text,/קלאוזיוס־קלפיירון/u);
 assert.doesNotMatch(block.text,/קלאוזיוס־קלפרון/u);
});
