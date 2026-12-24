import React from 'react';
import {bidiElement} from './bidi-react.js';
import {Formula} from './Formula.js';
import formulaContexts from './recitation-formula-contexts.json';
import {Fig,T,L,Arrow,C} from './figures-core.jsx';
// Original teaching diagrams. All bars are calculated from the worksheet givens.
const RED='#fa968c',BLUE='#7acbff',GREEN='#8ee2b2';
const fraction=(k,c)=>2*k*c/(k+Math.sqrt(k*k+4*k*c));
function FractionBars({rows,max,label}){
 return <Fig viewBox="0 0 560 270" label={label}>
  <T x={280} y={25} size={15}>אחוז המולקולות שהגיבו עם המים</T>
  {[0,5,10,15].filter(v=>v<=max).map(v=><g key={v}><L x1={150+v/max*320} y1={52} x2={150+v/max*320} y2={218} stroke={C.dim}/><T x={150+v/max*320} y={242} size={12} ltr>{v}%</T></g>)}
  {rows.map(([name,percent],i)=><g key={name}><T x={128} y={79+i*60} ltr size={14} anchor="end">{name}</T><rect x={150} y={60+i*60} width={Math.max(1,percent/max*320)} height={26} fill={[BLUE,GREEN,RED][i]}/><T x={Math.min(490,158+percent/max*320)} y={79+i*60} ltr size={12} anchor="start">{percent.toFixed(percent<.1?4:2)}%</T></g>)}
 </Fig>;
}
function AcidFractions(){return <FractionBars max={15} label="אחוזי יינון בחומצות בריכוז 0.010 M: אצטית 4.10%, HCN כ־0.0458%, פורמית 12.55%. הסרגל ליניארי; העמודה הזעירה של HCN מסומנת ברוחב מינימלי לקריאות." rows={[[ 'CH₃COOH',100*fraction(1.75e-5,.01)/.01],['HCN',100*fraction(2.1e-9,.01)/.01],['HCOOH',100*fraction(1.8e-4,.01)/.01]]}/>}
function BaseFractions(){return <FractionBars max={15} label="שברי פרוטונציה בבסיסים בריכוז 0.025 M: אמוניה כ־2.62%, מתילאמין כ־12.35%, פירידין כ־0.0283%. העמודה הזעירה של פירידין מסומנת ברוחב מינימלי לקריאות." rows={[[ 'NH₃',100*fraction(1.76e-5,.025)/.025],['CH₃NH₂',100*fraction(4.35e-4,.025)/.025],['C₅H₅N',100*fraction(2e-9,.025)/.025]]}/>}
function Neutralization({excess=false}){
 const acid=excess?10**(-2.12)*.025*1000:1,base=excess?10**(-1.35)*.025*1000:1;
 return <Fig viewBox="0 0 560 300" label={excess?'מולים במילימול: 0.1896 הידרוניום מול 1.1167 הידרוקסיד. אחרי סתירה נשארים 0.9271 מילימול הידרוקסיד בנפח 50.00 מ״ל.':'לפני הסתירה יש מילימול הידרוניום ומילימול הידרוקסיד. שניהם נצרכים באותה כמות. אין עודף; מכפלת היונים של המים קובעת pH=7 ב־25 מעלות.'}>
  <T x={280} y={26} size={15}>קודם מולים, אחר כך ריכוז ו־pH</T>
  <T x={140} y={57} size={13}>לפני הסתירה</T><T x={410} y={57} size={13}>לאחר הסתירה</T>
  {[['H₃O⁺',acid,RED],['OH⁻',base,BLUE]].map(([name,n,col],i)=><g key={name}><rect x={60+i*98} y={203-n*100} width={52} height={n*100} fill={col}/><T x={86+i*98} y={226} ltr size={13}>{name}</T><T x={86+i*98} y={247} ltr size={12}>{n.toFixed(4)}</T></g>)}
  <Arrow x1={247} y1={145} x2={309} y2={145} stroke={C.mut}/>
  {excess?<><rect x={379} y={203-(base-acid)*100} width={62} height={(base-acid)*100} fill={BLUE}/><T x={410} y={226} ltr size={13}>OH⁻</T><T x={410} y={247} ltr size={12}>{(base-acid).toFixed(4)}</T></>:<T x={410} y={153} size={14}>אין עודף</T>}
  <T x={280} y={280} ltr size={13}>{excess?'n in mmol; V = 50.00 mL; pH ≈ 12.27':'n in mmol; V = 200 mL; pH = 7.00'}</T>
 </Fig>;
}
function AcidLedger({unknown=false}){
 const c=unknown?.0025:.318,h=10**(unknown?-3.8:-1.56),p=100*h/c;
 return <Fig viewBox="0 0 560 250" label={unknown?'חומצה לא ידועה: 6.34% התייננו, 93.66% נותרו כמולקולות. החומצה חלשה למרות הריכוז הנמוך.':'חומצה פלואוראצטית: 8.66% התייננו. סכום ריכוז החומצה והבסיס הצמוד הוא 0.318 M.'}>
  <T x={280} y={28} size={15}>שימור החומר: חומצה + בסיס צמוד</T>
  <rect x={60} y={66} width={440*(1-p/100)} height={50} fill={BLUE}/><rect x={60+440*(1-p/100)} y={66} width={440*p/100} height={50} fill={RED}/>
  <T x={240} y={98} ltr size={15} fill="#132638">HA: {(100-p).toFixed(2)}%</T>
  <T x={280} y={152} ltr size={14}>A⁻: {p.toFixed(2)}%</T>
  <T x={280} y={182} ltr size={13}>{unknown?'C₀ = 0.0025 M; [A⁻] ≈ 0.00015849 M':'C₀ = 0.318 M; [A⁻] ≈ 0.027542 M'}</T>
  <T x={280} y={218} ltr size={14}>{unknown?'Kₐ ≈ 1.07×10⁻⁵':'Kₐ ≈ 2.61×10⁻³'}</T>
 </Fig>;
}
function AmmoniaDilution(){
 return <Fig viewBox="0 0 560 270" label="שרשרת חישוב: 10 מ״ל תמיסה, מסה 9.2 גרם, אמוניה 1.84 גרם שהם 0.108 מול. לאחר מיהול ל־100 מ״ל הריכוז יורד פי עשרה. pH במודל יורד מ־12.14 ל־11.64.">
  <T x={280} y={26} size={15}>מיהול: כמות האמוניה הכוללת נשמרת</T>
  {[{x:115,v:'10 mL',c:'10.80 M',p:'pH ≈ 12.14'},{x:415,v:'100 mL',c:'1.080 M',p:'pH ≈ 11.64'}].map(d=><g key={d.x}><path d={`M${d.x-52},66 v78 h104 v-78`} fill="none" stroke={BLUE} strokeWidth={2}/><path d={`M${d.x-50},112 h100 v30 h-100 z`} fill={BLUE} opacity={.35}/><T x={d.x} y={92} ltr size={14}>{d.v}</T><T x={d.x} y={170} ltr size={14}>{d.c}</T><T x={d.x} y={197} ltr size={14}>{d.p}</T></g>)}
  <Arrow x1={198} y1={111} x2={331} y2={111} stroke={C.mut}/><T x={265} y={85} size={12}>מוסיפים מים</T>
  <T x={280} y={242} ltr size={14}>n ≈ 0.108 mol; ΔpH ≈ −0.50</T>
 </Fig>;
}
const expressions=Object.keys(formulaContexts);
function IllustratedFormula({children,index}){return <>{children}<Formula text={expressions[index]} context={formulaContexts[expressions[index]]}/></>}
export const gc2Homework6Figures={
 'gc2-hw6-neutralization':()=> <Neutralization/>,
 'gc2-hw6-acid-fractions':()=> <IllustratedFormula index={0}><AcidFractions/></IllustratedFormula>,
 'gc2-hw6-base-fractions':BaseFractions,
 'gc2-hw6-inverse-ka':()=> <IllustratedFormula index={4}><AcidLedger/></IllustratedFormula>,
 'gc2-hw6-unknown-acid':()=> <IllustratedFormula index={1}><AcidLedger unknown/></IllustratedFormula>,
 'gc2-hw6-ammonia-dilution':AmmoniaDilution,
 'gc2-hw6-excess-base':()=> <><IllustratedFormula index={2}><Neutralization excess/></IllustratedFormula><Formula text={expressions[3]} context={formulaContexts[expressions[3]]}/></>,
};
