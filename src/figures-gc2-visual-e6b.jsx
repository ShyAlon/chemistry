import {bidiElement} from './bidi-react.js';
import React from 'react';
import {C,T,L,Dot,Fig,Curve} from './figures-core.jsx';
import {AnimatedFigure,seg,lerp} from './anim-core.jsx';
// Titration, extra visual: titration error as the gap between the endpoint volume and the equivalence volume.
// The equivalence volume here is 30.00 mL; the error formula is the lesson's (Vf - Ve) / Ve times 100.

const GREEN='#4ed97a',BLUE='#8fb5ff',AMBER='#f2c14e',RED='#f08a8a';
export const VE=30.00;
export const titrationError=vf=>(vf-VE)/VE*100;
function errFrame(t,{accent,params}){
  const vf=params.vf,e=titrationError(vf),p=seg(t,0.1,0.5),q=seg(t,0.5,0.95),X0=70,X1=490,lo=29,hi=31,X=v=>X0+(v-lo)/(hi-lo)*(X1-X0),Y=120;
  const col=Math.abs(e)<0.05?GREEN:e<0?AMBER:RED;
  const xe=X(VE),xf=X(lerp(VE,vf,q));
  return <>
    <T x={280} y={-10} size={13} fill={C.ink}>הצבע השתנה לפני או אחרי השקילות?</T>
    <T x={280} y={14} size={12} fill={C.mut}>נפח הטיטרנט בעת שינוי הצבע מול נפח השקילות</T>
    <L x1={X0} y1={Y} x2={X1} y2={Y} stroke={C.line}/>
    {[29,29.5,30,30.5,31].map(v=><g key={v}><L x1={X(v)} y1={Y-4} x2={X(v)} y2={Y+4} stroke={C.line}/><T x={X(v)} y={Y+20} ltr size={10} fill={C.mut}>{v.toFixed(1)}</T></g>)}
    <T x={280} y={Y+42} ltr size={11} fill={C.mut}>mL</T>
    <L x1={xe} y1={Y-46} x2={xe} y2={Y} stroke={BLUE} w={2}/>
    <T x={xe} y={Y-56} size={12} fill={BLUE}>שקילות</T>
    <T x={xe} y={Y-70} ltr size={11} fill={BLUE}>30.00</T>
    {p>0.3&&<g><L x1={xf} y1={Y-30} x2={xf} y2={Y} stroke={col} w={2}/><Dot cx={xf} cy={Y-30} r={6} fill={col}/></g>}
    {p>0.3&&<T x={xf} y={Y+62} size={12} fill={col}>סיום</T>}
    {p>0.3&&<T x={xf} y={Y+76} ltr size={11} fill={col}>{(lerp(VE,vf,q)).toFixed(2)}</T>}
    {q>0.9&&<g><T x={280} y={222} ltr size={12} fill={C.mut}>(Vf − Ve) / Ve × 100</T><T x={280} y={246} ltr size={16} fill={col}>{(e>=0?'+':'−')+Math.abs(e).toFixed(2)+' %'}</T></g>}
    {q>0.9&&<T x={280} y={268} size={12} fill={col}>{Math.abs(e)<0.05?'הסיום והשקילות כמעט חופפים':e<0?'שגיאה שלילית: עצרנו לפני השקילות':'שגיאה חיובית: עברנו את השקילות'}</T>}
  </>;
}
export const errSpec={
  id:'titration-error',mode:'timeline',duration:6,viewBox:'0 -26 560 300',
  label:o=>{const e=titrationError(o.vf);return `נקודת הסיום ב-${o.vf.toFixed(2)} מיליליטר והשקילות ב-30.00: שגיאת הטיטרציה ${e>=0?'+':'−'}${Math.abs(e).toFixed(2)} אחוז.`},
  stages:[{at:0,label:'1. השקילות'},{at:0.1,label:'2. נקודת הסיום'},{at:0.5,label:'3. השגיאה'}],
  params:[{id:'vf',label:'נפח בנקודת הסיום',min:29,max:31,step:0.05,value:29.7,unit:'mL',availableFrom:0.6,unavailable:'התקדמו לשלב השגיאה כדי לשנות את נפח הסיום.'}],
  frame:(t,o)=>errFrame(t,o)
};
export const TitrationError=({accent})=><AnimatedFigure spec={errSpec} accent={accent}/>;
export const gc2E6bFigures={'titration-error':TitrationError};
export const gc2E6bSchematic=new Set([]);
