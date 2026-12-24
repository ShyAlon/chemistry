import {bidiElement} from './bidi-react.js';
import React from 'react';
import {C,T,L,Dot,Fig,Curve} from './figures-core.jsx';
import {AnimatedFigure,seg,lerp} from './anim-core.jsx';
// Buffers, extra visual: the same drops of strong acid or base added to pure water and to a buffer. The drop is the
// lesson's (0.05 mL of 1 M HCl or NaOH, 0.05 mmol) in 100 mL; the buffer is 0.10 M formic acid with 0.10 M formate.

const GREEN='#4ed97a',BLUE='#8fb5ff',AMBER='#f2c14e',RED='#f08a8a';
export const PKA=-Math.log10(1.8e-4),VOL_ML=100,DROP_MMOL=0.05,BUF_MMOL=10;
export const waterPH=(kind,drops)=>{const c=DROP_MMOL*drops/(VOL_ML+0.05*drops);if(c<=0)return 7;return kind===1?-Math.log10(c):14+Math.log10(c)};
export const bufferPH=(kind,drops)=>{const d=DROP_MMOL*drops,A=BUF_MMOL+(kind===1?-d:d),HA=BUF_MMOL+(kind===1?d:-d);return PKA+Math.log10(A/HA)};
function bufferFrame(t,{accent,params}){
  const kind=Math.round(params.kind),n=Math.round(params.n),p=seg(t,0.1,0.5),q=seg(t,0.5,0.95),X0=70,U=30,X=v=>X0+v*U;
  const rows=[{y:96,name:'מים טהורים',f:'',a:7,b:waterPH(kind,n)},{y:210,name:'בופר',f:'HCOOH 0.10 M + HCOO⁻ 0.10 M',a:bufferPH(kind,0),b:bufferPH(kind,n)}];
  return <>
    <T x={280} y={-10} size={13} fill={C.ink}>אותה תוספת למים ולבופר: לאן תזוז החומציות?</T>
    <T x={280} y={12} size={12} fill={AMBER}>{kind===1?'חומצה חזקה':'בסיס חזק'}</T><T x={280} y={30} ltr size={12} fill={AMBER}>{n} × 0.05 mmol {kind===1?'HCl':'NaOH'}</T>
    {rows.map((r,i)=>{const mk=lerp(r.a,r.b,q);return <g key={i}>
      <T x={280} y={r.y-34} size={13} fill={C.ink}>{r.name}</T>
      {r.f&&<T x={280} y={r.y-18} ltr size={11} fill={C.mut}>{r.f}</T>}
      <L x1={X(0)} y1={r.y} x2={X(14)} y2={r.y} stroke={C.line}/>
      {[0,2,4,6,8,10,12,14].map(v=><g key={v}><L x1={X(v)} y1={r.y-4} x2={X(v)} y2={r.y+4} stroke={C.line}/><T x={X(v)} y={r.y+18} ltr size={10} fill={C.mut}>{v}</T></g>)}
      <Dot cx={X(r.a)} cy={r.y} r={6} fill="none" stroke={C.mut} w={2}/>
      {q>0&&<Dot cx={X(mk)} cy={r.y} r={7} fill={i===0?RED:GREEN}/>}
      {q>0.9&&<T x={280} y={r.y+42} ltr size={13} fill={i===0?RED:GREEN}>pH {r.a.toFixed(2)} → {r.b.toFixed(2)}   ΔpH = {Math.abs(r.b-r.a)<0.005?'0.00':(r.b-r.a>=0?'+':'−')+Math.abs(r.b-r.a).toFixed(2)}</T>}</g>})}
    <T x={280} y={282} size={11} fill={C.dim}>עיגול ריק לפני התוספת, עיגול מלא אחריה</T>
  </>;
}
export const waterBufSpec={
  id:'buffer-vs-water',mode:'timeline',duration:6,viewBox:'0 -26 560 316',
  label:o=>{const k=Math.round(o.kind),n=Math.round(o.n);return `תוספת של ${n} טיפות של ${k===1?'חומצה חזקה':'בסיס חזק'}: במים החומציות עוברת מ-7.00 ל-${waterPH(k,n).toFixed(2)}, ובבופר מ-${bufferPH(k,0).toFixed(2)} ל-${bufferPH(k,n).toFixed(2)}.`},
  stages:[{at:0,label:'1. לפני התוספת'},{at:0.1,label:'2. התוספת'},{at:0.5,label:'3. התוצאה'}],
  params:[{id:'n',label:'מספר הטיפות',min:1,max:10,step:1,value:1},{id:'kind',label:'סוג התוספת (חומצה 1, בסיס 2)',min:1,max:2,step:1,value:1}],
  frame:(t,o)=>bufferFrame(t,o)
};
export const BufferVsWater=({accent})=><AnimatedFigure spec={waterBufSpec} accent={accent}/>;
export const gc2E5bFigures={'buffer-vs-water':BufferVsWater};
export const gc2E5bSchematic=new Set([]);
