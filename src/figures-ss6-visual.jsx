import {bidiElement} from './bidi-react.js';
import React from 'react';
import {C,T,L,Arrow,Curve,Box,Fig} from './figures-core.jsx';

// Original didactic drawings for SS6 (band theory and light). Concepts follow
// the lessons and public references; no lecture artwork is reproduced.

// Optical behavior of the three material classes, as a simplified model:
// an insulator transmits most light, a metal reflects most light, and a
// semiconductor absorbs short (high-energy) wavelengths and transmits long ones.
export function LightBehaviorTriptych({accent}){
  // Panels keep their meaningful content below the zoom button's overlay zone
  // (top-right ~x>400, y<110 at a 320 px viewport); titles sit under the graphics.
  const panel=(x0,title,body)=> <g>
    <Box x={x0} y={64} w={168} h={150} stroke={C.soft} rx={10}/>
    <T x={x0+84} y={170} size={14} fill={C.ink} weight="bold">{title}</T>
    {body(x0)}
  </g>;
  const mat=(x0,fill)=><Box x={x0+64} y={104} w={40} h={44} stroke={C.line} fill={fill} rx={4}/>;
  return <Fig label="שלושה תרשימים סכמטיים של מעבר אור: מבודד מעביר את רוב האור, מתכת מחזירה את רוב האור, ומוליך למחצה בולע אורכי גל קצרים ומעביר ארוכים. זוהי דוגמה מפושטת ולא כלל לסיווג חומר לפי צבעו בלבד" viewBox="0 0 560 260">
    {panel(8,'מבודד',x0=> <>
      {mat(x0,'#13202f')}
      <Arrow x1={x0+16} y1={126} x2={x0+60} y2={126} stroke="#e8edf6" w={3} id="t-in1"/>
      <Arrow x1={x0+108} y1={126} x2={x0+152} y2={126} stroke="#e8edf6" w={3} id="t-out1"/>
      <T x={x0+84} y={196} size={11}>מעביר את רוב האור</T>
    </>)}
    {panel(196,'מתכת',x0=> <>
      {mat(x0,'#1d2a3a')}
      <Arrow x1={x0+16} y1={118} x2={x0+60} y2={118} stroke="#e8edf6" w={3} id="t-in2"/>
      <Arrow x1={x0+60} y1={128} x2={x0+18} y2={152} stroke="#f0c978" w={3} id="t-ref2"/>
      <T x={x0+84} y={196} size={11}>מחזירה את רוב האור</T>
    </>)}
    {panel(384,'מוליך למחצה',x0=> <>
      {mat(x0,'#13202f')}
      <Arrow x1={x0+16} y1={118} x2={x0+60} y2={118} stroke="#c79af0" w={3} id="t-in3a"/>
      <L x1={x0+72} y1={118} x2={x0+92} y2={118} stroke="#c79af0" w={3}/>
      <T x={x0+98} y={114} anchor="start" size={10} fill="#c79af0">נבלע</T>
      <Arrow x1={x0+16} y1={136} x2={x0+60} y2={136} stroke="#f09797" w={3} id="t-in3b"/>
      <Arrow x1={x0+108} y1={136} x2={x0+152} y2={136} stroke="#f09797" w={3} id="t-out3"/>
      <T x={x0+130} y={152} size={10} fill="#f09797">עובר</T>
      <T x={x0+84} y={196} size={11}>בולע קצר־גל, מעביר ארוך־גל</T>
    </>)}
    <T x={280} y={240} size={11.5} fill={C.mut}>דוגמה מפושטת בלבד - אי אפשר לסווג חומר לפי צבעו בלבד</T>
  </Fig>;
}

// Expected absorption spectrum under the assumed band-edge model: strong
// absorption at short wavelengths, a drop near the estimated edge (~600 nm for
// the lesson's worked material), weak absorption at long wavelengths. One
// emission wavelength does not determine the full absorption spectrum.
export function AbsorptionEdgeSketch({accent}){
  const x1=70,x2=520,y1=44,y2=232;
  const xEdge=330; // schematic position of the estimated edge, not to scale
  return <Fig label="סקיצה סכמטית של ספקטרום בליעה: ציר אורך גל וציר בליעה; בליעה חזקה באורכי גל קצרים, ירידה ליד 600 ננומטר בהנחת מודל קצה הפס, ובליעה חלשה באורכי גל ארוכים. אורך גל פליטה אחד אינו קובע את ספקטרום הבליעה המלא" viewBox="0 0 560 300">
    <L x1={x1} y1={y1} x2={x1} y2={y2}/>
    <L x1={x1} y1={y2} x2={x2} y2={y2}/>
    <Arrow x1={x1} y1={y1+1} x2={x1} y2={y1-8} stroke={C.line}/>
    <Arrow x1={x2-1} y1={y2} x2={x2+8} y2={y2} stroke={C.line}/>
    <T x={x1-10} y={y1+6} anchor="end" size={12}>בליעה</T>
    <T x={(x1+x2)/2} y={y2+34} size={12}>אורך הגל</T>
    <T x={x1+10} y={y2+16} anchor="start" size={10.5} fill={C.dim}>קצר</T>
    <T x={x2-10} y={y2+16} anchor="end" size={10.5} fill={C.dim}>ארוך</T>
    <Curve d={`M ${x1+6} 70 C 170 84, 250 96, ${xEdge-14} 196 C ${xEdge+40} 222, ${x2-130} 228, ${x2-8} 228`} stroke={accent} w={2.5}/>
    <L x1={xEdge} y1={y1+6} x2={xEdge} y2={y2} stroke={C.warn} dash="5 4"/>
    <T x={xEdge} y={y2+16} size={11} ltr fill={C.warn}>~600 nm</T>
    <T x={xEdge-12} y={y1-12} anchor="end" size={10.5} fill={C.warn}>בהנחת מודל קצה־הפס</T>
    <T x={150} y={120} size={11} fill={C.mut}>בליעה חזקה</T>
    <T x={440} y={200} size={11} fill={C.mut}>בליעה חלשה</T>
    <T x={280} y={288} size={11.5} fill={C.warn}>אורך גל פליטה אחד אינו קובע את ספקטרום הבליעה המלא</T>
  </Fig>;
}

export const ss6VisualFigures={
  'light-behavior-triptych':LightBehaviorTriptych,
  'absorption-edge-sketch':AbsorptionEdgeSketch,
};
export const ss6VisualSchematic=new Set(['light-behavior-triptych','absorption-edge-sketch']);
