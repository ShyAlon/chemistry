import {bidiElement} from './bidi-react.js';
import React from 'react';
import {C,T,L,Dot,Fig,Curve} from './figures-core.jsx';
import {AnimatedFigure,seg,lerp} from './anim-core.jsx';
// Redox, extra visual: turning a balanced acid-medium half-reaction into its basic-medium form
// (add OH- equal to the number of H+ to both sides, join H+ and OH- into H2O, cancel water).

const GREEN='#4ed97a',BLUE='#8fb5ff',AMBER='#f2c14e',RED='#f08a8a';
export const BASE_CASES=[
 {name:'חיזור היפוכלוריט',acid:'ClO⁻ + 2H⁺ + 2e⁻ → Cl⁻ + H₂O',n:2,added:'ClO⁻ + 2H⁺ + 2OH⁻ + 2e⁻ → Cl⁻ + H₂O + 2OH⁻',joined:'ClO⁻ + 2H₂O + 2e⁻ → Cl⁻ + H₂O + 2OH⁻',base:'ClO⁻ + H₂O + 2e⁻ → Cl⁻ + 2OH⁻'},
 {name:'חמצון כרום שלוש',acid:'Cr(OH)₃ + H₂O → CrO₄²⁻ + 5H⁺ + 3e⁻',n:5,added:'Cr(OH)₃ + H₂O + 5OH⁻ → CrO₄²⁻ + 5H⁺ + 5OH⁻ + 3e⁻',joined:'Cr(OH)₃ + H₂O + 5OH⁻ → CrO₄²⁻ + 5H₂O + 3e⁻',base:'Cr(OH)₃ + 5OH⁻ → CrO₄²⁻ + 4H₂O + 3e⁻'}
];
export const pickBase=k=>BASE_CASES[Math.max(1,Math.min(BASE_CASES.length,Math.round(k)))-1];
function baseFrame(t,{accent,params}){
  const d=pickBase(params.c),a=seg(t,0.05,0.3),b=seg(t,0.3,0.55),c=seg(t,0.55,0.8),e=seg(t,0.8,0.97);
  return <>
    <T x={280} y={-10} size={13} fill={C.ink}>מחצי תגובה בחומצה לחצי תגובה בבסיס</T>
    <T x={280} y={14} size={12} fill={BLUE}>{d.name}</T>
    <T x={280} y={46} size={12} fill={C.mut}>מאוזן בחומצה</T>
    <T x={280} y={66} ltr size={13} fill={C.ink}>{d.acid}</T>
    {a>0.5&&<T x={280} y={100} size={12} fill={AMBER}>מוסיפים לשני הצדדים יוני הידרוקסיד כמספר יוני המימן</T>}
    {a>0.5&&<T x={280} y={120} ltr size={13} fill={C.ink}>{d.added}</T>}
    {b>0.5&&<T x={280} y={154} size={12} fill={AMBER}>יוני מימן והידרוקסיד הופכים למים</T>}
    {b>0.5&&<T x={280} y={174} ltr size={13} fill={C.ink}>{d.joined}</T>}
    {c>0.5&&<T x={280} y={208} size={12} fill={AMBER}>מצמצמים מים משני הצדדים</T>}
    {e>0.5&&<L x1={100} y1={222} x2={460} y2={222} stroke={GREEN} w={3}/>}
    {e>0.5&&<T x={280} y={244} size={12} fill={GREEN}>בסיס</T>}
    {e>0.5&&<T x={280} y={264} ltr size={14} fill={GREEN}>{d.base}</T>}
  </>;
}
export const baseSpec={
  id:'half-acid-to-base',mode:'timeline',duration:7,viewBox:'0 -26 560 300',
  label:o=>{const d=pickBase(o.c);return `${d.name}: בסביבה חומצית ${d.acid}, ובסביבה בסיסית ${d.base}.`},
  stages:[{at:0,label:'1. בחומצה'},{at:0.05,label:'2. מוסיפים הידרוקסיד'},{at:0.3,label:'3. יוצרים מים'},{at:0.55,label:'4. מצמצמים'}],
  params:[{id:'c',label:'בחירת חצי תגובה (1 או 2)',min:1,max:2,step:1,value:1}],
  frame:(t,o)=>baseFrame(t,o)
};
export const HalfAcidToBase=({accent})=><AnimatedFigure spec={baseSpec} accent={accent}/>;
export const gc2E12bFigures={'half-acid-to-base':HalfAcidToBase};
export const gc2E12bSchematic=new Set([]);
