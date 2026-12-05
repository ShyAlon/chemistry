import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
const render=n=>renderToStaticMarkup(n);
const svg=x=>React.createElement('svg',null,x);

// P15 stepped MO figures: every frame renders, the finished frame matches the lesson's numbers,
// and the stage labels never contradict the frame (O2 family: BO 2, 1, 0 for O2, F2, Ne2).
const tmp=fs.mkdtempSync(path.join(process.cwd(),'.moseries-'));
const esbuild=await import('esbuild');
await esbuild.build({entryPoints:['src/figures-mo-series.jsx'],outdir:tmp,bundle:true,format:'esm',platform:'node',logLevel:'silent',jsxFactory:'bidiElement',jsxFragment:'React.Fragment',external:['react','react-dom']});
const m=await import(path.join(tmp,'figures-mo-series.js'));
fs.rmSync(tmp,{recursive:true,force:true});
const text=(spec,t,params)=>render(svg(spec.frame(t,{accent:'#71e4f4',params}))).replace(/<[^>]+>/g,' ').replace(/[\u2066-\u2069]/g,'').replace(/\s+/g,' ');
const ts=[0,0.1,0.25,0.34,0.5,0.67,0.8,0.99,1];
test('every frame of every option renders',()=>{
 for(const [spec,opts] of [[m.moFillSpec,[{mol:0},{mol:1},{mol:2}]],[m.moOverlapSpec,[{phase:0},{phase:1}]],[m.moSeriesSpec,[{mol:0},{mol:1},{mol:2},{mol:3}]]])
  for(const p of opts){
   for(const t of ts)assert.ok(render(svg(spec.frame(t,{accent:'#71e4f4',params:p}))).includes('<'));
   assert.ok(spec.label(p).length>20);
   spec.stages.forEach((_,i)=>assert.ok((spec.stageLabel?spec.stageLabel(i,p):spec.stages[i].label).length>2));
  }
});
test('O2 family finished frames match the lesson',()=>{
 assert.match(text(m.moFillSpec,1,{mol:0}),/BO = \(8 − 4\) \/ 2 = 2/);assert.match(text(m.moFillSpec,1,{mol:0}),/2 unpaired/);
 assert.match(text(m.moFillSpec,1,{mol:1}),/BO = \(8 − 6\) \/ 2 = 1/);assert.match(text(m.moFillSpec,1,{mol:1}),/0 unpaired/);
 assert.match(text(m.moFillSpec,1,{mol:2}),/BO = \(8 − 8\) \/ 2 = 0/);
 // a half-filled frame must not show a bond order as if it were final
 for(const mol of [0,1,2])for(const t of [0.25,0.5,0.75,0.9])assert.doesNotMatch(text(m.moFillSpec,t,{mol}),/BO =/,'no running BO at t='+t);
 for(const mol of [0,1,2,3])for(const t of [0,0.5,0.67,0.9])assert.doesNotMatch(text(m.moSeriesSpec,t,{mol}),/BO =/,'series: no BO before the finished frame');
});
test('Hund: the first pi* electrons stay unpaired before pairing',()=>{
 // O2 stage ends: 2,4,6,8,10,12 electrons; n=11 does not exist, so check n=8 and n=10 directly.
 assert.match(text(m.moFillSpec,11/12,{mol:0}),/1 unpaired/);
 assert.match(m.moFillSpec.stageLabel(5,{mol:0}),/הונד|π\*2p/);
});
test('s-block series: H2 and Li2 bond order 1, He2 and Be2 bond order 0',()=>{
 for(const [mol,bo] of [[0,1],[1,0],[2,1],[3,0]])assert.match(text(m.moSeriesSpec,1,{mol}),new RegExp('= '+bo+'(?!\\.)'));
 assert.match(text(m.moSeriesSpec,1,{mol:2}),/ליבת 1s/);
});
test('overlap figure: bonding has no node between nuclei, antibonding does',()=>{
 const b=render(svg(m.moOverlapSpec.frame(1,{accent:'#71e4f4',params:{phase:0}}))),a=render(svg(m.moOverlapSpec.frame(1,{accent:'#71e4f4',params:{phase:1}})));
 assert.match(b,/σ2p/);assert.match(b,/π2p/);assert.doesNotMatch(b,/σ\*2p/);
 assert.match(a,/σ\*2p/);assert.match(a,/π\*2p/);
 assert.ok((a.match(/stroke-dasharray="4 3"/g)||[]).length>(b.match(/stroke-dasharray="4 3"/g)||[]).length);
});
