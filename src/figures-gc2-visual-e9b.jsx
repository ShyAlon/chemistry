import {bidiElement} from './bidi-react.js';
import React from 'react';
import {C,T,L,Dot,Fig,Curve} from './figures-core.jsx';
import {AnimatedFigure,seg,lerp} from './anim-core.jsx';
// Free energy, extra visual: the direction of a reaction is set by Q against K, not by the sign of the standard value.
// Standard value +10 kJ/mol at 298.15 K (the lesson's own table row), so K is about 0.018.

const GREEN='#4ed97a',BLUE='#8fb5ff',AMBER='#f2c14e',RED='#f08a8a';
export const R=8.314,TEMP=298.15,DG0=10;
export const RTKJ=R*TEMP/1000;
export const KEQ=Math.exp(-DG0/RTKJ);
export const dgRxn=logQ=>DG0+RTKJ*Math.log(10)*logQ;
export const direction=logQ=>{const g=dgRxn(logQ);return Math.abs(g)<0.05?0:g<0?1:-1};
function qFrame(t,{accent,params}){
  const lq=params.lq,g=dgRxn(lq),dir=direction(lq),p=seg(t,0.1,0.5),q=seg(t,0.5,0.95);
  const X0=70,X1=490,lo=-5,hi=1,X=v=>X0+(v-lo)/(hi-lo)*(X1-X0),Y=150,lk=Math.log10(KEQ);
  const col=dir>0?GREEN:dir<0?RED:AMBER;
  return <>
    <T x={280} y={-10} size={13} fill={C.ink}>לאן תתקדם התגובה כשהערך הנוכחי נתון?</T>
    <T x={280} y={16} ltr size={13} fill={BLUE}>{'ΔG° = +10 kJ/mol   (298 K)'}</T>
    <T x={280} y={38} size={12} fill={C.mut}>הערך הסטנדרטי חיובי</T>
    <L x1={X0} y1={Y} x2={X1} y2={Y} stroke={C.line}/>
    {[-5,-4,-3,-2,-1,0,1].map(v=><g key={v}><L x1={X(v)} y1={Y-4} x2={X(v)} y2={Y+4} stroke={C.line}/><T x={X(v)} y={Y+20} ltr size={10} fill={C.mut}>{v}</T></g>)}
    <T x={280} y={Y+42} ltr size={11} fill={C.mut}>log Q</T>
    <L x1={X(lk)} y1={Y-40} x2={X(lk)} y2={Y} stroke={BLUE} w={2}/>
    <T x={X(lk)} y={Y-52} ltr size={12} fill={BLUE}>K</T>
    {p>0.3&&<g><L x1={X(lq)} y1={Y-26} x2={X(lq)} y2={Y} stroke={col} w={2}/><Dot cx={X(lq)} cy={Y-26} r={6} fill={col}/><T x={X(lq)} y={Y-40} ltr size={12} fill={col}>Q</T></g>}
    {q>0.9&&<T x={280} y={236} ltr size={14} fill={col}>{'ΔG = '+(g>=0?'+':'−')+Math.abs(g).toFixed(1)+' kJ/mol'}</T>}
    {q>0.9&&<T x={280} y={260} size={12} fill={col}>{dir>0?'הערך הנוכחי קטן מהקבוע: התגובה מתקדמת קדימה':dir<0?'הערך הנוכחי גדול מהקבוע: התגובה מתקדמת אחורה':'הערך הנוכחי שווה לקבוע: שיווי משקל'}</T>}
  </>;
}
export const qSpec={
  id:'dg-q-direction',mode:'timeline',duration:6,viewBox:'0 -26 560 296',
  label:o=>{const g=dgRxn(o.lq),d=direction(o.lq);return `הערך הסטנדרטי חיובי, והלוגריתם של Q הוא ${o.lq}: שינוי האנרגיה החופשית ${g.toFixed(1)} קילוג'ול למול, ${d>0?'והתגובה מתקדמת קדימה':d<0?'והתגובה מתקדמת אחורה':'ויש שיווי משקל'}.`},
  stages:[{at:0,label:'1. הערך הסטנדרטי'},{at:0.1,label:'2. הערך הנוכחי'},{at:0.5,label:'3. הכיוון'}],
  params:[{id:'lq',label:'הלוגריתם של Q',min:-5,max:1,step:0.5,value:-3,availableFrom:0.25,unavailable:'התקדמו בשלב הערך הנוכחי כדי לשנות את Q.'}],
  frame:(t,o)=>qFrame(t,o)
};
export const DgQDirection=({accent})=><AnimatedFigure spec={qSpec} accent={accent}/>;
export const gc2E9bFigures={'dg-q-direction':DgQDirection};
export const gc2E9bSchematic=new Set([]);
