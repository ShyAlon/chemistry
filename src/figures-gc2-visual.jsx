import {bidiElement} from './bidi-react.js';
import React from 'react';
import {C,T,L,Arrow,Dot,Box,Fig,Axis,Curve} from './figures-core.jsx';
import {AnimatedFigure,seg,lerp} from './anim-core.jsx';
// General Chemistry II visuals kept in their own file. Original drawings; the numbers are computed from the
// lesson's own examples (K = 50 for H2 + I2, K = 14.5 for CO + 2H2) or are marked schematic.

const GREEN='#4ed97a',BLUE='#8fb5ff';

// Forward and reverse rate against time: they meet at equilibrium and stay equal.
export function EqRates({accent}){
  return <Fig viewBox="0 -26 560 346" label="קצב התגובה קדימה יורד וקצב התגובה אחורה עולה עד שהם נפגשים בשיווי משקל, ומשם נשארים שווים">
    <Axis x1={70} y1={40} x2={500} y2={250} xLabel="" yLabel="קצב"/>
    <Curve d="M70,60 C130,100 220,134 300,142 L500,142" stroke={BLUE} w={2.6}/>
    <Curve d="M70,248 C130,196 220,152 300,142 L500,142" stroke={GREEN} w={2.6}/>
    <L x1={300} y1={40} x2={300} y2={250} stroke={C.mut} dash="4 4"/>
    <T x={300} y={266} size={12}>שיווי משקל</T>
    <T x={190} y={60} size={12} fill={BLUE}>קצב התגובה קדימה</T>
    <T x={190} y={236} size={12} fill={GREEN}>קצב התגובה אחורה</T>
    <T x={420} y={126} ltr size={13} fill={C.warn}>v₁ = v₋₁</T>
    <T x={280} y={304} size={12}>אחרי שיווי המשקל שני הקצבים שווים, והריכוזים כבר אינם משתנים</T>
  </Fig>;
}

// ICE table for H2 + I2 <-> 2HI, Kc = 50, start 1.00 M of each, drawn as bars. Values from the quadratic, not measured.
export function EqIceBars({accent}){
  const s=Math.sqrt(50),xe=s/(2+s); // extent per 1.00 M start
  const sc=90;                       // px per 1 M
  const Z=215;                       // zero line
  const panels=[
    {x0:30,title:'התחלה',bars:[1,1,0],kind:'abs'},
    {x0:200,title:'שינוי',bars:[-xe,-xe,2*xe],kind:'chg'},
    {x0:370,title:'שיווי משקל',bars:[1-xe,1-xe,2*xe],kind:'abs'}
  ];
  const cols=[BLUE,GREEN,C.warn],names=['H₂','I₂','HI'];
  return <Fig viewBox="0 -26 560 406" label="טבלת ICE כתרשים עמודות לתגובה H₂ + I₂ ⇌ 2HI עם Kc = 50 ו-1.00 מול התחלתי מכל מגיב: התחלה, שינוי ושיווי משקל">
    <T x={280} y={22} ltr size={13}>H₂ + I₂ ⇌ 2HI    Kc = 50</T>
    {panels.map((p,pi)=><g key={pi}>
      <T x={p.x0+75} y={46} size={13} fill={C.ink}>{p.title}</T>
      <L x1={p.x0} y1={Z} x2={p.x0+150} y2={Z} stroke={C.line}/>
      {p.bars.map((v,i)=>{const h=Math.abs(v)*sc,bx=p.x0+10+i*46;
        return <g key={i}>
          <rect x={bx} y={v>=0?Z-h:Z} width={34} height={Math.max(h,1.5)} fill={cols[i]} opacity={0.85} rx={3}/>
          <T x={bx+17} y={v>=0?Z-h-6:Z+h+14} ltr size={11} fill={C.ink}>{(p.kind==='chg'&&v>0?'+':'')+v.toFixed(2)}</T>
          {p.kind!=='chg'&&<T x={bx+17} y={Z+16} ltr size={11} fill={C.mut}>{names[i]}</T>}
        </g>})}
    </g>)}
    {names.map((n,i)=><g key={n}><rect x={150+i*90} y={324} width={14} height={14} fill={cols[i]} rx={2}/><T x={172+i*90} y={336} ltr anchor="start" size={12}>{n}</T></g>)}
    <T x={280} y={364} size={12}>הריכוזים ב-mol/L. ירידה שווה במגיבים, ועלייה כפולה בתוצר</T>
  </Fig>;
}

// K on a log scale for A <-> B (equal coefficients): the share of products is K/(1+K).
export function EqKScale({accent}){
  const rows=[[-5,'10⁻⁵','0.001%'],[-2,'10⁻²','1%'],[0,'1','50%'],[2,'10²','99%'],[5,'10⁵','99.999%']];
  const W=250,x0=150;
  return <Fig viewBox="0 -26 560 356" label="הרכב תערובת שיווי משקל של A ⇌ B לפי גודל K: K קטן מאוד כמעט רק A, K שווה ל-1 חצי חצי, K גדול מאוד כמעט רק B">
    <T x={280} y={22} ltr size={13}>A ⇌ B</T>
    {rows.map(([e,lab,pct],i)=>{const k=Math.pow(10,e),p=k/(1+k),y=44+i*48,wp=Math.min(Math.max(p*W,3),W-3);
      return <g key={i}>
        <T x={120} y={y+19} ltr anchor="end" size={13} fill={C.ink}>K = {lab}</T>
        <rect x={x0} y={y} width={W} height={26} fill={BLUE} opacity={0.75} rx={4}/>
        <rect x={x0} y={y} width={wp} height={26} fill={GREEN} opacity={0.9} rx={4}/>
        <T x={x0+W+14} y={y+19} ltr anchor="start" size={12} fill={C.mut}>{pct} B</T>
      </g>})}
    <rect x={150} y={292} width={14} height={14} fill={GREEN} rx={2}/><T x={172} y={304} ltr anchor="start" size={12}>B (תוצר)</T>
    <rect x={270} y={292} width={14} height={14} fill={BLUE} opacity={0.75} rx={2}/><T x={292} y={304} ltr anchor="start" size={12}>A (מגיב)</T>
    <T x={280} y={326} size={11} fill={C.mut}>כשמקדמי התגובה שווים. K אומר איפה נעצרים, לא כמה מהר מגיעים</T>
  </Fig>;
}

// The three CO + 2H2 <-> CH3OH runs of the lesson table (moles in a 10.0 L flask, 483 K): amounts against time.
// Start and equilibrium amounts come from the table; the curve between them is schematic. K from the table concentrations.
export function EqSameK({accent}){
  const runs=[
    {s:[1,1,0],e:[0.911,0.822,0.0892],K:'14.5'},
    {s:[0,0,1],e:[0.753,1.506,0.247],K:'14.4'},
    {s:[1,1,1],e:[1.380,1.760,0.620],K:'14.5'}];
  const cols=[BLUE,GREEN,C.warn],names=['CO','H₂','CH₃OH'];
  const X0=0,W=150,Y0=182,H=130;
  const path=(s,e)=>Array.from({length:21},(_,i)=>{const u=i/20,v=e+(s-e)*Math.exp(-u/0.18);return (i?'L':'M')+(W*u).toFixed(1)+','+(Y0-v/2*H).toFixed(1)}).join(' ');
  return <Fig viewBox="0 -26 560 386" label="שלושה ניסויים בתגובה CO + 2H₂ ⇌ CH₃OH בכלי של 10 ליטר ב-483 קלווין: כמות המולים מול הזמן. כל ניסוי מתחיל בכמויות אחרות ומגיע לכמויות שיווי משקל אחרות, אבל K מחושב מריכוזי שיווי המשקל יוצא בכולם כמעט אותו דבר, כ-14.5">
    <T x={280} y={20} ltr size={13} fill={C.ink}>CO + 2H₂ ⇌ CH₃OH</T>
    {runs.map((r,ri)=>{const x0=34+ri*176;return <g key={ri} transform={`translate(${x0},0)`}>
      <T x={75} y={46} size={12} fill={C.mut}>ניסוי {ri+1}</T>
      <L x1={X0} y1={Y0-H} x2={X0} y2={Y0}/><L x1={X0} y1={Y0} x2={X0+W+6} y2={Y0}/>
      <T x={-4} y={Y0-H+4} ltr anchor="end" size={10}>2.0</T><T x={-4} y={Y0+4} ltr anchor="end" size={10}>0</T>
      <L x1={X0+W*0.62} y1={Y0-H} x2={X0+W*0.62} y2={Y0} stroke={C.mut} dash="3 4"/>
      {r.s.map((s,i)=><Curve key={i} d={path(s,r.e[i])} stroke={cols[i]} w={2.4}/>)}
      <T x={75} y={Y0+22} size={11} fill={C.mut}>זמן</T>
      <T x={75} y={Y0+46} ltr size={13} fill={C.warn}>K ≈ {r.K}</T>
    </g>})}
    {names.map((n,i)=><g key={n}><rect x={150+i*90} y={290} width={14} height={14} fill={cols[i]} rx={2}/><T x={172+i*90} y={302} ltr anchor="start" size={12}>{n}</T></g>)}
    <T x={280} y={326} ltr size={12} fill={C.mut}>K = [CH₃OH] / ([CO][H₂]²)</T>
    <T x={280} y={346} size={11} fill={C.mut}>ציר אנכי: מולים. נקודות ההתחלה והסיום מהטבלה, צורת העקומה סכמטית</T>
  </Fig>;
}

// Counting gas molecules only: delta n for four reactions. Dots = gas molecules, squares = solids (not counted).
export function EqDeltaN({accent}){
  const rows=[
    ['N₂O₄(g) ⇌ 2NO₂(g)',1,2,0,0,'+1'],
    ['H₂(g) + I₂(g) ⇌ 2HI(g)',2,2,0,0,'0'],
    ['N₂(g) + 3H₂(g) ⇌ 2NH₃(g)',4,2,0,0,'−2'],
    ['CaCO₃(s) ⇌ CaO(s) + CO₂(g)',0,1,1,1,'+1']
  ];
  const dots=(n,x,y,fill)=>Array.from({length:n},(_,i)=><Dot key={i} cx={x+(i%4)*16} cy={y+Math.floor(i/4)*16} r={6} fill={fill} opacity={0.9}/>);
  const sq=(n,x,y)=>Array.from({length:n},(_,i)=><rect key={i} x={x+i*18} y={y-6} width={12} height={12} fill={C.soft} stroke={C.mut} rx={2}/>);
  return <Fig viewBox="0 -26 560 398" label="ספירת מולקולות גז בלבד: Δn הוא מספר מולקולות הגז בתוצרים פחות מספר מולקולות הגז במגיבים, ומוצקים אינם נספרים. ארבע תגובות: Δn שווה 1, 0, מינוס 2 ו-1">
    <T x={280} y={20} size={13} fill={C.ink}>Δn = גז בתוצרים − גז במגיבים</T>
    {rows.map(([rx,a,b,sa,sb,dn],i)=>{const y=62+i*76;return <g key={i}>
      <T x={280} y={y-18} ltr size={12} fill={C.mut}>{rx}</T>
      {dots(a,70,y+6,BLUE)}
      {i===3&&sq(1,70,y+30)}
      <Arrow x1={205} y1={y+6} x2={255} y2={y+6} stroke={C.mut}/>
      {dots(b,300,y+6,GREEN)}
      {i===3&&sq(1,300,y+30)}
      <T x={496} y={y+12} ltr size={15} fill={C.warn}>Δn = {dn}</T>
    </g>})}
    <T x={280} y={346} size={11} fill={C.mut}>עיגול: מולקולת גז. ריבוע: מוצק, אינו נספר</T>
    <T x={280} y={366} ltr size={12} fill={C.mut}>Kp = Kc·(RT)^Δn</T>
  </Fig>;
}

// Equilibrium explorer for H2 + I2 <-> 2HI at one temperature (Kc = 50). Pure functions so tests can call them.
export const K_EXPLORER=50;
export function eqExtent(a,b,c,K=K_EXPLORER){
  const lo0=-c/2,hi0=Math.min(a,b);let lo=lo0,hi=hi0;
  const f=x=>(c+2*x)**2-K*(a-x)*(b-x);
  if(hi<=lo)return lo;
  for(let i=0;i<80;i++){const m=(lo+hi)/2;if(f(m)>0)hi=m;else lo=m}
  return (lo+hi)/2;
}
export const quotient=(a,b,c)=>a*b>0?c*c/(a*b):(c>0?Infinity:null);
function explorerFrame(t,{accent,params}){
  const a=params.h2,b=params.i2,c=params.hi,K=K_EXPLORER;
  const x=eqExtent(a,b,c,K),p=seg(t,0.1,0.85);
  const now=[a-x*p,b-x*p,c+2*x*p],start=[a,b,c],eq=[a-x,b-x,c+2*x];
  const mx=Math.max(1,...start,...eq),sc=160/mx,Z=215;
  const Q=quotient(a,b,c),cols=[BLUE,GREEN,C.warn],names=['H₂','I₂','HI'];
  const qNow=now[0]*now[1]>0?now[2]*now[2]/(now[0]*now[1]):null;
  let msg;
  if(Q===null)msg=a+b+c===0?'אין חומרים: הוסיפו H₂ או HI':(a>0?'חסרים I₂ ו־HI, ולכן אין תגובה':'חסרים H₂ ו־HI, ולכן אין תגובה');
  else if(Q===Infinity||Q>K*(1+1e-6))msg='מנת התגובה גדולה מ-K: התגובה מתקדמת אחורה';
  else if(Q<K*(1-1e-6))msg='מנת התגובה קטנה מ-K: התגובה מתקדמת קדימה';
  else msg='מנת התגובה שווה ל-K: כבר בשיווי משקל';
  const qText=Q===null?'—':Q===Infinity?'∞':Q.toFixed(Q<10?2:1);
  return <>
    <T x={280} y={20} ltr size={13} fill={C.ink}>H₂ + I₂ ⇌ 2HI    K = 50</T>
    <L x1={60} y1={Z} x2={500} y2={Z} stroke={C.line}/>
    {now.map((v,i)=>{const h=Math.max(v*sc,0),bx=120+i*110;return <g key={i}>
      <rect x={bx} y={Z-h} width={60} height={h} fill={cols[i]} opacity={0.88} rx={4}/>
      <rect x={bx} y={Z-start[i]*sc} width={60} height={Math.max(start[i]*sc,0)} fill="none" stroke={C.mut} strokeDasharray="4 3" rx={4}/>
      <L x1={bx-6} y1={Z-eq[i]*sc} x2={bx+66} y2={Z-eq[i]*sc} stroke={C.ink} dash="2 3"/>
      <T x={bx+30} y={Z+18} ltr size={13} fill={C.mut}>{names[i]}</T>
      <T x={bx+30} y={Z-h-6} ltr size={11} fill={C.ink}>{Math.max(v,0).toFixed(2)}</T></g>})}
    <T x={280} y={252} ltr size={13} fill={C.warn}>Q = {qText}{qNow!==null&&p>0?'  →  '+qNow.toFixed(1):''}</T>
    <T x={280} y={276} size={13} fill={C.ink}>{msg}</T>
    <T x={280} y={298} size={11} fill={C.mut}>עמודה: הריכוז כעת. מסגרת בקו מקווקו: ההתחלה. קו מקווקו: שיווי המשקל</T>
    <T x={280} y={316} size={11} fill={C.mut}>ריכוזים ב-mol/L. K = 50 ב-448 °C, כמו בדוגמה בקורס</T>
  </>;
}
export const eqExplorerSpec={
  id:'eq-explorer',duration:8,viewBox:'0 -26 560 356',
  label:o=>`סימולטור שיווי משקל לתגובה H₂ + I₂ ⇌ 2HI עם K = 50. ריכוזים התחלתיים: H₂ ${o.h2}, I₂ ${o.i2}, HI ${o.hi} mol/L. העמודות מראות את ההתקדמות לשיווי משקל`,
  stages:[{at:0,label:'1. מצב התחלתי'},{at:0.12,label:'2. התקדמות לשיווי משקל'},{at:0.86,label:'3. שיווי משקל'}],
  params:[
    {id:'h2',label:'H₂ התחלתי',min:0,max:2,step:0.1,value:1,unit:'M'},
    {id:'i2',label:'I₂ התחלתי',min:0,max:2,step:0.1,value:1,unit:'M'},
    {id:'hi',label:'HI התחלתי',min:0,max:2,step:0.1,value:0,unit:'M'}
  ],
  frame:(t,o)=>explorerFrame(t,o)
};
export const EqExplorer=({accent})=><AnimatedFigure spec={eqExplorerSpec} accent={accent}/>;

export const gc2VisualFigures={
  'eq-rates':EqRates,'eq-ice-bars':EqIceBars,'eq-k-scale':EqKScale,'eq-same-k':EqSameK,'eq-delta-n':EqDeltaN,'eq-explorer':EqExplorer
};
export const gc2VisualSchematic=new Set(['eq-rates','eq-delta-n','eq-same-k']);
