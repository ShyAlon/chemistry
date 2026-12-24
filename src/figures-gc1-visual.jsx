import {bidiElement} from './bidi-react.js';
import React from 'react';
import {C,T,L,Fig} from './figures-core.jsx';
import {AnimatedFigure,seg,lerp} from './anim-core.jsx';
// General chemistry 1 visuals. Every number is quoted from the lessons or computed from their relations.

const GREEN='#4ed97a',BLUE='#8fb5ff',AMBER='#f2c14e';

// G2: weighted average of isotope masses.
export const ISOTOPE_SETS=[
  {name:'Cl',peaks:[[34.969,75.78,'³⁵Cl'],[36.966,24.22,'³⁷Cl']],lo:34,hi:38},
  {name:'Ne',peaks:[[20,90.51,'²⁰Ne'],[21,0.27,'²¹Ne'],[22,9.22,'²²Ne']],lo:19,hi:23}
];
export const isotopePick=k=>{const s=ISOTOPE_SETS[Math.max(0,Math.min(1,Math.round(k)-1))];const avg=s.peaks.reduce((a,[m,f])=>a+m*f/100,0);return {...s,avg}};
const isoX=(d,m)=>60+(m-d.lo)/(d.hi-d.lo)*440;
function isotopeFrame(t,{params}){
  const d=isotopePick(params.k),p=seg(t,0.1,0.6),q=seg(t,0.6,0.97);
  const Y0=200,H=150;
  return <>
    <T x={280} y={-10} size={13} fill={C.ink}>ממוצע משוקלל של מסות האיזוטופים</T>
    <L x1={50} y1={Y0} x2={510} y2={Y0} stroke={C.line}/>
    {d.peaks.map(([m,f,lab],i)=>{const h=lerp(0,f/100*H,p),x=isoX(d,m);return <g key={i}>
      <rect x={x-16} y={Y0-h} width={32} height={Math.max(h,0.5)} fill={i?AMBER:BLUE} opacity={0.85} rx={3}/>
      <T x={x} y={Y0+18} ltr size={12} fill={C.ink}>{lab}</T>
      <T x={x} y={Y0-h-6} ltr size={11} fill={C.mut}>{f}%</T></g>})}
    {q>0&&<g opacity={q}>
      <L x1={isoX(d,d.avg)} y1={Y0-H-10} x2={isoX(d,d.avg)} y2={Y0} stroke={GREEN} w={2} dash="5 4"/>
      <T x={isoX(d,d.avg)} y={Y0-H-18} ltr size={13} fill={GREEN}>{d.avg.toFixed(d.name==='Cl'?2:2)} u</T></g>}
    {q>0.4&&<T x={280} y={252} size={12} fill={GREEN}>הממוצע נוטה לאיזוטופ השכיח, ולכן אינו מספר שלם</T>}
  </>;
}
export const isotopeSpec={
  id:'isotope-average',mode:'timeline',duration:5,viewBox:'0 -26 560 290',
  label:o=>{const d=isotopePick(o.k);return `${d.name}: הממוצע המשוקלל של המסות הוא ${d.avg.toFixed(2)} u, קרוב לאיזוטופ השכיח.`},
  stages:[{at:0,label:'1. האיזוטופים'},{at:0.1,label:'2. השכיחות'},{at:0.6,label:'3. הממוצע'}],
  params:[{id:'k',label:'יסוד (1 כלור, 2 ניאון)',min:1,max:2,step:1,value:1}],
  frame:(t,o)=>isotopeFrame(t,o)
};
export const IsotopeAverage=({accent})=><AnimatedFigure spec={isotopeSpec} accent={accent}/>;

// G9: Dalton's law, the lesson's 5.0 L flask at 20 C.
export const DALTON={V:5.0,T:293.15,R:0.08206,H2:0.50,He:1.25};
export const daltonPress=n=>n*DALTON.R*DALTON.T/DALTON.V;
export const daltonPick=k=>{const j=Math.max(1,Math.min(3,Math.round(k)));const h=j!==2?daltonPress(DALTON.H2):0,e=j!==1?daltonPress(DALTON.He):0;return {j,h,e,total:h+e,n:(j!==2?DALTON.H2:0)+(j!==1?DALTON.He:0)}};
function daltonFrame(t,{params}){
  const d=daltonPick(params.k),p=seg(t,0.1,0.6),q=seg(t,0.6,0.97),Y0=210,S=17;
  const parts=[['H₂',d.h,BLUE],['He',d.e,AMBER]].filter(x=>x[1]>0);
  let acc=0;
  return <>
    <T x={280} y={-10} size={13} fill={C.ink}>לחץ חלקי ולחץ כולל באותו כלי</T>
    <L x1={90} y1={Y0} x2={330} y2={Y0} stroke={C.line}/>
    <g>{parts.map(([lab,v,c],i)=>{const h=lerp(0,v*S,p),y=Y0-acc-h;acc+=v*S;return <g key={i}>
      <rect x={150} y={y} width={100} height={Math.max(h,0.5)} fill={c} opacity={0.85}/>
      <T x={200} y={y+h/2+4} ltr size={12} fill={'#0b1220'}>{lab} {v.toFixed(1)} atm</T></g>})}</g>
    {q>0&&<g opacity={q}><T x={200} y={Y0-d.total*S-10} ltr size={14} fill={GREEN}>{d.total.toFixed(1)} atm</T></g>}
    <T x={430} y={40} size={11} fill={C.mut}>כמות כוללת</T><T x={430} y={60} ltr size={13} fill={C.ink}>{d.n.toFixed(2)} mol</T>
    <T x={430} y={96} size={11} fill={C.mut}>נפח וטמפרטורה</T><T x={430} y={116} ltr size={13} fill={C.ink}>5.0 L, 20 °C</T>
    {q>0.4&&d.j===3&&<T x={280} y={252} size={12} fill={GREEN}>כל גז לוחץ כאילו הוא לבדו, והלחצים מתחברים</T>}
  </>;
}
export const daltonSpec={
  id:'dalton-mix',mode:'timeline',duration:5,viewBox:'0 -26 560 290',
  label:o=>{const d=daltonPick(o.k);return `לחץ כולל ${d.total.toFixed(1)} אטמוספרות: ${d.h.toFixed(1)} ממימן ו-${d.e.toFixed(1)} מהליום.`},
  stages:[{at:0,label:'1. הכלי'},{at:0.1,label:'2. הלחצים החלקיים'},{at:0.6,label:'3. הסכום'}],
  params:[{id:'k',label:'תכולה (1 מימן, 2 הליום, 3 שניהם)',min:1,max:3,step:1,value:3}],
  frame:(t,o)=>daltonFrame(t,o)
};
export const DaltonMix=({accent})=><AnimatedFigure spec={daltonSpec} accent={accent}/>;

// G13: water vapor pressure anchors from the lesson, in mmHg.
export const VP_ANCHORS=[[0,4.6],[20,17.5],[25,23.8],[50,92.5],[100,760]];
export const vpPick=k=>{const [T0,P0]=VP_ANCHORS[Math.max(0,Math.min(4,Math.round(k)-1))];return {T:T0,P:P0,boils:P0>=760,ratio:P0/23.8}};
function vpFrame(t,{params}){
  const d=vpPick(params.k),p=seg(t,0.1,0.6),q=seg(t,0.6,0.97);
  const X=T0=>70+T0/100*400,Y=P0=>220-P0/760*170;
  const pts=VP_ANCHORS.map(([a,b])=>X(a)+','+Y(b)).join(' ');
  return <>
    <T x={280} y={-10} size={13} fill={C.ink}>לחץ האדים של מים מול הטמפרטורה</T>
    <L x1={70} y1={220} x2={480} y2={220} stroke={C.line}/><L x1={70} y1={50} x2={70} y2={220} stroke={C.line}/>
    <L x1={70} y1={Y(760)} x2={480} y2={Y(760)} stroke={C.warn} w={1.4} dash="5 4"/>
    <T x={480} y={Y(760)-6} anchor="end" ltr size={11} fill={C.warn}>760 mmHg</T>
    <polyline points={pts} fill="none" stroke={BLUE} strokeWidth={2} opacity={p}/>
    {VP_ANCHORS.map(([a,b],i)=><circle key={i} cx={X(a)} cy={Y(b)} r={3} fill={BLUE}/>)}
    <circle cx={X(d.T)} cy={Y(d.P)} r={7} fill="none" stroke={d.boils?GREEN:AMBER} strokeWidth={2.5}/>
    <T x={X(d.T)} y={236} ltr size={11} fill={C.ink}>{d.T} °C</T>
    <T x={150} y={92} ltr size={14} fill={d.boils?GREEN:AMBER}>{d.P} mmHg</T>
    {q>0.3&&<T x={280} y={262} size={12} fill={d.boils?GREEN:AMBER}>{d.boils?'הלחץ שווה ללחץ החיצוני: המים רותחים':'הלחץ נמוך מהלחץ החיצוני: אין רתיחה'}</T>}
  </>;
}
export const vpSpec={
  id:'vapor-pressure-curve',mode:'timeline',duration:5,viewBox:'0 -26 560 290',
  label:o=>{const d=vpPick(o.k);return `ב-${d.T} מעלות לחץ האדים של מים כ-${d.P} מילימטר כספית.`},
  stages:[{at:0,label:'1. הצירים'},{at:0.1,label:'2. העקומה'},{at:0.6,label:'3. הרתיחה'}],
  params:[{id:'k',label:'נקודה (1 עד 5: 0, 20, 25, 50, 100)',min:1,max:5,step:1,value:3}],
  frame:(t,o)=>vpFrame(t,o)
};
export const VaporPressureCurve=({accent})=><AnimatedFigure spec={vpSpec} accent={accent}/>;

// G15: particle counting with the van't Hoff factor, water solvent constants from the lesson.
export const KF_WATER=1.86,KB_WATER=0.512;
export const SOLUTES=[{name:'glucose',i:1},{name:'NaCl',i:2},{name:'CaCl₂',i:3}];
export const colligPick=(k,m)=>{const s=SOLUTES[Math.max(0,Math.min(2,Math.round(k)-1))];return {...s,m,dTf:s.i*KF_WATER*m,dTb:s.i*KB_WATER*m}};
function colligFrame(t,{params}){
  const d=colligPick(params.k,params.m),p=seg(t,0.1,0.6),q=seg(t,0.6,0.97),Y0=210,S=52;
  const bars=[['ΔTf',d.dTf,BLUE,160],['ΔTb',d.dTb,AMBER,300]];
  return <>
    <T x={280} y={-10} size={13} fill={C.ink}>כל חלקיק מומס נספר: i כפול m</T>
    <L x1={90} y1={Y0} x2={400} y2={Y0} stroke={C.line}/>
    {bars.map(([lab,v,c,x],i)=>{const h=lerp(0,v*S,p);return <g key={i}>
      <rect x={x-30} y={Y0-h} width={60} height={Math.max(h,0.5)} fill={c} opacity={0.85} rx={3}/>
      <T x={x} y={Y0+18} ltr size={12} fill={C.ink}>{lab}</T>
      {q>0&&<T x={x} y={Y0-h-8} ltr size={12} fill={c}>{v.toFixed(2)} K</T>}</g>})}
    <T x={470} y={40} size={11} fill={C.mut}>מומס</T><T x={470} y={60} ltr size={13} fill={C.ink}>{d.name}</T>
    <T x={470} y={96} size={11} fill={C.mut}>גורם ון הוף</T><T x={470} y={116} ltr size={13} fill={GREEN}>i = {d.i}</T>
    <T x={470} y={152} size={11} fill={C.mut}>מולליות</T><T x={470} y={172} ltr size={13} fill={C.ink}>{d.m.toFixed(2)} m</T>
    {q>0.4&&<T x={240} y={252} size={12} fill={GREEN}>יותר חלקיקים: ירידה גדולה יותר בקיפאון ועלייה גדולה יותר ברתיחה</T>}
  </>;
}
export const colligSpec={
  id:'vant-hoff-count',mode:'timeline',duration:5,viewBox:'0 -26 560 290',
  label:o=>{const d=colligPick(o.k,o.m);return `${d.name} עם i=${d.i} ומולליות ${d.m.toFixed(2)}: ירידת קיפאון ${d.dTf.toFixed(2)} ועליית רתיחה ${d.dTb.toFixed(2)} קלווין.`},
  stages:[{at:0,label:'1. המומס'},{at:0.1,label:'2. החלקיקים'},{at:0.6,label:'3. השינוי'}],
  params:[{id:'k',label:'מומס (1 גלוקוז, 2 NaCl, 3 CaCl₂)',min:1,max:3,step:1,value:2},{id:'m',label:'מולליות',min:0.05,max:0.5,step:0.05,value:0.5}],
  frame:(t,o)=>colligFrame(t,o)
};
export const VantHoffCount=({accent})=><AnimatedFigure spec={colligSpec} accent={accent}/>;

export const gc1VisualFigures={'isotope-average':IsotopeAverage,'dalton-mix':DaltonMix,'vapor-pressure-curve':VaporPressureCurve,'vant-hoff-count':VantHoffCount};
export const gc1VisualSchematic=new Set([]);
