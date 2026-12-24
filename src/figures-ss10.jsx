import {bidiElement} from './bidi-react.js';
import React from 'react';
import {C,T,L,Arrow,Dot,Box,Fig,figurePalette as Paint} from './figures-core.jsx';
import {series,figureSurface} from './figure-series.js';
import {AnimatedFigure,seg} from './anim-core.jsx';

// Original didactic drawings for SS10 (cubic lattices and Miller indices).
// Concepts follow the lessons and public references; no lecture artwork is reproduced.
// Numbers come from the lessons: APF pi/6 ~ 52.4% (SC), pi*sqrt(3)/8 ~ 68% (BCC),
// pi/(3*sqrt(2)) ~ 74% (FCC); contact relations a = 2r, sqrt(3)a = 4r, sqrt(2)a = 4r.

const ACC='#7aa7f0',HOT='#f0c978';

// Oblique projection of a unit cell: screen point of lattice coordinate (i,j,k).
// x to the right, y back and up, z vertically up.
const PX=(o,i,j,k)=>o.x+o.s*i+o.d*j;
const PY=(o,i,j,k)=>o.y+o.s*(1-k)-o.e*j;

function Cell({o,palette=C,children}){
  const P=(i,j,k)=>({x:PX(o,i,j,k),y:PY(o,i,j,k)});
  const edges=[[[0,0,0],[1,0,0]],[[0,0,0],[0,0,1]],[[1,0,0],[1,0,1]],[[0,0,1],[1,0,1]],
    [[0,0,0],[0,1,0]],[[1,0,0],[1,1,0]],[[0,0,1],[0,1,1]],[[1,0,1],[1,1,1]],
    [[0,1,0],[1,1,0]],[[0,1,0],[0,1,1]],[[1,1,0],[1,1,1]],[[0,1,1],[1,1,1]]];
  return <g>
    {edges.map(([a,b],i)=>{const p1=P(...a),p2=P(...b);return <L key={i} x1={p1.x} y1={p1.y} x2={p2.x} y2={p2.y} stroke={palette.mut} w={1.5}/>})}
    {children(P)}
  </g>;
}

const LATTICES=[
  {name:'קובייה פשוטה SC',n:'N = 1',cn:'CN = 6',touch:'מגע לאורך המקצוע',rel:'a = 2r',
   atoms:P=>[[0,0,0],[1,0,0],[0,0,1],[1,0,1],[0,1,0],[1,1,0],[0,1,1],[1,1,1]].map(q=>P(...q)),
   contact:P=>[P(0,0,0),P(1,0,0)]},
  {name:'קובייה מרוכזת גוף BCC',n:'N = 2',cn:'CN = 8',touch:'מגע לאורך אלכסון הגוף',rel:'√3·a = 4r',
   atoms:P=>[[[0,0,0],[1,0,0],[0,0,1],[1,0,1],[0,1,0],[1,1,0],[0,1,1],[1,1,1]].map(q=>P(...q)),[P(0.5,0.5,0.5)]].flat(),
   contact:P=>[P(0,0,0),P(1,1,1)]},
  {name:'קובייה מרוכזת פאות FCC',n:'N = 4',cn:'CN = 12',touch:'מגע לאורך אלכסון הפאה',rel:'√2·a = 4r',
   atoms:P=>[[[0,0,0],[1,0,0],[0,0,1],[1,0,1],[0,1,0],[1,1,0],[0,1,1],[1,1,1]].map(q=>P(...q)),
     [P(0.5,0.5,0),P(0.5,0.5,1),P(0,0.5,0.5),P(1,0.5,0.5),P(0.5,0,0.5),P(0.5,1,0.5)]].flat(),
   contact:P=>[P(0,0,0),P(1,0,1)]}
];

function cellsFrame(t,{accent,params}){
  const i=Math.max(0,Math.min(2,Math.round(params.l))),lat=LATTICES[i];
  const o={x:150,y:83,s:190,d:66,e:47};
  const contact=`var(--figure-s-band, ${HOT})`, formula=`var(--figure-action, ${HOT})`, atom=`var(--figure-surface, ${ACC})`, atomEdge='var(--figure-ink, #0d1523)';
  const count=`var(--figure-action, ${accent})`;
  return <>
    <T x={250} y={-8} size={22} fill={Paint.ink}>{lat.name}</T>
    <Cell o={o} palette={Paint}>{P=>{
      const [a,b]=lat.contact(P);
      return <>
        <L x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke={contact} w={3.5} dash="7 5"/>
        {lat.atoms(P).map((p,j)=><Dot key={j} cx={p.x} cy={p.y} r={13} fill={atom} stroke={atomEdge}/>)}
      </>;
    }}</Cell>
    <T x={139} y={315} size={19} fill={Paint.mut}>אטומים בתא</T>
    <T x={408} y={315} size={19} fill={Paint.mut}>שכנים קרובים</T>
    <T x={139} y={344} size={23} ltr fill={count}>{lat.n}</T>
    <T x={408} y={344} size={23} ltr fill={count}>{lat.cn}</T>
    <T x={158} y={381} size={18} fill={Paint.ink}>{lat.touch}</T>
    <T x={408} y={381} size={22} ltr fill={formula}>{lat.rel}</T>
  </>;
}
export const cellsSpec={
  id:'cubic-cells',duration:4,viewBox:'0 -30 560 432',
  label:o=>{const lat=LATTICES[Math.max(0,Math.min(2,Math.round(o.l)))];return `תא היחידה של ${lat.name}: ${lat.n} אטומים בתא, ${lat.cn} שכנים קרובים, ${lat.touch}, והקשר ${lat.rel}. הקו המקווקו מסמן את כיוון המגע בין האטומים.`},
  stages:[{at:0,label:'תא היחידה'}],
  params:[{id:'l',label:'סוג הסריג (SC, BCC, FCC)',min:0,max:2,step:1,value:0,options:['SC','BCC','FCC']}],
  frame:(t,o)=>cellsFrame(t,o)
};
export const CubicCells=({accent})=><AnimatedFigure spec={cellsSpec} accent={accent}/>;

// Packing factors of the three cubic lattices, side by side (static, declarative).
export function PackingLadder({accent:legacyAccent}){
  const accent=series('teal',legacyAccent);
  const rows=[
    {name:'SC',apf:0.524,note:'מגע לאורך המקצוע',n:'N = 1, CN = 6'},
    {name:'BCC',apf:0.680,note:'מגע לאורך אלכסון הגוף',n:'N = 2, CN = 8'},
    {name:'FCC',apf:0.740,note:'מגע לאורך אלכסון הפאה',n:'N = 4, CN = 12'}
  ];
  return <Fig label="מקדמי האריזה של שלושת הסריגים הקובייתיים באותו רדיוס אטומי: קובייה פשוטה 52.4 אחוז, קובייה מרוכזת גוף 68 אחוז וקובייה מרוכזת פאות 74 אחוז. בכל שורה מצוינים מספר האטומים בתא, מספר הקואורדינציה וכיוון המגע" viewBox="0 0 560 278">
    {rows.map((r,i)=>{const y=59+i*68,w=r.apf*420;return <g key={r.name}>
      <T palette={Paint} x={56} y={y+21} size={20} ltr fill={accent} weight="bold">{r.name}</T>
      <Box palette={Paint} x={110} y={y} w={420} h={30} fill={figureSurface('#1b2940')} stroke="none" rx={5}/>
      <Box palette={Paint} x={110} y={y} w={w} h={30} fill={accent} stroke="none" rx={5} opacity={0.85}/>
      <T palette={Paint} x={151+w} y={y+21} size={19} ltr fill={Paint.ink}>{(r.apf*100).toFixed(1)}%</T>
      <T palette={Paint} x={110} y={y+52} size={18} anchor="start" ltr fill={Paint.mut}>{r.n}</T>
      <T palette={Paint} x={390} y={y+52} size={18} fill={Paint.mut}>{r.note}</T>
    </g>})}
    <T palette={Paint} x={280} y={272} size={17} fill={Paint.dim}>ההשוואה באותו רדיוס אטומי r</T>
  </Fig>;
}

export function CubicDirections({accent:legacyAccent}){
  const accent=series('teal',legacyAccent);
  const o={x:104,y:68,s:172,d:86,e:44};
  return <Fig label="שלושה וקטורים באותה מערכת צירים: מ-(1, 0, 0) ל-(1, 1, 0) הכיוון [010]; מ-(1, 0, 0) ל-(0, 1, 0) הכיוון [−1 1 0]; ומהראשית ל-(1, 1, 1) הכיוון [111]" viewBox="0 0 560 270">
    <Cell o={o} palette={Paint}>{P=>{
      const [o,x,y,z]=[P(0,0,0),P(1,0,0),P(0,1,0),P(0,0,1)];
      const draw=(a,b,color,id)=><Arrow x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke={color} id={id}/>;
      return <>
        {draw(x,P(1,1,0),series('green','#86d9a7'),'dir-a')}{draw(x,y,series('red','#f8aa92'),'dir-b')}{draw(o,P(1,1,1),accent,'dir-c')}
        <T palette={Paint} x={o.x-15} y={o.y+8} ltr>O</T><T palette={Paint} x={x.x+12} y={x.y+15} ltr>x</T><T palette={Paint} x={y.x-15} y={y.y-2} ltr>y</T><T palette={Paint} x={z.x-12} y={z.y-2} ltr>z</T>
      </>;
    }}</Cell>
    <T palette={Paint} x={470} y={96} ltr size={18} fill={series('green','#86d9a7')}>[010]</T>
    <T palette={Paint} x={470} y={143} ltr size={18} fill={series('red','#f8aa92')}>[−1 1 0]</T>
    <T palette={Paint} x={470} y={190} ltr size={18} fill={accent}>[111]</T>
  </Fig>;
}

// Miller indices step-by-step for the shaded plane: intercepts, reciprocals, (101).
const MO={x:57,y:236,s:145,d:79,e:52};
const MP=(i,j,k)=>({x:MO.x+MO.s*i+MO.d*j,y:MO.y-MO.s*k-MO.e*j});
function millerFrame(t,{accent:legacyAccent}){
  const accent=series('teal',legacyAccent);
  const q1=seg(t,0.28,0.55),q2=seg(t,0.55,0.8),q3=seg(t,0.8,0.97);
  const p100=MP(1,0,0),p110=MP(1,1,0),p011=MP(0,1,1),p001=MP(0,0,1);
  const plane=`M ${p100.x} ${p100.y} L ${p110.x} ${p110.y} L ${p011.x} ${p011.y} L ${p001.x} ${p001.y} Z`;
  const o=MP(0,0,0),ax=MP(1.35,0,0),ay=MP(0,1.2,0),az=MP(0,0,1.25);
  return <>
    <Arrow x1={o.x} y1={o.y} x2={ax.x} y2={ax.y} stroke={Paint.mut} id="ml-a1"/>
    <Arrow x1={o.x} y1={o.y} x2={ay.x} y2={ay.y} stroke={Paint.mut} id="ml-a2"/>
    <Arrow x1={o.x} y1={o.y} x2={az.x} y2={az.y} stroke={Paint.mut} id="ml-a3"/>
    <T palette={Paint} x={ax.x+6} y={ax.y+4} size={20} ltr fill={Paint.mut}>a₁</T>
    <T palette={Paint} x={ay.x+6} y={ay.y+4} size={20} ltr fill={Paint.mut}>a₂</T>
    <T palette={Paint} x={az.x-16} y={az.y+4} size={20} ltr fill={Paint.mut}>a₃</T>
    <Cell o={{...MO,y:MO.y-MO.s}} palette={Paint}>{()=>null}</Cell>
    <path className="miller-plane" d={plane} fill={accent} opacity={0.3} stroke={accent} strokeWidth={2}/>
    {q1>0&&<g opacity={q1}>
      <Dot cx={p100.x} cy={p100.y} r={6} fill={series('amber',HOT)}/>
      <Dot cx={p001.x} cy={p001.y} r={6} fill={series('amber',HOT)}/>
      <T palette={Paint} x={p100.x} y={p100.y+23} size={20} ltr fill={series('amber',HOT)}>1</T>
      <T palette={Paint} x={p001.x-23} y={p001.y+5} size={20} ltr fill={series('amber',HOT)}>1</T>
      <T palette={Paint} x={417} y={79} size={21} fill={series('amber',HOT)}>מקביל לציר a₂</T>
      <T palette={Paint} x={417} y={107} size={18} fill={Paint.mut}>כלומר חיתוך באינסוף</T>
    </g>}
    {q2>0&&<g opacity={q2}>
      <T palette={Paint} x={417} y={149} size={20} fill={Paint.ink}>חיתוכים: 1, ∞, 1</T>
      <T palette={Paint} x={417} y={180} size={20} fill={Paint.ink}>הופכיים: 1, 0, 1</T>
    </g>}
    {q3>0&&<g opacity={q3}>
      <T palette={Paint} x={417} y={225} size={30} ltr weight="bold" fill={accent}>(101)</T>
      <T palette={Paint} x={417} y={255} size={17} fill={Paint.mut}>אפס = המישור מקביל לאותו ציר</T>
    </g>}
  </>;
}
export const millerSpec={
  id:'miller-steps',duration:5,poster:0,viewBox:'0 0 560 289',
  label:'מישור מוצלל בתא יחידה, עם שלושה צירים. עברו בשלבים כדי לזהות את החיתוכים ואת מדדי מילר.',
  stages:[{at:0,label:'1. המישור והצירים'},{at:0.28,label:'2. חיתוכים: 1, ∞, 1'},{at:0.55,label:'3. הופכיים: 1, 0, 1'},{at:0.8,label:'4. המדדים: (101)'}],
  frame:(t,o)=>millerFrame(t,o)
};
export const MillerSteps=({accent})=><AnimatedFigure spec={millerSpec} accent={accent}/>;

// A top view of three cubic plane sets through squares drawn at the same scale.
function SpacingBridge({accent:legacyAccent}){
  const accent=series('teal',legacyAccent);
 const n=78, clip=(x,y,c)=>{const x1=Math.max(0,c-n),x2=Math.min(n,c);return {x1:x+x1,y1:y+n-c+x1,x2:x+x2,y2:y+n-c+x2}};
 return <Fig viewBox="0 0 338 187" label="חתכים במערכי מישורים קובייתיים. המערכים 110 ו־220 מקבילים, וצפיפות הקווים במערך 220 כפולה.">
  {[[14,'(100)',n],[130,'(110)',n],[246,'(220)',n/2]].map(([x,label,d],i)=><g key={label} transform="translate(0 55)">
   <rect x={x} y={12} width={n} height={n} rx={2} fill={Paint.faint} stroke={Paint.line}/>
   {i===0?[0,n].map(z=><L palette={Paint} key={z} x1={x+z} x2={x+z} y1={12} y2={12+n} stroke={accent} w={2.5}/>):Array.from({length:2*n/d},(_,k)=>(k+.5)*d).map(c=><L palette={Paint} key={c} {...clip(x,12,c)} stroke={accent} w={2.5}/>)}
   <T palette={Paint} x={x+n/2} y={116} ltr fill={Paint.ink} size={20}>{label}</T>
  </g>)}
 </Fig>;
}

export const ss10Figures={'cubic-cells':CubicCells,'packing-ladder':PackingLadder,'cubic-directions':CubicDirections,'miller-steps':MillerSteps,'ss10-spacing-bridge':SpacingBridge};
export const ss10Schematic=new Set(['packing-ladder','cubic-directions','ss10-spacing-bridge']);
