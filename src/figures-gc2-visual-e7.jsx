import {bidiElement} from './bidi-react.js';
import React from 'react';
import {C,T,L,Arrow,Dot,Fig,Curve} from './figures-core.jsx';
import {AnimatedFigure,seg,lerp} from './anim-core.jsx';
import {fmtSci} from './figures-gc2-visual-e45.jsx';
// Solubility and Ksp visuals. Values computed from the lesson's Ksp constants; the Q gauge and rules grid are schematic.

const GREEN='#4ed97a',BLUE='#8fb5ff';
const SUP={'-':'⁻','0':'⁰','1':'¹','2':'²','3':'³','4':'⁴','5':'⁵','6':'⁶','7':'⁷','8':'⁸','9':'⁹'};

// Molar solubility from Ksp by salt form: 0 = AB, 1 = AB2 or A2B, 2 = A2B3.
export const kspS=(form,Ksp)=>form===0?Math.sqrt(Ksp):form===1?Math.cbrt(Ksp/4):Math.pow(Ksp/108,1/5);
// AB salt with a common ion at concentration c: S solves S(S + c) = Ksp.
export const kspSCommonAB=(Ksp,c)=>2*Ksp/(c+Math.sqrt(c*c+4*Ksp));

// AgCl vs Ag2CrO4: the larger Ksp does not mean the larger solubility across different ion ratios.
export function KspSForms({accent}){
  const rows=[['AgCl',1.82e-10,kspS(0,1.82e-10),'Ksp = S²'],['Ag₂CrO₄',1.1e-12,kspS(1,1.1e-12),'Ksp = 4S³']];
  const bh=v=>v/6.5e-5*56;
  return <Fig viewBox="0 -26 560 304" label="השוואת מסיסות: ל-AgCl יש Ksp גדול יותר אבל המסיסות שלו 1.35 כפול 10 בחזקת מינוס 5 קטנה מזו של Ag2CrO4 שהיא 6.5 כפול 10 בחזקת מינוס 5, כי יחס היונים שונה">
    <T x={280} y={8} size={13} fill={C.ink}>מסיסות גדולה לא תמיד נובעת מקבוע גדול</T>
    {rows.map(([name,K,S,expr],i)=>{const base=150+i*90;return <g key={i}>
      <T x={520} y={base-58} anchor="end" ltr size={13} fill={C.ink}>{name}</T>
      <T x={520} y={base-42} anchor="end" ltr size={11} fill={C.mut}>{expr} , Ksp = {fmtSci(K)}</T>
      <rect x={130} y={base-bh(S)} width={54} height={bh(S)} fill={accent||BLUE} rx={4}/>
      <T x={157} y={base-bh(S)-8} ltr size={11} fill={C.ink}>S = {fmtSci(S)} M</T>
      <L x1={110} y1={base} x2={330} y2={base} stroke={C.line}/>
    </g>})}
    <T x={280} y={268} size={11} fill={C.mut}>מסיסות משווים רק בין מלחים עם אותו יחס יונים</T>
  </Fig>;
}

// Q against Ksp: three zones and what each one does. Schematic.
export function KspQGauge({accent}){
  const zones=[['Q < Ksp','אין משקע, מוצק יתמוסס',GREEN],['Q = Ksp','תמיסה רוויה, שיווי משקל',accent||BLUE],['Q > Ksp','ישקע מלח עד שהתמיסה שוב רוויה',C.warn]];
  return <Fig viewBox="0 -26 560 236" label="שלושה מצבים של Q מול Ksp: קטן מ-Ksp אין משקע והמוצק מתמוסס, שווה ל-Ksp תמיסה רוויה, גדול מ-Ksp ישקע מלח עד ש-Q ירד חזרה ל-Ksp">
    <T x={280} y={8} size={13} fill={C.ink}>Q מול Ksp: האם ישקע מלח</T>
    {zones.map(([q,txt,col],i)=>{const x=380-i*170;return <g key={i}>
      <rect x={x} y={56} width={150} height={86} fill={C.faint} rx={8}/>
      <T x={x+75} y={90} ltr size={15} fill={col}>{q}</T>
      <T x={x+75} y={120} size={12} fill={C.ink}>{txt}</T>
    </g>})}
    <T x={280} y={182} size={12} fill={C.mut}>את Q מחשבים בריכוזים אחרי הערבוב והמיהול</T>
    <T x={280} y={206} size={11} fill={C.dim}>התרשים סכמטי</T>
  </Fig>;
}

// AgCl solubility against added chloride: exact S(S + c) = Ksp, on log axes.
export function KspCommonIon({accent}){
  const Ksp=1.82e-10;
  const X=l=>90+(l+6)/5*380,Y=lS=>250-(lS+10)/7*200;
  let d='';for(let l=-6;l<=-1.001;l+=0.05){const lS=Math.log10(kspSCommonAB(Ksp,Math.pow(10,l)));d+=(d?'L':'M')+X(l).toFixed(1)+','+Y(lS).toFixed(1)}
  return <Fig viewBox="0 -26 560 336" label="אפקט היון המשותף על מסיסות AgCl: ככל שריכוז הכלוריד גבוה יותר המסיסות קטנה, לפי הפתרון המדויק של S(S+c)=Ksp. הקו המקווקו הוא מים טהורים. במים טהורים 1.35 כפול 10 בחזקת מינוס 5, וב-0.1 מולר כלוריד 1.82 כפול 10 בחזקת מינוס 9">
    <T x={250} y={8} size={13} fill={C.ink}>יון משותף מקטין את המסיסות</T>
    <L x1={90} y1={250} x2={470} y2={250} stroke={C.line}/><L x1={90} y1={50} x2={90} y2={250} stroke={C.line}/>
    {[-6,-4,-2].map(l=><g key={l}><T x={X(l)} y={266} ltr size={10} fill={C.mut}>{'10'+String(l).split('').map(c=>SUP[c]||c).join('')}</T></g>)}
    {[-9,-7,-5].map(l=><g key={l}><T x={80} y={Y(l)+4} anchor="end" ltr size={10} fill={C.mut}>{'10'+String(l).split('').map(c=>SUP[c]||c).join('')}</T></g>)}
    <T x={280} y={284} ltr size={11} fill={C.mut}>[Cl⁻] M</T>
    <T x={48} y={44} ltr size={11} fill={C.mut}>S M</T>
    <Curve d={d} stroke={accent||BLUE} w={2.5}/>
    <L x1={X(-6)} y1={Y(Math.log10(kspS(0,Ksp)))} x2={X(-1)} y2={Y(Math.log10(kspS(0,Ksp)))} stroke={C.dim} w={1} dash='4 4'/>
    <T x={380} y={Y(Math.log10(kspS(0,Ksp)))-8} size={10} fill={C.mut}>מים טהורים</T>
    <Dot cx={X(-1)} cy={Y(Math.log10(Ksp)+1)} r={4} fill={C.ink}/>
    <T x={X(-1)-8} y={Y(Math.log10(Ksp)+1)+16} anchor="end" ltr size={10} fill={C.mut}>0.1 M</T>
    <T x={280} y={304} size={11} fill={C.mut}>הקו הוא פתרון מדויק, והקו המקווקו הוא מים טהורים</T>
  </Fig>;
}

// The lesson's solubility rules as a four-row grid with the named exceptions.
export function KspRulesGrid({accent}){
  const rows=[['מסיסים כמעט תמיד','מתכות אלקליות, NH₄⁺, ניטרטים, אצטטים, פרכלורטים',GREEN],
              ['כלורידים, ברומידים, יודידים','מסיסים פרט לתרכובות של כסף ועופרת',accent||BLUE],
              ['סולפטים','מסיסים פרט לתרכובות של בריום, סטרונציום ועופרת',accent||BLUE],
              ['הידרוקסידים, קרבונטים, פוספטים, סולפידים','אינם מסיסים בדרך כלל, פרט לאלקליות ואמוניום',C.warn]];
  return <Fig viewBox="0 -26 560 324" label="כללי המסיסות: אלקליות, אמוניום, ניטרטים ואצטטים מסיסים תמיד. הלידים מסיסים פרט לכסף ועופרת. סולפטים פרט לבריום, סטרונציום ועופרת. הידרוקסידים, קרבונטים, פוספטים וסולפידים אינם מסיסים בדרך כלל">
    <T x={280} y={8} size={13} fill={C.ink}>כללי מסיסות במבט אחד</T>
    {rows.map(([t,ex,col],i)=>{const y=62+i*56;return <g key={i}>
      <rect x={60} y={y} width={440} height={46} fill={C.faint} rx={8}/>
      <rect x={492} y={y} width={8} height={46} fill={col} rx={4}/>
      <T x={480} y={y+20} anchor="end" size={12} fill={C.ink}>{t}</T>
      <T x={480} y={y+38} anchor="end" size={11} fill={C.mut}>{ex}</T>
    </g>})}
    <T x={280} y={292} size={11} fill={C.mut}>יש יוצאים מהכלל, ו-Q ו-Ksp נותנים את התשובה הכמותית</T>
  </Fig>;
}

// Selective precipitation: for equal 0.1 M anion concentrations, the [Ag+] each salt needs, from the lesson Ksp values.
export function KspSelective({accent}){
  const rows=[['AgI',8.3e-17/0.1,'8.3·10⁻¹⁷'],['AgCl',1.82e-10/0.1,'1.82·10⁻¹⁰']];
  const bw=v=>(Math.log10(v)+16)*26;
  return <Fig viewBox="0 -26 560 282" label="שיקוע חלקי: בתמיסה עם ריכוזים שווים של יודיד וכלוריד, AgI משקע כבר ב-8.3 כפול 10 בחזקת מינוס 16 מולר כסף, ו-AgCl רק ב-1.82 כפול 10 בחזקת מינוס 9, כלומר פי 2 מיליון יותר, ולכן היודיד משקע ראשון">
    <T x={280} y={8} size={13} fill={C.ink}>מי משקע ראשון עם הכסף</T>
    <T x={280} y={32} ltr size={11} fill={C.mut}>[I⁻] = [Cl⁻] = 0.1 M</T>
    <T x={280} y={50} size={10} fill={C.dim}>אורך הפס בקנה מידה לוגריתמי</T>
    {rows.map(([n,need,ks],i)=>{const base=140+i*80;return <g key={i}>
      <T x={520} y={base-34} anchor="end" ltr size={13} fill={C.ink}>{n}</T>
      <T x={520} y={base-18} anchor="end" ltr size={10} fill={C.mut}>Ksp = {ks}</T>
      <rect x={110} y={base-bw(need)} width={300-bw(need)*0+bw(need)-110+bw(need)*0} height={0} fill="none"/>
      <rect x={110} y={base-16} width={bw(need)} height={16} fill={accent||BLUE} rx={4}/>
      <T x={110+bw(need)+8} y={base-3} anchor="start" ltr size={10} fill={C.ink}>{fmtSci(need)} M</T>
      <L x1={110} y1={base+8} x2={430} y2={base+8} stroke={C.line}/>
    </g>})}
    <T x={280} y={252} size={11} fill={C.mut}>הסף מחושב מ-Ksp חלקי ריכוז האניון, והיודיד משקע ראשון</T>
  </Fig>;
}

function kspToolFrame(t,{accent,params}){
  const form=Math.round(params.form),Ksp=Math.pow(10,params.logk),c=Math.pow(10,params.logc);
  const S=form===0?kspSCommonAB(Ksp,c):kspS(form,Ksp);
  const names=['AB','AB₂ / A₂B','A₂B₃'];
  const expr=['Ksp = S(S + c)','Ksp = 4S³','Ksp = 108S⁵'];
  const pure=kspS(form,Ksp);
  const p=seg(t,0.1,0.85);
  const w=lerp(0,Math.min(100,100*S/pure),p)*3.6;
  return <>
    <T x={280} y={16} ltr size={14} fill={C.ink}>{names[form]} ,  {expr[form]}</T>
    <T x={280} y={40} ltr size={12} fill={C.mut}>Ksp = {fmtSci(Ksp)}{form===0?' ,  c = '+fmtSci(c)+' M':''}</T>
    <rect x={100} y={64} width={360} height={26} fill={C.dim} opacity={0.35} rx={5}/>
    <rect x={100} y={64} width={Math.max(w,1.5)} height={26} fill={form===0&&c>1e-6?GREEN:(accent||BLUE)} opacity={0.9} rx={5}/>
    <T x={280} y={108} size={12} fill={C.ink}>הפס מראה את המסיסות ביחס למים טהורים</T>
    <T x={280} y={150} ltr size={16} fill={accent||C.warn}>S = {fmtSci(S)} M</T>
    {form===0&&c>1e-6&&<T x={280} y={176} ltr size={12} fill={C.mut}>pure water: S = {fmtSci(pure)} M</T>}
    <T x={280} y={206} size={13} fill={C.ink}>{form===0&&c>1e-6?'היון המשותף הקטין את המסיסות':'זו המסיסות המולרית של המלח'}</T>
    <T x={280} y={232} size={11} fill={C.mut}>בוחרים סוג מלח ו-Ksp ורואים את המסיסות</T>
  </>;
}
export const kspToolSpec={
  id:'ksp-tool',duration:6,viewBox:'0 -26 560 268',
  label:o=>`מחשבון מסיסות. סוג מלח ${Math.round(o.form)}, Ksp 10 בחזקת ${o.logk}. הכלי מחשב את המסיסות המולרית, ולמלח AB גם עם יון משותף`,
  stages:[{at:0,label:'1. סוג המלח ו-Ksp'},{at:0.1,label:'2. הפתרון של S'},{at:0.85,label:'3. המסיסות'}],
  params:[
    {id:'form',label:'0 מלח AB, 1 מלח AB₂ או A₂B, 2 מלח A₂B₃',min:0,max:2,step:1,value:0},
    {id:'logk',label:'log₁₀ של Ksp',min:-12,max:-4,step:0.01,value:-9.74},
    {id:'logc',label:'log₁₀ של ריכוז היון המשותף, למלח AB בלבד',min:-8,max:-0.5,step:0.1,value:-8}
  ],
  frame:(t,o)=>kspToolFrame(t,o)
};
export const KspTool=({accent})=><AnimatedFigure spec={kspToolSpec} accent={accent}/>;

export const gc2E7Figures={
  'ksp-s-forms':KspSForms,'ksp-q-gauge':KspQGauge,'ksp-common-ion':KspCommonIon,
  'ksp-rules-grid':KspRulesGrid,'ksp-selective':KspSelective,'ksp-tool':KspTool
};
export const gc2E7Schematic=new Set(['ksp-q-gauge']);
