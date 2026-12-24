import {bidiElement} from './bidi-react.js';
import React from 'react';
import {C,T,L,Dot,Fig,Curve} from './figures-core.jsx';
import {AnimatedFigure,seg,lerp} from './anim-core.jsx';
// Acids and bases, second set of visuals: strong, weak and non electrolytes at the particle level, and the
// conjugate pair identity pKa + pKb = 14. Species and constants are the ones listed in the lesson.

const GREEN='#4ed97a',BLUE='#8fb5ff',AMBER='#f2c14e',RED='#f08a8a';
const sup=n=>String(n).replace(/[\d-]/g,d=>'⁰¹²³⁴⁵⁶⁷⁸⁹⁻'['0123456789-'.indexOf(d)]);
const sci=v=>{const e=Math.floor(Math.log10(v)+1e-12),m=v/Math.pow(10,e);return m.toFixed(1)+'·10'+sup(e)};

// Ten formula units drawn schematically: how many of the ten are split into free ions.
export const ELECTROLYTES=[
 {eq:'MgCl₂ → Mg²⁺ + 2Cl⁻',kind:'אלקטרוליט חזק',split:10,glow:1,note:'מתפרק כמעט לגמרי ליונים, ולכן מוליך היטב',cat:BLUE,an:AMBER},
 {eq:'CH₃COOH ⇌ CH₃COO⁻ + H⁺',kind:'אלקטרוליט חלש',split:1,glow:0.3,note:'מתפרק חלקית וביחס הפיך, ולכן מוליך מעט',cat:BLUE,an:AMBER},
 {eq:'CH₃OH (aq)',kind:'לא אלקטרוליט',split:0,glow:0.04,note:'נשאר מולקולות שלמות, ולכן כמעט אינו מוליך',cat:C.mut,an:C.mut}
];
export const pickElectrolyte=k=>ELECTROLYTES[Math.max(1,Math.min(ELECTROLYTES.length,Math.round(k)))-1];
function electrolyteFrame(t,{accent,params}){
  const d=pickElectrolyte(params.e),p=seg(t,0.1,0.55),q=seg(t,0.55,0.95);
  return <>
    <T x={280} y={-10} size={13} fill={C.ink}>מה קורה לחומר כשמומסים אותו במים?</T>
    <T x={280} y={16} ltr size={13} fill={BLUE}>{d.eq}</T>
    {p>0.05&&<T x={280} y={44} size={14} fill={AMBER}>{d.kind}</T>}
    <Curve d="M50,80 L50,236 L370,236 L370,80" stroke={C.line} w={2}/>
    {Array.from({length:10},(_,i)=>{const cx=104+(i%5)*54,cy=126+Math.floor(i/5)*68,s=i<d.split?lerp(0,20,p):0;return <g key={i}>
      <Dot cx={cx-8-s} cy={cy} r={10} fill={d.cat}/><Dot cx={cx+8+s} cy={cy+(s>0?10:0)*(i%2?1:-1)*0.5} r={10} fill={d.an}/></g>})}
    <Dot cx={450} cy={130} r={34} fill={AMBER} opacity={0.12+0.88*d.glow*q}/>
    <T x={450} y={190} size={12} fill={C.ink}>מוליכות חשמלית</T>
    {q>0.3&&<T x={450} y={212} size={12} fill={d.glow>0.5?GREEN:d.glow>0.1?AMBER:C.mut}>{d.glow>0.5?'גבוהה':d.glow>0.1?'נמוכה':'כמעט אפסית'}</T>}
    {q>0.5&&<T x={280} y={258} size={12} fill={C.mut}>{d.note}</T>}
    <T x={280} y={276} size={11} fill={C.dim}>ציור סכמטי של עשר יחידות מומסות</T>
  </>;
}
export const electrolyteSpec={
  id:'ab-electrolyte-particles',mode:'timeline',duration:6,viewBox:'0 -26 560 310',
  label:o=>{const d=pickElectrolyte(o.e);return `${d.kind}: ${d.eq}. ${d.note}.`},
  stages:[{at:0,label:'1. החומר המומס'},{at:0.1,label:'2. התפרקות'},{at:0.55,label:'3. מוליכות'}],
  params:[{id:'e',label:'חומר (1 עד 3)',min:1,max:3,step:1,value:2}],
  frame:(t,o)=>electrolyteFrame(t,o)
};
export const AbElectrolyte=({accent})=><AnimatedFigure spec={electrolyteSpec} accent={accent}/>;

// Conjugate pair: pKa + pKb = 14 at 25 C. Ka values are the ones listed in the lesson.
export const PAIRS=[
 {a:'HNO₂',b:'NO₂⁻',Ka:7.2e-4},{a:'HF',b:'F⁻',Ka:6.8e-4},{a:'HOCl',b:'OCl⁻',Ka:2.9e-8},{a:'HCN',b:'CN⁻',Ka:6.2e-10},{a:'C₆H₅OH',b:'C₆H₅O⁻',Ka:1.0e-10}
];
export const pickPair=k=>{const r=PAIRS[Math.max(1,Math.min(PAIRS.length,Math.round(k)))-1],pKa=-Math.log10(r.Ka);return {...r,pKa,pKb:14-pKa,Kb:1e-14/r.Ka}};
function pairFrame(t,{accent,params}){
  const d=pickPair(params.k),p=seg(t,0.1,0.45),q=seg(t,0.45,0.9),X0=70,U=30,Y=150;
  const xa=X0+lerp(0,d.pKa,p)*U,xb=xa+(q>0?lerp(0,d.pKb,q)*U:0);
  return <>
    <T x={280} y={-10} size={13} fill={C.ink}>כמה חזק הבסיס הצמוד של החומצה?</T>
    <T x={280} y={22} ltr size={14} fill={BLUE}>{d.a} ⇌ {d.b} + H⁺</T>
    <T x={280} y={50} ltr size={12} fill={C.mut}>Ka = {sci(d.Ka)}</T>
    <L x1={X0} y1={Y+22} x2={X0+14*U} y2={Y+22} stroke={C.line}/>
    {[0,2,4,6,8,10,12,14].map(v=><g key={v}><L x1={X0+v*U} y1={Y+18} x2={X0+v*U} y2={Y+26} stroke={C.line}/><T x={X0+v*U} y={Y+42} ltr size={10} fill={C.mut}>{v}</T></g>)}
    <Curve d={`M${X0},${Y} L${xa},${Y}`} stroke={BLUE} w={20}/>
    {q>0&&<Curve d={`M${xa},${Y} L${xb},${Y}`} stroke={GREEN} w={20}/>}
    {p>0.9&&<T x={X0+d.pKa*U/2} y={Y-22} ltr size={12} fill={BLUE}>pKa = {d.pKa.toFixed(2)}</T>}
    {q>0.9&&<T x={X0+(d.pKa+d.pKb/2)*U} y={Y-22} ltr size={12} fill={GREEN}>pKb = {d.pKb.toFixed(2)}</T>}
    {q>0.9&&<T x={280} y={Y+76} ltr size={14} fill={AMBER}>pKa + pKb = 14</T>}
    {q>0.9&&<T x={280} y={Y+102} ltr size={12} fill={C.mut}>{d.b}: Kb = {sci(d.Kb)}</T>}
    {q>0.9&&<T x={280} y={Y+128} size={12} fill={C.mut}>ככל שהחומצה חזקה יותר, הבסיס הצמוד שלה חלש יותר</T>}
  </>;
}
export const pairSpec={
  id:'ab-pka-pkb',mode:'timeline',duration:6,viewBox:'0 -26 560 310',
  label:o=>{const d=pickPair(o.k);return `${d.a} עם pKa ${d.pKa.toFixed(2)}: הבסיס הצמוד ${d.b} עם pKb ${d.pKb.toFixed(2)}, וביחד 14.`},
  stages:[{at:0,label:'1. החומצה'},{at:0.1,label:'2. pKa'},{at:0.45,label:'3. pKb'}],
  params:[{id:'k',label:'חומצה (1 עד 5)',min:1,max:5,step:1,value:3}],
  frame:(t,o)=>pairFrame(t,o)
};
export const AbPkaPkb=({accent})=><AnimatedFigure spec={pairSpec} accent={accent}/>;

export const gc2E3bFigures={'ab-electrolyte-particles':AbElectrolyte,'ab-pka-pkb':AbPkaPkb};
export const gc2E3bSchematic=new Set([]);
