import {bidiElement} from './bidi-react.js';
import React from 'react';
import {C,T,Fig,Curve,Dot,L} from './figures-core.jsx';

const W=440, CYAN='#71e4f4', BLUE='#9dbaff', AMBER='#ffc76b', GREEN='#80e8a4', RED='#ff9e9e';
const label=(x,y,value,opts={})=><T x={x} y={y} size={opts.size??14} fill={opts.fill??C.ink} ltr={opts.ltr} anchor={opts.anchor}>{value}</T>;
const stroke=(x1,y1,x2,y2,color=C.line,dash)=> <L x1={x1} x2={x2} y1={y1} y2={y2} stroke={color} dash={dash} w={1.5}/>;
const line=(d,color,dash)=> <Curve d={d} stroke={color} w={2.8} dash={dash}/>;
const frame=(title,height,children)=><Fig viewBox={`0 -68 ${W} ${height+68}`} label={title}>{children}</Fig>;
const arrow=(x1,y1,x2,y2,color=C.mut)=>{
 const angle=Math.atan2(y2-y1,x2-x1),dx=Math.cos(angle),dy=Math.sin(angle);
 return <>{stroke(x1,y1,x2,y2,color)}<path d={`M${x2},${y2}L${x2-6*dx+3*dy},${y2-6*dy-3*dx}L${x2-6*dx-3*dy},${y2-6*dy+3*dx}Z`} fill={color}/></>;
};
const axes=(bottom,xTitle,yTitle)=> <>{arrow(52,bottom,415,bottom)}{arrow(52,bottom,52,44)}{label(235,bottom+43,xTitle,{ltr:xTitle.startsWith('1/T')})}{label(56,28,yTitle,{anchor:'start',ltr:yTitle.startsWith('ln')})}</>;
const point=(x,y,fill=CYAN)=><Dot cx={x} cy={y} r={4} fill={fill}/>;

function Atoms({x,y,letters}){
  return <g>{[...letters].map((a,i)=><g key={i}><circle cx={x+i*24} cy={y} r={13} fill={a==='N'?BLUE:RED}/><T x={x+i*24} y={y+4} ltr size={12} fill="#192132">{a}</T></g>)}</g>;
}
function Orientation(){
  return frame('אוריינטציה בהתנגשות של N₂O עם NO',242,<>
    {label(186,27,'N₂O + NO → N₂ + NO₂',{ltr:true})}
    {label(223,59,'אוריינטציה מתאימה')}
    <Atoms x={38} y={93} letters="NNO"/><Atoms x={150} y={93} letters="NO"/>
    {arrow(198,93,228,93,AMBER)}<Atoms x={267} y={93} letters="NN"/>
    <Atoms x={347} y={93} letters="ONO"/>
    {label(223,127,'העברת חמצן אפשרית',{fill:GREEN})}
    {stroke(25,144,415,144)}
    {label(223,167,'אוריינטציה לא מתאימה')}
    <Atoms x={38} y={199} letters="NNO"/><Atoms x={150} y={199} letters="ON"/>
    {arrow(198,199,228,199)}<Atoms x={259} y={199} letters="NNO"/><Atoms x={365} y={199} letters="ON"/>
    {label(223,230,'החלקיקים נפרדים בלי להגיב',{fill:RED})}
  </>);
}

// Relative collision-energy density for two schematic temperatures; same total area on [0, infinity).
export const collisionEnergyDensity=(energy,temperature)=>Math.sqrt(energy)*Math.exp(-energy/temperature)/temperature**1.5;
function EnergyTail(){
 const limit=8,threshold=3.2,bottom=218,X=e=>52+44*e,Y=(e,t)=>bottom-335*collisionEnergyDensity(e,t);
 const coords=(t,from=0)=>Array.from({length:97},(_,i)=>{const e=from+(limit-from)*i/96;return `${X(e).toFixed(2)},${Y(e,t).toFixed(2)}`;}).join('L');
 const shade=(t,color)=><path d={`M${X(threshold)},${bottom}L${coords(t,threshold)}L${X(limit)},${bottom}Z`} fill={color} opacity="0.24"/>;
 return frame('התפלגות אנרגיית התנגשויות והחלק שמעל סף האקטיבציה',278,<>
   {axes(bottom,'אנרגיית התנגשות','צפיפות יחסית')}
   {shade(1.7,AMBER)}{shade(0.85,BLUE)}
   {line('M'+coords(0.85),BLUE)}{line('M'+coords(1.7),AMBER,'6 4')}
   {stroke(X(threshold),68,X(threshold),bottom,C.mut,'5 4')}
   {label(X(threshold)+8,61,'סף האקטיבציה',{anchor:'start',size:12})}
   {label(116,93,'קר יותר',{fill:BLUE,size:12})}{label(150,138,'חם יותר',{fill:AMBER,size:12})}
   {label(318,194,'החלק שמעל הסף',{fill:AMBER,size:12})}
 </>);
}

function ForwardReverse(){
 const bottom=222,top=62,product=193,reactant=product-(139/348)*(product-top);
 return frame('פרופיל תגובה עם מחסום קדימה ומחסום אחורה',280,<>
   {axes(bottom,'התקדמות התגובה','אנרגיה')}
   {stroke(149,top,364,top,C.mut,'4 5')}{stroke(77,reactant,189,reactant,C.mut,'4 5')}{stroke(279,product,377,product,C.mut,'4 5')}
   {line(`M70,${reactant} L125,${reactant} C173,${reactant} 171,${top} 224,${top} C270,${top} 260,${product} 315,${product} L390,${product}`,CYAN)}
   {label(223,46,'מצב מעבר',{size:13})}
   {arrow(118,reactant-3,118,top+3,AMBER)}{label(115,top+19,'209',{ltr:true,fill:AMBER,anchor:'end'})}
   {arrow(363,product-2,363,top+3,GREEN)}{label(369,top+46,'348',{ltr:true,fill:GREEN,anchor:'start'})}
   {label(102,reactant+22,'מגיבים',{size:12})}{label(345,product+19,'תוצרים',{size:12})}
   {label(227,244,'ΔH = −139 kJ/mol',{ltr:true,size:13})}
 </>);
}

export const arrheniusExampleLnK=inverseT=>31-12000*inverseT;
function ArrheniusLine(){
 const bottom=208,X=v=>67+(v-2.95)*448,Y=v=>65+13*(-4-v),samples=[3,3.12,3.25,3.38,3.5,3.63];
 return frame('גרף ארניוס: לוגריתם של קבוע הקצב מול ההופכי של הטמפרטורה',270,<>
   {axes(bottom,'1/T (10⁻³ K⁻¹)','ln(k / s⁻¹)')}
   {[3,3.25,3.5,3.7].map(v=><g key={v}>{stroke(X(v),bottom-3,X(v),bottom+3)}{label(X(v),bottom+20,v.toFixed(2),{size:11,ltr:true})}</g>)}
   {[-5,-8,-11,-14].map(v=><g key={v}>{stroke(54,Y(v),401,Y(v),C.line,'2 5')}{label(45,Y(v)+4,String(v),{size:11,ltr:true,anchor:'end'})}</g>)}
   {line(`M${X(2.97)},${Y(arrheniusExampleLnK(.00297))}L${X(3.67)},${Y(arrheniusExampleLnK(.00367))}`,CYAN)}
   {stroke(X(3),Y(-5),X(3),Y(-11),AMBER,'4 3')}{stroke(X(3),Y(-11),X(3.5),Y(-11),AMBER,'4 3')}
   {samples.map(v=><g key={v}>{point(X(v),Y(arrheniusExampleLnK(v/1000)),v===3||v===3.5?AMBER:CYAN)}</g>)}
   {label(315,54,'שיפוע שלילי',{fill:CYAN,size:12})}
 </>);
}

function TwoStep(){
 return frame('פרופיל דו־שלבי עם שני מצבי מעבר וחומר ביניים',283,<>
   {axes(224,'התקדמות התגובה','אנרגיה')}
   {line('M66,148 L97,148 C119,148 131,60 164,60 C197,60 201,167 245,167 C267,167 281,111 305,111 C334,111 340,194 376,194 L401,194',CYAN)}
   {stroke(108,60,163,60,C.mut,'4 4')}{stroke(99,148,131,148,C.mut,'4 4')}
   {arrow(110,145,110,63,AMBER)}{label(98,108,'Eₐ,₁',{ltr:true,fill:AMBER,anchor:'end'})}
   {stroke(254,111,305,111,C.mut,'4 4')}{stroke(245,167,264,167,C.mut,'4 4')}
   {arrow(258,164,258,114,GREEN)}{label(251,133,'Eₐ,₂',{ltr:true,fill:GREEN,anchor:'end'})}
   {label(164,45,'מצב מעבר 1',{size:12})}{label(310,98,'מצב מעבר 2',{size:12})}
   {label(101,169,'מגיבים',{size:12})}{label(235,189,'חומר ביניים',{size:12})}{label(370,212,'תוצרים',{size:12})}
 </>);
}

function CatalyticPaths(){
 return frame('מסלולים עם ובלי קטליזטור בעלי אותן נקודות התחלה וסיום',266,<>
   {axes(207,'התקדמות התגובה','אנרגיה')}
   {line('M66,152 L102,152 C153,152 171,56 229,56 C285,56 309,180 365,180 L396,180',BLUE,'8 6')}
   {line('M66,152 L102,152 C132,152 144,110 165,110 C188,110 190,148 211,148 C234,148 237,102 261,102 C282,102 287,160 308,160 C329,160 336,128 351,128 C373,128 369,180 386,180 L396,180',AMBER)}
   {label(311,56,'בלי קטליזטור',{fill:BLUE,size:13})}{label(243,190,'עם קטליזטור',{fill:AMBER,size:13})}
   {label(103,177,'מגיבים',{size:12})}{label(367,197,'תוצרים',{size:12})}
 </>);
}

function RhSurface(){
 const rows=[['ספיחה','2CO* + 2NO*',''],['תגובה על המשטח','2CO* + 2O* + 2N*',''],['התנתקות מהמשטח','2CO₂(g) + N₂(g)','2CO₂* + N₂*']];
 return frame('ספיחה, תגובה והתנתקות על משטח רודיום',285,<>
   {rows.map(([title,formula,from],i)=>{const x=84+i*136;return <g key={title}>
     {label(x,65,`${i+1}. ${title}`,{size:12})}
     {i===0?<>{label(x,104,'2CO(g) + 2NO(g)',{ltr:true,fill:BLUE,size:12})}{arrow(x,115,x,146)}</>:null}
     {i===2?<>{label(x,104,formula,{ltr:true,fill:BLUE,size:12})}{arrow(x,151,x,119)}{label(x,173,from,{ltr:true,fill:AMBER,size:12})}</>:label(x,173,formula,{ltr:true,fill:AMBER,size:12})}
     {stroke(x-57,189,x+57,189,AMBER)}
     {i<2?arrow(x+59,215,x+77,215):null}
     {label(x,209,'Rh',{ltr:true,fill:AMBER,size:12})}
   </g>})}
   {label(220,254,'2CO(g) + 2NO(g) → 2CO₂(g) + N₂(g)',{ltr:true,size:14})}
   {label(220,277,'אטומים נשמרים והמשטח מתפנה',{size:12,fill:C.mut})}
 </>);
}

function Enzyme(){
 const protein='M-37,-16 H-20 Q-12,-16 -9,-4 Q-5,6 3,6 Q10,6 13,-6 Q16,-16 23,-16 H37 V21 Q37,26 31,26 H-31 Q-37,26 -37,21 Z';
 const ligand='M-15,-11 H15 L10,3 Q5,10 0,10 Q-5,10 -10,3 Z';
 return frame('קשירת מצע באתר פעיל, יצירת תוצר ושחרורו',236,<>
   {label(219,29,'E + S ⇌ ES → E + P',{ltr:true,size:19})}
   {[77,220,363].map((x,i)=><g key={x}>
     {label(x,69,['מצע מתקרב','מצע קשור','תוצר משתחרר'][i],{size:13})}
     <g transform={`translate(${x} 139)`}><path d={protein} fill={BLUE}/><path d={ligand} fill={i===2?GREEN:AMBER} transform={`translate(0 ${i===1?-5:i===0?-42:-43})${i===2?' scale(.65)':''}`}/></g>
     {i===0?arrow(x+27,103,x+17,125):null}{i===2?arrow(x+17,121,x+27,99):null}
     {label(x,188,['E + S','ES','E + P'][i],{size:15,ltr:true})}
   </g>)}
   {label(148,145,'⇌',{size:18,ltr:true})}{label(291,145,'→',{size:18,ltr:true})}
   {label(220,221,'השקע מייצג את האתר הפעיל',{size:12,fill:C.mut})}
 </>);
}

export const gc2KineticsFigures={
 'kinetics-orientation':Orientation,'kinetics-energy-tail':EnergyTail,
 'kinetics-forward-reverse':ForwardReverse,'kinetics-arrhenius-line':ArrheniusLine,
 'kinetics-two-step':TwoStep,'kinetics-catalytic-paths':CatalyticPaths,
 'kinetics-rh-surface':RhSurface,'kinetics-enzyme-site':Enzyme,
};
export const gc2KineticsSchematic=new Set(Object.keys(gc2KineticsFigures).filter(id=>id!=='kinetics-arrhenius-line'));
