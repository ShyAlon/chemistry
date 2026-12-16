import {bidiElement} from './bidi-react.js';
import React from 'react';
import {C,T,L,Arrow,Curve,Dot,Box,Fig,Axis} from './figures-core.jsx';
import {AnimatedFigure,seg,lerp} from './anim-core.jsx';

// Original didactic drawings for SS9 (P-N junctions and semiconductor devices).
// Concepts follow the lessons and public references; no lecture artwork is reproduced.
// Numbers come from the lessons: GaN 3.4 eV at a = 3.19 A, InN 0.7 eV at 3.54 A,
// blue light 450 nm, E = 1240/lambda.

const ACC='#7aa7f0',DON='#f0c978';

// P-N junction forming: two doped regions, then contact, depletion and balance.
function pnFrame(t,{accent}){
  const q=seg(t,0.45,0.97),ions=(x0,list)=>list.map(([dx,dy,ch],i)=><g key={i}>
    <Dot cx={x0+dx} cy={dy} r={9} fill={C.faint} stroke={C.soft}/>
    <T x={x0+dx} y={dy+4} size={11} ltr fill={C.ink}>{ch}</T>
  </g>);
  return <>
    <T x={280} y={-10} size={13} fill={C.ink}>מצומת P-N: שני אזורים, מגע, ושיווי משקל</T>
    <Box x={20} y={20} w={250} h={220} stroke={ACC} fill={C.faint} rx={10}/>
    <Box x={290} y={20} w={250} h={220} stroke={DON} fill={C.faint} rx={10}/>
    <L x1={280} y1={16} x2={280} y2={244} stroke={C.mut} dash="4 4" w={2}/>
    <T x={145} y={48} size={16} weight="bold" fill={ACC}>p</T>
    <T x={415} y={48} size={16} weight="bold" fill={DON}>n</T>
    <T x={145} y={68} size={12}>חורים ניידים ⊕</T>
    <T x={415} y={68} size={12}>אלקטרונים ניידים −</T>
    {ions(0,[[60,110,'−'],[120,150,'−'],[190,105,'−'],[90,185,'−'],[200,180,'−']])}
    {ions(0,[[330,115,'+'],[390,155,'+'],[460,110,'+'],[350,190,'+'],[470,185,'+']])}
    {q>0&&<g opacity={q}>
      <Box x={230} y={20} w={100} h={220} stroke={C.mut} fill="#22314a" rx={4}/>
      <T x={280} y={262} size={12}>שכבת הריקות</T>
      {[70,110,150].map(y=><g key={y}>
        <Dot cx={238} cy={y} r={8} fill={C.faint} stroke={C.soft}/><T x={238} y={y+4} size={10} ltr fill={C.ink}>−</T>
        <Dot cx={322} cy={y} r={8} fill={C.faint} stroke={C.soft}/><T x={322} y={y+4} size={10} ltr fill={C.ink}>+</T>
      </g>)}
      <Arrow x1={200} y1={90} x2={252} y2={90} stroke={ACC} id="pn-hd"/>
      <Arrow x1={360} y1={90} x2={308} y2={90} stroke={DON} id="pn-ed"/>
      <T x={280} y={80} size={11}>דיפוזיה</T>
    </g>}
    {q>0.6&&<g opacity={(q-0.6)/0.4}>
      <Arrow x1={316} y1={196} x2={244} y2={196} stroke="#f09797" id="pn-f"/>
      <T x={280} y={214} size={12} fill="#f09797">השדה המובנה E</T>
    </g>}
    {q>0.85&&<T x={280} y={290} size={13} fill={C.ink}>בשיווי משקל: הזרם הכולל אפס</T>}
  </>;
}
export const pnSpec={
  id:'pn-junction',duration:5,viewBox:'0 -26 560 330',
  label:'מצומת P-N מונפש: תחילה שני אזורים ניטרליים, p עם חורים ויוני מקלט קבועים ו-n עם אלקטרונים ויוני תורם קבועים. אחרי המגע נוצרת שכבת ריקות סביב הגבול, היונים הקבועים שבה יוצרים שדה מובנה, ובשיווי משקל הדיפוזיה והסחיפה מתאזנים והזרם אפס.',
  stages:[{at:0,label:'1. שני האזורים'},{at:0.45,label:'2. אחרי המגע'}],
  frame:(t,o)=>pnFrame(t,o)
};
export const PnJunction=({accent})=><AnimatedFigure spec={pnSpec} accent={accent}/>;

// Depletion layer and the equilibrium between diffusion and the built-in field (static).
export function DepletionBalance({accent}){
  return <Fig label="שכבת הריקות סביב הגבול: יונים קבועים חיוביים בצד n ושליליים בצד p יוצרים שדה מובנה שמכוון מ-n ל-p. הדיפוזיה דוחפת נושאים אל השכבה והשדה גורר אותם חזרה; בשיווי משקל הם מתאזנים והזרם אפס" viewBox="0 0 560 300">
    <Box x={20} y={20} w={250} h={220} stroke={ACC} fill={C.faint} rx={10}/>
    <Box x={290} y={20} w={250} h={220} stroke={DON} fill={C.faint} rx={10}/>
    <Box x={230} y={20} w={100} h={220} stroke={C.mut} fill="#22314a" rx={4}/>
    <T x={280} y={262} size={12}>שכבת הריקות</T>
    <T x={125} y={48} size={16} weight="bold" fill={ACC}>p</T>
    <T x={435} y={48} size={16} weight="bold" fill={DON}>n</T>
    {[70,110,150].map(y=><g key={y}>
      <Dot cx={238} cy={y} r={8} fill={C.faint} stroke={C.soft}/><T x={238} y={y+4} size={10} ltr fill={C.ink}>−</T>
      <Dot cx={322} cy={y} r={8} fill={C.faint} stroke={C.soft}/><T x={322} y={y+4} size={10} ltr fill={C.ink}>+</T>
    </g>)}
    <Arrow x1={316} y1={196} x2={244} y2={196} stroke="#f09797" id="dp-f"/>
    <T x={280} y={214} size={12} fill="#f09797">השדה המובנה E</T>
    <Arrow x1={196} y1={80} x2={252} y2={80} stroke={ACC} id="dp-hd"/>
    <Arrow x1={364} y1={80} x2={308} y2={80} stroke={DON} id="dp-ed"/>
    <T x={280} y={70} size={11}>דיפוזיה</T>
    <Arrow x1={252} y1={128} x2={196} y2={128} stroke={ACC} id="dp-hd2"/>
    <Arrow x1={308} y1={128} x2={364} y2={128} stroke={DON} id="dp-ed2"/>
    <T x={280} y={120} size={11}>סחיפה</T>
    <T x={280} y={290} size={12} fill={C.ink}>בשיווי משקל: הזרם הכולל אפס</T>
  </Fig>;
}

// Band gap versus lattice constant for the GaN-InN alloy family, with a slider.
export const alloyGap=x=>3.4-2.7*Math.pow(x/100,1.15);
const alloyA=x=>3.19+(3.54-3.19)*(x/100);
function gapFrame(t,{accent,params}){
  const X=a=>70+(a-3.1)*500, Y=e=>250-e*55;
  const pt=(a,e)=>[X(a),Y(e)];
  const curve=[...Array(25)].map((_,i)=>{const x=i*(100/24);const[px,py]=pt(alloyA(x),alloyGap(x));return (i?'L':'M')+px.toFixed(1)+' '+py.toFixed(1)}).join(' ');
  const x=Math.max(0,Math.min(100,params.x)),e=alloyGap(x),lam=1240/e;
  const [dx,dy]=pt(alloyA(x),e);
  return <>
    <Axis x1={70} y1={30} x2={520} y2={250} xLabel="a (Å)" yLabel="Eg (eV)"/>
    {[1,2,3,4].map(v=><g key={v}><L x1={64} y1={Y(v)} x2={70} y2={Y(v)}/><T x={58} y={Y(v)+4} anchor="end" size={11} ltr>{v}</T></g>)}
    {[3.2,3.3,3.4,3.5].map(a=><g key={a}><L x1={X(a)} y1={250} x2={X(a)} y2={256}/><T x={X(a)} y={272} size={11} ltr>{a}</T></g>)}
    {[400,700,1000].map(l=>{const ee=1240/l;return <g key={l}><T x={528} y={Y(ee)+4} anchor="start" size={11} ltr fill={C.dim}>{l}</T></g>})}
    <T x={528} y={24} anchor="start" size={11} ltr fill={C.dim}>λ (nm)</T>
    <Box x={70} y={Y(3.0)} w={450} h={Y(2.5)-Y(3.0)} fill="#2b4d7a" opacity={0.45} stroke="none" rx={0}/>
    <T x={295} y={Y(2.75)+4} size={12} fill="#9fc4f0">התחום הכחול</T>
    <Curve d={curve} stroke={accent} w={2.5}/>
    <Dot cx={X(3.19)} cy={Y(3.4)} r={5} fill={accent}/>
    <T x={X(3.19)} y={Y(3.4)-12} size={12} ltr fill={accent}>GaN</T>
    <Dot cx={X(3.54)} cy={Y(0.7)} r={5} fill={accent}/>
    <T x={X(3.54)} y={Y(0.7)+20} size={12} ltr fill={accent}>InN</T>
    <Dot cx={dx} cy={dy} r={6.5} fill="#9fc4f0"/>
    <T x={455} y={60} size={12} fill={C.mut}>הסגסוגת שבחרת</T>
    <T x={455} y={84} ltr size={13} fill="#9fc4f0">InN {x}%</T>
    <T x={455} y={110} size={11} fill={C.mut}>פער האנרגיה</T>
    <T x={455} y={128} ltr size={12} fill={C.ink}>Eg ≈ {e.toFixed(2)} eV</T>
    <T x={455} y={154} size={11} fill={C.mut}>אורך הגל המתאים</T>
    <T x={455} y={172} ltr size={12} fill={C.ink}>λ ≈ {Math.round(lam)} nm</T>
  </>;
}
export const gapSpec={
  id:'gap-alloy-map',duration:5,viewBox:'0 -26 560 320',
  label:o=>{const e=alloyGap(o.x);return `גרף פער אנרגיה מול קבוע סריג למשפחת הסגסוגות GaN-InN. בשבר InN של ${Number(o.x).toFixed(0)} אחוז הפער הוא ${e.toFixed(2)} אלקטרון-וולט ואורך הגל המתאים ${Math.round(1240/e)} ננומטר, בקירוב.`},
  stages:[{at:0,label:'הסגסוגת'}],
  params:[{id:'x',label:'שבר InN בסגסוגת (%)',min:0,max:100,step:1,value:25}],
  frame:(t,o)=>gapFrame(t,o)
};
export const GapAlloyMap=({accent})=><AnimatedFigure spec={gapSpec} accent={accent}/>;

export const ss9Figures={'pn-junction':PnJunction,'depletion-balance':DepletionBalance,'gap-alloy-map':GapAlloyMap};
export const ss9Schematic=new Set(['depletion-balance']);
