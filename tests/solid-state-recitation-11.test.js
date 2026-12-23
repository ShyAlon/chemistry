import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import catalogue from '#catalogue';
const json=path=>JSON.parse(readFileSync(new URL(path,import.meta.url),'utf8'));
const course=catalogue.courses.find(c=>c.id==='solid-state');
const topic=course.topics.find(t=>t.id==='SS13');
const {theory,worked,quiz}=topic.content;
const sheet=json('../src/course-exercises-solid-state.json').sheets.find(s=>s.id==='ta11');
const map=json('../ingest/solid-state/coverage/SS13.json');

test('Recitation 11 maps the 20 physical pages and opens all three distinct worked items',()=>{
 assert.deepEqual(map.pages.map(p=>p.page),Array.from({length:20},(_,i)=>i+1));
 assert.deepEqual(sheet.rows.map(r=>[r.ref,r.links[0]]),[1,2,3].map(i=>['Q'+i,{topic:'SS13',kind:'worked',id:String(i)}]));
 assert.equal(worked.length,3);
 assert.equal(quiz.length,4);
 assert.equal(theory.find(b=>b.id==='SS13-effects').table.rows.length,6);
 assert.deepEqual(worked[1].recitationPrompt.find(p=>p.type==='table').rows.slice(1),[['1234 °C','3.091×10⁻⁵'],['2446 °C','5.26×10⁻³']]);
 assert.equal(worked[2].recitationPrompt.find(p=>p.type==='figure').figure,'ss13-selection');
});
test('all vacancy results recompute from full Kelvin temperatures and the stated constant',()=>{
 const k=8.617e-5;
 const [cold,hot]=[20,1085].map(c=>1.1*Math.exp(-1.03/(k*(c+273.15))));
 const h=k*Math.log(.00526/.00003091)/(1/1507.15-1/2719.15);
 assert.equal(cold.toExponential(2),'2.15e-18');
 assert.equal(hot.toExponential(2),'1.66e-4');
 assert.equal(h.toFixed(2),'1.50');
 const solution=i=>worked[i].recitationSolution.map(b=>b.text).join(' ');
 assert.match(solution(0),/2\.15×10⁻¹⁸.*1\.66×10⁻⁴/);
 assert.match(solution(1),/1\.50 eV/);
 assert.match(solution(2),/נבחר A:.*נבחר C:/);
});
