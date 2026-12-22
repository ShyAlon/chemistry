import test from 'node:test';
import assert from 'node:assert/strict';
import catalogue from '#catalogue';
import {checkAll} from '../scripts/check-coverage.mjs';
const topic=id=>catalogue.courses.find(c=>c.id==='84102').topics.find(t=>t.id===id);
test('P9 and P10 have exact deck traces and no unassigned theory blocks',()=>{
 const rows=checkAll().filter(r=>r.course==='84102'&&['P9','P10'].includes(r.topic));
 assert.equal(rows.length,2);
 for(const row of rows){assert.match(row.status,/^audited-/);assert.deepEqual(row.errors,[]);assert.deepEqual(row.unmapped,[]);}
});
test('P9 lays out Group 1 first energies and the oxygen trace without inferring plot data',()=>{
 const get=id=>topic('P9').content.theory.find(x=>x.id===id);
 assert.deepEqual(get('P9-t32').table.rows,[['Li','2s¹','5.39'],['Na','3s¹','5.14'],['K','4s¹','4.34'],['Rb','5s¹','4.18'],['Cs','6s¹','3.89']]);
 assert.deepEqual(get('P9-t34').table.rows,[['1–4','2p','ערכיות'],['5–6','2s','ערכיות'],['7–8','1s','ליבה']]);
 const trace=topic('P9').content.worked[5];assert.match(trace.content[1],/O⁵⁺.*O⁶⁺/u);
});
test('P10 keeps the schematic assumptions and the existing scored options',()=>{
 const p=topic('P10').content; const q=p.quiz.find(q=>q.id===5);
 assert.deepEqual(q.options,['אלקטרוני 2p מהירים יותר','יש יותר אלקטרונים ב-2p','2p קרוב יותר לגרעין','הפיק של 2s מנוון']);
 assert.equal(q.correct,1);assert.equal(q.type,'mcq');assert.match(q.prompt,/סכמטי/u);assert.match(q.answer,/נמדד/u);
 assert.match(p.worked[1].content[1],/Al, Si, P, S, Cl, Ar/u);assert.match(p.worked[1].content[0],/אטום ניטרלי במצב היסוד/u);
 assert.match(p.worked[5].content[1],/870 eV.*48 eV.*22 eV.*2:2:6/u);
});

test('P10 separates ordered LTR rows from Hebrew prose and isolates each Si choice',()=>{
 const w=topic('P10').content.worked;
 const rows=blocks=>blocks.filter(x=>x.type==='formula').map(x=>x.text);
 assert.deepEqual(rows(w[1].recitationSolution),['1s, 2s, 2p, 3s, 3p','Al, Si, P, S, Cl, Ar']);
 assert.deepEqual(rows(w[5].recitationPrompt),['384, 1206, 1232 eV']);
 assert.deepEqual(rows(w[5].recitationSolution),['1254−384=870 eV','1254−1206=48 eV','1254−1232=22 eV']);
 assert.deepEqual(w[3].recitationPrompt.slice(1).map(x=>x.text.match(/^אפשרות (\d):/u)?.[1]),['1','2','3']);
 assert.match(w[3].content[1],/^אפשרות 2\./u);
});
