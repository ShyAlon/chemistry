import {bidiElement} from './bidi-react.js';
import React from 'react';
import {C,T,L,Dot,Fig,Curve} from './figures-core.jsx';
import {AnimatedFigure,seg,lerp} from './anim-core.jsx';
// Solubility and Ksp, extra visual: how a precipitate dissolves. A reagent removes one ion, so Q falls below Ksp.
// The reactions are the lesson's; the Q bar is schematic (it shows direction, not a computed value).

const GREEN='#4ed97a',BLUE='#8fb5ff',AMBER='#f2c14e',RED='#f08a8a';
export const CASES=[
 {solid:'Al(OH)₃',reagent:'חומצה (H₃O⁺)',way:'האניון הופך לאלקטרוליט חלש',removed:'OH⁻',eq:'OH⁻ + H₃O⁺ → 2H₂O',dissolves:true},
 {solid:'CaCO₃',reagent:'חומצה (H₃O⁺)',way:'האניון נעלם כגז',removed:'CO₃²⁻',eq:'CaCO₃ + 2H₃O⁺ → Ca²⁺ + CO₂ + 3H₂O',dissolves:true},
 {solid:'MnS',reagent:'חומצה (H₃O⁺)',way:'האניון הופך לחומצה חלשה',removed:'S²⁻',eq:'MnS + 2H₃O⁺ ⇌ Mn²⁺ + H₂S + 2H₂O',dissolves:true},
 {solid:'CuS',reagent:'חומצה חנקתית',way:'חמצון האניון לגפרית',removed:'S²⁻',eq:'3CuS + 2NO₃⁻ + 8H₃O⁺ → 3Cu²⁺ + 3S + 2NO + 12H₂O',dissolves:true},
 {solid:'AgCl',reagent:'אמוניה (NH₃)',way:'הקטיון נקשר לקומפלקס',removed:'Ag⁺',eq:'Ag⁺ + 2NH₃ ⇌ Ag(NH₃)₂⁺',dissolves:true}
];
export const pickCase=k=>CASES[Math.max(1,Math.min(CASES.length,Math.round(k)))-1];
function dissolveFrame(t,{accent,params}){
  const d=pickCase(params.c),p=seg(t,0.1,0.5),q=seg(t,0.5,0.95),X=90,W=380,Y=232,H=70;
  const lvl=lerp(1,0.25,q);
  return <>
    <T x={280} y={-10} size={13} fill={C.ink}>איך מתמוסס המשקע?</T>
    <T x={280} y={16} ltr size={15} fill={BLUE}>{d.solid}</T>
    <T x={280} y={38} size={12} fill={AMBER}>{d.reagent}</T>
    {p>0.3&&<T x={280} y={68} size={13} fill={GREEN}>{d.way}</T>}
    {p>0.5&&<T x={280} y={90} size={12} fill={C.mut}>היון שריכוזו יורד</T>}
    {p>0.5&&<T x={280} y={108} ltr size={14} fill={RED}>{d.removed}</T>}
    {p>0.7&&<T x={280} y={132} ltr size={11} fill={C.mut}>{d.eq}</T>}
    <L x1={X} y1={Y} x2={X+W} y2={Y} stroke={C.line}/>
    <L x1={X} y1={Y-H} x2={X+W} y2={Y-H} stroke={C.line} dash="5 4"/>
    <T x={X+W+4} y={Y-H+4} anchor="start" ltr size={11} fill={C.mut}>Ksp</T>
    <L x1={X+W/2} y1={Y} x2={X+W/2} y2={Y-H*lvl} stroke={q>0.9?GREEN:AMBER} w={26}/>
    <T x={X+W/2} y={Y+18} ltr size={12} fill={q>0.9?GREEN:AMBER}>Q</T>
    {q>0.9&&<T x={280} y={Y+42} ltr size={13} fill={GREEN}>{'Q < Ksp'}</T>}
    {q>0.9&&<T x={280} y={Y+64} size={12} fill={GREEN}>המשקע מתמוסס</T>}
  </>;
}
export const dissolveSpec={
  id:'ksp-dissolve',mode:'timeline',duration:6,viewBox:'0 -26 560 340',
  label:o=>{const d=pickCase(o.c);return `${d.solid} עם ${d.reagent}: ${d.way}, ולכן Q קטן מ-Ksp והמשקע מתמוסס. התרשים סכמטי.`},
  stages:[{at:0,label:'1. המשקע והמגיב'},{at:0.1,label:'2. מה מוסר מהתמיסה'},{at:0.5,label:'3. Q יורד'}],
  params:[{id:'c',label:'בחירת משקע (1 עד 5)',min:1,max:5,step:1,value:1}],
  frame:(t,o)=>dissolveFrame(t,o)
};
export const KspDissolve=({accent})=><AnimatedFigure spec={dissolveSpec} accent={accent}/>;
export const gc2E7bFigures={'ksp-dissolve':KspDissolve};
export const gc2E7bSchematic=new Set(['ksp-dissolve']);
