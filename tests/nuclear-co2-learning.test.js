import test from 'node:test';
import assert from 'node:assert/strict';
import {nuclearCo2Paper as paper} from '../src/paper-nuclear-co2.js';
import {coProduction,FARADAY} from '../src/nuclear-co2-learning.js';
import {paperGlossary,paperTermMatches} from '../src/paper-glossary.js';
import catalogue from '#catalogue';
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-10,`${a} != ${b}`);
test('CO charge calculations preserve electron stoichiometry, units and competing-current distinction',()=>{
 near(FARADAY,96485);
 const m=coProduction(1,80,600);near(m.charge,600);near(m.partialCurrent,.8);near(m.coMmol,480/192970*1000);
 near(coProduction(2,100,96485).coMmol,1000); // two F produce one mole of CO
 near(coProduction(1,0).coMmol,0);near(coProduction(0,80).coMmol,0);
 assert.ok(coProduction(.9,90).coMmol>coProduction(1.1,70).coMmol);
 for(const inputs of [[-1,80],[1,101],[1,-1],[NaN,80],[1,80,-1],[1,Infinity]])assert.throws(()=>coProduction(...inputs),RangeError);
});
test('net and carbonate balances conserve atoms and charge while describing different chemistry',()=>{
 // [C,H,O,charge] vectors independently encode the displayed equations.
 const CO2=[1,0,2,0],water=[0,2,1,0],electron=[0,0,0,-1],CO=[1,0,1,0],OH=[0,1,1,-1],carbonate=[1,0,3,-2],oxygen=[0,0,2,0];
 const sum=(...rows)=>rows[0].map((_,i)=>rows.reduce((n,row)=>n+row[i],0));
 assert.deepEqual(sum(CO2,water,electron,electron),sum(CO,OH,OH));
 assert.deepEqual(sum(CO2,OH,OH),sum(carbonate,water));
 assert.deepEqual(sum(CO2,CO2),sum(CO,CO,oxygen));
});
test('first-year glossary includes accessible concepts and English abbreviations without leaking papers',()=>{
 const {entries}=paperGlossary(paper);assert.ok(entries.length>=34);
 for(const text of ['חיזור','אנודה','קתודה','FE','AEM','GDE','GC','רדיוליזה','פרוטונציה','קבוע פאראדיי'])assert.equal(paperTermMatches(text,paper).length,1,text);
 assert.equal(paperTermMatches('radical anion',paper).length,1);
 assert.ok(paper.terms.every(t=>t.definition.length>130));
 assert.match(paper.terms.find(t=>t.term==='יעילות פאראדית').definition,/אנרגיה/);
 assert.match(paper.terms.find(t=>t.term==='אוקסלט').definition,/שני אטומי פחמן/);
});
test('all six published figures have panel/axis guidance and are linked beside their discussion',()=>{
 const ids=Array.from({length:6},(_,i)=>'figure-'+(i+1));assert.deepEqual(paper.figureReferences.map(f=>f.id),ids);
 for(const [i,f] of paper.figureReferences.entries()){
  assert.equal(f.source,`https://pubs.rsc.org/en/content/articlehtml/2025/se/d4se00484a#f${i+1}`);
  assert.ok(f.guide.length>180);assert.ok(f.locator&&f.description);assert.equal('path' in f,false);
 }
 assert.deepEqual([...new Set(paper.sections.flatMap(s=>s.sourceFigures||[]))].sort(),ids);
 for(const s of [...paper.sections,...paper.figures])for(const id of s.sourceFigures||[])assert.ok(ids.includes(id));
 for(const s of paper.sections)for(const link of s.links||[]){const [,course,id]=link.href.slice(1).split('/');assert.ok(catalogue.courses.find(c=>c.id===course)?.topics.some(t=>t.id===id),link.href)}
 const prose=JSON.stringify(paper);for(const phrase of ['היא אינה חוט','חומצה–בסיס','מקור המתח','אינה יעילות אנרגטית','200 שעות','אינו מזהה לבדו'])assert.ok(prose.includes(phrase),phrase);
});
