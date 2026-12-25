import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const read=p=>JSON.parse(fs.readFileSync(new URL('../'+p,import.meta.url),'utf8'));
const topic=read('src/content/general-chemistry-2/topics/E4.json');
const titration=read('src/content/general-chemistry-2/topics/E6.json');
const sheet=read('src/course-exercises-general-chemistry-2.json').sheets.find(s=>s.id==='hw7');
const map=read('ingest/general-chemistry-2/coverage/E4.json');
const source='תרגיל בית 7 - חומצות ובסיסים ב.pdf';
const close=(a,b,tol=1e-6)=>assert.ok(Math.abs(a-b)<=tol,`${a} != ${b}`);
function root(k,c){let lo=0,hi=c;for(let i=0;i<100;i++){const x=(lo+hi)/2;if(x*x/(c-x)>k)hi=x;else lo=x}return (lo+hi)/2}
const solution=i=>topic.content.worked[i-1].recitationSolution;
const allText=i=>JSON.stringify(solution(i));
test('HW7 exact source question/subpart inventory is linked, illustrated and source-pinned',()=>{
 const pin=read('ingest/general-chemistry-2/sources.manifest.json').sources.find(s=>s.file===source);
 assert.equal(pin.sha256,'5b0cf8a1b82970649bb380395fddd8653634fd3b8b0e1af51460fc7d6dced0ed');
 const support=map.supportingSources.find(s=>s.file===source);assert.equal(support.sha256,pin.sha256);
 assert.deepEqual(sheet.rows.map(r=>r.links[0].id),['30','31','32','33','34','35']);
 assert.deepEqual(sheet.rows.map(r=>r.links.slice(1).map(l=>[l.topic,l.kind,l.id])),
  ['E4-t29','E4-t30','E6-t21','E4-t26','E4-t25','E4-t23'].map(id=>[[id.split('-')[0],'theory',id]]));
 assert.deepEqual(support.items.map(r=>r.targets),[30,31,32,33,34,35].map(id=>['worked:'+id]));
 for(const row of sheet.rows){const w=topic.content.worked[Number(row.links[0].id)-1];assert.equal(row.use,'data-and-method');assert.equal(w.recitationSolution.filter(b=>b.type==='figure').length,1);assert.ok(w.recitationPrompt.every(b=>b.type!=='figure'));assert.ok(!JSON.stringify(w.recitationPrompt).includes('תשובה:'));assert.ok((row.links[1].topic==='E6'?titration:topic).content.theory.some(t=>t.id===row.links[1].id));}
 assert.equal(topic.content.worked[29].recitationPrompt.find(b=>b.type==='table').rows.length,5);
 assert.match(JSON.stringify(topic.content.worked[30].recitationPrompt),/36.9.*9.0/);
 assert.match(JSON.stringify(topic.content.worked[33].recitationPrompt),/7.52×10⁻³.*6.23×10⁻⁸.*2.20×10⁻¹³/);
});
test('HW7 salt pH values agree with independently bisected hydrolysis equilibria',()=>{
 const expected=[14+Math.log10(root(1e-14/1.75e-5,.2)),14+Math.log10(root(1e-14/2.1e-9,.2)),-Math.log10(root(1e-14/1.76e-5,.2)),7];
 const table=solution(30).find(b=>b.type==='table').rows;
 for(let i=0;i<4;i++)close(Number(table[i+1][3]),expected[i],.0051);
});
test('HW7 target volume respects the given atomic masses and both charge and material balances',()=>{
 const n=36.9/(23+2*12+3+2*16),oh=1e-5,h=1e-9,x=oh-h,k=1e-14/1.75e-5,c=x+x*oh/k;
 close(n,.45);close(c,.174992499,1e-9);close(n/c,2.571538795,1e-8);
 close(k,x*oh/(c-x),1e-20);close(c+h,(c-x)+oh,1e-12);
 assert.match(allText(31),/נפח המים המדויק לבדו אינו נקבע/);
});
test('HW7 neutralization produces formate, not a neutral strong-acid/strong-base salt',()=>{
 close(-Math.log10(root(1.8e-4,.05)),2.535905626,1e-8);
 const n=.100*.10,c=n/(.100+.100);close(c,.05);
 close(14+Math.log10(root(1e-14/1.8e-4,c)),8.221841511,1e-8);
 assert.match(allText(32),/8.22/);assert.match(allText(32),/5.82%/);
});
test('HW7 sulfuric values satisfy the given Ka2 plus sulfur and charge balances',()=>{
 const table=solution(33).find(b=>b.type==='table'&&b.caption==='ריכוזי שיווי משקל').rows;
 const h=Number(table[1][1]),bis=Number(table[2][1]),s=Number(table[3][1]);
 close(bis+s,.02,1e-7);close(h,bis+2*s,1e-7);close(h*s/bis,.011,2e-7); // Propagate the displayed seven-decimal concentration rounding.
 assert.match(JSON.stringify(topic.content.worked[32].recitationPrompt),/1.1×10⁻²/);assert.match(allText(33),/קבוע הצעד הראשון, שאינו נתון/);
});
test('HW7 phosphate and oxalic inverse calculations use the exact worksheet constants',()=>{
 const h=root(.00752,.15),a2=6.23e-8,a3=2.20e-13*a2/h;
 close(h,.03003552633,1e-10);close(-Math.log10(h),1.522364753,1e-8);close(a3/4.56e-19,1,.001);
 const ox=10**-.67,s=5.3e-5,ha=ox-2*s,h2a=1.05-ha-s,k1=ox*ha/h2a,k2=ox*s/ha;
 close(k1,.0546317316,1e-10);close(k2,5.30262904e-5,1e-12);
 close(h2a+ha+s,1.05);close(ha+2*s,ox);
 assert.match(allText(35),/5.5×10⁻².*5.3×10⁻⁵/);
});
test('new formula legends match real formula rows and are explicitly rendered by the homework figures',()=>{
 const contexts=read('src/recitation-formula-contexts.json');const formulas=new Set([30,31,32,33,34,35].flatMap(id=>solution(id).filter(b=>b.type==='formula').map(b=>b.text)));
 const src=fs.readFileSync(new URL('../src/figures-gc2-homework7.jsx',import.meta.url),'utf8');
 const expressions=[
  'C = x + x[OH⁻]/K_b ≈ 0.1749925 M',
  'Kₐ₂ = (0.020+x)x/(0.020−x) = 1.1×10⁻²',
  '[PO₄³⁻] = Kₐ₃[HPO₄²⁻]/[H₃O⁺] ≈ 4.56×10⁻¹⁹ M',
  'Kₐ₁ ≈ h²/(C₀−h) ≈ (0.213796)²/(1.05−0.213796) ≈ 5.47×10⁻²',
 ];
 for(const expr of expressions){assert.ok(formulas.has(expr),expr);assert.ok(src.includes(expr),expr);assert.equal(contexts[expr]?.kind,'equation',expr);assert.ok(contexts[expr].explanation.length>60,expr);}
});
