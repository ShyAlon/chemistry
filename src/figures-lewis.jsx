import {orbitalGuideFigures} from './figures-orbital-guide.jsx';
import {bidiElement} from './bidi-react.js';
import React from 'react';
import {C,T,L} from './figures-core.jsx';
import {bondFigures} from './figures-bond.jsx';
// Inorganic Lewis figure kept in its own file. Ozone resonance, drawn from the standard Lewis structure of O3 (original artwork).
const Dots=({x,y,dx=0,dy=-1,fill})=>{const px=-dy,py=dx;return <g fill={fill}><circle cx={x+dx*22+px*5} cy={y+dy*22+py*5} r={2.6}/><circle cx={x+dx*22-px*5} cy={y+dy*22-py*5} r={2.6}/></g>};
function Ozone({x,y,flip,accent}){
 // atoms at (x-60,y+25), (x,y-25), (x+60,y+25); left=O or O-, centre O+, right
 const a=[x-62,y+28],b=[x,y-28],c=[x+62,y+28];
 const dbl=flip?[b,c]:[a,b],sgl=flip?[a,b]:[b,c];
 const off=(p,q,o)=>{const dx=q[0]-p[0],dy=q[1]-p[1],n=Math.hypot(dx,dy),ox=-dy/n*o,oy=dx/n*o;return [p[0]+ox,p[1]+oy,q[0]+ox,q[1]+oy]};
 const sh=(p,q)=>{const dx=q[0]-p[0],dy=q[1]-p[1],n=Math.hypot(dx,dy),k=16/n;return [[p[0]+dx*k,p[1]+dy*k],[q[0]-dx*k,q[1]-dy*k]]};
 const [s1,s2]=sh(...sgl),[d1,d2]=sh(...dbl);
 const e1=off(d1,d2,3.5),e2=off(d1,d2,-3.5);
 return <g>
  <L x1={s1[0]} y1={s1[1]} x2={s2[0]} y2={s2[1]} stroke={C.ink} w={2.4}/>
  <L x1={e1[0]} y1={e1[1]} x2={e1[2]} y2={e1[3]} stroke={C.ink} w={2.4}/><L x1={e2[0]} y1={e2[1]} x2={e2[2]} y2={e2[3]} stroke={C.ink} w={2.4}/>
  {[a,b,c].map((p,i)=><T key={i} x={p[0]} y={p[1]+8} size={24} fill={C.ink} ltr>O</T>)}
  <Dots x={b[0]} y={b[1]} dx={0} dy={-1} fill={accent}/>
  {flip?<><Dots x={a[0]} y={a[1]} dx={-1} dy={0} fill={accent}/><Dots x={a[0]} y={a[1]} dx={0} dy={1} fill={accent}/><Dots x={a[0]} y={a[1]} dx={0} dy={-1} fill={accent}/><Dots x={c[0]} y={c[1]} dx={1} dy={0} fill={accent}/><Dots x={c[0]} y={c[1]} dx={0} dy={1} fill={accent}/></>:<><Dots x={c[0]} y={c[1]} dx={1} dy={0} fill={accent}/><Dots x={c[0]} y={c[1]} dx={0} dy={1} fill={accent}/><Dots x={c[0]} y={c[1]} dx={0} dy={-1} fill={accent}/><Dots x={a[0]} y={a[1]} dx={-1} dy={0} fill={accent}/><Dots x={a[0]} y={a[1]} dx={0} dy={1} fill={accent}/></>}
  <T x={b[0]+20} y={b[1]-12} size={16} fill={C.warn} ltr>+</T>
  <T x={(flip?a:c)[0]+(flip?-18:18)} y={(flip?a:c)[1]-16} size={16} fill={C.warn} ltr>−</T>
 </g>;
}
export function LewisResonance({accent}){
 return <svg viewBox="0 -80 520 270" role="img" aria-label="שני מבני רזוננס של אוזון O3. בכל מבנה קשר כפול אחד וקשר יחיד אחד, ובמציאות שני הקשרים שווים בסדר קשר 1.5" className="fig-svg">
  <Ozone x={110} y={70} accent={accent}/>
  <T x={260} y={85} size={34} fill={C.mut} ltr>↔</T>
  <Ozone x={410} y={70} flip accent={accent}/>
  <T x={260} y={165} size={18} fill={C.ink} ltr>{'bond order O–O = 1.5'}</T>
 </svg>;
}
export const lewisFigures={...orbitalGuideFigures,'lewis-resonance':LewisResonance,...bondFigures};
