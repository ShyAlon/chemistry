import {bidiElement} from './bidi-react.js';
import React from 'react';
import {C,T,L,Arrow,Curve,Dot} from './figures-core.jsx';
// Inorganic P14 bond figures kept in their own file. Qualitative drawings made from the standard rules
// (original artwork): the bond potential-energy curve, ionic character against electronegativity difference,
// dipole vectors for six shapes, the water dipole resultant, and O-O bond lengths that show resonance.
const GOOD='#7be0a8';
// 1. Potential energy of two atoms against their distance (H2), a Morse-shaped curve.
export function BondEnergyCurve({accent}){
 const x0=70,y0=60,sx=1.55,sy=0.43,D=432,r0=74,a=0.022;
 const X=r=>x0+r*sx,Y=e=>y0-e*sy;
 const E=r=>D*((1-Math.exp(-a*(r-r0)))**2-1);
 const pts=[];for(let r=40;r<=250;r+=5)pts.push([X(r),Y(E(r))]);
 const d='M'+pts.map(p=>p[0].toFixed(1)+','+p[1].toFixed(1)).join(' L');
 return <svg viewBox="0 0 480 335" role="img" aria-label="עקומת האנרגיה הפוטנציאלית של שני אטומי מימן כפונקציה של המרחק בין הגרעינים. האנרגיה יורדת עד מינימום של מינוס 432 קילו־ג׳ול למול באורך הקשר 74 פיקומטר, ואז עולה בחדות כשהאטומים קרובים מדי." className="fig-svg">
  <L x1={x0} y1={y0} x2={460} y2={y0} stroke={C.line}/>
  <L x1={x0} y1={22} x2={x0} y2={Y(-500)} stroke={C.line}/>
  <Curve d={d} stroke={accent} w={2.6}/>
  <L x1={x0} y1={Y(-D)} x2={X(r0)} y2={Y(-D)} stroke={C.mut} dash="4 4" w={1.3}/>
  <L x1={X(r0)} y1={Y(-D)} x2={X(r0)} y2={Y(-500)} stroke={C.mut} dash="4 4" w={1.3}/>
  <Dot cx={X(r0)} cy={Y(-D)} r={5} fill={accent}/>
  <T x={x0-6} y={y0+5} anchor="end" size={16} fill={C.mut} ltr>0</T>
  <T x={x0-6} y={Y(-D)+5} anchor="end" size={16} fill={C.ink} ltr>−432</T>
  <T x={X(r0)} y={Y(-500)+20} size={16} fill={C.ink} ltr>74</T>
  <T x={X(100)} y={Y(-500)+20} size={16} fill={C.mut} ltr>100</T>
  <T x={X(200)} y={Y(-500)+20} size={16} fill={C.mut} ltr>200</T>
  <T x={265} y={Y(-500)+42} size={16} fill={C.mut}>מרחק בין הגרעינים (pm)</T>
  <T x={x0+6} y={18} anchor="start" size={16} fill={C.mut}>אנרגיה פוטנציאלית (kJ/mol)</T>
  <Arrow x1={X(r0)+34} y1={Y(-60)} x2={X(r0)+34} y2={Y(-D)+8} stroke={GOOD} w={2.4}/>
  <T x={X(r0)+44} y={Y(-120)} anchor="start" size={16} fill={GOOD}>נפלטת אנרגיה</T>
  <T x={X(r0)+44} y={Y(-120)+19} anchor="start" size={16} fill={GOOD}>בהיווצרות קשר</T>
  <T x={X(190)} y={Y(-240)} size={16} fill={C.ink}>אורך הקשר H₂</T>
  <T x={X(190)} y={Y(-240)+19} size={16} fill={C.ink} ltr>74 pm</T>
 </svg>;
}
// 2. Percent ionic character against the electronegativity difference, with HCl and H-O marked.
export function BondIonicCurve({accent}){
 const x0=64,y0=250,sx=100,sy=2.1;
 const X=v=>x0+v*sx,Y=p=>y0-p*sy;
 const P=[[0,0],[0.5,6],[0.9,17],[1.4,35],[2,58],[2.5,76],[3,88],[3.5,92]];
 let d='M'+X(P[0][0])+','+Y(P[0][1]);
 for(let i=0;i<P.length-1;i++){
  const p0=P[Math.max(i-1,0)],p1=P[i],p2=P[i+1],p3=P[Math.min(i+2,P.length-1)];
  const c1=[p1[0]+(p2[0]-p0[0])/6,p1[1]+(p2[1]-p0[1])/6],c2=[p2[0]-(p3[0]-p1[0])/6,p2[1]-(p3[1]-p1[1])/6];
  d+=` C${X(c1[0])},${Y(c1[1])} ${X(c2[0])},${Y(c2[1])} ${X(p2[0])},${Y(p2[1])}`;
 }
 return <svg viewBox="0 0 480 330" role="img" aria-label="אחוז האופי היוני של קשר כפונקציה של הפרש האלקטרושליליות, בעקומה בצורת S. HCl בהפרש 0.9 עם כ־17 אחוז אופי יוני, וקשר H־O בהפרש 1.4 עם כ־35 אחוז, ולכן H־O קוטבי יותר." className="fig-svg">
  <L x1={x0} y1={Y(0)} x2={x0+3.6*sx} y2={Y(0)} stroke={C.line}/>
  <L x1={x0} y1={Y(100)} x2={x0} y2={Y(0)} stroke={C.line}/>
  {[0,25,50,75,100].map(p=><g key={p}><L x1={x0} y1={Y(p)} x2={x0+3.6*sx} y2={Y(p)} stroke={C.faint} w={1}/><T x={x0-6} y={Y(p)+5} anchor="end" size={16} fill={C.mut} ltr>{p}</T></g>)}
  {[0,1,2,3].map(v=><T key={v} x={X(v)} y={Y(0)+22} size={16} fill={C.mut} ltr>{v}</T>)}
  <Curve d={d} stroke={accent} w={2.6}/>
  <L x1={X(0.9)} y1={Y(17)} x2={X(0.9)} y2={Y(0)} stroke={C.mut} dash="4 4" w={1.2}/>
  <L x1={X(1.4)} y1={Y(35)} x2={X(1.4)} y2={Y(0)} stroke={C.mut} dash="4 4" w={1.2}/>
  <Dot cx={X(0.9)} cy={Y(17)} r={5} fill={GOOD}/>
  <Dot cx={X(1.4)} cy={Y(35)} r={5} fill={C.warn}/>
  <T x={X(0.9)-8} y={Y(17)-12} anchor="end" size={17} fill={GOOD} ltr>HCl ≈ 17%</T>
  <T x={X(1.4)+10} y={Y(35)+22} anchor="start" size={17} fill={C.warn} ltr>H–O ≈ 35%</T>
  <T x={x0+1.8*sx} y={Y(0)+46} size={16} fill={C.mut}>הפרש אלקטרושליליות ΔEN</T>
  <T x={x0+4} y={Y(100)-8} anchor="start" size={16} fill={C.mut}>אחוז אופי יוני</T>
 </svg>;
}
// 3. Dipole vectors: bond dipoles (thin) and the net dipole (thick) for six shapes.
function Bond({p,q,col=C.mut}){return <L x1={p[0]} y1={p[1]} x2={q[0]} y2={q[1]} stroke={col} w={2}/>}
function Net({x1,y1,x2,y2}){return <Arrow x1={x1} y1={y1} x2={x2} y2={y2} stroke={GOOD} w={4} id="net"/>}
function Atom({p,r=9,fill}){return <circle cx={p[0]} cy={p[1]} r={r} fill={fill} stroke={C.line}/>}
function Cell({x,y,label,sub,polar,children}){
 return <g transform={`translate(${x},${y})`}>
  <rect x={4} y={4} width={152} height={150} rx={8} fill="none" stroke={C.soft}/>
  {children}
  <T x={80} y={132} size={17} fill={C.ink} ltr>{label}</T>
  <T x={80} y={150} size={16} fill={polar?GOOD:C.mut}>{sub}</T>
 </g>;
}
export function DipoleVectors({accent}){
 const A=accent,Q='#f0b0a8',Z=C.mut;
 const arrow=(from,to)=><Arrow x1={from[0]} y1={from[1]} x2={to[0]} y2={to[1]} stroke={Q} w={2.2} id="bd"/>;
 return <svg viewBox="0 0 480 330" role="img" aria-label="וקטורי דיפול בשש צורות. מולקולה דו־אטומית קוטבית, מולקולה ליניארית, מישורית משולשת וטטראדרית שבהן הדיפולים מבטלים זה את זה והמולקולה לא קוטבית, ומולקולות מכופפת ופירמידה משולשת שבהן נשאר דיפול נטו והן קוטביות." className="fig-svg">
  <Cell x={0} y={0} label="HCl" sub="קוטבית" polar>
   <Atom p={[48,60]} fill={C.faint}/><Atom p={[112,60]} fill={A} r={13}/><Bond p={[57,60]} q={[99,60]}/>
   {arrow([60,40],[100,40])}
  </Cell>
  <Cell x={160} y={0} label="CO₂" sub="לא קוטבית">
   <Atom p={[80,60]} fill={C.faint}/><Atom p={[32,60]} fill={A} r={12}/><Atom p={[128,60]} fill={A} r={12}/>
   <Bond p={[44,60]} q={[68,60]}/><Bond p={[92,60]} q={[116,60]}/>
   {arrow([76,38],[40,38])}{arrow([84,38],[120,38])}
  </Cell>
  <Cell x={320} y={0} label="BF₃" sub="לא קוטבית">
   <Atom p={[80,58]} fill={C.faint}/><Atom p={[80,20]} fill={A} r={9}/><Atom p={[48,80]} fill={A} r={9}/><Atom p={[112,80]} fill={A} r={9}/>
   <Bond p={[80,50]} q={[80,28]}/><Bond p={[74,64]} q={[54,76]}/><Bond p={[86,64]} q={[106,76]}/>
  </Cell>
  <Cell x={0} y={165} label="H₂O" sub="קוטבית" polar>
   <Atom p={[80,36]} fill={A} r={12}/><Atom p={[42,84]} fill={C.faint} r={8}/><Atom p={[118,84]} fill={C.faint} r={8}/>
   <Bond p={[72,46]} q={[48,77]}/><Bond p={[88,46]} q={[112,77]}/>
   <Net x1={80} y1={110} x2={80} y2={64}/>
  </Cell>
  <Cell x={160} y={165} label="NH₃" sub="קוטבית" polar>
   <Atom p={[80,36]} fill={A} r={12}/><Atom p={[36,84]} fill={C.faint} r={8}/><Atom p={[124,84]} fill={C.faint} r={8}/><Atom p={[106,106]} fill={C.faint} r={8}/>
   <Bond p={[72,46]} q={[41,78]}/><Bond p={[88,46]} q={[119,78]}/><Bond p={[86,47]} q={[102,98]}/>
   <Net x1={80} y1={114} x2={80} y2={64}/>
  </Cell>
  <Cell x={320} y={165} label="CCl₄" sub="לא קוטבית">
   <Atom p={[80,58]} fill={C.faint} r={8}/><Atom p={[80,18]} fill={A} r={9}/><Atom p={[44,80]} fill={A} r={9}/><Atom p={[116,80]} fill={A} r={9}/><Atom p={[80,92]} fill={A} r={8}/>
   <Bond p={[80,50]} q={[80,27]}/><Bond p={[73,63]} q={[50,76]}/><Bond p={[87,63]} q={[110,76]}/><Bond p={[80,66]} q={[80,84]}/>
  </Cell>
 </svg>;
}
// 4. Water dipole resultant: two bond dipoles at 104 degrees add to a vector along the bisector (2 cos 52).
export function WaterDipole({accent}){
 const O=[200,70],r=120,ang=52*Math.PI/180;
 const H1=[O[0]-r*Math.sin(ang),O[1]+r*Math.cos(ang)],H2=[O[0]+r*Math.sin(ang),O[1]+r*Math.cos(ang)];
 const mid=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
 const s1=mid(H1,O,0.18),e1=mid(H1,O,0.82),s2=mid(H2,O,0.18),e2=mid(H2,O,0.82);
 return <svg viewBox="0 0 400 270" role="img" aria-label="מולקולת מים עם זווית H־O־H של 104 מעלות. כל קשר O־H הוא דיפול שמצביע אל החמצן. שני הדיפולים נחברים לוקטור אחד לאורך חוצה הזווית, והגודל שלו הוא פעמיים קוסינוס 52 מעלות כפול דיפול קשר." className="fig-svg">
  <L x1={H1[0]} y1={H1[1]} x2={O[0]} y2={O[1]} stroke={C.line} w={2}/><L x1={H2[0]} y1={H2[1]} x2={O[0]} y2={O[1]} stroke={C.line} w={2}/>
  <circle cx={O[0]} cy={O[1]} r={17} fill={accent}/><circle cx={H1[0]} cy={H1[1]} r={11} fill={C.faint} stroke={C.line}/><circle cx={H2[0]} cy={H2[1]} r={11} fill={C.faint} stroke={C.line}/>
  <T x={O[0]} y={O[1]+6} size={17} fill="#0b1624" ltr>O</T>
  <Arrow x1={s1[0]-10} y1={s1[1]-4} x2={e1[0]-10} y2={e1[1]-4} stroke="#f0b0a8" w={2.4} id="wd"/>
  <Arrow x1={s2[0]+10} y1={s2[1]-4} x2={e2[0]+10} y2={e2[1]-4} stroke="#f0b0a8" w={2.4} id="wd"/>
  <Arrow x1={O[0]} y1={O[1]+104} x2={O[0]} y2={O[1]+22} stroke={GOOD} w={4.5} id="wnet"/>
  <T x={O[0]} y={O[1]+128} size={17} fill={C.mut} ltr>104°</T>
  <T x={O[0]+40} y={O[1]+112} anchor="start" size={17} fill={GOOD} ltr>μ = 2cos52°</T>
  <T x={O[0]+40} y={O[1]+132} anchor="start" size={17} fill={GOOD} ltr>× μ(O–H)</T>
  <T x={H1[0]-4} y={H1[1]+34} size={16} fill={C.ink} ltr>d = 97 pm</T>
  <T x={200} y={22} size={16} fill={C.mut}>שני דיפולי קשר מצטרפים לוקטור אחד</T>
 </svg>;
}
// 5. O-O bond lengths: H2O2 (single), O3 (resonance, bond order 1.5) and O2 (double).
export function OxygenBondLengths({accent}){
 const rows=[['H₂O₂','O–O  1','1.48',1.48,C.warn],['O₃','O–O  1.5','1.28',1.28,accent],['O₂','O=O  2','1.21',1.21,GOOD]];
 return <svg viewBox="0 0 480 240" role="img" aria-label="אורכי קשר O־O. ב־H₂O₂ קשר יחיד באורך 1.48 אנגסטרם, ב־O₃ סדר קשר 1.5 ואורך 1.28 אנגסטרם בין היחיד לכפול, וב־O₂ קשר כפול באורך 1.21 אנגסטרם." className="fig-svg">
  {rows.map(([f,o,v,len,col],i)=>{const y=40+i*62,w=len*150;return <g key={f}>
   <T x={60} y={y+24} size={20} fill={C.ink} ltr>{f}</T>
   <rect x={110} y={y} width={w} height={34} rx={5} fill={col} opacity={0.85}/>
   <T x={110+w+10} y={y+16} anchor="start" size={17} fill={C.ink} ltr>{v} Å</T>
   <T x={110+w+10} y={y+34} anchor="start" size={16} fill={C.mut} ltr>{o}</T>
  </g>})}
  <T x={240} y={232} size={16} fill={C.mut}>אורך הקשר O–O: סדר קשר גבוה יותר, קשר קצר יותר</T>
 </svg>;
}
export const bondFigures={'bond-energy-curve':BondEnergyCurve,'bond-ionic-curve':BondIonicCurve,'dipole-vectors':DipoleVectors,'water-dipole':WaterDipole,'bond-lengths-oxygen':OxygenBondLengths};
