import {bidiElement} from './bidi-react.js';
import React from 'react';
import {T,L,Dot,Fig,figurePalette as Paint} from './figures-core.jsx';
import {series} from './figure-series.js';

// Original didactic drawings for SS14 (surfaces, grain boundaries, grain size).
// Concepts follow the 21 and 28 December lectures as recorded in Shy's notes and the
// automatic transcript; no lecture artwork is reproduced, and the professor distributed
// no slides for this lecture. The panels are stacked, not side by side, so the labels stay
// readable in a 320 px column: a 300-unit viewBox at 16-unit labels renders about 12 px.

const cyan=series('teal','#71e4f4'),gold=series('amber','#f0c978'),red=series('red','#f09797');
const panel=(y,h)=> <rect x={6} y={y} width={288} height={h} rx="11" fill={Paint.faint} stroke={Paint.line}/>;
const dot=(x,y,fill,r=7.5)=> <Dot cx={x} cy={y} r={r} fill={fill}/>;
const grid=(x0,y0,cols,rows_,step,draw)=>Array.from({length:rows_},(_,r)=>Array.from({length:cols},(_,c)=>draw(x0+c*step,y0+r*step,c,r)));

function Surface(){return <Fig viewBox="0 0 300 330" label="אטום בפני השטח חסר שכנים מעליו, והקשרים שלו נשארים פתוחים; אטום בתוך הגביש מוקף שנים עשר שכנים">
 {panel(8,150)}
 <T palette={Paint} x={150} y={34} fill={Paint.ink} size={17}>פני השטח</T>
 <L palette={Paint} x1={20} y1={52} x2={280} y2={52} stroke={Paint.dim} dash="6 4" w={2}/>
 {grid(65,66,6,3,28,(x,y,c,r)=> r===0&&c===2
  ? <g key={x+'-'+y}><line x1={x} y1={y-10} x2={x} y2={y-26} stroke={gold} strokeWidth="2.6" strokeDasharray="4 3"/>{dot(x,y,gold)}</g>
  : <g key={x+'-'+y}>{dot(x,y,cyan)}</g>)}
 <T palette={Paint} x={150} y={148} fill={Paint.mut} size={15}>קשרים פתוחים למעלה</T>

 {panel(168,154)}
 <T palette={Paint} x={150} y={194} fill={Paint.ink} size={17}>בתוך הגביש</T>
 {grid(86,208,5,4,26,(x,y,c,r)=> (r===1&&c===2)
  ? <g key={x+'-'+y}>{[[-1,0],[1,0],[0,-1],[0,1]].map(([dx,dy],i)=><line key={i} x1={x} y1={y} x2={x+dx*26} y2={y+dy*26} stroke={gold} strokeWidth="1.8" opacity=".85"/>)}<Dot cx={x} cy={y} r={8} fill={gold}/></g>
  : <g key={x+'-'+y}>{dot(x,y,cyan)}</g>)}
 <T palette={Paint} x={150} y={316} fill={Paint.mut} size={15}>ארבעה במישור, שנים עשר במרחב</T>
 </Fig>}

function GrainSize(){
 const dislocation=(x,y,len)=> <path d={`M${x} ${y} V${y+len} M${x-8} ${y+len} H${x+8}`} fill="none" stroke={red} strokeWidth="2.6"/>;
 return <Fig viewBox="0 0 300 330" label="בגרעינים גדולים הנקע עובר מרחק גדול עד שהוא נעצר; בגרעינים קטנים הוא נעצר בגבול קרוב">
 {panel(8,150)}
 <T palette={Paint} x={150} y={34} fill={Paint.ink} size={17}>גרעינים גדולים</T>
 <L palette={Paint} x1={20} y1={92} x2={280} y2={92} stroke={Paint.dim} w={2.5}/>
 <L palette={Paint} x1={196} y1={48} x2={196} y2={148} stroke={Paint.dim} w={2.5}/>
 {dislocation(70,52,24)}{dislocation(70,100,26)}
 <L palette={Paint} x1={84} y1={80} x2={168} y2={80} stroke={gold} w={2.8}/>
 <path d="M168 80 l-10 -6 v12 z" fill={gold}/>
 <T palette={Paint} x={118} y={66} fill={Paint.mut} size={15}>מרחק גדול</T>
 <T palette={Paint} x={104} y={152} fill={Paint.mut} size={15}>מתעוות יותר לפני שבר</T>

 {panel(168,154)}
 <T palette={Paint} x={150} y={194} fill={Paint.ink} size={17}>גרעינים קטנים</T>
 {[70,150,230].map(x=><L key={'v'+x} palette={Paint} x1={x} y1={206} x2={x} y2={296} stroke={Paint.dim} w={2.5}/>)}
 {[226,268].map(y=><L key={'h'+y} palette={Paint} x1={14} y1={y} x2={286} y2={y} stroke={Paint.dim} w={2.5}/>)}
 {dislocation(110,232,22)}{dislocation(190,274,20)}
 <L palette={Paint} x1={120} y1={244} x2={140} y2={244} stroke={gold} w={2.8}/>
 <path d="M140 244 l-10 -6 v12 z" fill={gold}/>
 <T palette={Paint} x={150} y={314} fill={Paint.mut} size={15}>הנקע נעצר בגבול</T>
 </Fig>}

export const ss14Figures={'ss14-surface':Surface,'ss14-grain-size':GrainSize};
export const ss14Schematic=new Set(['ss14-surface','ss14-grain-size']);
