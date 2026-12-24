import {bidiElement} from './bidi-react.js';
import React from 'react';
import {C,T,L,Dot,Fig,Curve} from './figures-core.jsx';
import {AnimatedFigure,seg,lerp} from './anim-core.jsx';
// Thermochemistry, extra visual: the gap between enthalpy change and internal energy change is the change in moles
// of gas times RT. R = 8.314 J/(mol K) and T = 298.15 K, so RT is about 2.479 kJ/mol.

const GREEN='#4ed97a',BLUE='#8fb5ff',AMBER='#f2c14e',RED='#f08a8a';
export const RT=8.314*298.15/1000;
export const REACTIONS=[
 {rxn:'CaCO₃(s) → CaO(s) + CO₂(g)',dn:1},
 {rxn:'2CO(g) + O₂(g) → 2CO₂(g)',dn:-1},
 {rxn:'H₂(g) + Cl₂(g) → 2HCl(g)',dn:0},
 {rxn:'C(graphite) + ½O₂(g) → CO(g)',dn:0.5}
];
export const pickRxn=k=>{const r=REACTIONS[Math.max(1,Math.min(REACTIONS.length,Math.round(k)))-1];return {...r,gap:r.dn*RT}};
const sgn=v=>v>0?'+':v<0?'−':'';
function gapFrame(t,{accent,params}){
  const d=pickRxn(params.r),p=seg(t,0.1,0.5),q=seg(t,0.5,0.95),Y=190,CX=280,K=36,off=d.gap*K*q;
  const xu=CX-off/2,xh=CX+off/2;
  return <>
    <T x={280} y={-10} size={13} fill={C.ink}>מה ההבדל בין שינוי האנתלפיה לשינוי האנרגיה הפנימית?</T>
    <T x={280} y={22} ltr size={14} fill={BLUE}>{d.rxn}</T>
    {p>0.4&&<T x={280} y={52} ltr size={13} fill={AMBER}>{'Δn(gas) = '+sgn(d.dn)+Math.abs(d.dn)}</T>}
    {p>0.8&&<T x={280} y={76} ltr size={12} fill={C.mut}>R = 8.314 J/(mol·K), T = 298 K</T>}
    <L x1={60} y1={Y} x2={500} y2={Y} stroke={C.line}/>
    {q>0.05&&<g>
      <Dot cx={xu} cy={Y} r={7} fill={GREEN}/><T x={xu} y={Y-18} ltr size={13} fill={GREEN}>ΔU</T>
      <Dot cx={xh} cy={Y} r={7} fill={RED}/><T x={xh} y={Y+30} ltr size={13} fill={RED}>ΔH</T></g>}
    {q>0.9&&<T x={280} y={246} ltr size={13} fill={C.ink}>{'ΔH − ΔU = Δn·RT = '+sgn(d.gap)+Math.abs(d.gap).toFixed(2)+' kJ/mol'}</T>}
    {q>0.9&&<T x={280} y={272} size={12} fill={d.dn===0?GREEN:AMBER}>{d.dn===0?'אין שינוי במולי הגז, ולכן הערכים שווים':d.dn>0?'מולי הגז גדלים, ולכן האנתלפיה גדולה יותר':'מולי הגז קטנים, ולכן האנתלפיה קטנה יותר'}</T>}
  </>;
}
export const dhduSpec={
  id:'thermo-dh-du',mode:'timeline',duration:6,viewBox:'0 -26 560 312',
  label:o=>{const d=pickRxn(o.r);return `התגובה ${d.rxn}: שינוי מולי הגז ${d.dn}, ולכן ההפרש בין האנתלפיה לאנרגיה הפנימית הוא ${d.gap.toFixed(2)} קילוג'ול למול. התרשים סכמטי.`},
  stages:[{at:0,label:'1. התגובה'},{at:0.1,label:'2. מולי הגז'},{at:0.5,label:'3. ההפרש'}],
  params:[{id:'r',label:'בחירת תגובה (1 עד 4)',min:1,max:4,step:1,value:1}],
  frame:(t,o)=>gapFrame(t,o)
};
export const ThermoDhDu=({accent})=><AnimatedFigure spec={dhduSpec} accent={accent}/>;
export const gc2E8bFigures={'thermo-dh-du':ThermoDhDu};
export const gc2E8bSchematic=new Set([]);
