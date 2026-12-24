import {bidiElement} from './bidi-react.js';
import React from 'react';
import {C,T,L,Dot,Fig,Curve} from './figures-core.jsx';
import {AnimatedFigure,seg,lerp} from './anim-core.jsx';
// Electrochemistry, extra visual: the same Zn and Cu electrodes run as a galvanic cell and as an electrolytic cell.
// Only polarity, electron direction and the electrode reactions are shown (no cell potential).

const GREEN='#4ed97a',BLUE='#8fb5ff',AMBER='#ffb454',RED='#ff7a7a';
export const POLARITY=[
 {name:'תא גלווני',how:'התגובה ספונטנית ומייצרת זרם',left:{role:'אנודה',kind:'חמצון',sign:'−',eq:'Zn → Zn²⁺ + 2e⁻'},right:{role:'קתודה',kind:'חיזור',sign:'+',eq:'Cu²⁺ + 2e⁻ → Cu'},flow:1,source:false,note:'האלקטרונים עוזבים את האנודה ונעים לקתודה'},
 {name:'תא אלקטרוליטי',how:'מתח חיצוני גדול מכופה את התגובה ההפוכה',left:{role:'קתודה',kind:'חיזור',sign:'−',eq:'Zn²⁺ + 2e⁻ → Zn'},right:{role:'אנודה',kind:'חמצון',sign:'+',eq:'Cu → Cu²⁺ + 2e⁻'},flow:-1,source:true,note:'המקור החיצוני דוחף אלקטרונים לקתודה, והיא שלילית'}
];
export const pickPolarity=k=>POLARITY[Math.max(1,Math.min(POLARITY.length,Math.round(k)))-1];
function polarityFrame(t,{accent,params}){
  const d=pickPolarity(params.mode),p=seg(t,0.1,0.45),q=seg(t,0.45,0.9),e=(t*3)%1;
  const side=(s,x)=><g>
    <L x1={x} y1={70} x2={x} y2={190} stroke={C.mut} w={14}/>
    <T x={x} y={62} ltr size={16} fill={s.sign==='+'?RED:BLUE}>{s.sign}</T>
    {p>0.5&&<T x={x} y={214} size={12} fill={s.role==='אנודה'?GREEN:AMBER}>{s.role}</T>}
    {q>0.3&&<T x={x} y={234} size={11} fill={C.mut}>{s.kind}</T>}
    {q>0.5&&<T x={x} y={256} ltr size={12} fill={C.ink}>{s.eq}</T>}
  </g>;
  return <>
    <T x={280} y={-10} size={13} fill={C.ink}>{d.name}</T>
    <T x={280} y={8} size={11} fill={BLUE}>{d.how}</T>
    <L x1={130} y1={40} x2={430} y2={40} stroke={C.line}/><L x1={130} y1={40} x2={130} y2={70} stroke={C.line}/><L x1={430} y1={40} x2={430} y2={70} stroke={C.line}/>
    {side(d.left,130)}{side(d.right,430)}
    <L x1={160} y1={150} x2={400} y2={150} stroke={AMBER} w={5} opacity={0.4}/>
    <T x={280} y={140} size={10} fill={AMBER}>גשר מלח</T>
    {d.source&&<><L x1={262} y1={26} x2={262} y2={54} stroke={C.ink} w={3}/><L x1={278} y1={32} x2={278} y2={48} stroke={C.ink} w={3}/><T x={320} y={30} size={10} fill={C.mut}>מקור מתח חיצוני</T></>}
    {p>0.5&&[0,1,2,3].map(i=>{const f=(e+i/4)%1,x=d.flow===1?lerp(140,420,f):lerp(420,140,f);return <Dot key={i} cx={x} cy={40} r={4} fill={GREEN}/>})}
    {q>0.3&&<T x={280} y={104} size={11} fill={GREEN}>{d.note}</T>}
  </>;
}
export const polaritySpec={
  id:'galvanic-vs-electrolytic',mode:'timeline',duration:6,viewBox:'0 -26 560 292',
  label:o=>{const d=pickPolarity(o.mode);return `${d.name}: ${d.how}. ${d.left.role} משמאל ו${d.right.role} מימין, ${d.note}.`},
  stages:[{at:0,label:'1. שתי האלקטרודות'},{at:0.1,label:'2. כיוון האלקטרונים'},{at:0.45,label:'3. התגובות'}],
  params:[{id:'mode',label:'סוג התא (1 גלווני, 2 אלקטרוליטי)',min:1,max:2,step:1,value:1}],
  frame:(t,o)=>polarityFrame(t,o)
};
export const GalvanicVsElectrolytic=({accent})=><AnimatedFigure spec={polaritySpec} accent={accent}/>;
export const gc2E13bFigures={'galvanic-vs-electrolytic':GalvanicVsElectrolytic};
export const gc2E13bSchematic=new Set([]);
