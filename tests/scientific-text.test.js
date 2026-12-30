import {fixT40} from './g15-t40.js';
import catalogueSource from '#catalogue';
import {beforePractice} from './practice-baseline.js';
import {createHash} from 'node:crypto';
import {test} from 'node:test';import assert from 'node:assert/strict';
import React from 'react';import {renderToStaticMarkup as render} from 'react-dom/server';
import {readFileSync} from 'node:fs';
import {ScientificText,Definition,DisplayMath} from '../src/scientific-text.js';
const data=structuredClone(catalogueSource);
test('explicit math and short meaningful groups stay inline',()=>{
 const html=render(React.createElement(ScientificText,{runs:['תחום: ',{keep:[{math:'l=0'},' עד ',{math:'n−1'}]},'.']}));
 assert.match(html,/class="math-unit"/);assert.match(html,/<bdi dir="ltr" class="inline-math">l=0/);assert.ok(!html.includes('display-math'));
});
test('quantum-number definition preserves all four mappings, range and original source text',()=>{
 const p=data.courses[0].topics[0].content.theory.find(p=>p.definition);
 assert.ok(p.text.includes('l=3 הוא f'));
 assert.deepEqual(p.definition.mappings,[['l = 0','s'],['l = 1','p'],['l = 2','d'],['l = 3','f']]);
 const html=render(React.createElement(Definition,{definition:p.definition}));assert.equal((html.match(/<dt>/g)||[]).length,4);assert.match(html,/n−1/);assert.match(html,/Angular momentum/);
});
test('only authored equation blocks get standalone layout; long source lines are not rewritten',()=>{
 const text='PV = nRT        R = 8.314 J/(mol·K)';
 const html=render(React.createElement(DisplayMath,{text}));assert.match(html,/class="display-math" dir="ltr"/);assert.ok(html.includes('<div>PV = nRT</div>'));assert.ok(html.includes('J/(mol·K)'));assert.ok(!html.includes('math-fraction'));
 // Reviewed display overrides typeset fractions while the authored source stays untouched.
 const overridden=render(React.createElement(DisplayMath,{text:'E = h·ν = h·c/λ        h = 6.626×10⁻³⁴ J·s'}));assert.ok(overridden.includes('math-fraction'));assert.ok(overridden.includes('h = 6.626×10⁻³⁴ J·s'));
 const equations=data.courses.flatMap(c=>c.topics.filter(t=>!/^G1[3-6]$/.test(t.id)).flatMap(t=>t.content.theory.filter(p=>p.layout==='equation'&&!p.batch2&&!p.batch3&&!p.batch4&&!p.recap&&!p.finalPrep&&p.notationOf===undefined)));assert.equal(equations.length,113);for(const p of equations)assert.ok(!/[\u0590-\u05ff]/.test(p.text));
});

test('Solid State SS5-SS8 repair additions and corrections are present in the live catalogue',()=>{
 // Positive assertions next to the beforePractice baseline exemptions: reverting one of these repairs must still fail even though the baseline hash stays pinned.
 const ss=data.courses.find(c=>c.id==='solid-state');const tp=id=>ss.topics.find(t=>t.id===id);
 assert.ok(tp('SS5').content.theory.some(b=>b.id==='SS5-t19'&&b.text.includes('פלדיום')),'SS5-t19 Pd/Sn callout missing');
 assert.ok(tp('SS6').content.theory.some(b=>b.id==='SS6-t19'&&b.figure==='light-behavior-triptych'),'SS6-t19 triptych figure missing');
 assert.ok(tp('SS6').content.theory.some(b=>b.id==='SS6-t20'&&b.figure==='absorption-edge-sketch'),'SS6-t20 absorption sketch missing');
 assert.ok(tp('SS6').content.worked.some(w=>w.title==='סוג 5: סף הבליעה של אור אדום בסיליקון'),'SS6 red-light threshold worked example missing');
 assert.ok(tp('SS8').content.theory.some(b=>b.id==='SS8-t09'&&b.text.includes('4.436×10²²')),'SS8-t09 rounding-order wording missing');
 assert.ok(tp('SS8').content.worked.find(w=>w.title.startsWith('סוג 1: צפיפות נושאים')).content.some(l=>l.includes('4.436×10²²')),'SS8 worked-1 rounding-order line missing');
 assert.ok(tp('SS8').content.quiz.find(q=>q.id===4).answer.includes('4.436×10²²'),'SS8 quiz 4 rounding-order answer missing');
 assert.ok(tp('SS8').content.quiz.find(q=>q.id===5).answer.includes('8.88×10¹⁶'),'SS8 quiz 5 rounding-order answer missing');
 assert.ok(tp('SS6').content.theory.some(b=>b.id==='SS6-t10'&&b.text.includes('עולה בקנה אחד')),'SS6-t10 model-conditional wording missing');
 assert.ok(tp('SS6').content.quiz.find(q=>q.id===5).answer.includes('אינו הוכחה'),'SS6 quiz 5 conditional answer missing');
 assert.ok(tp('SS6').content.worked.find(w=>w.title.startsWith('סוג 5')).content.some(l=>l.includes('מותרת אנרגטית')),'SS6 worked-5 energetically-allowed wording missing');
 assert.ok(tp('SS7').content.theory.some(b=>b.id==='SS7-t05'&&b.text.includes('e^(-Eg/(2k_B·T))')&&b.text.includes('במונה של המעריכון')),'SS7-t05 exponent grouping missing');
});

test('nuclear course content is pinned to its reviewed snapshot',()=>{
 const nuclear=data.courses.find(c=>c.id==='nuclear');
 assert.ok(nuclear);assert.equal(nuclear.topics.length,10);
 const copy=structuredClone(nuclear.topics).map(beforePractice);
 assert.equal(createHash('sha256').update(JSON.stringify(copy)).digest('hex'),'31dea1e1bd56f885e77a27b99f8c4385ddec4d313fe1618554a902d00e32e976');
});

test('course content and answer data match the reviewed snapshot, including the SS2/SS4 corrections',()=>{
 const copy=structuredClone(data);copy.courses=copy.courses.filter(c=>c.id!=='nuclear'&&c.id!=='general-chemistry-2');copy.courses[0].topics=copy.courses[0].topics.slice(0,10);copy.courses.find(c=>c.id==='84101').topics=copy.courses.find(c=>c.id==='84101').topics.slice(0,12);copy.courses.find(c=>c.id==='nano').topics=copy.courses.find(c=>c.id==='nano').topics.filter(t=>Number(t.id.slice(1))<13); /* N13 is new content after the pinned snapshot; removing it keeps the unchanged-content proof intact */copy.courses.find(c=>c.id==='solid-state').topics=copy.courses.find(c=>c.id==='solid-state').topics.filter(t=>!['SS9','SS10','SS11','SS12','SS13','SS14','SS15','SS16'].includes(t.id)); /* SS9 is new content after the pinned snapshot; same pattern as N13. */for(const c of copy.courses)c.topics=c.topics.map(beforePractice);for(const c of copy.courses)for(const t of c.topics)for(const p of t.content.theory){delete p.definition;delete p.layout}
 const vanadium=copy.courses.find(c=>c.id==='84102').topics.find(t=>t.id==='P7').content.worked.find(w=>w.title.startsWith('סוג 4:'));
 assert.equal(vanadium.content.length,4);
 assert.match(vanadium.content[2],/לפי כלל ההוצאה הנלמד בקורס/);
 assert.match(vanadium.content[2],/V⁺ = \[Ar\]4s¹3d³/);
 assert.match(vanadium.content[3],/NIST/);
 assert.match(vanadium.content[3],/\[Ar\]3d⁴/);
 // Restore only this known correction before checking the unchanged content baseline.
 // G3 quiz 4 gained the additive answerLines display field (one LTR line per compound); the baseline keeps the pre-field digest.
 delete copy.courses.find(c=>c.id==='84101').topics.find(t=>t.id==='G3').content.quiz.find(q=>q.id===4).answerLines;for(const g of ['G2','G4'])for(const q of copy.courses.find(c=>c.id==='84101').topics.find(t=>t.id===g).content.quiz){delete q.answerLines;delete q.answerNote}
 vanadium.content.splice(2,2,'V: [Ar]4s²3d³. V⁺ = [Ar]3d⁴ (לא [Ar]4s¹3d³ - המוצא הוא תמיד מ-s קודם).');
 // G10 quiz 1 answer was intentionally repaired in the source audit (3718.55 -> 3718.45); same fixture pattern as the V+ correction above.
 copy.courses.find(c=>c.id==='84101').topics.find(t=>t.id==='G10').content.quiz.find(x=>x.id===1).answer='Ēₖ=3RT/2=3718.55 J/mol.';copy.courses.find(c=>c.id==='84101').topics.find(t=>t.id==='G10').content.worked[0].content=['GC4 עמ׳ 7: מה האנרגיה הקינטית התרגומית הממוצעת למול ב-25°C? R=8.3145.','E=1.5×8.3145×298.15=3718.55 J/mol. למולקולה מחלקים ב-6.022×10²³ ומקבלים כ-6.175×10⁻²¹ J.']; /* same repaired worked-1 line, reverted in-memory */
 {const th=copy.courses.find(c=>c.id==='84101').topics.find(t=>t.id==='G10').content.theory;
 {const b56=th.find(b=>(b.text||'').includes('√2·π·ρ²·Nₐ·P'));if(b56)b56.text='λ = R·T/(√2·π·ρ²·Nₐ·P)        z = v_avg/λ';} /* pre-repair duplicate-z text restored in-memory; batch3-stripped in some fixtures */
 {const b59=th.find(b=>(b.text||'').includes('ביחידות SI מציבים P בפסקל'));if(b59)b59.text='זהו המרחק שהיא עוברת בשנייה, חלקי המרחק בין שתי התנגשויות. ביחידות SI מציבים P בפסקל, R = {R} ו-ρ במטר, ומקבלים λ במטר ו-z ביחידות 1/s.';} /* pre-repair SI sentence restored in-memory */
 for(const b of th)delete b.id; // stable ids added for source-coverage mapping; baseline keeps the pre-id digest.
 }
 for(const id of ['G1','G2','G3','G4','G5','G6','G7','G8','G9','G11','G12','G13','G14','G15','G16'])for(const b of copy.courses.find(c=>c.id==='84101').topics.find(t=>t.id===id)?.content.theory||[]){delete b.id;fixT40(b)} // G13/G14/G15 gained stable theory-block ids for source-coverage mapping (batch 1); same fixture pattern as G10.
 // This digest includes the independently reviewed SS2/SS4 science and wording corrections.
 assert.equal(createHash('sha256').update(JSON.stringify(copy.courses.map(c=>c.topics))).digest('hex'),'92440b937b1d1fb9ba5d4a3813b61b04247326096e8dba25e7fe7cee4b6c4fc9');
});
