import {bidiElement} from './bidi-react.js';
import React from 'react';
import {C,T,L,Arrow,Dot,Fig,Curve} from './figures-core.jsx';
import {AnimatedFigure,seg,lerp} from './anim-core.jsx';
// General Chemistry II visuals for pH, weak acids, polyprotic acids and buffers. Original drawings; numbers come from
// the lesson's own examples or are computed here from Ka and the concentration.

const GREEN='#4ed97a',BLUE='#8fb5ff';
const SUP={'-':'⁻','0':'⁰','1':'¹','2':'²','3':'³','4':'⁴','5':'⁵','6':'⁶','7':'⁷','8':'⁸','9':'⁹'};
const supE=e=>String(e).split('').map(c=>SUP[c]||c).join('');
export const fmtSci=v=>{if(v>=0.01&&v<999.5)return v.toPrecision(3);let e=Math.floor(Math.log10(v)),m=Math.round(v/Math.pow(10,e)*100)/100;if(m>=10){m=1;e+=1}return m.toFixed(2)+'·10'+supE(e)};

// Weak acid HA, initial c, constant Ka: exact root of x^2 + Ka x - Ka c = 0, and the square-root approximation.
export const weakAcidExact=(Ka,c)=>(-Ka+Math.sqrt(Ka*Ka+4*Ka*c))/2;
export const weakAcidApprox=(Ka,c)=>Math.sqrt(Ka*c);
// With water autoionization: the exact positive root of h^3 + Ka h^2 - (Kw + Ka c) h - Ka Kw = 0 (Newton).
export const weakAcidExactW=(Ka,c,Kw=1e-14)=>{
 let h=Math.max(weakAcidApprox(Ka,c),Math.sqrt(Kw));
 for(let i=0;i<80;i++){
  const f=((h+Ka)*h-(Kw+Ka*c))*h-Ka*Kw,fp=(3*h+2*Ka)*h-(Kw+Ka*c),dh=f/fp;
  h-=dh;if(Math.abs(dh)<1e-15*Math.max(h,1e-7))break;
 }
 return h;
};

// Hydronium includes water; the fraction of acid that ionized does not. Ka/(Ka+h)
// is equivalent to (h-Kw/h)/c here, without nearly equal numbers subtracted.
export function weakAcidReadout(Ka,c,Kw=1e-14){
 const h=weakAcidExactW(Ka,c,Kw),approx=weakAcidApprox(Ka,c);
 const acidPercent=100*Ka/(Ka+h),waterPercent=100*Kw/(h*h);
 return {h,approx,pH:-Math.log10(h),acidPercent,waterPercent,approxError:100*Math.abs(approx-h)/h,
  waterMatters:waterPercent>1,largeDepletion:acidPercent>5};
}
export const formatIonizedPercent=v=>v===0?'0':v<1e-6?fmtSci(v):v<0.01?v.toPrecision(3):v.toFixed(v<10?2:1);
const phReadout=({pka,logc})=>weakAcidReadout(Math.pow(10,-pka),Math.pow(10,logc));
function phCalcFrame(t,{accent,params}){
  const Ka=Math.pow(10,-params.pka),c=Math.pow(10,params.logc);
  const d=phReadout(params),p=seg(t,0.1,0.8);
  const w=lerp(0,d.acidPercent,p)*3.6;
  return <>
    <T x={280} y={16} ltr size={15} fill={C.ink}>HA + H₂O ⇌ H₃O⁺ + A⁻</T>
    <T x={280} y={40} ltr size={14} fill={C.mut}>Ka = {fmtSci(Ka)} , c = {fmtSci(c)} M</T>
    <rect x={100} y={60} width={360} height={26} fill={C.dim} opacity={0.35} rx={5}/>
    <rect x={100} y={60} width={w} height={26} fill={d.largeDepletion?C.warn:GREEN} opacity={0.9} rx={5}/>
    <T x={280} y={106} size={17} fill={C.ink}>אחוז החומצה שעברה יינון: {`⁦${formatIonizedPercent(d.acidPercent)}%⁩`}</T>
    <T x={280} y={142} ltr size={18} fill={accent||C.warn}>pH = {d.pH.toFixed(2)}</T>
    <T x={280} y={169} ltr size={15} fill={C.ink}>[H₃O⁺] = {fmtSci(d.h)} M</T>
    <T x={280} y={193} ltr size={14} fill={C.mut}>√(Ka·c) = {fmtSci(d.approx)} M ({d.approxError.toFixed(1)}%)</T>
    <T x={280} y={213} size={13} fill={C.mut}>בסוגריים: הפער היחסי מריכוז ההידרוניום הכולל</T>
    <T x={280} y={240} size={15} fill={d.waterMatters?C.warn:C.mut}>{d.waterMatters?'מים: ריכוז ההידרוקסיד עולה על 1% מריכוז ההידרוניום':'מים: ריכוז ההידרוקסיד אינו עולה על 1% מריכוז ההידרוניום'}</T>
    <T x={280} y={265} size={15} fill={d.largeDepletion?C.warn:C.mut}>{d.largeDepletion?'יינון: מעל 5%, לא מזניחים את הירידה בריכוז החומצה':'יינון: עד 5%, הירידה בריכוז קטנה לפי כלל האצבע'}</T>
    <T x={280} y={292} size={13} fill={d.waterMatters||d.largeDepletion?C.warn:GREEN}>{d.waterMatters?'כוללים את היינון העצמי של המים':d.largeDepletion?'אם אפשר להזניח את היינון העצמי של המים, פותרים משוואה ריבועית':'שתי הבדיקות עברו: אפשר לשקול את קירוב השורש'}</T>
  </>;
}
export const phCalcSpec={
  // Leave room above the readout for the figure zoom button at phone widths.
  id:'ph-weak-acid-tool',mode:'timeline',duration:6,viewBox:'0 -96 560 408',
  label:o=>{const d=phReadout(o);return `מחשבון pH לחומצה חלשה. pKa ${o.pka}, ריכוז החומצה: 10 בחזקת ${o.logc} מולר. אחוז החומצה שעברה יינון: ${formatIonizedPercent(d.acidPercent)}%. pH: ${d.pH.toFixed(2)}. ריכוז ההידרוניום הכולל: ${fmtSci(d.h)} מולר. קירוב השורש: ${fmtSci(d.approx)} מולר, פער יחסי ${d.approxError.toFixed(1)}% ביחס לריכוז ההידרוניום הכולל. ${d.waterMatters?'יש להביא בחשבון את היינון העצמי של המים: ריכוז ההידרוקסיד עולה על 1% מריכוז ההידרוניום.':'ריכוז ההידרוקסיד אינו עולה על 1% מריכוז ההידרוניום.'} ${d.largeDepletion?'יותר מ־5% מהחומצה עברו יינון, ולכן לא מזניחים את הירידה בריכוז החומצה.':'עד 5% מהחומצה עברו יינון, ולכן הירידה בריכוז החומצה קטנה לפי כלל האצבע.'}`},
  stages:[{at:0,label:'1. קבוע היינון וריכוז החומצה'},{at:0.1,label:'2. אחוז החומצה שעברה יינון'},{at:0.8,label:'3. חישוב pH ובדיקת שני הקירובים'}],
  params:[
    {id:'pka',label:'pKa',min:1,max:12,step:0.01,value:4.74},
    {id:'logc',label:'log₁₀ של הריכוז c',min:-5,max:0.5,step:0.05,value:-1}
  ],
  frame:(t,o)=>phCalcFrame(t,o)
};
export const PhWeakAcidTool=({accent})=><AnimatedFigure spec={phCalcSpec} accent={accent}/>;

export const gc2E45Figures={'ph-weak-acid-tool':PhWeakAcidTool};
export const gc2E45Schematic=new Set([]);

// pH and pOH scales at 25C with everyday examples from the lesson; the two scales sum to 14.
export function PhScale({accent}){
  const x0=55,per=32,x=p=>x0+p*per;
  const col=p=>p<6?C.warn:p>8?BLUE:GREEN;
  const ex=[[0,'HCl 1 M'],[2,'מיץ קיבה'],[7,'מים טהורים'],[11.3,'אמוניה'],[14,'NaOH 1 M']];
  return <Fig viewBox="0 -26 560 242" label="סולם pH מ-0 עד 14 ב-25 מעלות: מתחת ל-7 חומצי, 7 נייטרלי, מעל 7 בסיסי. pOH יורד ככל ש-pH עולה, והסכום שלהם תמיד 14">
    <T x={330} y={8} size={13} fill={C.ink}>סולמות</T>
    <T x={208} y={8} ltr size={13} fill={C.ink}>pH, pOH (25 °C)</T>
    {Array.from({length:15},(_,p)=><g key={p}>
      <rect x={x(p)-per/2} y={30} width={per} height={26} fill={col(p)} opacity={p===7?0.95:0.55}/>
      <T x={x(p)} y={47} ltr size={11} fill="#0b1322">{p}</T>
      <rect x={x(p)-per/2} y={64} width={per} height={26} fill={col(14-p)} opacity={p===7?0.95:0.35}/>
      <T x={x(p)} y={81} ltr size={11} fill="#0b1322">{14-p}</T>
    </g>)}
    <T x={28} y={47} anchor="end" ltr size={12} fill={C.ink}>pH</T>
    <T x={28} y={81} anchor="end" ltr size={12} fill={C.ink}>pOH</T>
    {ex.map(([p,n],i)=><g key={i}>
      <L x1={x(p)} y1={100} x2={x(p)} y2={112} stroke={C.mut}/>
      <T x={x(p)} y={126} size={11} fill={C.ink}>{n}</T>
      <T x={x(p)} y={141} ltr size={10} fill={C.mut}>{p}</T>
    </g>)}
    <T x={x(3)} y={176} size={12} fill={C.warn}>חומצי</T>
    <T x={x(7)} y={176} size={12} fill={GREEN}>נייטרלי</T>
    <T x={x(11.5)} y={176} size={12} fill={BLUE}>בסיסי</T>
    <T x={352} y={204} size={11} fill={C.mut}>בכל תמיסה מימית מתקיים</T>
    <T x={188} y={204} ltr size={11} fill={C.mut}>pH + pOH = 14 (25 °C)</T>
  </Fig>;
}

// Adding acid raises H3O+ and lowers OH- so the product stays 10^-14 (computed).
export function KwSeesaw({accent}){
  const rows=[['תמיסה נייטרלית',1e-7],['אחרי הוספת חומצה',1e-3]];
  const bh=v=>(Math.log10(v)+14)*7;
  return <Fig viewBox="0 -26 560 312" label="כשמוסיפים חומצה ריכוז H3O+ עולה מ-10^-7 ל-10^-3 וריכוז OH- יורד ל-10^-11, כך שהמכפלה נשארת 10^-14">
    <T x={280} y={8} size={13} fill={C.ink}>קבוע Kw: הצדדים מתאזנים</T>
    {rows.map(([name,h],i)=>{const base=150+i*112;return <g key={i}>
      <T x={530} y={base-30} anchor="end" size={13} fill={C.ink}>{name}</T>
      <rect x={110} y={base-bh(h)} width={54} height={bh(h)} fill={accent||BLUE} rx={4}/>
      <T x={137} y={base-bh(h)-8} ltr size={11} fill={C.ink}>[H₃O⁺] {fmtSci(h)}</T>
      <rect x={220} y={base-bh(1e-14/h)} width={54} height={bh(1e-14/h)} fill={GREEN} opacity={0.9} rx={4}/>
      <T x={247} y={base-bh(1e-14/h)-8} ltr size={11} fill={C.ink}>[OH⁻] {fmtSci(1e-14/h)}</T>
      <L x1={90} y1={base} x2={300} y2={base} stroke={C.line}/>
      <T x={360} y={base-6} ltr size={12} fill={C.mut}>[H₃O⁺]·[OH⁻] = 10⁻¹⁴</T>
    </g>})}
    <T x={280} y={280} size={11} fill={C.mut}>גובה העמודה לפי סדר גודל (סולם לוגריתמי)</T>
  </Fig>;
}

// Butyric acid 0.250 M with pH 2.72 (lesson example): x from pH, Ka computed; concentrations on a log scale.
export function WeakIceLog({accent}){
  const x=Math.pow(10,-2.72),c=0.250,Ka=x*x/(c-x);
  const rows=[[c,'ריכוז התחלתי c'],[c-x,'חומצה בשיווי משקל'],[x,'x = [H₃O⁺]']];
  const y0=44,per=44,bw=v=>{const L=Math.log10(v);return Math.max(3,(L+3.7)*30)};
  return <Fig viewBox="0 -26 560 240" label="טבלת ICE לחומצה בוטירית 0.250 מולר עם pH 2.72: x הוא 0.0019 מולר, קטן בהרבה מ-c, ולכן Ka הוא 1.5 כפול 10 בחזקת מינוס 5. הציר לוגריתמי">
    <T x={245} y={8} ltr size={13} fill={C.ink}>0.250 M CH₃CH₂CH₂COOH , pH = 2.72</T>
    {rows.map(([v,n],i)=><g key={i}>
      <T x={500} y={y0+i*per+24} anchor="end" size={12} fill={C.ink}>{n}</T>
      <rect x={40} y={y0+i*per} width={bw(v)} height={20} fill={i===2?accent||C.warn:BLUE} opacity={0.9} rx={4}/>
      <T x={40+bw(v)+8} y={y0+i*per+15} anchor="start" ltr size={12} fill={C.ink}>{fmtSci(v)} M</T>
    </g>)}
    <T x={280} y={y0+3*per+8} ltr size={12} fill={C.mut}>Ka = x²/(c−x) = {fmtSci(Ka)}</T>
    <T x={280} y={y0+3*per+30} size={11} fill={C.mut}>רוחב העמודה לפי סדר גודל (סולם לוגריתמי); x קטן מ-c בקירוב טוב</T>
  </Fig>;
}

// Percent ionization of acetic acid falls as concentration rises; computed by the quadratic in the model that omits water autoionization.
export function PhPercentIonization({accent}){
  const Ka=1.8e-5,pts=[];
  for(let i=0;i<=40;i++){const L=-4+3*i/40,cc=Math.pow(10,L);const a=(-Ka+Math.sqrt(Ka*Ka+4*Ka*cc))/(2*cc);pts.push([L,100*a])}
  const X=l=>60+(l+4)*130,Y=a=>196-a*1.7;
  const path=pts.map(([l,a],i)=>(i?'L':'M')+X(l).toFixed(1)+' '+Y(a).toFixed(1)).join(' ');
  return <Fig viewBox="0 -26 560 306" label="אחוז היינון של חומצה אצטית יורד ככל שהריכוז עולה: מ-34% בריכוז 10^-4 מולר ל-1.3% בריכוז 0.1 מולר. העקומה מבוססת על פתרון המשוואה הריבועית כשהיינון העצמי של המים זניח. 5% הוא כלל אצבע לקירוב">
    <T x={280} y={8} ltr size={13} fill={C.ink}>CH₃COOH ,  Ka = 1.8·10⁻⁵</T>
    <L x1={60} y1={196} x2={60} y2={26} stroke={C.line}/>
    <L x1={60} y1={196} x2={460} y2={196} stroke={C.line}/>
    {[1,10,25,50,100].map(a=><g key={a}><L x1={55} y1={Y(a)} x2={60} y2={Y(a)} stroke={C.mut}/><T x={50} y={Y(a)+4} anchor="end" ltr size={10} fill={C.mut}>{a}%</T></g>)}
    {[-4,-3,-2,-1].map(l=><g key={l}><L x1={X(l)} y1={196} x2={X(l)} y2={201} stroke={C.mut}/><T x={X(l)} y={214} ltr size={10} fill={C.mut}>10{supE(l)}</T></g>)}
    <T x={260} y={230} ltr size={11} fill={C.mut}>c (M)</T>
    <path d={path} fill="none" stroke={accent||BLUE} strokeWidth={2.5}/>
    <L x1={60} y1={Y(5)} x2={460} y2={Y(5)} stroke={C.warn} dash="4 4"/>
    <T x={455} y={Y(5)-6} anchor="end" size={13} fill={C.warn}>5%: כלל אצבע לקירוב</T>
    <Dot cx={X(-1)} cy={Y(1.34)} r={5} fill={GREEN}/>
    <T x={470} y={210} anchor="start" ltr size={11} fill={C.ink}>0.1 M: 1.3%</T>
    <T x={280} y={272} size={13} fill={C.mut}>פתרון המשוואה הריבועית כשהיינון העצמי של המים זניח</T>
  </Fig>;
}

// Phosphoric acid: the dominant species switches at each pKa (boundaries exact; schematic band).
export function PhPolyproticLadder({accent}){
  const pKas=[2.12,7.21,12.38],names=['H₃PO₄','H₂PO₄⁻','HPO₄²⁻','PO₄³⁻'],cols=[BLUE,GREEN,accent||'#71e4f4',C.warn];
  const x0=60,per=30,x=p=>x0+p*per,bounds=[0,...pKas,14];
  return <Fig viewBox="0 -26 560 232" label="חומצה זרחתית: הצורה הדומיננטית משתנה בכל pKa. מתחת ל-2.12 שולטת H3PO4, בין 2.12 ל-7.21 שולט H2PO4-, בין 7.21 ל-12.38 שולט HPO4²-, ומעל 12.38 שולט PO4³-">
    <T x={280} y={8} size={13} fill={C.ink}>הצורות של חומצה זרחתית</T>
    {[0,1,2,3].map(i=><g key={i}>
      <rect x={x(bounds[i])} y={36} width={x(bounds[i+1])-x(bounds[i])} height={44} fill={cols[i]} opacity={0.6}/>
      <T x={(x(bounds[i])+x(bounds[i+1]))/2} y={62} ltr size={12} fill="#0b1322">{names[i]}</T>
    </g>)}
    {pKas.map((p,i)=><g key={i}>
      <L x1={x(p)} y1={30} x2={x(p)} y2={86} stroke={C.ink} w={1.5}/>
      <T x={x(p)} y={104} ltr size={11} fill={C.ink}>pKa{['₁','₂','₃'][i]} = {p}</T>
      <T x={x(p)} y={120} size={10} fill={C.mut}>הצורות שוות</T>
    </g>)}
    <L x1={x(0)} y1={140} x2={x(14)} y2={140} stroke={C.line}/>
    {[0,2,4,6,8,10,12,14].map(p=><T key={p} x={x(p)} y={156} ltr size={10} fill={C.mut}>{p}</T>)}
    <T x={280} y={156} size={0} fill="none"> </T>
    <T x={280} y={180} size={11} fill={C.mut}>pH</T>
    <T x={280} y={200} size={11} fill={C.mut}>הגבולות מחושבים מערכי ה-pKa של חומרי הנושא ב-25 מעלות</T>
  </Fig>;
}

// Sulfuric acid 0.01 M (lesson exercise): first step complete, second partial with Ka2 = 1.2e-2; pH = 1.84.
export function PhSulfuricTwoStep({accent}){
  const bars=[[0.0145,'H₃O⁺',accent||C.warn],[0.0055,'HSO₄⁻',BLUE],[0.0045,'SO₄²⁻',GREEN]];
  const sc=v=>v*7000;
  return <Fig viewBox="0 -26 560 284" label="חומצה גופרתית 0.01 מולר: השלב הראשון מלא והשני חלקי. בשיווי משקל H3O+ הוא 0.0145 מולר, HSO4- הוא 0.0055 ו-SO4²- הוא 0.0045, ולכן pH שווה 1.84">
    <T x={280} y={8} ltr size={13} fill={C.ink}>0.01 M H₂SO₄</T>
    <T x={140} y={34} ltr size={11} fill={C.ink}>H₂SO₄ + H₂O → H₃O⁺ + HSO₄⁻</T>
    <T x={140} y={52} size={11} fill={GREEN}>שלב 1: פירוק מלא</T>
    <T x={400} y={72} ltr size={11} fill={C.ink}>HSO₄⁻ ⇌ H₃O⁺ + SO₄²⁻</T>
    <T x={400} y={90} ltr size={11} fill={C.mut}>שלב 2: Ka₂ = 1.2·10⁻²</T>
    {bars.map(([v,n,col],i)=><g key={i}>
      <rect x={150+i*120} y={200-sc(v)} width={60} height={sc(v)} fill={col} opacity={0.9} rx={4}/>
      <T x={180+i*120} y={188-sc(v)} ltr size={11} fill={C.ink}>{v}</T>
      <T x={180+i*120} y={216} ltr size={12} fill={C.ink}>[{n}]</T>
    </g>)}
    <L x1={130} y1={200} x2={430} y2={200} stroke={C.line}/>
    <T x={280} y={248} ltr size={13} fill={C.ink}>pH = −log(0.0145) = 1.84</T>
  </Fig>;
}

// Four salt types by the acid and base they come from; the ion that hydrolyzes sets the pH.
export function PhSaltGrid({accent}){
  const cell=(cx,cy,formula,verdict,why,col)=><g>
    <rect x={cx} y={cy} width={200} height={74} fill={col} opacity={0.16} rx={8}/>
    <T x={cx+100} y={cy+24} ltr size={13} fill={C.ink}>{formula}</T>
    <T x={cx+100} y={cy+44} size={12} fill={C.ink}>{verdict}</T>
    <T x={cx+100} y={cy+62} size={10} fill={C.mut}>{why}</T>
  </g>;
  return <Fig viewBox="0 -26 560 280" label="ארבעה סוגי מלחים: NaCl נייטרלי, NH4Cl חומצי בגלל הידרוליזה של יון האמוניום, CH3COONa בסיסי בגלל הידרוליזה של האצטט, ומלח של שניהם חלשים תלוי ב-Ka מול Kb">
    <T x={280} y={8} size={13} fill={C.ink}>ארבעה סוגי מלחים</T>
    <T x={180} y={28} size={11} fill={C.mut}>חומצה חזקה</T>
    <T x={390} y={28} size={11} fill={C.mut}>חומצה חלשה</T>
    <T x={40} y={80} size={11} fill={C.mut}>בסיס חזק</T>
    <T x={40} y={180} size={11} fill={C.mut}>בסיס חלש</T>
    {cell(80,40,'NaCl','נייטרלי, pH = 7','אף יון אינו מגיב עם מים',GREEN)}
    {cell(290,40,'CH₃COONa','בסיסי, pH > 7','האצטט עובר הידרוליזה',BLUE)}
    {cell(80,140,'NH₄Cl','חומצי, pH < 7','האמוניום עובר הידרוליזה',C.warn)}
    {cell(290,140,'NH₄CH₃COO','תלוי ב-Ka מול Kb','שני היונים מגיבים עם מים',C.mut)}
    <T x={280} y={248} size={11} fill={C.mut}>הכיוון נקבע לפי היון שמגיב עם מים, לא לפי היון הנגדי</T>
  </Fig>;
}

// Rainwater pH: clean rain is 5.6 from dissolved CO2; acid rain is lower (lesson range markers).
export function PhAcidRain({accent}){
  const x0=60,per=68,x=p=>x0+(p-4)*per;
  return <Fig viewBox="0 -26 560 230" label="סולם pH מ-4 עד 7: מים טהורים 7, מי גשם נקיים 5.6 בגלל CO2 מומס, וגשם חומצי נמוך מ-5.6">
    <T x={280} y={8} size={13} fill={C.ink}>חומציות של מי גשם</T>
    <rect x={x(4)} y={40} width={x(5.6)-x(4)} height={30} fill={C.warn} opacity={0.5}/>
    <rect x={x(5.6)} y={40} width={x(7)-x(5.6)} height={30} fill={GREEN} opacity={0.35}/>
    {[4,5,6,7].map(p=><g key={p}><L x1={x(p)} y1={70} x2={x(p)} y2={76} stroke={C.mut}/><T x={x(p)} y={90} ltr size={11} fill={C.mut}>{p}</T></g>)}
    <Dot cx={x(7)} cy={55} r={6} fill={GREEN}/>
    <T x={x(7)} y={112} size={12} fill={C.ink}>מים טהורים 7.0</T>
    <Dot cx={x(5.6)} cy={55} r={6} fill={accent||BLUE}/>
    <T x={x(5.6)} y={130} size={12} fill={C.ink}>גשם נקי 5.6</T>
    <T x={x(4.6)} y={112} size={12} fill={C.warn}>גשם חומצי: מתחת ל-5.6</T>
    <T x={280} y={170} ltr size={12} fill={C.mut}>CO₂ + H₂O ⇌ H₂CO₃ ⇌ H₃O⁺ + HCO₃⁻</T>
    <T x={280} y={196} size={11} fill={C.mut}>מי גשם חומציים מעט באופן טבעי כי לפני הגשם CO₂ נמס במים</T>
  </Fig>;
}

Object.assign(gc2E45Figures,{
  'ph-scale':PhScale,'ph-kw-seesaw':KwSeesaw,'ph-weak-ice-log':WeakIceLog,'ph-percent-ionization':PhPercentIonization,
  'ph-polyprotic-ladder':PhPolyproticLadder,'ph-h2so4-two-step':PhSulfuricTwoStep,'ph-salt-grid':PhSaltGrid,'ph-acid-rain':PhAcidRain
});

// Buffers and the common ion effect. Curves and bars are computed from Ka and the stated amounts; the action diagram is schematic.
export const hhPh=(pKa,r)=>pKa+Math.log10(r);
export const bufferRatioAfter=(r0,pct)=>{
  const f=Math.abs(pct)/100;
  return pct>=0?(r0+f)/(1-f):r0*(1-f)/(1+f*r0);
};

// 0.100 M acetic acid alone vs with 0.100 M of its salt: exact roots from Ka = 1.8e-5.
export function BufferCommonIon({accent}){
  const Ka=1.8e-5,c=0.100;
  const xa=weakAcidExact(Ka,c),xs=Ka;
  const bh=v=>(Math.log10(v)+6)*34;
  const rows=[['חומצה אצטית 0.100 M לבדה',xa],['עם 0.100 M מלח שלה',xs]];
  return <Fig viewBox="0 -26 560 288" label="אפקט היון המשותף: ריכוז H3O+ יורד מ-1.3 כפול 10 בחזקת מינוס 3 ל-1.8 כפול 10 בחזקת מינוס 5, וה-pH עולה מ-2.88 ל-4.74">
    <T x={280} y={8} size={13} fill={C.ink}>אפקט היון המשותף מדכא את ההתפרקות</T>
    {rows.map(([name,v],i)=>{const base=140+i*90;return <g key={i}>
      <T x={530} y={base-26} anchor="end" size={13} fill={C.ink}>{name}</T>
      <rect x={120} y={base-bh(v)} width={54} height={bh(v)} fill={accent||BLUE} rx={4}/>
      <T x={147} y={base-bh(v)-8} ltr size={11} fill={C.ink}>[H₃O⁺] = {fmtSci(v)} M</T>
      <L x1={100} y1={base} x2={330} y2={base} stroke={C.line}/>
      <T x={350} y={base-6} ltr size={12} fill={C.mut}>pH = {(-Math.log10(v)).toFixed(2)}</T>
    </g>})}
    <T x={280} y={258} size={11} fill={C.mut}>גובה העמודה לפי סדר גודל, והמלח מעלה את ה-pH כמעט שתי יחידות</T>
  </Fig>;
}

// Schematic: a strong acid is consumed by A- and a strong base by HA, so the ratio barely moves (10:10 to 11:9).
export function BufferAction({accent}){
  const panels=[['בופר במנוחה',10,10,''],['נוספה חומצה חזקה',11,9,'H⁺ + A⁻ → HA'],['נוסף בסיס חזק',9,11,'OH⁻ + HA → A⁻']];
  return <Fig viewBox="0 -26 560 292" label="תרשים סכמטי של פעולת הבופר: חומצה חזקה הופכת A מינוס ל-HA ובסיס חזק הופך HA ל-A מינוס, והיחס זז מ-10:10 ל-11:9 בלבד, לכן ה-pH כמעט נשמר">
    <T x={280} y={8} size={13} fill={C.ink}>איך הבופר סופג חומצה ובסיס</T>
    {panels.map(([name,nHA,nA,rxn],i)=>{const x=380-i*170;return <g key={i}>
      <T x={x+70} y={58} size={12} fill={C.ink}>{name}</T>
      <rect x={x} y={68} width={140} height={104} fill={C.faint} rx={8}/>
      {Array.from({length:nHA},(_,k)=><Dot key={'h'+k} cx={x+35} cy={80+k*8.7} r={4.5} fill={accent||BLUE}/>)}
      {Array.from({length:nA},(_,k)=><Dot key={'a'+k} cx={x+105} cy={80+k*8.7} r={4.5} fill={C.warn}/>)}
      <T x={x+70} y={190} ltr size={11} fill={C.mut}>{nHA}:{nA}</T>
      {rxn&&<T x={x+70} y={208} ltr size={11} fill={C.mut}>{rxn}</T>}
    </g>})}
    <Dot cx={212} cy={228} r={6} fill={accent||BLUE}/><T x={228} y={232} ltr size={11} fill={C.ink}>HA</T>
    <Dot cx={264} cy={228} r={6} fill={C.warn}/><T x={280} y={232} ltr size={11} fill={C.ink}>A⁻</T>
    <T x={280} y={258} size={11} fill={C.mut}>היחס בין הרכיבים כמעט אינו משתנה ולכן גם ה-pH נשמר</T>
  </Fig>;
}

// pH = pKa + log(r) for r from 0.1 to 10; the band is the buffer range pKa +/- 1.
export function BufferHhCurve({accent}){
  const pKa=4.74,x0=90,x1=490,y0=40,y1=220;
  const X=lr=>x0+(lr+1.2)/2.4*(x1-x0),Y=p=>y0+(pKa+1.6-p)/3.2*(y1-y0);
  let d='';for(let lr=-1.2;lr<=1.2001;lr+=0.05)d+=(d?'L':'M')+X(lr).toFixed(1)+','+Y(pKa+lr).toFixed(1);
  return <Fig viewBox="0 -26 560 300" label="עקומת הנדרסון-האסלבלך: pH שווה pKa ועוד לוג של היחס. בין יחס 0.1 ל-10 ה-pH נמצא בתחום הבופר, וביחס 1 ה-pH שווה ל-pKa">
    <T x={280} y={8} size={13} fill={C.ink}>עקומת היחס של הנדרסון-האסלבלך</T>
    <rect x={X(-1)} y={Y(pKa+1)} width={X(1)-X(-1)} height={Y(pKa-1)-Y(pKa+1)} fill={accent||BLUE} opacity={0.15}/>
    <L x1={x0} y1={y1} x2={x1} y2={y1} stroke={C.line}/><L x1={x0} y1={y0} x2={x0} y2={y1} stroke={C.line}/>
    {[pKa-1,pKa,pKa+1].map((p,i)=><g key={i}>
      <L x1={x0-5} y1={Y(p)} x2={x0} y2={Y(p)} stroke={C.line}/>
      <T x={x0-10} y={Y(p)+4} anchor="end" ltr size={10} fill={C.mut}>{'pKa'+(i===0?'−1':i===2?'+1':'')}</T>
    </g>)}
    {[[-1,'0.1'],[0,'1'],[1,'10']].map(([lr,s],i)=><g key={i}>
      <L x1={X(lr)} y1={y1} x2={X(lr)} y2={y1+5} stroke={C.line}/>
      <T x={X(lr)} y={y1+18} ltr size={10} fill={C.mut}>{s}</T>
    </g>)}
    <T x={(x0+x1)/2} y={y1+36} ltr size={11} fill={C.mut}>[A⁻]/[HA]</T>
    <T x={x0-32} y={y0-12} ltr size={11} fill={C.mut}>pH</T>
    <Curve d={d} stroke={accent||BLUE} w={2.5}/>
    {[[-1,pKa-1],[0,pKa],[1,pKa+1]].map(([lr,p],i)=><Dot key={i} cx={X(lr)} cy={Y(p)} r={4} fill={C.ink}/>)}
    <T x={(X(-1)+X(1))/2} y={Y(pKa+1)+20} size={12} fill={C.ink}>תחום הבופר</T>
    <T x={280} y={y1+52} size={11} fill={C.mut}>ביחס של 1:1 מתקבל pH = pKa בדיוק</T>
  </Fig>;
}

// pH vs strong base added to one litre of buffer: 50 + 50 mmol vs 5 + 5 mmol, computed from Ka.
export function BufferCapacity({accent}){
  const pKa=4.74;
  const ph=(n,x)=>{
    if(x<n*0.998)return pKa+Math.log10((n+x)/(n-x));
    const ex=(x-n)/1000;if(ex<=0)return 9;
    return 14+Math.log10(ex);
  };
  const X=x=>70+x/70*420,Y=p=>40+(12.9-p)/10.4*200;
  const path=n=>{let d='';for(let x=0;x<=70;x+=0.5)d+=(d?'L':'M')+X(x).toFixed(1)+','+Y(ph(n,x)).toFixed(1);return d};
  return <Fig viewBox="0 -26 560 322" label="קיבולת הבופר: הבופר המרוכז שומר על pH כמעט קבוע עד 50 מילימול של בסיס, והבופר המהול פי 10 קופץ כבר אחרי 5 מילימול">
    <T x={280} y={8} size={13} fill={C.ink}>קיבולת הבופר מול בסיס חזק</T>
    <L x1={70} y1={240} x2={490} y2={240} stroke={C.line}/><L x1={70} y1={40} x2={70} y2={240} stroke={C.line}/>
    {[4,8,12].map(p=><g key={p}>
      <L x1={65} y1={Y(p)} x2={70} y2={Y(p)} stroke={C.line}/>
      <T x={60} y={Y(p)+4} anchor="end" ltr size={10} fill={C.mut}>{p}</T>
    </g>)}
    {[0,10,20,30,40,50,60,70].map(x=><g key={x}>
      <L x1={X(x)} y1={240} x2={X(x)} y2={245} stroke={C.line}/>
      <T x={X(x)} y={257} ltr size={10} fill={C.mut}>{x}</T>
    </g>)}
    <T x={280} y={273} ltr size={11} fill={C.mut}>mmol OH⁻</T>
    <T x={44} y={34} ltr size={11} fill={C.mut}>pH</T>
    <L x1={X(5)} y1={240} x2={X(5)} y2={40} stroke={C.dim} dash="4 4"/>
    <L x1={X(50)} y1={240} x2={X(50)} y2={40} stroke={C.dim} dash="4 4"/>
    <Curve d={path(50)} stroke={accent||BLUE} w={2.5}/>
    <Curve d={path(5)} stroke={C.warn} w={2.5}/>
    <T x={X(30)} y={Y(5.6)} size={12} fill={accent||BLUE}>בופר מרוכז</T>
    <T x={X(12)} y={Y(7.5)} size={12} fill={C.warn}>בופר מהול</T>
    <T x={280} y={292} size={11} fill={C.mut}>הבופר המרוכז מחזיק כמות גדולה יותר לפני הקפיצה</T>
  </Fig>;
}

// Blood bicarbonate buffer: the lesson's numbers pKa1 = 6.36, ratio 11.13, healthy range 7.35-7.45.
export function BufferBlood({accent}){
  const ratio=11.13,pKa=6.36,pH=pKa+Math.log10(ratio);
  const X=p=>60+(p-6)/2*440;
  return <Fig viewBox="0 -26 560 292" label="בופר הביקרבונט בדם: היחס בין ביקרבונט לחומצה פחמנית הוא 11.13, ולכן pH הדם הוא 6.36 ועוד לוג של 11.13, כלומר 7.41 בתוך התחום הבריא">
    <T x={280} y={8} size={13} fill={C.ink}>בופר הביקרבונט בדם</T>
    <T x={280} y={36} ltr size={12} fill={C.mut}>CO₂ + H₂O ⇌ H₂CO₃ ⇌ HCO₃⁻ + H⁺</T>
    <rect x={60} y={60} width={440/12.13} height={30} fill={accent||BLUE} rx={4}/>
    <rect x={60+440/12.13} y={60} width={440-440/12.13} height={30} fill={GREEN} opacity={0.85} rx={4}/>
    <T x={60+440/24.26} y={79} ltr size={10} fill="#0b1322">H₂CO₃</T>
    <T x={300} y={79} ltr size={12} fill="#0b1322">HCO₃⁻</T>
    <T x={280} y={116} ltr size={12} fill={C.ink}>[HCO₃⁻] / [H₂CO₃] = {ratio}</T>
    <T x={280} y={140} size={12} fill={C.mut}>היחס הגבוה שומר על pH יציב של הדם</T>
    <rect x={X(7.35)} y={166} width={X(7.45)-X(7.35)} height={22} fill={GREEN} opacity={0.35}/>
    <L x1={60} y1={188} x2={500} y2={188} stroke={C.line}/>
    {[6,7,8].map(p=><g key={p}>
      <L x1={X(p)} y1={188} x2={X(p)} y2={194} stroke={C.line}/>
      <T x={X(p)} y={208} ltr size={10} fill={C.mut}>{p}</T>
    </g>)}
    <L x1={X(7.4)} y1={160} x2={X(7.4)} y2={194} stroke={C.ink} w={2}/>
    <T x={X(7.4)} y={156} ltr size={11} fill={C.ink}>7.4</T>
    <T x={60} y={230} anchor="start" ltr size={12} fill={C.ink}>pH = {pKa} + log({ratio}) = {pH.toFixed(2)}</T>
    <T x={280} y={262} size={11} fill={C.mut}>אנזימי הדם פועלים בטווח של 6 עד 8 בערך</T>
  </Fig>;
}

function bufferFrame(t,{accent,params}){
  const pKa=params.pka,r0=Math.pow(10,params.logr),f=params.add;
  const r1=bufferRatioAfter(r0,f);
  const pH0=hhPh(pKa,r0),pH1=hhPh(pKa,r1),d=Math.abs(pH1-pH0);
  const g=Math.abs(f)/100;
  const HA1=f>=0?1-g:1+g*r0,A1=f>=0?r0+g:r0*(1-g);
  const mv=Math.max(1,r0,HA1,A1,0.05),bh=v=>v/mv*100;
  const p=seg(t,0.15,0.85);
  const HAt=lerp(1,HA1,p),At=lerp(r0,A1,p),pHt=pH0+(pH1-pH0)*p;
  const bars=[[150,bh(1),'HA'],[230,bh(r0),'A⁻']];
  return <>
    <T x={280} y={16} ltr size={14} fill={C.ink}>pH = pKa + log([A⁻]/[HA])</T>
    <T x={280} y={40} ltr size={12} fill={C.mut}>pKa = {pKa.toFixed(2)} ,  r₀ = {r0.toPrecision(3)}</T>
    {bars.map(([x,h,s],i)=><g key={i}>
      <rect x={x-27} y={190-h} width={54} height={h} fill={i?GREEN:(accent||BLUE)} rx={4}/>
      <T x={x} y={206} ltr size={11} fill={C.mut}>{s}</T>
    </g>)}
    {[[330,bh(HAt),'HA'],[410,bh(At),'A⁻']].map(([x,h,s],i)=><g key={i}>
      <rect x={x-27} y={190-h} width={54} height={h} fill={i?GREEN:(accent||BLUE)} opacity={0.9} rx={4}/>
      <T x={x} y={206} ltr size={11} fill={C.mut}>{s}</T>
    </g>)}
    <L x1={90} y1={190} x2={470} y2={190} stroke={C.line}/>
    <T x={190} y={226} size={12} fill={C.ink}>לפני</T>
    <T x={370} y={226} size={12} fill={C.ink}>אחרי</T>
    <T x={280} y={248} ltr size={15} fill={accent||C.warn}>pH {pH0.toFixed(2)} → {pHt.toFixed(2)}</T>
    <T x={280} y={272} size={13} fill={d<0.3?GREEN:C.warn}>{d<0.3?'הבופר החזיק את ה-pH כמעט בלי שינוי':'שינוי גדול: היחס רחוק מ-1 או התוספת גדולה מדי'}</T>
  </>;
}
export const bufferSpec={
  id:'buffer-tool',mode:'timeline',duration:6,viewBox:'0 -26 560 312',
  label:o=>`מחשבון בופר. pKa ${o.pka}, יחס התחלתי 10 בחזקת ${o.logr}, תוספת ${o.add} אחוז. הכלי מחשב את ה-pH לפני ואחרי הוספת חומצה או בסיס חזק לפי היחס החדש`,
  stages:[{at:0,label:'1. הרכב הבופר ההתחלתי'},{at:0.15,label:'2. הוספת חומצה או בסיס'},{at:0.85,label:'3. ה-pH החדש'}],
  params:[
    {id:'pka',label:'pKa',min:1,max:12,step:0.01,value:4.74},
    {id:'logr',label:'log₁₀ של היחס ההתחלתי',min:-1,max:1,step:0.05,value:0},
    {id:'add',label:'אחוז מהרכיב שמנוטרל: חיובי בסיס חזק, שלילי חומצה חזקה',min:-90,max:90,step:1,value:20}
  ],
  frame:(t,o)=>bufferFrame(t,o)
};
export const BufferTool=({accent})=><AnimatedFigure spec={bufferSpec} accent={accent}/>;

Object.assign(gc2E45Figures,{
  'buffer-common-ion':BufferCommonIon,'buffer-action':BufferAction,'buffer-hh-curve':BufferHhCurve,
  'buffer-capacity':BufferCapacity,'buffer-blood':BufferBlood,'buffer-tool':BufferTool
});
gc2E45Schematic.add('buffer-action');
