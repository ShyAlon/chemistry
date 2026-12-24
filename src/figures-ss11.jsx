import {bidiElement} from './bidi-react.js';
import React from 'react';
import {C,T,L,Arrow,Dot,Fig,figurePalette as Paint} from './figures-core.jsx';
import {series} from './figure-series.js';
import {AnimatedFigure} from './anim-core.jsx';

const GOLD='#f0c978';
const V=(x,y)=>[x,y];
const cube=(i,j,k)=>V(69+151*i+90*j,243-151*k-52*j);
const edges=[[[0,0,0],[1,0,0]],[[0,0,0],[0,1,0]],[[0,0,0],[0,0,1]],[[1,0,0],[1,1,0]],[[1,0,0],[1,0,1]],[[0,1,0],[1,1,0]],[[0,1,0],[0,1,1]],[[0,0,1],[1,0,1]],[[0,0,1],[0,1,1]],[[1,1,0],[1,1,1]],[[1,0,1],[1,1,1]],[[0,1,1],[1,1,1]]];
const line=(a,b,p={})=><L x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} {...p}/>;
const arrow=(a,b,id,stroke)=><Arrow x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} id={id} stroke={stroke}/>;
const mark=(v)=><Dot cx={v[0]} cy={v[1]} r={6} fill={series('amber',GOLD)}/>;
const text=(v,s,p={})=><T x={v[0]} y={v[1]} size={20} palette={Paint} {...p}>{s}</T>;
function millerFrame(_,{accent:legacyAccent,stage}){
  const accent=series('teal',legacyAccent);
 const o=cube(0,0,0),a=cube(1,0,0),c2=cube(0,0,.5),b=cube(0,1,0),c=cube(0,0,1);
 const plane=[a,cube(1,1,0),cube(0,1,.5),c2].map(v=>v.join(',')).join(' ');
 return <>
  {edges.map(([a,b],i)=>line(cube(...a),cube(...b),{key:i,stroke:Paint.mut,w:1.5}))}
  {arrow(o,cube(1.17,0,0),'ss11-a',Paint.soft)}{arrow(o,cube(0,1.15,0),'ss11-b',Paint.soft)}{arrow(o,cube(0,0,1.14),'ss11-c',Paint.soft)}
  {text(V(a[0]+34,a[1]+9),'a',{ltr:true})}{text(V(b[0]+19,b[1]-11),'b',{ltr:true})}{text(V(c[0]-17,c[1]-22),'c',{ltr:true})}
  {text(V(419,67),'(102)',{ltr:true,size:32,fill:accent,weight:'bold'})}
  {stage>=1&&<>{mark(a)}{mark(c2)}{text(V(419,116),'חיתוך: a',{fill:series('amber',GOLD)})}{text(V(419,149),'חיתוך: c/2',{fill:series('amber',GOLD)})}</>}
  {stage>=2&&<><polygon points={plane} fill={accent} fillOpacity={0.27} stroke={accent} strokeWidth={2}/>{mark(a)}{mark(c2)}{text(V(419,196),'מקביל לציר b',{fill:Paint.ink})}{text(V(419,228),'(1, ∞, ½)',{ltr:true,fill:Paint.ink})}</>}
 </>;
}
export const miller102Spec={id:'miller-102',mode:'timeline',duration:5,poster:0,viewBox:'0 -44 560 329',label:'קובייה עם שלושה צירים; עברו בשלבים כדי למצוא ולהמחיש את החיתוכים של מישור (102).',stages:[{at:0,label:'1. הקובייה והמדדים'},{at:.36,label:'2. חיתוכים: a ו־c/2'},{at:.68,label:'3. המישור מקביל ל־b'}],frame:millerFrame};
const Miller102=({accent})=><AnimatedFigure spec={miller102Spec} accent={accent}/>;

function PlaneSets({accent:legacyAccent}){
  const accent=series('teal',legacyAccent);
 const band=(x,xs,idx,gap)=> <g>
  <rect x={x} y={61} width={172} height={117} fill="none" stroke={Paint.soft} strokeWidth={2}/>
  {xs.map(v=>line(V(x+v,61),V(x+v,178),{key:v,stroke:accent,w:5}))}
  {text(V(x+86,44),idx,{ltr:true,fill:Paint.ink,size:27,weight:'bold'})}
  {arrow(V(x+4,208),V(x+(xs[1]??172)-4,208),`ss11-gap-${x}`,series('amber',GOLD))}
  {text(V(x+(xs[1]??172)/2,241),gap,{ltr:true,fill:series('amber',GOLD),size:24})}
 </g>;
 return <Fig label="חתך של שני מערכי מישורים מקבילים. המרווח במערך (100) הוא a ובמערך (200) הוא a/2." viewBox="0 -55 560 323">
  {band(54,[0,172],'(100)','d = a')}{band(334,[0,86,172],'(200)','d = a/2')}
 </Fig>;
}

const theta=Math.PI*25/180,dy=86,dx=178,ux=Math.cos(theta),uy=Math.sin(theta),rise=dx*Math.tan(theta);
const ray1=V(275,120),ray2=V(275,120+dy);
const entry=p=>V(p[0]-dx,p[1]-rise),exit=p=>V(p[0]+dx,p[1]-rise);
const projection=dy*uy;
const inMark=V(ray2[0]-projection*ux,ray2[1]-projection*uy),outMark=V(ray2[0]+projection*ux,ray2[1]-projection*uy);
function braggFrame(_,{accent:legacyAccent,stage}){
  const accent=series('blue',legacyAccent);
 return <>
  {line(V(38,ray1[1]),V(520,ray1[1]),{stroke:Paint.mut,w:2,dash:'6 5'})}
  {line(V(38,ray2[1]),V(520,ray2[1]),{stroke:Paint.mut,w:2,dash:'6 5'})}
  {line(V(57,ray1[1]),V(57,ray2[1]),{stroke:Paint.soft,w:2})}
  {text(V(45,170),'d',{ltr:true,fill:Paint.ink,size:24})}
  {line(entry(ray1),ray1,{stroke:accent,w:3})}{arrow(ray1,exit(ray1),'bragg-upper',accent)}
  {line(entry(ray2),ray2,{stroke:accent,w:3})}{arrow(ray2,exit(ray2),'bragg-lower',accent)}
  <path d={`M ${ray1[0]-55} ${ray1[1]} A 55 55 0 0 1 ${ray1[0]-55*ux} ${ray1[1]-55*uy}`} fill="none" stroke={series('amber',GOLD)} strokeWidth={2}/>
  {text(V(198,110),'θ',{ltr:true,fill:series('amber',GOLD),size:23})}
  {stage>=1&&<>
   {line(ray1,inMark,{stroke:Paint.soft,w:2,dash:'5 5'})}{line(ray1,outMark,{stroke:Paint.soft,w:2,dash:'5 5'})}
   {line(inMark,ray2,{stroke:series('amber',GOLD),w:6})}{line(ray2,outMark,{stroke:series('amber',GOLD),w:6})}
   {text(V(188,218),'d sin θ',{ltr:true,fill:series('amber',GOLD),size:21})}{text(V(362,218),'d sin θ',{ltr:true,fill:series('amber',GOLD),size:21})}
  </>}
  {stage>=2&&<>{text(V(280,263),'ΔL = 2d sin θ',{ltr:true,size:27,fill:series('amber',GOLD),weight:'bold'})}{text(V(280,293),'התאבכות בונה כאשר ΔL = nλ',{size:22,fill:Paint.ink})}</>}
 </>;
}
export const braggPathSpec={id:'bragg-path-difference',mode:'timeline',duration:6,poster:0,viewBox:'0 -72 560 383',label:'קרניים מתפזרות משני מישורים מקבילים. הזווית θ נמדדת ביחס למישור. עברו בשלבים כדי לזהות את תוספת הדרך.',stages:[{at:0,label:'1. שתי הקרניים וזווית הפגיעה'},{at:.38,label:'2. שני קטעים, כל אחד באורך d·sin θ'},{at:.72,label:'3. חיזוק כאשר הפרש הדרך הוא nλ'}],frame:braggFrame};
const BraggPath=({accent})=><AnimatedFigure spec={braggPathSpec} accent={accent}/>;
export const ss11Figures={'miller-102':Miller102,'plane-spacing-sets':PlaneSets,'bragg-path-difference':BraggPath};
export const ss11Schematic=new Set(['plane-spacing-sets']);
