import {bidiElement} from './bidi-react.js';
import React from 'react';
import {C,T,L,Dot,Fig,Curve} from './figures-core.jsx';
import {AnimatedFigure,seg,lerp} from './anim-core.jsx';
// Mechanisms, extra visual: which step sets the rate law. The three cases are the lesson's own mechanisms
// (slow step first; fast equilibrium then a slow step; the steady-state limit where the first step is slow).

const GREEN='#4ed97a',BLUE='#8fb5ff',AMBER='#f2c14e',RED='#f08a8a';
export const CASES=[
 {name:'צעד איטי ואחריו צעד מהיר',steps:[{eq:'H₂ + ICl → HI + HCl',speed:'איטי',slow:true},{eq:'HI + ICl → I₂ + HCl',speed:'מהיר',slow:false}],cond:'',law:'v = k[H₂][ICl]',note:'הצעד האיטי הוא הראשון, ולכן החוק מכיל רק את המגיבים שלו',inter:'HI'},
 {name:'שיווי משקל מהיר ואחריו צעד איטי',steps:[{eq:'2NO ⇌ N₂O₂',speed:'שיווי משקל מהיר',slow:false},{eq:'N₂O₂ + O₂ → 2NO₂',speed:'איטי',slow:true}],cond:'',law:'v = k₃K[NO]²[O₂]',note:'חומר הביניים מבוטא בעזרת קבוע שיווי המשקל של הצעד המהיר',inter:'N₂O₂'},
 {name:'קירוב המצב היציב, גבול אחד',steps:[{eq:'2NO ⇌ N₂O₂',speed:'איטי',slow:true},{eq:'N₂O₂ + O₂ → 2NO₂',speed:'מהיר',slow:false}],cond:'k₃[O₂] ≫ k₋₁',law:'v = k₁[NO]²',note:'כשחומר הביניים מגיב מהר, הצעד הראשון קובע',inter:'N₂O₂'}
];
export const pickCase=k=>CASES[Math.max(1,Math.min(CASES.length,Math.round(k)))-1];
function mechFrame(t,{accent,params}){
  const d=pickCase(params.m),p=seg(t,0.1,0.5),q=seg(t,0.5,0.95);
  return <>
    <T x={280} y={-10} size={13} fill={C.ink}>איזה צעד קובע את חוק הקצב?</T>
    <T x={280} y={14} size={12} fill={BLUE}>{d.name}</T>
    {d.steps.map((s,i)=>{const y=60+i*70;return <g key={i}>
      <T x={280} y={y} ltr size={14} fill={C.ink}>{s.eq}</T>
      {p>0.3&&<T x={280} y={y+22} size={12} fill={s.slow&&q>0.5?RED:C.mut}>{s.speed}</T>}
      {q>0.5&&s.slow&&<L x1={120} y1={y+34} x2={440} y2={y+34} stroke={RED} w={3}/>}</g>})}
    {p>0.6&&<T x={280} y={202} size={12} fill={C.mut}>חומר ביניים</T>}
    {p>0.6&&<T x={280} y={220} ltr size={13} fill={AMBER}>{d.inter}</T>}
    {d.cond&&q>0.2&&<T x={280} y={244} ltr size={12} fill={C.mut}>{d.cond}</T>}
    {q>0.9&&<T x={280} y={272} ltr size={16} fill={GREEN}>{d.law}</T>}
    {q>0.9&&<T x={280} y={296} size={12} fill={GREEN}>{d.note}</T>}
  </>;
}
export const mechSpec={
  id:'mech-rate-step',mode:'timeline',duration:6,viewBox:'0 -26 560 330',
  label:o=>{const d=pickCase(o.m);return `${d.name}: ${d.note}. חוק הקצב הוא ${d.law}.`},
  stages:[{at:0,label:'1. המנגנון'},{at:0.1,label:'2. חומר הביניים'},{at:0.5,label:'3. חוק הקצב'}],
  params:[{id:'m',label:'בחירת מנגנון (1 עד 3)',min:1,max:3,step:1,value:1}],
  frame:(t,o)=>mechFrame(t,o)
};
export const MechRateStep=({accent})=><AnimatedFigure spec={mechSpec} accent={accent}/>;
export const gc2E11bFigures={'mech-rate-step':MechRateStep};
export const gc2E11bSchematic=new Set([]);
