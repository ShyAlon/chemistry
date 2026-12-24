import {bidiElement} from './bidi-react.js';
import React from 'react';
import {C,T,L,Dot,Fig,Curve} from './figures-core.jsx';
import {AnimatedFigure,seg,lerp} from './anim-core.jsx';
// Kinetics II visuals: temperature and the Arrhenius factor, a catalyst lowering the barrier, and enzyme saturation.

const GREEN='#4ed97a',BLUE='#8fb5ff',AMBER='#ffb454';
export const R_GAS=8.314;
// Rate constant at T relative to its value at T0 for activation energy Ea (J/mol), from the Arrhenius equation.
export const kRatio=(Ea,T0,T)=>Math.exp(Ea/R_GAS*(1/T0-1/T));
export const TEMPS=[300,310,320,330,340];
const EA_KJ=(v)=>v+' kJ/mol';

function arrFrame(t,{accent,params}){
  const Ea=params.Ea*1000,Tsel=params.T,p=seg(t,0.1,0.8);
  const ratios=TEMPS.map(T=>kRatio(Ea,300,T)),mx=Math.max(...ratios);
  const H=130,base=170;
  const sel=kRatio(Ea,300,Tsel);
  return <>
    <T x={280} y={12} size={13} fill={C.ink}>קצב היחסי לעומת 300 K</T>
    <L x1={60} y1={base} x2={500} y2={base} stroke={C.line}/>
    {TEMPS.map((Tk,i)=>{const h=lerp(0,ratios[i]/mx*H,p),x=80+i*88,on=Tk===Tsel;return <g key={Tk}>
      <rect x={x} y={base-h} width={56} height={h} fill={on?GREEN:(accent||BLUE)} opacity={on?1:0.55} rx={3}/>
      <T x={x+28} y={base+16} ltr size={11} fill={on?GREEN:C.mut}>{Tk} K</T>
      {p>0.7&&<T x={x+28} y={base-h-6} ltr size={11} fill={C.ink}>×{ratios[i]<10?ratios[i].toFixed(1):Math.round(ratios[i])}</T>}
    </g>})}
    <T x={280} y={214} size={12} fill={C.ink}>{'E_a = '+params.Ea+' kJ/mol'}</T>
    <T x={280} y={236} size={12} fill={Tsel===310?GREEN:C.mut}>{Tsel===300?'זו נקודת ההשוואה':'ב-'+Tsel+' K הקצב גדל פי '+(sel<10?sel.toFixed(1):Math.round(sel))}</T>
    <T x={280} y={258} size={11} fill={C.mut}>ככל ש-E_a גדולה יותר, הקצב רגיש יותר לטמפרטורה</T>
  </>;
}
export const arrSpec={
  id:'arrhenius-bars',mode:'timeline',duration:6,viewBox:'0 -26 560 292',
  label:o=>`קצב יחסי בחמש טמפרטורות מ-300 עד 340 קלווין עבור אנרגיית אקטיבציה ${o.Ea} קילוג'אול למול`,
  stages:[{at:0,label:'1. בוחרים E_a'},{at:0.1,label:'2. הקצב עולה עם T'},{at:0.8,label:'3. משווים'}],
  params:[{id:'Ea',label:'E_a ב-kJ/mol',min:25,max:100,step:25,value:50},{id:'T',label:'טמפרטורה ב-K',min:300,max:340,step:10,value:310}],
  frame:(t,o)=>arrFrame(t,o)
};
export const ArrheniusBars=({accent})=><AnimatedFigure spec={arrSpec} accent={accent}/>;

// Reaction profile heights (arbitrary energy units): reactants 40, products 15, barrier peak 100, catalysed peak 62.
export const PROFILE={reactants:40,products:15,peak:100,peakCat:62};
export const barrier=(cat)=>(cat?PROFILE.peakCat:PROFILE.peak)-PROFILE.reactants;
export const deltaH=()=>PROFILE.products-PROFILE.reactants;
function catFrame(t,{accent,params}){
  const cat=Math.round(params.cat),pk=cat?PROFILE.peakCat:PROFILE.peak;
  const p=seg(t,0.1,0.8);
  const Y=v=>200-v*1.6, xr=90,xp=470,xm=280;
  const peakY=lerp(Y(PROFILE.peak),Y(pk),p);
  const d=`M${xr-60},${Y(PROFILE.reactants)} L${xr+20},${Y(PROFILE.reactants)} C${xm-70},${Y(PROFILE.reactants)} ${xm-70},${peakY} ${xm},${peakY} C${xm+70},${peakY} ${xm+70},${Y(PROFILE.products)} ${xp-20},${Y(PROFILE.products)} L${xp+60},${Y(PROFILE.products)}`;
  const Ea=lerp(PROFILE.peak-PROFILE.reactants,pk-PROFILE.reactants,p);
  return <>
    <T x={280} y={12} size={13} fill={C.ink}>פרופיל אנרגיה של התגובה</T>
    <L x1={40} y1={Y(PROFILE.reactants)} x2={520} y2={Y(PROFILE.reactants)} stroke={C.line} dash="4 4"/>
    {cat===1&&<Curve d={`M${xr-60},${Y(PROFILE.reactants)} L${xr+20},${Y(PROFILE.reactants)} C${xm-70},${Y(PROFILE.reactants)} ${xm-70},${Y(PROFILE.peak)} ${xm},${Y(PROFILE.peak)} C${xm+70},${Y(PROFILE.peak)} ${xm+70},${Y(PROFILE.products)} ${xp-20},${Y(PROFILE.products)} L${xp+60},${Y(PROFILE.products)}`} stroke={C.dim} w={1.5}/>}
    <Curve d={d} stroke={cat?GREEN:(accent||BLUE)} w={3}/>
    <L x1={xm} y1={Y(PROFILE.reactants)} x2={xm} y2={peakY} stroke={AMBER} w={2}/>
    <T x={xm-10} y={(Y(PROFILE.reactants)+peakY)/2+4} anchor="end" size={12} fill={AMBER}>E_a קדימה</T>
    <T x={xr-30} y={Y(PROFILE.reactants)-8} size={11} fill={C.mut}>מגיבים</T>
    <T x={xp+20} y={Y(PROFILE.products)-8} size={11} fill={C.mut}>תוצרים</T>
    <T x={280} y={236} size={12} fill={cat?GREEN:C.ink}>{cat?'עם קטליזטור: המחסום נמוך יותר וההפרש בין מגיבים לתוצרים לא השתנה':'בלי קטליזטור: מחסום גבוה'}</T>
    <T x={280} y={258} size={11} fill={C.mut}>הקטליזטור משנה את E_a בלבד, ולא את ΔH או את K</T>
  </>;
}
export const catSpec={
  id:'catalyst-profile',mode:'timeline',duration:5,transportWhen:({params})=>params.cat===1,transportUnavailable:'בחרו מצב עם קטליזטור כדי לראות את המחסום משתנה.',viewBox:'0 -26 560 292',
  label:o=>`פרופיל אנרגיה של תגובה ${Math.round(o.cat)?'עם קטליזטור: מחסום נמוך יותר':'בלי קטליזטור'}, כשההפרש בין מגיבים לתוצרים זהה`,
  stages:[{at:0,label:'1. בלי קטליזטור'},{at:0.1,label:'2. המחסום משתנה'},{at:0.8,label:'3. ΔH זהה'}],
  params:[{id:'cat',label:'קטליזטור: 0 בלי, 1 עם',min:0,max:1,step:1,value:0}],
  frame:(t,o)=>catFrame(t,o)
};
export const CatalystProfile=({accent})=><AnimatedFigure spec={catSpec} accent={accent}/>;

// Michaelis-Menten: v / Vmax = s / (1 + s) with s = [S]/K_M.
export const mmFraction=s=>s/(1+s);
function mmFrame(t,{accent,params}){
  const s=params.s,p=seg(t,0.1,0.8);
  const x0=70,w=420,y0=40,h=140,smax=10;
  const X=v=>x0+v/smax*w,Y=f=>y0+h-f*h;
  let d='';for(let v=0;v<=smax+1e-9;v+=0.25)d+=(v===0?'M':'L')+X(v).toFixed(1)+','+Y(mmFraction(v)).toFixed(1);
  const f=mmFraction(s);
  return <>
    <T x={280} y={12} size={13} fill={C.ink}>קצב האנזים מול ריכוז המצע</T>
    <L x1={x0} y1={y0+h} x2={x0+w} y2={y0+h} stroke={C.line}/><L x1={x0} y1={y0} x2={x0} y2={y0+h} stroke={C.line}/>
    <L x1={x0} y1={Y(1)} x2={x0+w} y2={Y(1)} stroke={C.dim} dash="4 4"/>
    <T x={x0-6} y={Y(1)+4} anchor="end" ltr size={10} fill={C.mut}>Vmax</T>
    <Curve d={d} stroke={accent||BLUE} w={2.5}/>
    {p>0.3&&<><L x1={X(s)} y1={y0+h} x2={X(s)} y2={Y(f)} stroke={AMBER} dash="3 3"/><L x1={x0} y1={Y(f)} x2={X(s)} y2={Y(f)} stroke={AMBER} dash="3 3"/><Dot cx={X(s)} cy={Y(f)} r={6} fill={GREEN}/></>}
    <T x={x0+w/2} y={y0+h+18} ltr size={11} fill={C.mut}>[S] / K_M</T>
    <T x={280} y={236} size={12} fill={C.ink}>{'הקצב הוא '+Math.round(f*100)+'% מהקצב המרבי'}</T>
    <T x={280} y={258} size={11} fill={s===1?GREEN:C.mut}>{s===1?'כשריכוז המצע שווה ל-K_M הקצב הוא חצי מהמרבי':'בריכוז נמוך הקצב עולה עם [S], בגבוה הוא מתקרב ל-Vmax'}</T>
  </>;
}
export const mmSpec={
  id:'michaelis-curve',mode:'timeline',duration:5,viewBox:'0 -26 560 292',
  label:o=>`עקומת מיכאליס-מנטן, ריכוז מצע ${o.s} כפול K_M`,
  stages:[{at:0,label:'1. העקומה'},{at:0.1,label:'2. נקודת המצע'},{at:0.8,label:'3. קוראים את הקצב'}],
  params:[{id:'s',label:'[S] ביחידות של K_M',min:0.5,max:10,step:0.5,value:1}],
  frame:(t,o)=>mmFrame(t,o)
};
export const MichaelisCurve=({accent})=><AnimatedFigure spec={mmSpec} accent={accent}/>;

export const gc2E11Figures={'arrhenius-bars':ArrheniusBars,'catalyst-profile':CatalystProfile,'michaelis-curve':MichaelisCurve};
export const gc2E11Schematic=new Set(['catalyst-profile']);
