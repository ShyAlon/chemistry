import {bidiElement} from './bidi-react.js';
import React from 'react';
import {C,T,L} from './figures-core.jsx';
// VSEPR geometry figures for the Lewis/VSEPR topic. Original static artwork: ball-and-stick drawings in a
// light oblique projection. Bonds are lines to atoms, lone pairs are shaded lobes.
const S=0.8660254,H=0.5;
const TV=[[0.816,0.577,0],[-0.816,0.577,0],[0,-0.577,-0.816],[0,-0.577,0.816]];
const EQ=[[S,0,H],[-S,0,H],[0,0,-1]];
const proj=([x,y,z],s,cx,cy)=>[cx+s*(x+0.62*z),cy-s*(y+0.46*z)];
function Shape({cx,cy,s=52,bonds,lps=[],accent,title,formula,angle,example}){
 const items=[...bonds.map(v=>({v,k:'b'})),...lps.map(v=>({v,k:'l'}))].sort((a,b)=>a.v[2]-b.v[2]);
 return <g>
  {items.map((it,i)=>{
   const [x,y]=proj(it.v,s,cx,cy);
   if(it.k==='l'){
    const [lx,ly]=proj(it.v.map(c=>c*0.62),s,cx,cy);
    const ang=Math.atan2(ly-cy,lx-cx)*180/Math.PI;
    return <g key={i}><g transform={`rotate(${ang} ${lx} ${ly})`}><ellipse cx={lx+4} cy={ly} rx={15} ry={9} fill={C.warn} opacity={0.28} stroke={C.warn} strokeWidth={1.2}/></g><circle cx={lx} cy={ly} r={2.4} fill={C.warn}/><circle cx={lx+Math.cos(ang*Math.PI/180)*8} cy={ly+Math.sin(ang*Math.PI/180)*8} r={2.4} fill={C.warn}/></g>;
   }
   const depth=(it.v[2]+1)/2;
   const z=it.v[2],dx=x-cx,dy=y-cy,n=Math.hypot(dx,dy)||1,px=-dy/n*5,py=dx/n*5;
   const bond=z>0.3?<polygon points={`${cx},${cy} ${x+px},${y+py} ${x-px},${y-py}`} fill={C.mut}/>:z<-0.3?<L x1={cx} y1={cy} x2={x} y2={y} stroke={C.mut} w={2.4} dash="4 3"/>:<L x1={cx} y1={cy} x2={x} y2={y} stroke={C.mut} w={3}/>;
   return <g key={i}>{bond}<circle cx={x} cy={y} r={9+2*depth} fill={C.soft} stroke={accent} strokeWidth={1.8}/></g>;
  })}
  <circle cx={cx} cy={cy} r={12} fill={accent} stroke={C.ink} strokeWidth={1.5}/>
  <T x={cx} y={cy+78} size={15} fill={C.ink}>{title}</T>
  <T x={cx} y={cy+97} size={13} fill={accent} ltr>{formula+(angle?' · '+angle:'')}</T>
  {example?<T x={cx} y={cy+114} size={13} fill={C.mut} ltr>{example}</T>:null}
 </g>;
}
const Grid=({accent,label,panels,viewH})=>
 <svg viewBox={`0 0 360 ${viewH}`} role="img" aria-label={label} className="fig-svg">
  {panels.map((p,i)=><Shape key={i} accent={accent} cx={270-180*(i%2)} cy={78+190*Math.floor(i/2)} {...p}/>)}
 </svg>;
const eq3=[[0,1,0],[-S,-H,0],[S,-H,0]];
export const Vsepr23=({accent})=><Grid accent={accent} viewH={200+190} label="שלוש צורות מולקולריות עם שתיים או שלוש קבוצות אלקטרונים: ליניארית, מישורית משולשת ומכופפת" panels={[
 {bonds:[[-1,0,0],[1,0,0]],title:'ליניארית',formula:'AX₂',angle:'180°',example:'CO₂'},
 {bonds:eq3,title:'מישורית משולשת',formula:'AX₃',angle:'120°',example:'BF₃'},
 {bonds:[[-S,-H,0],[S,-H,0]],lps:[[0,1,0]],title:'מכופפת',formula:'AX₂E',angle:'<120°',example:'SO₂'},
]}/>;
export const Vsepr4=({accent})=><Grid accent={accent} viewH={200+190} label="שלוש צורות מולקולריות עם ארבע קבוצות אלקטרונים: טטראדרית, פירמידה משולשת ומכופפת" panels={[
 {bonds:TV,title:'טטראדרית',formula:'AX₄',angle:'109.5°',example:'CH₄'},
 {bonds:[TV[0],TV[2],TV[3]],lps:[TV[1]],title:'פירמידה משולשת',formula:'AX₃E',angle:'≈107°',example:'NH₃'},
 {bonds:[TV[0],TV[1]],lps:[TV[2],TV[3]],title:'מכופפת',formula:'AX₂E₂',angle:'≈104.5°',example:'H₂O'},
]}/>;
const AX=[[0,1,0],[0,-1,0]];
export const Vsepr5=({accent})=><Grid accent={accent} viewH={200+190} label="ארבע צורות מולקולריות עם חמש קבוצות אלקטרונים: דו־פירמידה משולשת, נדנדה, צורת T וליניארית" panels={[
 {bonds:[...AX,...EQ],title:'דו־פירמידה משולשת',formula:'AX₅',example:'PCl₅'},
 {bonds:[...AX,EQ[1],EQ[2]],lps:[EQ[0]],title:'נדנדה',formula:'AX₄E',example:'SF₄'},
 {bonds:[...AX,EQ[0]],lps:[EQ[1],EQ[2]],title:'צורת T\u200F',formula:'AX₃E₂',example:'ClF₃'},
 {bonds:AX,lps:EQ,title:'ליניארית',formula:'AX₂E₃',angle:'180°',example:'XeF₂'},
]}/>;
export const Vsepr6=({accent})=><Grid accent={accent} viewH={200+190} label="שלוש צורות מולקולריות עם שש קבוצות אלקטרונים: אוקטהדרלית, פירמידה מרובעת ומישורית מרובעת" panels={[
 {bonds:[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]],title:'אוקטהדרלית',formula:'AX₆',angle:'90°',example:'SF₆'},
 {bonds:[[1,0,0],[-1,0,0],[0,1,0],[0,0,1],[0,0,-1]],lps:[[0,-1,0]],title:'פירמידה מרובעת',formula:'AX₅E',example:'BrF₅'},
 {bonds:[[1,0,0],[-1,0,0],[0,0,1],[0,0,-1]],lps:[[0,1,0],[0,-1,0]],title:'מישורית מרובעת',formula:'AX₄E₂',angle:'90°',example:'XeF₄'},
]}/>;
export const vseprFigures={'vsepr-2-3':Vsepr23,'vsepr-4':Vsepr4,'vsepr-5':Vsepr5,'vsepr-6':Vsepr6};
