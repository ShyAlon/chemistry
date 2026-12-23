import {bidiElement} from './bidi-react.js';
import React from 'react';
import {T,figurePalette as Paint} from './figures-core.jsx';
// Inorganic radii figure kept outside figures.jsx so reviewed coverage maps bound to figures.jsx are unaffected.
// Values are from the lesson-9 ionic-radii table (pm), drawn to one scale: 0.33 px per pm.
const K=0.33;
const ROWS=[[['Na',154,0],['Na⁺',116,1]],[['Cl',99,0],['Cl⁻',167,1]]];
export function AtomIonRadii(){
 return <svg viewBox="0 -30 240 360" role="img" aria-label="רדיוס אטום ויון לפי טבלת הנתונים של הקורס, בקנה מידה אחיד: Na 154 ו־Na⁺ 116 פיקומטר, Cl 99 ו־Cl⁻ 167 פיקומטר" className="fig-svg">
 {ROWS.map((row,i)=>{const cy=62+i*160;return <g key={i}>{row.map(([s,r,ion],j)=>{const cx=62+j*116,col=ion?(i?Paint.warn:Paint.electron):Paint.mut;return <g key={s}>
  <circle cx={cx} cy={cy} r={r*K} fill={col} fillOpacity={ion?0.3:0.12} stroke={col} strokeWidth={2.5}/>
  <T x={cx} y={cy+8} size={24} fill={Paint.ink} ltr>{s}</T>
  <T x={cx} y={cy+r*K+26} size={22} fill={Paint.ink} ltr>{r+' pm'}</T>
 </g>})}</g>})}
 </svg>;
}
export const radiiFigures={'atom-ion-radii':AtomIonRadii};
export const radiiSchematic=new Set([]);
