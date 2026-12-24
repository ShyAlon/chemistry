import {bidiElement} from './bidi-react.js';
import React from 'react';
import {C,T,L} from './figures-core.jsx';
import {AnimatedFigure,seg,lerp} from './anim-core.jsx';
// Nano visuals. Every number is quoted from the lessons or computed from E = hc/λ with hc = 1239.84 eV·nm.

const GREEN='#4ed97a',BLUE='#8fb5ff',AMBER='#f2c14e',RED='#e5675f',TEAL='#3fd0c0';
export const HC_EV_NM=1239.84;

// N9: bulk band gaps of the lesson's table.
export const BULK_GAPS=[['ZnS',3.54],['ZnSe',2.58],['ZnTe',2.26],['GaP',2.25],['GaAs',1.43],['GaSb',0.73]];
export const zoneOf=nm=>nm<400?'uv':nm<=700?'vis':'ir';
export const ZONE_HE={uv:'אולטרה-סגול',vis:'הנראה',ir:'אינפרא-אדום'};
export const gapPick=k=>{const [name,E]=BULK_GAPS[Math.max(0,Math.min(5,Math.round(k)-1))];const nm=HC_EV_NM/E;return {name,E,nm,zone:zoneOf(nm)}};
function gapFrame(t,{params}){
  const d=gapPick(params.k),p=seg(t,0.1,0.6),q=seg(t,0.6,0.97),X0=110,W=300;
  return <>
    <T x={280} y={-10} size={13} fill={C.ink}>פער האנרגיה של הבלוק קובע את נקודת ההתחלה</T>
    {BULK_GAPS.map(([n,E],i)=>{const y=14+i*34,on=n===d.name,w=lerp(0,E/3.54*W,p);return <g key={n}>
      <T x={X0-10} y={y+16} anchor="end" ltr size={13} fill={on?GREEN:C.mut}>{n}</T>
      <rect x={X0} y={y} width={Math.max(w,0.5)} height={22} fill={on?GREEN:BLUE} opacity={on?0.9:0.45} rx={3}/>
      <T x={X0+w+8} y={y+16} anchor="start" ltr size={12} fill={on?GREEN:C.mut}>{E.toFixed(2)} eV</T></g>})}
    {q>0&&<g opacity={q}>
      <T x={450} y={60} size={11} fill={C.mut}>החומר</T><T x={450} y={80} ltr size={14} fill={GREEN}>{d.name}</T>
      <T x={450} y={116} size={11} fill={C.mut}>האור שמתאים לפער</T><T x={450} y={136} size={14} fill={AMBER}>{ZONE_HE[d.zone]}</T></g>}
    {q>0.4&&<T x={280} y={250} size={12} fill={AMBER}>הכליאה מגדילה את הפער, ולכן האור זז לכיוון האנרגיה הגבוהה</T>}
  </>;
}
export const gapSpec={
  id:'qd-bulk-gap',mode:'timeline',duration:5,viewBox:'0 -26 560 290',
  label:o=>{const d=gapPick(o.k);return `${d.name}: פער בלוק ${d.E.toFixed(2)} אלקטרון-וולט, האור שמתאים לו: ${ZONE_HE[d.zone]}.`},
  stages:[{at:0,label:'1. הטבלה'},{at:0.1,label:'2. הפערים'},{at:0.6,label:'3. האור'}],
  params:[{id:'k',label:'חומר (1 ZnS, 2 ZnSe, 3 ZnTe, 4 GaP, 5 GaAs, 6 GaSb)',min:1,max:6,step:1,value:1}],
  frame:(t,o)=>gapFrame(t,o)
};
export const QdBulkGap=({accent})=><AnimatedFigure spec={gapSpec} accent={accent}/>;

// N2: CdSe nanocrystals, 1.5 nm emit at 525 nm and 4.5 nm at 655 nm.
export const CDSE=[{d:1.5,nm:525,col:TEAL,name:'ירוק-כחול'},{d:4.5,nm:655,col:RED,name:'אדום'}];
export const cdsePick=k=>{const s=CDSE[Math.max(0,Math.min(1,Math.round(k)-1))];return {...s,E:HC_EV_NM/s.nm}};
function cdseFrame(t,{params}){
  const d=cdsePick(params.k),p=seg(t,0.1,0.6),q=seg(t,0.6,0.97),r=lerp(8,d.d*13,p),Y0=210;
  return <>
    <T x={280} y={-10} size={13} fill={C.ink}>אותו חומר, גודל שונה, צבע שונה</T>
    <circle cx={150} cy={110} r={Math.max(r,2)} fill={d.col} opacity={0.35+0.5*q} stroke={d.col} strokeWidth={2}/>
    <T x={150} y={190} ltr size={13} fill={C.ink}>{d.d} nm</T>
    <T x={410} y={60} size={11} fill={C.mut}>אורך גל הפליטה</T><T x={410} y={80} ltr size={14} fill={d.col}>{d.nm} nm</T>
    {q>0&&<g opacity={q}><T x={410} y={116} size={11} fill={C.mut}>פער האנרגיה</T><T x={410} y={136} size={14} fill={AMBER}>{d.d<3?'גדול יותר':'קטן יותר'}</T>
      <T x={410} y={172} size={11} fill={C.mut}>הצבע</T><T x={410} y={192} size={14} fill={d.col}>{d.name}</T></g>}
    {q>0.4&&<T x={280} y={250} size={12} fill={AMBER}>{d.d<3?'חלקיק קטן: פער גדול יותר, אורך גל קצר יותר':'חלקיק גדול: פער קטן יותר, אורך גל ארוך יותר'}</T>}
  </>;
}
export const cdseSpec={
  id:'cdse-size-color',mode:'timeline',duration:5,viewBox:'0 -26 560 290',
  label:o=>{const d=cdsePick(o.k);return `המחשה סכמטית של גביש CdSe בקוטר ${d.d} ננומטר עם פליטה ב-${d.nm} ננומטר, ${d.name}.`},
  stages:[{at:0,label:'1. הגביש'},{at:0.1,label:'2. הגודל'},{at:0.6,label:'3. הצבע'}],
  params:[{id:'k',label:'גודל (1 קטן, 2 גדול)',min:1,max:2,step:1,value:1}],
  frame:(t,o)=>cdseFrame(t,o)
};
export const CdseSizeColor=({accent})=><AnimatedFigure spec={cdseSpec} accent={accent}/>;

export const nanoVisualFigures={'qd-bulk-gap':QdBulkGap,'cdse-size-color':CdseSizeColor};
