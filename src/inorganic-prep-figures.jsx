import React,{useState} from 'react';
import {bidiElement} from './bidi-react.js';
import {C,T,L,Arrow,Box,Fig} from './figures-core.jsx';
const plus='#71e4f4',minus='#d7a4f3';
function Symmetry(){return <Fig viewBox="0 0 560 450" label="חתכים בניצב לציר הקשר: לסיגמא אין מישור צומת המכיל את הציר; לפאי מישור אחד; לדלתא שני מישורים. צבעי האונות מייצגים פאזה ולא מטען.">
 <T x={280} y={25} fill={C.ink}>חתך בניצב לציר הקשר, הציר יוצא מן הדף</T>
 <circle cx="120" cy="95" r="35" fill={plus} opacity=".5"/><circle cx="120" cy="95" r="3" fill={C.ink}/>
 <T x={350} y={82} ltr fill={C.ink}>σ · 0 nodal planes</T><T x={350} y={110}>סימטריה סביב הציר</T>
 <ellipse cx="88" cy="225" rx="28" ry="35" fill={plus} opacity=".65"/><ellipse cx="152" cy="225" rx="28" ry="35" fill={minus} opacity=".65"/>
 <L x1={120} y1={178} x2={120} y2={273} stroke={C.ink} dash="4 4"/><circle cx="120" cy="225" r="3" fill={C.ink}/>
 <T x={350} y={212} ltr fill={C.ink}>π · 1 nodal plane</T><T x={350} y={240}>שתי אונות של אותו אורביטל</T>
 {[[96,331,plus],[144,331,minus],[96,379,minus],[144,379,plus]].map(([x,y,fill],i)=><ellipse key={i} cx={x} cy={y} rx="20" ry="20" fill={fill} opacity=".65"/>)}
 <L x1={120} y1={307} x2={120} y2={403} stroke={C.ink} dash="4 4"/><L x1={72} y1={355} x2={168} y2={355} stroke={C.ink} dash="4 4"/>
 <T x={350} y={342} ltr fill={C.ink}>δ · 2 nodal planes</T><T x={350} y={370}>ארבעה אזורים, סימטריה מתאימה</T>
 <T x={280} y={432}>צבעים שונים = סימנים יחסיים של פונקציית גל</T>
 </Fig>}
function EnergyLedger(){return <Fig viewBox="0 0 560 350" label="מסלול חשבונאי של אנתלפיית תגובה: מגיבים ברמת ייחוס אפס, שבירת קשרים מעלה את האנרגיה ב־657 קילו ג׳אול; יצירה מורידה אותה ב־770; התוצרים ב־113 קילו ג׳אול מתחת למגיבים.">
 <T x={280} y={28} fill={C.ink}>שבירה פחות יצירה: מסלול חשבונאי</T>
 <L x1={55} y1={245} x2={175} y2={245} stroke={plus} w={3}/><T x={115} y={230}>מגיבים</T>
 <L x1={250} y1={87} x2={350} y2={87} stroke="#f0c978" w={3}/><T x={300} y={65}>חלקים מופרדים במודל</T>
 <L x1={430} y1={272} x2={535} y2={272} stroke={plus} w={3}/><T x={480} y={298}>תוצרים</T>
 <Arrow x1={210} y1={243} x2={210} y2={90} stroke="#f0c978" id="iqp-break"/><T x={165} y={153} ltr>+657</T>
 <Arrow x1={390} y1={90} x2={390} y2={269} stroke={plus} id="iqp-form"/><T x={436} y={183} ltr>−770</T>
 <L x1={175} y1={245} x2={535} y2={245} dash="4 5"/>
 <T x={280} y={334} ltr fill={C.ink}>ΔH = 657 − 770 = −113 kJ/mol</T>
 </Fig>}
function HeatFlow(){return <Fig viewBox="0 0 560 290" label="1000 ג׳אול זורמים ממאגר חם ב־400 קלווין למאגר קר ב־300 קלווין. החם מאבד 2.5 ג׳אול לקלווין, הקר מקבל 3.333, והאנטרופיה הכוללת עולה ב־0.833 ג׳אול לקלווין.">
 <Box x={30} y={70} w={180} h={125} fill="#392932" stroke="#f0a09a"/><Box x={350} y={70} w={180} h={125} fill="#183a49" stroke={plus}/>
 <T x={120} y={105} fill={C.ink}>מאגר חם</T><T x={120} y={136} ltr fill={C.ink}>400 K</T><T x={120} y={170} ltr>ΔS = −2.500 J/K</T>
 <T x={440} y={105} fill={C.ink}>מאגר קר</T><T x={440} y={136} ltr fill={C.ink}>300 K</T><T x={440} y={170} ltr>ΔS = +3.333 J/K</T>
 <Arrow x1={222} y1={131} x2={337} y2={131} stroke={plus} w={3} id="iqp-heat"/><T x={280} y={105} ltr>1000 J</T>
 <T x={280} y={240} ltr fill={C.ink}>ΔS_total = +0.833 J/K</T><T x={280} y={271}>מודל מאגרים בטמפרטורות קבועות</T>
 </Fig>}
function ValencePair(){return <Fig viewBox="0 0 560 300" label="דוגמת תורת קשר הערכיות: שני אטומי מימן, בכל אחד אורביטל 1s ואלקטרון אחד. בקשר המקומי יש שני אלקטרונים בספינים מנוגדים באזור חפיפה מתאים בין שני המרכזים. מספר האלקטרונים נשמר.">
 <T x={280} y={30} fill={C.ink}>שני אלקטרונים, תיאור של זוג קושר מקומי</T>
 <circle cx="85" cy="125" r="42" fill={plus} fillOpacity=".25" stroke={plus}/><circle cx="205" cy="125" r="42" fill={plus} fillOpacity=".25" stroke={plus}/>
 <T x={85} y={135} size={28} ltr fill={C.ink}>↑</T><T x={205} y={135} size={28} ltr fill={C.ink}>↓</T>
 <T x={85} y={190} ltr>H · 1s¹</T><T x={205} y={190} ltr>H · 1s¹</T>
 <Arrow x1={265} y1={125} x2={310} y2={125} stroke={C.ink} id="iqp-vb"/>
 <ellipse cx="385" cy="125" rx="58" ry="49" fill={plus} fillOpacity=".25" stroke={plus}/><ellipse cx="453" cy="125" rx="58" ry="49" fill={plus} fillOpacity=".25" stroke={plus}/>
 <circle cx="385" cy="125" r="3" fill={C.ink}/><circle cx="453" cy="125" r="3" fill={C.ink}/><T x={419} y={135} ltr size={25} fill={C.ink}>↑↓</T><T x={419} y={190} ltr>H₂ · σ(1s–1s)</T>
 <T x={280} y={245}>אורביטלים הם פונקציות; החצים מסמנים ספינים</T><T x={280} y={276}>איור סכמטי, לא מסלולי תנועה ולא צפיפות מדודה</T>
 </Fig>}
const figures={'prep-vb-pair':ValencePair,'prep-overlap-symmetry':Symmetry,'prep-energy-ledger':EnergyLedger,'prep-heat-flow':HeatFlow};
export function InorganicPrepFigure({block}){
 const [zoom,setZoom]=useState(false);const Drawing=figures[block.figure];
 if(!Drawing)throw Error('Unknown preparation figure '+block.figure);
 return <figure data-prep-figure={block.figure} className={'figure-block'+(zoom?' zoomed':'')}><button className="fig-zoom" type="button" aria-expanded={zoom} aria-label={zoom?'הקטנת התרשים':'הגדלת התרשים'} onClick={()=>setZoom(v=>!v)}>{zoom?'הקטנה ←':'הגדלה +'}</button><p className="iqp-figure-hint">אפשר לגלול את התרשים הצידה או להגדיל אותו.</p><div className="fig-scroll" role="region" aria-label="איור הוראה הניתן לגלילה" tabIndex={0}><Drawing/></div><figcaption>{block.text}</figcaption></figure>;
}
