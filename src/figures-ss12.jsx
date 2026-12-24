import {bidiElement} from './bidi-react.js';
import React from 'react';
import {C,T,L,Arrow,Dot,Box,Fig,Curve,figurePalette as Paint} from './figures-core.jsx';
import {series} from './figure-series.js';
import {AnimatedFigure} from './anim-core.jsx';

const GOLD='#f0c978';
export function Tube({accent:legacyAccent}){
  // The caption identifies the beam as blue and the electron arrow as gold.
  const accent=series('blue',legacyAccent);
 return <Fig label="שרטוט סכמטי: אלקטרונים משתחררים מן הקתודה ונעים בתוך הריק אל המטרה באנודה. קרני X יוצאות מן המטרה דרך חלון בריליום אל הדגימה שמחוץ לשפופרת." viewBox="0 -56 560 346">
  <Box palette={Paint} x={20} y={37} w={522} h={131} rx={24} fill={Paint.faint} stroke={Paint.soft}/>
  <T palette={Paint} x={280} y={68} size={20} fill={Paint.mut}>שפופרת בריק</T>
  <path d="M86 115 q8 -19 16 0 t16 0 t16 0" fill="none" stroke={series('amber',GOLD)} strokeWidth={4}/>
  <Arrow x1={152} y1={113} x2={348} y2={113} stroke={series('amber',GOLD)} id="ss12-electrons"/>
  <T palette={Paint} x={245} y={101} size={19} fill={series('amber',GOLD)}>אלקטרונים</T>
  <path d="M347 139 L386 85 L412 86 L385 140 Z" fill={series('teal','#a2b7cc')}/>
  <Arrow x1={365} y1={121} x2={443} y2={226} stroke={accent} id="ss12-xrays"/>
  <L palette={Paint} x1={388} y1={166} x2={426} y2={166} stroke={accent} w={6}/>
  <Box palette={Paint} x={411} y={229} w={76} h={12} rx={3} fill={Paint.mut} stroke="none"/>
  <T palette={Paint} x={102} y={150} size={20} fill={Paint.ink}>קתודה חמה</T>
  <T palette={Paint} x={454} y={110} size={20} fill={Paint.ink}>מטרה</T>
  <T palette={Paint} x={486} y={174} size={17} fill={Paint.mut}>חלון בריליום</T>
  <T palette={Paint} x={426} y={205} size={18} fill={accent}>קרני X</T>
  <T palette={Paint} x={449} y={264} size={21} fill={Paint.ink}>דגימה</T>
 </Fig>;
}
const plotAxes=(x,y,id)=><g>
 <Arrow x1={x} y1={y} x2={x} y2={y-126} stroke={Paint.mut} id={id+'-y'}/>
 <Arrow x1={x} y1={y} x2={x+224} y2={y} stroke={Paint.mut} id={id+'-x'}/>
 <T palette={Paint} x={x-12} y={y-108} size={19} ltr fill={Paint.mut}>I</T>
 </g>;
export function TwoSpectra({accent:legacyAccent}){
  const accent=series('teal',legacyAccent);
 return <Fig label="השוואה סכמטית: משמאל ספקטרום פליטה של השפופרת, בעוצמה מול אורך גל, עם סף קצר־גל וקווים אופייניים. מימין עוצמת עקיפה של דגימה מול זווית הגלאי 2θ, עם פסגות של מערכי מישורים." viewBox="0 -68 560 352">
  <T palette={Paint} x={146} y={31} size={23} fill={Paint.ink}>פליטה במקור</T>
  <T palette={Paint} x={422} y={31} size={23} fill={Paint.ink}>עקיפה בדגימה</T>
  {plotAxes(30,187,'ss12-src')}{plotAxes(303,187,'ss12-dif')}
  <Curve d="M 48 187 C82 117 101 121 123 122 C160 127 210 173 247 180" stroke={accent} w={3}/>
  <L palette={Paint} x1={102} x2={102} y1={126} y2={95} stroke={series('amber',GOLD)} w={4}/>
  <L palette={Paint} x1={128} x2={128} y1={125} y2={76} stroke={series('amber',GOLD)} w={4}/>
  <T palette={Paint} x={146} y={77} size={18} ltr fill={series('amber',GOLD)}>Kα</T>
  <T palette={Paint} x={49} y={215} size={17} ltr fill={Paint.mut}>λmin</T>
  <T palette={Paint} x={231} y={216} size={22} ltr fill={Paint.ink}>λ</T>
  <Curve d="M 310 181 L335 181 Q346 181 351 141 Q354 96 358 142 Q362 182 373 181 L393 181 Q400 180 405 106 Q409 62 414 107 Q420 182 430 181 L451 181 Q460 180 466 148 Q470 110 474 151 Q479 181 487 181 L519 181" stroke={accent} w={3}/>
  <T palette={Paint} x={414} y={72} size={16} ltr fill={series('amber',GOLD)}>(hkl)</T>
  <T palette={Paint} x={510} y={216} size={22} ltr fill={Paint.ink}>2θ</T>
 </Fig>;
}
const lowPlanes=[[1,0,0],[1,1,0],[1,1,1],[2,0,0],[2,1,0],[2,1,1],[2,2,0]];
const lattices=['SC','BCC','FCC'];
const allowed=(mode,ijk)=>mode===0|| (mode===1 ? ijk.reduce((s,x)=>s+x,0)%2===0 : ijk.every(x=>x%2===ijk[0]%2));
function selectionFrame(_,{accent:legacyAccent,params}){
  const accent=series('blue',legacyAccent);
 const i=params.l, h=lowPlanes.map(a=>({a,n:a.reduce((s,x)=>s+x*x,0),ok:allowed(i,a)}));
 return <>
  <T palette={Paint} x={222} y={25} size={26} ltr weight="bold" fill={accent}>{lattices[i]}</T>
  <T palette={Paint} x={275} y={63} size={19} fill={Paint.ink}>{['כל ערך שניתן לכתוב כסכום ריבועים','סכום המדדים זוגי','כל המדדים באותה זוגיות'][i]}</T>
  <L palette={Paint} x1={26} y1={131} x2={535} y2={131} stroke={Paint.soft} w={2}/>
  {h.map(({a,n,ok})=>{const x=63+(n-1)*62;return <g key={n}>
    <Dot cx={x} cy={131} r={8} fill={ok?accent:'none'} stroke={ok?accent:Paint.mut}/>
    <T palette={Paint} x={x} y={104} size={16} ltr fill={ok?Paint.ink:Paint.mut}>({a.join('')})</T>
    <T palette={Paint} x={x} y={166} size={20} ltr fill={ok?Paint.ink:Paint.mut}>{n}</T>
  </g>})}
  <T palette={Paint} x={516} y={182} size={22} ltr fill={series('amber',GOLD)}>N</T>
  <T palette={Paint} x={274} y={214} size={18} fill={Paint.mut}>נקודה מלאה: החזרה מותרת</T>
 </>;
}
export const selectionSpec={id:'xrd-selection-grid',duration:3,viewBox:'0 -68 560 306',label:o=>`${lattices[o.l]}: הערכים המותרים מבין מערכי המישורים המוצגים הם ${lowPlanes.filter(a=>allowed(o.l,a)).map(a=>'('+a.join('')+')').join(', ')}.`,stages:[{at:0,label:'כללי בחירה'}],params:[{id:'l',label:'סוג התא',min:0,max:2,step:1,value:0,options:lattices}],frame:selectionFrame};
const Selection=({accent})=><AnimatedFigure spec={selectionSpec} accent={accent}/>;
export const ss12Figures={'xrd-tube':Tube,'xrd-two-spectra':TwoSpectra,'xrd-selection-grid':Selection};
export const ss12Schematic=new Set(['xrd-tube','xrd-two-spectra']);
