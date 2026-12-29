import {bidiElement} from './bidi-react.js';
import React from 'react';
import {T,L,Dot,Curve,Fig,figurePalette as Paint} from './figures-core.jsx';
import {series} from './figure-series.js';

// Original didactic drawings for SS15 (elasticity from the interatomic potential, slip
// planes and planar density). Curves are schematic: the energy curve has its minimum at
// r0, the force is drawn as its negative derivative, and the near-linear region around r0
// is marked. Planar densities are the standard geometric values per a^2: SC(100) 1,
// BCC(110) sqrt2, FCC(100) 2, FCC(111) 4/sqrt3. Panels are stacked so labels stay
// readable in a 320 px column: a 300-unit viewBox at 16-unit labels renders about 12 px.

const cyan=series('teal','#71e4f4'),gold=series('amber','#f0c978'),red=series('red','#f09797');
const panel=(y,h)=> <rect x={6} y={y} width={288} height={h} rx="11" fill={Paint.faint} stroke={Paint.line}/>;

function Bond(){return <Fig viewBox="0 0 300 340" label="למעלה עקומת אנרגיית הקשר עם מינימום ב־r0. למטה הכוח, הנגזרת של האנרגיה: חיובי במרחק קצר, אפס ב־r0, שלילי במרחק ארוך. סביב r0 הקו כמעט ישר">
 {panel(8,158)}
 <L palette={Paint} x1={52} y1={34} x2={52} y2={148} stroke={Paint.mut} w={2}/>
 <L palette={Paint} x1={52} y1={148} x2={286} y2={148} stroke={Paint.mut} w={2}/>
 <L palette={Paint} x1={52} y1={52} x2={286} y2={52} stroke={Paint.dim} dash="5 4" w={1.6}/>
 <Curve d="M64 36 C88 120 118 132 140 132 C176 132 232 78 284 62" stroke={cyan} w={3.4}/>
 <L palette={Paint} x1={140} y1={132} x2={140} y2={148} stroke={gold} dash="5 4" w={1.6}/>
 <Dot cx={140} cy={132} r={6} fill={gold}/>
 <T palette={Paint} x={52} y={26} ltr fill={Paint.mut} size={15}>E(r)</T>
 <T palette={Paint} x={140} y={165} ltr fill={gold} size={16}>r₀</T>
 <T palette={Paint} x={170} y={42} fill={Paint.mut} size={14}>אנרגיה אפס במרחק גדול</T>

 {panel(176,156)}
 <L palette={Paint} x1={52} y1={204} x2={52} y2={324} stroke={Paint.mut} w={2}/>
 <L palette={Paint} x1={52} y1={272} x2={286} y2={272} stroke={Paint.mut} w={2}/>
 <Curve d="M64 212 C96 246 124 266 140 272 C166 278 208 296 244 298 C264 298 278 294 284 292" stroke={red} w={3.4}/>
 <L palette={Paint} x1={110} y1={262} x2={172} y2={282} stroke={gold} w={6}/>
 <L palette={Paint} x1={140} y1={272} x2={140} y2={324} stroke={gold} dash="5 4" w={1.6}/>
 <Dot cx={140} cy={272} r={6} fill={gold}/>
 <T palette={Paint} x={52} y={196} ltr fill={Paint.mut} size={15}>F = −dE/dr</T>
 <T palette={Paint} x={120} y={316} ltr anchor="end" fill={gold} size={17}>r₀</T>
 <T palette={Paint} x={200} y={238} fill={gold} size={14}>תחום חוק הוק</T>
 <T palette={Paint} x={120} y={202} fill={Paint.mut} size={14}>דחייה</T>
 <T palette={Paint} x={240} y={318} fill={Paint.mut} size={14}>משיכה</T>
 </Fig>}

function Slip(){
 const o={x:92,y:158},X={x:56,y:-16},Y={x:24,y:14},Z={x:0,y:-64};
 const P=(i,j,k)=>({x:o.x+i*X.x+j*Y.x+k*Z.x,y:o.y+i*X.y+j*Y.y+k*Z.y});
 const e=(a,b)=><L key={a.x+'-'+a.y+'-'+b.x+'-'+b.y} palette={Paint} x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke={Paint.line} w={1.8}/>;
 const V={o:P(0,0,0),x:P(1,0,0),y:P(0,1,0),z:P(0,0,1),xy:P(1,1,0),xz:P(1,0,1),yz:P(0,1,1),xyz:P(1,1,1)};
 const edges=[[V.o,V.x],[V.o,V.y],[V.o,V.z],[V.x,V.xy],[V.x,V.xz],[V.y,V.xy],[V.y,V.yz],[V.z,V.xz],[V.z,V.yz],[V.xy,V.xyz],[V.xz,V.xyz],[V.yz,V.xyz]];
 const rows=[['SC (100)','1.00',1.00],['BCC (110)','1.41',1.414],['FCC (100)','2.00',2.00],['FCC (111)','2.31',2.309]];
 return <Fig viewBox="0 0 300 372" label="למעלה מישור (111) בתוך תא FCC. למטה צפיפות מישורית בארבעה מישורים, והגבוהה ביותר היא (111) ב־FCC">
 {panel(8,168)}
 <polygon points={`${V.x.x},${V.x.y} ${V.y.x},${V.y.y} ${V.z.x},${V.z.y}`} fill={gold} opacity=".16"/>
 {edges.map(([a,b])=>e(a,b))}
 <polygon points={`${V.x.x},${V.x.y} ${V.y.x},${V.y.y} ${V.z.x},${V.z.y}`} fill="none" stroke={gold} strokeWidth="2.8"/>
 <T palette={Paint} x={150} y={28} fill={Paint.ink} size={16}>מישור (111) בתא FCC</T>
 <T palette={Paint} x={232} y={64} ltr fill={gold} size={16}>(111)</T>

 {panel(186,178)}
 <T palette={Paint} x={150} y={210} fill={Paint.ink} size={15}>אטומים ליחידת שטח</T>
 {rows.map(([label,value,v],i)=>{
  const y=222+i*34,w=v*54;
  const hot=label==='FCC (111)';
  return <g key={label}>
   <T palette={Paint} x={22} y={y+2} anchor="start" fill={Paint.ink} size={14}>{label}</T>
   <rect x={22} y={y+8} width={w} height={16} rx="4" fill={hot?gold:cyan} opacity={hot?'.95':'.75'}/>
   <T palette={Paint} x={26+w} y={y+21} ltr anchor="start" fill={Paint.mut} size={14}>{value}</T>
  </g>})}
 </Fig>}

export const ss15Figures={'ss15-bond':Bond,'ss15-slip':Slip};
export const ss15Schematic=new Set(['ss15-bond','ss15-slip']);
