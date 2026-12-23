import {orbitalGuideFigures} from './figures-orbital-guide.jsx';
import {bidiElement} from './bidi-react.js';
import React from 'react';
import {T,L,Arrow,figurePalette as Paint} from './figures-core.jsx';
import {moSeriesFigures} from './figures-mo-series.jsx';
// Inorganic MO figure kept in its own file. Molecular-orbital energy diagram for O2
// (O2/F2/Ne2 ordering: sigma2p below pi2p), filled with the 12 valence electrons;
// the two electrons in the degenerate pi*2p sit unpaired with parallel spins (original artwork).
const Lev=({x,y,label,electrons})=>{
 // electrons: '', 'up', 'updown'
 return <g>
  <L x1={x} y1={y} x2={x+56} y2={y} stroke={Paint.ink} w={2.2}/>
  <T x={x-10} y={y+5} size={15} fill={Paint.mut} anchor="end" ltr>{label}</T>
  {electrons==='updown'&&<T x={x+28} y={y+6} size={17} fill={Paint.electron} ltr>↑↓</T>}
  {electrons==='up'&&<T x={x+28} y={y+6} size={17} fill={Paint.electron} ltr>↑</T>}
 </g>;
};
export function MoO2(){
 return <svg viewBox="0 0 520 240" role="img" aria-label="דיאגרמת אורביטלים מולקולריים של O2 בסדר של משפחת החמצן: שני האלקטרונים האחרונים לא מזווגים בשני אורביטלי פי כוכבית" className="fig-svg">
  <Arrow x1={60} y1={215} x2={60} y2={15} palette={Paint} id="mo-o2-energy"/>
  <T x={46} y={120} size={15} fill={Paint.mut} anchor="middle" ltr>E</T>
  <Lev x={150} y={196} label="σ2s" electrons="updown"/>
  <Lev x={150} y={160} label="σ*2s" electrons="updown"/>
  <Lev x={150} y={120} label="σ2p" electrons="updown"/>
  <Lev x={120} y={88} label="π2p" electrons="updown"/>
  <Lev x={220} y={88} label="" electrons="updown"/>
  <Lev x={120} y={52} label="π*2p" electrons="up"/>
  <Lev x={220} y={52} label="" electrons="up"/>
  <Lev x={150} y={18} label="σ*2p" electrons=""/>
  <T x={390} y={120} size={17} fill={Paint.ink} ltr>BO = (8 − 4) / 2 = 2</T>
  <T x={390} y={148} size={15} fill={Paint.electron} ltr>2 unpaired e−</T>
 </svg>;
}
export const moFigures={...orbitalGuideFigures,'mo-o2':MoO2,...moSeriesFigures};
