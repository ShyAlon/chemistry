import {bidiElement} from './bidi-react.js';
import React from 'react';
import {C,T,L,Dot,Fig,Curve} from './figures-core.jsx';
import {AnimatedFigure,seg,lerp} from './anim-core.jsx';
// Chemical kinetics I visuals: which plot is a straight line, successive half-lives, and the effect of doubling a concentration.
// All curves come from the lesson's integrated laws with k = 6.9e-3 (the lesson's N2O5 value) and [A]0 = 1 M.

const GREEN='#4ed97a',BLUE='#8fb5ff';
export const K_LESSON=6.9e-3,A0_LESSON=1;
// Concentration at time t for a single-reactant reaction of order n (0, 1 or 2) with -d[A]/dt = k[A]^n.
export const conc=(n,k,A0,t)=>{
  if(n===0)return Math.max(0,A0-k*t);
  if(n===1)return A0*Math.exp(-k*t);
  return 1/(1/A0+k*t);
};
// The time to fall from c to c/2 for order n.
export const halfLife=(n,k,c)=>n===0?c/(2*k):n===1?Math.LN2/k:1/(k*c);
// The three successive half-lives starting from A0.
export const successiveHalfLives=(n,k,A0)=>[0,1,2].map(i=>halfLife(n,k,A0/Math.pow(2,i)));
// The quantity that is a straight line against time for order n.
export const linearQuantity=(n,A)=>n===0?A:n===1?Math.log(A):1/A;
const ORDER_NAMES=['סדר אפס','סדר ראשון','סדר שני'];

function panel({x0,y0,w,h,title,ltr,n,which,accent,p,ymin,ymax}){
  // which: 0 [A], 1 ln[A], 2 1/[A]; the panel that is a line for order n is highlighted.
  const isLine=which===n;
  const Tmax=300,tEnd=Tmax*p;
  const X=t=>x0+t/Tmax*w,Y=v=>y0+h-(v-ymin)/(ymax-ymin)*h;
  const val=A=>which===0?A:which===1?Math.log(Math.max(A,1e-6)):1/Math.max(A,1e-6);
  let d='',started=false;
  for(let t=0;t<=tEnd+1e-9;t+=3){
    const A=conc(n,K_LESSON,A0_LESSON,t);
    if(A<=0.0005&&which!==0)break;
    const v=Math.max(ymin,Math.min(ymax,val(A)));
    d+=(started?'L':'M')+X(t).toFixed(1)+','+Y(v).toFixed(1);started=true;
  }
  return <g>
    <T x={x0+w/2} y={y0-10} ltr size={12} fill={isLine?GREEN:C.ink}>{title}</T>
    <L x1={x0} y1={y0+h} x2={x0+w} y2={y0+h} stroke={C.line}/><L x1={x0} y1={y0} x2={x0} y2={y0+h} stroke={C.line}/>
    {d&&<Curve d={d} stroke={isLine?GREEN:(accent||BLUE)} w={isLine?3:2}/>}
    <T x={x0+w/2} y={y0+h+16} ltr size={10} fill={C.mut}>t</T>
    {isLine&&<T x={x0+w/2} y={y0+h+34} size={11} fill={GREEN}>הגרף הזה ישר</T>}
  </g>;
}
function linesFrame(t,{accent,params}){
  const n=Math.round(params.order),p=seg(t,0.1,0.8);
  return <>
    <T x={280} y={12} size={13} fill={C.ink}>{ORDER_NAMES[n]}: איזה גרף ישר</T>
    {panel({x0:30,y0:50,w:140,h:120,title:'[A]',n,which:0,accent,p,ymin:0,ymax:1})}
    {panel({x0:210,y0:50,w:140,h:120,title:'ln[A]',n,which:1,accent,p,ymin:-3.5,ymax:0})}
    {panel({x0:390,y0:50,w:140,h:120,title:'1/[A]',n,which:2,accent,p,ymin:0,ymax:6})}
    <T x={280} y={236} ltr size={12} fill={C.mut}>k = 6.9·10⁻³ , [A]₀ = 1 M</T>
    <T x={280} y={258} size={11} fill={C.mut}>רק גרף אחד מהשלושה הוא ישר, והוא קובע את הסדר</T>
  </>;
}
export const linesSpec={
  id:'rate-lines',mode:'timeline',duration:6,viewBox:'0 -26 560 292',
  label:o=>`שלושה גרפים של אותה תגובה מסדר ${['אפס','ראשון','שני'][Math.round(o.order)]}: ריכוז, לוגריתם הריכוז והופכי הריכוז מול הזמן. רק אחד מהם ישר`,
  stages:[{at:0,label:'1. שלושת הגרפים'},{at:0.1,label:'2. העקומות מתפתחות'},{at:0.8,label:'3. הגרף הישר'}],
  params:[{id:'order',label:'סדר התגובה: 0 אפס, 1 ראשון, 2 שני',min:0,max:2,step:1,value:1}],
  frame:(t,o)=>linesFrame(t,o)
};
export const RateLines=({accent})=><AnimatedFigure spec={linesSpec} accent={accent}/>;

function halvesFrame(t,{accent,params}){
  const n=Math.round(params.order),hl=successiveHalfLives(n,K_LESSON,A0_LESSON),mx=Math.max(...successiveHalfLives(2,K_LESSON,A0_LESSON));
  const p=seg(t,0.1,0.85);
  const labels=['1 → 1/2','1/2 → 1/4','1/4 → 1/8'];
  return <>
    <T x={280} y={12} size={13} fill={C.ink}>{ORDER_NAMES[n]}: שלושה זמני מחצית חיים רצופים</T>
    {hl.map((v,i)=>{const y=52+i*58,w=lerp(0,v/mx*300,p);return <g key={i}>
      <T x={120} y={y+22} anchor="end" ltr size={12} fill={C.mut}>{labels[i]}</T>
      <rect x={130} y={y+4} width={Math.max(w,1.5)} height={26} fill={accent||BLUE} rx={4}/>
      {p>0.7&&<T x={130+w+8} y={y+22} anchor="start" ltr size={12} fill={C.ink}>{Math.round(v)} s</T>}
    </g>})}
    <T x={280} y={236} size={12} fill={n===1?GREEN:C.ink}>{n===0?'כל מחצית חיים קצרה פי 2 מקודמתה':n===1?'כל מחצית חיים שווה לקודמתה':'כל מחצית חיים ארוכה פי 2 מקודמתה'}</T>
    <T x={280} y={258} ltr size={11} fill={C.mut}>k = 6.9·10⁻³ , [A]₀ = 1 M</T>
  </>;
}
export const halvesSpec={
  id:'rate-halves',mode:'timeline',duration:6,viewBox:'0 -26 560 292',
  label:o=>`זמני מחצית חיים רצופים בתגובה מסדר ${['אפס','ראשון','שני'][Math.round(o.order)]}. בסדר אפס הם מתקצרים, בראשון הם שווים ובשני הם מתארכים`,
  stages:[{at:0,label:'1. התחלת התגובה'},{at:0.1,label:'2. מודדים את מחצית החיים'},{at:0.85,label:'3. משווים'}],
  params:[{id:'order',label:'סדר התגובה: 0 אפס, 1 ראשון, 2 שני',min:0,max:2,step:1,value:1}],
  frame:(t,o)=>halvesFrame(t,o)
};
export const RateHalves=({accent})=><AnimatedFigure spec={halvesSpec} accent={accent}/>;

// Effect on the rate of doubling one concentration, for orders 0 to 3.
export const rateFactor=m=>Math.pow(2,m);
export function RateDoubling({accent}){
  return <Fig viewBox="0 -26 560 276" label="הכפלת ריכוז של חומר אחד. בסדר אפס הקצב לא משתנה, בסדר ראשון הוא פי 2, בסדר שני פי 4 ובסדר שלישי פי 8">
    <T x={280} y={8} size={13} fill={C.ink}>מה קורה לקצב כשמכפילים ריכוז</T>
    {[0,1,2,3].map(m=>{const f=rateFactor(m),y=34+m*46;return <g key={m}>
      <T x={470} y={y+24} anchor="end" size={12} fill={C.ink}>{['סדר אפס','סדר ראשון','סדר שני','סדר שלישי'][m]}</T>
      <rect x={110} y={y+8} width={f*30} height={24} fill={m===0?C.dim:(accent||BLUE)} rx={4}/>
      <T x={110+f*30+8} y={y+25} anchor="start" ltr size={12} fill={C.ink}>×{f}</T>
    </g>})}
    <T x={280} y={236} size={11} fill={C.mut}>הקצב גדל פי 2 בחזקת הסדר, ובסדר אפס הוא אינו משתנה</T>
  </Fig>;
}

export const gc2E10Figures={'rate-lines':RateLines,'rate-halves':RateHalves,'rate-doubling':RateDoubling};
export const gc2E10Schematic=new Set([]);
