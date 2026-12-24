import {bidiElement} from './bidi-react.js';
import React from 'react';
import {C,T,L,Dot,Fig,Curve,Arrow} from './figures-core.jsx';
import {AnimatedFigure,seg,lerp} from './anim-core.jsx';
// Thermodynamics II visuals: counting microstates, the Gibbs line against temperature, and K from the free energy.
// Every number is computed from the lesson's own relations (2^N divisions, G = H - TS, K = exp(-G/RT)).

const sup=n=>String(n).replace(/\d/g,d=>'⁰¹²³⁴⁵⁶⁷⁸⁹'[d]);
const GREEN='#4ed97a',BLUE='#8fb5ff';
const R_GAS=8.314;

// Number of ways to put k of N labelled particles in the left chamber.
export const choose=(N,k)=>{let r=1;for(let i=1;i<=k;i++)r=r*(N-k+i)/i;return Math.round(r)};
const gcd=(a,b)=>b?gcd(b,a%b):a;
// Probability that all particles sit on one side, as a reduced fraction [num, den].
export const oneSideFraction=N=>{const n=2,d=Math.pow(2,N),g=gcd(n,d);return [n/g,d/g]};
// Gibbs free energy change (kJ/mol) from dH (kJ/mol), dS (J/(mol K)) and T (K).
export const gibbs=(dH,dS,T0)=>dH-T0*dS/1000;
// Temperature where dG = 0, or null when it does not exist for positive T.
export const crossoverT=(dH,dS)=>(dS!==0&&dH/dS*1000>0)?dH/dS*1000:null;
// Equilibrium constant at 298.15 K from dG (kJ/mol).
export const kFromG=(dG,T0=298.15)=>Math.exp(-dG*1000/(R_GAS*T0));
export const fmtSci=v=>{if(v>=0.01&&v<1000)return v.toPrecision(2);const e=Math.floor(Math.log10(v)),m=v/Math.pow(10,e);const S={'-':'⁻','0':'⁰','1':'¹','2':'²','3':'³','4':'⁴','5':'⁵','6':'⁶','7':'⁷','8':'⁸','9':'⁹'};const r=Math.round(m*10)/10;const mm=r>=10?1:r,ee=r>=10?e+1:e;return mm.toFixed(1)+'·10'+String(ee).split('').map(c=>S[c]).join('')};

function microFrame(t,{accent,params}){
  const N=Math.round(params.N),total=Math.pow(2,N);
  const p=seg(t,0.15,0.8);
  const w=330/(N+1),maxC=choose(N,Math.floor(N/2));
  const [fn,fd]=oneSideFraction(N);
  return <>
    <T x={280} y={12} size={13} fill={C.ink}>כמה דרכים יש לחלק {N} חלקיקים בין שני מיכלים</T>
    <T x={280} y={34} ltr size={12} fill={C.mut}>2ᴺ = 2{sup(N)} = {total}</T>
    <L x1={110} y1={208} x2={450} y2={208} stroke={C.line}/>
    {Array.from({length:N+1},(_,k)=>{
      const c=choose(N,k),h=lerp(0,c/maxC*120,p),edge=k===0||k===N,x=115+k*w;
      return <g key={k}>
        <rect x={x+3} y={208-h} width={w-6} height={Math.max(h,0.5)} fill={edge?C.warn:(accent||BLUE)} opacity={0.85} rx={3}/>
        {p>0.6&&<T x={x+w/2} y={208-h-6} ltr size={11} fill={C.ink}>{c}</T>}
        <T x={x+w/2} y={224} ltr size={10} fill={C.mut}>{k}</T>
      </g>;
    })}
    <T x={280} y={244} size={11} fill={C.mut}>מספר החלקיקים במיכל השמאלי</T>
    <T x={280} y={268} ltr size={13} fill={C.warn}>P(all on one side) = 2/2{sup(N)} = {fn===1?'1/'+fd:fn+'/'+fd}</T>
    <T x={280} y={290} size={11} fill={C.mut}>החלוקה המאוזנת היא הנפוצה ביותר, וההסתברות לצד אחד קטנה ככל ש-N גדל</T>
  </>;
}
export const microSpec={
  id:'ent-microstates',mode:'timeline',duration:6,viewBox:'0 -26 560 322',
  label:o=>`מיקרו-מצבים: ${Math.round(o.N)} חלקיקים בשני מיכלים. יש ${Math.pow(2,Math.round(o.N))} חלוקות, והחלוקה המאוזנת היא הרבה יותר נפוצה מכל החלקיקים בצד אחד`,
  stages:[{at:0,label:'1. החלקיקים בשני מיכלים'},{at:0.15,label:'2. סופרים את החלוקות'},{at:0.8,label:'3. ההסתברות לצד אחד'}],
  params:[{id:'N',label:'מספר החלקיקים',min:2,max:10,step:1,value:4}],
  frame:(t,o)=>microFrame(t,o)
};
export const EntMicrostates=({accent})=><AnimatedFigure spec={microSpec} accent={accent}/>;

function gibbsFrame(t,{accent,params}){
  const dH=params.dH,dS=params.dS,Tq=params.T;
  const X=T0=>70+T0/1000*400,YMAX=100;
  const Y=g=>150-Math.max(-YMAX,Math.min(YMAX,g))*1.2;
  const p=seg(t,0.1,0.8);
  const Tmax=lerp(0,1000,p);
  const pts=[0,Tmax];
  const gA=gibbs(dH,dS,0),gB=gibbs(dH,dS,Tmax);
  const Tc=crossoverT(dH,dS);
  const gq=gibbs(dH,dS,Tq);
  const kind=dH<0&&dS>0?'ספונטני בכל טמפרטורה':dH>0&&dS<0?'לעולם אינו ספונטני':dH<0&&dS<0?'ספונטני בטמפרטורה נמוכה':dH>0&&dS>0?'ספונטני בטמפרטורה גבוהה':'ΔH או ΔS שווה לאפס';
  return <>
    <T x={280} y={12} size={13} fill={C.ink}>ΔG = ΔH − TΔS כפונקציה של הטמפרטורה</T>
    <L x1={70} y1={Y(0)} x2={480} y2={Y(0)} stroke={C.line}/><L x1={70} y1={Y(-YMAX)} x2={70} y2={Y(YMAX)} stroke={C.line}/>
    {[0,250,500,750,1000].map(v=><T key={v} x={X(v)} y={Y(0)+16} ltr size={10} fill={C.mut}>{v}</T>)}
    {[-80,-40,40,80].map(v=><T key={v} x={62} y={Y(v)+4} anchor="end" ltr size={10} fill={C.mut}>{v}</T>)}
    <T x={275} y={Y(-YMAX)+28} ltr size={11} fill={C.mut}>T (K)</T>
    <T x={62} y={Y(YMAX)-8} anchor="end" ltr size={11} fill={C.mut}>ΔG (kJ/mol)</T>
    <Curve d={`M${X(0).toFixed(1)},${Y(gA).toFixed(1)}L${X(Tmax).toFixed(1)},${Y(gB).toFixed(1)}`} stroke={accent||BLUE} w={2.8}/>
    {p>0.95&&Tc!==null&&Tc<=1000&&<g><Dot cx={X(Tc)} cy={Y(0)} r={4} fill={C.ink}/><T x={X(Tc)} y={Y(0)-10} ltr size={11} fill={C.ink}>{Math.round(Tc)} K</T></g>}
    <L x1={X(Tq)} y1={Y(0)} x2={X(Tq)} y2={Y(gq)} stroke={gq<0?GREEN:C.warn} w={2} dash="4 3"/>
    <Dot cx={X(Tq)} cy={Y(gq)} r={4} fill={gq<0?GREEN:C.warn}/>
    <T x={280} y={246} ltr size={13} fill={gq<0?GREEN:C.warn}>ΔG({Tq} K) = {gq.toFixed(1)} kJ/mol</T>
    <T x={280} y={268} size={12} fill={C.ink}>{kind}</T>
    <T x={280} y={288} size={11} fill={C.mut}>נקודת החיתוך עם הציר נקבעת מהיחס בין ΔH ל-ΔS, כשהם קבועים בקירוב</T>
  </>;
}
export const gibbsSpec={
  id:'gibbs-temp',mode:'timeline',duration:6,viewBox:'0 -26 560 340',
  label:o=>`אנרגיה חופשית מול טמפרטורה. ΔH ${o.dH} קילו-ג׳אול למול, ΔS ${o.dS} ג׳אול למול קלווין. ΔG שלילי מתחת לציר ומשמעו תהליך ספונטני`,
  stages:[{at:0,label:'1. ΔH ו-ΔS'},{at:0.1,label:'2. הקו של ΔG'},{at:0.8,label:'3. נקודת ההיפוך'}],
  params:[
    {id:'dH',label:'ΔH בקילו-ג׳אול למול',min:-100,max:100,step:0.1,value:40.7},
    {id:'dS',label:'ΔS בג׳אול למול קלווין',min:-250,max:250,step:1,value:109},
    {id:'T',label:'טמפרטורה בקלווין',min:100,max:1000,step:1,value:373}
  ],
  frame:(t,o)=>gibbsFrame(t,o)
};
export const GibbsTemp=({accent})=><AnimatedFigure spec={gibbsSpec} accent={accent}/>;

// Equilibrium constant against the standard free energy at 298 K, with the lesson's eight values.
export function DgKLadder({accent}){
  const rows=[50,10,1,0,-1,-10,-50,-100];
  const X=lk=>300+lk*7.2;
  return <Fig viewBox="0 -26 560 344" label="הקשר בין ΔG° ל-K ב-298 קלווין. ΔG° חיובי נותן K קטן מ-1, אפס נותן 1, ושלילי נותן K גדול מ-1. כל 5.7 קילו-ג׳אול למול משנים את K בגורם 10">
    <T x={280} y={8} size={13} fill={C.ink}>היחס בין ΔG° ל-K ב-298 קלווין</T>
    <T x={280} y={28} size={10} fill={C.dim}>ציר אופקי לוגריתמי</T>
    <L x1={X(0)} y1={40} x2={X(0)} y2={276} stroke={C.dim} dash="4 4"/>
    {rows.map((g,i)=>{const k=kFromG(g),lk=Math.log10(k),y=50+i*28,x=X(lk);return <g key={g}>
      <T x={90} y={y+14} anchor="end" ltr size={11} fill={C.mut}>{g>0?'+'+g:g}</T>
      <rect x={Math.min(x,X(0))} y={y+2} width={Math.max(Math.abs(x-X(0)),1.5)} height={16} fill={g>0?C.warn:g<0?(accent||BLUE):C.dim} rx={3}/>
      <T x={x+(lk>=0?8:-8)} y={y+14} anchor={lk>=0?'start':'end'} ltr size={10} fill={C.ink}>{fmtSci(k)}</T>
    </g>})}
    <T x={90} y={42} anchor="end" ltr size={10} fill={C.dim}>ΔG° (kJ/mol)</T>
    <T x={280} y={294} size={11} fill={C.mut}>כל 5.7 kJ/mol בערך משנים את K פי עשר, והציר לוגריתמי</T>
  </Fig>;
}

// Total G versus extent: slopes give reaction Gibbs energy, not activation barriers.
export function GibbsEquilibriumMinimum({accent}){
  return <Fig viewBox="0 0 560 370" label="גרף סכמטי של G הכולל מול התקדמות התגובה. משמאל למינימום השיפוע שלילי והכיוון הישיר מועדף; מימין השיפוע חיובי והכיוון ההפוך מועדף. במינימום ΔG של התגובה הוא אפס, אך G הכולל אינו בהכרח אפס.">
    <T x={200} y={40} size={14} fill={C.ink}>שיווי משקל: מינימום של G הכולל</T>
    <Arrow x1={65} y1={290} x2={510} y2={290} stroke={C.mut}/>
    <Arrow x1={65} y1={290} x2={65} y2={55} stroke={C.mut}/>
    <T x={40} y={65} ltr size={13} fill={C.ink}>G</T>
    <Curve d="M95,85 Q280,415 470,85" stroke={accent||BLUE} w={3}/>
    <Dot cx={281} cy={250} r={5} fill={GREEN}/>
    <Arrow x1={150} y1={145} x2={220} y2={216} stroke={GREEN}/>
    <Arrow x1={420} y1={145} x2={350} y2={216} stroke={GREEN}/>
    <T x={157} y={105} ltr size={12} fill={accent||BLUE}>ΔG_rxn &lt; 0</T>
    <T x={405} y={105} ltr size={12} fill={C.warn}>ΔG_rxn &gt; 0</T>
    <T x={280} y={225} ltr size={12} fill={GREEN}>ΔG_rxn = 0</T>
    <T x={165} y={265} size={11} fill={C.mut}>תגובה ישירה</T>
    <T x={405} y={265} size={11} fill={C.mut}>תגובה הפוכה</T>
    <T x={280} y={318} size={12} fill={C.ink}>מידת התקדמות התגובה →</T>
    <T x={280} y={347} size={11} fill={C.mut}>טמפרטורה ולחץ קבועים; תרשים סכמטי</T>
  </Fig>;
}

// All levels preserve 2 C, 6 H, 7 O atoms; diagram heights are schematic.
export function GibbsHessEthanol({accent}){
  const levels=[{y:75,label:'2C(s, graphite) + 3H₂(g) + 3.5O₂(g)',color:C.ink},
    {y:160,label:'C₂H₅OH(l) + 3O₂(g)',color:accent||BLUE},
    {y:320,label:'2CO₂(g) + 3H₂O(l)',color:GREEN}];
  return <Fig viewBox="0 0 560 425" label="מעגל חוק הס באנרגיית גיבס ב־298 קלווין. יצירת אתנול: מינוס 174.8 קילוג׳ול; בעירתו: מינוס 1325.3. הסכום מינוס 1500.1 שווה לבעירת היסודות ישירות. גובה המפלסים סכמטי.">
    <T x={200} y={40} size={14} fill={C.ink}>חוק הס: גם ערכי ΔG° מתחברים</T>
    {levels.map(({y,label,color})=><g key={label}>
      <L x1={150} y1={y} x2={410} y2={y} stroke={color} w={2}/>
      <T x={280} y={y-13} ltr size={11} fill={color}>{label}</T>
    </g>)}
    <Arrow x1={138} y1={75} x2={138} y2={160} stroke={accent||BLUE}/>
    <T x={71} y={120} ltr size={11} fill={accent||BLUE}>−174.8 kJ</T>
    <Arrow x1={138} y1={160} x2={138} y2={320} stroke={C.warn}/>
    <T x={71} y={242} ltr size={11} fill={C.warn}>−1325.3 kJ</T>
    <Arrow x1={423} y1={75} x2={423} y2={320} stroke={GREEN}/>
    <T x={490} y={202} ltr size={11} fill={GREEN}>−1500.1 kJ</T>
    <T x={280} y={362} ltr size={12} fill={C.ink}>−174.8 + (−1325.3) = −1500.1 kJ</T>
    <T x={280} y={390} size={11} fill={C.mut}>אותם מצבי קצה, באותה טמפרטורה</T>
    <T x={280} y={414} size={10} fill={C.dim}>מפלסי שינוי G סטנדרטי, לא אנרגיית שפעול</T>
  </Fig>;
}

export const gc2E9Figures={'gibbs-equilibrium-minimum':GibbsEquilibriumMinimum,'gibbs-hess-ethanol':GibbsHessEthanol,'ent-microstates':EntMicrostates,'gibbs-temp':GibbsTemp,'dg-k-ladder':DgKLadder};
export const gc2E9Schematic=new Set(['gibbs-equilibrium-minimum','gibbs-hess-ethanol']);
