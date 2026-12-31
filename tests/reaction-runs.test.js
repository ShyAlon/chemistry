// Renderer regression: a reaction inside a Hebrew sentence becomes its own LTR run; text without an arrow is untouched.
import test from 'node:test';import assert from 'node:assert/strict';
import {build} from 'esbuild';
const src=(await build({entryPoints:['src/SolutionText.jsx'],bundle:true,write:false,format:'esm',jsx:'automatic',platform:'node',loader:{'.json':'json','.css':'empty'}})).outputFiles[0].text;
import {mkdtempSync,writeFileSync} from 'node:fs';import {tmpdir} from 'node:os';import {join} from 'node:path';
const f=join(mkdtempSync(join(tmpdir(),'rx-')),'m.mjs');writeFileSync(f,src);
const mod=await import(f);
const {splitReactionRuns}=mod;
test('reaction in Hebrew sentence is isolated and spaced',()=>{
  const parts=splitReactionRuns('בוחן Na+H₂O→NaOH+H₂ ואז כך');
  const r=parts.filter(p=>p.reaction);
  assert.equal(r.length,1);assert.equal(r[0].text,'Na + H₂O → NaOH + H₂');
  assert.ok(parts.every(p=>p.reaction||/[\u0590-\u05FF]/.test(p.text)));
});
test('text without an arrow passes through unchanged',()=>{
  const t='כמה גרם Fe דרושים ל-100 g NaBr? M(HCl)=36.5.';
  assert.deepEqual(splitReactionRuns(t),[{text:t}]);
});

test('a particle word after a sentence-ending reaction stays in the sentence',()=>{
  for(const t of ['²³⁸U → ²³⁴Th: Q = 4.270 MeV. אלפא נפלטת: 4.198 MeV','²¹⁰Po → ²⁰⁶Pb: Q = 5.407 MeV. אלפא נפלטת: 5.304 MeV']){
    const parts=splitReactionRuns(t);
    assert.equal(parts.filter(p=>p.reaction).length,1);
    assert.ok(!parts.filter(p=>p.reaction).some(p=>/[\u0590-\u05FF]/.test(p.text)),'no Hebrew word is pulled into the reaction: '+t);
    assert.ok(parts.some(p=>!p.reaction&&/אלפא/.test(p.text)),'alpha stays in the sentence: '+t);
  }
});

test('a radiation-particle label stays inside the reaction',()=>{
  const parts=splitReactionRuns('השלימו: ¹³⁷₅₅Cs → ? + β⁻ + גמא');
  const r=parts.filter(p=>p.reaction);
  assert.equal(r.length,1);
  assert.equal(r[0].text,'¹³⁷₅₅Cs → ? + β⁻ + גמא');
  assert.ok(parts.every(p=>p.reaction||!p.text.includes('גמא')),'gamma is not left in the sentence');
});
test('an ordinary Hebrew word after a reaction stays in the sentence',()=>{
  for(const t of ['בוחן Na+H₂O→NaOH+H₂ עם מים','מצאו Na+H₂O→NaOH+H₂ ואז חשבו','איזון Na+H₂O→NaOH+H₂ הוא השלב']){
    const parts=splitReactionRuns(t);
    assert.equal(parts.filter(p=>p.reaction).length,1);
    assert.ok(parts.some(p=>!p.reaction&&/[\u0590-\u05FF]/.test(p.text)),'the sentence keeps its Hebrew words');
    assert.ok(!parts.filter(p=>p.reaction).some(p=>/[\u0590-\u05FF]/.test(p.text)),'no sentence word is pulled into the reaction: '+t);
  }
});
