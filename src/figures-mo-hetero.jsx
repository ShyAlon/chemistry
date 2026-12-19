import {orbitalGuideFigures} from './figures-orbital-guide.jsx';
import {bidiElement} from './bidi-react.js';
import React from 'react';
import {C,T,L,Arrow} from './figures-core.jsx';
import {heteroAnimFigures} from './figures-mo-hetero-anim.jsx';
// Inorganic heteronuclear MO figures kept in their own file. Molecular-orbital energy
// diagrams for CO and NO (course rule: with an O/F partner use the O2-family ordering,
// sigma2p below pi2p). The heteronuclear tilt is shown with side columns: the more
// electronegative O 2p sits lower than the C/N 2p (original artwork).
const Lev=({x,y,label,electrons,accent})=>{
 // electrons: '', 'up', 'updown'
 return <g>
  <L x1={x} y1={y} x2={x+56} y2={y} stroke={C.ink} w={2.2}/>
  <T x={x-10} y={y+5} size={15} fill={C.mut} anchor="end" ltr>{label}</T>
  {electrons==='updown'&&<T x={x+28} y={y+6} size={17} fill={accent} ltr>↑↓</T>}
  {electrons==='up'&&<T x={x+28} y={y+6} size={17} fill={accent} ltr>↑</T>}
 </g>;
};
const Side=({x,y,label,electrons,accent})=>{
 return <g>
  <L x1={x} y1={y} x2={x+44} y2={y} stroke={C.mut} w={1.8}/>
  <T x={x+22} y={y-10} size={14} fill={C.mut} ltr>{label}</T>
  {electrons==='updown'&&<T x={x+22} y={y+6} size={16} fill={accent} ltr>↑↓</T>}
 </g>;
};
const Hetero=({partner,lastFill,bo,unpaired,ariaLabel,accent})=>{
 // lastFill: electrons in the pi*2p pair ('' for CO, 'up' for NO)
 return <svg viewBox="0 0 520 240" role="img" aria-label={ariaLabel} className="fig-svg">
  <Arrow x1={30} y1={215} x2={30} y2={15} stroke={C.line}/>
  <T x={16} y={120} size={15} fill={C.mut} anchor="middle" ltr>E</T>
  <Side x={60} y={70} label={partner+' 2p'} electrons="updown" accent={C.mut}/>
  <Side x={410} y={110} label="O 2p" electrons="updown" accent={C.mut}/>
  <L x1={104} y1={70} x2={196} y2={120} stroke={C.dim} w={1.2} dash="4 4"/>
  <L x1={410} y1={110} x2={312} y2={120} stroke={C.dim} w={1.2} dash="4 4"/>
  <L x1={104} y1={70} x2={196} y2={88} stroke={C.dim} w={1.2} dash="4 4"/>
  <L x1={410} y1={110} x2={312} y2={88} stroke={C.dim} w={1.2} dash="4 4"/>
  <Lev x={220} y={196} label="σ2s" electrons="updown" accent={accent}/>
  <Lev x={220} y={160} label="σ*2s" electrons="updown" accent={accent}/>
  <Lev x={220} y={120} label="σ2p" electrons="updown" accent={accent}/>
  <Lev x={196} y={88} label="π2p" electrons="updown" accent={accent}/>
  <Lev x={272} y={88} label="" electrons="updown" accent={accent}/>
  <Lev x={196} y={52} label="π*2p" electrons={lastFill} accent={accent}/>
  <Lev x={272} y={52} label="" electrons={lastFill==='up'?'':''} accent={accent}/>
  <Lev x={220} y={18} label="σ*2p" electrons="" accent={accent}/>
  <T x={440} y={170} size={16} fill={C.ink} ltr>{bo}</T>
  <T x={440} y={196} size={14} fill={accent} ltr>{unpaired}</T>
 </svg>;
};
export function MoCO({accent}){
 return <Hetero partner="C" lastFill="" bo="BO = (8 − 2) / 2 = 3" unpaired="0 unpaired e−" accent={accent}
  ariaLabel="דיאגרמת אורביטלים מולקולריים של CO בסדר של משפחת החמצן: עשרת האלקטרונים מזווגים כולם, סדר הקשר 3 והמולקולה דיאמגנטית; אורביטלי החמצן נמוכים יותר"/>;
}
export function MoNO({accent}){
 return <Hetero partner="N" lastFill="up" bo="BO = (8 − 3) / 2 = 2.5" unpaired="1 unpaired e−" accent={accent}
  ariaLabel="דיאגרמת אורביטלים מולקולריים של NO: אחד עשר אלקטרוני ערכיות, אלקטרון אחד לא מזווג ב־π*2p, סדר הקשר 2.5 והמולקולה פאראמגנטית"/>;
}
export const heteroMoFigures={...orbitalGuideFigures,'mo-co':MoCO,'mo-no':MoNO,...heteroAnimFigures};
