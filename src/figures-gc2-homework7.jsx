import React from 'react';
import {bidiElement} from './bidi-react.js';
import {Fig,T,L,Arrow,C} from './figures-core.jsx';
import {Formula} from './Formula.js';
import contexts from './recitation-formula-contexts.json';
const BLUE='#79c9ff',RED='#fa9a91',GREEN='#8ce0b0';
const root=(k,c)=>2*k*c/(k+Math.sqrt(k*k+4*k*c));
const root2=(k,c)=>2*k*c/(k+c+Math.sqrt((k+c)**2+4*k*c));
function SaltPH(){
 const rows=[['CH₃COONa',14+Math.log10(root(1e-14/1.75e-5,.2)),BLUE],['KCN',14+Math.log10(root(1e-14/2.1e-9,.2)),BLUE],['NH₄Cl',-Math.log10(root(1e-14/1.76e-5,.2)),RED],['KBr',7,GREEN]];
 const X=p=>140+p/14*260;
 return <Fig viewBox="0 0 480 330" label="ארבעה מלחים בריכוז0.20 M: נתרן אצטט pH9.03, אשלגן ציאניד10.99, אמוניום כלוריד4.97, אשלגן ברומי7.00. קו אנכי מסמן ניטרליות ב־pH7.">
  <T x={240} y={28} size={22}>אותו ריכוז, תגובה שונה עם מים</T>
  <L x1={X(7)} y1={54} x2={X(7)} y2={270} stroke={GREEN} dash="5 4"/>
  {rows.map(([name,p,col],i)=><g key={name}><T x={126} y={81+i*54} size={20} ltr anchor="end">{name}</T><L x1={140} y1={75+i*54} x2={400} y2={75+i*54} stroke={C.dim}/><circle cx={X(p)} cy={75+i*54} r={7} fill={col}/><T x={X(p)} y={62+i*54} size={19} ltr fill={col}>{p.toFixed(2)}</T></g>)}
  {[0,7,14].map(n=><T key={n} x={X(n)} y={294} size={20} ltr>{n}</T>)}<T x={240} y={321} size={20} ltr>pH · 25 °C</T>
 </Fig>;
}
function TargetVolume(){return <Fig viewBox="0 0 400 375" label="חישוב נפח התמיסה: 36.9 גרם נתרן אצטט, מסה מולרית82 גרם למול, כמות0.450 מול, ריכוז מטרה0.175 M, נפח תמיסה2.57 ליטר. זהו נפח התמיסה ולא מדידה מדויקת של נפח המים.">
 <T x={200} y={27} size={22}>ממסה לנפח תמיסה</T>
 {['36.9 g ÷ 82 g/mol','n = 0.450 mol','pH = 9.0 ⇒ C ≈ 0.175 M','V = n/C ≈ 2.57 L'].map((s,i)=><g key={s}><rect x={34} y={44+i*68} width={332} height={48} rx={8} fill={C.soft} stroke={i===3?GREEN:BLUE}/><T x={200} y={75+i*68} size={21} ltr>{s}</T>{i<3&&<Arrow x1={200} y1={93+i*68} x2={200} y2={110+i*68}/>}</g>)}
 <T x={200} y={344} size={20}>משלימים לנפח הסופי לאחר ההמסה</T>
 </Fig>}
function FormicNeutralization(){return <Fig viewBox="0 0 480 290" label="לפני סתירה: חומצה פורמית0.050 M נותנת pH2.54. לאחר ערבוב מולים שווים של חומצה ונתרן הידרוקסיד, התמיסה מכילה פורמאט0.050 M ו־pH8.22. יון הפורמאט עובר הידרוליזה.">
 <T x={240} y={28} size={22}>סתירה מלאה יוצרת מלח בסיסי</T>
 {[{x:120,name:'HCOOH',p:'pH ≈ 2.54',col:RED},{x:360,name:'HCOO⁻',p:'pH ≈ 8.22',col:BLUE}].map(d=><g key={d.x}><rect x={d.x-92} y={65} width={184} height={130} rx={10} fill={C.soft} stroke={d.col}/><T x={d.x} y={99} size={24} ltr fill={d.col}>{d.name}</T><T x={d.x} y={137} size={20} ltr>0.050 M</T><T x={d.x} y={175} size={23} ltr>{d.p}</T></g>)}
 <Arrow x1={216} y1={127} x2={264} y2={127}/><T x={240} y={235} size={20}>בתמיסה השנייה הפורמאט מגיב עם המים</T><T x={240} y={269} size={19} ltr>HCOO⁻ + H₂O ⇌ HCOOH + OH⁻</T>
 </Fig>}
function SulfuricBalance(){
 const y=root2(.011,.02),vals=[['H₃O⁺',.02+y,RED],['HSO₄⁻',.02-y,BLUE],['SO₄²⁻',y,GREEN]];
 return <Fig viewBox="0 0 480 330" label="ריכוזים בצעד השני של חומצה גופרתית: הידרוניום0.02595 M, ביסולפט0.01405 M, סולפט0.005953 M. גובה העמודות הוא ריכוז ליניארי, לא מטען.">
  <T x={240} y={28} size={22}>תוספת הידרוניום בצעד השני</T>
  <L x1={55} y1={235} x2={435} y2={235}/>
  {vals.map(([name,n,col],i)=><g key={name}><rect x={82+i*138} y={235-n/.03*150} width={58} height={n/.03*150} fill={col}/><T x={111+i*138} y={220-n/.03*150} size={19} ltr>{n.toFixed(n<.01?6:5)}</T><T x={111+i*138} y={265} size={22} ltr>{name}</T></g>)}
  <T x={240} y={302} size={19} ltr>[H₃O⁺] = [HSO₄⁻] + 2[SO₄²⁻]</T><T x={55} y={64} size={19} ltr anchor="start">M</T>
 </Fig>;
}
function PhosphateOrders(){
 const h=root(.00752,.15),rows=[['H₃PO₄',.15-h],['H₂PO₄⁻',h],['HPO₄²⁻',6.23e-8],['PO₄³⁻',2.20e-13*6.23e-8/h]],X=n=>160+(Math.log10(n)+20)/20*250;
 return <Fig viewBox="0 0 480 340" label="סולם לוגריתמי של ריכוזי הזרחה במול לליטר: H3PO4 כ־0.120, H2PO4 מינוס כ־0.0300, HPO4 דו־מינוס6.23 כפול10 בחזקת מינוס8, ו־PO4 תלת־מינוס4.56 כפול10 בחזקת מינוס19.">
  <T x={240} y={28} size={22}>ריכוזים על סולם לוגריתמי</T>
  {[-20,-10,0].map(e=><g key={e}><L x1={160+(e+20)/20*250} y1={54} x2={160+(e+20)/20*250} y2={266} stroke={C.dim}/><T x={160+(e+20)/20*250} y={294} size={19} ltr>{e===0?'1':'10^'+e}</T></g>)}
  {rows.map(([name,n],i)=><g key={name}><T x={140} y={82+i*53} size={21} ltr anchor="end">{name}</T><circle cx={X(n)} cy={76+i*53} r={7} fill={[BLUE,GREEN,RED,'#e4cc7e'][i]}/></g>)}
  <T x={240} y={326} size={20} ltr>concentration (mol/L)</T>
 </Fig>;
}
function OxalicSteps(){return <Fig viewBox="0 0 480 330" label="שני שיווי משקל של חומצה אוקסאלית עם אותו ריכוז הידרוניום:0.2138 M. הקבוע הראשון כ־0.055 והקבוע השני כ־0.000053; האוקסלאט שנוצר בצעד השני קטן בהרבה מההידרוניום.">
 <T x={240} y={28} size={22}>אותו הידרוניום בשני הצעדים</T>
 <rect x={42} y={54} width={396} height={60} rx={8} fill={C.soft} stroke={RED}/><T x={240} y={91} size={23} ltr>[H₃O⁺] ≈ 0.2138 M</T>
 <T x={240} y={157} size={22} ltr>H₂C₂O₄ ⇌ H⁺ + HC₂O₄⁻</T><T x={240} y={191} size={22} ltr fill={BLUE}>Kₐ₁ ≈ 5.5×10⁻²</T>
 <T x={240} y={246} size={22} ltr>HC₂O₄⁻ ⇌ H⁺ + C₂O₄²⁻</T><T x={240} y={280} size={22} ltr fill={GREEN}>Kₐ₂ ≈ 5.3×10⁻⁵</T>
 <T x={240} y={315} size={18}>הסימון H⁺ הוא קיצור להידרוניום במים</T>
 </Fig>}
const expressionVolume='C = x + x[OH⁻]/K_b ≈ 0.1749925 M';
const expressionSulfuric='Kₐ₂ = (0.020+x)x/(0.020−x) = 1.1×10⁻²';
const expressionPhosphate='[PO₄³⁻] = Kₐ₃[HPO₄²⁻]/[H₃O⁺] ≈ 4.56×10⁻¹⁹ M';
const expressionOxalic='Kₐ₁ ≈ h²/(C₀−h) ≈ (0.213796)²/(1.05−0.213796) ≈ 5.47×10⁻²';
const withLegend=(Component,expr)=>function ReviewedDiagram(){return <><Component/><Formula text={expr} context={contexts[expr]}/></>};
export const gc2Homework7Figures={
 'gc2-hw7-salt-ph':SaltPH,
 'gc2-hw7-target-volume':withLegend(TargetVolume,expressionVolume),
 'gc2-hw7-formic-neutralization':FormicNeutralization,
 'gc2-hw7-sulfuric-balance':withLegend(SulfuricBalance,expressionSulfuric),
 'gc2-hw7-phosphate-orders':withLegend(PhosphateOrders,expressionPhosphate),
 'gc2-hw7-oxalic-steps':withLegend(OxalicSteps,expressionOxalic),
};
