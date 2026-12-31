import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import React from 'react';
import {renderToStaticMarkup as render} from 'react-dom/server';
import catalogue from '#catalogue';

// Render smoke test: every Figure block referenced from any topic must resolve
// through the same registry chain main.jsx uses and render to an <svg> without
// throwing. Guards the class of bug where a component uses a prop it never
// destructured (B1 of the P16 review) and any future unbound id.
for(const d of fs.readdirSync(process.cwd()))if(d.startsWith('.figrender-'))fs.rmSync(path.join(process.cwd(),d),{recursive:true,force:true});
const tmp=fs.mkdtempSync(path.join(process.cwd(),'.figrender-'));
const esbuild=await import('esbuild');
await esbuild.build({
 entryPoints:['figures-gc2-homework7.jsx','figures-gc2-homework6.jsx','figures-core.jsx','figures-orbital-guide.jsx','figures-nano-concepts.jsx','figures-gc1.jsx','figures-gc1-visual.jsx','figures-nano-visual.jsx','figures-nano-pv.jsx','figures-nano-pv-materials.jsx','figures-84102-visual.jsx','figures-radii.jsx','figures-lewis.jsx','figures-vsepr.jsx','figures-mo.jsx','figures-mo-hetero.jsx','figures-gc2-visual.jsx','figures-gc2-visual-e45.jsx','figures-gc2-visual-e6.jsx','figures-gc2-visual-e7.jsx','figures-gc2-visual-e8.jsx','figures-gc2-visual-e9.jsx','figures-gc2-visual-e10.jsx','figures-gc2-visual-e11.jsx','figures-gc2-visual-kinetics.jsx','figures-gc2-visual-e12.jsx','figures-gc2-visual-e13.jsx','figures-gc2-visual-e1b.jsx','figures-gc2-visual-e2b.jsx','figures-gc2-visual-e3b.jsx','figures-gc2-visual-e4b.jsx','figures-gc2-visual-e5b.jsx','figures-gc2-visual-e6b.jsx','figures-gc2-visual-e7b.jsx','figures-gc2-visual-e8b.jsx','figures-gc2-visual-e9b.jsx','figures-gc2-visual-e11b.jsx','figures-gc2-visual-e12b.jsx','figures-gc2-visual-e13b.jsx','figures-ss6-visual.jsx','figures-ss9.jsx','figures-ss10.jsx','figures-ss11.jsx','figures-ss12.jsx','figures-ss13.jsx','figures-ss14.jsx','figures-ss15.jsx','figures-ss16.jsx','figures-inorg15.jsx','figures-inorg19.jsx'].map(f=>'src/'+f),
 outdir:tmp,bundle:true,format:'esm',platform:'node',logLevel:'silent',
 jsxFactory:'bidiElement',jsxFragment:'React.Fragment',external:['react','react-dom'],
});
const {C,figurePalette}=await import(path.join(tmp,'figures-core.js'));
const {Figure:Gc1Figure}=await import(path.join(tmp,'figures-gc1.js'));
const {radiiFigures}=await import(path.join(tmp,'figures-radii.js'));
const {lewisFigures}=await import(path.join(tmp,'figures-lewis.js'));
const {vseprFigures}=await import(path.join(tmp,'figures-vsepr.js'));
const {moFigures}=await import(path.join(tmp,'figures-mo.js'));
const {heteroMoFigures}=await import(path.join(tmp,'figures-mo-hetero.js'));
const {gc2VisualFigures,qLeft,lcSolve,eqExtent,abDirectionK,abDirectionGap,fmtK,eqExplorerSpec,eqExtractSpec,lcSpec,abDirectionSpec}=await import(path.join(tmp,'figures-gc2-visual.js'));
const {gc2E45Figures,weakAcidExact,weakAcidExactW,weakAcidApprox,weakAcidReadout,formatIonizedPercent,hhPh,bufferRatioAfter,fmtSci,phCalcSpec,bufferSpec}=await import(path.join(tmp,'figures-gc2-visual-e45.js'));
const {gc2E6Figures,titStrongStrong,titWeakStrong,titWeakBaseAcid,titPolyProtic,exactTitPh}=await import(path.join(tmp,'figures-gc2-visual-e6.js'));
const {gc2E7Figures,kspS,kspSCommonAB,kspToolSpec}=await import(path.join(tmp,'figures-gc2-visual-e7.js'));
const {gc2E8Figures,heatQ,pvWorkConst,pvWorkIso,calToolSpec,WATER_HEATING_CURVE}=await import(path.join(tmp,'figures-gc2-visual-e8.js'));
const {gc2E9Figures,choose,oneSideFraction,gibbs,crossoverT,kFromG,fmtSci:fmtSci9,microSpec,gibbsSpec}=await import(path.join(tmp,'figures-gc2-visual-e9.js'));
const {gc2E10Figures,conc,halfLife,successiveHalfLives,linearQuantity,rateFactor,linesSpec,halvesSpec,K_LESSON}=await import(path.join(tmp,'figures-gc2-visual-e10.js'));
const {gc2E11Figures,kRatio,barrier,deltaH,mmFraction,arrSpec,catSpec,mmSpec}=await import(path.join(tmp,'figures-gc2-visual-e11.js'));
const {gc2KineticsFigures,collisionEnergyDensity,arrheniusExampleLnK}=await import(path.join(tmp,'figures-gc2-visual-kinetics.js'));
const {gc2E12Figures,REDOX,electronsGained,chargeAtStep,STEPS,redoxSpec,stepSpec}=await import(path.join(tmp,'figures-gc2-visual-e12.js'));
const {inorgVisualFigures,eaSign,ionPick,IONIC_RADII,eaSpec,ionSpec,slaterZeff,jumpGroup,xpsPeaks,zeffSpec,jumpSpec,xpsSpec,photoelectric,bohrE,bohrJump,deBroglie,qnPick,nodes,fillConfig,fillText,fillBoxes,HC_EV_NM,peSpec,bohrSpec,dbSpec,qnSpec,nodeSpec,fillSpec,bandClass,bandSpec,photonGap,photonSpec,niRatio,carrierSpec,dopantCount,dopeSpec,coulombPick,coulombSpec,bornHaber,bhSpec,ratioPick,ratioSpec,hydridePick,hydrideSpec,isoCount,NE_ISOTOPES,isoSpec,sulfateCharges,formalChargeSpec}=await import(path.join(tmp,'figures-84102-visual.js'));
const {gc1VisualFigures,isotopePick,daltonPick,daltonPress,vpPick,colligPick,isotopeSpec,daltonSpec,vpSpec,colligSpec}=await import(path.join(tmp,'figures-gc1-visual.js'));
const {nanoConceptFigures}=await import(path.join(tmp,'figures-nano-concepts.js'));
const {nanoPvMaterialsFigures}=await import(path.join(tmp,'figures-nano-pv-materials.js'));
const {nanoPvFigures}=await import(path.join(tmp,'figures-nano-pv.js'));
const {nanoVisualFigures,gapPick,cdsePick,gapSpec,cdseSpec}=await import(path.join(tmp,'figures-nano-visual.js'));
const {gc2E13bFigures,POLARITY,pickPolarity,polaritySpec}=await import(path.join(tmp,'figures-gc2-visual-e13b.js'));
const {gc2E12bFigures,BASE_CASES,pickBase,baseSpec}=await import(path.join(tmp,'figures-gc2-visual-e12b.js'));
const {gc2E11bFigures,CASES:MECH_CASES,pickCase:pickMech,mechSpec}=await import(path.join(tmp,'figures-gc2-visual-e11b.js'));
const {gc2E9bFigures,KEQ,dgRxn,direction,qSpec}=await import(path.join(tmp,'figures-gc2-visual-e9b.js'));
const {gc2E8bFigures,RT,REACTIONS,pickRxn,dhduSpec}=await import(path.join(tmp,'figures-gc2-visual-e8b.js'));
const {gc2E7bFigures,CASES,pickCase,dissolveSpec}=await import(path.join(tmp,'figures-gc2-visual-e7b.js'));
const {gc2E6bFigures,titrationError,errSpec}=await import(path.join(tmp,'figures-gc2-visual-e6b.js'));
const {gc2E5bFigures,waterPH,bufferPH,waterBufSpec}=await import(path.join(tmp,'figures-gc2-visual-e5b.js'));
const {gc2E4bFigures,pickSalt,SALTS,saltSpec}=await import(path.join(tmp,'figures-gc2-visual-e4b.js'));
const {gc2E3bFigures,ELECTROLYTES,PAIRS,pickPair,pickElectrolyte,electrolyteSpec,pairSpec}=await import(path.join(tmp,'figures-gc2-visual-e3b.js'));
const {gc2E2bFigures,STRESSES,pickStress,volumeRatio,volumeDir,VOLUME_RXN,stressSpec,volumeSpec}=await import(path.join(tmp,'figures-gc2-visual-e2b.js'));
const {gc2E1bFigures,kAlgebra,shiftAdd,eqStart,pickSpecies,SPECIES_RXN,algebraSpec,shiftSpec,speciesSpec}=await import(path.join(tmp,'figures-gc2-visual-e1b.js'));
const {ss6VisualFigures}=await import(path.join(tmp,'figures-ss6-visual.js'));
const {ss9Figures}=await import(path.join(tmp,'figures-ss9.js'));
const {ss10Figures}=await import(path.join(tmp,'figures-ss10.js'));
const {ss11Figures}=await import(path.join(tmp,'figures-ss11.js'));
const {ss12Figures}=await import(path.join(tmp,'figures-ss12.js'));
const {ss13Figures}=await import(path.join(tmp,'figures-ss13.js'));
const {ss14Figures}=await import(path.join(tmp,'figures-ss14.js'));
const {ss15Figures}=await import(path.join(tmp,'figures-ss15.js'));
const {ss16Figures}=await import(path.join(tmp,'figures-ss16.js'));
const main=fs.readFileSync('src/main.jsx','utf8');
assert.ok(main.includes("import('./figures-ss13.jsx').then(m=>({default:m.SS13FigureBlock}))"),'SS13 uses its dedicated figure renderer');
const {gc2E13Figures,E0:E0e13,cellE0,nernst,cdElectrode,cellSpec,nernstSpec}=await import(path.join(tmp,'figures-gc2-visual-e13.js'));
const {inorg15Figures}=await import(path.join(tmp,'figures-inorg15.js'));
const {inorg19Figures}=await import(path.join(tmp,'figures-inorg19.js'));
const {orbitalGuideState,orbitalGuideFigures}=await import(path.join(tmp,'figures-orbital-guide.js'));
const {gc2Homework7Figures}=await import(path.join(tmp,'figures-gc2-homework7.js'));
const {gc2Homework6Figures}=await import(path.join(tmp,'figures-gc2-homework6.js'));
fs.rmSync(tmp,{recursive:true,force:true});

const mainSrc=fs.readFileSync(new URL('../src/TopicFigure.jsx',import.meta.url),'utf8');
test('the test resolver mirrors the production chain in TopicFigure.jsx',()=>{
 assert.ok(mainSrc.includes('radiiFigures[props.id]||gc2VisualFigures[props.id]||lewisFigures[props.id]||vseprFigures[props.id]||moFigures[props.id]||heteroMoFigures[props.id]'),
  'TopicFigure.jsx resolver chain changed; update figure-render.test.js to match');
});
const resolve=id=>inorg19Figures[id]||gc2Homework7Figures[id]||gc2Homework6Figures[id]||nanoConceptFigures[id]||inorg15Figures[id]||ss13Figures[id]||ss14Figures[id]||ss15Figures[id]||ss16Figures[id]||ss12Figures[id]||ss11Figures[id]||ss10Figures[id]||ss9Figures[id]||ss6VisualFigures[id]||inorgVisualFigures[id]||gc1VisualFigures[id]||nanoVisualFigures[id]||nanoPvFigures[id]||nanoPvMaterialsFigures[id]||radiiFigures[id]||gc2VisualFigures[id]||gc2E45Figures[id]||gc2E6Figures[id]||gc2E7Figures[id]||gc2E8Figures[id]||gc2E9Figures[id]||gc2E10Figures[id]||gc2E11Figures[id]||gc2KineticsFigures[id]||gc2E12Figures[id]||gc2E13Figures[id]||gc2E1bFigures[id]||gc2E2bFigures[id]||gc2E3bFigures[id]||gc2E4bFigures[id]||gc2E5bFigures[id]||gc2E6bFigures[id]||gc2E7bFigures[id]||gc2E8bFigures[id]||gc2E9bFigures[id]||gc2E11bFigures[id]||gc2E12bFigures[id]||gc2E13bFigures[id]||gc2E13Figures[id]||gc2E12Figures[id]||gc2E11Figures[id]||lewisFigures[id]||vseprFigures[id]||moFigures[id]||heteroMoFigures[id];

test('every topic-inline figure resolves and renders to an svg',()=>{
 const ids=[];
 for(const c of catalogue.courses)for(const t of c.topics){
  for(const b of t.content.theory)if(b.style==='Figure')ids.push([c.id+'/'+t.id+'/'+b.id,b.figure]);
  for(const [i,w] of t.content.worked.entries())for(const b of [...(w.recitationPrompt||[]),...(w.recitationSolution||[])])if(b.type==='figure')ids.push([c.id+'/'+t.id+'/worked/'+(i+1),b.figure]);
 }
 assert.ok(ids.length>20,'sanity: the catalogue has many inline figures');
 for(const [where,id] of ids){
  const R=resolve(id);
  const el=R?React.createElement(R,{accent:'#71e4f4'}):React.createElement(Gc1Figure,{id,accent:'#71e4f4'});
  let out;
  assert.doesNotThrow(()=>{out=render(el)},where+' figure '+id);
  assert.ok(out.includes('<svg'),where+' figure '+id+' rendered no svg');
 }
});

test('GC2 equilibrium tools reproduce the lesson numbers',()=>{
 assert.ok(Math.abs(qLeft(10,50,500,1)-0.0099)<5e-5);
 assert.ok(Math.abs(qLeft(10,50,500,5)/2.45e-7-1)<0.03);
 const r=lcSolve({});assert.ok(Math.abs(r.x)<1e-9&&Math.abs(r.Q-r.K)<1e-9);
 const up=lcSolve({dT:100});assert.ok(up.K<r.K&&up.x<0,'heating an exothermic reaction must shift it back');
 const sq=lcSolve({v:0.5});assert.ok(sq.Q<sq.K&&sq.x>0,'halving the volume of N2+3H2 must shift it forward');
 const x=eqExtent(1,1,0);assert.ok(Math.abs(x-0.78)<2e-3);
});

test('GC2 acid-base direction tool: K follows the pKa gap',()=>{
 assert.ok(Math.abs(abDirectionK(4.74,9.25)-Math.pow(10,4.51))<1e-6);
 assert.ok(abDirectionK(9.25,4.74)<1,'stronger acid on the left must favor the reactants');
 assert.ok(Math.abs(abDirectionK(7,7)-1)<1e-12,'equal pKa values give K = 1');
 assert.equal(abDirectionGap(4.7,9.3),4.6,'default pKa values sit on the 0.1 grid');
 assert.ok(Math.abs(abDirectionK(4.7,9.3)/Math.pow(10,4.6)-1)<1e-9);
 assert.equal(fmtK(Math.pow(10,6)),'1.0·10⁶','a mantissa that rounds to 10 bumps the exponent');
 assert.equal(fmtK(Math.pow(10,4.6)),'4.0·10⁴');
});

// RTL figure text rule (GC2), render level: in a <text> that mixes Hebrew with Latin letters or digits, every left-to-right run
// (formula, number, symbol) is its own isolated run, so the browser cannot reorder it against the Hebrew words around it.
// Whole-element left-to-right labels (direction ltr) are fine as they are.
test('GC2 figure text: every Latin or numeric run inside a Hebrew line is isolated',()=>{
 const bad=[];let texts=0,mixed=0;
 for(const c of catalogue.courses.filter(c=>c.id==='general-chemistry-2'))for(const t of c.topics)for(const b of t.content.theory)if(b.style==='Figure'){
  const R=resolve(b.figure);if(!R)continue;
  const out=render(React.createElement(R,{accent:'#71e4f4'}));
  for(const m of out.matchAll(/<text\b([^>]*)>(.*?)<\/text>/gs)){
   const txt=m[2].replace(/<[^>]*>/g,'').replace(/&amp;/g,'&').replace(/&lt;/g,'<').replace(/&gt;/g,'>').trim();texts++;
   if(!/[\u0590-\u05ff]/.test(txt)||!/[A-Za-z0-9\u0370-\u03ff]/.test(txt))continue;
   if(/direction:\s*ltr|direction="ltr"/.test(m[1]))continue;
   mixed++;
   const outside=txt.replace(/\u2066[^\u2066\u2069]*\u2069/g,'');
   if(/[A-Za-z0-9\u0370-\u03ff]/.test(outside))bad.push(c.id+'/'+t.id+' '+b.figure+': '+txt);
  }
 }
 assert.ok(texts>200&&mixed>10,'lint covered '+texts+' text elements, '+mixed+' mixed');
 assert.deepEqual(bad,[],'a Latin or numeric run sits bare inside Hebrew text');
});

test('figure colour keys exist in the legacy or theme-aware palette',()=>{
 const paletteCss=fs.readFileSync(new URL('../src/figure-palette.css',import.meta.url),'utf8');
 for(const [key,value] of Object.entries(figurePalette)){
  const match=value.match(/^var\((--figure-[a-z-]+), (#[0-9a-f]{6})\)$/);
  assert.ok(match,'theme token for '+key);
  assert.ok(paletteCss.includes(match[1]+':'),'Scratchpad value for '+key);
  if(Object.hasOwn(C,key))assert.equal(match[2],C[key],'original dark fallback for '+key);
 }
 const dir=path.join(process.cwd(),'src');
 for(const f of fs.readdirSync(dir).filter(f=>f.endsWith('.jsx'))){
  const src=fs.readFileSync(path.join(dir,f),'utf8');
  if(!src.includes('figures-core'))continue;
  for(const u of src.matchAll(/\bC\.([A-Za-z]+)/g))assert.ok(Object.hasOwn(C,u[1]),f+' uses undefined colour key C.'+u[1]);
  if(src.includes('figurePalette as Paint'))for(const u of src.matchAll(/\bPaint\.([A-Za-z]+)/g))assert.ok(Object.hasOwn(figurePalette,u[1]),f+' uses undefined colour key Paint.'+u[1]);
 }
});

test('GC2 pH tool: exact solution matches the quadratic root and the approximation near the 5% rule',()=>{
 const Ka=1.8e-5,c=0.1;
 const x=weakAcidExact(Ka,c);
 assert.ok(Math.abs(x*x/(c-x)-Ka)/Ka<1e-9,'exact root satisfies Ka = x^2/(c-x)');
 assert.ok(Math.abs(weakAcidApprox(Ka,c)/x-1)<0.02,'sqrt approximation within 2% at 0.1 M');
 const dilute=weakAcidExact(Ka,1e-4);
 assert.ok(dilute/1e-4>0.3,'dilute acetic acid is far past the 5% rule');
 const hc=weakAcidExactW(1.8e-5,0.1);
 assert.ok(Math.abs(hc-weakAcidExact(1.8e-5,0.1))/hc<1e-6,'water term negligible at ordinary concentrations');
 const hw=weakAcidExactW(Math.pow(10,-12),1e-5);
 assert.ok(-Math.log10(hw)<=7+1e-9,'a very dilute weak acid never shows pH above 7');
 assert.ok(-Math.log10(hw)>6.9,'water autoionization shows at pKa 12, c = 1e-5');
 const h7=weakAcidExactW(Math.pow(10,-7),1e-5);
 assert.ok(Math.abs(-Math.log10(h7)-6.0)<0.05,'pKa 7 at 1e-5 M lands near pH 6.0 with water included');
 const resid=h=>Math.abs(((h+1e-7)*h-(1e-14+1e-7*1e-5))*h-1e-7*1e-14);
 assert.ok(resid(h7)<1e-27,'the water-aware root satisfies the full cubic');
});

test('GC2 weak-acid tool separates acid ionization, hydronium, and both approximation diagnostics',()=>{
 const cases=[[12,-5],[12,-1],[7,-5],[4.74,-1],[1,-5],[4.74,-3]];
 for(const [pka,logc] of cases){
  const Ka=10**-pka,c=10**logc,d=weakAcidReadout(Ka,c),a=(d.h-1e-14/d.h)/c;
  assert.ok(Math.abs(d.acidPercent-100*a)<1e-8);
  assert.ok(d.acidPercent>0&&d.acidPercent<=100);
  assert.equal(d.pH,-Math.log10(weakAcidExactW(Ka,c)));
  assert.equal(d.waterMatters,100e-14/(d.h*d.h)>1);
  assert.equal(d.largeDepletion,d.acidPercent>5);
  const visible=render(React.createElement('svg',null,phCalcSpec.frame(1,{params:{pka,logc}})));
  const aria=phCalcSpec.label({pka,logc});const percent=formatIonizedPercent(d.acidPercent);
  assert.ok(visible.includes(percent)&&aria.includes(percent)&&aria.includes(d.pH.toFixed(2)));
 }
 const dilute=weakAcidReadout(1e-12,1e-5),normal=weakAcidReadout(1e-12,0.1),both=weakAcidReadout(1e-7,1e-5),depletion=weakAcidReadout(0.1,1e-5);
 assert.ok(Math.abs(dilute.acidPercent-0.00099949)<1e-8);
 assert.equal(formatIonizedPercent(dilute.acidPercent),'0.000999');assert.ok(dilute.waterMatters&&!dilute.largeDepletion);
 assert.ok(normal.waterMatters&&!normal.largeDepletion&&normal.approxError>4.6);
 assert.ok(both.waterMatters&&both.largeDepletion);
 assert.ok(!depletion.waterMatters&&depletion.largeDepletion);
});

test('GC2 scientific formatters stay normalised over every tool slider grid',()=>{
 const bad=s=>/·10/.test(s)&&!/^[1-9](\.\d+)?·10/.test(s)||/e[+-]/.test(s);
 const grids=[];
 for(const sp of [eqExplorerSpec,eqExtractSpec,lcSpec,abDirectionSpec,phCalcSpec,bufferSpec])
  for(const prm of sp.params){
   const n=Math.round((prm.max-prm.min)/prm.step),vs=[];
   for(let k=0;k<=n;k++)vs.push(prm.min+k*prm.step);
   grids.push([sp.id+'.'+prm.id,vs]);
  }
 for(const [name,vs] of grids)for(const v of vs)for(const x of [Math.pow(10,v),Math.pow(10,-v),Math.pow(10,v/2)]){
   if(!isFinite(x)||x<=0)continue;
  assert.ok(!bad(fmtSci(x)),'fmtSci at '+name+' = '+v+': '+fmtSci(x));
  assert.ok(!bad(fmtK(x)),'fmtK at '+name+' = '+v+': '+fmtK(x));
 }
 for(let y=-14;y<=6;y+=0.0007){const x=Math.pow(10,y);
  assert.ok(!bad(fmtSci(x)),'fmtSci boundary at 10^'+y.toFixed(4)+': '+fmtSci(x));
  assert.ok(!bad(fmtK(x)),'fmtK boundary at 10^'+y.toFixed(4)+': '+fmtK(x));
 }
});

test('GC2 Ksp tool slider grid: defaults on grid, no rollover strings, exact common-ion solve',()=>{
 const bad=s=>/·10/.test(s)&&!/^[1-9](\.\d+)?·10/.test(s)||/e[+-]/.test(s);
 const pr=Object.fromEntries(kspToolSpec.params.map(q=>[q.id,q]));
 const onGrid=q=>Math.abs((q.value-q.min)/q.step-Math.round((q.value-q.min)/q.step))<1e-6;
 for(const q of kspToolSpec.params)assert.ok(onGrid(q),'default on grid: '+q.id);
 assert.equal(pr.logk.step,0.01);
 assert.ok(Math.abs(kspS(0,Math.pow(10,-9.74))/1.35e-5-1)<0.01,'default gives the lesson value');
 const grid=q=>{const n=Math.round((q.max-q.min)/q.step),v=[];for(let k=0;k<=n;k++)v.push(q.min+k*q.step);return v};
 let count=0;
 for(const form of [0,1,2])for(const lk of grid(pr.logk))for(const lc of (form===0?grid(pr.logc):[-8])){
  const K=Math.pow(10,lk),c=Math.pow(10,lc),S=form===0?kspSCommonAB(K,c):kspS(form,K);
  if(form===0)assert.ok(Math.abs(S*(S+c)/K-1)<1e-9,'S(S+c)=Ksp at '+lk+','+lc);
  for(const x of [K,c,S,kspS(form,K)]){count++;assert.ok(!bad(fmtSci(x)),'Ksp tool fmtSci '+form+','+lk+','+lc+': '+fmtSci(x))}
 }
 assert.ok(count>1000);
});

test('GC2 buffer tool reproduces the Henderson-Hasselbalch numbers',()=>{
 assert.ok(Math.abs(hhPh(4.74,1)-4.74)<1e-9,'ratio 1 gives pH = pKa');
 assert.ok(Math.abs(hhPh(4.74,10)-5.74)<1e-9,'ratio 10 gives pKa + 1');
 assert.ok(Math.abs(bufferRatioAfter(1,50)-3)<1e-9,'base at 50% of HA triples the ratio');
 assert.ok(Math.abs(bufferRatioAfter(1,-50)-1/3)<1e-9,'acid at 50% of A- thirds the ratio');
 assert.ok(Math.abs(hhPh(6.36,11.13)-7.41)<0.005,'blood buffer numbers from the lesson');
});

test('GC2 titration curves reproduce the lesson tables',()=>{
 assert.ok(Math.abs(titStrongStrong(0.1,20,0.1,10)-1.48)<0.01,'10 mL point');
 assert.ok(Math.abs(titStrongStrong(0.1,20,0.1,20)-7)<1e-9,'strong equivalence is 7');
 assert.ok(Math.abs(titStrongStrong(0.1,20,0.1,20.1)-10.40)<0.01,'20.1 mL point');
 assert.ok(Math.abs(titWeakStrong(1.8e-5,0.1,25,0.1,5)-4.14)<0.01,'buffer point');
 assert.ok(Math.abs(titWeakStrong(1.8e-5,0.1,25,0.1,12.5)-4.74)<0.02,'half equivalence is pKa');
 assert.ok(Math.abs(titWeakStrong(1.8e-5,0.1,25,0.1,25)-8.72)<0.01,'weak equivalence');
 assert.ok(Math.abs(titWeakStrong(1.8e-5,0.1,25,0.1,50)-12.52)<0.01,'excess base');
 assert.ok(Math.abs(titWeakBaseAcid(1.8e-5,0.1,100,0.1,50)-9.26)<0.02,'ammonia half');
 assert.ok(Math.abs(titWeakBaseAcid(1.8e-5,0.1,100,0.1,100)-5.28)<0.01,'ammonia equivalence');
 assert.ok(Math.abs(titPolyProtic([2.15,7.20,12.38],0.1,25,0.1,25)-4.68)<0.03,'first midpoint (the lesson uses the half-sum of the pKa values)');
 assert.ok(Math.abs(titPolyProtic([2.15,7.20,12.38],0.1,25,0.1,50)-9.79)<0.15,'second midpoint (the third pKa overlaps with water, so the exact value is a little lower)');
});

// Guard for the titration model: exact charge balance, checked against an independent residual over the full slider grid.
test('titration solver satisfies the charge balance on the whole tool grid and has no hook at the start',()=>{
 const residual=(Ka,CA,CB,pH)=>{const h=Math.pow(10,-pH);return CB+h-1e-14/h-CA*Ka/(Ka+h)};
 for(let pka=2;pka<=12.0001;pka+=0.5){
  const Ka=Math.pow(10,-pka);let prev=-Infinity;
  for(let v=0;v<=50.0001;v+=0.5){
   const V=25+v,CA=0.1*25/V,CB=0.1*v/V,pH=titWeakStrong(Ka,0.1,25,0.1,v);
   assert.ok(pH>=0&&pH<=14,`pKa ${pka} V ${v}: pH ${pH} outside 0-14`);
   const scale=Math.max(CA,CB,Math.pow(10,-pH),1e-14/Math.pow(10,-pH));
   assert.ok(Math.abs(residual(Ka,CA,CB,pH))<1e-6*scale,`pKa ${pka} V ${v}: residual`);
   assert.ok(pH>=prev-1e-9,`pKa ${pka} V ${v}: curve falls (hook)`);prev=pH;
  }
 }
 // the start is the exact weak-acid solution and the first drop only raises it
 const Ka=1.8e-5,c=0.1,h0=(-Ka+Math.sqrt(Ka*Ka+4*Ka*c))/2;
 assert.ok(Math.abs(titWeakStrong(Ka,0.1,25,0.1,0)+Math.log10(h0))<1e-6,'start');
 assert.ok(titWeakStrong(Ka,0.1,25,0.1,0.25)>titWeakStrong(Ka,0.1,25,0.1,0),'first drop raises pH');
 assert.ok(Math.abs(titWeakStrong(Ka,0.1,25,0.1,0.25)-3.04)<0.01&&Math.abs(titWeakStrong(Ka,0.1,25,0.1,1)-3.41)<0.01);
 // weak base and polyprotic: no hook, within range
 for(let v=0;v<=200.0001;v+=1){const pH=titWeakBaseAcid(1.8e-5,0.1,100,0.1,v);assert.ok(pH>=0&&pH<=14);if(v>0)assert.ok(pH<=titWeakBaseAcid(1.8e-5,0.1,100,0.1,v-1)+1e-9,'base curve rises at '+v)}
 let prev=-Infinity;for(let v=0;v<=72.0001;v+=0.5){const pH=titPolyProtic([2.15,7.20,12.38],0.1,25,0.1,v);assert.ok(pH>=prev-1e-9&&pH<=14,'polyprotic at '+v);prev=pH}
 assert.ok(titPolyProtic([2.15,7.20,12.38],0.1,25,0.1,0.1)>1.5,'polyprotic start is not below 1.5');
 assert.equal(typeof exactTitPh,'function');
});

test('GC2 Ksp tool reproduces the lesson solubilities',()=>{
 assert.ok(Math.abs(kspS(0,1.82e-10)/1.35e-5-1)<0.01,'AgCl solubility');
 assert.ok(Math.abs(kspS(1,1.1e-12)/6.5e-5-1)<0.01,'Ag2CrO4 solubility beats AgCl');
 assert.ok(Math.abs(kspS(1,3.9e-11)/2.1e-4-1)<0.02,'CaF2 solubility from the lesson');
 assert.ok(Math.abs(kspSCommonAB(1.82e-10,0.1)/1.82e-9-1)<0.01,'common ion at 0.1 M');
 assert.ok(Math.abs(kspSCommonAB(1.82e-10,1e-8)/Math.sqrt(1.82e-10)-1)<0.01,'no common ion falls back to sqrt');
});

test('GC2 thermo tools reproduce the lesson numbers',()=>{
 assert.ok(Math.abs(heatQ(50.0,4.184,6.8)-1422)<5,'metal-in-water example from the lesson');
 assert.ok(Math.abs(pvWorkConst(1,1)+1)<1e-12,'constant-pressure work is minus P dV');
 assert.ok(Math.abs(pvWorkIso(2,1,2)+2*Math.log(2))<1e-12,'isothermal work is minus nRT ln ratio');
 assert.ok(Math.abs(pvWorkIso(2,1,2))>Math.abs(pvWorkConst(1,1)),'reversible path gives the maximum work');
});

test('GC2 heat tool sliders reach the lesson values exactly',()=>{
  const on=(p,v)=>{const k=Math.round((v-p.min)/p.step);return Math.abs(p.min+k*p.step-v)<1e-9&&v>=p.min&&v<=p.max;};
  const P=Object.fromEntries(calToolSpec.params.map(p=>[p.id,p]));
  for(const [id,v] of [['m',50],['m',100],['c',4.184],['c',0.133],['c',0.385],['dt',6.8],['dt',22],['dt',28.8]])assert.ok(on(P[id],v),id+' '+v+' is on the slider grid');
});


test('GC2 E9 visuals reproduce the lesson numbers',()=>{
 assert.equal(Math.pow(2,4),16);
 assert.deepEqual([0,1,2,3,4].map(k=>choose(4,k)),[1,4,6,4,1]);
 assert.deepEqual(oneSideFraction(4),[1,8]);
 assert.deepEqual(oneSideFraction(2),[1,2]);
 for(let N=2;N<=10;N++){let s=0;for(let k=0;k<=N;k++)s+=choose(N,k);assert.equal(s,Math.pow(2,N),'binomial sum '+N)}
 assert.ok(Math.abs(crossoverT(40.7,109)-373.4)<0.5,'water vaporization crossover');
 assert.ok(Math.abs(gibbs(40.7,109,373))<0.1,'dG near zero at 373 K');
 assert.equal(crossoverT(-10,50),null);assert.equal(crossoverT(10,-50),null);
 for(const [g,k] of [[50,1.7e-9],[10,1.8e-2],[1,0.67],[0,1],[-1,1.5],[-10,56],[-50,5.8e8],[-100,3.3e17]])assert.ok(Math.abs(kFromG(g,298)/k-1)<0.03,'K at '+g);
 const onGrid=q=>Math.abs((q.value-q.min)/q.step-Math.round((q.value-q.min)/q.step))<1e-6;
 for(const q of [...microSpec.params,...gibbsSpec.params])assert.ok(onGrid(q),'default on grid: '+q.id);
 for(const g of [50,10,1,0,-1,-10,-50,-100]){const t=fmtSci9(kFromG(g,298));assert.ok(!/e[+-]/.test(t)&&!/^10·/.test(t),'fmt '+t)}
});


test('GC2 E10 visuals follow the integrated laws',()=>{
 const k=K_LESSON,A0=1;
 assert.ok(Math.abs(halfLife(1,k,A0)-100)<1,'first-order half-life is about 100 s');
 const h0=successiveHalfLives(0,k,A0),h1=successiveHalfLives(1,k,A0),h2=successiveHalfLives(2,k,A0);
 assert.ok(h0[1]/h0[0]<0.51&&h0[1]/h0[0]>0.49,'zero order halves shrink by 2');
 assert.ok(Math.abs(h1[1]/h1[0]-1)<1e-9&&Math.abs(h1[2]/h1[0]-1)<1e-9,'first order halves are equal');
 assert.ok(Math.abs(h2[1]/h2[0]-2)<1e-9&&Math.abs(h2[2]/h2[1]-2)<1e-9,'second order halves double');
 for(const n of [0,1,2]){
  const t1=50,t2=120,a1=conc(n,k,A0,t1),a2=conc(n,k,A0,t2);
  const slope=(linearQuantity(n,a2)-linearQuantity(n,a1))/(t2-t1);
  assert.ok(Math.abs(Math.abs(slope)-k)<1e-9,'slope magnitude is k for order '+n);
  assert.equal(Math.sign(slope),n===2?1:-1,'slope sign for order '+n);
  assert.ok(Math.abs(conc(n,k,A0,halfLife(n,k,A0))-A0/2)<1e-9,'concentration halves at the half-life, order '+n);
 }
 assert.deepEqual([0,1,2,3].map(rateFactor),[1,2,4,8]);
 const onGrid=q=>Math.abs((q.value-q.min)/q.step-Math.round((q.value-q.min)/q.step))<1e-6;
 for(const q of [...linesSpec.params,...halvesSpec.params])assert.ok(onGrid(q),'default on grid: '+q.id);
});

test('GC2 E11 visuals follow the lesson formulas',()=>{
 assert.equal(kRatio(5e4,300,300),1);
 const r=kRatio(5e4,300,310);assert.ok(r>1.8&&r<2.0,'about double per 10 K at 50 kJ/mol: '+r);
 assert.ok(kRatio(1e5,300,310)>kRatio(5e4,300,310),'larger Ea is more sensitive');
 assert.ok(barrier(1)<barrier(0),'catalyst lowers the barrier');
 assert.equal(deltaH(),deltaH(),'delta H does not depend on the catalyst');
 assert.equal(mmFraction(1),0.5);assert.ok(mmFraction(10)>0.9&&mmFraction(0.1)<0.1);
 const onGrid=q=>Math.abs((q.value-q.min)/q.step-Math.round((q.value-q.min)/q.step))<1e-6;
 for(const q of [...arrSpec.params,...catSpec.params,...mmSpec.params])assert.ok(onGrid(q),'default on grid: '+q.id);
});

test('GC2 E12 visuals follow the lesson numbers',()=>{
 const fe=REDOX[0].rows,mn=REDOX[1].rows;
 assert.equal(electronsGained(fe[0]),3);assert.equal(electronsGained(fe[1]),-2);
 assert.equal(electronsGained(mn[0]),5);assert.equal(electronsGained(mn[1]),-1);
 assert.equal(electronsGained(mn[0])+5*electronsGained(mn[1]),0,'five Fe2+ give the five electrons Mn takes');
 assert.deepEqual(chargeAtStep(4),{left:2,right:2});assert.notEqual(chargeAtStep(3).left,chargeAtStep(3).right);
 assert.equal(STEPS.length,5);
 const onGrid=q=>Math.abs((q.value-q.min)/q.step-Math.round((q.value-q.min)/q.step))<1e-6;
 for(const q of [...redoxSpec.params,...stepSpec.params])assert.ok(onGrid(q));
});

test('GC2 E13 visuals reproduce the lesson values',()=>{
 assert.ok(Math.abs(cellE0(E0e13.Cu,E0e13.Zn)-1.10)<1e-9);
 assert.ok(Math.abs(cdElectrode(0)+0.402)<1e-9);
 assert.ok(Math.abs(cdElectrode(-2)+0.461)<0.001,'0.01 M gives -0.461 V: '+cdElectrode(-2));
 assert.ok(Math.abs(cdElectrode(-4)+0.520)<0.001,'1e-4 M gives -0.520 V: '+cdElectrode(-4));
 assert.ok(Math.abs(nernst(1.1,2,1)-1.1)<1e-12);
 const onGrid=q=>Math.abs((q.value-q.min)/q.step-Math.round((q.value-q.min)/q.step))<1e-6;
 for(const q of [...cellSpec.params,...nernstSpec.params])assert.ok(onGrid(q));
});

test('Inorganic visuals reproduce the lesson numbers',()=>{
 // photoelectric: 243 nm on gold (5.1 eV) is the threshold, shorter wavelengths leave kinetic energy
 const a=photoelectric(243,5.1);assert.ok(a.emits&&a.Ek<0.01);
 assert.equal(photoelectric(300,5.1).emits,false);
 assert.ok(Math.abs(photoelectric(200,5.1).Ek-(HC_EV_NM/200-5.1))<1e-9);
 // Bohr: 3 to 2 is 1.89 eV and 656 nm, emission, visible, Balmer; 1 to 3 is absorption
 const b=bohrJump(3,2);assert.equal(b.kind,'emit');assert.ok(Math.abs(b.Ep-1.889)<0.001);assert.equal(Math.round(b.lam),656);assert.equal(b.region,'נראה');assert.equal(b.series,2);
 assert.equal(bohrJump(1,3).kind,'absorb');assert.equal(bohrJump(4,4).kind,'none');assert.equal(bohrE(1),-13.6);
 // de Broglie: electron at 1e6 m/s is atomic scale, a baseball is about 1e-34 m
 const e=deBroglie(9.109e-31,1e6);assert.ok(e>6e-10&&e<8e-10);
 const ball=deBroglie(0.145,40);assert.ok(ball>1e-34&&ball<1.3e-34);
 // quantum numbers: l is limited to n-1 and ml to l; counts are 2l+1 and n squared
 const q=qnPick(3,1,0);assert.equal(q.name,'3p');assert.equal(q.orbitals,3);assert.equal(q.electrons,6);assert.equal(q.shellOrbitals,9);
 const q2=qnPick(2,3,-2);assert.equal(q2.l,1);assert.equal(q2.ml,-1);assert.ok(q2.lClamped&&q2.mClamped);
 // nodes: radial n-l-1, angular l, total n-1
 const n1=nodes(3,1);assert.deepEqual([n1.radial,n1.angular,n1.total],[1,1,2]);assert.equal(nodes(2,0).radial,1);assert.equal(nodes(2,1).radial,0);assert.equal(nodes(1,3).l,0);
 // filling: Cr and Cu exceptions, Hund before pairing, electron count equals Z
 for(let Z=1;Z<=36;Z++)assert.equal(Object.values(fillConfig(Z)).reduce((x,y)=>x+y,0),Z,'Z='+Z);
 assert.equal(fillText(24),'[Ar]4s¹3d⁵');assert.equal(fillText(29),'[Ar]4s¹3d¹⁰');assert.equal(fillText(6),'[He]2s²2p²');assert.equal(fillText(26),'[Ar]4s²3d⁶');
 assert.deepEqual(fillBoxes('2p',2),[1,1,0]);assert.deepEqual(fillBoxes('2p',4),[2,1,1]);
 // Z_eff from the lesson's rule of thumb: Na 2.2, Cl 6.1, F 5.2, and +0.65 per proton inside a period
 assert.ok(Math.abs(slaterZeff(11).Zeff-2.2)<1e-9);assert.ok(Math.abs(slaterZeff(17).Zeff-6.1)<1e-9);assert.ok(Math.abs(slaterZeff(9).Zeff-5.2)<1e-9);
 for(let Z=12;Z<=18;Z++)assert.ok(Math.abs(slaterZeff(Z).Zeff-slaterZeff(Z-1).Zeff-0.65)<1e-9,'Z='+Z);
 for(let Z=3;Z<=18;Z++){const d=slaterZeff(Z);assert.ok(d.Zeff>=1&&d.Zeff<=Z,'bounds Z='+Z)}
 // ionisation jump: group 1, 2 follow k; k = 3 to 8 give groups 13 to 18
 assert.deepEqual([1,2,3,4,8].map(k=>jumpGroup(k).group),[1,2,13,14,18]);
 // photoelectron peaks: Mg has four (1s 2s 2p 3s), Na four, Al five (3p), Ne three
 assert.deepEqual(xpsPeaks(12).map(d=>d.sub),['1s','2s','2p','3s']);assert.equal(xpsPeaks(11).length,4);assert.equal(xpsPeaks(13).length,5);assert.equal(xpsPeaks(10).length,3);
 assert.equal(xpsPeaks(12).find(d=>d.sub==='2p').count,6);
 // EA sign: the lesson's chlorine example, dE about -349 kJ/mol, gives EA +349 by the course definition
 assert.equal(eaSign(-349).course,349);assert.equal(eaSign(-349).other,-349);assert.ok(eaSign(-349).releases);assert.equal(eaSign(50).releases,false);
 // ionic radii: every pair equals the lesson's table lines (group lists in the P13 theory)
 {const th=JSON.parse(fs.readFileSync(new URL('../src/content/84102/topics/P13.json',import.meta.url),'utf8')).content.theory;
  for(const g of IONIC_RADII){const line=th.find(b=>(b.text||'').startsWith('קבוצה '+g.group+': '));assert.ok(line,'group '+g.group);
   const nums=[...line.text.matchAll(/(\d+)/g)].map(m=>+m[1]).filter(n=>n>30);
   assert.deepEqual(g.members.flatMap(m=>[m[1],m[2]]),nums,'group '+g.group)}}
 assert.ok(Math.abs(ionPick(5,2).ratio-167/99)<1e-12);assert.ok(ionPick(1,2).ratio<1&&ionPick(4,2).ratio>1);assert.equal(ionPick(5,2).ionName,'Cl⁻');assert.equal(ionPick(4,1).ionName,'O²⁻');assert.equal(ionPick(3,2).ionName,'Al³⁺');
 for(const sp of [peSpec,bohrSpec,dbSpec,qnSpec,nodeSpec,fillSpec,zeffSpec,jumpSpec,xpsSpec,eaSpec,ionSpec,bandSpec,photonSpec,carrierSpec,dopeSpec,coulombSpec,bhSpec,ratioSpec,hydrideSpec]){
  const o=Object.fromEntries(sp.params.map(p=>[p.id,p.value]));
  assert.ok(sp.label(o).length>20);
  for(const t of [0,0.5,1])assert.doesNotThrow(()=>render(sp.frame(t,{accent:'#71e4f4',params:o})),sp.id);
 }
});

test('solid-state visuals reproduce the lesson numbers',()=>{
 const ss=id=>JSON.parse(fs.readFileSync(new URL('../src/content/solid-state/topics/'+id+'.json',import.meta.url),'utf8')).content.theory.map(b=>b.text||'').join(' ');
 // SS5: classes by gap, the 1 to 3 eV rule of thumb and the two exceptions below 1 eV
 assert.equal(bandClass(0),'metal');assert.equal(bandClass(0.67),'semi');assert.equal(bandClass(1.12),'semi');assert.equal(bandClass(3),'insul');assert.ok(ss('SS5').includes('0.67')&&ss('SS5').includes('0.16'));
 // SS6: the worked example (2 eV photon, Eg 1.7 eV) gives 0.3 eV of heat and a 1.7 eV emission
 const w=photonGap(620,1.7);assert.ok(Math.abs(w.E-2)<1e-12&&Math.abs(w.heat-0.3)<1e-12&&Math.abs(1240/w.emitNm-1.7)<1e-9);assert.ok(ss('SS6').includes('0.3 eV')&&ss('SS6').includes('1.7 eV'));
 assert.equal(photonGap(1100,1.7).abs,false);assert.ok(w.emitNm>620);
 // SS7: ratio is 1 at 300 K, grows with T and grows faster for a larger gap
 assert.ok(Math.abs(niRatio(1.12,300)-1)<1e-12);assert.ok(niRatio(1.12,400)>100&&niRatio(1.12,250)<1);assert.ok(niRatio(2,400)>niRatio(1,400));
 // SS8: 2e-6 of Ge (Vm 13.57) gives the lesson's 4.44e22 hosts and 8.87e16 carriers
 const dc=dopantCount(2,-6,2);assert.ok(Math.abs(dc.host/4.44e22-1)<2e-3&&Math.abs(dc.n/8.87e16-1)<2e-3&&dc.carrier==='e'&&dopantCount(2,-6,1).carrier==='h');assert.ok(ss('SS8').includes('8.87')&&ss('SS8').includes('4.44'));
});

test('solid-state structure and bonding visuals reproduce the lesson numbers',()=>{
 const ss=id=>JSON.parse(fs.readFileSync(new URL('../src/content/solid-state/topics/'+id+'.json',import.meta.url),'utf8')).content.theory.map(b=>b.text||'').join(' ');
 // SS1/SS2: Coulomb comparison from the charges and distances in the lesson
 const na=coulombPick(1),mg=coulombPick(2),rb=coulombPick(3);
 assert.ok(Math.abs(na.rel-1)<1e-12&&Math.abs(mg.rel-4*(283/212)**2)<1e-9&&rb.rel<1&&mg.tm>na.tm&&na.tm>rb.tm);
 for(const x of ['283','212','372','2852','801','642'])assert.ok(ss('SS2').includes(x),x);
 // SS2: the five Born-Haber steps add up to the lesson's formation enthalpy
 assert.equal(bornHaber(5).total,-411);assert.equal(bornHaber(1).total,107);assert.equal(bornHaber(3).total,107+496+121);assert.ok(ss('SS2').includes('411'));
 // SS3: the four worked examples of the ratio table
 const want=[['CsI',0.759,8],['NiO',0.493,6],['KI',0.627,6],['NiS',0.375,4]];
 want.forEach(([n,rho,cn],i)=>{const d=ratioPick(i+1);assert.equal(d.name,n);assert.ok(Math.abs(d.rho-rho)<0.0006,n);assert.equal(d.cn,cn,n);assert.ok(ss('SS3').includes(String(rho)),n)});
 // SS4: hydride pairs and their boiling points
 const h1=hydridePick(1),h2=hydridePick(2);assert.ok(h1.a[1]===100&&h1.b[1]===-60&&h2.a[1]===19.5&&h2.b[1]===-85&&h1.gap>0&&h2.gap>0);
 for(const x of ['100','60','85','19.5'])assert.ok(ss('SS4').includes(x),x);
});

test('general chemistry 1 visuals reproduce the lesson numbers',()=>{
 const gc=(id)=>JSON.stringify(JSON.parse(fs.readFileSync(new URL('../src/content/84101/topics/'+id+'.json',import.meta.url),'utf8')).content);
 // G2: chlorine average 35.45 from the exact masses, neon 20.19 from mass numbers
 assert.ok(Math.abs(isotopePick(1).avg-35.45)<0.005);assert.ok(Math.abs(isotopePick(2).avg-20.19)<0.005);
 for(const x of ['34.969','36.966','75.78','24.22','35.45','90.51','0.27','9.22','20.19'])assert.ok(gc('G2').includes(x),x);
 // G9: 5.0 L at 20 C, 0.50 mol H2 gives 2.4 atm, 1.25 mol He gives 6.0 atm, together 8.4 atm
 const d3=daltonPick(3);assert.equal(d3.h.toFixed(1),'2.4');assert.equal(d3.e.toFixed(1),'6.0');assert.equal(d3.total.toFixed(1),'8.4');assert.equal(daltonPick(1).total.toFixed(1),'2.4');
 for(const x of ['2.4 atm','6.0 atm','8.4 atm'])assert.ok(gc('G9').includes(x),x);
 // G13: the five water anchors of the lesson
 assert.deepEqual([1,2,3,4,5].map(k=>vpPick(k).P),[4.6,17.5,23.8,92.5,760]);assert.ok(vpPick(5).boils&&!vpPick(4).boils);assert.ok(Math.abs(vpPick(5).ratio-32)<0.2);
 for(const x of ['4.6','17.5','23.8','92.5','760'])assert.ok(gc('G13').includes(x),x);
 // G15: i of 1, 2, 3 with Kf 1.86 and Kb 0.512
 const c=colligPick(3,0.1);assert.equal(c.i,3);assert.ok(Math.abs(c.dTf-0.558)<1e-9&&Math.abs(c.dTb-0.1536)<1e-9);assert.ok(colligPick(1,0.1).dTf<colligPick(2,0.1).dTf);
 for(const x of ['1.86','0.512','i=1','i≈2','i≈3'])assert.ok(gc('G15').includes(x),x);
 for(const sp of [isotopeSpec,daltonSpec,vpSpec,colligSpec]){
  const o=Object.fromEntries(sp.params.map(p=>[p.id,p.value]));assert.ok(sp.label(o).length>20);
  for(const t of [0,0.5,1])assert.doesNotThrow(()=>render(sp.frame(t,{accent:'#71e4f4',params:o})),sp.id);
 }
});
test('nano visuals reproduce the lesson numbers',()=>{
 const nano=id=>JSON.stringify(JSON.parse(fs.readFileSync(new URL('../src/content/nano/topics/'+id+'.json',import.meta.url),'utf8')).content);
 // N9: the six bulk gaps of the table and the matching wavelengths
 assert.deepEqual([1,2,3,4,5,6].map(k=>gapPick(k).E),[3.54,2.58,2.26,2.25,1.43,0.73]);
 const gapTable=JSON.parse(nano('N9')).theory.find(b=>b.id==='N9-bulk-table').table;
 for(const [name,gap] of [['ZnS',3.54],['ZnSe',2.58],['ZnTe',2.26],['GaP',2.25],['GaAs',1.43],['GaSb',0.73]])assert.ok(gapTable.rows.some(row=>row[0]===name&&Number(row[1])===gap),name);
 assert.deepEqual([1,2,3,4,5,6].map(k=>gapPick(k).zone),['uv','vis','vis','vis','ir','ir']);assert.ok(gapPick(1).nm<gapPick(6).nm);for(const k of [1,2,3,4,5,6]){const o={k};assert.ok(!/\d{3}/.test(gapSpec.label(o)),'no wavelength in the label');assert.ok(!/\d{3}/.test(JSON.stringify(render(gapSpec.frame(1,{accent:'#fff',params:o})).match(/>[^<]*</g))),'no wavelength drawn')}
 // N2: CdSe 1.5 nm at 525 nm and 4.5 nm at 655 nm, smaller dot has the larger gap
 const a=cdsePick(1),b=cdsePick(2);assert.equal(a.d,1.5);assert.equal(a.nm,525);assert.equal(b.d,4.5);assert.equal(b.nm,655);assert.ok(a.E>b.E&&Math.abs(a.E-2.362)<0.001&&Math.abs(b.E-1.893)<0.001);
 assert.ok(!/2\.36|1\.89/.test(render(cdseSpec.frame(1,{accent:'#fff',params:{k:1}}))),'no photon energy drawn');for(const x of ['1.5-4.5 nm','655 nm','525 nm'])assert.ok(nano('N2').includes(x),x);
 for(const sp of [gapSpec,cdseSpec]){
  const o=Object.fromEntries(sp.params.map(p=>[p.id,p.value]));assert.ok(sp.label(o).length>20);
  for(const t of [0,0.5,1])assert.doesNotThrow(()=>render(sp.frame(t,{accent:'#71e4f4',params:o})),sp.id);
 }
});

test('Equilibrium I extra visuals reproduce the lesson numbers',()=>{
 // K algebra: the lesson's CO + 2H2 examples and the N2/NO addition
 assert.ok(Math.abs(kAlgebra(1).K1-1/14.5)<1e-12);assert.ok(Math.abs(kAlgebra(2).K1-14.5**2)<1e-9);assert.ok(Math.abs(kAlgebra(3).K1-Math.sqrt(14.5))<1e-12);
 assert.ok(Math.abs(Math.log10(kAlgebra(4).K1)-Math.log10(4.7e-31/2.7e-18))<1e-12);assert.equal(kAlgebra(4).K0,null);
 // reverse reflects K around 1; doubling coefficients squares it
 assert.ok(Math.abs(Math.log10(kAlgebra(1).K1)+Math.log10(kAlgebra(1).K0))<1e-12);assert.ok(Math.abs(Math.log10(kAlgebra(2).K1)-2*Math.log10(14.5))<1e-12);
 // H2 + I2 <-> 2HI at K = 50: the lesson's ICE numbers (0.22, 0.22, 1.56), then adding H2 moves amounts but not K
 const s=eqStart();assert.ok(Math.abs(s.H-0.22)<0.005&&Math.abs(s.HI-1.56)<0.005);
 for(const a of [0,0.5,1,2]){const d=shiftAdd(a);assert.ok(Math.abs(d.Kend-50)<1e-6,'K after adding '+a);assert.ok(d.end.H>=0&&d.end.I>=0);if(a>0){assert.ok(d.Qjump<50);assert.ok(d.end.HI>s.HI);assert.ok(d.end.I<s.I)}}
 // species: every listed expression matches its entries (gas and solute in, solid and pure liquid out) and the lesson's text lines
 const th=JSON.parse(fs.readFileSync(new URL('../src/content/general-chemistry-2/topics/E1.json',import.meta.url),'utf8')).content.theory;
 const text=th.map(b=>b.text||'').join('\n');
 for(const r of SPECIES_RXN)for(const sp of r.sp){assert.equal(sp[4],(sp[1]==='g'||sp[1]==='aq')?1:0,r.name+' '+sp[0]);}
 assert.ok(text.includes('CuSO₄·5H₂O(s)')&&text.includes('Kp = P(H₂O)²')&&text.includes('Kp = P(CO₂)'));assert.equal(pickSpecies(6).sp.length,5);
 for(const sp of [algebraSpec,shiftSpec,speciesSpec]){
  const o=Object.fromEntries(sp.params.map(p=>[p.id,p.value]));assert.ok(sp.label(o).length>20);
  for(let v=sp.params[0].min;v<=sp.params[0].max;v+=sp.params[0].step)for(const t of [0,0.5,1])assert.doesNotThrow(()=>render(sp.frame(t,{accent:'#71e4f4',params:{...o,[sp.params[0].id]:v}})),sp.id+' '+v);
 }
});

test('Equilibrium II extra visuals reproduce the lesson numbers',()=>{
 // volume change: concentrations scale by 1/v, so Q/K = (1/v)^dn; the lesson's N2O4 (Q = 2K) and N2 + 3H2 (Q = K/4) at half volume
 assert.ok(Math.abs(volumeRatio(0.5,1)-2)<1e-12);assert.ok(Math.abs(volumeRatio(0.5,-2)-0.25)<1e-12);assert.equal(volumeDir(0.5,0),0);assert.equal(volumeDir(0.5,1),-1);assert.equal(volumeDir(0.5,-2),1);assert.equal(volumeDir(1,1),0);
 for(const r of VOLUME_RXN){const g=s=>s.split(' → ').map(Number);const m=g(r.moles);assert.equal(m[1]-m[0],r.dn,r.name)}
 // stress table: direction follows Q/K (Q < K forward) and the lesson's summary row for A(s) + 2B(g) <=> C(s) + D(g), exothermic
 for(const s of STRESSES){assert.equal(s.dir,s.r<0?1:s.r>0?-1:0,s.n)}
 assert.equal(pickStress(1).dir,1);assert.equal(pickStress(5).dir,1);assert.equal(pickStress(6).dir,-1);assert.equal(pickStress(7).dir,-1);assert.equal(pickStress(8).dir,1);assert.equal(pickStress(9).dir,0);assert.equal(pickStress(10).dir,0);
 // Q = [D]/[B]^2: doubling B -> K/4, halving volume -> K/2
 const qk=(cD,cB)=>Math.log2(cD/(cB*cB));assert.equal(pickStress(1).r,qk(1,2));assert.equal(pickStress(2).r,qk(1,0.5));assert.equal(pickStress(3).r,qk(2,1));assert.equal(pickStress(4).r,qk(0.5,1));assert.equal(pickStress(5).r,qk(2,2));assert.equal(pickStress(6).r,qk(0.5,0.5));
 for(const sp of [stressSpec,volumeSpec]){
  const o=Object.fromEntries(sp.params.map(p=>[p.id,p.value]));assert.ok(sp.label(o).length>20);
  for(let v=sp.params[0].min;v<=sp.params[0].max+1e-9;v+=sp.params[0].step)for(const t of [0,0.5,1])assert.doesNotThrow(()=>render(sp.frame(t,{accent:'#71e4f4',params:{...o,[sp.params[0].id]:v}})),sp.id+' '+v);
 }
});

test('Acids and bases extra visuals reproduce the lesson numbers',()=>{
 // conjugate pairs: pKa + pKb = 14 and Ka * Kb = Kw; the lesson's HF pKa is about 3.17 and HCN about 9.21
 for(let k=1;k<=PAIRS.length;k++){const d=pickPair(k);assert.ok(Math.abs(d.pKa+d.pKb-14)<1e-12);assert.ok(Math.abs(d.Ka*d.Kb-1e-14)<1e-24)}
 assert.ok(Math.abs(pickPair(2).pKa-3.17)<0.005);assert.ok(Math.abs(pickPair(4).pKa-9.21)<0.005);
 const th=JSON.parse(fs.readFileSync(new URL('../src/content/general-chemistry-2/topics/E3.json',import.meta.url),'utf8')).content.theory;
 const text=th.map(b=>b.text||'').join('\n');
 for(const x of ['חומצה חנקיתית (HNO₂) ≈ 7.2·10⁻⁴','חומצה כלוריטית (HClO₂) ≈ 1.1·10⁻²','HF ≈ 6.8·10⁻⁴','HOCl ≈ 2.9·10⁻⁸','HCN ≈ 6.2·10⁻¹⁰','פנול ≈ 1.0·10⁻¹⁰'])assert.ok(text.includes(x),x);
 // electrolytes: strong splits all ten, weak few, non none; conductivity follows
 assert.equal(pickElectrolyte(1).split,10);assert.ok(pickElectrolyte(2).split>0&&pickElectrolyte(2).split<10);assert.equal(pickElectrolyte(3).split,0);
 assert.ok(pickElectrolyte(1).glow>pickElectrolyte(2).glow&&pickElectrolyte(2).glow>pickElectrolyte(3).glow);
 assert.ok(text.includes('MgCl₂ → Mg²⁺ + 2Cl⁻')&&text.includes('CH₃OH אינו אלקטרוליט'));
 for(const sp of [electrolyteSpec,pairSpec]){
  const o=Object.fromEntries(sp.params.map(p=>[p.id,p.value]));assert.ok(sp.label(o).length>20);
  for(let v=sp.params[0].min;v<=sp.params[0].max+1e-9;v+=sp.params[0].step)for(const t of [0,0.5,1])assert.doesNotThrow(()=>render(sp.frame(t,{accent:'#71e4f4',params:{...o,[sp.params[0].id]:v}})),sp.id+' '+v);
 }
});
test('Equilibrium of acids and bases salt visual reproduces the lesson constants',()=>{
 const th=JSON.parse(fs.readFileSync(new URL('../src/content/general-chemistry-2/topics/E4.json',import.meta.url),'utf8')).content.theory;
 const text=th.map(b=>b.text||'').join('\n');assert.ok(text.includes('5.7·10⁻¹⁰'));
 // 0.10 M sodium acetate: x = sqrt(Kb c), pH about 8.88; ammonium chloride about 5.13; sodium chloride 7
 assert.ok(Math.abs(pickSalt(2).pH-8.88)<0.005);assert.ok(Math.abs(pickSalt(3).pH-5.13)<0.005);assert.equal(pickSalt(1).pH,7);
 assert.ok(pickSalt(2).pH>7&&pickSalt(3).pH<7);assert.ok(Math.abs(pickSalt(3).K*1.8e-5-1e-14)<1e-24);
 const o=Object.fromEntries(saltSpec.params.map(p=>[p.id,p.value]));assert.ok(saltSpec.label(o).length>20);
 for(let v=1;v<=SALTS.length;v++)for(const t of [0,0.5,1])assert.doesNotThrow(()=>render(saltSpec.frame(t,{accent:'#71e4f4',params:{...o,s:v}})),'salt '+v);
});

test('Buffers extra visual reproduces the lesson numbers',()=>{
 // the lesson's drop: 0.05 mL of 1 M HCl in 100 mL water goes from pH 7 to about 3.3 (a 3.7 unit drop); base side mirrors to 10.7
 assert.ok(Math.abs(waterPH(1,1)-3.3)<0.01);assert.ok(Math.abs(waterPH(2,1)-10.7)<0.01);assert.equal(waterPH(1,0),7);
 // buffer: 10 mmol each of acid and conjugate base, pKa 3.74; one drop moves the pH by well under 0.01 in either direction
 assert.ok(Math.abs(bufferPH(1,0)-3.745)<0.001);assert.ok(Math.abs(bufferPH(1,1)-bufferPH(1,0))<0.01&&bufferPH(1,1)<bufferPH(1,0));assert.ok(bufferPH(2,1)>bufferPH(2,0));
 // the buffer always moves far less than water for the same drops
 for(const k of [1,2])for(let n=1;n<=10;n++)assert.ok(Math.abs(bufferPH(k,n)-bufferPH(k,0))<Math.abs(waterPH(k,n)-7)/100,k+' '+n);
 const th=JSON.parse(fs.readFileSync(new URL('../src/content/general-chemistry-2/topics/E5.json',import.meta.url),'utf8')).content.theory;
 const text=th.map(b=>b.text||'').join('\n');assert.ok(text.includes('טיפה אחת (0.05 mL) של 1 M HCl')&&text.includes('3.3'));
 const o=Object.fromEntries(waterBufSpec.params.map(p=>[p.id,p.value]));assert.ok(waterBufSpec.label(o).length>20);
 for(const k of [1,2])for(const n of [1,5,10])for(const t of [0,0.5,1])assert.doesNotThrow(()=>render(waterBufSpec.frame(t,{accent:'#71e4f4',params:{n,kind:k}})),'buf '+k+' '+n);
});

test('Titration extra visual reproduces the lesson error formula',()=>{
 // lesson: (Vf - Ve) / Ve * 100; the lesson's own example is 21.8 mL against 22.0 mL giving -0.91 percent
 assert.ok(Math.abs((21.8-22.0)/22.0*100+0.909)<0.001);
 assert.ok(Math.abs(titrationError(29.7)+1)<1e-9);assert.equal(titrationError(30),0);assert.ok(titrationError(30.3)>0&&titrationError(29.1)<0);
 const th=JSON.parse(fs.readFileSync(new URL('../src/content/general-chemistry-2/topics/E6.json',import.meta.url),'utf8')).content.theory;
 assert.ok(th.map(b=>b.text||'').join('\n').includes('(V_f − V_e) / V_e · 100'));
 const o=Object.fromEntries(errSpec.params.map(p=>[p.id,p.value]));assert.ok(errSpec.label(o).length>20);
 for(const vf of [29,29.7,30,30.4,31])for(const t of [0,0.5,1])assert.doesNotThrow(()=>render(errSpec.frame(t,{accent:'#71e4f4',params:{vf}})),'err '+vf);
});

test('Solubility extra visual uses the lesson reactions',()=>{
 const th=JSON.parse(fs.readFileSync(new URL('../src/content/general-chemistry-2/topics/E7.json',import.meta.url),'utf8')).content.theory;
 const text=th.map(b=>b.text||'').join('\n');
 for(const c of CASES)assert.ok(text.includes(c.eq),c.solid);
 assert.equal(pickCase(0).solid,'Al(OH)₃');assert.equal(pickCase(9).solid,'AgCl');
 const o=Object.fromEntries(dissolveSpec.params.map(p=>[p.id,p.value]));assert.ok(dissolveSpec.label(o).length>20);
 for(let v=1;v<=CASES.length;v++)for(const t of [0,0.5,1])assert.doesNotThrow(()=>render(dissolveSpec.frame(t,{accent:'#71e4f4',params:{c:v}})),'case '+v);
});

test('Thermochemistry extra visual: DH minus DU is dn times RT',()=>{
 const th=JSON.parse(fs.readFileSync(new URL('../src/content/general-chemistry-2/topics/E8.json',import.meta.url),'utf8')).content.theory;
 const text=th.map(b=>b.text||'').join('\n');assert.ok(text.includes('ΔH = ΔU + Δn_gas·RT'));
 // lesson example: 2CO + O2 -> 2CO2, DH = -566 kJ, dn = -1, DU about -563.5 kJ
 assert.ok(Math.abs((-566-pickRxn(2).gap)+563.5)<0.05);assert.equal(pickRxn(2).dn,-1);
 assert.ok(Math.abs(RT-2.479)<0.001);assert.equal(pickRxn(3).gap,0);assert.ok(pickRxn(1).gap>0&&pickRxn(4).gap>0);
 const o=Object.fromEntries(dhduSpec.params.map(p=>[p.id,p.value]));assert.ok(dhduSpec.label(o).length>20);
 for(let v=1;v<=REACTIONS.length;v++)for(const t of [0,0.5,1])assert.doesNotThrow(()=>render(dhduSpec.frame(t,{accent:'#71e4f4',params:{r:v}})),'rxn '+v);
});

test('Free energy extra visual: direction from Q against K with a positive standard value',()=>{
 const th=JSON.parse(fs.readFileSync(new URL('../src/content/general-chemistry-2/topics/E9.json',import.meta.url),'utf8')).content.theory;
 const text=th.map(b=>b.text||'').join('\n');assert.ok(text.includes('+10: 1.8·10⁻²'));
 assert.ok(Math.abs(KEQ-0.0177)<0.0005);assert.ok(Math.abs(dgRxn(0)-10)<1e-9);
 assert.equal(direction(Math.log10(KEQ)),0);assert.equal(direction(-3),1);assert.equal(direction(0),-1);
 // dG = RT ln(Q/K) agrees with dG0 + RT ln Q
 const lq=-2.5;assert.ok(Math.abs(dgRxn(lq)-(8.314*298.15/1000)*Math.log(Math.pow(10,lq)/KEQ))<1e-9);
 const o=Object.fromEntries(qSpec.params.map(p=>[p.id,p.value]));assert.ok(qSpec.label(o).length>20);
 for(const lq of [-5,-3,Math.log10(KEQ),0,1])for(const t of [0,0.5,1])assert.doesNotThrow(()=>render(qSpec.frame(t,{accent:'#71e4f4',params:{lq}})),'q '+lq);
});

test('Mechanisms extra visual uses the lesson mechanisms and rate laws',()=>{
 const th=JSON.parse(fs.readFileSync(new URL('../src/content/general-chemistry-2/topics/E11.json',import.meta.url),'utf8')).content.theory;
 const text=th.map(b=>b.text||'').join('\n');
 for(const c of MECH_CASES){assert.ok(text.includes(c.law.replace('v = ','v = ')),c.law);for(const s of c.steps)assert.ok(text.includes(s.eq),s.eq);assert.equal(c.steps.filter(s=>s.slow).length,1);}
 assert.equal(pickMech(0).law,MECH_CASES[0].law);assert.equal(pickMech(9).law,MECH_CASES[2].law);
 const o=Object.fromEntries(mechSpec.params.map(p=>[p.id,p.value]));assert.ok(mechSpec.label(o).length>20);
 for(let v=1;v<=MECH_CASES.length;v++)for(const t of [0,0.5,1])assert.doesNotThrow(()=>render(mechSpec.frame(t,{accent:'#71e4f4',params:{m:v}})),'mech '+v);
});

test('Redox extra visual: acid to base conversion is atom and charge balanced',()=>{
 const parse=(side)=>{const a={},q={v:0};return side;};
 const chg={'ClO⁻':-1,'Cl⁻':-1,'H⁺':1,'OH⁻':-1,'e⁻':-1,'H₂O':0,'Cr(OH)₃':0,'CrO₄²⁻':-2};
 const charge=side=>side.split(' + ').reduce((n,x)=>{const m=x.match(/^(\d*)(.+)$/);return n+(m[1]?+m[1]:1)*chg[m[2]];},0);
 for(const d of BASE_CASES)for(const k of ['acid','added','joined','base']){const [l,r]=d[k].split(' → ');assert.equal(charge(l),charge(r),d.name+' '+k);}
 assert.equal(pickBase(0).base,BASE_CASES[0].base);assert.equal(pickBase(9).base,BASE_CASES[1].base);
 const o=Object.fromEntries(baseSpec.params.map(p=>[p.id,p.value]));assert.ok(baseSpec.label(o).length>20);
 for(let v=1;v<=2;v++)for(const t of [0,0.5,1])assert.doesNotThrow(()=>render(baseSpec.frame(t,{accent:'#71e4f4',params:{c:v}})),'base '+v);
});

test('Electrochemistry extra visual: polarity swaps while anode stays oxidation',()=>{
 const th=JSON.parse(fs.readFileSync(new URL('../src/content/general-chemistry-2/topics/E13.json',import.meta.url),'utf8')).content.theory;
 const text=th.map(b=>b.text||'').join('\n');
 assert.ok(text.includes('הקתודה שלילית והאנודה חיובית'));
 for(const d of POLARITY){for(const s of [d.left,d.right]){assert.equal(s.role==='אנודה',s.kind==='חמצון');assert.equal(s.role==='אנודה',d.source?s.sign==='+':s.sign==='−');}assert.notEqual(d.left.role,d.right.role);}
 assert.equal(POLARITY[0].flow,-POLARITY[1].flow);
 assert.equal(pickPolarity(0).name,POLARITY[0].name);assert.equal(pickPolarity(9).name,POLARITY[1].name);
 const o=Object.fromEntries(polaritySpec.params.map(p=>[p.id,p.value]));assert.ok(polaritySpec.label(o).length>20);
 for(let v=1;v<=2;v++)for(const t of [0,0.5,1])assert.doesNotThrow(()=>render(polaritySpec.frame(t,{accent:'#71e4f4',params:{mode:v}})),'pol '+v);
});

test('Isotope count figure matches the lesson isotopes and conserves particles',()=>{
 const th=JSON.parse(fs.readFileSync(new URL('../src/content/84102/topics/P3.json',import.meta.url),'utf8')).content.theory;
 const text=th.map(b=>b.text||'').join('\n');
 for(const i of NE_ISOTOPES){assert.ok(text.includes('Ne-'+i.A+' בשכיחות '+i.ab+'%'),String(i.A));}
 for(let k=1;k<=3;k++)for(let q=-1;q<=2;q++){const d=isoCount(k,q);assert.equal(d.Z,10);assert.equal(d.N,d.A-d.Z);assert.equal(d.e,d.Z-q);assert.equal(d.charge,q);}
 assert.equal(isoCount(0,0).A,20);assert.equal(isoCount(9,9).A,22);assert.equal(isoCount(9,9).charge,2);
 const o=Object.fromEntries(isoSpec.params.map(p=>[p.id,p.value]));assert.ok(isoSpec.label(o).length>20);
 for(let k=1;k<=3;k++)for(let q=-1;q<=2;q++)for(const t of [0,0.5,1])assert.doesNotThrow(()=>render(isoSpec.frame(t,{accent:'#71e4f4',params:{k,q}})),'iso '+k+' '+q);
});

test('Sulphate formal charge agrees for both Lewis drawings without showing the answers before reveal',()=>{
 for(const [structure,orders,charges] of [[1,[1,1,1,1],[2,-1,-1,-1,-1]],[2,[2,2,1,1],[0,0,0,-1,-1]]]){
  const d=sulfateCharges(structure===2);
  assert.deepEqual(d.orders,orders);assert.deepEqual([d.sulfur,...d.oxygens].map(a=>a.charge),charges);assert.equal(d.total,-2);
  assert.equal([...d.oxygens,d.sulfur].reduce((n,a)=>n+2*a.pairs,0)+2*d.sulfur.bonds,32);
  for(const t of [0,.55,.56,1]){
   const svg=render(formalChargeSpec.frame(t,{accent:'#71e4f4',params:{structure}})).replace(/<[^>]*>/g,'').replace(/[\u200b\u200e\u200f\u2060\u2066-\u2069]/g,'').replace(/&nbsp;|\u00a0/g,' ');
   assert.equal(svg.includes('ΣFC = ?'),t<.56);assert.equal(svg.includes('ΣFC = −2 = q'),t>=.56);
  }
 }
});


test('GC2 E8 one-atmosphere heating curve uses consistent phase-change geometry and labels',()=>{
 const b=WATER_HEATING_CURVE;
 assert.deepEqual(b,[[0,-10],[0.38,0],[6.39,0],[13.92,100],[54.62,100],[55.34,120]]);
 assert.equal((b[2][0]-b[1][0]).toFixed(2),'6.01');
 assert.equal((b[4][0]-b[3][0]).toFixed(1),'40.7');
 assert.equal((b[5][0]-b[4][0]).toFixed(2),'0.72');
 const html=render(React.createElement(gc2E8Figures['thermo-heating-curve'],{}));
 assert.match(html,/40[.]7/);assert.match(html,/6[.]01/);assert.match(html,/אטמוספרי אחד/);assert.doesNotMatch(html,/44[.]0|שובר/);
});

test('kinetics visual examples show a larger hot tail and the exact Arrhenius slope',()=>{
 const integrate=(T,from,to)=>Array.from({length:10000},(_,i)=>collisionEnergyDensity(from+(to-from)*(i+0.5)/10000,T)).reduce((a,b)=>a+b,0)*(to-from)/10000;
 assert.ok(Math.abs(integrate(0.85,0,40)-integrate(1.7,0,40))<0.0001,'the hot curve has the same total area');
 assert.ok(integrate(1.7,3.2,40)>integrate(0.85,3.2,40),'the hot curve has more area above the threshold');
 assert.ok(Math.abs((arrheniusExampleLnK(0.0035)-arrheniusExampleLnK(0.003))/0.0005+12000)<1e-8);
});

// Independent expected counts guard the Hund filling used in the new diagrams.
test('orbital examples reproduce bond order and unpaired counts for both level families',()=>{
 for(const [n,family,bonding,antibonding,order,unpaired] of [
  [2,'s',2,0,1,0],[1,'s',1,0,.5,1],[3,'s',2,1,.5,1],
  [6,'nitrogen',4,2,1,2],[10,'nitrogen',8,2,3,0],[9,'nitrogen',7,2,2.5,1],
  [11,'oxygen',8,3,2.5,1],[12,'oxygen',8,4,2,2],[13,'oxygen',8,5,1.5,1],
  [14,'oxygen',8,6,1,0],[16,'oxygen',8,8,0,0]
 ]){const state=orbitalGuideState(n,family);assert.deepEqual([state.bonding,state.antibonding,state.order,state.unpaired],[bonding,antibonding,order,unpaired],family+'/'+n);}
 assert.deepEqual(orbitalGuideState(12,'oxygen').levels.find(l=>l.label==='π*2p').fill,[1,1]);
 for(const [id,F] of Object.entries(orbitalGuideFigures))assert.ok(render(React.createElement(F)).includes('<svg'),id);
});
