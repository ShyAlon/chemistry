// Required: the JSX transform in this repo emits bidiElement calls for text, so every JSX file imports it.
import {bidiElement} from '../bidi-react.js';
import React from 'react';
import {C,T,L} from '../figures-core.jsx';

// MO energy diagram: AO columns at the sides (the more electronegative atom lower), MO levels in the middle.
const W=300,GAP=56,X0=150,AOW=46,HALF=22,OFF=32;
export function MoDiagram({r}){
 const n=r.levels.length;
 const H=n*GAP;
 const rowY=i=>H-30-i*GAP;
 const period1=r.period===1;
 const sIdx=period1?[0,1]:[0,1],pIdx=period1?[]:[2,3,4,5];
 const mid=idx=>idx.reduce((s,i)=>s+rowY(i),0)/idx.length;
 const shift=atom=>r.homo?0:atom===r.lower?18:-18;
 const accent='#7fd6ff';
 const aoLabel=(atom,k)=>`${atom} ${k}`;
 const sides=[{atom:r.a,x:4,left:true},{atom:r.b,x:W-4-AOW,left:false}];
 const aos=[];
 for(const s of sides){
  aos.push({s,k:period1?'1s':'2s',y:mid(sIdx)+shift(s.atom),idx:sIdx});
  if(!period1)aos.push({s,k:'2p',y:mid(pIdx)+shift(s.atom),idx:pIdx});
 }
 const ext=l=>l.n===2?[X0-OFF-HALF,X0+OFF+HALF]:[X0-HALF,X0+HALF];
 const aria=`דיאגרמת אורביטלים מולקולריים של ${r.formula}: ${r.config}, סדר קשר ${r.bo}, ${r.magnetic}`;
 return <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={aria} className="mo-svg">
  {aos.map((a,i)=>a.idx.map(j=>{
   const l=r.levels[j];const [lo,hi]=ext(l);
   const toX=a.s.left?lo-4:hi+4;
   return <L key={i+'-'+j} x1={a.s.left?a.s.x+AOW:a.s.x} y1={a.y} x2={toX} y2={rowY(j)} stroke={C.dim} w={1} dash="3 4" opacity={0.5}/>;
  }))}
  {aos.map((a,i)=><g key={'ao'+i}>
   <L x1={a.s.x} y1={a.y} x2={a.s.x+AOW} y2={a.y} stroke={C.mut} w={2}/>
   <T x={a.s.x+AOW/2} y={a.y-8} size={19} fill={C.mut} ltr>{aoLabel(a.s.atom,a.k)}</T>
  </g>)}
  {r.levels.map((l,i)=>l.orbitals.map((o,k)=>{
   const cx=l.n===2?(k?X0+OFF:X0-OFF):X0;
   const x1=cx-HALF,x2=cx+HALF,y=rowY(i);
   const e=(o.up?'↑':'')+(o.down?'↓':'');
   return <g key={l.id+k}>
    <L x1={x1} y1={y} x2={x2} y2={y} stroke={C.ink} w={2.4}/>
    {e&&<T x={cx} y={y-7} size={22} fill={accent} ltr>{e}</T>}
   </g>;
  }))}
  {r.levels.map((l,i)=><T key={'lb'+i} x={X0} y={rowY(i)+21} size={19} fill={C.mut} ltr>{l.label}</T>)}
 </svg>;
}
