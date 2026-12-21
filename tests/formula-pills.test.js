import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import React from 'react';
import {renderToStaticMarkup as html} from 'react-dom/server';
import {formulaPieces,formulaMolarMass,pillify} from '../src/element-pills.js';
import {ScientificText} from '../src/scientific-text.js';
import {elements} from '../src/reference-data.js';
import {bidiElement} from '../src/bidi-display.js';
import inorganicPractice from './fixtures/inorganic-six-practice.json' with {type:'json'};

// What the page shows: ScientificText cuts the text into bidi runs first, then pillify sees the runs.
const pillsIn=markup=>[...markup.matchAll(/class="el-pill el-pill-formula"[^>]*>([^<]*)</g)].map(m=>m[1]);
const rendered=t=>pillsIn(html(React.createElement(ScientificText,{runs:[t]})));
const renderedAnswerParagraph=t=>pillsIn(html(bidiElement('p',null,t))); // Vite's JSX factory for FinalPrepSolution
const found=t=>formulaPieces(t).filter(x=>typeof x!=='string').map(x=>x.formula);
const SYMBOLS=new Set(elements.map(e=>e.s));

test('every occurrence of a formula in a string becomes its own piece, in order',()=>{
 assert.deepEqual(found('CO₂ ו-H₂O ו-CO₂ ושוב CO₂'),['CO₂','H₂O','CO₂','CO₂']);
 assert.deepEqual(found('N₂ N₂'),['N₂','N₂']);
 const text='משוואה: CO₂ + H₂O';
 assert.equal(formulaPieces(text).map(x=>typeof x==='string'?x:x.text).join(''),text,'the authored characters are unchanged');
});

test('rendered prose: each occurrence is one pill, none is dropped or merged',()=>{
 const out=html(React.createElement('p',null,...pillify('CO₂ ו-CO₂ ו-H₂O')));
 assert.equal((out.match(/el-pill-formula/g)||[]).length,3);
});

test('ions pill, with the charge superscript kept inside the pill',()=>{
 assert.deepEqual(found('Fe²⁺ + SO₄²⁻'),['Fe²⁺','SO₄²⁻']);
 assert.deepEqual(found('H₃O⁺ ו-OH⁻'),['H₃O⁺','OH⁻']);
 assert.deepEqual(found('Cu²⁺ Na⁺ Cl⁻'),['Cu²⁺','Na⁺','Cl⁻']);
});

test('unit exponents are never charges: K⁻¹, m⁻², J·mol⁻¹·K⁻¹, Pa=N/m² produce no pill',()=>{
 for(const t of ['K⁻¹','m⁻²','R·K⁻¹','J·mol⁻¹·K⁻¹','Pa=N/m²','s⁻¹'])assert.deepEqual(found(t),[],t);
});

test('abbreviation denylist: clear abbreviations never pill; CO NO OH HF HI KI still do',()=>{
 for(const a of ['FC','PV','UV','CB','VB','SI','IC','IV','HS','SC','SP','SH','HO','CV','IO','PH','VI'])assert.deepEqual(found(a),[],a);
 assert.deepEqual(found('CO NO OH HF HI KI'),['CO','NO','OH','HF','HI','KI']);
});

test('CN: the bare abbreviation (coordination number) is prose; a charged cyanide pills',()=>{
 assert.deepEqual(found('CN'),[]);
 assert.deepEqual(found('CN = 6'),[]);
 assert.deepEqual(found('CN⁻'),['CN⁻']);
});

test('variables, products and dilution symbols never pill',()=>{
 for(const t of ['PV=nRT','V·T','C₁V₁ = C₂V₂','N₁V₁ = N₂V₂','bare C and H and O'])assert.deepEqual(found(t),[],t);
});

test('hydrates and homonuclear molecules pill; molar mass is computed from atomic masses',()=>{
 assert.deepEqual(found('CuSO₄·5H₂O'),['CuSO₄·5H₂O']);
 assert.deepEqual(found('H₂ O₂ Cl₂'),['H₂','O₂','Cl₂']);
 assert.equal(formulaMolarMass('CO₂'),44.01);
 assert.equal(formulaMolarMass('H₂O'),18.02);
 assert.equal(formulaMolarMass('CuSO₄·5H₂O'),249.68);
 assert.equal(formulaMolarMass('SO₄²⁻'),96.06);
});

test('corpus: every formula piece in every content string is real elements, never followed by a unit exponent or a slash',()=>{
 let strings=0,pieces=0;
 const walk=v=>{
  if(typeof v==='string'){strings++;const parts=formulaPieces(v);let at=0;
   for(const p of parts){if(typeof p==='string'){at+=p.length;continue}
    pieces++;const rest=v.slice(at+p.text.length);at+=p.text.length;
    for(const sym of p.formula.match(/[A-Z][a-z]?/g))assert.ok(SYMBOLS.has(sym),p.formula+' has non-element '+sym);
    assert.ok(!(/[⁺⁻]/.test(p.formula)&&/^[⁰¹²³⁴-⁹]/.test(rest)),'unit exponent leak: '+p.formula+rest.slice(0,3));
    assert.ok(!rest.startsWith('/'),'unit definition leak: '+p.formula);
   }
   return}
  if(Array.isArray(v))v.forEach(walk);else if(v&&typeof v==='object')Object.values(v).forEach(walk);
 };
 for(const f of fs.readdirSync(new URL('../src/content/',import.meta.url),{recursive:true}).filter(f=>f.endsWith('.json')))walk(JSON.parse(fs.readFileSync(new URL('../src/content/'+f,import.meta.url),'utf8')));
 assert.ok(strings>1000&&pieces>1000,'corpus scanned: '+strings+' strings, '+pieces+' pieces');
});

test('acronym and notation leaks do not pill',()=>{
 for(const t of ['BCC','FCC','HCP','ICP','VIS','ISO','FIB','PVP','CNTs','HPGe','KIn','HIn','In⁻','IN'])assert.deepEqual(found('ראה '+t+' כאן'),[],t);
 assert.deepEqual(found('MoFₓ'),[]);
 assert.deepEqual(found('UO₄·nH₂O'),[]);
 assert.deepEqual(found('CO₂ ו-NaCl'),['CO₂','NaCl']);
});

test('GC2 kinetics: the third-body mechanism intermediate and sulfuryl chloride render whole',()=>{
 for(const [token,composition] of [['H₂I','H₂I'],['SO₂Cl₂','Cl₂O₂S']]){
  const sample='הנוסחה '+token+' נשמרת';
  assert.deepEqual(found(sample),[token]);
  assert.deepEqual(rendered(sample),[token]);
  assert.equal(formulaPieces(sample).map(x=>typeof x==='string'?x:x.text).join(''),sample);
  assert.equal(formulaMolarMass(token),formulaMolarMass(composition));
 }
});

// Reviewed snapshot of every distinct pill token in the content JSON. A new token fails this test until someone
// reads it and confirms it is a real formula or ion, then regenerates the snapshot with UPDATE_PILL_SNAPSHOT=1.
test('corpus: the set of distinct pill tokens equals the reviewed snapshot',()=>{
 const seen=new Set();
 const walk=v=>{
  if(typeof v==='string'){if(/[A-Z]/.test(v))for(const t of rendered(v))seen.add(t);return}
  if(Array.isArray(v))v.forEach(walk);else if(v&&typeof v==='object')Object.values(v).forEach(walk);
 };
 for(const f of fs.readdirSync(new URL('../src/content/',import.meta.url),{recursive:true}).filter(f=>f.endsWith('.json'))){
  const lesson=JSON.parse(fs.readFileSync(new URL('../src/content/'+f,import.meta.url),'utf8'));
  const topic=f.match(/^84102\/topics\/(P1[4-7])\.json$/)?.[1];
  if(!topic){
   if(/^general-chemistry-2\/topics\/E[489]\.json$/u.test(f)){
    const worked=lesson.content.worked, newHomework=w=>/^(?:תרגיל בית [346]|תרגול 7), שאלה /u.test(w.title);
    for(const w of worked.filter(newHomework)){
     // The structured cards render only prose as pills, never formula blocks or table cells.
     // In particular the as-printed sodium formula is an exercise datum, not an endorsed pill.
     walk(w.title);
     for(const b of [...w.recitationPrompt,...w.recitationSolution].filter(b=>b.type==='text'))walk(b.text);
    }
    lesson.content.worked=worked.filter(w=>!newHomework(w));
   }
   walk(lesson);continue;
  }
  // These six pinned exercises separate rendered prose from display equations.
  // The JSX renderer pillifies answer paragraphs, but not a Formula display.
  // A structured prompt likewise renders its formula as a display, not prose.
  // Keep the historical corpus walk for every other exercise and field.
  const {additions}=inorganicPractice[topic];
  const worked=lesson.content.worked;
  const ids=new Set(additions.map(({i,title})=>{assert.equal(worked[i-1].title,title);return i-1;}));
  if(topic==='P17')for(const [i,w] of worked.entries()){
   if(i<10)continue;
   ids.add(i);walk(w.title);
   for(const b of [...w.recitationPrompt,...w.recitationSolution].filter(b=>b.type==='text'))walk(b.text);
  }

  for(const {i,title,promptPills,answerPills} of additions){
   const w=worked[i-1];walk(w.title);
   const prompt=w.recitationPrompt?w.recitationPrompt.filter(b=>b.type==='text').flatMap(b=>rendered(b.text)):rendered(w.content[0]);
   const answer=w.solutionBlocks.filter(b=>b.text).flatMap(b=>renderedAnswerParagraph(b.text));
   assert.deepEqual(prompt,promptPills,title+': prompt pills');
   assert.deepEqual(answer,answerPills,title+': answer paragraph pills');
   for(const t of [...prompt,...answer])seen.add(t);
  }
  // Original practice's structured prompt is what students see, not its
  // indexing summary. Authored connectivity labels are plain LTR text, not pills.
  for(const [i,w] of worked.entries())if(w.originalPractice){
   ids.add(i);walk(w.title);
   for(const b of [...w.recitationPrompt,...w.recitationSolution])if(b.type==='text'){
    let s=b.text;for(const label of b.connectivities??[])s=s.replace(label,'');walk(s);
   }
  }
  lesson.content.worked=worked.filter((_,i)=>!ids.has(i));
  walk(lesson);
 }
 const now=[...seen].sort();
 const file=new URL('./formula-pills.snapshot.json',import.meta.url);
 if(process.env.UPDATE_PILL_SNAPSHOT){fs.writeFileSync(file,JSON.stringify(now,null,1)+'\n');return}
 const ref=JSON.parse(fs.readFileSync(file,'utf8'));
 assert.deepEqual(now.filter(x=>!ref.includes(x)),[],'new pill tokens need review');
 assert.deepEqual(ref.filter(x=>!now.includes(x)),[],'snapshot tokens no longer pill');
});

test('Inorganic practice distinguishes complete species from a display-only carbon chain',()=>{
 for(const [shown,composition] of [['Br₂⁺','Br₂'],['CHF=CHF','C₂H₂F₂']]){
  assert.deepEqual(rendered(shown),[shown]);
  assert.equal(formulaMolarMass(shown),formulaMolarMass(composition));
 }
 const p14=JSON.parse(fs.readFileSync(new URL('../src/content/84102/topics/P14.json',import.meta.url),'utf8'));
 const w=p14.content.worked[5], b=w.recitationPrompt;
 assert.equal(w.title,inorganicPractice.P14.additions[1].title);
 assert.deepEqual(b.map(x=>x.type),['text','formula','text']);
 assert.equal(b[1].text,'CH₂=CH–CH⁺–CH₃');
 assert.equal(w.content[0],`${b[0].text.slice(0,-1)} ${b[1].text}. ${b[2].text}`);
 assert.deepEqual(b.filter(x=>x.type==='text').flatMap(x=>rendered(x.text)),[]);
});

test('parenthesised formulas pill whole, with the group multiplier in the molar mass',()=>{
 assert.deepEqual(found('Ca(OH)₂ ו-Al₂(SO₄)₃ ו-(NH₄)₂SO₄ ו-Fe(CN)₆³⁻ ו-Ag(NH₃)₂⁺'),['Ca(OH)₂','Al₂(SO₄)₃','(NH₄)₂SO₄','Fe(CN)₆³⁻','Ag(NH₃)₂⁺']);
 assert.deepEqual(found('Mg(OH)₂·2H₂O וגם CO(NH₂)₂'),['Mg(OH)₂·2H₂O','CO(NH₂)₂']);
 const same=[['Ca(OH)₂','CaO₂H₂'],['Al₂(SO₄)₃','Al₂S₃O₁₂'],['(NH₄)₂SO₄','N₂H₈SO₄'],['Fe(CN)₆³⁻','FeC₆N₆'],['Mg(OH)₂·2H₂O','MgO₂H₂·2H₂O'],['CO(NH₂)₂','CON₂H₄']];
 for(const [a,b] of same)assert.equal(formulaMolarMass(a),formulaMolarMass(b),a);
 assert.equal(formulaMolarMass('Ca(OH)₂'),74.09);
 assert.equal(formulaMolarMass('(OH'),null);assert.equal(formulaMolarMass('OH)'),null);
});
test('a group pills inside prose, with the surrounding parentheses kept as text',()=>{
 assert.deepEqual(found('בנזואט (C₆H₅COONa) ו-(CF₃COOH) וגם (CO)'),['C₆H₅COONa','CF₃COOH','CO']);
 assert.deepEqual(found('Cl₂(g) ו-NaCl(aq)'),['Cl₂','NaCl']);
});
test('quantities and oxidation states in parentheses never pill',()=>{
 for(const t of ['P(CO₂)','P(N₂)=0.5','FC(N)','FC(Cl)','N(O)','V(SO₂)','ΔH(CO₂)','Fe(III)','Mn(VII)','P(V)','S(IV)','f(x)','T(K)','[Fe(CN)₆]³⁻','[Cu(NH₃)₄]²⁺'])assert.deepEqual(found(t),[],t);
});
test('a formula with a variable or non-subscript tail does not pill part of itself',()=>{
 assert.deepEqual(found('U(SiO₄)₁₋ₓ(OH)₄ₓ').includes('U(SiO₄)₁'),false);
});

test('bracketed symbol lists pill one symbol at a time (R1)',()=>{
 assert.deepEqual(found('אטום מרכזי מקבוצה 13 (B, Al) עם'),['B','Al']);
 assert.deepEqual(found('משורה 2 (C, N, O, F) לא'),['C','N','O','F']);
 assert.deepEqual(found('(Be, N) חריגות'),['Be','N']);
 assert.deepEqual(found('(Na, Mg, O ו-Cl)'),['Na','Mg','O','Cl']);
 assert.deepEqual(found('(Cr ו־Sn)'),['Cr','Sn']);
 assert.deepEqual(found('מתכות (Au או Pt) יציבות'),['Au','Pt']);
 assert.equal(formulaPieces('(B, Al)').map(x=>typeof x==='string'?x:x.text).join(''),'(B, Al)','text is unchanged');
});
test('symbol lists stay prose when any item is not an element or the list is part of a formula or quantity',()=>{
 for(const t of ['(Cx, Cy)','(Q/K)','(A או C)','(Ka/C)','(U,Ca,Fe,Th,Y)₃Ti₅O₁₆','P, V, T','U, H, S, G, T, P, V','Kc, Kp, Kx ו-Q','K, L, M, N, O','(B, Al)₂','Fe, Cu/Zn','(B, C)(D, E)','M,V,T,P','(B)','B, Al'])assert.deepEqual(found(t),[],t);
});
test('unbracketed lists need three items, every item an element, and a two-letter symbol (R2)',()=>{
 assert.deepEqual(found('דרגו מהקטן לגדול: Na, Mg, Al, Si (ערכי'),['Na','Mg','Al','Si']);
 assert.deepEqual(found('מתכות כמו Pb, In, Hg, Sn, Cd עם'),['Pb','In','Hg','Sn','Cd']);
 assert.deepEqual(found('נשרפים C, H, S עם'),[],'single letters only');
 assert.deepEqual(found('ל-N,O,F ונמשך'),[],'single letters only');
 assert.deepEqual(found('Cu, Ag'),[],'two items');
 assert.deepEqual(found('תרכובת מכילה C, H, Cl ו-O בלבד'),['C','H','Cl','O']);
 assert.deepEqual(found('Na, Mg ו-Al'),['Na','Mg','Al']);
 assert.deepEqual(found('Na ו-Mg'),[],'two items without a comma');
 assert.deepEqual(found('C, H, S ו-O'),[],'single letters only');
 assert.equal(formulaPieces('C, H, Cl ו-O').map(x=>typeof x==='string'?x:x.text).join(''),'C, H, Cl ו-O');
 assert.deepEqual(found('Ar, N, Li, C, P, V, Cr, Au, Sm, No'),['Ar','N','Li','C','P','V','Cr','Au','Sm','No']);
});

test('rendered through ScientificText, lists that end in a Hebrew conjunction pill every item',()=>{
 const cases={
  'תרכובת מכילה C, H, Cl ו-O בלבד.':['C','H','Cl','O'],
  'תרכובת מכילה C, H, Br ו-O בלבד':['C','H','Br','O'],
  'מה המטען השכיח של יוני Na, Mg, O ו-Cl, ולמה?':['Na','Mg','O','Cl'],
  'הידרוקסידים של Zn, Al ו-Sn הם אמפוטריים':['Zn','Al','Sn'],
  'שכבות Si, Cu, Zr ו־Ag':['Si','Cu','Zr','Ag'],
  'תמונות של Te, Bi ו־Si':['Te','Bi','Si'],
  'המכיל C, H, O ו-Cl בלבד':['C','H','O','Cl'],
  'לאטומים משורה 3 ומטה (P, S, Cl, Br, I, Xe), וגם F, O ו־Cl':['P','S','Cl','Br','I','Xe','F','O','Cl'],
  '(Na, Mg, O ו-Cl)':['Na','Mg','O','Cl'],
  'מתכות (Cr ו־Sn) כאן':['Cr','Sn'],
  'מתכות (Au או Pt) יציבות':['Au','Pt'],
  'Na, Mg ו-Al':['Na','Mg','Al'],
  'ל-Cu, Ag, Au או Pt':['Cu','Ag','Au'],
 };
 for(const [t,want] of Object.entries(cases))assert.deepEqual(rendered(t),want,t);
});
test('rendered lists keep their guards: single letters, pairs, quantities and charges stay as before',()=>{
 for(const t of ['C, H ו-O','Na ו-Mg יחד','נשרפים C, H, S עם','(Cx, Cy)','P, V, T','Kc, Kp, Kx ו-Q'])assert.deepEqual(rendered(t),[],t);
 // a charge or exponent right after the last item belongs to that item (an ion pill) or rules the list out; it is never split off
 assert.deepEqual(rendered('ל-Na, Mg, Al³⁺ ו'),[]);
 assert.deepEqual(rendered('Ca, Mg, Al ו-Fe²⁺ כאן'),['Ca','Mg','Al']);
 assert.deepEqual(formulaPieces('Na, Mg, Al¹ x').filter(x=>typeof x!=='string'),[]);
});
test('rendered text equals the authored text with the tags removed',()=>{
 for(const t of ['תרכובת מכילה C, H, Cl ו-O בלבד.','מתכות (Cr ו־Sn) כאן','ל-Cu, Ag, Au או Pt'])
  assert.equal(html(React.createElement(ScientificText,{runs:[t]})).replace(/<[^>]*>/g,'').replace(/[\u2066-\u2069]/g,''),t);
});

test('GC2 Homework 3 naphthalene and thymol pills report the expected molar masses',()=>{
 for(const [formula,mass] of [['C₁₀H₈',128.17],['C₁₀H₁₄O',150.22]]){
  assert.deepEqual(rendered('הנוסחה '+formula+' מופיעה בשאלה'),[formula]);
  assert.equal(formulaMolarMass(formula),mass);
 }
});
