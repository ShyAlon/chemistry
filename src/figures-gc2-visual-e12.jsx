import {bidiElement} from './bidi-react.js';
import React from 'react';
import {C,T,L,Dot,Fig,Curve} from './figures-core.jsx';
import {AnimatedFigure,seg,lerp} from './anim-core.jsx';
// Redox visuals: oxidation-state changes on a number line, and the acid half-reaction balancing steps for permanganate.

const GREEN='#4ed97a',BLUE='#8fb5ff',AMBER='#ffb454',RED='#ff7a7a';
// Tracked changes: element, species before and after, oxidation number before and after.
export const REDOX=[
  {name:'Fe₂O₃ + 3CO → 2Fe + 3CO₂',rows:[{el:'Fe',a:'Fe₂O₃',b:'Fe',from:3,to:0},{el:'C',a:'CO',b:'CO₂',from:2,to:4}]},
  {name:'MnO₄⁻ + 5Fe²⁺ → Mn²⁺ + 5Fe³⁺',rows:[{el:'Mn',a:'MnO₄⁻',b:'Mn²⁺',from:7,to:2},{el:'Fe',a:'Fe²⁺',b:'Fe³⁺',from:2,to:3}]},
  {name:'Cl₂ + 2OH⁻ → Cl⁻ + ClO⁻ + H₂O',rows:[{el:'Cl',a:'Cl₂',b:'Cl⁻',from:0,to:-1},{el:'Cl',a:'Cl₂',b:'ClO⁻',from:0,to:1}]}
];
// Electrons gained (positive) or lost (negative) per atom: reduction lowers the oxidation number.
export const electronsGained=r=>r.from-r.to;
export const kind=r=>r.to<r.from?'חיזור':'חמצון';
function redoxFrame(t,{accent,params}){
  const R=REDOX[Math.round(params.rxn)],p=seg(t,0.1,0.8);
  const x0=60,w=440,lo=-2,hi=8,X=v=>x0+(v-lo)/(hi-lo)*w;
  return <>
    <T x={280} y={12} ltr size={13} fill={C.ink}>{R.name}</T>
    {R.rows.map((r,i)=>{const y=70+i*76,cur=lerp(r.from,r.to,p),red=r.to<r.from;return <g key={i}>
      <L x1={x0} y1={y} x2={x0+w} y2={y} stroke={C.line}/>
      {[-2,-1,0,1,2,3,4,5,6,7,8].map(v=><g key={v}><L x1={X(v)} y1={y-4} x2={X(v)} y2={y+4} stroke={C.line}/><T x={X(v)} y={y+18} ltr size={9} fill={C.mut}>{(v>0?'+':'')+v}</T></g>)}
      <Dot cx={X(r.from)} cy={y} r={5} fill={C.dim}/>
      <Dot cx={X(cur)} cy={y} r={8} fill={red?GREEN:AMBER}/>
      <T x={X(r.from)} y={y-16} ltr size={11} fill={C.mut}>{r.a}</T>
      {p>0.8&&<T x={X(r.to)} y={y-16} ltr size={11} fill={C.ink}>{r.b}</T>}
      {p>0.8&&<T x={x0+w+4} y={y+4} anchor="start" size={11} fill={red?GREEN:AMBER}>{kind(r)}</T>}
    </g>})}
    <T x={280} y={236} size={12} fill={C.ink}>{R.rows.length&&params.rxn===2?'אותו יסוד גם עולה וגם יורד, ולכן זו אי-פרופורציה':'ירידה במספר החמצון היא חיזור, ועלייה היא חמצון'}</T>
    <T x={280} y={258} size={11} fill={C.mut}>הנקודה האפורה היא המצב ההתחלתי</T>
  </>;
}
export const redoxSpec={
  id:'redox-numbers',duration:5,viewBox:'0 -26 580 292',
  label:o=>'מעקב אחרי מצבי החמצון בתגובה '+REDOX[Math.round(o.rxn)].name,
  stages:[{at:0,label:'1. מצב התחלתי'},{at:0.1,label:'2. המספר משתנה'},{at:0.8,label:'3. חמצון או חיזור'}],
  params:[{id:'rxn',label:'תגובה: 0 ברזל, 1 פרמנגנט, 2 כלור',min:0,max:2,step:1,value:1}],
  frame:(t,o)=>redoxFrame(t,o)
};
export const RedoxNumbers=({accent})=><AnimatedFigure spec={redoxSpec} accent={accent}/>;

// Balancing MnO4- -> Mn2+ in acid, step by step.
export const STEPS=[
  {eq:'MnO₄⁻ → Mn²⁺',h:'חצי תגובה לא מאוזן',left:{H:0,e:0,q:-1,O:4},right:{H2O:0,q:2,O:0}},
  {eq:'MnO₄⁻ → Mn²⁺',h:'Mn מאוזן',},
  {eq:'MnO₄⁻ → Mn²⁺ + 4H₂O',h:'מאזנים חמצן במים'},
  {eq:'8H⁺ + MnO₄⁻ → Mn²⁺ + 4H₂O',h:'מאזנים מימן ב-H⁺'},
  {eq:'5e⁻ + 8H⁺ + MnO₄⁻ → Mn²⁺ + 4H₂O',h:'מאזנים מטען באלקטרונים'}
];
// Charge on each side at step 4: left = -5 + 8 - 1, right = +2.
export const chargeAtStep=(s)=>s>=4?{left:-5+8-1,right:2}:s>=3?{left:8-1,right:2}:{left:-1,right:2};
function stepFrame(t,{accent,params}){
  const s=Math.round(params.step)-1,st=STEPS[s],ch=chargeAtStep(s),ok=ch.left===ch.right;
  return <>
    <T x={290} y={12} size={13} fill={C.ink}>איזון חצי תגובה בסביבה חומצית</T>
    <T x={290} y={86} ltr size={18} fill={ok?GREEN:C.ink}>{st.eq}</T>
    <T x={290} y={130} size={13} fill={accent||BLUE}>{'שלב '+(s+1)+': '+st.h}</T>
    <T x={200} y={190} anchor="end" size={13} fill={C.mut}>מטען שמאל</T>
    <T x={212} y={190} anchor="start" ltr size={13} fill={C.ink}>{(ch.left>0?'+':'')+ch.left}</T>
    <T x={470} y={190} anchor="end" size={13} fill={C.mut}>מטען ימין</T>
    <T x={482} y={190} anchor="start" ltr size={13} fill={C.ink}>{'+'+ch.right}</T>
    <T x={290} y={236} size={12} fill={ok?GREEN:AMBER}>{ok?'המטען שווה משני הצדדים, החצי מאוזן':'המטען עדיין לא שווה'}</T>
    <T x={290} y={258} size={11} fill={C.mut}>סדר הפעולות: אטומים, חמצן, מימן ואחר כך מטען</T>
  </>;
}
export const stepSpec={
  id:'halfreaction-steps',duration:4,viewBox:'0 -26 580 292',
  label:o=>'שלב '+Math.round(o.step)+' באיזון חצי התגובה של פרמנגנט',
  stages:[{at:0,label:'1. המשוואה'},{at:0.5,label:'2. בדיקת מטען'}],
  params:[{id:'step',label:'שלב באיזון',min:1,max:5,step:1,value:1}],
  frame:(t,o)=>stepFrame(t,o)
};
export const HalfReactionSteps=({accent})=><AnimatedFigure spec={stepSpec} accent={accent}/>;

export const gc2E12Figures={'redox-numbers':RedoxNumbers,'halfreaction-steps':HalfReactionSteps};
export const gc2E12Schematic=new Set([]);
