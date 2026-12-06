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


// ---- Equilibrium part 2: shifts, temperature, catalyst, extraction and logP ----
const SUP={'0':'⁰','1':'¹','2':'²','3':'³','4':'⁴','5':'⁵','6':'⁶','7':'⁷','8':'⁸','9':'⁹','-':'⁻'};
export const sci=(q,d=2)=>{if(!(q>0))return '0';if(q>=0.1&&q<100)return q.toPrecision(d);const e=Math.floor(Math.log10(q)),m=q/Math.pow(10,e);return m.toFixed(d-1)+'·10'+String(e).split('').map(c=>SUP[c]).join('')};
// Deterministic dot positions inside a box, so the picture does not jump between renders.
const spot=(i,x,y,w,h,salt=0)=>[x+8+(((i+salt)*0.6180339887)%1)*(w-16),y+8+(((i+salt)*0.7548776662+0.31)%1)*(h-16)];
const Gas=({n,x,y,w,h,fill,salt=0,r=5})=>Array.from({length:n},(_,i)=>{const [cx,cy]=spot(i,x,y,w,h,salt);return <Dot key={i} cx={cx} cy={cy} r={r} fill={fill} opacity={0.92}/>});

// A <-> B with K = 2.5 on the [A]-[B] plane: adding A or B pushes the point off the K line, the reaction moves it back.
export function EqAbPlane({accent}){
  const ox=96,oy=282,sa=100,sb=100,K=2.5;
  const P=(a,b)=>[ox+a*sa,oy-b*sb];
  const [lx,ly]=P(0.95,K*0.95),[e0x,e0y]=P(0.4,1.0),[a1x,a1y]=P(0.9,1.0);
  const xa=(K*0.9-1.0)/(1+K),[a2x,a2y]=P(0.9-xa,1.0+xa);
  const [b1x,b1y]=P(0.4,1.8),xb=(1.8-K*0.4)/(1+K),[b2x,b2y]=P(0.4+xb,1.8-xb);
  return <Fig viewBox="0 -52 560 408" label="מישור הריכוזים [A] מול [B] לתגובה A ⇌ B עם K = 2.5. כל הנקודות על הישר B = 2.5A הן שיווי משקל. הוספת A מזיזה את הנקודה ימינה, מתחת לישר, ואז התגובה קדימה מחזירה אותה לישר. הוספת B מזיזה אותה למעלה, והתגובה אחורה מחזירה אותה לישר">
    <T x={280} y={18} ltr size={13} fill={C.ink}>A ⇌ B    K = [B] / [A] = 2.5</T>
    <Axis x1={ox} y1={44} x2={ox+240} y2={oy} xLabel="[A]" yLabel="[B]"/>
    <L x1={ox} y1={oy} x2={lx} y2={ly} stroke={GREEN} w={2.4}/>
    <T x={lx+8} y={ly+14} ltr anchor="start" size={12} fill={GREEN}>[B] = 2.5·[A]</T>
    <Arrow x1={a1x} y1={a1y} x2={a2x} y2={a2y} stroke={C.warn} dash="5 4"/>
    <Arrow x1={e0x+6} y1={e0y} x2={a1x-6} y2={a1y} stroke={BLUE}/>
    <Dot cx={e0x} cy={e0y} r={6} fill={GREEN}/><Dot cx={a1x} cy={a1y} r={6} fill={BLUE}/><Dot cx={a2x} cy={a2y} r={6} fill={GREEN}/>
    <T x={e0x-30} y={e0y+34} size={11} fill={C.mut}>שיווי משקל</T>
    <T x={(e0x+a1x)/2} y={e0y+20} size={11} fill={BLUE}>הוספת A</T>
    <T x={a1x+60} y={a1y+16} ltr size={11} fill={C.warn}>Q &lt; K</T><T x={a1x+60} y={a1y+30} size={11} fill={C.warn}>התגובה קדימה</T>
    <Arrow x1={e0x} y1={e0y-8} x2={b1x} y2={b1y+8} stroke={BLUE}/>
    <Arrow x1={b1x+3} y1={b1y+6} x2={b2x-2} y2={b2y-4} stroke={C.warn} dash="5 4"/>
    <Dot cx={b1x} cy={b1y} r={6} fill={BLUE}/><Dot cx={b2x} cy={b2y} r={6} fill={GREEN}/>
    <T x={b1x-40} y={(e0y+b1y)/2} size={11} fill={BLUE}>הוספת B</T>
    <T x={b1x+6} y={b1y-26} ltr size={11} fill={C.warn}>Q &gt; K</T><T x={b1x+6} y={b1y-12} size={11} fill={C.warn}>התגובה אחורה</T>
    <T x={280} y={338} size={11} fill={C.mut}>מה שיורד באחד עולה בשני, והצירים באותו קנה מידה</T>
  </Fig>;
}

// SO3 added to a 10.0 L flask at 1000 K (Kc = 2.8e2): Q jumps above K and the mixture returns. Amounts from the lesson.
export function EqSo3Flask({accent}){
  const V=10,Kc=(s,o,t)=>(t/V)**2/((s/V)**2*(o/V));
  const stages=[{t:'שיווי משקל',v:[0.68,0.32,0.16]},{t:'מיד אחרי ההוספה',v:[1.68,0.32,0.16]},{t:'שיווי משקל חדש',v:[1.46,0.54,0.27]}];
  const cols=[C.warn,BLUE,GREEN],names=['SO₃','SO₂','O₂'],sc=84,Z=232;
  return <Fig viewBox="0 -52 560 414" label="הוספת מול אחד של SO₃ לבלון של 10 ליטר בשיווי משקל ב-1000 קלווין. מיד אחרי ההוספה Q גדול מ-K, ולכן התגובה אחורה, ויש פחות SO₃ ויותר SO₂ ו-O₂. בשיווי המשקל החדש Q שוב שווה בקירוב ל-K">
    <T x={280} y={18} ltr size={13} fill={C.ink}>2SO₂ + O₂ ⇌ 2SO₃    Kc = 2.8·10²</T>
    {stages.map((s,si)=>{const x0=26+si*180,Q=Kc(s.v[1],s.v[2],s.v[0]);return <g key={si}>
      <T x={x0+75} y={46} size={11} fill={C.mut}>{s.t}</T>
      <L x1={x0} y1={Z} x2={x0+150} y2={Z} stroke={C.line}/>
      {s.v.map((v,i)=>{const h=v*sc,bx=x0+10+i*46;return <g key={i}>
        <rect x={bx} y={Z-h} width={34} height={h} fill={cols[i]} opacity={0.85} rx={3}/>
        <T x={bx+17} y={Z-h-6} ltr size={11} fill={C.ink}>{v.toFixed(2)}</T>
        <T x={bx+17} y={Z+16} ltr size={11} fill={C.mut}>{names[i]}</T></g>})}
      <T x={x0+75} y={Z+42} ltr size={13} fill={si===1?C.warn:GREEN}>{si===1?'Q ≈ '+sci(Q)+' > K':'Q ≈ '+sci(Q)+' ≈ K'}</T>
    </g>})}
    <Arrow x1={190} y1={120} x2={218} y2={120} stroke={C.mut}/><Arrow x1={378} y1={120} x2={406} y2={120} stroke={C.mut}/>
    <T x={280} y={310} size={11} fill={C.mut}>מולים לפי הדוגמה בקורס, בנפח עשרה ליטר, וערכי Q מעוגלים</T>
  </Fig>;
}

// Compression of N2 + 3H2 <-> 2NH3: every concentration doubles, Q drops to K/4, the shift removes gas molecules.
export function EqCompress({accent}){
  const panels=[{t:'שיווי משקל',h:96,n:[2,6,4],note:'12 מולקולות גז'},{t:'דחיסה לחצי נפח',h:48,n:[2,6,4],note:'כל הריכוזים כפולים'},{t:'שיווי משקל חדש',h:48,n:[1,3,6],note:'10 מולקולות גז'}];
  const cols=[BLUE,GREEN,C.warn];
  return <Fig viewBox="0 -52 560 384" label="דחיסה לחצי נפח של N₂ + 3H₂ ⇌ 2NH₃: כל הריכוזים מוכפלים, Q יורד לרבע מ-K, והתגובה מתקדמת קדימה לכיוון פחות מולקולות גז, כלומר יותר NH₃">
    <T x={280} y={18} ltr size={13} fill={C.ink}>N₂ + 3H₂ ⇌ 2NH₃    Δn = −2</T>
    {panels.map((p,pi)=>{const x0=24+pi*180,y0=60+(96-p.h);return <g key={pi}>
      <T x={x0+75} y={46} size={11} fill={C.mut}>{p.t}</T>
      <Box x={x0} y={y0} w={150} h={p.h} stroke={C.mut}/>
      <L x1={x0-4} y1={y0} x2={x0+154} y2={y0} stroke={C.ink} w={3}/>
      {(()=>{let k=0;return p.n.map((n,i)=>{const g=<Gas key={i} n={n} x={x0} y={y0} w={150} h={p.h} fill={cols[i]} salt={k*7+pi*0.5} r={p.h<60?4.5:5}/>;k+=n;return g})})()}
      <T x={x0+75} y={176} size={11} fill={C.mut}>{p.note}</T>
    </g>})}
    <Arrow x1={176} y1={112} x2={202} y2={112} stroke={C.mut}/><Arrow x1={356} y1={112} x2={382} y2={112} stroke={C.mut}/>
    {[['N₂',BLUE],['H₂',GREEN],['NH₃',C.warn]].map(([n,c],i)=><g key={n}><circle cx={196+i*70} cy={212} r={5} fill={c}/><T x={206+i*70} y={216} ltr anchor="start" size={12}>{n}</T></g>)}
    <T x={280} y={248} size={12} fill={C.ink}>הנפח קטן פי 2, ולכן כל ריכוז כפול</T><T x={280} y={268} size={12} fill={C.ink}>המונה גדל פי 4 והמכנה פי 16, ולכן Q קטן</T><T x={280} y={288} ltr size={12} fill={C.warn}>Q = K/4</T>
    <T x={280} y={310} size={11} fill={C.mut}>מספר המולקולות להמחשה בלבד</T>
  </Fig>;
}

// Inert gas: at constant volume the partial pressures do not change; at constant total pressure the volume grows.
export function EqInert({accent}){
  const grey='#aab4c2';
  const Panel=({x0,h,title,sub,sub2})=><g>
    <T x={x0+80} y={44} size={12} fill={C.ink}>{title}</T>
    <Box x={x0} y={60+(120-h)} w={160} h={h} stroke={C.mut}/>
    <L x1={x0-4} y1={60+(120-h)} x2={x0+164} y2={60+(120-h)} stroke={C.ink} w={3}/>
    <Gas n={3} x={x0} y={60+(120-h)} w={160} h={h} fill={BLUE} salt={1}/>
    <Gas n={4} x={x0} y={60+(120-h)} w={160} h={h} fill={GREEN} salt={5}/>
    <Gas n={6} x={x0} y={60+(120-h)} w={160} h={h} fill={grey} salt={11} r={4}/>
    <T x={x0+80} y={206} size={11} fill={C.mut}>{sub}</T><T x={x0+80} y={224} size={11} fill={C.warn}>{sub2}</T>
  </g>;
  return <Fig viewBox="0 -52 560 364" label="הוספת גז אציל לתערובת N₂O₄ ⇌ 2NO₂. בנפח קבוע הלחץ הכולל עולה אבל הלחצים החלקיים לא משתנים ולכן אין הזזה. בלחץ כולל קבוע הנפח גדל, הלחצים החלקיים יורדים, והתגובה מתקדמת לכיוון יותר מולקולות גז">
    <T x={280} y={18} ltr size={13} fill={C.ink}>N₂O₄ ⇌ 2NO₂ + גז אציל</T>
    <Panel x0={60} h={90} title="גז אציל בנפח קבוע" sub="הלחץ הכולל עולה, הלחצים החלקיים לא" sub2="אין הזזה"/>
    <Panel x0={340} h={120} title="גז אציל בלחץ כולל קבוע" sub="הנפח גדל, הלחצים החלקיים יורדים" sub2="לכיוון יותר מולקולות גז"/>
    {[['N₂O₄',BLUE],['NO₂',GREEN],['גז אציל',grey]].map(([n,c],i)=><g key={n}><circle cx={186+i*80} cy={262} r={5} fill={c}/><T x={196+i*80} y={266} ltr={n!=='גז אציל'} anchor="start" size={12}>{n}</T></g>)}
  </Fig>;
}

// Temperature: K against T (schematic) and the van't Hoff line ln K against 1/T for 2SO2+O2 -> 2SO3 (K = 32 at 773 K, about 5.9 at 873 K from the lesson's van't Hoff).
export function EqVanthoff({accent}){
  const lnk=[Math.log(32),Math.log(32)+(-94500/8.314)*(1/773-1/873)],it=[1/773,1/873];
  const X=t=>300+((t-1/950)/(1/700-1/950))*220,Y=l=>250-((l-0.8)/(4.4-0.8))*170;
  const p1=[X(it[0]),Y(lnk[0])],p2=[X(it[1]),Y(lnk[1])];
  const sl=(p1[1]-p2[1])/(p1[0]-p2[0]);
  return <Fig viewBox="0 -52 560 434" label="שני תרשימים. משמאל: K כתלות בטמפרטורה, בקירוב סכמטי: בתגובה אנדותרמית K עולה עם הטמפרטורה ובאקסותרמית יורד. מימין: ln K מול 1/T היא קו ישר. בתגובה SO₂ + ½O₂ ⇌ SO₃ K = 32 ב-773 קלווין וכ-5.9 ב-873 קלווין, ולכן השיפוע חיובי ושווה ל-ΔH° חלקי R-">
    <T x={140} y={30} ltr size={12} fill={C.ink}>K = f(T)</T><T x={140} y={44} size={11} fill={C.mut}>סכמטי</T><T x={400} y={34} ltr size={12} fill={C.ink}>ln K = f(1/T)</T><T x={400} y={48} size={11} fill={C.mut}>ימינה: קר יותר</T>
    <Axis x1={56} y1={44} x2={250} y2={250} xLabel="T" yLabel="K"/>
    <Curve d="M50,226 C110,214 160,170 244,70" stroke={C.warn} w={2.6}/>
    <Curve d="M50,70 C110,170 160,214 244,226" stroke={GREEN} w={2.6}/>
    <T x={205} y={66} size={11} fill={C.warn}>אנדותרמית</T><T x={205} y={80} ltr size={11} fill={C.warn}>ΔH° &gt; 0</T><T x={105} y={66} size={11} fill={GREEN}>אקסותרמית</T><T x={105} y={80} ltr size={11} fill={GREEN}>ΔH° &lt; 0</T>
    <Axis x1={290} y1={60} x2={520} y2={250} xLabel="1/T" yLabel="ln K"/>
    <L x1={p2[0]-30} y1={p2[1]+30*sl} x2={p1[0]+30} y2={p1[1]-30*sl} stroke={GREEN} w={2.4}/>
    <Dot cx={p1[0]} cy={p1[1]} r={5} fill={GREEN}/><Dot cx={p2[0]} cy={p2[1]} r={5} fill={GREEN}/>
    <T x={p1[0]-4} y={p1[1]-12} ltr size={11} fill={C.ink}>773 K, K = 32</T>
    <T x={p2[0]+4} y={p2[1]+20} ltr size={11} fill={C.ink}>873 K, K ≈ 5.9</T>
    <T x={280} y={304} size={12} fill={C.ink}>שיפוע הקו חיובי, כי התגובה אקסותרמית</T>
    <T x={280} y={324} ltr size={12} fill={C.ink}>slope = −ΔH°/R</T><T x={280} y={342} ltr size={11} fill={C.mut}>ln(K₂/K₁) = (ΔH°/R)·(1/T₁ − 1/T₂)</T>
  </Fig>;
}

// Catalyst: lower barrier both ways, same start and end energies, same equilibrium, reached sooner.
export function EqCatalyst({accent}){
  return <Fig viewBox="0 -52 560 384" label="קטליזטור מוריד את מחסום האנרגיה בשני הכיוונים, אבל נקודות ההתחלה והסיום ו-ΔH נשארות אותו דבר. משמאל פרופיל אנרגיה עם קטליזטור ובלעדיו, ומימין הריכוז מול הזמן: מגיעים לאותו שיווי משקל, אבל מהר יותר עם קטליזטור">
    <T x={140} y={30} size={12} fill={C.ink}>אנרגיה לאורך התגובה</T><T x={410} y={30} size={12} fill={C.ink}>תוצר מול זמן</T>
    <Axis x1={56} y1={44} x2={250} y2={250} xLabel="מהלך התגובה" yLabel="אנרגיה"/>
    <Curve d="M50,170 C90,170 100,70 140,70 C180,70 190,206 244,206" stroke={BLUE} w={2.6}/>
    <Curve d="M50,170 C90,170 100,120 140,120 C180,120 190,206 244,206" stroke={GREEN} w={2.6}/>
    <T x={140} y={62} size={11} fill={BLUE}>בלי קטליזטור</T><T x={140} y={106} size={11} fill={GREEN}>עם קטליזטור</T>
    <L x1={50} y1={170} x2={100} y2={170} stroke={C.mut} dash="3 3" opacity={0.7}/>
    <T x={66} y={188} size={11}>מגיבים</T><T x={216} y={224} size={11}>תוצרים</T>
    <Axis x1={290} y1={44} x2={520} y2={250} xLabel="זמן" yLabel="תוצר"/>
    <L x1={300} y1={96} x2={510} y2={96} stroke={C.mut} dash="4 4"/>
    <T x={470} y={86} size={11}>שיווי משקל, אותה נקודה</T>
    <Curve d="M300,250 C318,150 350,110 410,100 C450,96 480,96 510,96" stroke={GREEN} w={2.6}/>
    <Curve d="M300,250 C340,200 400,130 470,106 C490,100 500,98 510,96" stroke={BLUE} w={2.6}/>
    <T x={366} y={186} size={11} fill={GREEN}>עם קטליזטור</T><T x={440} y={190} size={11} fill={BLUE}>בלי</T>
    <T x={280} y={314} size={12} fill={C.ink}>קטליזטור משנה רק את הקצב, לא את הקבוע</T>
  </Fig>;
}

// Extraction: the fraction of solute left in the first solvent after n equal portions that together use the same volume.
export const qLeft=(D,V1,V2total,n)=>Math.pow(V1/(V1+D*V2total/n),n);
export function EqExtractN({accent}){
  const ns=[1,2,3,5,10],D=10,V1=50,V2=500,W=230;
  return <Fig viewBox="0 -52 560 384" label="אותם 500 מיליליטר של ממס אורגני, אבל מחולקים ל-1, 2, 3, 5 או 10 מנות, עבור חומר עם D = 10 שמומס ב-50 מיליליטר מים. ככל שיש יותר מנות קטנות נשאר פחות חומר במים: מנה אחת משאירה 1 אחוז, חמש מנות משאירות פחות ממיליונית">
    <T x={280} y={30} size={12} fill={C.ink}>כמה נשאר במים אחרי מיצוי ב-500 mL ממס</T>
    <T x={280} y={48} ltr size={11} fill={C.mut}>D = 10, V₁ = 50 mL</T>
    {ns.map((n,i)=>{const q=qLeft(D,V1,V2/1,n),y=68+i*44,w=Math.max(4,Math.min(W,(-Math.log10(q))/11*W));return <g key={n}>
      <T x={104} y={y+20} size={13} fill={C.ink} anchor="end">{n===1?'מנה אחת':n+' מנות'}</T>
      <rect x={116} y={y} width={W} height={28} fill={C.soft} rx={4}/>
      <rect x={116} y={y} width={w} height={28} fill={n===1?BLUE:GREEN} opacity={0.88} rx={4}/>
      <T x={116+W+10} y={y+19} ltr anchor="start" size={12} fill={C.ink}>q = {sci(q)}</T></g>})}
    <T x={280} y={310} size={11} fill={C.mut}>עמודה ארוכה יותר: נשאר פחות במים</T>
  </Fig>;
}
function extractFrame(t,{accent,params}){
  const D=params.D,V1=params.V1,V2=params.V2,n=Math.round(params.n),p=seg(t,0.1,0.85);
  const rows=[{n:1,t:'מנה אחת'},{n,t:n===1?'מנה אחת':n+' מנות'}];
  const W=250;
  return <>
    <T x={280} y={20} ltr size={13} fill={C.ink}>q = (V₁ / (V₁ + D·V₂/n))ⁿ</T>
    {rows.map((r,i)=>{const q=qLeft(D,V1,V2,r.n),y=48+i*72,w=Math.max(3,Math.min(W,(-Math.log10(Math.max(q,1e-12)))/10*W))*p;return <g key={i}>
      <T x={118} y={y+22} size={13} fill={C.ink} anchor="end">{r.t}</T>
      <rect x={130} y={y} width={W} height={30} fill={C.soft} rx={4}/>
      <rect x={130} y={y} width={w} height={30} fill={i===0?BLUE:GREEN} opacity={0.88} rx={4}/>
      <T x={130+W+10} y={y+20} ltr anchor="start" size={12} fill={C.ink}>q = {sci(q)}</T>
      <T x={130+W/2+30} y={y+50} size={11} fill={C.mut} anchor="end">מופק</T><T x={130+W/2+36} y={y+50} ltr size={11} fill={C.mut} anchor="start">{(1-q)*100>=99.99999?'>99.99999':((1-q)*100).toFixed(q<1e-4?6:2)}%</T></g>})}
    <T x={280} y={214} size={12} fill={C.ink}>{n===1?'בחרו יותר מנה אחת כדי להשוות':'חלוקה ל-'+n+' מנות משאירה פי '+sci(qLeft(D,V1,V2,1)/qLeft(D,V1,V2,n),2)+' פחות במים'}</T>
    <T x={280} y={234} size={11} fill={C.mut}>אותו נפח כולל של ממס. עמודה ארוכה יותר: נשאר פחות</T>
  </>;
}
export const eqExtractSpec={
  id:'eq-extract',duration:6,viewBox:'0 -52 560 324',
  label:o=>`מחשבון מיצוי: D = ${o.D}, נפח המים ${o.V1} מיליליטר, נפח כולל של ממס אורגני ${o.V2} מיליליטר, ${o.n} מנות. העמודות משוות כמה חומר נשאר במים אחרי מנה אחת לעומת ${o.n} מנות`,
  stages:[{at:0,label:'1. התחלה'},{at:0.12,label:'2. מיצוי'},{at:0.86,label:'3. מה נשאר'}],
  params:[
    {id:'D',label:'D (מקדם התפלגות)',min:1,max:100,step:1,value:10,unit:''},
    {id:'V1',label:'נפח המים (mL)',min:10,max:200,step:10,value:50,unit:'mL'},
    {id:'V2',label:'נפח כולל של ממס אורגני (mL)',min:50,max:1000,step:50,value:500,unit:'mL'},
    {id:'n',label:'מספר מנות',min:1,max:10,step:1,value:5,unit:''}
  ],
  frame:(t,o)=>extractFrame(t,o)
};
export const EqExtractExplorer=({accent})=><AnimatedFigure spec={eqExtractSpec} accent={accent}/>;

// logP: shake-flask picture and a schematic of PSA against logP for oral absorption (regions are illustrative, not data).
export function EqLogP({accent}){
  return <Fig viewBox="0 -52 560 394" label="משמאל: חומר שמתחלק בין שכבת אוקטנול לשכבת מים. logP הוא הלוגריתם של היחס בין הריכוז באוקטנול לריכוז במים. מימין: ציר logP, כאשר מתחת ל-0 החומר הידרופילי ומעל 0 ליפופילי">
    <T x={140} y={12} size={12} fill={C.ink}>בקבוק רועד: אוקטנול ומים</T>
    <rect x={70} y={44} width={140} height={86} fill="#e0b64a" opacity={0.28} rx={4}/><rect x={70} y={130} width={140} height={86} fill="#5b8fe8" opacity={0.28} rx={4}/>
    <Box x={70} y={44} w={140} h={172} stroke={C.mut}/>
    <Gas n={11} x={70} y={44} w={140} h={86} fill={C.warn} salt={2} r={4.5}/><Gas n={2} x={70} y={130} w={140} h={86} fill={C.warn} salt={9} r={4.5}/>
    <T x={140} y={36} size={11}>שכבה אורגנית (אוקטנול)</T><T x={140} y={232} size={11}>שכבת מים</T>
    <T x={140} y={262} ltr size={12} fill={C.ink}>P = [C]org / [C]aq</T><T x={140} y={282} ltr size={12} fill={C.ink}>logP = log[C]org − log[C]aq</T>
    <T x={410} y={36} size={12} fill={C.ink}>מדד ההתפלגות</T>
    <Arrow x1={300} y1={150} x2={520} y2={150} stroke={C.mut}/>
    {[-2,-1,0,1,2,3,4,5].map((v,i)=>{const x=316+i*28;return <g key={v}><L x1={x} y1={144} x2={x} y2={156} stroke={C.mut}/><T x={x} y={174} ltr size={11}>{v}</T></g>})}
    <T x={376} y={104} size={12} fill={BLUE}>הידרופילי</T><T x={376} y={120} ltr size={11} fill={BLUE}>P &lt; 1</T><T x={480} y={104} size={12} fill={C.warn}>ליפופילי</T><T x={480} y={120} ltr size={11} fill={C.warn}>P &gt; 1</T>
    <T x={316+2*28} y={196} ltr size={11} fill={C.mut}>logP = 0: P = 1</T>
    <T x={280} y={312} size={11} fill={C.mut}>המדד נמדד בניסוי או מחושב, ואינו מספיק לבדו</T>
  </Fig>;
}
export function EqPsaLogP({accent}){
  const Z=[[110,120],[150,100],[130,150],[170,170],[190,140],[100,180],[220,110],[160,130]];
  const O=[[300,200],[330,150],[360,220],[400,110],[380,180],[270,230],[420,200]];
  return <Fig viewBox="0 -52 560 394" label="תרשים סכמטי של logP מול שטח פנים קוטבי PSA. חומרים שנספגים היטב בפה נוטים להיות באזור של PSA קטן ו-logP בינוני, וחומרים עם PSA גדול נספגים פחות. האזורים להמחשה בלבד ואינם נתונים מדודים">
    <T x={240} y={30} size={12} fill={C.ink}>תרשים סכמטי: קוטביות מול שומניות</T>
    <Axis x1={80} y1={40} x2={500} y2={270} xLabel="שטח פנים קוטבי" yLabel="logP"/>
    <ellipse cx={160} cy={140} rx={90} ry={66} fill={GREEN} opacity={0.14} stroke={GREEN} strokeDasharray="5 4"/>
    <ellipse cx={350} cy={190} rx={96} ry={60} fill={C.warn} opacity={0.12} stroke={C.warn} strokeDasharray="5 4"/>
    {Z.map(([x,y],i)=><Dot key={i} cx={x+10} cy={y-10} r={4} fill={GREEN} opacity={0.9}/>)}
    {O.map(([x,y],i)=><Dot key={i} cx={x} cy={y-10} r={4} fill={C.warn} opacity={0.9}/>)}
    <T x={150} y={58} size={11} fill={GREEN}>נספג היטב בפה</T><T x={400} y={118} size={11} fill={C.warn}>נספג פחות</T>
    <T x={280} y={326} size={11} fill={C.mut}>הנקודות והאליפסות להמחשה בלבד</T>
  </Fig>;
}

// Le Chatelier simulator for N2 + 3H2 <-> 2NH3 (exothermic). Pure functions so tests can call them.
export const LC={K0:1/3,T0:700,dHR:-92000/8.314,n0:[1,3,3]};
export function lcSolve({dN=0,dA=0,v=1,dT=0}){
  const nN=LC.n0[0]+dN,nH=LC.n0[1],nA=LC.n0[2]+dA,T=LC.T0+dT;
  const K=LC.K0*Math.exp(-LC.dHR*(1/T-1/LC.T0));
  const Q=nN*nH>0?nA*nA*v*v/(nN*Math.pow(nH,3)):(nA>0?Infinity:null);
  const f=x=>(nA+2*x)**2*v*v-K*(nN-x)*Math.pow(nH-3*x,3);
  let lo=-nA/2,hi=Math.min(nN,nH/3);
  if(hi>lo){for(let i=0;i<80;i++){const m=(lo+hi)/2;if(f(m)>0)hi=m;else lo=m}}
  const x=(lo+hi)/2;
  return {K,Q,x,start:[nN,nH,nA],eq:[nN-x,nH-3*x,nA+2*x],T};
}
function lcFrame(t,{accent,params}){
  const o=lcSolve({dN:params.dN,dA:params.dA,v:params.v,dT:params.dT}),p=seg(t,0.1,0.85);
  const cols=[BLUE,GREEN,C.warn],names=['N₂','H₂','NH₃'];
  const now=o.start.map((s,i)=>s+(o.eq[i]-s)*p),mx=Math.max(1,...o.start,...o.eq),sc=130/mx,Z=205;
  const none=params.dN===0&&params.dA===0&&params.v===1&&params.dT===0;
  let msg;
  if(none)msg='אין הפרעה: המערכת בשיווי משקל';
  else if(o.Q===null)msg='אין חומרים';
  else if(o.Q===Infinity||o.Q>o.K*(1+1e-6))msg='מנת התגובה גדולה מ-K: התגובה אחורה, פחות אמוניה';
  else if(o.Q<o.K*(1-1e-6))msg='מנת התגובה קטנה מ-K: התגובה קדימה, יותר אמוניה';
  else msg='מנת התגובה שווה ל-K: אין הזזה';
  return <>
    <T x={280} y={20} ltr size={13} fill={C.ink}>N₂ + 3H₂ ⇌ 2NH₃    ΔH° &lt; 0</T>
    <L x1={60} y1={Z} x2={500} y2={Z} stroke={C.line}/>
    {now.map((v,i)=>{const h=Math.max(v*sc,0),bx=120+i*110;return <g key={i}>
      <rect x={bx} y={Z-h} width={60} height={h} fill={cols[i]} opacity={0.88} rx={4}/>
      <rect x={bx} y={Z-o.start[i]*sc} width={60} height={Math.max(o.start[i]*sc,0)} fill="none" stroke={C.mut} strokeDasharray="4 3" rx={4}/>
      <L x1={bx-6} y1={Z-o.eq[i]*sc} x2={bx+66} y2={Z-o.eq[i]*sc} stroke={C.ink} dash="2 3"/>
      <T x={bx+30} y={Z+18} ltr size={13} fill={C.mut}>{names[i]}</T>
      <T x={bx+30} y={Z-h-6} ltr size={11} fill={C.ink}>{Math.max(v,0).toFixed(2)}</T></g>})}
    <T x={280} y={238} ltr size={12} fill={C.warn}>K = {o.K.toFixed(3)}    Q = {o.Q===Infinity?'∞':o.Q===null?'—':o.Q.toFixed(3)}</T>
    <T x={280} y={262} size={13} fill={C.ink}>{msg}</T>
    <T x={280} y={284} size={11} fill={C.mut}>עמודה: מולים כעת. מסגרת: מיד אחרי ההפרעה. קו: שיווי משקל חדש</T>
    <T x={280} y={302} size={11} fill={C.mut}>טמפרטורה משנה K, ריכוז ונפח משנים רק Q. התחלה: ליטר אחד ו-700 קלווין</T>
  </>;
}
export const lcSpec={
  id:'eq-le-chatelier',duration:8,viewBox:'0 -52 560 388',
  label:o=>`סימולטור עקרון לה שטלייה לתגובה N₂ + 3H₂ ⇌ 2NH₃, אקסותרמית. הפרעות: תוספת N₂ ${o.dN} מול, תוספת NH₃ ${o.dA} מול, שינוי נפח פי ${o.v}, שינוי טמפרטורה ${o.dT} קלווין. העמודות מראות התקדמות לשיווי משקל חדש`,
  stages:[{at:0,label:'1. מיד אחרי ההפרעה'},{at:0.12,label:'2. התקדמות'},{at:0.86,label:'3. שיווי משקל חדש'}],
  params:[
    {id:'dN',label:'תוספת N₂ (mol)',min:-0.5,max:2,step:0.5,value:0,unit:'mol'},
    {id:'dA',label:'תוספת NH₃ (mol)',min:-1,max:2,step:0.5,value:0,unit:'mol'},
    {id:'v',label:'נפח (פי כמה)',min:0.5,max:2,step:0.5,value:1,unit:'×'},
    {id:'dT',label:'שינוי טמפרטורה (K)',min:-100,max:100,step:50,value:0,unit:'K'}
  ],
  frame:(t,o)=>lcFrame(t,o)
};
export const LeChatelierSim=({accent})=><AnimatedFigure spec={lcSpec} accent={accent}/>;

export const gc2VisualFigures={
  'eq-rates':EqRates,'eq-ice-bars':EqIceBars,'eq-k-scale':EqKScale,'eq-same-k':EqSameK,'eq-delta-n':EqDeltaN,'eq-explorer':EqExplorer,'eq-ab-plane':EqAbPlane,'eq-so3-flask':EqSo3Flask,'eq-compress':EqCompress,'eq-inert':EqInert,'eq-vanthoff':EqVanthoff,'eq-catalyst':EqCatalyst,'eq-extract-n':EqExtractN,'eq-extract-tool':EqExtractExplorer,'eq-logp':EqLogP,'eq-psa-logp':EqPsaLogP,'le-chatelier-sim':LeChatelierSim
};
export const gc2VisualSchematic=new Set(['eq-rates','eq-delta-n','eq-same-k','eq-ab-plane','eq-compress','eq-inert','eq-vanthoff','eq-catalyst','eq-psa-logp','eq-logp']);
