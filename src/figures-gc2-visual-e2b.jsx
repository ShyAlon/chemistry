import {bidiElement} from './bidi-react.js';
import React from 'react';
import {C,T,L,Dot,Fig,Curve} from './figures-core.jsx';
import {AnimatedFigure,seg,lerp} from './anim-core.jsx';
// Equilibrium II, second set of visuals: the summary table for the exothermic heterogeneous reaction, and how the
// effect of a volume change depends on the change in gas moles. Numbers follow the lesson's own reactions.

const GREEN='#4ed97a',BLUE='#8fb5ff',AMBER='#f2c14e',RED='#f08a8a';

// A(s) + 2B(g) <=> C(s) + D(g) + heat, Q = [D]/[B]^2. r = log2(Q/K) right after the change, dir = 1 forward, -1 back.
export const STRESSES=[
 {n:'הכפלת הריכוז של B',r:-2,dir:1,why:'הערך הנוכחי קטן מהקבוע, ולכן התגובה קדימה'},
 {n:'הורדת הריכוז של B לחצי',r:2,dir:-1,why:'הערך הנוכחי גדול מהקבוע, ולכן התגובה אחורה'},
 {n:'הכפלת הריכוז של D',r:1,dir:-1,why:'הערך הנוכחי גדול מהקבוע, ולכן התגובה אחורה'},
 {n:'הורדת הריכוז של D לחצי',r:-1,dir:1,why:'הערך הנוכחי קטן מהקבוע, ולכן התגובה קדימה'},
 {n:'דחיסה לחצי נפח',r:-1,dir:1,why:'משמאל שני מולי גז ומימין מול אחד, ולכן הערך הנוכחי קטן מהקבוע'},
 {n:'הרחבה לפי שניים בנפח',r:1,dir:-1,why:'משמאל שני מולי גז ומימין מול אחד, ולכן הערך הנוכחי גדול מהקבוע'},
 {n:'חימום',r:1,dir:-1,temp:true,why:'התגובה קדימה אקסותרמית, לכן בחימום הקבוע קטן, והערך הנוכחי גדול ממנו'},
 {n:'קירור',r:-1,dir:1,temp:true,why:'התגובה קדימה אקסותרמית, לכן בקירור הקבוע גדל, והערך הנוכחי קטן ממנו'},
 {n:'הוספת מוצק A',r:0,dir:0,why:'מוצק טהור אינו נכנס לביטוי, ולכן אין הסטה'},
 {n:'הוספת קטליזטור',r:0,dir:0,why:'הערך הנוכחי והקבוע לא משתנים, ורק הזמן להגיע לשיווי משקל מתקצר'}
];
export const pickStress=k=>STRESSES[Math.max(1,Math.min(STRESSES.length,Math.round(k)))-1];
const DIRTXT={1:'ימינה, לכיוון תוצרים',[-1]:'שמאלה, לכיוון מגיבים',0:'אין הסטה'};
function stressFrame(t,{accent,params}){
  const d=pickStress(params.s),p=seg(t,0.1,0.5),q=seg(t,0.5,0.95);
  const X0=100,W=360,X=r=>X0+(r+2)/4*W,Y=140,mk=lerp(0,d.r,p);
  return <>
    <T x={280} y={-10} size={13} fill={C.ink}>איך ההפרעה משפיעה על שיווי המשקל?</T>
    <T x={280} y={16} ltr size={13} fill={BLUE}>A(s) + 2B(g) ⇌ C(s) + D(g)   {'ΔH < 0'}</T>
    <T x={280} y={50} size={15} fill={AMBER}>{d.n}</T>
    <L x1={X0} y1={Y} x2={X0+W} y2={Y} stroke={C.line}/>
    {[[-2,'¼'],[-1,'½'],[0,'1'],[1,'2'],[2,'4']].map(([r,s])=><g key={r}><L x1={X(r)} y1={Y-4} x2={X(r)} y2={Y+4} stroke={C.line}/><T x={X(r)} y={Y+20} ltr size={11} fill={C.mut}>{s}</T></g>)}
    <L x1={X(0)} y1={Y-28} x2={X(0)} y2={Y+4} stroke={C.dim} dash="3 3"/>
    <T x={X(0)} y={Y-38} ltr size={11} fill={C.mut}>Q = K</T>
    <T x={280} y={Y+44} ltr size={11} fill={C.mut}>Q / K</T>
    {p>0.05&&<Dot cx={X(mk)} cy={Y} r={7} fill={d.r===0?C.mut:d.r<0?BLUE:RED}/>}
    {p>0.9&&d.temp&&<T x={280} y={Y+64} size={11} fill={C.mut}>בשינוי טמפרטורה הקבוע עצמו משתנה, והציר איכותי</T>}
    {q>0.1&&<>
      <rect x={110} y={212} width={130} height={36} rx={8} fill={C.soft} stroke={d.dir<0?GREEN:C.line} strokeWidth={d.dir<0?2:1}/>
      <rect x={320} y={212} width={130} height={36} rx={8} fill={C.soft} stroke={d.dir>0?GREEN:C.line} strokeWidth={d.dir>0?2:1}/>
      <T x={175} y={235} ltr size={13} fill={C.ink}>A(s) + 2B(g)</T>
      <T x={385} y={235} ltr size={13} fill={C.ink}>C(s) + D(g)</T>
      <T x={280} y={236} ltr size={16} fill={d.dir===0?C.mut:GREEN}>{d.dir>0?'→':d.dir<0?'←':'='}</T>
      <T x={280} y={266} size={13} fill={d.dir===0?C.mut:GREEN}>{DIRTXT[d.dir]}</T></>}
    {q>0.5&&<T x={280} y={290} size={11} fill={C.mut}>{d.why}</T>}
  </>;
}
export const stressSpec={
  id:'eq-stress-table',mode:'timeline',duration:6,viewBox:'0 -26 560 320',
  label:o=>{const d=pickStress(o.s);return `${d.n}: ${DIRTXT[d.dir]}. ${d.why}.`},
  stages:[{at:0,label:'1. ההפרעה'},{at:0.1,label:'2. Q מול K'},{at:0.5,label:'3. ההסטה'}],
  params:[{id:'s',label:'הפרעה (1 עד 10)',min:1,max:10,step:1,value:5}],
  frame:(t,o)=>stressFrame(t,o)
};
export const EqStressTable=({accent})=><AnimatedFigure spec={stressSpec} accent={accent}/>;

// Volume change and the change in gas moles: with every concentration scaled by c = 1/v, Q/K = c^dn.
export const VOLUME_RXN=[
 {name:'N₂O₄(g) ⇌ 2NO₂(g)',dn:1,moles:'1 → 2'},
 {name:'N₂(g) + 3H₂(g) ⇌ 2NH₃(g)',dn:-2,moles:'4 → 2'},
 {name:'A(g) + B(g) ⇌ 2C(g)',dn:0,moles:'2 → 2'}
];
export const volumeRatio=(v,dn)=>Math.pow(1/Math.max(0.25,Number(v)),dn);
export const volumeDir=(v,dn)=>{const r=volumeRatio(v,dn);return Math.abs(r-1)<1e-9?0:r<1?1:-1};
const fr=r=>r>=1?String(Number(r.toPrecision(3))):'1/'+String(Number((1/r).toPrecision(3)));
function volumeFrame(t,{accent,params}){
  const v=params.v,p=seg(t,0.1,0.5),q=seg(t,0.5,0.95),CX=340,S=32;
  return <>
    <T x={280} y={-10} size={13} fill={C.ink}>איך שינוי נפח משפיע על שלוש תגובות בגז?</T>
    <T x={280} y={14} size={12} fill={C.mut}>הנפח החדש: {Number(v).toFixed(2)} מהנפח המקורי</T>
    <L x1={CX} y1={32} x2={CX} y2={226} stroke={C.dim} dash="3 3"/>
    <T x={CX} y={246} ltr size={11} fill={C.mut}>Q = K</T>
    {VOLUME_RXN.map((r,i)=>{const y=70+i*64,lg=Math.max(-3,Math.min(3,Math.log2(volumeRatio(v,r.dn)))),w=lerp(0,lg,p)*S,dir=volumeDir(v,r.dn);return <g key={i}>
      <T x={115} y={y} ltr size={13} fill={C.ink}>{r.name}</T>
      <T x={115} y={y+20} ltr size={11} fill={C.mut}>{r.moles}</T>
      <rect x={w>=0?CX:CX+w} y={y-14} width={Math.abs(w)} height={22} fill={lg<0?BLUE:RED} opacity={0.85} rx={2}/>
      {p>0.8&&<T x={CX+(lg>=0?Math.abs(w)+30:-Math.abs(w)-30)} y={y+2} ltr size={11} fill={C.ink}>{fr(volumeRatio(v,r.dn))}</T>}
      {q>0.2&&<T x={500} y={y+2} size={12} fill={dir===0?C.mut:GREEN}>{dir>0?'קדימה':dir<0?'אחורה':'אין הסטה'}</T>}</g>})}
    <T x={100} y={30} size={11} fill={C.mut}>מולי גז</T>
    <T x={500} y={30} size={11} fill={C.mut}>הסטה</T>
    {q>0.6&&<T x={280} y={272} size={12} fill={C.mut}>דחיסה מזיזה לכיוון פחות מולי גז, והרחבה לכיוון יותר</T>}
  </>;
}
export const volumeSpec={
  id:'eq-volume-moles',mode:'timeline',duration:6,viewBox:'0 -26 560 310',
  label:o=>`נפח יחסי ${Number(o.v).toFixed(2)}: ${VOLUME_RXN.map(r=>`${r.name} Q/K ${fr(volumeRatio(o.v,r.dn))}`).join('; ')}.`,
  stages:[{at:0,label:'1. שינוי הנפח'},{at:0.1,label:'2. Q מול K'},{at:0.5,label:'3. ההסטה'}],
  params:[{id:'v',label:'נפח יחסי (1 = מקורי)',min:0.5,max:2,step:0.25,value:0.5}],
  frame:(t,o)=>volumeFrame(t,o)
};
export const EqVolumeMoles=({accent})=><AnimatedFigure spec={volumeSpec} accent={accent}/>;

export const gc2E2bFigures={'eq-stress-table':EqStressTable,'eq-volume-moles':EqVolumeMoles};
export const gc2E2bSchematic=new Set([]);
