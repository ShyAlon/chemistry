import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import React from 'react';
import {renderToStaticMarkup as render} from 'react-dom/server';
import {splitSolutionSteps,splitIslands} from '../src/solution-steps.js';
// One display pipeline for solutions and exercise statements: the left-to-right runs come from the lesson normalizer,
// so a step label, a Hebrew prefix and closing punctuation stay in the Hebrew flow.
const HEB=/[\u0590-\u05ff]/;
const clean=s=>s.replace(/[\u200b\u200e\u200f\u2060\u2066-\u2069]/g,'').replace(/\u00a0/g,' ').replace(/\s+/g,' ').trim();
const strings=[];
const walk=v=>{if(typeof v==='string'){if(HEB.test(v)&&/[=≈≠→⇌]/.test(v))strings.push(v)}else if(Array.isArray(v))v.forEach(walk);else if(v&&typeof v==='object')Object.values(v).forEach(walk)};
for(const f of fs.readdirSync('src/content',{recursive:true}).filter(f=>f.includes('topics')&&f.endsWith('.json')))walk(JSON.parse(fs.readFileSync('src/content/'+f,'utf8')));
const balanced=s=>{for(const [o,c] of ['()','[]']){if(s.split(o).length!==s.split(c).length)return false}return true};

test('content scan: every step line keeps its text, its label and its closing punctuation outside the run',()=>{
 let lines=0,runs=0;
 for(const text of strings)for(const step of splitSolutionSteps(text)){
  const parts=splitIslands(step);lines++;
  assert.equal(clean(parts.map(p=>p.text).join('')),clean(step),'text preserved: '+step);
  const outside=clean(parts.filter(x=>!x.equation).map(x=>x.text).join(''));
  for(const lab of clean(step).match(/(?:שלב|סוג|מחזור)\s+\d+\s*[-–:]/g)||[])assert.ok(outside.includes(lab),'a step label stays in the Hebrew flow: '+lab+' in '+step);
  for(const p of parts.filter(x=>x.equation)){runs++;
   const t=clean(p.text);
   assert.ok(!HEB.test(t),'no Hebrew in a left-to-right run: '+t);
   assert.ok(!/[.,;:?!]$/.test(t),'closing punctuation stays out of the run: '+t);
   assert.ok(balanced(t),'brackets pair inside the run: '+t);
  }
 }
 assert.ok(lines>1000&&runs>500,'scan covered '+lines+' lines and '+runs+' runs');
});

test('source scan: inline solution and prompt runs still use the shared splitIslands pipeline',()=>{
 const src=fs.readFileSync('src/SolutionText.jsx','utf8');
 assert.ok(/splitIslands\(/.test(src));
 assert.ok(!/splitEquationRuns\(/.test(src),'SolutionText no longer splits runs itself');
});

const tmp=fs.mkdtempSync(path.join(process.cwd(),'.figrender-soldisp-'));
const esbuild=await import('esbuild');
await esbuild.build({entryPoints:['src/SolutionText.jsx','src/scientific-text.js'],outdir:tmp,bundle:true,format:'esm',platform:'node',logLevel:'silent',
 jsxFactory:'bidiElement',jsxFragment:'React.Fragment',external:['react','react-dom'],loader:{'.css':'empty'}});
const {SolutionText,ProblemText}=await import(path.join(tmp,'SolutionText.js'));
const {ScientificText}=await import(path.join(tmp,'scientific-text.js'));
const Rich=({text})=>React.createElement(ScientificText,{runs:[text]});
const solution=t=>render(React.createElement('div',null,React.createElement(SolutionText,{text:t,Rich})));
const problem=t=>render(React.createElement('p',null,React.createElement(ProblemText,{text:t,Rich})));
const eqs=html=>[...html.matchAll(/<bdi dir="ltr" class="inline-equation">(.*?)<\/bdi>(?=[^<]|<(?!\/span))/gs)].map(m=>clean(m[1].replace(/<[^>]*>/g,'')));
const text=html=>clean(html.replace(/<[^>]*>/g,''));

test('E1 step lines: the label stays Hebrew, the relation is one run, the period follows the run',()=>{
 const html=solution('שלב 1 - ביטוי: Kc = [N₂O₄] / [NO₂]². שלב 2 - Δn = 1 − 2 = −1. שלב 3 - Kp = Kc · (RT)⁻¹ = Kc / (RT). בטמפרטורה 298 K הערך RT = 0.08206 · 298 = 24.45 L·atm/mol. כאשר Δn ≠ 0, Kp ≠ Kc.');
 const runs=eqs(html);
 const long=[...html.matchAll(/<bdi dir="ltr" class="long-formula-verbatim" role="math" aria-label="([^"]+)">/g)].map(m=>m[1]);
 assert.deepEqual(long,['Δn = 1 − 2 = −1'],'only the over-seven run moves out of the paragraph');
 assert.ok(runs.some(r=>r.startsWith('Kp = Kc')&&r.endsWith('(RT)')),JSON.stringify(runs));
 assert.ok(runs.includes('RT = 0.08206 · 298 = 24.45 L·atm/mol'));
 assert.ok(runs.includes('Δn ≠ 0, Kp ≠ Kc'));
 assert.ok(/<\/bdi>\u2060\./.test(html),'period sits after the run with a word joiner');
 assert.ok(/שלב 2 - <span class="long-formula-row long-formula-plain"/.test(html));
 assert.ok(/<\/bdi><span class="long-formula-punctuation">\.<\/span>/.test(html),'the promoted equation still ends before the sentence period');
});

test('exercise statement with 2SO₂ + O₂ ⇌ 2SO₃ and bracketed concentrations',()=>{
 const html=problem('בתגובה 2SO₂(g) + O₂(g) ⇌ 2SO₃(g) נתון (לצורך התרגיל) Kc = 100 בטמפרטורה מסוימת. ברגע מסוים: [SO₂] = 0.20 M, [O₂] = 0.10 M, [SO₃] = 0.30 M. לאן תתקדם התגובה?');
 const runs=eqs(html);
 assert.ok(runs.includes('2SO₂(g) + O₂(g) ⇌ 2SO₃(g)'),JSON.stringify(runs));
 assert.ok(runs.includes('[SO₂] = 0.20 M, [O₂] = 0.10 M, [SO₃] = 0.30 M'),JSON.stringify(runs));
 assert.ok(text(html).includes('(לצורך התרגיל)'));
 assert.ok(/el-pill/.test(html),'formula pills still render');
});

test('the N₂O₄ ⇌ 2NO₂ line keeps its pill and its order',()=>{
 const html=problem('בתגובה N₂O₄ ⇌ 2NO₂ מתקיים (בשיווי משקל) P(N₂O₄) ו-P(NO₂) ידועים.');
 assert.ok(eqs(html).includes('N₂O₄ ⇌ 2NO₂'),JSON.stringify(eqs(html)));
 assert.ok(/class="el-pill[^"]*"[^>]*>N₂O₄</.test(html),'N₂O₄ is a pill');
});
process.on('exit',()=>fs.rmSync(tmp,{recursive:true,force:true}));
