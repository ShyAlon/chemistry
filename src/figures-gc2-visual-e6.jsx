import {bidiElement} from './bidi-react.js';
import React from 'react';
import {C,T,L,Arrow,Dot,Fig,Curve} from './figures-core.jsx';
import {AnimatedFigure,seg,lerp} from './anim-core.jsx';
// Titration curves and indicators. All curves are computed piecewise from Ka/Kb and the stated amounts;
// the lesson's own tables use the same formulas, so differences beyond a hundredth are rounding.

const KW=1e-14,GREEN='#4ed97a',BLUE='#8fb5ff';
const fmtSci=v=>{if(v>=0.01&&v<1000)return v.toPrecision(3);const e=Math.floor(Math.log10(v)),m=v/Math.pow(10,e);const S={'-':'⁻','0':'⁰','1':'¹','2':'²','3':'³','4':'⁴','5':'⁵','6':'⁶','7':'⁷','8':'⁸','9':'⁹'};return m.toFixed(2)+'·10'+String(e).split('').map(c=>S[c]||c).join('')};

// Strong acid (ca M, va mL) titrated with strong base (cb M), vb mL added.
export const titStrongStrong=(ca,va,cb,vb)=>{
  const na=ca*va,nb=cb*vb,V=va+vb;
  if(nb<na)return -Math.log10((na-nb)/V);
  if(nb>na)return 14+Math.log10((nb-na)/V);
  return 7;
};
// Exact pH of an n-protic weak acid (pKas) at total concentration CA with CB of strong-base cation added:
// charge balance CB + h = Kw/h + CA * (average charge of the acid). The left side minus the right side falls as pH rises,
// so a bisection on pH converges for every input, including water-dominated and excess-base cases.
export const exactTitPh=(Ks,CA,CB)=>{
  const f=pH=>{
    const h=Math.pow(10,-pH);let num=0,den=0,prod=1;
    const n=Ks.length;den=Math.pow(h,n);
    for(let i=1;i<=n;i++){prod*=Ks[i-1];const term=prod*Math.pow(h,n-i);num+=i*term;den+=term}
    return CB+h-KW/h-CA*num/den;
  };
  let lo=-2,hi=16;
  for(let i=0;i<80;i++){const mid=(lo+hi)/2;if(f(mid)>0)lo=mid;else hi=mid}
  return (lo+hi)/2;
};
// Weak acid (Ka) titrated with strong base, exact at every volume.
export const titWeakStrong=(Ka,ca,va,cb,vb)=>{const V=va+vb;return exactTitPh([Ka],ca*va/V,cb*vb/V)};
// Weak base (Kb, cb0, vb0) titrated with strong acid (ca, va): the mirror image in pOH.
export const titWeakBaseAcid=(Kb,cb0,vb0,ca,va)=>14-titWeakStrong(Kb,cb0,vb0,ca,va);
// Polyprotic acid, exact charge balance with every Ka.
export const titPolyProtic=(pkas,ca,va,cb,vb)=>{const V=va+vb;return exactTitPh(pkas.map(k=>Math.pow(10,-k)),ca*va/V,cb*vb/V)};

const pathOf=(f,x0,x1,X,Y,step=0.25)=>{let d='';for(let v=x0;v<=x1+1e-9;v+=step){let p=f(v);p=Math.max(0.05,Math.min(13.95,p));d+=(d?'L':'M')+X(v).toFixed(1)+','+Y(p).toFixed(1)}return d};

// 20.0 mL of 0.100 M HCl vs 0.100 M NaOH; the five points are the lesson's example.
export function TitStrongStrong({accent}){
  const X=v=>70+v/40*400,Y=p=>250-p/14*200;
  const pts=[[0,1.00],[10,1.48],[19.9,3.60],[20,7.00],[20.1,10.40]];
  return <Fig viewBox="0 -26 560 324" label="עקומת טיטרציה של חומצה חזקה בבסיס חזק: 20 מיליליטר של HCl 0.1 מולר מול NaOH 0.1 מולר. הקפיצה בין 19.9 ל-20.1 מיליליטר היא מ-pH 3.6 ל-10.4 ונקודת השקילות ב-pH 7">
    <T x={280} y={8} size={13} fill={C.ink}>חומצה חזקה עם בסיס חזק</T>
    <L x1={70} y1={250} x2={470} y2={250} stroke={C.line}/><L x1={70} y1={50} x2={70} y2={250} stroke={C.line}/>
    {[0,7,14].map(p=><g key={p}><T x={60} y={Y(p)+4} anchor="end" ltr size={10} fill={C.mut}>{p}</T></g>)}
    {[0,10,20,30,40].map(v=><g key={v}><T x={X(v)} y={264} ltr size={10} fill={C.mut}>{v}</T></g>)}
    <T x={270} y={280} ltr size={11} fill={C.mut}>mL NaOH</T>
    <T x={46} y={34} ltr size={11} fill={C.mut}>pH</T>
    <L x1={X(20)} y1={250} x2={X(20)} y2={50} stroke={C.dim} dash="4 4"/>
    <Curve d={pathOf(v=>titStrongStrong(0.1,20,0.1,v),0,40,X,Y)} stroke={accent||BLUE} w={2.5}/>
    {pts.map(([v,p],i)=><Dot key={i} cx={X(v)} cy={Y(p)} r={3.5} fill={C.ink}/>)}
    <T x={X(20)+8} y={Y(7)-8} anchor="start" ltr size={10} fill={C.mut}>7.00</T>
    <T x={X(20)-10} y={Y(11.4)} anchor="end" size={11} fill={C.ink}>נקודת השקילות</T>
    <T x={280} y={294} size={11} fill={C.mut}>הנקודות הן הערכים מהדוגמה בנושא, והעקומה מחושבת</T>
  </Fig>;
}

// Same titration at three equal concentrations: the jump shrinks as the solutions get dilute (lesson numbers).
export function TitConcentration({accent}){
  const X=v=>70+v/40*400,Y=p=>250-p/14*200;
  const rows=[[1.0,BLUE,'c = 1.0 M'],[0.1,GREEN,'c = 0.10 M'],[0.01,C.warn,'c = 0.010 M']];
  return <Fig viewBox="0 -26 560 324" label="השפעת הריכוז על הקפיצה: בריכוז 1 מולר הקפיצה מ-3.3 ל-10.7, ב-0.1 מולר מ-4.3 ל-9.7, וב-0.01 מולר מ-5.3 ל-8.7. ככל שמדללים הקפיצה קצרה יותר">
    <T x={280} y={8} size={13} fill={C.ink}>הריכוז קובע את גובה הקפיצה</T>
    <L x1={70} y1={250} x2={470} y2={250} stroke={C.line}/><L x1={70} y1={50} x2={70} y2={250} stroke={C.line}/>
    {[0,7,14].map(p=><g key={p}><T x={60} y={Y(p)+4} anchor="end" ltr size={10} fill={C.mut}>{p}</T></g>)}
    {[0,10,20,30,40].map(v=><g key={v}><T x={X(v)} y={264} ltr size={10} fill={C.mut}>{v}</T></g>)}
    <T x={270} y={280} ltr size={11} fill={C.mut}>mL NaOH</T>
    <T x={46} y={34} ltr size={11} fill={C.mut}>pH</T>
    <L x1={X(20)} y1={250} x2={X(20)} y2={50} stroke={C.dim} dash="4 4"/>
    {rows.map(([c,col],i)=><Curve key={i} d={pathOf(v=>titStrongStrong(c,20,c,v),0,40,X,Y)} stroke={col} w={2.5}/>)}
    {rows.map(([c,col,s],i)=><T key={i} x={X(34)} y={Y(2.2+i*1.1)} ltr size={11} fill={col}>{s}</T>)}
    <T x={280} y={294} size={11} fill={C.mut}>שלוש העקומות מחושבות, וגבולות הקפיצה כמו בנושא</T>
  </Fig>;
}

// 25.00 mL of 0.100 M acetic acid (Ka = 1.8e-5) vs 0.100 M NaOH, with the four regions and the strong-acid curve faint.
export function TitWeakStrongFig({accent}){
  const Ka=1.8e-5,X=v=>70+v/50*400,Y=p=>250-p/14*200;
  return <Fig viewBox="0 -26 560 324" label="עקומת טיטרציה של חומצה אצטית 0.1 מולר ב-NaOH: התחלה pH 2.9, חצי שקילות ב-12.5 מיליליטר עם pH שווה pKa, שקילות ב-25 מיליליטר עם pH 8.72, ואז עודף בסיס">
    <T x={280} y={8} size={13} fill={C.ink}>חומצה חלשה עם בסיס חזק: ארבעה אזורים</T>
    <L x1={70} y1={250} x2={470} y2={250} stroke={C.line}/><L x1={70} y1={50} x2={70} y2={250} stroke={C.line}/>
    {[0,7,14].map(p=><g key={p}><T x={60} y={Y(p)+4} anchor="end" ltr size={10} fill={C.mut}>{p}</T></g>)}
    {[0,12.5,25,37.5,50].map(v=><g key={v}><T x={X(v)} y={264} ltr size={10} fill={C.mut}>{v}</T></g>)}
    <T x={270} y={280} ltr size={11} fill={C.mut}>mL NaOH</T>
    <T x={46} y={34} ltr size={11} fill={C.mut}>pH</T>
    <Curve d={pathOf(v=>titStrongStrong(0.1,25,0.1,v),0,50,X,Y)} stroke={C.dim} w={1.5} dash="4 4"/>
    <L x1={X(12.5)} y1={250} x2={X(12.5)} y2={50} stroke={C.dim} dash="4 4"/>
    <L x1={X(25)} y1={250} x2={X(25)} y2={50} stroke={C.dim} dash="4 4"/>
    <Curve d={pathOf(v=>titWeakStrong(Ka,0.1,25,0.1,v),0,50,X,Y)} stroke={accent||BLUE} w={2.5}/>
    <Dot cx={X(12.5)} cy={Y(4.74)} r={4} fill={C.ink}/>
    <Dot cx={X(25)} cy={Y(8.72)} r={4} fill={C.ink}/>
    <T x={X(12.5)+8} y={Y(3.6)} anchor="start" ltr size={10} fill={C.mut}>pH = pKa</T>
    <T x={X(25)+6} y={Y(8.72)-8} anchor="start" ltr size={10} fill={C.mut}>8.72</T>
    <T x={X(5)} y={Y(5.4)} size={11} fill={C.ink}>תחום הבופר</T>
    <T x={X(31)} y={Y(6.4)} size={11} fill={C.ink}>השקילות</T>
    <T x={280} y={294} size={11} fill={C.mut}>העקומה מחושבת מהקבוע, והקו המקווקו הוא חומצה חזקה להשוואה</T>
  </Fig>;
}

// 100 mL of 0.100 M ammonia vs 0.100 M HCl: mirror image, equivalence at pH 5.28.
export function TitWeakBaseAcid({accent}){
  const Kb=1.8e-5,X=v=>70+v/200*400,Y=p=>250-p/14*200;
  return <Fig viewBox="0 -26 560 324" label="עקומת טיטרציה של אמוניה 0.1 מולר ב-HCl: התחלה pH 11.1, חצי שקילות ב-50 מיליליטר עם pH 9.26, שקילות ב-100 מיליליטר עם pH 5.28, ואז עודף חומצה">
    <T x={280} y={8} size={13} fill={C.ink}>בסיס חלש עם חומצה חזקה: תמונת ראי</T>
    <L x1={70} y1={250} x2={470} y2={250} stroke={C.line}/><L x1={70} y1={50} x2={70} y2={250} stroke={C.line}/>
    {[0,7,14].map(p=><g key={p}><T x={60} y={Y(p)+4} anchor="end" ltr size={10} fill={C.mut}>{p}</T></g>)}
    {[0,50,100,150,200].map(v=><g key={v}><T x={X(v)} y={264} ltr size={10} fill={C.mut}>{v}</T></g>)}
    <T x={270} y={280} ltr size={11} fill={C.mut}>mL HCl</T>
    <T x={46} y={34} ltr size={11} fill={C.mut}>pH</T>
    <L x1={X(50)} y1={250} x2={X(50)} y2={50} stroke={C.dim} dash="4 4"/>
    <L x1={X(100)} y1={250} x2={X(100)} y2={50} stroke={C.dim} dash="4 4"/>
    <Curve d={pathOf(v=>titWeakBaseAcid(Kb,0.1,100,0.1,v),0,200,X,Y,1)} stroke={accent||BLUE} w={2.5}/>
    <Dot cx={X(50)} cy={Y(9.26)} r={4} fill={C.ink}/>
    <Dot cx={X(100)} cy={Y(5.28)} r={4} fill={C.ink}/>
    <T x={X(50)} y={Y(10.3)} ltr size={10} fill={C.mut}>9.26</T>
    <T x={X(100)+6} y={Y(5.28)+14} anchor="start" ltr size={10} fill={C.mut}>5.28</T>
    <T x={X(150)} y={Y(3.2)} size={11} fill={C.ink}>עודף חומצה</T>
    <T x={280} y={294} size={11} fill={C.mut}>העקומה מחושבת מ-Kb של אמוניה, והשקילות חומצית</T>
  </Fig>;
}

// H3PO4 with NaOH: two visible equivalence points, midpoints 4.68 and 9.79 from the lesson's pKa values.
export function TitPolyProtic({accent}){
  const pkas=[2.15,7.20,12.38],X=v=>70+v/75*400,Y=p=>250-p/14*200;
  return <Fig viewBox="0 -26 560 324" label="עקומת טיטרציה של חומצה זרחתית ב-NaOH: שתי קפיצות נראות. השקילות הראשונה ב-25 מיליליטר עם pH 4.68 והשנייה ב-50 מיליליטר עם pH 9.79. השלישית אינה נראית במים">
    <T x={280} y={8} size={13} fill={C.ink}>חומצה פוליפרוטית: שתי קפיצות נראות</T>
    <L x1={70} y1={250} x2={470} y2={250} stroke={C.line}/><L x1={70} y1={50} x2={70} y2={250} stroke={C.line}/>
    {[0,7,14].map(p=><g key={p}><T x={60} y={Y(p)+4} anchor="end" ltr size={10} fill={C.mut}>{p}</T></g>)}
    {[0,25,50,75].map(v=><g key={v}><T x={X(v)} y={264} ltr size={10} fill={C.mut}>{v}</T></g>)}
    <T x={270} y={280} ltr size={11} fill={C.mut}>mL NaOH</T>
    <T x={46} y={34} ltr size={11} fill={C.mut}>pH</T>
    <L x1={X(25)} y1={250} x2={X(25)} y2={50} stroke={C.dim} dash="4 4"/>
    <L x1={X(50)} y1={250} x2={X(50)} y2={50} stroke={C.dim} dash="4 4"/>
    <Curve d={pathOf(v=>titPolyProtic(pkas,0.1,25,0.1,v),0,72,X,Y,0.5)} stroke={accent||BLUE} w={2.5}/>
    <Dot cx={X(25)} cy={Y(4.68)} r={4} fill={C.ink}/>
    <Dot cx={X(50)} cy={Y(9.79)} r={4} fill={C.ink}/>
    <T x={X(25)+6} y={Y(4.68)+16} anchor="start" ltr size={10} fill={C.mut}>4.68</T>
    <T x={X(50)+6} y={Y(9.79)-8} anchor="start" ltr size={10} fill={C.mut}>9.79</T>
    {[12.5,37.5,62.5].map((v,i)=><T key={i} x={X(v)} y={Y(pkas[i])-10} ltr size={10} fill={C.mut}>{'pKa'+(i+1)}</T>)}
    <T x={280} y={294} size={11} fill={C.mut}>העקומה מחושבת במדויק, והערכים בנקודות הם חצי סכום ה-pKa מהנושא</T>
  </Fig>;
}

// Typical indicator transition ranges from the lesson table; colours are rough as the lesson states.
export function TitIndicatorLadder({accent}){
  const rows=[['תימול כחול (חומצי)',1.2,2.8,'#e06a6a'],['מתיל כתום',3.1,4.4,'#e08a4e'],['ברומופנול כחול',3.0,4.6,'#d9c94e'],['ברומוקרזול ירוק',3.8,5.4,'#4ed97a'],['מתיל אדום',4.4,6.2,'#e06a6a'],['כלורופנול אדום',4.8,6.4,'#e0a04e'],['ברומותימול כחול',6.0,7.6,'#4ec9d9'],['פנול אדום',6.4,8.0,'#e0784e'],['תימול כחול (בסיסי)',8.0,9.6,'#8fb5ff'],['פנולפתלאין',8.2,10.0,'#e08fc0'],['תימולפתלאין',9.3,10.5,'#b98fe0'],['אליזרין צהוב R',10.1,12.0,'#d9c94e']];
  const X=p=>90+p/14*400;
  return <Fig viewBox="0 -26 560 430" label="טווחי המעבר של שני עשר אינדיקטורים על סולם pH. לדוגמה: מתיל כתום 3.1 עד 4.4, ברומותימול כחול 6 עד 7.6, ופנולפתלאין 8.2 עד 10">
    <T x={245} y={8} size={13} fill={C.ink}>טווחי מעבר של אינדיקטורים נפוצים</T>
    <L x1={90} y1={368} x2={490} y2={368} stroke={C.line}/>
    {[0,2,4,6,8,10,12,14].map(p=><g key={p}>
      <L x1={X(p)} y1={368} x2={X(p)} y2={373} stroke={C.line}/>
      <T x={X(p)} y={386} ltr size={10} fill={C.mut}>{p}</T>
    </g>)}
    <T x={290} y={402} ltr size={11} fill={C.mut}>pH</T>
    <L x1={X(7)} y1={60} x2={X(7)} y2={368} stroke={C.dim} dash="4 4"/>
    {rows.map(([n,a,b,col],i)=>{const y=64+i*25;return <g key={i}>
      <T x={520} y={y+10} anchor="end" size={11} fill={C.ink}>{n}</T>
      <rect x={X(a)} y={y} width={X(b)-X(a)} height={14} fill={col} opacity={0.75} rx={4}/>
      <T x={X(a)-5} y={y+11} anchor="end" ltr size={9} fill={C.mut}>{a.toFixed(1)}</T>
    </g>})}
  </Fig>;
}

function titToolFrame(t,{accent,params}){
  const strong=params.strong>=0.5,Ka=Math.pow(10,-params.pka),vb=params.vol;
  const f=v=>strong?titStrongStrong(0.1,25,0.1,v):titWeakStrong(Ka,0.1,25,0.1,v);
  const X=v=>70+v/50*400,Y=p=>236-p/14*180;
  const p=seg(t,0.1,0.85),vt=lerp(0,vb,p),ph=f(vt);
  const eq=25;
  const region=vt<0.005?'לפני התוספת':vt>=eq-0.25&&vt<=eq+0.25?'נקודת השקילות':vt>eq?'אחרי השקילות':strong?'לפני השקילות':vt>=eq/2-0.5&&vt<=eq/2+0.5?'חצי שקילות':'תחום הבופר';
  return <>
    <T x={235} y={16} size={14} fill={C.ink}>{strong?'חומצה חזקה עם בסיס חזק':'חומצה חלשה עם בסיס חזק'}</T>
    {!strong&&<T x={80} y={16} ltr size={12} fill={C.mut}>{'pKa = '+params.pka.toFixed(2)}</T>}
    <L x1={70} y1={236} x2={470} y2={236} stroke={C.line}/><L x1={70} y1={56} x2={70} y2={236} stroke={C.line}/>
    {[0,7,14].map(q=><T key={q} x={60} y={Y(q)+4} anchor="end" ltr size={10} fill={C.mut}>{q}</T>)}
    {[0,12.5,25,37.5,50].map(v=><T key={v} x={X(v)} y={250} ltr size={10} fill={C.mut}>{v}</T>)}
    <T x={270} y={266} ltr size={11} fill={C.mut}>mL NaOH</T>
    <L x1={X(eq)} y1={236} x2={X(eq)} y2={56} stroke={C.dim} dash="4 4"/>
    <Curve d={pathOf(f,0,50,X,Y)} stroke={accent||BLUE} w={2.5}/>
    <Dot cx={X(vt)} cy={Y(Math.max(0.05,Math.min(13.95,ph)))} r={6} fill={C.warn} stroke={C.ink} w={1.5}/>
    <T x={280} y={288} ltr size={15} fill={accent||C.warn}>V = {vt.toFixed(1)} mL ,  pH = {ph.toFixed(2)}</T>
    <T x={280} y={310} size={13} fill={C.ink}>{region}</T>
  </>;
}
export const titCurveSpec={
  id:'tit-curve-tool',mode:'timeline',duration:6,viewBox:'0 -26 560 342',
  label:o=>`עקומת טיטרציה נגררת. ${o.strong>=0.5?'חומצה חזקה':'חומצה חלשה עם pKa '+o.pka}. מזיזים את נפח הבסיס ורואים את ה-pH ואת האזור בעקומה`,
  stages:[{at:0,label:'1. העקומה המלאה'},{at:0.1,label:'2. הזזת הנפח'},{at:0.85,label:'3. ה-pH והאזור'}],
  params:[
    {id:'strong',label:'0 חומצה חלשה, 1 חומצה חזקה',min:0,max:1,step:1,value:0},
    {id:'pka',label:'pKa של החומצה החלשה',min:2,max:12,step:0.01,value:4.74,requires:({params})=>params.strong===0,unavailable:'בחרו חומצה חלשה כדי לשנות את ערך ה-pKa.'},
    {id:'vol',label:'נפח הבסיס שנוסף במיליליטר',min:0,max:50,step:0.5,value:12.5,availableFrom:0.2,unavailable:'התקדמו לשלב הוספת הבסיס כדי להזיז את הנקודה בעקומה.'}
  ],
  frame:(t,o)=>titToolFrame(t,o)
};
export const TitCurveTool=({accent})=><AnimatedFigure spec={titCurveSpec} accent={accent}/>;

// Weak acid titrated with a weak base: both partners are weak, so the pH slides through the equivalence
// point instead of jumping. Every point is solved from the charge balance of the two weak systems.
export const titWeakWeak=(Kb,Ka,cn,vn,ca,va)=>{
  const V=vn+va,CN=cn*vn/V,CA=ca*va/V,KaN=KW/Kb;
  const f=pH=>{const h=Math.pow(10,-pH);return h+CN*h/(h+KaN)-KW/h-CA*Ka/(h+Ka)};
  let lo=0,hi=14;
  for(let i=0;i<90;i++){const mid=(lo+hi)/2;if(f(mid)>0)lo=mid;else hi=mid}
  return (lo+hi)/2;
};

// 25.00 mL of 0.100 M ammonia (Kb = 1.76e-5) vs 0.100 M acetic acid (Ka = 1.8e-5): pH 11.12 at the start,
// 9.25 at half-equivalence, 7.00 at equivalence, then a slow fall to 4.75.
export function TitWeakWeak({accent}){
  const Kb=1.76e-5,Ka=1.8e-5,X=v=>70+v/50*400,Y=p=>250-p/14*200;
  const f=v=>titWeakWeak(Kb,Ka,0.1,25,0.1,v);
  return <Fig viewBox="0 -26 560 324" label="עקומת טיטרציה של אמוניה 0.1 מולר בחומצה אצטית 0.1 מולר: התחלה ב-pH 11.12, חצי שקילות ב-12.5 מיליליטר עם pH 9.25, שקילות ב-25 מיליליטר עם pH 7.00, וירידה מתונה ל-4.75. אין קפיצה חדה">
    <T x={280} y={8} size={13} fill={C.ink}>חומצה חלשה עם בסיס חלש: בלי קפיצה</T>
    <L x1={70} y1={250} x2={470} y2={250} stroke={C.line}/><L x1={70} y1={50} x2={70} y2={250} stroke={C.line}/>
    {[0,7,14].map(p=><g key={p}><T x={60} y={Y(p)+4} anchor="end" ltr size={10} fill={C.mut}>{p}</T></g>)}
    {[0,12.5,25,37.5,50].map(v=><g key={v}><T x={X(v)} y={264} ltr size={10} fill={C.mut}>{v}</T></g>)}
    <T x={270} y={280} ltr size={11} fill={C.mut}>mL חומצה אצטית</T>
    <T x={46} y={34} ltr size={11} fill={C.mut}>pH</T>
    <L x1={X(12.5)} y1={250} x2={X(12.5)} y2={50} stroke={C.dim} dash="4 4"/>
    <L x1={X(25)} y1={250} x2={X(25)} y2={50} stroke={C.dim} dash="4 4"/>
    <Curve d={pathOf(f,0,50,X,Y)} stroke={accent||BLUE} w={2.5}/>
    <Dot cx={X(12.5)} cy={Y(9.25)} r={4} fill={C.ink}/>
    <Dot cx={X(25)} cy={Y(7.00)} r={4} fill={C.ink}/>
    <Dot cx={X(37.5)} cy={Y(5.05)} r={4} fill={C.ink}/>
    <T x={X(12.5)-8} y={Y(9.25)-10} anchor="end" ltr size={10} fill={C.mut}>9.25</T>
    <T x={X(25)+8} y={Y(7.00)-10} anchor="start" ltr size={10} fill={C.mut}>7.00</T>
    <T x={X(37.5)+10} y={Y(5.05)+16} anchor="start" ltr size={10} fill={C.mut}>5.05</T>
    <T x={X(25)} y={Y(11.6)} size={11} fill={C.ink}>נקודת השקילות</T>
    <T x={280} y={294} size={11} fill={C.mut}>העקומה נפתרת ממאזן המטענים של שתי המערכות החלשות</T>
  </Fig>;
}

// Indicator pK values against the three equivalence pH values of the choice exercise. A vertical pK line
// that crosses a window means that indicator works for that case.
export function TitIndicatorChoice({accent}){
  const X=p=>70+(p-4)/8*400;
  const pks=[[1,'מתיל אדום',5.2],[2,'ברומותימול כחול',6.8],[3,'קרסול אדום',8.0],[4,'פנולפתלאין',9.1],[5,'אליזרין צהוב R',11.0]];
  const rows=[[150,'א',5.60,'מתיל אדום',BLUE],[200,'ב',7.00,'ברומותימול כחול',GREEN],[250,'ג',11.30,'אליזרין צהוב R',C.warn]];
  return <Fig viewBox="0 -26 560 330" label="בחירת אינדיקטור לפי pH השקילות: שלושה טווחי pKIn פלוס מינוס 1 סביב pH 5.60, 7.00 ו-11.30, וחמישה קווי pKIn. מתיל אדום מתאים למקרה הראשון, ברומותימול כחול לשני, ואליזרין צהוב R לשלישי">
    <T x={280} y={8} size={13} fill={C.ink}>איזה אינדיקטור מתאים לאיזו שקילות</T>
    <T x={64} y={44} anchor="end" ltr size={10} fill={C.mut}>pKIn</T>
    {pks.map(([n,name,pk])=><g key={n}>
      <T x={X(pk)} y={44} ltr size={10} fill={C.mut}>{pk.toFixed(1)}</T>
      <L x1={X(pk)} y1={52} x2={X(pk)} y2={250} stroke={C.dim} dash="4 4"/>
    </g>)}
    <L x1={X(4)} y1={70} x2={X(12)} y2={70} stroke={C.line}/>
    {[4,6,8,10,12].map(p=><g key={p}>
      <L x1={X(p)} y1={70} x2={X(p)} y2={64} stroke={C.line}/>
      <T x={X(p)} y={88} ltr size={10} fill={C.mut}>{p}</T>
    </g>)}
    <T x={X(12)+14} y={74} anchor="start" ltr size={11} fill={C.mut}>pH</T>
    {rows.map(([y,letter,ph,name,col])=><g key={letter}>
      <L x1={X(ph-1)} y1={y} x2={X(ph+1)} y2={y} stroke={col} w={9} opacity={0.9}/>
      <T x={X(ph)} y={y-12} ltr size={10} fill={C.ink}>{ph.toFixed(2)}</T>
      <T x={X(ph)} y={y+22} size={11} fill={col}>{name}</T>
      <T x={62} y={y+4} anchor="end" size={12} fill={C.ink}>{letter}</T>
    </g>)}
    <T x={280} y={292} size={10} fill={C.mut}>הפס הוא טווח pKIn ± 1 סביב ה-pH בשקילות, והקו המקווקו הוא ה-pKIn של כל אינדיקטור</T>
  </Fig>;
}

export const gc2E6Figures={
  'tit-strong-strong':TitStrongStrong,'tit-concentration':TitConcentration,'tit-weak-strong':TitWeakStrongFig,
  'tit-weakbase-acid':TitWeakBaseAcid,'tit-polyprotic':TitPolyProtic,'tit-indicator-ladder':TitIndicatorLadder,
  'tit-curve-tool':TitCurveTool,'tit-weak-weak':TitWeakWeak,'tit-indicator-choice':TitIndicatorChoice
};
export const gc2E6Schematic=new Set(['tit-indicator-ladder']);
