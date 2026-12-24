import {bidiElement} from './bidi-react.js';
import React from 'react';
import {C,T,L,Arrow,Dot} from './figures-core.jsx';
import {AnimatedFigure} from './anim-core.jsx';
// Inorganic MO lesson (P16) stepped figures, original artwork, kept out of figures.jsx so the
// course figure hash is unchanged. Qualitative drawings: no measured values.
// 1. mo-lcao-wave: adding and subtracting two atomic wave functions (bonding, antibonding) plus the energy schematic.
// 2. mo-hetero-tilt: how the diagram tilts toward the more electronegative atom and who contributes more.

const POS='#71a8f0',NEG='#f09797',XC='#7aa7f0',YC='#f0a860';

// ---------- 1. LCAO wave addition ----------
const DIST=[70,110,150];
const phi=(x,c)=>Math.exp(-Math.abs(x-c)/30);
const AMP=42;
function waveFrame(t,{accent,params}){
 const R=DIST[params.dist],cA=190-R/2,cB=190+R/2;
 const showSum=t>=0.34,showDiff=t>=0.67;
 const y1=88,y2=208;
 const path=(f,y)=>{let d='';for(let x=36;x<=344;x+=2)d+=(d?' L':'M')+x+' '+(y-AMP*f(x)).toFixed(1);return d};
 const ao=(y,flipB)=><>
  <path d={path(x=>phi(x,cA),y)} stroke={C.mut} strokeWidth={1.5} fill="none" strokeDasharray="4 3"/>
  <path d={path(x=>(flipB?-1:1)*phi(x,cB),y)} stroke={C.mut} strokeWidth={1.5} fill="none" strokeDasharray="4 3"/>
 </>;
 return <>
  <L x1={30} y1={y1} x2={350} y2={y1} stroke={C.soft}/>
  <L x1={30} y1={y2} x2={350} y2={y2} stroke={C.soft}/>
  {ao(y1,false)}
  {ao(y2,true)}
  {showSum&&<path d={path(x=>phi(x,cA)+phi(x,cB),y1)} stroke={POS} strokeWidth={3} fill="none"/>}
  {showDiff&&<path d={path(x=>phi(x,cA)-phi(x,cB),y2)} stroke={NEG} strokeWidth={3} fill="none"/>}
  {showDiff&&<L x1={190} y1={y2-54} x2={190} y2={y2+54} stroke={accent} dash="4 3" w={2}/>}
  {[y1,y2].map(y=><g key={y}><Dot cx={cA} cy={y} r={3.5} fill={C.ink}/><Dot cx={cB} cy={y} r={3.5} fill={C.ink}/></g>)}
  <T x={190} y={20} size={13} fill={showSum?POS:C.mut}>{showSum?'חיבור: הגלים מתחזקים בין הגרעינים':'שני אורביטלים אטומיים'}</T>
  {showSum&&<T x={36} y={y1+24} size={13} fill={C.mut} anchor="start" ltr>1sA + 1sB</T>}
  {showDiff&&<T x={190} y={140} size={13} fill={NEG}>חיסור: צומת באמצע, הגלים מבטלים זה את זה</T>}
  {showDiff&&<T x={36} y={y2+44} size={13} fill={C.mut} anchor="start" ltr>1sA − 1sB</T>}
  
  {showDiff&&<><T x={cA-16} y={y2-AMP+6} size={14} fill={C.ink} ltr>+</T><T x={cB+16} y={y2+AMP-2} size={14} fill={C.ink} ltr>−</T></>}
  {/* energy schematic */}
  <Arrow x1={380} y1={250} x2={380} y2={60} stroke={C.line} id="lw-e"/>
  <T x={368} y={150} size={14} fill={C.mut} ltr>E</T>
  <L x1={400} y1={150} x2={436} y2={150} stroke={C.ink} w={2.2}/><L x1={510} y1={150} x2={546} y2={150} stroke={C.ink} w={2.2}/>
  <T x={418} y={170} size={13} fill={C.mut} ltr>1sA</T><T x={528} y={170} size={13} fill={C.mut} ltr>1sB</T>
  <L x1={456} y1={222} x2={490} y2={222} stroke={showSum?POS:C.soft} w={2.6}/>
  <L x1={456} y1={92} x2={490} y2={92} stroke={showDiff?NEG:C.soft} w={2.6}/>
  {showSum&&<><L x1={436} y1={150} x2={456} y2={222} stroke={C.dim} dash="3 3"/><L x1={510} y1={150} x2={490} y2={222} stroke={C.dim} dash="3 3"/><T x={473} y={242} size={13} fill={POS} ltr>σ1s</T></>}
  {showDiff&&<><L x1={436} y1={150} x2={456} y2={92} stroke={C.dim} dash="3 3"/><L x1={510} y1={150} x2={490} y2={92} stroke={C.dim} dash="3 3"/><T x={473} y={80} size={13} fill={NEG} ltr>σ*1s</T></>}
 </>;
}
export const moWaveSpec={
 id:'mo-lcao-wave',mode:'timeline',duration:9,viewBox:'0 0 560 262',
 label:o=>'חיבור וחיסור של שני אורביטלים אטומיים בציור איכותי: בחיבור הגלים מתחזקים בין הגרעינים ונוצר אורביטל קושר נמוך באנרגיה; בחיסור יש צומת באמצע ונוצר אורביטל אנטי־קושר גבוה באנרגיה. הפקד משנה את המרחק בין הגרעינים.',
 stages:[{at:0,label:'1. שני אורביטלים אטומיים'},{at:0.34,label:'2. חיבור: אורביטל קושר'},{at:0.67,label:'3. חיסור: אורביטל אנטי־קושר'}],
 params:[{id:'dist',label:'המרחק בין הגרעינים',min:0,max:2,step:1,value:1,options:['קרוב','בינוני','רחוק']}],
 frame:waveFrame,
};

// ---------- 2. heteronuclear tilt ----------
const TILT=[{dy:0,fb:0.5,fa:0.5},{dy:28,fb:0.4,fa:0.6},{dy:56,fb:0.3,fa:0.7}];
function tiltFrame(t,{accent,params}){
 const k=params.tilt,{dy,fb,fa}=TILT[k];
 const xy=110,yy=110+dy,bY=210,aY=34;
 const showMo=t>=0.34,showShare=t>=0.67;
 const bar=(y,fx)=>{const x0=220,w=120;return <g>
  <rect x={x0} y={y} width={w*fx} height={9} fill={XC} opacity={0.85}/>
  <rect x={x0+w*fx} y={y} width={w*(1-fx)} height={9} fill={YC} opacity={0.85}/>
 </g>};
 return <>
  <Arrow x1={30} y1={238} x2={30} y2={14} stroke={C.line} id="mt-e"/>
  <T x={16} y={128} size={14} fill={C.mut} ltr>E</T>
  <L x1={70} y1={xy} x2={130} y2={xy} stroke={XC} w={2.4}/><T x={100} y={xy-8} size={14} fill={XC} ltr>X</T>
  <L x1={430} y1={yy} x2={490} y2={yy} stroke={YC} w={2.4}/><T x={460} y={yy-8} size={14} fill={YC} ltr>Y</T>
  {k>0&&<T x={495} y={yy+24} size={13} fill={C.mut}>אלקטרושלילי יותר</T>}
  {k===0&&<T x={280} y={xy+40} size={13} fill={C.mut}>שני האטומים זהים: אותה רמה</T>}
  {showMo&&<>
   <L x1={130} y1={xy} x2={250} y2={bY} stroke={C.soft} dash="4 3"/><L x1={430} y1={yy} x2={310} y2={bY} stroke={C.soft} dash="4 3"/>
   <L x1={130} y1={xy} x2={250} y2={aY} stroke={C.soft} dash="4 3"/><L x1={430} y1={yy} x2={310} y2={aY} stroke={C.soft} dash="4 3"/>
   <L x1={250} y1={bY} x2={310} y2={bY} stroke={C.ink} w={2.4}/><T x={240} y={bY+5} size={14} fill={C.mut} anchor="end" ltr>Ψ_MO</T>
   <L x1={250} y1={aY} x2={310} y2={aY} stroke={C.ink} w={2.4}/><T x={240} y={aY+5} size={14} fill={C.mut} anchor="end" ltr>Ψ*_MO</T>
  </>}
  {showShare&&<>
   {bar(bY+12,fb)}{bar(aY+12,fa)}
   <T x={280} y={bY+36} size={13} fill={C.ink} ltr>{k===0?'Cx = Cy':'Cx < Cy'}</T>
   <T x={280} y={aY+36} size={13} fill={C.ink} ltr>{k===0?'C*x = C*y':'C*x > C*y'}</T>
   {k===0?<T x={470} y={bY+10} size={13} fill={accent}>חלוקה שווה</T>:<><T x={470} y={bY+10} size={13} fill={accent}>הקושר קרוב לאטום</T><T x={470} y={bY+27} size={13} fill={accent}>האלקטרושלילי</T></>}
   {k>0&&<><T x={470} y={aY+66} size={13} fill={accent}>האנטי־קושר קרוב לאטום</T><T x={470} y={aY+82} size={13} fill={accent}>הפחות אלקטרושלילי</T></>}
  </>}
 </>;
}
export const moTiltSpec={
 id:'mo-hetero-tilt',mode:'timeline',duration:9,viewBox:'0 0 560 250',
 label:o=>'דיאגרמת אורביטלים מולקולריים של מולקולה הטרו־גרעינית X-Y בציור איכותי: '+(o.tilt===0?'כששני האטומים זהים האורביטל הקושר והאנטי־קושר מתחלקים שווה בין האטומים.':'האורביטל האטומי של Y האלקטרושלילי נמוך יותר, האורביטל הקושר קרוב יותר ל-Y ותרומת Y אליו גדולה יותר, והאנטי־קושר קרוב יותר ל-X.'),
 stages:[{at:0,label:'1. רמות האטומים: Y נמוך יותר'},{at:0.34,label:'2. נוצרים אורביטל קושר ואנטי־קושר'},{at:0.67,label:'3. מי תורם יותר לכל אורביטל'}],
 stageLabel:(i,o)=>o.tilt===0?['1. רמות האטומים: שווים','2. נוצרים אורביטל קושר ואנטי־קושר','3. חלוקה שווה בין האטומים'][i]:['1. רמות האטומים: Y נמוך יותר','2. נוצרים אורביטל קושר ואנטי־קושר','3. מי תורם יותר לכל אורביטל'][i],
 params:[{id:'tilt',label:'ההפרש באלקטרושליליות (ציור איכותי)',min:0,max:2,step:1,value:2,options:['אין (הומו־גרעינית)','קטן','גדול']}],
 frame:tiltFrame,
};

const wrap=spec=>function F({accent}){return <AnimatedFigure spec={spec} accent={accent||'#71e4f4'}/>};
export const heteroAnimFigures={'mo-lcao-wave':wrap(moWaveSpec),'mo-hetero-tilt':wrap(moTiltSpec)};
