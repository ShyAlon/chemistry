import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';

// P16 stepped MO figures: every frame renders, the finished frames carry the lesson's claims.
const render=n=>renderToStaticMarkup(n);
const svg=x=>React.createElement('svg',null,x);
const tmp=fs.mkdtempSync(path.join(process.cwd(),'.mohetero-'));
const esbuild=await import('esbuild');
await esbuild.build({entryPoints:['src/figures-mo-hetero-anim.jsx'],outdir:tmp,bundle:true,format:'esm',platform:'node',logLevel:'silent',jsxFactory:'bidiElement',jsxFragment:'React.Fragment',external:['react','react-dom']});
const m=await import(path.join(tmp,'figures-mo-hetero-anim.js'));
fs.rmSync(tmp,{recursive:true,force:true});
const html=(spec,t,p)=>render(svg(spec.frame(t,{accent:'#71e4f4',params:p})));
const text=(spec,t,p)=>html(spec,t,p).replace(/<[^>]+>/g,' ').replace(/[\u2066-\u2069]/g,'').replace(/\s+/g,' ');
const ts=[0,0.1,0.25,0.34,0.5,0.67,0.8,0.99,1];
test('every frame of every option renders and has labels',()=>{
 for(const [spec,opts] of [[m.moWaveSpec,[{dist:0},{dist:1},{dist:2}]],[m.moTiltSpec,[{tilt:0},{tilt:1},{tilt:2}]]])
  for(const p of opts){
   for(const t of ts)assert.ok(html(spec,t,p).includes('<'));
   assert.ok(spec.label(p).length>30);
   spec.stages.forEach((_,i)=>assert.ok((spec.stageLabel?spec.stageLabel(i,p):spec.stages[i].label).length>2));
  }
});
test('LCAO waves: bonding after the add stage, antibonding with a node after the subtract stage',()=>{
 const p={dist:1};
 assert.doesNotMatch(text(m.moWaveSpec,0,p),/σ1s|σ\*1s/);
 assert.match(text(m.moWaveSpec,0.5,p),/σ1s/);assert.doesNotMatch(text(m.moWaveSpec,0.5,p),/σ\*1s/);
 assert.match(text(m.moWaveSpec,1,p),/σ\*1s/);
 assert.match(html(m.moWaveSpec,1,p),/stroke-dasharray="4 3"/);
 assert.doesNotMatch(html(m.moWaveSpec,0.5,p),/stroke="#71e4f4"/,'no node line before the subtract stage');
});
test('tilt figure: Y (more electronegative) is lower and contributes more to the bonding orbital',()=>{
 const h2=html(m.moTiltSpec,0,{tilt:2}),h0=html(m.moTiltSpec,0,{tilt:0});
 const yy=h=>Number(h.match(/<line x1="430" y1="([0-9.]+)"/)[1]);
 assert.ok(yy(h2)>yy(h0),'Y level sinks when the electronegativity gap grows');
 assert.match(text(m.moTiltSpec,1,{tilt:2}),/Cx (<|&lt;) Cy/);assert.match(text(m.moTiltSpec,1,{tilt:2}),/C\*x (>|&gt;) C\*y/);
 assert.match(text(m.moTiltSpec,1,{tilt:0}),/Cx = Cy/);
 assert.doesNotMatch(text(m.moTiltSpec,0,{tilt:2}),/Cx (<|&lt;) Cy/);
});
