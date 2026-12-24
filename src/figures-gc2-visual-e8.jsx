import {bidiElement} from './bidi-react.js';
import React from 'react';
import {C,T,L,Arrow,Dot,Fig,Curve} from './figures-core.jsx';
import {AnimatedFigure,seg,lerp} from './anim-core.jsx';
// Thermodynamics I visuals. Level diagrams and the heating curve carry the lesson's own enthalpy values;
// the PV-work and first-law diagrams are schematic, and the bond bars come from the lesson's table.

const GREEN='#4ed97a',BLUE='#8fb5ff';

// Heat from mass, specific heat and temperature change.
export const heatQ=(m,c,dT)=>m*c*dT;
// PV work: expansion against constant external pressure vs reversible isothermal (nRT in L*atm gives J via 101.325).
export const pvWorkConst=(P,dV)=>-P*dV;
export const pvWorkIso=(nRT,V1,V2)=>-nRT*Math.log(V2/V1);

// Work is the area under the path: constant external pressure vs the reversible isothermal path (schematic).
export function ThermoPvWork({accent}){
  const X=V=>90+(V-1)/2*300,Y=P=>240-P/7*170;
  const nRT=6,V1=1,V2=3,P2=nRT/V2;
  let d='';for(let V=V1;V<=V2+1e-9;V+=0.05)d+=(d?'L':'M')+X(V).toFixed(1)+','+Y(nRT/V).toFixed(1);
  return <Fig viewBox="0 -26 560 352" label="דיאגרמת PV: העבודה היא השטח מתחת לעקומה. בלחץ חיצוני קבוע השטח הוא מלבן קטן, ובמסלול האיזותרמי ההפיך השטח מתחת לעקומה גדול יותר. התרשים סכמטי">
    <T x={280} y={8} size={13} fill={C.ink}>העבודה תלויה במסלול</T>
    <path d={d+'L'+X(V2).toFixed(1)+','+Y(0).toFixed(1)+'L'+X(V1).toFixed(1)+','+Y(0).toFixed(1)+'Z'} fill={C.warn} opacity={0.16}/>
    <rect x={X(V1)} y={Y(P2)} width={X(V2)-X(V1)} height={Y(0)-Y(P2)} fill={accent||BLUE} opacity={0.25}/>
    <L x1={90} y1={Y(0)} x2={430} y2={Y(0)} stroke={C.line}/><L x1={90} y1={Y(0)} x2={90} y2={Y(6.5)} stroke={C.line}/>
    <Curve d={d} stroke={C.warn} w={2.5}/>
    <L x1={X(V1)} y1={Y(P2)} x2={X(V2)} y2={Y(P2)} stroke={accent||BLUE} w={2.5}/>
    <Dot cx={X(V1)} cy={Y(nRT/V1)} r={4} fill={C.ink}/><Dot cx={X(V2)} cy={Y(P2)} r={4} fill={C.ink}/>
    <T x={X(V1)} y={Y(0)+18} ltr size={11} fill={C.mut}>V₁</T>
    <T x={X(V2)} y={Y(0)+18} ltr size={11} fill={C.mut}>V₂</T>
    <T x={55} y={Y(P2)} ltr size={11} fill={C.mut}>P₂</T>
    <T x={250} y={Y(0)-14} size={11} fill={accent||BLUE}>שטח המלבן: לחץ קבוע</T>
    <T x={X(1.55)} y={Y(5.0)} size={11} fill={C.warn}>המסלול האיזותרמי</T>
    <T x={280} y={Y(0)+42} size={11} fill={C.mut}>ההתפשטות ההפיכה מפיקה את העבודה המרבית בין אותם מצבים</T>
    <T x={280} y={Y(0)+64} size={11} fill={C.dim}>התרשים סכמטי</T>
  </Fig>;
}

// q = m c dT with the lesson's worked example as default (50 g water, 6.8 degrees gives about 1422 J).
function calToolFrame(t,{accent,params}){
  const q=heatQ(params.m,params.c,params.dt);
  const p=seg(t,0.1,0.85);
  const w=lerp(0,220*Math.log10(1+q)/Math.log10(1+225000),p);
  return <>
    <T x={280} y={16} ltr size={15} fill={C.ink}>q = m · c · ΔT</T>
    <T x={280} y={40} ltr size={11} fill={C.mut}>m = {params.m.toFixed(0)} g, c = {params.c.toFixed(3)}, ΔT = {params.dt.toFixed(1)} °C</T>
    <rect x={90} y={64} width={380} height={26} fill={C.dim} opacity={0.35} rx={5}/>
    <rect x={90} y={64} width={Math.max(w,1.5)} height={26} fill={accent||C.warn} opacity={0.9} rx={5}/>
    <T x={280} y={112} size={12} fill={C.ink}>הפס מראה את החום שנקלט או שאבד</T>
    <T x={280} y={152} ltr size={17} fill={accent||C.warn}>q = {q>=1000?(q/1000).toPrecision(3)+' kJ':q.toFixed(0)+' J'}</T>
    <T x={280} y={184} size={13} fill={C.ink}>מים: c = 4.184, ומתכות: פחות מ-1 בקירוב</T>
    <T x={280} y={210} size={11} fill={C.mut}>באיזון חום: החום שהגוף החם איבד שווה לחום שהגוף הקר קלט</T>
  </>;
}
export const calToolSpec={
  id:'thermo-cal-tool',mode:'timeline',duration:6,viewBox:'0 -26 560 250',
  label:o=>`מחשבון חום. מסה ${o.m} גרם, חום סגולי ${o.c}, שינוי טמפרטורה ${o.dt}. הכלי מחשב את החום q שווה m כפול c כפול דלתא T`,
  stages:[{at:0,label:'1. הגדלים'},{at:0.1,label:'2. החום שנצבר'},{at:0.85,label:'3. התוצאה'}],
  params:[
    {id:'m',label:'המסה בגרמים',min:10,max:500,step:1,value:50},
    {id:'c',label:'החום הסגולי ב-J לגרם למעלה',min:0.1,max:4.5,step:0.001,value:4.184},
    {id:'dt',label:'שינוי הטמפרטורה במעלות',min:1,max:100,step:0.1,value:6.8}
  ],
  frame:(t,o)=>calToolFrame(t,o)
};
export const CalTool=({accent})=><AnimatedFigure spec={calToolSpec} accent={accent}/>;

// First law: q and w into the system add to the internal energy (schematic sign diagram).
export function ThermoFirstLaw({accent}){
  return <Fig viewBox="0 -26 560 296" label="החוק הראשון: חום שנכנס למערכת ועבודה שנעשית על המערכת מגדילים את האנרגיה הפנימית. חום שיוצא ועבודה שהמערכת עושה מקטינים אותה. התרשים סכמטי">
    <T x={280} y={8} size={13} fill={C.ink}>החוק הראשון של התרמודינמיקה</T>
    <rect x={200} y={70} width={160} height={110} fill={C.faint} rx={10}/>
    <T x={280} y={118} size={14} fill={C.ink}>המערכת</T>
    <T x={280} y={150} ltr size={16} fill={accent||C.warn}>ΔU = q + w</T>
    <Arrow x1={110} y1={95} x2={195} y2={95} stroke={GREEN}/>
    <T x={152} y={66} size={11} fill={GREEN}>חום נכנס</T>
    <T x={152} y={82} ltr size={11} fill={GREEN}>q &gt; 0</T>
    <Arrow x1={195} y1={160} x2={110} y2={160} stroke={C.warn}/>
    <T x={152} y={184} size={11} fill={C.warn}>חום יוצא</T>
    <T x={152} y={200} ltr size={11} fill={C.warn}>q &lt; 0</T>
    <Arrow x1={450} y1={95} x2={365} y2={95} stroke={GREEN}/>
    <T x={408} y={66} size={11} fill={GREEN}>עבודה על המערכת</T>
    <T x={408} y={82} ltr size={11} fill={GREEN}>w &gt; 0</T>
    <Arrow x1={365} y1={160} x2={450} y2={160} stroke={C.warn}/>
    <T x={408} y={184} size={11} fill={C.warn}>עבודה של המערכת</T>
    <T x={408} y={200} ltr size={11} fill={C.warn}>w &lt; 0</T>
    <T x={280} y={226} size={12} fill={C.mut}>אנרגיה אינה נוצרת ואינה נעלמת, רק עוברת</T>
    <T x={280} y={248} ltr size={11} fill={C.dim}>H = U + PV ,  ΔH = q_p</T>
  </Fig>;
}

// Heating curve of one mole at 1 atm. Cumulative heat in kJ/mol, temperature in °C.
export const WATER_HEATING_CURVE=[[0,-10],[0.38,0],[6.39,0],[13.92,100],[54.62,100],[55.34,120]];
export function ThermoHeatingCurve({accent}){
  const X=q=>80+q/60*380,Y=Tq=>240-(Tq+20)/150*180;
  const [[,t0],[qFusionStart,tFusion],[qFusionEnd],[qVapStart,tVap],[qVapEnd],[qEnd]]=WATER_HEATING_CURVE;
  const fusion=(qFusionEnd-qFusionStart).toFixed(2), vaporization=(qVapEnd-qVapStart).toFixed(1);
  const d=WATER_HEATING_CURVE.map(([q,t],i)=>(i?'L':'M')+X(q).toFixed(1)+','+Y(t).toFixed(1)).join('');
  const title=`עקומת החימום של מול מים בלחץ אטמוספרי אחד: קרח מתחמם מ־${t0} מעלות צלזיוס, התכה ב־0 מעלות דורשת ${fusion} קילוג׳ול למול, ואיוד בסביבות 100 מעלות דורש ${vaporization} קילוג׳ול למול. הטמפרטורה קבועה במעברי הפאזה; לאחר האיוד הקיטור מתחמם עד 120 מעלות.`;
  return <Fig viewBox="0 -26 560 320" label={title}>
    <T x={202} y={24} size={13} fill={C.ink}>עקומת חימום של מול מים בלחץ אטמוספרי אחד</T>
    <L x1={80} y1={240} x2={460} y2={240} stroke={C.line}/><L x1={80} y1={60} x2={80} y2={240} stroke={C.line}/>
    {[tFusion,tVap].map(Tq=><g key={Tq}><T x={70} y={Y(Tq)+4} anchor="end" ltr size={10} fill={C.mut}>{Tq}</T></g>)}
    <T x={44} y={54} ltr size={11} fill={C.mut}>°C</T>
    <T x={270} y={258} ltr size={11} fill={C.mut}>kJ/mol</T>
    <Curve d={d} stroke={accent||BLUE} w={2.5}/>
    <T x={X(qFusionEnd)+4} y={Y(tFusion)+14} anchor="start" ltr size={10} fill={GREEN}>{`ΔH_fus = ${fusion}`}</T>
    <T x={X((qVapStart+qVapEnd)/2)} y={Y(tVap)-10} ltr size={10} fill={C.warn}>{`ΔH_vap = ${vaporization}`}</T>
    <T x={X(3.2)} y={Y(-13)} size={10} fill={C.ink}>קרח</T>
    <T x={X(8.5)} y={Y(75)} size={10} fill={C.ink}>מים</T>
    <T x={X(qEnd)-4} y={Y(117)} anchor="end" size={10} fill={C.ink}>קיטור</T>
    <T x={280} y={286} size={11} fill={C.mut}>במקטעים האופקיים הפאזה משתנה והטמפרטורה קבועה</T>
  </Fig>;
}

// Formation enthalpy levels: graphite vs diamond and the elements falling to HCHO (lesson values).
export function ThermoFormationLevels({accent}){
  const Y0=140,dd=11,dh=108.6*0.6;
  return <Fig viewBox="0 -26 560 310" label="דיאגרמת מפלסי אנתלפיה: גרפיט באפס ויהלום גבוה ממנו ב-1.9 קילוג'ול למול. היסודות היציבים באפס ופורמלדהיד נמוך מהם ב-108.6 קילוג'ול למול, וזו אנתלפיית ההיווצרות שלו. שני החלקים בקני מידה שונים">
    <T x={280} y={8} size={13} fill={C.ink}>מפלסי אנתלפיה של היווצרות</T>
    <L x1={90} y1={Y0} x2={220} y2={Y0} stroke={C.ink} w={2}/>
    <T x={155} y={Y0+18} size={11} fill={C.ink}>גרפיט</T>
    <T x={155} y={Y0+34} ltr size={10} fill={C.mut}>0</T>
    <L x1={90} y1={Y0-dd} x2={220} y2={Y0-dd} stroke={C.warn} w={2}/>
    <T x={155} y={Y0-dd-8} size={11} fill={C.warn}>יהלום</T>
    <T x={238} y={Y0-dd+4} anchor="start" ltr size={10} fill={C.mut}>+1.9</T>
    <L x1={330} y1={Y0} x2={500} y2={Y0} stroke={C.ink} w={2}/>
    <T x={415} y={Y0-8} ltr size={11} fill={C.ink}>C + H₂ + ½O₂</T>
    <T x={520} y={Y0+4} anchor="start" ltr size={10} fill={C.mut}>0</T>
    <L x1={330} y1={Y0+dh} x2={500} y2={Y0+dh} stroke={GREEN} w={2}/>
    <T x={415} y={Y0+dh+18} ltr size={11} fill={GREEN}>HCHO(g)</T>
    <T x={415} y={Y0+dh+34} ltr size={10} fill={C.mut}>−108.6 kJ/mol</T>
    <Arrow x1={470} y1={Y0+4} x2={470} y2={Y0+dh-4} stroke={GREEN}/>
    <T x={280} y={Y0+dh+66} size={11} fill={C.mut}>ערכי הטבלה, וכל חלק בקנה מידה משלו</T>
  </Fig>;
}

// Hess cycle for NO2 formation: two steps vs the direct sum (lesson values).
export function ThermoHessCycle({accent}){
  const Y=h=>220-h*0.85;
  return <Fig viewBox="0 -26 560 330" label="חוק הס: ½N2 ועוד ½O2 עולים ל-NO בעליה של 90.25 קילוג'ול, יורדים ל-NO2 בירידה של 57.07, והסכום 33.18 שווה לדרך הישירה. הסכום תלוי רק במצב ההתחלתי והסופי">
    <T x={280} y={8} size={13} fill={C.ink}>חוק הס: הדרך לא משנה, רק הקצוות</T>
    <L x1={60} y1={Y(0)} x2={180} y2={Y(0)} stroke={C.ink} w={2}/>
    <T x={120} y={Y(0)+16} ltr size={10} fill={C.mut}>½N₂ + O₂</T>
    <L x1={230} y1={Y(90.25)} x2={350} y2={Y(90.25)} stroke={accent||BLUE} w={2}/>
    <T x={290} y={Y(90.25)-8} ltr size={10} fill={C.ink}>NO + ½O₂</T>
    <T x={290} y={Y(90.25)+16} ltr size={10} fill={C.mut}>+90.25</T>
    <L x1={400} y1={Y(33.18)} x2={520} y2={Y(33.18)} stroke={GREEN} w={2}/>
    <T x={460} y={Y(33.18)-8} ltr size={10} fill={C.ink}>NO₂</T>
    <T x={460} y={Y(33.18)+18} ltr size={10} fill={C.mut}>+33.18</T>
    <Arrow x1={185} y1={Y(0)-4} x2={225} y2={Y(90.25)+4} stroke={accent||BLUE}/>
    <Arrow x1={355} y1={Y(90.25)-4} x2={395} y2={Y(33.18)+4} stroke={C.warn}/>
    <Arrow x1={180} y1={Y(0)+28} x2={420} y2={Y(33.18)+28} stroke={GREEN} dash="4 4"/>
    <T x={300} y={Y(0)+48} ltr size={10} fill={GREEN}>ΔH° = +33.18 kJ</T>
    <T x={280} y={288} size={11} fill={C.mut}>כל שלב הוא מדרגה, והסכום שווה לדרך הישירה</T>
  </Fig>;
}

// Average bond energies from the lesson table, sorted, with the H2 + Cl2 example.
export function ThermoBondBars({accent}){
  const rows=[['N≡N',945],['C≡C',825],['C=C',610],['H–F',564],['O=O',495],['O–H',460],['H–H',435],['H–Cl',430],['C–H',412],['N–H',390],['C–C',346],['Cl–Cl',243],['F–F',157]];
  const bw=v=>v/945*330;
  return <Fig viewBox="0 -26 560 436" label="אנרגיות קשר ממוצעות בקילוג'ול למול: N משולש N הוא 945 ו-F מקושקש F הוא 157. בדוגמה של הנושא: מארבע מאות שלושים וחמש ועוד 243 פחות פעמיים 430 יוצא מינוס 182 קילוג'ול">
    <T x={280} y={8} size={13} fill={C.ink}>אנרגיות קשר ממוצעות</T>
    <T x={280} y={25} ltr size={10} fill={C.mut}>kJ/mol</T>
    {rows.map(([n,v],i)=>{const y=62+i*22;return <g key={i}>
      <T x={150} y={y+11} anchor="end" ltr size={10} fill={C.ink}>{n}</T>
      <rect x={160} y={y} width={bw(v)} height={15} fill={accent||BLUE} opacity={0.8} rx={3}/>
      <T x={160+bw(v)+6} y={y+11} anchor="start" ltr size={10} fill={C.mut}>{v}</T>
    </g>})}
    <T x={280} y={366} ltr size={11} fill={C.ink}>H₂ + Cl₂ → 2HCl :  ΔH ≈ 435 + 243 − 2·430 = −182 kJ</T>
    <T x={280} y={392} size={11} fill={C.mut}>הערכים ממוצעים ונבדלים מעט בין מקורות, כמו שהנושא מציין</T>
  </Fig>;
}

// The intermediate retains oxygen: all three levels have the same atom inventory.
export function ThermoHessCarbon({accent}){
  const levels=[{y:65,label:'C(s, graphite) + O₂(g)',color:C.ink},
    {y:140,label:'CO(g) + ½O₂(g)',color:accent||BLUE},
    {y:300,label:'CO₂(g)',color:GREEN}];
  return <Fig viewBox="0 0 560 390" label="חוק הס בפחמן: יצירת CO מורידה את האנתלפיה ב־110.5 קילוג׳ול, ושריפת CO מורידה אותה בעוד 283.0. יחד מתקבלים 393.5 קילוג׳ול הנפלטים ביצירת CO₂ ישירות. המפלסים סכמטיים.">
    <T x={200} y={40} size={14} fill={C.ink}>אותם מצבי קצה — אותו שינוי אנתלפיה</T>
    {levels.map(({y,label,color})=><g key={label}>
      <L x1={170} y1={y} x2={390} y2={y} stroke={color} w={2}/>
      <T x={280} y={y-12} ltr size={12} fill={color}>{label}</T>
    </g>)}
    <Arrow x1={155} y1={65} x2={155} y2={140} stroke={accent||BLUE}/>
    <T x={85} y={105} ltr size={11} fill={accent||BLUE}>−110.5 kJ</T>
    <Arrow x1={155} y1={140} x2={155} y2={300} stroke={C.warn}/>
    <T x={85} y={222} ltr size={11} fill={C.warn}>−283.0 kJ</T>
    <Arrow x1={410} y1={65} x2={410} y2={300} stroke={GREEN}/>
    <T x={480} y={185} ltr size={11} fill={GREEN}>−393.5 kJ</T>
    <T x={280} y={340} ltr size={13} fill={C.ink}>−110.5 + (−283.0) = −393.5 kJ</T>
    <T x={280} y={370} size={11} fill={C.mut}>מפלסים סכמטיים; הערכים לתגובות כפי שנכתבו</T>
  </Fig>;
}

export const gc2E8Figures={
  'thermo-pv-work':ThermoPvWork,'thermo-cal-tool':CalTool,'thermo-first-law':ThermoFirstLaw,
  'thermo-heating-curve':ThermoHeatingCurve,'thermo-formation-levels':ThermoFormationLevels,
  'thermo-hess-carbon':ThermoHessCarbon,'thermo-hess-cycle':ThermoHessCycle,'thermo-bond-bars':ThermoBondBars
};
export const gc2E8Schematic=new Set(['thermo-pv-work','thermo-first-law']);
