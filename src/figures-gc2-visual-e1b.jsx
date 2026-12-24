import {bidiElement} from './bidi-react.js';
import React from 'react';
import {C,T,L,Dot,Fig,Curve} from './figures-core.jsx';
import {AnimatedFigure,seg,lerp} from './anim-core.jsx';
// Chemical equilibrium I, second set of visuals: rewriting the equation, what moves when K stays put, and which
// species enter the expression. Numbers come from the lesson's own examples (K = 14.5 for CO + 2H2, the N2 and O2
// constants, K = 50 for H2 + I2) or from the listed reactions.

const GREEN='#4ed97a',BLUE='#8fb5ff',AMBER='#f2c14e';
const sup=n=>String(n).replace(/[\d-]/g,d=>'⁰¹²³⁴⁵⁶⁷⁸⁹⁻'['0123456789-'.indexOf(d)]);
const sci=v=>{if(v===0)return '0';const e=Math.floor(Math.log10(Math.abs(v))),m=v/Math.pow(10,e);return (Math.abs(e)<=2?String(Number(v.toPrecision(3))):m.toFixed(1)+'·10'+sup(e))};

// Rewriting the equation: reverse, multiply the coefficients, add two reactions.
export const K_CO=14.5,K_N2O_FORM=2.7e-18,K_NO_FORM=4.7e-31;
export const kAlgebra=op=>{const o=Math.max(1,Math.min(4,Math.round(op)));
  if(o===1)return {o,before:'CO + 2H₂ ⇌ CH₃OH',kb:'K = 14.5',after:'CH₃OH ⇌ CO + 2H₂',ka:'K = 1/14.5 = '+sci(1/K_CO),K0:K_CO,K1:1/K_CO,rule:'היפוך הכיוון: הקבוע הופך להופכי שלו'};
  if(o===2)return {o,before:'CO + 2H₂ ⇌ CH₃OH',kb:'K = 14.5',after:'2CO + 4H₂ ⇌ 2CH₃OH',ka:'K = 14.5² = '+sci(K_CO*K_CO),K0:K_CO,K1:K_CO*K_CO,rule:'הכפלת כל המקדמים פי n: K בחזקת n'};
  if(o===3)return {o,before:'CO + 2H₂ ⇌ CH₃OH',kb:'K = 14.5',after:'½CO + H₂ ⇌ ½CH₃OH',ka:'K = 14.5^½ = '+sci(Math.sqrt(K_CO)),K0:K_CO,K1:Math.sqrt(K_CO),rule:'חצי מהמקדמים: שורש ריבועי של K'};
  const K1=K_NO_FORM/K_N2O_FORM;
  return {o,before:'N₂ + O₂ ⇌ 2NO',kb:'K = 4.7·10⁻³¹',before2:'N₂O ⇌ N₂ + ½O₂',kb2:'K = 1/(2.7·10⁻¹⁸)',after:'N₂O + ½O₂ ⇌ 2NO',ka:'K = 4.7·10⁻³¹ / 2.7·10⁻¹⁸ = '+sci(K1),K0:null,K1,rule:'חיבור תגובות: מכפילים את ה-K שלהן'};
};
function algebraFrame(t,{accent,params}){
  const d=kAlgebra(params.op),p=seg(t,0.1,0.55),q=seg(t,0.55,0.97);
  const X0=60,W=440,lo=-14,hi=3,X=lg=>X0+(lg-lo)/(hi-lo)*W,Y=190;
  const lg1=Math.log10(d.K1),lg0=d.K0?Math.log10(d.K0):null;
  const mk=lerp(lg0===null?lg1:lg0,lg1,q);
  return <>
    <T x={280} y={-10} size={13} fill={C.ink}>מה קורה לקבוע כשכותבים את התגובה אחרת?</T>
    <T x={280} y={22} ltr size={13} fill={BLUE}>{d.before}   {d.kb}</T>
    {d.before2&&<T x={280} y={44} ltr size={13} fill={BLUE}>{d.before2}   {d.kb2}</T>}
    {p>0.3&&<T x={280} y={d.before2?74:52} size={12} fill={C.mut}>{d.rule}</T>}
    {p>0.6&&<T x={280} y={d.before2?100:80} ltr size={14} fill={GREEN}>{d.after}   {d.ka}</T>}
    <L x1={X0} y1={Y} x2={X0+W} y2={Y} stroke={C.line}/>
    {[-12,-9,-6,-3,0,3].map(v=><g key={v}><L x1={X(v)} y1={Y-4} x2={X(v)} y2={Y+4} stroke={C.line}/><T x={X(v)} y={Y+20} ltr size={10} fill={C.mut}>{v===0?'1':'10'+sup(v)}</T></g>)}
    <L x1={X(0)} y1={Y-26} x2={X(0)} y2={Y+4} stroke={C.dim} dash="3 3"/>
    {lg0!==null&&<><Dot cx={X(lg0)} cy={Y} r={6} fill={BLUE}/><T x={X(lg0)} y={Y-14} ltr size={11} fill={BLUE}>K לפני</T></>}
    <Dot cx={X(mk)} cy={Y} r={7} fill={GREEN}/>
    {q>0.4&&<T x={X(lg1)} y={Y+42} ltr size={12} fill={GREEN}>K = {sci(d.K1)}</T>}
    <T x={280} y={Y+72} size={11} fill={C.mut}>ציר לוגריתמי. היפוך הופך את הקבוע להופכי שלו, והכפלת מקדמים מרחיקה אותו ממנו</T>
  </>;
}
export const algebraSpec={
  id:'eq-k-algebra',mode:'timeline',duration:6,viewBox:'0 -26 560 300',
  label:o=>{const d=kAlgebra(o.op);return `${d.rule}. מ-${d.before} מקבלים ${d.after}, וה-K החדש הוא ${sci(d.K1)}.`},
  stages:[{at:0,label:'1. התגובה הכתובה'},{at:0.1,label:'2. הכלל'},{at:0.55,label:'3. ה-K החדש'}],
  params:[{id:'op',label:'פעולה (1 עד 4)',min:1,max:4,step:1,value:1}],
  frame:(t,o)=>algebraFrame(t,o)
};
export const EqKAlgebra=({accent})=><AnimatedFigure spec={algebraSpec} accent={accent}/>;

// Adding reactant moves the amounts, not K: H2 + I2 <-> 2HI, K = 50, equilibrium from 1.00 mol/L of each reactant.
export const K_HI=50;
export const eqStart=()=>{const x=Math.sqrt(K_HI)/(2+Math.sqrt(K_HI));return {H:1-x,I:1-x,HI:2*x}};
export const shiftAdd=a=>{const s=eqStart(),add=Math.max(0,Math.min(2,Number(a))),H0=s.H+add;
  const f=x=>(s.HI+2*x)**2-K_HI*(H0-x)*(s.I-x);let lo=0,hi=s.I-1e-9;for(let i=0;i<100;i++){const m=(lo+hi)/2;if(f(m)>0)hi=m;else lo=m}
  const x=add===0?0:(lo+hi)/2,end={H:H0-x,I:s.I-x,HI:s.HI+2*x};
  return {add,start:s,after:{H:H0,I:s.I,HI:s.HI},end,Qjump:s.HI**2/(H0*s.I),Kend:end.HI**2/(end.H*end.I)};
};
function shiftFrame(t,{accent,params}){
  const d=shiftAdd(params.a),p=seg(t,0.1,0.45),q=seg(t,0.45,0.95);
  const Y0=218,H=130,S=H/3.2,names=['H₂','I₂','HI'],keys=['H','I','HI'],cols=[BLUE,AMBER,GREEN];
  return <>
    <T x={280} y={-10} size={13} fill={C.ink}>מוסיפים H₂ בשיווי משקל: מה זז ומה נשאר?</T>
    <L x1={80} y1={Y0} x2={470} y2={Y0} stroke={C.line}/>
    {keys.map((k,i)=>{const x=110+i*130,hb=d.start[k]*S,ha=lerp(d.start[k],d.after[k],p)*S,he=lerp(d.after[k],d.end[k],q)*S;return <g key={k}>
      <rect x={x} y={Y0-hb} width={34} height={hb} fill={C.dim} opacity={0.6} rx={2}/>
      <rect x={x+38} y={Y0-(q>0?he:ha)} width={34} height={q>0?he:ha} fill={cols[i]} opacity={0.88} rx={2}/>
      <T x={x+36} y={Y0+18} ltr size={13} fill={C.ink}>{names[i]}</T>
      {q>0.9&&<T x={x+55} y={Y0-he-6} ltr size={11} fill={C.ink}>{d.end[k].toFixed(2)}</T>}</g>})}
    <T x={140} y={Y0+40} size={11} fill={C.dim}>אפור: לפני ההוספה</T>
    <T x={400} y={Y0+40} size={11} fill={C.mut}>צבעוני: אחרי ההוספה ושיווי משקל חדש</T>
    {p>0.5&&<T x={280} y={10} ltr size={12} fill={AMBER}>Q = {d.Qjump.toFixed(1)} {d.add>0?'<':'='} K = 50</T>}
    {q>0.6&&<T x={280} y={Y0+66} ltr size={13} fill={GREEN}>K = [HI]² / ([H₂][I₂]) = {d.Kend.toFixed(1)}</T>}
    {q>0.6&&<T x={280} y={Y0+88} size={12} fill={C.mut}>הכמויות זזו, אבל הקבוע נשאר 50 כי הטמפרטורה לא השתנתה</T>}
  </>;
}
export const shiftSpec={
  id:'eq-k-unchanged',mode:'timeline',duration:6,viewBox:'0 -26 560 340',
  label:o=>{const d=shiftAdd(o.a);return `הוספת ${d.add.toFixed(2)} מול לליטר H₂ לתערובת H₂ ו-I₂ ו-HI בשיווי משקל. ריכוזי שיווי המשקל החדשים ${d.end.H.toFixed(2)}, ${d.end.I.toFixed(2)} ו-${d.end.HI.toFixed(2)}, ו-K נשאר ${d.Kend.toFixed(1)}.`},
  stages:[{at:0,label:'1. שיווי המשקל'},{at:0.1,label:'2. ההוספה'},{at:0.45,label:'3. שיווי משקל חדש'}],
  params:[{id:'a',label:'H₂ שמוסיפים (mol/L)',min:0,max:2,step:0.25,value:1,availableFrom:0.2,unavailable:'התקדמו לשלב ההוספה כדי לשנות את הכמות.'}],
  frame:(t,o)=>shiftFrame(t,o)
};
export const EqKUnchanged=({accent})=><AnimatedFigure spec={shiftSpec} accent={accent}/>;

// Which species enter the expression: the lesson's heterogeneous examples.
export const SPECIES_RXN=[
 {name:'פירוק סידן קרבונטי',sp:[['CaCO₃','s',1,0,0],['CaO','s',1,1,0],['CO₂','g',1,1,1]],expr:'Kp = P(CO₂)'},
 {name:'התאדות מים',sp:[['H₂O','l',1,0,0],['H₂O','g',1,1,1]],expr:'Kp = P(H₂O)'},
 {name:'התייבשות נחושת גופרתית',sp:[['CuSO₄·5H₂O','s',1,0,0],['CuSO₄·3H₂O','s',1,1,0],['H₂O','g',2,1,1]],expr:'Kp = P(H₂O)²'},
 {name:'פחם ואדי מים',sp:[['C','s',1,0,0],['H₂O','g',1,0,1],['CO','g',1,1,1],['H₂','g',1,1,1]],expr:'Kc = [CO][H₂] / [H₂O]'},
 {name:'שיקוע לנתן יודאט',sp:[['La³⁺','aq',1,0,1],['IO₃⁻','aq',3,0,1],['La(IO₃)₃','s',1,1,0]],expr:'Kc = 1 / ([La³⁺][IO₃⁻]³)'},
 {name:'חומצה חנקנית',sp:[['HNO₂','aq',3,0,1],['NO','g',2,1,1],['H⁺','aq',1,1,1],['NO₃⁻','aq',1,1,1],['H₂O','l',1,1,0]],expr:'K = [H⁺][NO₃⁻]P(NO)² / [HNO₂]³'}
];
export const pickSpecies=k=>SPECIES_RXN[Math.max(1,Math.min(SPECIES_RXN.length,Math.round(k)))-1];
function speciesFrame(t,{accent,params}){
  const d=pickSpecies(params.r),p=seg(t,0.1,0.5),q=seg(t,0.5,0.95);
  const n=d.sp.length,w=n>=5?88:96,gap=6,arrowW=26,left=d.sp.filter(s=>!s[3]).length,total=n*w+(n-1)*gap+arrowW,x0=(560-total)/2;
  const pos=[];let x=x0;d.sp.forEach((s,i)=>{if(i===left){x+=arrowW-gap}pos.push(x);x+=w+gap});
  return <>
    <T x={280} y={-10} size={13} fill={C.ink}>אילו חומרים נכנסים לביטוי של הקבוע?</T>
    <T x={280} y={16} size={12} fill={C.mut}>{d.name}</T>
    {d.sp.map((s,i)=>{const on=s[4]===1,show=q>0.1&&on?1:0.45;return <g key={i}>
      <rect x={pos[i]} y={50} width={w} height={50} rx={8} fill={on&&q>0.1?C.soft:C.faint} stroke={on&&q>0.1?GREEN:C.line} strokeWidth={on&&q>0.1?2:1} opacity={p>0?1:0.3}/>
      <T x={pos[i]+w/2} y={72} ltr size={s[0].length>8?11:13} fill={on&&q>0.1?C.ink:C.mut}>{(s[2]>1?s[2]:'')+s[0]}</T>
      <T x={pos[i]+w/2} y={90} ltr size={11} fill={C.mut}>({s[1]})</T>
      {q>0.1&&<T x={pos[i]+w/2} y={120} size={11} fill={on?GREEN:C.warn}>{on?'בביטוי':'לא בביטוי'}</T>}</g>})}
    <T x={pos[left]-arrowW/2-gap/2} y={81} ltr size={16} fill={C.ink}>⇌</T>
    {q>0.4&&<T x={280} y={178} ltr size={18} fill={GREEN}>{d.expr}</T>}
    {q>0.6&&<T x={280} y={214} size={12} fill={C.mut}>גזים ומומסים נכנסים בלחץ או בריכוז שלהם. מוצק טהור וממס נוזלי לא</T>}
  </>;
}
export const speciesSpec={
  id:'eq-species',mode:'timeline',duration:5,viewBox:'0 -26 560 250',
  label:o=>{const d=pickSpecies(o.r);return `${d.name}: ${d.sp.filter(s=>s[4]).map(s=>s[0]+' ('+s[1]+')').join(', ')} נכנסים לביטוי של הקבוע, והביטוי הוא ${d.expr}.`},
  stages:[{at:0,label:'1. החומרים'},{at:0.1,label:'2. הפאזות'},{at:0.5,label:'3. הביטוי'}],
  params:[{id:'r',label:'תגובה (1 עד 6)',min:1,max:6,step:1,value:4}],
  frame:(t,o)=>speciesFrame(t,o)
};
export const EqSpecies=({accent})=><AnimatedFigure spec={speciesSpec} accent={accent}/>;

export const gc2E1bFigures={'eq-k-algebra':EqKAlgebra,'eq-k-unchanged':EqKUnchanged,'eq-species':EqSpecies};
export const gc2E1bSchematic=new Set([]);
