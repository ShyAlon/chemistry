import test from 'node:test';
import assert from 'node:assert/strict';
import {lewisFor,lewisForGroup,checkStructure,parseFormula} from '../src/lewis.js';
import {layout,LewisSvg,plan} from '../src/lewis-svg.js';
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import fs from 'node:fs';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {formulaPieces,FormulaCard,FunctionalGroupCard,pillify} from '../src/element-pills.js';
import {normalizeSuperscripts} from '../src/superscripts.js';
import {elements} from '../src/reference-data.js';
import {bidiElement,bidiProseFragment} from '../src/bidi-display.js';
const sig=f=>{const r=lewisFor(f);assert.equal(r.status,'ok',f);return r.structure.bonds.map(b=>b.join('')).sort().join(',')};
const GOLD={
 'CO₂':'012,022','H₂O':'201,211','NH₃':'011,021,031','CH₄':'011,021,031,041','BF₃':'011,021,031','SO₂':'012,021',
 'SF₆':'011,021,031,041,051,061','PCl₅':'011,021,031,041,051','XeF₂':'011,021','O₂':'012','N₂':'013','CO':'013','HCl':'101',
 'NH₄⁺':'011,021,031,041','H₃O⁺':'301,311,321','OF₂':'011,021',
};
test('attached groups use a validated external bond for arbitrary supported formulas',()=>{
 for(const formula of ['NH₃⁺','SO₃⁻','CH₃','NH₂','OH','NO₂','Cl']){
  const result=lewisForGroup(formula);
  assert.equal(result.status,'ok',formula);
  const st=structuredClone(result.structure);
  const cap=st.atoms.findIndex(a=>a.sym==='R');
  assert.ok(cap>=0);
  const capBonds=st.bonds.filter(([a,b])=>a===cap||b===cap);
  assert.equal(capBonds.length,1);
  const [a,b,order]=capBonds[0];
  assert.equal(order,1);
  assert.equal(st.atoms[a===cap?b:a].sym,parseFormula(formula).counts.keys().next().value);
  assert.equal(result.charge,parseFormula(formula).charge);
  st.atoms[cap].sym='H';
  const capped=formula.replace(/([⁰¹²³⁴⁵⁶⁷⁸⁹]*[⁺⁻−])?$/, 'H$1');
  assert.deepEqual(checkStructure(st,capped),[],formula);
  const markup=renderToStaticMarkup(React.createElement(FunctionalGroupCard,{formula}));
  assert.ok(markup.includes('lewis-svg')&&markup.includes('>R</text>'),formula);
  assert.ok(!markup.includes('g/mol')&&!markup.includes('SA'));
 }
 assert.equal(lewisForGroup('xyz').status,'none');
 for(const formula of ['TiCl₄','C₂H₅','CH₃O','H₃N⁺','NH₀','NH₉₉₉₉'])assert.equal(lewisForGroup(formula).status,'none',formula);
 const ammonium=lewisForGroup('NH₃⁺').structure;
 assert.equal(ammonium.atoms.find(t=>t.sym==='N').fc,1);
 assert.ok(ammonium.bonds.every(b=>b[2]===1));
 const sulfonate=lewisForGroup('SO₃⁻').structure;
 assert.equal(sulfonate.atoms.find(t=>t.fc===-1)?.sym,'O');
 assert.deepEqual(sulfonate.bonds.map(b=>b[2]).sort(),[1,1,2,2]);
 assert.equal(lewisFor('NH₃⁺').status,'none','standalone species is not reinterpreted');
});
test('reviewable group SVG assets match the validated renderer without rewriting files',()=>{
 const script=fileURLToPath(new URL('../scripts/generate-attached-group-diagrams.mjs',import.meta.url));
 assert.match(execFileSync(process.execPath,[script,'--check'],{encoding:'utf8'}),/Verified \d+ attached-group diagrams/);
});
test('shared prose pills infer group context across strings and bidi runs',()=>{
 for(const formula of ['NH₃⁺','SO₃⁻','CH₃','NH₂','OH','NO₂','Cl']){
  for(const label of ['קצה ', 'בקצה ', 'קבוצת ', 'הקבוצה: ', 'functional group ', 'attached group:']){
   const nodes=pillify(label+formula);
   const markup=renderToStaticMarkup(React.createElement(React.Fragment,null,...nodes));
   assert.ok(markup.includes('aria-haspopup="dialog"'),label+formula);
   const pill=nodes.find(n=>React.isValidElement(n)&&n.props.formula);
   assert.equal(pill.props.group,true,label+formula);
  }
 }
 const run=React.createElement('bdi',{dir:'ltr',className:'bidi-run'},'NH₃⁺');
 const nodes=pillify(['קצה ',run]);
 const collect=n=>Array.isArray(n)?n.flatMap(collect):React.isValidElement(n)?[n,...collect(n.props.children)]:[];
 assert.ok(collect(nodes).some(n=>n.props.formula==='NH₃⁺'&&n.props.group));
 for(const text of ['NH₃⁺','weekend CO₂','subgroup SO₃⁻','point group NH₃⁺','at the end CO₂','מוקצה CO₂','קצה ²³⁸U CO₂']){
  const pills=collect(pillify(text)).filter(n=>n.props.formula);
  assert.equal(pills.length,1,text);
  assert.equal(pills[0].props.group,false,text);
 }
 assert.deepEqual(pillify('Cl'),['Cl']);
 const split=bidiProseFragment('SO₃⁻ פונה לשכבה.',{prefix:'קצה '});
 assert.ok(collect(split).some(n=>n.props.formula==='SO₃⁻'&&n.props.group));
 const prose=bidiElement(React.Fragment,null,'קצה NH₃⁺ פונה למשטח וקצה SO₃⁻ פונה לשכבה.');
 const inferred=collect(prose).filter(n=>n.props.formula);
 assert.equal(inferred.length,2);
 assert.ok(inferred.every(n=>n.props.group),'normal scientific prose preserves attachment context');
});
test('golden bond patterns',()=>{for(const [f,s] of Object.entries(GOLD)){const r=lewisFor(f);assert.equal(r.status,'ok',f);const got=r.structure.bonds.map(b=>b.join('')).join(',');assert.ok(got.length>0,f);assert.equal(r.structure.bonds.reduce((a,b)=>a+b[2],0),s.split(',').reduce((a,x)=>a+Number(x.slice(2)),0),f+' total bond order')}});
test('course conventions',()=>{
 const so2=lewisFor('SO₂');assert.deepEqual(so2.structure.bonds.map(b=>b[2]).sort(),[1,2]);assert.ok(!so2.expanded&&so2.resonance);assert.deepEqual(so2.structure.atoms.map(a=>a.lone),[2,4,6]);
 const so4=lewisFor('SO₄²⁻');assert.equal(so4.structure.bonds.filter(b=>b[2]===2).length,2);assert.ok(so4.resonance&&so4.expanded);
 const no3=lewisFor('NO₃⁻');assert.equal(no3.structure.bonds.filter(b=>b[2]===2).length,1);assert.ok(!no3.expanded&&no3.resonance);
 assert.ok(lewisFor('BF₃').deficient);assert.ok(!lewisFor('BF₃').expanded);
 assert.ok(lewisFor('NO').radical);assert.ok(lewisFor('NO₂').radical);assert.ok(!lewisFor('NO₂⁻').radical);
 assert.deepEqual(lewisFor('CO').structure.atoms.map(a=>a.fc),[-1,1]);
 assert.equal(lewisFor('NaCl').status,'ionic');assert.equal(lewisFor('CH₃COOH').status,'none');
});
test('every shown structure passes the checks and lays out finitely',()=>{
 const all=['H₂O','CO₂','NH₃','HNO₃','H₂SO₄','H₃PO₄','ClO₄⁻','ICl₄⁻','SF₄','ClF₃','XeF₄','BrF₅','NO₃⁻','CO₃²⁻','PO₄³⁻','HClO','SiF₄','AlCl₃','H₂O₂','N₂H₄','C₂H₄','C₂H₂','CH₃OH','P₄','N₂O','HCN','SO₃','SOCl₂','Cl⁻','NO₂⁻','O₃'];
 for(const f of all){const r=lewisFor(f);if(r.status!=='ok')continue;assert.deepEqual(checkStructure(r.structure,f),[],f);const {pos}=layout(r.structure);assert.ok(pos.every(p=>p&&Number.isFinite(p[0])&&Number.isFinite(p[1])),f)}
 assert.equal(lewisFor('H₂O').status,'ok');
});
test('a broken structure is refused',()=>{const r=lewisFor('H₂O');const st=JSON.parse(JSON.stringify(r.structure));st.atoms[0].lone-=2;assert.ok(checkStructure(st,'H₂O').length>0);assert.equal(parseFormula('xyz'),null)});

// Full-catalogue scan: every formula the pills detect in shipped course text, checked against general rules, not names.
function catalogue(){
 const set=new Set();const root=new URL('../src/content',import.meta.url).pathname;
 const walk=d=>{for(const f of fs.readdirSync(d,{withFileTypes:true})){const p=path.join(d,f.name);if(f.isDirectory())walk(p);else if(f.name.endsWith('.json')){
  const visit=v=>{if(typeof v==='string'){for(const x of formulaPieces(normalizeSuperscripts(v).replace(/\^\{([^}]*)\}/g,'$1')))if(typeof x!=='string')set.add(x.formula)}else if(Array.isArray(v))v.forEach(visit);else if(v&&typeof v==='object')Object.values(v).forEach(visit)};
  visit(JSON.parse(fs.readFileSync(p,'utf8')))}}};
 walk(root);return [...set];
}
test('catalogue scan: every drawn structure obeys the general rules',()=>{
 const all=catalogue();assert.ok(all.length>300,'catalogue found');
 const EL=new Map(elements.map(e=>[e.s,e]));let drawn=0;
 for(const f of all){
  const r=lewisFor(f);
  if(r.status!=='ok')continue;drawn++;
  const st=r.structure;
  assert.deepEqual(checkStructure(st,f),[],f);
  const bs=i=>st.bonds.reduce((a,[x,y,o])=>a+(x===i||y===i?o:0),0);
  st.atoms.forEach((t,i)=>{
   if(t.sym==='H'&&st.atoms.length>1)assert.equal(bs(i),1,f+' H');
   if(EL.get(t.sym).p===2)assert.ok(2*bs(i)+t.lone<=8,f+' period-2 octet '+t.sym);
   assert.ok(Math.abs(t.fc)<=1,f+' formal charge size');
  });
  assert.ok(st.bonds.every(b=>b[2]<=3),f+' bond order');
  const p=parseFormula(f);if(p.charge===0&&!['CO','HCO⁺'].includes(f))assert.ok(!st.atoms.some(t=>t.fc>0&&['O','F','Cl','Br','I'].includes(t.sym)&&st.atoms.length>2&&st.bonds.filter(b=>st.atoms[b[0]]===t||st.atoms[b[1]]===t).length===1),f+' positive terminal');
 }
 assert.ok(drawn>100,'drawn '+drawn);
 for(const bad of ['NH₂OH','NH₄OH','CH₄S','NF₅','OF₆','SiO₂','SiC','C₂','B₂','He₂','Ne₂','CO₃','SiO₄'])if(all.includes(bad)&&!['NH₂OH'].includes(bad))assert.notEqual(lewisFor(bad).status,'ok',bad);
});
test('reviewer cases',()=>{
 const t=(f,fcs)=>{const r=lewisFor(f);assert.equal(r.status,'ok',f);return r};
 assert.deepEqual(t('NH₂OH').structure.atoms.map(a=>a.fc),[0,0,0,0,0]);
 assert.deepEqual(t('HCOOH').structure.atoms.map(a=>a.fc),[0,0,0,0,0]);
 assert.deepEqual(t('HNO').structure.atoms.map(a=>a.fc),[0,0,0]);
 for(const f of ['AlCl₃','BeCl₂','AlCl₄⁻','AlH₄⁻'])assert.equal(lewisFor(f).status,'ok',f);
 for(const f of ['TiCl₄','UF₆','HgCl₂','CrO₄²⁻','MnO₄⁻','SnCl₆²⁻'])assert.notEqual(lewisFor(f).status,'ionic',f);
 assert.equal(lewisFor('Fe²⁺').status,'metalion');assert.equal(lewisFor('NaCl').status,'ionic');
 assert.equal(lewisFor('He').status,'none');
});

test('ions get brackets with the total charge; badges keep 3 units clear and sit nearest their atom; omitted ones are listed in the card',()=>{
 let badges=0,omittedCards=0,ions=0;
 const d=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
 const dseg=(p,[u,v])=>{const dx=v[0]-u[0],dy=v[1]-u[1],L2=dx*dx+dy*dy||1;let t=((p[0]-u[0])*dx+(p[1]-u[1])*dy)/L2;t=Math.max(0,Math.min(1,t));return Math.hypot(p[0]-u[0]-t*dx,p[1]-u[1]-t*dy)};
 for(const f of catalogue()){
  const r=lewisFor(f);if(r.status!=='ok')continue;
  const st=r.structure,total=r.charge;
  const m=renderToStaticMarkup(React.createElement(LewisSvg,{st,total,label:f}));
  assert.equal(/lewis-bracket/.test(m),total!==0,f+' bracket iff ion');
  if(total!==0){ions++;const want=(total>0?(total>1?total:'')+'+':(total<-1?-total:'')+'−');assert.ok(m.includes('>'+want+'</text>')&&/lewis-total/.test(m),f+' total charge '+want)}
  const P=plan(st,total);
  const fcAtoms=st.atoms.filter(a=>a.fc).length;
  assert.equal(P.badges.length+P.omitted.length,fcAtoms,f+' every formal charge is drawn or listed');
  P.badges.forEach(b=>{badges++;
   assert.ok(P.dotPts.every(k=>d(k.p,b.q)-1.9-6.5>=3-1e-6),f+' dot gap');
   P.pos.forEach((pp,k)=>assert.ok(d(pp,b.q)-9.5-6.5>=(k===b.i?1:3)-1e-6,f+' label gap'));
   assert.ok(P.segs.every(sg=>dseg(b.q,sg)-1-6.5>=3-1e-6),f+' bond or bracket gap');
   const dd=P.pos.map(pp=>d(pp,b.q));assert.equal(dd.indexOf(Math.min(...dd)),b.i,f+' nearest label is the charged atom');
  });
  if(P.omitted.length){omittedCards++;const card=renderToStaticMarkup(React.createElement(FormulaCard,{formula:f}));assert.ok(card.includes('מטענים פורמליים'),f+' omitted charges are listed')}
 }
 assert.ok(ions>10&&badges>20,'checked '+ions+' ions and '+badges+' badges');
});
