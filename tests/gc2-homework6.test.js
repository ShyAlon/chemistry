import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const read=p=>JSON.parse(fs.readFileSync(new URL('../'+p,import.meta.url),'utf8'));
const topic=read('src/content/general-chemistry-2/topics/E4.json');
const sheet=read('src/course-exercises-general-chemistry-2.json').sheets.find(s=>s.id==='hw6');
const map=read('ingest/general-chemistry-2/coverage/E4.json');
const source='תרגיל בית 6 - חומצות ובסיסים א.pdf';
const ids=[23,24,25,29,26,27,28];
const number=s=>Number(s.replace(/×10([⁻⁺⁰¹²³⁴⁵⁶⁷⁸⁹]+)/,(_,v)=>'e'+[...v].map(c=>({'⁻':'-','⁺':'+','⁰':'0','¹':'1','²':'2','³':'3','⁴':'4','⁵':'5','⁶':'6','⁷':'7','⁸':'8','⁹':'9'})[c]).join('')));
const near=(a,b,relative=.001)=>assert.ok(Math.abs(a-b)<=Math.abs(b)*relative,`${a} != ${b}`);
// Bisection checks the equilibrium independently of the authored quadratic expression.
function solve(k,c){let lo=0,hi=c;for(let i=0;i<100;i++){const x=(lo+hi)/2;if(x*x/(c-x)>k)hi=x;else lo=x;}return (lo+hi)/2;}
test('HW6 questions use the pinned original and all index/source/figure targets agree',()=>{
 const pin=read('ingest/general-chemistry-2/sources.manifest.json').sources.find(s=>s.file===source);
 assert.equal(pin.sha256,'0c6caeb38ba98a25b541ccb488569482b8443337b94efc97aa0ae6aac8bd4e8f');
 const supporting=map.supportingSources.find(s=>s.file===source);assert.equal(supporting.sha256,pin.sha256);
 assert.deepEqual(supporting.items.map(r=>r.targets),ids.map(i=>['worked:'+i]));
 assert.deepEqual(sheet.rows.map(r=>Number(r.links[0].id)),ids);
 for(const id of ids){const w=topic.content.worked[id-1];assert.equal(w.recitationSolution.filter(b=>b.type==='figure').length,1);assert.ok(w.recitationPrompt.every(b=>b.type!=='figure'));}
});
test('HW6 weak acid and base tables satisfy equilibrium, material balance, pH and ionization fractions',()=>{
 for(const [id,constants,c,acid]of [[24,[1.75e-5,2.1e-9,1.8e-4],.01,true],[25,[1.76e-5,4.35e-4,2e-9],.025,false]]){
  const rows=topic.content.worked[id-1].recitationSolution.find(b=>b.type==='table').rows;
  for(let i=0;i<3;i++){
   const x=solve(constants[i],c),neutral=number(rows[1][i+1]),ion=number(rows[2][i+1]);
   near(neutral,c-x);near(ion,x);near(neutral+ion,c);
   near(number(rows[3][i+1]),1e-14/x,.005); // Table values are rounded to three significant figures.
   assert.ok(Math.abs(number(rows[4][i+1])-(acid?-Math.log10(x):14+Math.log10(x)))<=.00051,'pH rounded to three decimals');
   const percentRow=acid?6:5;near(number(rows[percentRow][i+1].replace('%','')),100*x/c,.001);
  }
 }
});
test('HW6 measured pH, dilution and neutralization arithmetic is independently checked',()=>{
 const h=10**-1.56;near(h*h/(.318-h),2.6116e-3,.0001);
 const unknown=10**-3.8;near(unknown*unknown/(.0025-unknown),1.07e-5,.005);
 const c=920*.20/17.03;
 const before=14+Math.log10(solve(1.76e-5,c)),after=14+Math.log10(solve(1.76e-5,c/10));near(before,12.14,.001);near(after,11.64,.001);near(after-before,-.50,.002);
 const excess=(10**-(14-12.65)*.025-10**-2.12*.025)/.050;near(14+Math.log10(excess),12.27,.001);
});
test('reviewed formula legends match exact solution expressions and define their context',()=>{
 const registry=read('src/recitation-formula-contexts.json');
 const formulas=new Set(topic.content.worked.flatMap(w=>(w.recitationSolution||[]).filter(b=>b.type==='formula').map(b=>b.text)));
 for(const [expr,context]of Object.entries(registry)){assert.ok(formulas.has(expr),expr);assert.equal(context.kind,'equation');assert.ok(context.explanation.length>50);}
});
