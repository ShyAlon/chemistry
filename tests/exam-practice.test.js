import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {exam84101,examNote,examFormat,triageNote} from '../src/exam-84101.js';

const jsx=readFileSync(new URL('../src/ExamPractice.jsx',import.meta.url),'utf8');
const main=readFileSync(new URL('../src/main.jsx',import.meta.url),'utf8');

test('exam practice section: original eight multi-part problems preserved and additions wired to a route and a course-map entry',()=>{
 assert.ok(exam84101.length>=8);
 assert.deepEqual(exam84101.slice(0,8).map(p=>p.id),['E1','E2','E3','E4','E5','E6','E7','E8']);
 assert.ok(examNote.length>50);
 for(const p of exam84101){
  assert.ok(p.title&&p.given&&p.topics,p.id);
  assert.ok(p.parts.length>=3,p.id+' has too few parts');
  const labels=p.parts.map(x=>x.label);
  assert.deepEqual([...labels].sort(),labels,p.id+' labels out of order');
  for(const part of p.parts){assert.ok(part.question.length>10);assert.ok(part.solution.length>=1);for(const s of part.solution)assert.ok(s.length>10)}
 }
 assert.ok(jsx.includes('exam84101')&&jsx.includes('חשבתי')===false&&jsx.includes('נסיתי. מציגים פתרון'));
 assert.ok(main.includes("course/84101/practice")&&main.includes('<ExamPractice/>'));
});

test('every exam answer independently recomputes',()=>{
 const Rl=0.08206,R=8.314;
 // E1: combustion of 3.00 g C,H,O giving 0.150 mol CO2 and 0.200 mol H2O
 const mO=3-0.150*12.011-0.400*1.008;
 assert.ok(Math.abs(mO/15.999-0.0497)<0.001,'E1 oxygen moles');
 assert.ok(Math.abs(2.677*22.414-60.0)<0.1,'E1 molar mass');
 assert.ok(Math.abs(0.05*4.5*22.414-5.04)<0.01,'E1 oxygen volume');
 const p150=0.35*Rl*423.15/8,p25=0.150*Rl*298.15/8+23.76/760;
 const e1=exam84101[0];
 assert.ok(e1.parts[3].solution.join(' ').includes(p150.toFixed(2)),'E1 hot pressure');
 assert.ok(e1.parts[4].solution.join(' ').includes(p25.toFixed(3)),'E1 cold pressure');
 assert.ok(e1.parts[4].solution[0].includes('23.76'),'E1 condensation check cites saturation pressure');
 // E2: CO2 5.00 L, 27C, 0.60 atm, d=340 pm
 const n=0.6*5/(Rl*300.15);
 const lam=R*300.15/(Math.SQRT2*Math.PI*(340e-12)**2*6.022e23*0.6*101325);
 const vavg=Math.sqrt(8*R*300.15/(Math.PI*0.04401));
 const q=n*2.5*R*100;
 const e2=exam84101[1].parts.map(p=>p.solution.join(' ')).join(' ');
 for(const v of [n.toFixed(3),(n*44.01/5).toFixed(2),'337','380','412',(lam*1e9).toFixed(0),'2.9×10⁹',q.toFixed(0),(q/4.184).toFixed(1)])assert.ok(e2.includes(v),'E2 value '+v);
 // E3: benzene/toluene three evaporation-condensation cycles
 let x=(5/78.11)/(5/78.11+5/92.14);const Pb=95.1,Pt=28.4;const ys=[];
 for(let i=0;i<3;i++){const P=x*Pb+(1-x)*Pt;const y=x*Pb/P;ys.push(y);x=y}
 const e3=exam84101[2].parts.map(p=>p.solution.join(' ')).join(' ');
 for(const y of ys)assert.ok(e3.includes(y.toFixed(3)),'E3 y='+y.toFixed(3));
 // E4: FeCl3 colligative properties
 const nFe=3/162.2,dtf=4*1.86*nFe/0.05,C=nFe/0.0505,osm=4*C*Rl*298.15;
 const xw=(50/18.015)/(50/18.015+4*nFe);
 const e4=exam84101[3].parts.map(p=>p.solution.join(' ')).join(' ');
 for(const v of [dtf.toFixed(2),C.toFixed(3),osm.toFixed(1),xw.toFixed(3),(xw*23.76).toFixed(1)])assert.ok(e4.includes(v),'E4 value '+v);
 // E5: nuclear mass defect from AME2020 masses
 const dm=7.01600343+1.00782503-2*4.00260325;
 const e5=exam84101[4].parts.map(p=>p.solution.join(' ')).join(' ');
 assert.ok(Math.abs(dm*931.5-17.35)<0.01,'E5 MeV');
 assert.ok(e5.includes('17.3')&&e5.includes('1.67×10⁹'),'E5 energy values');
 assert.ok(e5.includes('96.9109'),'E5 cites AME2020 97Zr mass');
 assert.ok(e5.includes('⁹⁶Zr'),'E5 explains the mislabeled isotope');
 // E6: dew point of benzene/toluene vapor y_B=0.600 compressed at 25C
 const pDew=1/(0.6/95.1+0.4/28.4);
 const e6=exam84101[5].parts.map(p=>p.solution.join(' ')).join(' ');
 assert.ok(Math.abs(pDew-49.0)<0.1,'E6 dew pressure');
 for(const v of ['49.0','0.309','0.691','0.474','0.751','45.5%'])assert.ok(e6.includes(v),'E6 value '+v);
 const xB6=(60-28.4)/(95.1-28.4),yB6=xB6*95.1/60,beta=(0.6-xB6)/(yB6-xB6);
 assert.ok(Math.abs(xB6-0.474)<0.001&&Math.abs(yB6-0.751)<0.001&&Math.abs(beta-0.455)<0.001,'E6 two-phase state');
 // E7: reverse Raoult solve and non-ideality judgment
 const e7=exam84101[6].parts.map(p=>p.solution.join(' ')).join(' ');
 assert.ok(Math.abs((460+2*220)/3-300)<1e-9&&Math.abs((460+220)/2-340)<1e-9,'E7 solve checks');
 assert.ok(Math.abs(0.5*460/340-0.676)<0.001,'E7 vapor composition');
 assert.ok(Math.abs(0.4*127+0.6*23.76-65.1)<0.1,'E7 Raoult prediction');
 for(const v of ['460','220','0.676','65.1','74.0'])assert.ok(e7.includes(v),'E7 value '+v);
 // E8: measured Cv and conditional inference
 const e8=exam84101[7].parts.map(p=>p.solution.join(' ')).join(' ');
 assert.ok(Math.abs(520/(0.5*50)-20.8)<0.05,'E8 Cv');
 assert.ok(Math.abs(0.5*1.5*8.314*50-312)<1,'E8 monoatomic comparison');
 for(const v of ['20.8','5R/2','312 J'])assert.ok(e8.includes(v),'E8 value '+v);
 assert.ok(e8.includes('מותנית'),'E8 states the inference is conditional');
});

test('exam solutions never copy the raw example set wording',()=>{
 // The PDF questions stay private; exam problems are derived scenarios only.
 const pdf=readFileSync(new URL('../src/exam-84101.js',import.meta.url),'utf8');
 assert.ok(!pdf.includes('file-c'),'no source file references');
 for(const p of exam84101)assert.ok(!p.given.includes('95.908286'),'mislabeled mass appears only inside the E5ד discussion');
});

test('real-format mock M1-M4: frame, triage, priority and every answer recomputes',()=>{
 assert.equal(examFormat.questions,4);
 assert.equal(examFormat.choose,3);
 assert.ok(examFormat.duration.length>2&&examFormat.aids.length>2);
 assert.ok(triageNote.length>50&&triageNote.includes('ארבע')&&triageNote.includes('שלוש'));
 const mock=exam84101.filter(p=>/^M/.test(p.id));
 assert.deepEqual(mock.map(p=>p.id),['M1','M2','M3','M4']);
 for(const p of mock)assert.ok(p.priority===true,p.id+' must render first');
 const Rl=0.08206,R=8.314;
 // M1: vdW inverse SO2 leak, Vrms window, mean free path, room ppm
 const a=6.865,b=0.05679,V=8.5,T=295.15;
 const vdw=P=>{let n=P*V/(Rl*T);for(let k=0;k<80;k++)n=(P+a*n*n/V/V)*(V-b*n)/(Rl*T);return n};
 const n1=vdw(3.40),n2=vdw(2.95),leak=n1-n2;
 assert.ok(Math.abs(n1-1.234)<0.001&&Math.abs(n2-1.066)<0.001,'M1 vdW n');
 const m1=mock[0].parts.map(p=>p.solution.join(' ')).join(' ');
 assert.ok(Math.abs(leak-0.168)<0.001,'M1 leak');
 const vrms=Math.sqrt(3*R*T/0.064058);
 assert.ok(Math.abs(vrms-339)<0.5,'M1 vrms');
 const lam1=1.381e-23*T/(Math.SQRT2*Math.PI*(4.06e-10)**2*3.40*101325);
 assert.ok(Math.abs(lam1*1e9-16.2)<0.1,'M1 lambda');
 const ppm=leak/(480000/(Rl*T))*1e6;
 assert.ok(Math.abs(ppm-8.5)<0.05,'M1 ppm');
 for(const v of ['1.234','1.066','0.168','339','2.73×10⁻³','16.2','18.6','1.15','1.98×10⁴','8.5','0.040','2.5'])assert.ok(m1.includes(v),'M1 value '+v);
 // M2: three-sample combustion C5H9ClO2
 const MC=12.011,MH=1.008,MO=15.999,MCl=35.45,MAg=107.87;
 const Mw=5*MC+9*MH+MCl+2*MO;
 const wC=(3.438/44.009)*MC/2.134,wH=2*(1.267/18.015)*MH/2.134,wCl=(1.524/(MAg+MCl))*MCl/1.452,wO=1-wC-wH-wCl;
 const per=[wC/MC,wH/MH,wCl/MCl,wO/MO],small=Math.min(...per);
 const ratios=per.map(x=>x/small);
 for(let i=0;i<4;i++)assert.ok(Math.abs(ratios[i]-[5,9,1,2][i])<0.02,'M2 ratio '+i);
 const Mwc=0.719*Rl*433.15/(0.624*0.300);
 assert.ok(Math.abs(Mwc-136.5)<0.2,'M2 Mw from gas');
 const m2=mock[1].parts.map(p=>p.solution.join(' ')).join(' ');
 // Stoichiometry recomputed from the stated data: Exp A water fixes how much H leaves in water.
 const nComp=2.134/Mw,h2oPer=(1.267/18.015)/nComp;
 assert.ok(Math.abs(h2oPer-4.5)<0.01,'M2 water per formula unit from Exp A');
 // 4.5 H2O captures all 9 H, so chlorine must leave as Cl2 (1/2 per Cl), never HCl:
 const o2coeff=(2*5+4.5-2)/2;
 assert.ok(Math.abs(o2coeff-6.25)<1e-9,'M2 O2 coefficient from atom balance');
 const nO2=o2coeff*nComp,mO2=nO2*31.998;
 assert.ok(Math.abs(nO2-0.0977)<0.0002&&Math.abs(mO2-3.12)<0.01,'M2 O2 amount');
 for(const v of ['0.440','0.0664','0.260','0.234','136.5','136.58','6.25','4.5','0.0977','3.12','1.611','0.594'])assert.ok(m2.includes(v),'M2 value '+v);
 const m2math=mock[1].parts.flatMap(p=>(p.solutionBlocks||[]).filter(b=>b.math).map(b=>b.math)).join(' ');
 assert.ok(!m2math.includes('HCl'),'M2 balanced equation must not vent HCl');
 // M3: reverse Raoult, vapor composition, ternary ideality, colligative
 const nA=9.2/46.068,nB=21.3/60.094,nB2=nB+9.8/60.094;
 const xA1=nA/(nA+nB),xA2=nA/(nA+nB2);
 const PA=(97.8*(1-xA2)-88.1*(1-xA1))/(xA1-xA2),PB=(xA1*88.1-xA2*97.8)/(xA1-xA2);
 assert.ok(Math.abs(PA-173.5)<0.2&&Math.abs(PB-55.1)<0.2,'M3 pure pressures');
 const nC=11.9/72.106,tot=nA+nB+nC;
 const Pi=nA/tot*PA+nB/tot*PB+nC/tot*271;
 assert.ok(Math.abs(Pi-137.5)<0.3,'M3 ternary ideal prediction');
 const molal=(15.6/180.156)/0.2;
 assert.ok(Math.abs(78.37+1.22*molal-78.90)<0.01,'M3 boiling point');
 const m3=mock[2].parts.map(p=>p.solution.join(' ')).join(' ');
 for(const v of ['0.360','0.278','173.5','55.1','0.639','137.5','151','0.4330','0.528','78.90','0.3207','7.85'])assert.ok(m3.includes(v),'M3 value '+v);
 // M4: phase diagram, Clausius-Clapeyron, FCC radius, reverse boiling pressure
 const dH=R*Math.log(1/0.815)/(1/161.35-1/165.05);
 assert.ok(Math.abs(dH/1000-12.24)<0.02,'M4 dHvap');
 const acell=(4*131.29/(6.022e23*3.640))**(1/3)*1e10;
 assert.ok(Math.abs(acell-621.1)<0.2&&Math.abs(acell/(2*Math.SQRT2)-219.6)<0.2,'M4 FCC');
 const P170=Math.exp(Math.log(1)-dH/R*(1/170-1/165.05));
 assert.ok(Math.abs(P170-1.30)<0.01,'M4 reverse CC');
 const m4=mock[3].parts.map(p=>p.solution.join(' ')).join(' ');
 for(const v of ['12.24','621.1','219.6','1.30','161.35','0.815','165.05','289.73'])assert.ok(m4.includes(v),'M4 value '+v);
});
