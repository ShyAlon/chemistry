import {bidiElement} from './bidi-react.js';
import React from 'react';
import {C,T,L,Dot,Fig,Curve} from './figures-core.jsx';
import {AnimatedFigure,seg,lerp} from './anim-core.jsx';
// Electrochemistry visuals: a Zn-Cu galvanic cell with electron flow, and the Nernst dependence of a Cd electrode on concentration.

const GREEN='#4ed97a',BLUE='#8fb5ff',AMBER='#ffb454',RED='#ff7a7a';
export const E0={Cu:0.34,Zn:-0.76,Cd:-0.402};
// Standard cell potential: cathode minus anode, both as reduction potentials.
export const cellE0=(cathode,anode)=>cathode-anode;
// Nernst at 25 C for n electrons and reaction quotient Q.
export const nernst=(E0v,n,Q)=>E0v-(0.0592/n)*Math.log10(Q);
// Cd2+ + 2e- -> Cd, so Q = 1/[Cd2+]; the electrode potential for a given exponent of the concentration.
export const cdElectrode=(logc)=>nernst(E0.Cd,2,Math.pow(10,-logc));

function cellFrame(t,{accent,params}){
  const run=Math.round(params.run),p=seg(t,0.1,0.85);
  const V=cellE0(E0.Cu,E0.Zn);
  const e=run?(t*3)%1:0;
  const wire=(f)=>({x:lerp(130,430,f),y:46});
  return <>
    <T x={280} y={12} ltr size={13} fill={C.ink}>Zn | Zn²⁺ || Cu²⁺ | Cu</T>
    <L x1={130} y1={46} x2={430} y2={46} stroke={C.line}/><L x1={130} y1={46} x2={130} y2={92} stroke={C.line}/><L x1={430} y1={46} x2={430} y2={92} stroke={C.line}/>
    <rect x={60} y={100} width={150} height={100} fill="#16365a" opacity={0.5} rx={6}/>
    <rect x={350} y={100} width={150} height={100} fill="#1a5a5a" opacity={0.5} rx={6}/>
    <rect x={118} y={78} width={24} height={110} fill="#9aa3b5" rx={3}/>
    <rect x={418} y={78} width={24} height={110} fill="#d98b5a" rx={3}/>
    <path d="M190,112 L190,86 L370,86 L370,112" stroke={AMBER} strokeWidth={0} fill="none"/>
    <L x1={210} y1={150} x2={350} y2={150} stroke={AMBER} w={6} opacity={0.5}/>
    <T x={280} y={140} size={10} fill={AMBER}>גשר מלח</T>
    <T x={135} y={218} size={12} fill={GREEN}>אנודה: חמצון</T>
    <T x={445} y={218} size={12} fill={RED}>קתודה: חיזור</T>
    {run===1&&[0,1,2,3].map(i=>{const f=((e+i/4)%1),q=wire(f);return <Dot key={i} cx={q.x} cy={q.y} r={5} fill={GREEN}/>})}
    {run===1&&p>0.5&&<T x={280} y={36} size={11} fill={GREEN}>האלקטרונים זורמים מהאנודה לקתודה</T>}
    <T x={280} y={240} ltr size={13} fill={C.ink}>{'E° = 0.34 − (−0.76) = '+V.toFixed(2)+' V'}</T>
    <T x={280} y={260} size={11} fill={C.mut}>פוטנציאל הקתודה פחות פוטנציאל האנודה נותן את מתח התא</T>
  </>;
}
export const cellSpec={
  id:'galvanic-zncu',mode:'timeline',duration:4,viewBox:'0 -26 560 292',
  label:()=>'תא גלווני של אבץ ונחושת. האלקטרונים זורמים בחוט מהאנודה של האבץ לקתודה של הנחושת, והמתח התקני הוא 1.10 וולט',
  stages:[{at:0,label:'1. שני חצאי תא'},{at:0.1,label:'2. זרימת אלקטרונים'},{at:0.85,label:'3. המתח'}],
  params:[{id:'run',label:'זרימה: 0 עצור, 1 הפעל',min:0,max:1,step:1,value:1}],
  frame:(t,o)=>cellFrame(t,o)
};
export const GalvanicZnCu=({accent})=><AnimatedFigure spec={cellSpec} accent={accent}/>;

function nernstFrame(t,{accent,params}){
  const lc=params.logc,p=seg(t,0.1,0.8);
  const x0=70,w=420,y0=40,h=140,lo=-4,hi=0,emin=-0.56,emax=-0.38;
  const X=v=>x0+(v-lo)/(hi-lo)*w,Y=e=>y0+h-(e-emin)/(emax-emin)*h;
  let d='';for(let v=lo;v<=hi+1e-9;v+=0.25)d+=(v===lo?'M':'L')+X(v).toFixed(1)+','+Y(cdElectrode(v)).toFixed(1);
  const E=cdElectrode(lc);
  return <>
    <T x={280} y={12} size={13} fill={C.ink}>פוטנציאל אלקטרודת קדמיום</T>
    <L x1={x0} y1={y0+h} x2={x0+w} y2={y0+h} stroke={C.line}/><L x1={x0} y1={y0} x2={x0} y2={y0+h} stroke={C.line}/>
    <Curve d={d} stroke={accent||BLUE} w={2.5}/>
    {p>0.3&&<><L x1={X(lc)} y1={y0+h} x2={X(lc)} y2={Y(E)} stroke={AMBER} dash="3 3"/><Dot cx={X(lc)} cy={Y(E)} r={6} fill={GREEN}/></>}
    <T x={x0+w/2} y={y0+h+18} ltr size={11} fill={C.mut}>log [Cd²⁺]</T>
    <T x={280} y={232} ltr size={13} fill={C.ink}>{'E = '+E.toFixed(3)+' V'}</T>
    <T x={280} y={256} size={11} fill={C.mut}>כל ירידה פי 10 בריכוז מורידה את הפוטנציאל בכ-0.03 וולט</T>
  </>;
}
export const nernstSpec={
  id:'nernst-cd',mode:'timeline',duration:5,viewBox:'0 -26 560 292',
  label:o=>`פוטנציאל אלקטרודת קדמיום כשהלוגריתם של ריכוז היון הוא ${o.logc}`,
  stages:[{at:0,label:'1. העקומה'},{at:0.1,label:'2. בוחרים ריכוז'},{at:0.8,label:'3. קוראים פוטנציאל'}],
  params:[{id:'logc',label:'log של הריכוז: 0 הוא 1 M, ‏-2 הוא 0.01 M',min:-4,max:0,step:1,value:-2}],
  frame:(t,o)=>nernstFrame(t,o)
};
export const NernstCd=({accent})=><AnimatedFigure spec={nernstSpec} accent={accent}/>;

export const gc2E13Figures={'galvanic-zncu':GalvanicZnCu,'nernst-cd':NernstCd};
export const gc2E13Schematic=new Set(['galvanic-zncu']);
