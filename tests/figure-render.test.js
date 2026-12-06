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
 entryPoints:['figures-gc1.jsx','figures-radii.jsx','figures-lewis.jsx','figures-vsepr.jsx','figures-mo.jsx','figures-mo-hetero.jsx','figures-gc2-visual.jsx'].map(f=>'src/'+f),
 outdir:tmp,bundle:true,format:'esm',platform:'node',logLevel:'silent',
 jsxFactory:'bidiElement',jsxFragment:'React.Fragment',external:['react'],
});
const {Figure:Gc1Figure}=await import(path.join(tmp,'figures-gc1.js'));
const {radiiFigures}=await import(path.join(tmp,'figures-radii.js'));
const {lewisFigures}=await import(path.join(tmp,'figures-lewis.js'));
const {vseprFigures}=await import(path.join(tmp,'figures-vsepr.js'));
const {moFigures}=await import(path.join(tmp,'figures-mo.js'));
const {heteroMoFigures}=await import(path.join(tmp,'figures-mo-hetero.js'));
const {gc2VisualFigures,qLeft,lcSolve,eqExtent,abDirectionK,abDirectionGap,fmtK}=await import(path.join(tmp,'figures-gc2-visual.js'));
fs.rmSync(tmp,{recursive:true,force:true});

const mainSrc=fs.readFileSync(new URL('../src/main.jsx',import.meta.url),'utf8');
test('the test resolver mirrors the production chain in main.jsx',()=>{
 assert.ok(mainSrc.includes('radiiFigures[props.id]||gc2VisualFigures[props.id]||lewisFigures[props.id]||vseprFigures[props.id]||moFigures[props.id]||heteroMoFigures[props.id]'),
  'main.jsx resolver chain changed; update figure-render.test.js to match');
});
const resolve=id=>radiiFigures[id]||gc2VisualFigures[id]||lewisFigures[id]||vseprFigures[id]||moFigures[id]||heteroMoFigures[id];

test('every topic-inline figure resolves and renders to an svg',()=>{
 const ids=[];
 for(const c of catalogue.courses)for(const t of c.topics)for(const b of t.content.theory)if(b.style==='Figure')ids.push([c.id+'/'+t.id+'/'+b.id,b.figure]);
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

test('figure colour keys all exist in the shared palette C',()=>{
 const core=fs.readFileSync(new URL('../src/figures-core.jsx',import.meta.url),'utf8');
 const m=core.match(/export const C=\{([^}]*)\}/);
 assert.ok(m,'palette C found in figures-core.jsx');
 const keys=new Set([...m[1].matchAll(/([A-Za-z]+):/g)].map(x=>x[1]));
 const dir=path.join(process.cwd(),'src');
 for(const f of fs.readdirSync(dir).filter(f=>f.endsWith('.jsx'))){
  const src=fs.readFileSync(path.join(dir,f),'utf8');
  if(!src.includes('figures-core'))continue;
  for(const u of src.matchAll(/\bC\.([A-Za-z]+)/g))assert.ok(keys.has(u[1]),f+' uses undefined colour key C.'+u[1]);
 }
});
