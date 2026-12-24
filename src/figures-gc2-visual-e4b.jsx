import {bidiElement} from './bidi-react.js';
import React from 'react';
import {C,T,L,Dot,Fig,Curve} from './figures-core.jsx';
import {AnimatedFigure,seg,lerp} from './anim-core.jsx';
// Equilibrium of acids and bases, extra visual: which ion of a salt reacts with water and where the pH lands.
// Constants are the lesson's: Kb of acetate 5.7e-10, Kb of ammonia 1.8e-5, Kw 1.0e-14 at 25 C.

const GREEN='#4ed97a',BLUE='#8fb5ff',AMBER='#f2c14e',RED='#f08a8a';
const sup=n=>String(n).replace(/[\d-]/g,d=>'⁰¹²³⁴⁵⁶⁷⁸⁹⁻'['0123456789-'.indexOf(d)]);
const sci=v=>{const e=Math.floor(Math.log10(v)+1e-12),m=v/Math.pow(10,e);return m.toFixed(1)+'·10'+sup(e)};
export const KW=1e-14,CONC=0.10;
export const SALTS=[
 {salt:'NaCl',ions:'Na⁺ + Cl⁻',who:'אף יון אינו מגיב עם מים',eq:'',K:null,Kname:'',kind:0,kindTxt:'נייטרלית'},
 {salt:'CH₃COONa',ions:'CH₃COO⁻ + Na⁺',who:'האניון הוא בסיס, והנתרן אינו מגיב',eq:'CH₃COO⁻ + H₂O ⇌ CH₃COOH + OH⁻',K:5.7e-10,Kname:'Kb = Kw / Ka',kind:1,kindTxt:'בסיסית'},
 {salt:'NH₄Cl',ions:'NH₄⁺ + Cl⁻',who:'הקטיון הוא חומצה, והכלוריד אינו מגיב',eq:'NH₄⁺ + H₂O ⇌ NH₃ + H₃O⁺',K:KW/1.8e-5,Kname:'Ka = Kw / Kb',kind:-1,kindTxt:'חומצית'}
];
export const pickSalt=k=>{const s=SALTS[Math.max(1,Math.min(SALTS.length,Math.round(k)))-1];
  if(!s.K)return {...s,x:1e-7,pH:7};
  const x=Math.sqrt(s.K*CONC);return {...s,x,pH:s.kind>0?14+Math.log10(x):-Math.log10(x)}};
function saltFrame(t,{accent,params}){
  const d=pickSalt(params.s),p=seg(t,0.1,0.5),q=seg(t,0.5,0.95),X0=70,U=30,Y=206,X=v=>X0+v*U;
  const mk=lerp(7,d.pH,q);
  return <>
    <T x={280} y={-10} size={13} fill={C.ink}>האם תמיסת המלח חומצית, בסיסית או נייטרלית?</T>
    <T x={280} y={18} ltr size={14} fill={BLUE}>{d.salt}  0.10 M</T>
    <T x={280} y={42} ltr size={12} fill={C.mut}>{d.ions}</T>
    {p>0.3&&<T x={280} y={72} size={13} fill={AMBER}>{d.who}</T>}
    {p>0.6&&d.eq&&<T x={280} y={100} ltr size={13} fill={GREEN}>{d.eq}</T>}
    {p>0.8&&d.K&&<T x={280} y={124} ltr size={12} fill={C.mut}>{d.Kname} = {sci(d.K)}</T>}
    <L x1={X(0)} y1={Y} x2={X(14)} y2={Y} stroke={C.line}/>
    {[0,2,4,6,8,10,12,14].map(v=><g key={v}><L x1={X(v)} y1={Y-4} x2={X(v)} y2={Y+4} stroke={C.line}/><T x={X(v)} y={Y+20} ltr size={10} fill={C.mut}>{v}</T></g>)}
    <L x1={X(7)} y1={Y-22} x2={X(7)} y2={Y+4} stroke={C.dim} dash="3 3"/>
    {q>0&&<Dot cx={X(mk)} cy={Y} r={7} fill={d.kind>0?BLUE:d.kind<0?RED:C.mut}/>}
    {q>0.9&&<T x={X(d.pH)} y={Y-34} ltr size={13} fill={C.ink}>pH = {d.pH.toFixed(2)}</T>}
    {q>0.9&&<T x={280} y={Y+52} size={14} fill={d.kind===0?C.mut:GREEN}>{d.kindTxt}</T>}
  </>;
}
export const saltSpec={
  id:'ph-salt-ph',mode:'timeline',duration:6,viewBox:'0 -26 560 290',
  label:o=>{const d=pickSalt(o.s);return `${d.salt} בריכוז 0.10 M: ${d.who}. התמיסה ${d.kindTxt}, pH ${d.pH.toFixed(2)}.`},
  stages:[{at:0,label:'1. המלח'},{at:0.1,label:'2. היון שמגיב'},{at:0.5,label:'3. התוצאה'}],
  params:[{id:'s',label:'מלח (1 עד 3)',min:1,max:3,step:1,value:2}],
  frame:(t,o)=>saltFrame(t,o)
};
export const PhSaltPh=({accent})=><AnimatedFigure spec={saltSpec} accent={accent}/>;
export const gc2E4bFigures={'ph-salt-ph':PhSaltPh};
export const gc2E4bSchematic=new Set([]);
