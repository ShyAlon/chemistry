import {bidiElement} from './bidi-react.js';
import React from 'react';
import {C,T,L,Dot,Fig,Curve,figurePalette as Paint} from './figures-core.jsx';
import {series,figureSurface} from './figure-series.js';
import {AnimatedFigure,seg,lerp} from './anim-core.jsx';
// Inorganic chemistry visuals for the first topics: photoelectric effect, Bohr jumps, de Broglie wavelength,
// quantum-number choices, node counting and electron filling. Every number is computed from the lesson's own
// relations (E = hc/λ with hc = 1239.84 eV·nm, Eₙ = −13.6/n² eV, λ = h/mv, n−l−1 nodes, Aufbau order).

const GREEN='#4ed97a',BLUE='#8fb5ff',AMBER='#f2c14e';
const sup=n=>String(n).replace(/\d/g,d=>'⁰¹²³⁴⁵⁶⁷⁸⁹'[d]);
const sci=(v,d=1)=>{if(v===0)return '0';const e=Math.floor(Math.log10(Math.abs(v))),m=v/Math.pow(10,e),r=Number(m.toFixed(d)),mm=r>=10?r/10:r,ee=r>=10?e+1:e;return mm.toFixed(d)+'·10'+String(ee).replace('-','⁻').replace(/\d/g,x=>'⁰¹²³⁴⁵⁶⁷⁸⁹'[x])};
export const HC_EV_NM=1239.84;
export const H_PLANCK=6.626e-34;
export const RH_EV=13.6;

// P2: photoelectric effect.
export const photoelectric=(lambdaNm,phi)=>{const E=HC_EV_NM/lambdaNm;return {E,emits:E>=phi,Ek:Math.max(0,E-phi)}};
function peFrame(t,{accent,params}){
  const lam=params.lam,phi=params.phi,N=Math.round(params.I);
  const {E,emits,Ek}=photoelectric(lam,phi);
  const p=seg(t,0.1,0.55),q=seg(t,0.55,0.95);
  const Y=e=>250-e*17,hE=lerp(0,E,p);
  const ph=Y(Math.min(phi,hE));
  return <>
    <T x={280} y={10} size={13} fill={C.ink}>פוטון אחד פוגע במתכת: האם יוצא אלקטרון?</T>
    <L x1={60} y1={250} x2={250} y2={250} stroke={C.line}/>
    <rect x={90} y={Y(hE)} width={64} height={Math.max(250-Y(hE),0.5)} fill={BLUE} opacity={0.85} rx={3}/>
    <rect x={90} y={ph} width={64} height={Math.max(250-ph,0.5)} fill={C.dim} opacity={0.9} rx={3}/>
    <L x1={70} y1={Y(phi)} x2={230} y2={Y(phi)} stroke={C.warn} w={1.6} dash="5 4"/>
    <T x={238} y={Y(phi)+4} anchor="start" ltr size={11} fill={C.warn}>φ = {phi.toFixed(1)} eV</T>
    <T x={122} y={266} ltr size={11} fill={C.mut}>hν = {E.toFixed(2)} eV</T>
    {Ek>0.05&&hE>phi&&q>0.2&&<T x={122} y={Y((hE+phi)/2)+4} ltr size={11} fill={C.ink}>Eₖ</T>}
    <rect x={330} y={170} width={200} height={14} fill={C.soft} rx={3}/>
    <T x={430} y={206} size={11} fill={C.mut}>משטח המתכת</T>
    {emits?Array.from({length:Math.min(N,10)},(_,i)=>{const x=345+i*19,len=lerp(10,70,Math.min(Ek/6,1))*q;return <g key={i}>
      <Dot cx={x} cy={166-len} r={4} fill={GREEN}/>
      <L x1={x} y1={166} x2={x} y2={166-len} stroke={GREEN} w={1.4} opacity={0.6}/></g>}):
    <T x={455} y={120} size={13} fill={C.warn}>לא יוצא אף אלקטרון</T>}
    <T x={280} y={290} ltr size={13} fill={emits?GREEN:C.warn}>λ = {Math.round(lam)} nm   Eₖ = {Ek.toFixed(2)} eV</T>
    <T x={280} y={312} size={11} fill={C.mut}>{emits?'עוצמה גבוהה יותר מוסיפה אלקטרונים, לא אנרגיה קינטית גדולה יותר':'מתחת לסף, הגברת העוצמה לא עוזרת: כל פוטון בודד חלש מדי'}</T>
  </>;
}
export const peSpec={
  id:'pe-explorer',mode:'timeline',duration:6,viewBox:'0 -26 560 340',
  label:o=>`אפקט פוטואלקטרי. פוטון באורך גל ${Math.round(o.lam)} ננומטר ופונקציית עבודה ${o.phi.toFixed(1)} אלקטרון-וולט. ${photoelectric(o.lam,o.phi).emits?'יוצא אלקטרון עם אנרגיה קינטית '+photoelectric(o.lam,o.phi).Ek.toFixed(2)+' אלקטרון-וולט':'לא יוצא אלקטרון'}`,
  stages:[{at:0,label:'1. פוטון ופונקציית עבודה'},{at:0.1,label:'2. אנרגיית הפוטון'},{at:0.55,label:'3. מה נשאר לאלקטרון'}],
  params:[
    {id:'lam',label:'אורך גל בננומטר',min:100,max:600,step:1,value:243},
    {id:'phi',label:'פונקציית עבודה ב-eV',min:1,max:6,step:0.1,value:5.1},
    {id:'I',label:'עוצמה (מספר פוטונים)',min:1,max:10,step:1,value:3}
  ],
  frame:(t,o)=>peFrame(t,o)
};
export const PeExplorer=({accent})=><AnimatedFigure spec={peSpec} accent={accent}/>;

// P3: a Bohr transition.
export const bohrE=n=>-RH_EV/(n*n);
export const bohrJump=(ni,nf)=>{const dE=bohrE(nf)-bohrE(ni),Ep=Math.abs(dE),lam=Ep>0?HC_EV_NM/Ep:null;
  const kind=ni===nf?'none':dE<0?'emit':'absorb';
  const region=lam===null?'':lam<10?'רנטגן':lam<400?'אולטרה-סגול':lam<=700?'נראה':'אינפרא-אדום';
  const series=Math.min(ni,nf);return {dE,Ep,lam,kind,region,series}};
const SERIES={1:'ליימן',2:'בלמר',3:'פאשן',4:'ברקט'};
function bohrFrame(t,{accent,params}){
  const ni=Math.round(params.ni),nf=Math.round(params.nf);
  const j=bohrJump(ni,nf),Y=n=>250-(bohrE(n)+RH_EV)/RH_EV*190;
  const p=seg(t,0.15,0.7),q=seg(t,0.7,0.98);
  const xa=240,ya=Y(ni),yb=lerp(Y(ni),Y(nf),p);
  const col=j.kind==='emit'?GREEN:j.kind==='absorb'?AMBER:C.mut;
  return <>
    <T x={280} y={10} size={13} fill={C.ink}>קפיצה בין רמות באטום מימן</T>
    {[1,2,3,4,5,6,7].map(n=>{const sel=n===ni||n===nf,lab=n<=3||sel;return <g key={n}>
      <L x1={80} y1={Y(n)} x2={400} y2={Y(n)} stroke={sel?C.ink:C.line} w={sel?2:1}/>
      {lab&&<T x={70} y={Y(n)+4} anchor="end" ltr size={10} fill={sel?C.ink:C.mut}>n={n}</T>}
      {lab&&<T x={410} y={Y(n)+4} anchor="start" ltr size={10} fill={C.dim}>{bohrE(n).toFixed(2)} eV</T>}</g>})}
    {j.kind!=='none'&&<g>
      <L x1={xa} y1={ya} x2={xa} y2={yb} stroke={col} w={2.6}/>
      <Dot cx={xa} cy={yb} r={5} fill={col}/>
      {q>0.1&&<Curve d={`M${xa+14},${yb}q10,-8 20,0t20,0t20,0t20,0`} stroke={col} w={2.2} opacity={q}/>}
    </g>}
    <T x={280} y={282} size={13} fill={col}>{j.kind==='none'?'אין מעבר: אותה רמה':(j.kind==='emit'?'פליטה':'בליעה')+' של פוטון'}</T>
    {j.kind!=='none'&&<T x={280} y={302} ltr size={12} fill={C.ink}>ΔE = {j.dE.toFixed(2)} eV   λ = {Math.round(j.lam)} nm</T>}
    {j.kind!=='none'&&<T x={280} y={322} size={11} fill={C.mut}>תחום: {j.region}. סדרת {SERIES[j.series]||'נוספת'} (הרמה התחתונה n = {j.series})</T>}
  </>;
}
export const bohrSpec={
  id:'bohr-jump',mode:'timeline',duration:6,viewBox:'0 -26 560 356',
  label:o=>{const j=bohrJump(Math.round(o.ni),Math.round(o.nf));return `קפיצה באטום מימן מרמה ${Math.round(o.ni)} לרמה ${Math.round(o.nf)}. ${j.kind==='none'?'אין מעבר':(j.kind==='emit'?'פליטה':'בליעה')+' של פוטון באורך גל '+Math.round(j.lam||0)+' ננומטר בתחום '+j.region}`},
  stages:[{at:0,label:'1. הרמות'},{at:0.15,label:'2. הקפיצה'},{at:0.7,label:'3. הפוטון'}],
  params:[
    {id:'ni',label:'רמה התחלתית n',min:1,max:7,step:1,value:3},
    {id:'nf',label:'רמה סופית n',min:1,max:7,step:1,value:2}
  ],
  frame:(t,o)=>bohrFrame(t,o)
};
export const BohrJump=({accent})=><AnimatedFigure spec={bohrSpec} accent={accent}/>;

// P4: de Broglie wavelength against size.
export const deBroglie=(m,v)=>H_PLANCK/(m*v);
function dbFrame(t,{accent,params}){
  const me=params.me,ve=params.ve,m=Math.pow(10,me),v=Math.pow(10,ve),lam=deBroglie(m,v);
  const X=e=>70+(e+36)/30*400,lg=Math.log10(lam),p=seg(t,0.1,0.8);
  const atom=Math.log10(5.29e-11),wave=lg>=-11;
  return <>
    <T x={280} y={10} size={13} fill={C.ink}>אורך הגל של חלקיק: λ = h / (m·v)</T>
    <L x1={70} y1={150} x2={470} y2={150} stroke={C.line}/>
    {[-36,-30,-24,-18,-12,-6].map(e=><g key={e}><L x1={X(e)} y1={146} x2={X(e)} y2={154} stroke={C.line}/><T x={X(e)} y={170} ltr size={10} fill={C.mut}>10{e<0?'⁻':''}{sup(Math.abs(e))}</T></g>)}
    <T x={X(-36)+4} y={192} anchor="start" size={11} fill={C.dim}>מטר</T>
    <L x1={X(atom)} y1={92} x2={X(atom)} y2={150} stroke={AMBER} w={1.6} dash="4 3"/>
    <T x={X(atom)} y={84} size={11} fill={AMBER}>גודל אטום</T>
    <Dot cx={lerp(X(-36),X(Math.max(-36,Math.min(-6,lg))),p)} cy={150} r={7} fill={wave?GREEN:C.warn}/>
    <T x={280} y={236} ltr size={12} fill={C.ink}>m = {sci(m)} kg   v = {sci(v)} m/s</T>
    <T x={280} y={258} ltr size={14} fill={wave?GREEN:C.warn}>λ = {sci(lam)} m</T>
    <T x={280} y={284} size={12} fill={C.ink}>{wave?'בקנה מידה של אטום: התכונות הגליות חשובות':'קטן בהרבה מאטום: אי אפשר לראות תכונות גליות'}</T>
  </>;
}
export const dbSpec={
  id:'debroglie-scale',mode:'timeline',duration:5,viewBox:'0 -26 560 320',
  label:o=>`אורך גל דה-ברויי. מסה 10 בחזקת ${o.me.toFixed(1)} קילוגרם ומהירות 10 בחזקת ${o.ve.toFixed(1)} מטר לשנייה נותנים אורך גל ${sci(deBroglie(Math.pow(10,o.me),Math.pow(10,o.ve)))} מטר`,
  stages:[{at:0,label:'1. מסה ומהירות'},{at:0.1,label:'2. אורך הגל'},{at:0.8,label:'3. השוואה לאטום'}],
  params:[
    {id:'me',label:'מסה: החזקה של 10 בק״ג',min:-31,max:0,step:0.01,value:-30.04},
    {id:'ve',label:'מהירות: החזקה של 10 במ׳/ש׳',min:0,max:8,step:0.1,value:6}
  ],
  frame:(t,o)=>dbFrame(t,o)
};
export const DebroglieScale=({accent})=><AnimatedFigure spec={dbSpec} accent={accent}/>;

// P5: which quantum numbers are allowed, and how many orbitals and electrons follow.
const SUB='spdfg';
export const qnPick=(n,l,ml)=>{const L2=Math.min(l,n-1),M=Math.max(-L2,Math.min(L2,ml));
  return {n,l:L2,ml:M,lClamped:L2!==l,mClamped:M!==ml,name:n+SUB[L2],orbitals:2*L2+1,electrons:2*(2*L2+1),shellOrbitals:n*n}};
function qnFrame(t,{accent,params}){
  const r=qnPick(Math.round(params.n),Math.round(params.l),Math.round(params.ml));
  const p=seg(t,0.1,0.7),q=seg(t,0.7,0.98);
  const W=36,x0=280-r.orbitals*W/2;
  return <>
    <T x={280} y={10} size={13} fill={C.ink}>מספרים קוונטיים ← אורביטל</T>
    <T x={280} y={50} ltr size={14} fill={C.ink}>n = {r.n}   l = {r.l}   mₗ = {r.ml}</T>
    {(r.lClamped||r.mClamped)&&<T x={280} y={72} size={11} fill={C.warn}>{r.lClamped?'l מוגבל לערכים 0 עד n−1. ':''}{r.mClamped?'mₗ מוגבל לערכים −l עד +l.':''}</T>}
    <T x={280} y={110} ltr size={20} fill={GREEN}>{r.name}</T>
    {Array.from({length:r.orbitals},(_,i)=>{const m=i-r.l,sel=m===r.ml;return <g key={i}>
      <rect x={x0+i*W+3} y={134} width={W-6} height={lerp(0,34,p)} fill={sel?GREEN:C.soft} opacity={sel?0.9:1} rx={4}/>
      <T x={x0+i*W+W/2} y={186} ltr size={10} fill={sel?GREEN:C.mut}>{m>0?'+'+m:m}</T></g>})}
    <T x={280} y={210} size={11} fill={C.mut}>כל ריבוע הוא אורביטל, והמסומן הוא מה שבחרתם</T>
    {q>0.2&&<>
      <T x={280} y={240} size={12} fill={C.ink}>בתת-הקליפה {r.orbitals} אורביטלים, כלומר עד {r.electrons} אלקטרונים</T>
      <T x={280} y={262} size={12} fill={C.ink}>ברמה n = {r.n} יש {r.shellOrbitals} אורביטלים</T></>}
  </>;
}
export const qnSpec={
  id:'qn-picker',mode:'timeline',duration:5,viewBox:'0 -26 560 290',
  label:o=>{const r=qnPick(Math.round(o.n),Math.round(o.l),Math.round(o.ml));return `בחירת מספרים קוונטיים. n ${r.n}, l ${r.l}, m ${r.ml}. האורביטל ${r.name}, ${r.orbitals} אורביטלים בתת-הקליפה ו-${r.shellOrbitals} ברמה`},
  stages:[{at:0,label:'1. בוחרים n, l ו-mₗ'},{at:0.1,label:'2. תת-הקליפה'},{at:0.7,label:'3. הספירה'}],
  params:[
    {id:'n',label:'n',min:1,max:5,step:1,value:3},
    {id:'l',label:'l',min:0,max:4,step:1,value:1},
    {id:'ml',label:'mₗ',min:-4,max:4,step:1,value:0}
  ],
  frame:(t,o)=>qnFrame(t,o)
};
export const QnPicker=({accent})=><AnimatedFigure spec={qnSpec} accent={accent}/>;

// P6: counting nodes.
export const nodes=(n,l)=>{const L2=Math.min(l,n-1);return {l:L2,radial:n-L2-1,angular:L2,total:n-1,name:n+SUB[L2]}};
function nodeFrame(t,{accent,params}){
  const d=nodes(Math.round(params.n),Math.round(params.l));
  const p=seg(t,0.1,0.75),q=seg(t,0.75,0.98);
  const cx=280,cy=140,R=90;
  return <>
    <T x={280} y={10} size={13} fill={C.ink}>נודות של האורביטל {d.name}</T>
    <circle cx={cx} cy={cy} r={R} fill="none" stroke={C.soft} strokeWidth={1.5}/>
    {Array.from({length:d.radial},(_,i)=><circle key={i} cx={cx} cy={cy} r={(i+1)/(d.radial+1)*R*p} fill="none" stroke={GREEN} strokeWidth={2.2}/>)}
    {Array.from({length:d.angular},(_,i)=>{const a=Math.PI*i/d.angular+0.3;return <L key={i} x1={cx-Math.cos(a)*R*p} y1={cy-Math.sin(a)*R*p} x2={cx+Math.cos(a)*R*p} y2={cy+Math.sin(a)*R*p} stroke={AMBER} w={2.2} dash="6 4"/>})}
    <Dot cx={cx} cy={cy} r={3} fill={C.ink}/>
    <T x={150} y={250} size={12} fill={GREEN}>עיגולים ירוקים: נודות רדיאליות</T>
    <T x={410} y={250} size={12} fill={AMBER}>קווים כתומים: נודות זוויתיות</T>
    {q>0.2&&<T x={280} y={278} ltr size={13} fill={C.ink}>radial = n − l − 1 = {d.radial}   angular = l = {d.angular}   total = n − 1 = {d.total}</T>}
  </>;
}
export const nodeSpec={
  id:'node-counter',mode:'timeline',duration:5,viewBox:'0 -26 560 310',
  label:o=>{const d=nodes(Math.round(o.n),Math.round(o.l));return `נודות של האורביטל ${d.name}: ${d.radial} רדיאליות, ${d.angular} זוויתיות, ${d.total} בסך הכול`},
  stages:[{at:0,label:'1. האורביטל'},{at:0.1,label:'2. הנודות מופיעות'},{at:0.75,label:'3. הספירה'}],
  params:[
    {id:'n',label:'n',min:1,max:5,step:1,value:3},
    {id:'l',label:'l',min:0,max:4,step:1,value:1}
  ],
  frame:(t,o)=>nodeFrame(t,o)
};
export const NodeCounter=({accent})=><AnimatedFigure spec={nodeSpec} accent={accent}/>;

// P7: filling the orbitals in Aufbau order, with Cr and Cu as exceptions.
const ORDER=[['1s',1],['2s',1],['2p',3],['3s',1],['3p',3],['4s',1],['3d',5],['4p',3]];
const CAP=Object.fromEntries(ORDER.map(([k,n])=>[k,n*2]));
export const fillConfig=Z=>{const e=Object.fromEntries(ORDER.map(([k])=>[k,0]));let r=Z;
  for(const [k] of ORDER){const t=Math.min(r,CAP[k]);e[k]=t;r-=t;if(r<=0)break}
  if(Z===24){e['4s']=1;e['3d']=5}
  if(Z===29){e['4s']=1;e['3d']=10}
  return e};
export const fillBoxes=(sub,count)=>{const n=CAP[sub]/2,b=Array.from({length:n},()=>0);let c=count;
  for(let i=0;i<n&&c>0;i++){b[i]=1;c--}for(let i=0;i<n&&c>0;i++){b[i]=2;c--}return b};
export const fillText=Z=>{const e=fillConfig(Z);const core=Z>=36?'[Kr]':Z>=18?'[Ar]':Z>=10?'[Ne]':Z>=2?'[He]':'';
  const done=core==='[Kr]'?['1s','2s','2p','3s','3p','4s','3d','4p']:core==='[Ar]'?['1s','2s','2p','3s','3p']:core==='[Ne]'?['1s','2s','2p']:core==='[He]'?['1s']:[];
  const rest=ORDER.map(([k])=>k).filter(k=>!done.includes(k)&&e[k]>0);
  return (core?core:'')+rest.map(k=>k+sup(e[k])).join('')};
function fillFrame(t,{accent,params}){
  const Z=Math.round(params.Z),e=fillConfig(Z),p=seg(t,0.1,0.85);
  const W=30;let x=10;const boxes=[];
  ORDER.forEach(([k,n],gi)=>{const b=fillBoxes(k,e[k]);
    for(let i=0;i<n;i++){boxes.push({k,i,x,c:b[i]});x+=W}
    boxes.push({gap:true,x});x+=6});
  const shown=Math.round(Z*p);
  const eShown=fillConfig(Math.max(1,shown));
  return <>
    <T x={280} y={10} size={13} fill={C.ink}>אכלוס אורביטלים לפי סדר האנרגיה, יסוד מספר {Z}</T>
    {(()=>{let acc=0;const els=[];ORDER.forEach(([k,n])=>{const bs=fillBoxes(k,(p<0.999?eShown:e)[k]);
      bs.forEach((c,i)=>{const bx=boxes.filter(b=>b.k===k)[i];els.push(<g key={k+i}>
        <rect x={bx.x+2} y={90} width={W-5} height={40} fill={c?C.soft:C.faint} stroke={c?accent||BLUE:C.line} rx={4}/>
        {c>=1&&<T x={bx.x+W/2-4} y={116} ltr size={15} fill={GREEN}>↑</T>}
        {c===2&&<T x={bx.x+W/2+5} y={116} ltr size={15} fill={AMBER}>↓</T>}</g>)});
      const first=boxes.find(b=>b.k===k);els.push(<T key={'l'+k} x={first.x+n*W/2-2} y={150} ltr size={11} fill={C.mut}>{k}</T>)});return els})()}
    <T x={280} y={200} ltr size={15} fill={C.ink}>{fillText(Z)}</T>
    <T x={280} y={232} size={12} fill={(Z===24||Z===29)?AMBER:C.mut}>{Z===24?'חריג: אלקטרון עובר מ-4s ל-3d כדי ש-3d תהיה חצי מלאה':Z===29?'חריג: אלקטרון עובר מ-4s ל-3d כדי ש-3d תהיה מלאה':'ממלאים לפי הסדר, ובתת-קליפה קודם אלקטרון בודד בכל אורביטל (הונד)'}</T>
  </>;
}
export const fillSpec={
  id:'fill-walk',mode:'timeline',duration:7,viewBox:'0 -26 560 262',
  label:o=>`אכלוס אורביטלים ליסוד מספר ${Math.round(o.Z)}: ${fillText(Math.round(o.Z))}`,
  stages:[{at:0,label:'1. בוחרים יסוד'},{at:0.1,label:'2. האלקטרונים נכנסים'},{at:0.85,label:'3. הקונפיגורציה'}],
  params:[{id:'Z',label:'מספר אטומי Z',min:1,max:36,step:1,value:24}],
  frame:(t,o)=>fillFrame(t,o)
};
export const FillWalk=({accent})=><AnimatedFigure spec={fillSpec} accent={accent}/>;


// P8: Z_eff of a valence electron from the lesson's shielding rule of thumb (0.35 per electron in the same shell,
// 0.85 per electron one shell in, 1.00 per electron deeper). Valid here for Z = 3 to 18.
const SHELL_N={'1s':1,'2s':2,'2p':2,'3s':3,'3p':3};
export const slaterZeff=Z=>{const e=fillConfig(Z);let nv=1;for(const k of Object.keys(SHELL_N))if(e[k]>0)nv=Math.max(nv,SHELL_N[k]);
  let same=0,inner=0,deep=0;for(const k of Object.keys(SHELL_N)){const c=e[k]||0,n=SHELL_N[k];if(n===nv)same+=c;else if(n===nv-1)inner+=c;else deep+=c}
  same-=1;const S=0.35*same+0.85*inner+1.0*deep;return {Z,n:nv,same,inner,deep,S,Zeff:Z-S}};
function zeffFrame(t,{accent,params}){
  const Z=Math.round(params.Z),d=slaterZeff(Z),p=seg(t,0.1,0.55),q=seg(t,0.55,0.95);
  const X=v=>90+v/20*380,bar=(y,v,col,lab,anim)=><g>
    <rect x={90} y={y} width={Math.max(X(v)-90,0.5)*anim} height={26} fill={col} rx={4} opacity={0.9}/>
    <T x={80} y={y+18} anchor="end" ltr size={12} fill={C.mut}>{lab}</T>
    <T x={X(v)*anim+(1-anim)*90+8} y={y+18} anchor="start" ltr size={12} fill={C.ink}>{v.toFixed(2)}</T></g>;
  return <>
    <T x={280} y={10} size={13} fill={C.ink}>המטען שאלקטרון הערכיות מרגיש: Z_eff = Z − S</T>
    <T x={280} y={34} ltr size={12} fill={C.mut}>Z = {Z}   n = {d.n}</T>
    {bar(60,Z,C.dim,'Z',1)}
    {bar(100,d.S,AMBER,'S',p)}
    {bar(140,d.Zeff,GREEN,'Z_eff',q)}
    {q>0.2&&<T x={280} y={206} ltr size={12} fill={C.ink}>S = 0.35·{d.same} + 0.85·{d.inner} + 1.00·{d.deep} = {d.S.toFixed(2)}</T>}
    <T x={280} y={232} size={11} fill={C.mut}>0.35 לכל אלקטרון באותה קליפה, 0.85 לקליפה אחת פנימה, 1.00 לעמוקות יותר: כלל אצבע, לא ערך מדויק</T>
  </>;
}
export const zeffSpec={
  id:'zeff-slater',mode:'timeline',duration:5,viewBox:'0 -26 560 260',
  label:o=>{const d=slaterZeff(Math.round(o.Z));return `מיסוך ביסוד מספר ${d.Z}: מיסוך S בערך ${d.S.toFixed(2)} ומטען אפקטיבי Z_eff בערך ${d.Zeff.toFixed(2)}`},
  stages:[{at:0,label:'1. מטען הגרעין Z'},{at:0.1,label:'2. המיסוך S'},{at:0.55,label:'3. מה נשאר: Z_eff'}],
  params:[{id:'Z',label:'מספר אטומי Z',min:3,max:18,step:1,value:11}],
  frame:(t,o)=>zeffFrame(t,o)
};
export const ZeffSlater=({accent})=><AnimatedFigure spec={zeffSpec} accent={accent}/>;

// P9: where the jump in successive ionisation energies falls tells the number of valence electrons.
// The bars are a schematic of the pattern (a gentle rise, then a jump), not measured values.
export const jumpGroup=k=>({k,group:k<=2?k:10+k});
function jumpFrame(t,{accent,params}){
  const k=Math.round(params.k),g=jumpGroup(k),p=seg(t,0.1,0.7),q=seg(t,0.7,0.98),m=Math.min(k+2,8);
  const h=i=>i<=k?30+i*12:30+k*12+110+(i-k-1)*30;
  return <>
    <T x={280} y={10} size={13} fill={C.ink}>אנרגיות יינון עוקבות: הקפיצה מראה את מספר אלקטרוני הערכיות</T>
    <L x1={50} y1={250} x2={510} y2={250} stroke={C.line}/>
    {Array.from({length:m},(_,i)=>{const n=i+1,x=280-m*26+i*52+9,v=h(n)*p,jump=n===k+1;return <g key={n}>
      <rect x={x} y={250-v} width={34} height={v} fill={jump?C.warn:accent||BLUE} opacity={jump?0.6:0.8} rx={3}/>
      <T x={x+17} y={268} ltr size={11} fill={C.mut}>IE{n}</T></g>})}
    <T x={280} y={296} size={13} fill={GREEN}>הקפיצה באה אחרי ההוצאה ה-{k}, ולכן יש {k} אלקטרוני ערכיות</T>
    {q>0.2&&<T x={280} y={320} size={12} fill={C.ink}>טור {g.group}</T>}
    <T x={280} y={344} size={11} fill={C.mut}>סכמה של הדפוס בלבד: גובה העמודות אינו ערכים נמדדים</T>
  </>;
}
export const jumpSpec={
  id:'ie-jump-group',mode:'timeline',duration:5,viewBox:'0 -26 560 380',
  label:o=>{const g=jumpGroup(Math.round(o.k));return `קפיצה באנרגיות היינון העוקבות אחרי ההוצאה ה-${g.k} מראה ${g.k} אלקטרוני ערכיות, טור ${g.group}`},
  stages:[{at:0,label:'1. אנרגיות יינון עוקבות'},{at:0.1,label:'2. הקפיצה'},{at:0.7,label:'3. הטור'}],
  params:[{id:'k',label:'איפה הקפיצה: אחרי איזו הוצאה',min:1,max:8,step:1,value:3}],
  frame:(t,o)=>jumpFrame(t,o)
};
export const IeJumpGroup=({accent})=><AnimatedFigure spec={jumpSpec} accent={accent}/>;

// P10: a photoelectron spectrum has one peak per occupied subshell, its height following the electron count.
// Peak order follows the filling order; spacing is schematic, not measured binding energies.
const XPS_ORDER=['1s','2s','2p','3s','3p'];
export const xpsPeaks=Z=>{const e=fillConfig(Z);return XPS_ORDER.filter(k=>e[k]>0).map(k=>({sub:k,count:e[k]}))};
function xpsFrame(t,{accent,params}){
  const Z=Math.round(params.Z),pk=xpsPeaks(Z),p=seg(t,0.1,0.8),q=seg(t,0.8,0.98);
  const X=i=>120+i*75;
  return <>
    <T x={280} y={10} size={13} fill={C.ink}>ספקטרום XPS: פסגה לכל תת-קליפה מאוכלסת</T>
    <L x1={50} y1={250} x2={520} y2={250} stroke={C.line}/>
    {pk.map((d,i)=>{const hh=d.count*20*p;return <g key={d.sub}>
      <Curve d={`M${X(i)-20},250 Q${X(i)},${250-hh*2} ${X(i)+20},250`} stroke={accent||BLUE} w={2.4}/>
      <T x={X(i)} y={244-hh*1.0-4} ltr size={12} fill={C.ink}>{d.sub}</T>
      {q>0.2&&<T x={X(i)} y={268} ltr size={11} fill={GREEN}>{d.count} e⁻</T>}</g>})}
    <T x={280} y={286} size={11} fill={C.mut}>אנרגיית קשירה גבוהה (ליבה) משמאל, נמוכה (ערכיות) מימין</T>
    <T x={280} y={314} ltr size={13} fill={GREEN}>{fillText(Z)}   ←   {pk.length} peaks</T>
  </>;
}
export const xpsSpec={
  id:'xps-builder',mode:'timeline',duration:5,viewBox:'0 -26 560 360',
  label:o=>{const Z=Math.round(o.Z),pk=xpsPeaks(Z);return `ספקטרום XPS של היסוד מספר ${Z}: ${pk.length} פסגות, תתי-קליפות ${pk.map(d=>d.sub+' עם '+d.count+' אלקטרונים').join(', ')}`},
  stages:[{at:0,label:'1. בוחרים יסוד'},{at:0.1,label:'2. הפסגות'},{at:0.8,label:'3. הספירה'}],
  params:[{id:'Z',label:'מספר אטומי Z',min:3,max:18,step:1,value:12}],
  frame:(t,o)=>xpsFrame(t,o)
};
export const XpsBuilder=({accent})=><AnimatedFigure spec={xpsSpec} accent={accent}/>;

// P11: the sign of the electron affinity. The lesson defines EA = -dE for X(g) + e- -> X-(g); other sources call dE itself the EA.
export const eaSign=dE=>({dE,course:-dE,other:dE,releases:dE<0,zero:dE===0});
function eaFrame(t,{accent,params}){
  const d=eaSign(Math.round(params.dE)),p=seg(t,0.1,0.6),q=seg(t,0.6,0.97);
  const Y=e=>100-e*0.13,y0=Y(0),y1=lerp(y0,Y(d.dE),p);
  const col=d.zero?C.mut:d.releases?GREEN:AMBER;
  return <>
    <T x={280} y={10} size={13} fill={C.ink}>קליטת אלקטרון: שינוי האנרגיה והזיקה האלקטרונית</T>
    <L x1={70} y1={y0} x2={250} y2={y0} stroke={C.ink} w={2}/>
    <T x={160} y={y0-8} ltr size={11} fill={C.mut}>X(g) + e⁻</T>
    <L x1={70} y1={Y(d.dE)} x2={250} y2={Y(d.dE)} stroke={C.ink} w={2}/>
    <T x={160} y={Y(d.dE)+(d.dE<=0?16:-8)} ltr size={11} fill={C.mut}>X⁻(g)</T>
    {!d.zero&&<><L x1={285} y1={y0} x2={285} y2={y1} stroke={col} w={2.6}/><Dot cx={285} cy={y1} r={5} fill={col}/></>}
    <T x={330} y={y0+4} anchor="start" ltr size={12} fill={col}>ΔE = {d.dE<0?'−'+(-d.dE):d.dE} kJ/mol</T>
    <T x={280} y={196} size={12} fill={d.zero?C.mut:col}>{d.zero?'אין שינוי אנרגיה':d.releases?'הקליטה פולטת אנרגיה':'הקליטה דורשת אנרגיה'}</T>
    {q>0.2&&<>
      <T x={280} y={224} ltr size={13} fill={C.ink}>EA = −ΔE = {d.course>0?'+':d.course<0?'−':''}{Math.abs(d.course)} kJ/mol</T>
      <T x={280} y={250} ltr size={12} fill={C.mut}>EA = ΔE = {d.other>0?'+':d.other<0?'−':''}{Math.abs(d.other)} kJ/mol</T>
      <T x={280} y={276} size={11} fill={C.mut}>כתבו תמיד את התהליך ואת הסימן</T></>}
  </>;
}
export const eaSpec={
  id:'ea-sign',mode:'timeline',duration:5,viewBox:'0 -26 560 330',
  label:o=>{const d=eaSign(Math.round(o.dE));return `קליטת אלקטרון עם שינוי אנרגיה ${d.dE} קילוג'אול למול. בהגדרה שבה הזיקה האלקטרונית הפוכה לשינוי האנרגיה היא ${d.course}, ובמוסכמה האחרת ${d.other}`},
  stages:[{at:0,label:'1. התהליך'},{at:0.1,label:'2. שינוי האנרגיה'},{at:0.6,label:'3. שתי המוסכמות'}],
  params:[{id:'dE',label:'ΔE בקילוג׳אול למול',min:-400,max:100,step:1,value:-349}],
  frame:(t,o)=>eaFrame(t,o)
};
export const EaSign=({accent})=><AnimatedFigure spec={eaSpec} accent={accent}/>;

// P13: atom against its ion on one scale, from the lesson's table of atomic and ionic radii (pm).
export const IONIC_RADII=[
  {group:1,charge:1,members:[['Li',134,90],['Na',154,116],['K',196,152],['Rb',211,166]]},
  {group:2,charge:2,members:[['Be',90,59],['Mg',130,86],['Ca',174,114],['Sr',192,132]]},
  {group:13,charge:3,members:[['B',82,41],['Al',118,68],['Ga',126,76],['In',144,94]]},
  {group:16,charge:-2,members:[['O',73,126],['S',102,170],['Se',116,184],['Te',135,207]]},
  {group:17,charge:-1,members:[['F',71,119],['Cl',99,167],['Br',114,182],['I',133,206]]}];
export const ionLabel=(sym,charge)=>sym+(Math.abs(charge)>1?sup(Math.abs(charge)):'')+(charge>0?'⁺':'⁻');
export const ionPick=(gi,mi)=>{const g=IONIC_RADII[Math.max(0,Math.min(4,gi-1))],m=g.members[Math.max(0,Math.min(3,mi-1))];
  return {group:g.group,charge:g.charge,sym:m[0],atom:m[1],ion:m[2],ratio:m[2]/m[1],ionName:ionLabel(m[0],g.charge)}};
function ionFrame(t,{accent,params}){
  const d=ionPick(Math.round(params.g),Math.round(params.m)),p=seg(t,0.1,0.6),q=seg(t,0.6,0.97);
  const k=0.5,ra=d.atom*k,ri=lerp(d.atom,d.ion,p)*k,cy=150;
  return <>
    <T x={280} y={10} size={13} fill={C.ink}>אטום ויון באותו קנה מידה</T>
    <circle cx={140} cy={cy} r={ra} fill={C.soft} stroke={C.dim} strokeWidth={1.5}/>
    <circle cx={420} cy={cy} r={ri} fill={d.charge>0?C.soft:'none'} stroke={d.charge>0?BLUE:AMBER} strokeWidth={2}/>
    <T x={140} y={cy+4} ltr size={14} fill={C.ink}>{d.sym}</T>
    <T x={420} y={cy+4} ltr size={14} fill={C.ink}>{d.ionName}</T>
    <T x={140} y={282} ltr size={12} fill={C.mut}>{d.atom} pm</T>
    <T x={420} y={282} ltr size={12} fill={d.charge>0?BLUE:AMBER}>{d.ion} pm</T>
    {q>0.2&&<T x={280} y={310} size={13} fill={d.charge>0?BLUE:AMBER}>{d.charge>0?'הקטיון קטן מהאטום':'האניון גדול מהאטום'}: {Math.round(d.ratio*100)}% מגודל האטום</T>}
    <T x={280} y={334} size={11} fill={C.mut}>קבוצה {d.group}. ערכי האטום כאן שייכים לטבלה היונית ושונים מהטבלה האטומית</T>
  </>;
}
export const ionSpec={
  id:'ion-radius-picker',mode:'timeline',duration:5,viewBox:'0 -26 560 370',
  label:o=>{const d=ionPick(Math.round(o.g),Math.round(o.m));return `רדיוס האטום ${d.sym} הוא ${d.atom} pm ורדיוס היון ${d.ionName} הוא ${d.ion} pm: ${d.charge>0?'הקטיון קטן':'האניון גדול'} מהאטום`},
  stages:[{at:0,label:'1. האטום'},{at:0.1,label:'2. היון'},{at:0.6,label:'3. ההשוואה'}],
  params:[
    {id:'g',label:'קבוצה (1, 2, 13, 16, 17)',min:1,max:5,step:1,value:5},
    {id:'m',label:'מחזור (2 עד 5)',min:1,max:4,step:1,value:2}
  ],
  frame:(t,o)=>ionFrame(t,o)
};
export const IonRadiusPicker=({accent})=><AnimatedFigure spec={ionSpec} accent={accent}/>;

// Solid state SS5 to SS8: band classes by gap, photon against gap, carrier density against temperature and dopant counting.
// Numbers come from the lessons: 1 to 3 eV semiconductor range, E ≈ 1240/λ, ni ∝ T^(3/2)·exp(−Eg/2kT), N_host = N_A/Vm.
export const KB_EV=8.617e-5;
export const bandClass=Eg=>Eg<=0?'metal':Eg<3?'semi':'insul';
function bandFrame(t,{accent,params}){
  const Eg=Math.max(0,Math.min(6,params.Eg)),cls=bandClass(Eg),p=seg(t,0.1,0.6),q=seg(t,0.6,0.97);
  const gap=lerp(0,Eg*36,p),vbTop=240,cbBottom=cls==='metal'?vbTop+16:vbTop-gap,col=cls==='metal'?AMBER:cls==='semi'?GREEN:BLUE;
  const name=cls==='metal'?'מתכת: אין פער, הפסים נוגעים או חופפים':cls==='semi'?'מוליך למחצה: פער קטן':'מבודד: פער גדול';
  return <>
    <T x={280} y={-10} size={13} fill={C.ink}>פס הערכיות, פס ההולכה והפער ביניהם</T>
    <rect x={120} y={vbTop} width={170} height={40} fill={C.soft} stroke={BLUE} strokeWidth={1.6} rx={3}/>
    <rect x={120} y={cbBottom-40} width={170} height={40} fill="none" stroke={AMBER} strokeWidth={1.6} rx={3} strokeDasharray="5 3"/>
    <T x={205} y={vbTop+25} size={12} fill={C.ink}>פס הערכיות (מלא)</T>
    <T x={205} y={cbBottom-15} size={12} fill={C.mut}>פס ההולכה (ריק)</T>
    {cls!=='metal'&&gap>4&&<><L x1={330} y1={vbTop} x2={330} y2={cbBottom} stroke={col} w={2.4}/><Dot cx={330} cy={cbBottom} r={4.5} fill={col}/>
      <T x={345} y={(vbTop+cbBottom)/2+4} anchor="start" ltr size={12} fill={col}>Eg = {Eg.toFixed(2)} eV</T></>}
    {cls==='metal'&&<T x={345} y={vbTop-4} anchor="start" size={12} fill={AMBER}>Eg = 0, אין פער</T>}
    <T x={280} y={304} size={13} fill={col}>{name}</T>
    {q>0.2&&<T x={280} y={326} size={11} fill={C.mut}>{cls==='semi'&&Eg<1?'פער קטן מאחד אלקטרון־וולט: מחוץ לכלל האצבע, ועדיין מוליך למחצה':cls==='semi'?'בתוך כלל האצבע של אחד עד שלושה אלקטרון־וולט':cls==='insul'?'מעל שלושה אלקטרון־וולט: האלקטרונים קשורים היטב':'אלקטרונים נעים בחופשיות'}</T>}
  </>;
}
export const bandSpec={
  id:'band-gap-picker',mode:'timeline',duration:5,viewBox:'0 -26 560 360',
  label:o=>{const c=bandClass(o.Eg);return `פער אנרגיה של ${Number(o.Eg).toFixed(2)} אלקטרון־וולט: ${c==='metal'?'אין פער, החומר מתכת':c==='semi'?'פער קטן, החומר מוליך למחצה':'פער גדול, החומר מבודד'}.`},
  stages:[{at:0,label:'1. הפסים'},{at:0.1,label:'2. הפער'},{at:0.6,label:'3. הסיווג'}],
  params:[{id:'Eg',label:'הפער Eg ב-eV',min:0,max:6,step:0.01,value:0.67}],
  frame:(t,o)=>bandFrame(t,o)
};
export const BandGapPicker=({accent})=><AnimatedFigure spec={bandSpec} accent={accent}/>;

export const photonGap=(lam,Eg)=>{const E=1240/lam,abs=E>=Eg;return {E,abs,heat:abs?E-Eg:0,emitNm:abs?1240/Eg:null}};
function photonFrame(t,{accent,params}){
  const d=photonGap(params.lam,params.Eg),Eg=params.Eg,p=seg(t,0.1,0.45),h=seg(t,0.45,0.7),r=seg(t,0.7,0.97);
  const Y=e=>250-e*50,top=Y(d.E);
  return <>
    <T x={280} y={-10} size={13} fill={C.ink}>פוטון מול הפער: בליעה, חום ופליטה</T>
    <L x1={40} y1={Y(0)} x2={340} y2={Y(0)} stroke={C.line} w={2}/><T x={40} y={Y(0)+16} anchor="start" size={11} fill={C.mut}>ראש פס הערכיות</T>
    <L x1={40} y1={Y(Eg)} x2={340} y2={Y(Eg)} stroke={AMBER} w={2}/><T x={40} y={Y(Eg)-6} anchor="start" size={11} fill={AMBER}>תחתית פס ההולכה</T>
    <L x1={200} y1={Y(0)} x2={200} y2={lerp(Y(0),top,p)} stroke={BLUE} w={2.6} dash={d.abs?undefined:'5 4'}/>
    <Dot cx={200} cy={lerp(Y(0),top,p)} r={4.5} fill={BLUE}/>
    {d.abs&&h>0&&<><L x1={260} y1={top} x2={260} y2={lerp(top,Y(Eg),h)} stroke={C.warn} w={2.4}/></>}
    {d.abs&&r>0&&<><L x1={320} y1={Y(Eg)} x2={320} y2={lerp(Y(Eg),Y(0),r)} stroke={GREEN} w={2.4}/></>}
    <T x={455} y={60} ltr size={13} fill={BLUE}>E = 1240/{Math.round(params.lam)} = {d.E.toFixed(2)} eV</T>
    <T x={455} y={86} size={12} fill={d.abs?GREEN:C.warn}>{d.abs?'האנרגיה מספיקה: הפוטון נבלע':'האנרגיה קטנה מהפער: הפוטון לא נבלע'}</T>
    {d.abs&&<><T x={455} y={112} size={11} fill={C.mut}>אנרגיה שנפלטת כחום</T><T x={455} y={130} ltr size={12} fill={C.warn}>{d.heat.toFixed(2)} eV</T>
    <T x={455} y={158} size={11} fill={C.mut}>אורך גל הפליטה האפשרית</T><T x={455} y={176} ltr size={12} fill={GREEN}>{d.emitNm.toFixed(0)} nm</T>
    <T x={455} y={200} size={11} fill={C.mut}>ארוך יותר מהנבלע</T></>}
    <T x={280} y={284} ltr size={11} fill={C.mut}>λ = {Math.round(params.lam)} nm    Eg = {Eg.toFixed(2)} eV</T>
  </>;
}
export const photonSpec={
  id:'photon-gap-picker',mode:'timeline',duration:6,viewBox:'0 -26 560 320',
  label:o=>{const d=photonGap(o.lam,o.Eg);return d.abs?`פוטון של ${d.E.toFixed(2)} אלקטרון־וולט נבלע: ${d.heat.toFixed(2)} נפלטים כחום ופליטה אפשרית ב-${d.emitNm.toFixed(0)} ננומטר.`:`פוטון של ${d.E.toFixed(2)} אלקטרון־וולט קטן מהפער ${Number(o.Eg).toFixed(2)} ולכן לא נבלע.`},
  stages:[{at:0,label:'1. הפוטון'},{at:0.1,label:'2. עירור'},{at:0.45,label:'3. חום'},{at:0.7,label:'4. פליטה'}],
  params:[{id:'lam',label:'אורך גל ב-nm',min:300,max:1600,step:10,value:620},{id:'Eg',label:'הפער Eg ב-eV',min:0.5,max:4,step:0.05,value:1.7}],
  frame:(t,o)=>photonFrame(t,o)
};
export const PhotonGapPicker=({accent})=><AnimatedFigure spec={photonSpec} accent={accent}/>;

export const niRatio=(Eg,T)=>Math.pow(T/300,1.5)*Math.exp(-Eg/(2*KB_EV)*(1/T-1/300));
function carrierFrame(t,{accent,params}){
  const Eg=params.Eg,Tk=params.T,r=niRatio(Eg,Tk),lg=Math.log10(r),p=seg(t,0.1,0.6),q=seg(t,0.6,0.97);
  const X=k=>40+24*(Math.max(-4,Math.min(16,k))+4),x1=X(0),xr=X(lg*p);
  return <>
    <T x={280} y={-10} size={13} fill={C.ink}>כמה נושאים נוספים נוצרים כשמחממים</T>
    <L x1={40} y1={150} x2={520} y2={150} stroke={C.line} w={2}/>
    {[-4,0,4,8,12,16].map(k=><g key={k}><L x1={X(k)} y1={144} x2={X(k)} y2={156} stroke={C.line}/><T x={X(k)} y={172} ltr size={10} fill={C.mut}>10{k<0?'⁻'+sup(-k):sup(k)}</T></g>)}
    <Dot cx={x1} cy={150} r={5} fill={C.dim}/><T x={x1} y={132} ltr size={11} fill={C.mut}>300 K</T>
    <Dot cx={xr} cy={150} r={6} fill={lg>=0?GREEN:BLUE}/><T x={xr} y={116} ltr size={11} fill={lg>=0?GREEN:BLUE}>{Math.round(Tk)} K</T>
    <T x={280} y={214} ltr size={13} fill={C.ink}>nᵢ(T) / nᵢ(300 K) = {sci(r,1)}</T>
    {q>0.2&&<T x={280} y={244} size={12} fill={lg>=0?GREEN:BLUE}>{Tk>300?'חימום יוצר הרבה יותר זוגות אלקטרון-חור':Tk<300?'קירור מצמצם את מספר הזוגות':'אותה טמפרטורה: אותו מספר נושאים'}</T>}
    {q>0.2&&<T x={280} y={268} size={11} fill={C.mut}>ציר לוגריתמי: כל שנתה היא פי 10000 מהקודמת. פער גדול יותר מגדיל את הקפיצה</T>}
    <T x={280} y={286} ltr size={11} fill={C.mut}>Eg = {Eg.toFixed(2)} eV    T = {Math.round(Tk)} K</T>
  </>;
}
export const carrierSpec={
  id:'carrier-temperature',mode:'timeline',duration:5,viewBox:'0 -26 560 320',
  label:o=>`צפיפות הנושאים האינטרינסית ב-${Math.round(o.T)} קלווין לעומת 300 קלווין, עם פער ${Number(o.Eg).toFixed(2)} אלקטרון־וולט: פי ${sci(niRatio(o.Eg,o.T),1)}.`,
  stages:[{at:0,label:'1. הנתונים'},{at:0.1,label:'2. השינוי'},{at:0.6,label:'3. המשמעות'}],
  params:[{id:'Eg',label:'הפער Eg ב-eV',min:0.5,max:3,step:0.01,value:1.12},{id:'T',label:'טמפרטורה ב-K',min:250,max:700,step:10,value:400}],
  frame:(t,o)=>carrierFrame(t,o)
};
export const CarrierTemperature=({accent})=><AnimatedFigure spec={carrierSpec} accent={accent}/>;

export const NA_AVO=6.02e23,VM_GE=13.57;
export const dopantCount=(mant,exp,type)=>{const f=mant*Math.pow(10,exp),host=NA_AVO/VM_GE;return {f,host,n:f*host,perAtoms:Math.round(1/f),carrier:type>=2?'e':'h'}};
function dopeFrame(t,{accent,params}){
  const d=dopantCount(Math.round(params.mant),Math.round(params.exp),Math.round(params.g)),p=seg(t,0.1,0.5),q=seg(t,0.5,0.97),n=d.carrier==='e';
  const col=n?GREEN:AMBER;
  return <>
    <T x={280} y={-10} size={13} fill={C.ink}>ספירת נושאים בגרמניום מסומם</T>
    {Array.from({length:60},(_,i)=>{const x=60+(i%12)*20,y=20+Math.floor(i/12)*20,hit=i===27;return <Dot key={i} cx={x} cy={y} r={hit?6:3.5} fill={hit?col:C.dim}/>})}
    <T x={180} y={132} size={11} fill={C.mut}>אטום זיהום אחד מתוך כל {d.perAtoms.toLocaleString('en-US')} אטומי מארח</T>
    <T x={450} y={22} size={11} fill={C.mut}>שבר הזיהום</T><T x={450} y={42} ltr size={12} fill={C.ink}>{sci(d.f,1)}</T>
    {p>0.3&&<><T x={450} y={80} size={11} fill={C.mut}>אטומי מארח בסנטימטר מעוקב</T><T x={450} y={100} ltr size={12} fill={C.ink}>{sci(d.host,2)} cm⁻³</T></>}
    {q>0.3&&<><T x={280} y={196} ltr size={14} fill={col}>{n?'n':'p'} ≈ {sci(d.n,2)} cm⁻³</T>
    <T x={280} y={226} size={12} fill={col}>{n?'תורם מעמודה 15: כל אטום נותן אלקטרון נייד לפס ההולכה':'מקלט מעמודה 13: כל אטום יוצר חור נייד בפס הערכיות'}</T>
    <T x={280} y={252} size={11} fill={C.mut}>בהנחה של יינון מלא וללא קיזוז. מחלקים בנפח המולרי, לא כופלים</T></>}
    <T x={280} y={286} ltr size={11} fill={C.mut}>13.57 cm³/mol</T>
  </>;
}
export const dopeSpec={
  id:'doping-count',mode:'timeline',duration:5,viewBox:'0 -26 560 320',
  label:o=>{const d=dopantCount(Math.round(o.mant),Math.round(o.exp),Math.round(o.g));return `שבר זיהום ${sci(d.f,1)} בגרמניום נותן בערך ${sci(d.n,2)} ${d.carrier==='e'?'אלקטרונים חופשיים':'חורים'} לסנטימטר מעוקב.`},
  stages:[{at:0,label:'1. השבר'},{at:0.1,label:'2. אטומי המארח'},{at:0.5,label:'3. הנושאים'}],
  params:[{id:'mant',label:'מכפלה (1 עד 9)',min:1,max:9,step:1,value:2},{id:'exp',label:'חזקת 10 של שבר הזיהום',min:-8,max:-4,step:1,value:-6},{id:'g',label:'עמודת הזיהום (1 = 13, 2 = 15)',min:1,max:2,step:1,value:2}],
  frame:(t,o)=>dopeFrame(t,o)
};
export const DopingCount=({accent})=><AnimatedFigure spec={dopeSpec} accent={accent}/>;

// Solid state SS1 to SS4 (second batch). Every number below is quoted from the lessons.
export const IONIC_PAIRS=[{name:'NaCl',q:1,r:283,tm:801},{name:'MgO',q:2,r:212,tm:2852},{name:'RbI',q:1,r:372,tm:642}];
export const coulombPick=k=>{const p=IONIC_PAIRS[Math.max(0,Math.min(2,Math.round(k)-1))],base=IONIC_PAIRS[0],qq=p.q*p.q,f=qq/(p.r*p.r),f0=1/(base.r*base.r);return {...p,qq,rel:f/f0}};
function coulombFrame(t,{params}){
  const d=coulombPick(params.k),p=seg(t,0.1,0.55),q=seg(t,0.55,0.97),col=d.rel>1.05?series('green',GREEN):d.rel<0.95?series('blue',BLUE):Paint.ink;
  const half=d.r*0.28*0.5+10,cy=130;
  return <>
    <T palette={Paint} x={280} y={-10} size={13} fill={Paint.ink}>משיכה בין היונים וטמפרטורת ההתכה</T>
    <circle cx={200-half} cy={cy} r={d.q>1?36:30} fill={figureSurface(C.soft)} stroke={series('blue',BLUE)} strokeWidth={2}/>
    <circle cx={200+half} cy={cy} r={d.q>1?30:34} fill="none" stroke={series('amber',AMBER)} strokeWidth={2}/>
    <T palette={Paint} x={200-half} y={cy+4} ltr size={12} fill={Paint.ink}>{d.q>1?'2+':'+'}</T><T palette={Paint} x={200+half} y={cy+4} ltr size={12} fill={Paint.ink}>{d.q>1?'2−':'−'}</T>
    <T palette={Paint} x={200} y={cy+70} ltr size={13} fill={Paint.ink}>{d.name}</T>
    <T palette={Paint} x={200} y={cy+92} ltr size={11} fill={Paint.mut}>r = {d.r} pm</T>
    <T palette={Paint} x={410} y={20} size={11} fill={Paint.mut}>מכפלת המטענים</T><T palette={Paint} x={410} y={40} ltr size={13} fill={Paint.ink}>{d.qq}</T>
    <T palette={Paint} x={410} y={72} size={11} fill={Paint.mut}>המשיכה ביחס לנתרן כלורי</T><T palette={Paint} x={410} y={92} ltr size={13} fill={col}>{(lerp(1,d.rel,p)).toFixed(1)}×</T>
    {q>0.2&&<><T palette={Paint} x={410} y={124} size={11} fill={Paint.mut}>טמפרטורת התכה</T><T palette={Paint} x={410} y={144} ltr size={13} fill={col}>{d.tm} °C</T></>}
    {q>0.4&&<T palette={Paint} x={280} y={262} size={12} fill={col}>{d.rel>1.05?'מטען גדול ומרחק קצר: משיכה חזקה, התכה גבוהה':d.rel<0.95?'אותו מטען ומרחק גדול יותר: משיכה חלשה יותר, התכה נמוכה יותר':'ההשוואה נעשית מול NaCl'}</T>}
  </>;
}
export const coulombSpec={
  id:'coulomb-melting',mode:'timeline',duration:5,viewBox:'0 -26 560 310',
  label:o=>{const d=coulombPick(o.k);return `${d.name}: מכפלת מטענים ${d.qq}, מרחק ${d.r} pm, משיכה פי ${d.rel.toFixed(1)} מזו של NaCl וטמפרטורת התכה ${d.tm} מעלות.`},
  stages:[{at:0,label:'1. הזוג'},{at:0.1,label:'2. המשיכה'},{at:0.55,label:'3. ההתכה'}],
  params:[{id:'k',label:'תרכובת (1 NaCl, 2 MgO, 3 RbI)',min:1,max:3,step:1,value:2}],
  frame:(t,o)=>coulombFrame(t,o)
};
export const CoulombMelting=({accent})=><AnimatedFigure spec={coulombSpec} accent={accent}/>;

export const BH_STEPS=[['סובלימציה',107],['יינון',496],['חצי דיסוציאציה',121],['זיקה אלקטרונית',-349],['יצירת סריג',-786]];
export const bornHaber=n=>{const k=Math.max(0,Math.min(5,Math.round(n)));let run=0;const levels=[0];for(let i=0;i<k;i++){run+=BH_STEPS[i][1];levels.push(run)}return {k,levels,total:run}};
function bhFrame(t,{params}){
  const d=bornHaber(params.n),p=seg(t,0.1,0.8),Y=v=>170-v*0.17;
  const shown=Math.min(d.k,Math.floor(p*d.k+0.0001+(p>=1?1:0)));
  return <>
    <T palette={Paint} x={280} y={-10} size={13} fill={Paint.ink}>מעגל בורן-האבר, צעד אחר צעד</T>
    <L palette={Paint} x1={40} y1={Y(0)} x2={520} y2={Y(0)} stroke={Paint.line} w={1.4} dash="5 4"/>
    {BH_STEPS.slice(0,d.k).map((st,i)=>{const x=60+i*92,a=Y(d.levels[i]),b=Y(d.levels[i+1]),up=st[1]>0,c=up?series('amber',AMBER):series('green',GREEN),vis=i<shown||p>=1;
      return <g key={i} opacity={vis?1:0.25}><rect x={x} y={Math.min(a,b)} width={56} height={Math.max(Math.abs(b-a),2)} fill={c} opacity={0.75} rx={3}/>
      <T palette={Paint} x={x+28} y={Math.min(a,b)-6} ltr size={11} fill={c}>{st[1]>0?'+':'−'}{Math.abs(st[1])}</T>
      <T palette={Paint} x={x+28} y={i%2?262:278} size={10} fill={Paint.mut}>{st[0]}</T></g>})}
    <T palette={Paint} x={280} y={304} ltr size={13} fill={d.k===5?series('green',GREEN):Paint.ink}>{d.k===5?'ΔHf = '+(d.total<0?'−':'+')+Math.abs(d.total)+' kJ/mol':'סכום עד כה = '+(d.total<0?'−':'+')+Math.abs(d.total)+' kJ/mol'}</T>
  </>;
}
export const bhSpec={
  id:'born-haber-steps',mode:'timeline',duration:6,viewBox:'0 -26 560 340',
  label:o=>{const d=bornHaber(o.n);return `מעגל בורן-האבר ל-NaCl אחרי ${d.k} צעדים: הסכום הוא ${d.total} קילוג'אול למול${d.k===5?', אנתלפיית היצירה':''}.`},
  stages:[{at:0,label:'1. הצעדים'},{at:0.1,label:'2. הצטברות'},{at:0.8,label:'3. הסכום'}],
  params:[{id:'n',label:'מספר הצעדים (1 עד 5)',min:1,max:5,step:1,value:5}],
  frame:(t,o)=>bhFrame(t,o)
};
export const BornHaberSteps=({accent})=><AnimatedFigure spec={bhSpec} accent={accent}/>;

export const RATIO_PAIRS=[{name:'CsI',rc:167,ra:220},{name:'NiO',rc:69,ra:140},{name:'KI',rc:138,ra:220},{name:'NiS',rc:69,ra:184}];
export const RATIO_TABLE=[[0.155,0.225,3,'משולש מישורי'],[0.225,0.414,4,'טטרהדרלי'],[0.414,0.732,6,'אוקטהדרלי'],[0.732,1.0001,8,'קובייתי']];
export const ratioPick=k=>{const p=RATIO_PAIRS[Math.max(0,Math.min(3,Math.round(k)-1))],rho=p.rc/p.ra,row=RATIO_TABLE.find(r=>rho>=r[0]&&rho<r[1]);return {...p,rho,cn:row?row[2]:null,geo:row?row[3]:'מחוץ לטבלה'}};
function ratioFrame(t,{params}){
  const d=ratioPick(params.k),p=seg(t,0.1,0.55),q=seg(t,0.55,0.97),X=v=>60+(v-0.1)*470/0.9;
  return <>
    <T palette={Paint} x={280} y={-10} size={13} fill={Paint.ink}>יחס הרדיוסים קובע את מספר הקואורדינציה</T>
    {RATIO_TABLE.map((r,i)=>{const a=X(r[0]),b=X(Math.min(r[1],1));const on=d.cn===r[2]&&q>0.2;return <g key={i}>
      <rect x={a} y={110} width={b-a-2} height={34} fill={on?series('highlight',GREEN):figureSurface(C.soft)} opacity={on?0.8:0.6} rx={3}/>
      <T palette={Paint} x={(a+b)/2} y={132} ltr size={12} fill={Paint.ink}>CN {r[2]}</T>
      <T palette={Paint} x={a} y={162} anchor="start" ltr size={9} fill={Paint.mut}>{r[0]}</T></g>})}
    <T palette={Paint} x={X(1)} y={162} ltr size={9} fill={Paint.mut}>1.0</T>
    <L palette={Paint} x1={X(lerp(0.1,d.rho,p))} y1={90} x2={X(lerp(0.1,d.rho,p))} y2={110} stroke={series('amber',AMBER)} w={2.4}/><Dot cx={X(lerp(0.1,d.rho,p))} cy={88} r={5} fill={series('amber',AMBER)}/>
    <T palette={Paint} x={280} y={22} ltr size={13} fill={Paint.mut}>{d.name}</T><T palette={Paint} x={280} y={46} ltr size={14} fill={Paint.ink}>ρ = {d.rc}/{d.ra} = {d.rho.toFixed(3)}</T>
    {q>0.2&&<T palette={Paint} x={280} y={206} size={14} fill={series('green',GREEN)}>{d.cn?'מספר קואורדינציה '+d.cn+', '+d.geo:'מחוץ לטווחי הטבלה'}</T>}
    {q>0.4&&<T palette={Paint} x={280} y={240} size={11} fill={Paint.mut}>זה קירוב של כדורים קשיחים: חוזה את הסביבה, לא מבטיח את מבנה הגביש</T>}
  </>;
}
export const ratioSpec={
  id:'ratio-pick',mode:'timeline',duration:5,viewBox:'0 -26 560 280',
  label:o=>{const d=ratioPick(o.k);return `${d.name}: יחס רדיוסים ${d.rho.toFixed(3)}, ${d.cn?'מספר קואורדינציה '+d.cn+' ('+d.geo+')':'מחוץ לטווחי הטבלה'}.`},
  stages:[{at:0,label:'1. הרדיוסים'},{at:0.1,label:'2. היחס'},{at:0.55,label:'3. הטבלה'}],
  params:[{id:'k',label:'תרכובת (1 CsI, 2 NiO, 3 KI, 4 NiS)',min:1,max:4,step:1,value:1}],
  frame:(t,o)=>ratioFrame(t,o)
};
export const RatioPick=({accent})=><AnimatedFigure spec={ratioSpec} accent={accent}/>;

export const HYDRIDE_PAIRS=[{a:['H₂O',100,'קשר מימן'],b:['H₂S',-60,'דיפול-דיפול']},{a:['HF',19.5,'קשר מימן'],b:['HCl',-85,'דיפול-דיפול']}];
export const hydridePick=k=>{const p=HYDRIDE_PAIRS[Math.max(0,Math.min(1,Math.round(k)-1))];return {...p,gap:p.a[1]-p.b[1]}};
const hydrideLondon='בכל ארבעת החומרים פועלים כוחות פיזור של לונדון';
const hydrideObserved=d=>[d.a,d.b].map(([name,temp,force])=>`\u2066${name} ${String(temp).replace('-', '−')} °C\u2069 (${force})`).join('; ')+'.';
function hydrideFrame(t,{params}){
  const d=hydridePick(params.k),p=seg(t,0.1,0.6),reveal=t>=0.6,Y=v=>200-(v+100)*0.9;
  const bars=[d.a,d.b];
  return <>
    <T palette={Paint} x={63} y={-8} size={18} fill={Paint.ink}>רתיחה</T>
    <T palette={Paint} x={280} y={306} size={17} fill={Paint.mut}>{hydrideLondon}</T>
    <L palette={Paint} x1={80} y1={Y(0)} x2={480} y2={Y(0)} stroke={Paint.line} w={1} dash="4 4"/><T palette={Paint} x={70} y={Y(0)+4} anchor="end" ltr size={13} fill={Paint.mut}>0 °C</T>
    {bars.map((b,i)=>{const x=140+i*200,y0=Y(0),y1=Y(lerp(0,b[1],p)),c=i===0?series('green',GREEN):series('blue',BLUE);return <g key={i}>
      <rect x={x} y={Math.min(y0,y1)} width={70} height={Math.max(Math.abs(y1-y0),2)} fill={c} opacity={0.8} rx={3}/>
      {reveal&&<T palette={Paint} x={x+35} y={Math.min(y0,y1)-8} ltr size={17} fill={c}>{b[1]} °C</T>}
      <T palette={Paint} x={x+35} y={228} ltr size={17} fill={Paint.ink}>{b[0]}</T>
      {reveal&&<T palette={Paint} x={x+35} y={252} size={17} fill={c}>{b[2]}</T>}</g>})}
    {reveal&&<>
      <T palette={Paint} x={280} y={207} size={16} fill={Paint.mut}>כוחות שמודגשים בהשוואה</T>
      <T palette={Paint} x={280} y={286} size={17} fill={series('green',GREEN)}>הפער בקירוב: {d.gap} מעלות צלזיוס</T>
    </>}
  </>;
}
const hydrideStages=[{at:0,label:'1. הזוג'},{at:0.1,label:'2. מדידה'},{at:0.6,label:'3. השוואה'}];
export const hydrideSpec={
  id:'hydride-pairs',mode:'timeline',duration:5,poster:0,viewBox:'0 -26 560 344',
  label:o=>{const d=hydridePick(o.k);return `השוואת רתיחה: ${d.a[0]} מול ${d.b[0]}. ${hydrideLondon}.`},
  stages:hydrideStages,
  stageLabel:(i,o)=>i===2?`${hydrideStages[i].label}: ${hydrideObserved(hydridePick(o.k))}`:hydrideStages[i].label,
  params:[{id:'k',label:'זוג (1 או 2)',min:1,max:2,step:1,value:1}],
  frame:(t,o)=>hydrideFrame(t,o)
};
export const HydridePairs=({accent})=><AnimatedFigure spec={hydrideSpec} accent={accent}/>;

// P3: counting particles in an isotope and its ion (neon, with the lesson's isotopes and abundances).
export const NE_ISOTOPES=[{A:20,ab:90.5},{A:21,ab:0.3},{A:22,ab:9.2}];
export const isoCount=(k,q)=>{const iso=NE_ISOTOPES[Math.max(1,Math.min(3,Math.round(k)))-1],Z=10,ch=Math.max(-1,Math.min(2,Math.round(q)));
  return {A:iso.A,Z,N:iso.A-Z,e:Z-ch,charge:ch,ab:iso.ab}};
const chargeText=c=>c===0?'':(Math.abs(c)>1?sup(Math.abs(c)):'')+(c>0?'⁺':'⁻');
function isoFrame(t,{accent,params}){
  const d=isoCount(params.k,params.q),p=seg(t,0.1,0.6),q=seg(t,0.6,0.97);
  const rows=[['פרוטונים',d.Z,GREEN],['נייטרונים',d.N,AMBER],['אלקטרונים',d.e,BLUE]];
  return <>
    <T x={280} y={-10} size={13} fill={C.ink}>כמה חלקיקים יש באיזוטופ ובאיון שלו?</T>
    <T x={280} y={26} ltr size={18} fill={C.ink}>Ne-{d.A}{chargeText(d.charge)}</T>
    <T x={280} y={48} ltr size={12} fill={C.mut}>A = {d.A}   Z = {d.Z}   N = A − Z</T>
    {rows.map((r,i)=>{const y=76+i*44,w=lerp(0,r[1],p)*17;return <g key={i}>
      <T x={150} y={y+14} anchor="end" size={12} fill={r[2]}>{r[0]}</T>
      <rect x={160} y={y} width={Math.max(w,1)} height={20} fill={r[2]} opacity={0.85} rx={3}/>
      {q>0.1&&<T x={170+r[1]*17} y={y+15} anchor="start" ltr size={13} fill={C.ink}>{r[1]}</T>}</g>})}
    {q>0.3&&<T x={280} y={230} size={12} fill={GREEN}>{d.charge===0?'נייטרלי: אלקטרונים = פרוטונים':d.charge>0?'קטיון: חסרים אלקטרונים':'אניון: יש אלקטרון עודף'}</T>}
    {q>0.5&&<T x={280} y={252} size={11} fill={C.mut}>הפרוטונים קובעים את היסוד, הנייטרונים את האיזוטופ, האלקטרונים את המטען</T>}
    {q>0.7&&<><T x={350} y={274} size={11} fill={C.mut}>שכיחות באופן טבעי</T><T x={235} y={274} ltr size={11} fill={C.mut}>{d.ab+'%'}</T></>}
  </>;
}
export const isoSpec={
  id:'isotope-count',mode:'timeline',duration:5,viewBox:'0 -26 560 310',
  label:o=>{const d=isoCount(o.k,o.q);return `Ne-${d.A}${chargeText(d.charge)}: ${d.Z} פרוטונים, ${d.N} נייטרונים ו-${d.e} אלקטרונים.`},
  stages:[{at:0,label:'1. האיזוטופ'},{at:0.1,label:'2. הספירה'},{at:0.6,label:'3. המטען'}],
  params:[
    {id:'k',label:'איזוטופ (1 עד 3, לפי מספר המסה מהקטן לגדול)',min:1,max:3,step:1,value:2},
    {id:'q',label:'מטען היון (מינוס 1 עד 2)',min:-1,max:2,step:1,value:0}
  ],
  frame:(t,o)=>isoFrame(t,o)
};
export const IsotopeCount=({accent})=><AnimatedFigure spec={isoSpec} accent={accent}/>;
// Compare two Lewis drawings of the same ion using formal-charge bookkeeping.
export function sulfateCharges(expanded){
  const orders=expanded?[2,2,1,1]:[1,1,1,1];
  const count=(element,valence,pairs,bonds)=>({element,valence,pairs,bonds,charge:valence-2*pairs-bonds});
  const sulfur=count('S',6,0,orders.reduce((a,b)=>a+b,0));
  const oxygens=orders.map(b=>count('O',6,4-b,b));
  return {orders,sulfur,oxygens,total:[sulfur,...oxygens].reduce((s,a)=>s+a.charge,0)};
}
const fcSign=n=>n>0?'+'+n:n<0?'−'+(-n):'0';
function formalChargeFrame(t,{accent,params}){
  const expanded=params.structure===2,d=sulfateCharges(expanded);
  const atoms=[[280,103],[360,169],[280,232],[200,169]];
  const reveal=t>=0.56;
  const rows=[d.sulfur,...d.oxygens];
  return <g transform="translate(0 46)">
    <T x={280} y={35} ltr size={26} fill={C.ink}>SO₄²⁻</T>
    <T x={280} y={68} size={20} fill={C.ink}>{expanded?'שני קשרים כפולים':'ארבעה קשרים יחידים'}</T>
    {atoms.map(([x,y],i)=>{const dx=x-280,dy=y-169,h=x===280;return <g key={i}>
      {(d.orders[i]===1?[0]:[-3,3]).map(k=><L key={k} x1={280+dx*.23+(h?k:0)} y1={169+dy*.23+(h?0:k)} x2={280+dx*.70+(h?k:0)} y2={169+dy*.70+(h?0:k)} stroke={accent} w={2}/>)}
      <T x={x} y={y+7} ltr size={20} fill={C.ink}>{'O'+['₁','₂','₃','₄'][i]}</T>
    </g>})}
    <T x={280} y={176} ltr size={20} fill={C.ink}>S</T>
    <T x={280} y={264} ltr size={23} fill={C.ink}>FC = V − 2·LP − B</T>
    <L x1={124} x2={436} y1={313} y2={313}/>
    {[['אטום',147],['V',212],['LP',280],['B',348],['FC',413]].map(([label,x],i)=><T key={label} x={x} y={301} ltr={i>0} size={22} fill={C.ink}>{label}</T>)}
    {rows.map((a,i)=>{const y=341+i*31;return <g key={i}>
      {[[i===0?'S':'O'+['₁','₂','₃','₄'][i-1],147],[a.valence,212],[a.pairs,280],[a.bonds,348],[reveal?fcSign(a.charge):'?',413]].map(([v,x])=><T key={x} x={x} y={y} ltr size={23} fill={x===413?accent:C.ink}>{v}</T>)}
    </g>})}
    <L x1={124} x2={436} y1={477} y2={477}/>
    <T x={280} y={506} ltr size={20} fill={C.ink}>{reveal?'ΣFC = '+fcSign(d.total)+' = q':'ΣFC = ?'}</T>
    {reveal&&expanded&&<>
      <T x={280} y={540} size={20} fill={C.ink}>המטענים הפורמליים קטנים יותר</T>
      <T x={280} y={567} size={20} fill={C.ink}>אם מותר אוקטט מורחב</T>
    </>}
  </g>;
}
export const formalChargeSpec={
  id:'formal-charge-compare',mode:'timeline',duration:5,poster:0,viewBox:'106 0 348 635',
  label:()=> 'השוואת מטענים פורמליים בשני מבני לואיס של יון הסולפט',
  stages:[{at:0,label:'ניחוש לפי הספירה'},{at:0.56,label:'בדיקת המטענים'}],
  params:[{id:'structure',label:'מבנה לואיס',min:1,max:2,step:1,value:1,options:['קשרים יחידים','גם קשרים כפולים']}],
  frame:formalChargeFrame
};
export const FormalChargeCompare=({accent})=><AnimatedFigure spec={formalChargeSpec} accent={accent}/>;
export const inorgVisualFigures={'pe-explorer':PeExplorer,'bohr-jump':BohrJump,'debroglie-scale':DebroglieScale,'qn-picker':QnPicker,'node-counter':NodeCounter,'fill-walk':FillWalk,'zeff-slater':ZeffSlater,'ie-jump-group':IeJumpGroup,'xps-builder':XpsBuilder,'ea-sign':EaSign,'ion-radius-picker':IonRadiusPicker,'band-gap-picker':BandGapPicker,'photon-gap-picker':PhotonGapPicker,'carrier-temperature':CarrierTemperature,'doping-count':DopingCount,'coulomb-melting':CoulombMelting,'born-haber-steps':BornHaberSteps,'ratio-pick':RatioPick,'hydride-pairs':HydridePairs,'isotope-count':IsotopeCount,'formal-charge-compare':FormalChargeCompare};
export const inorgVisualSchematic=new Set([]);
