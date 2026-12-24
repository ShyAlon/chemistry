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
// Compact drawings are reflowed rather than shrunk so their labels fit on a phone.
function MobileSymmetry(){return <Fig viewBox="0 0 224 332" label="חתכים בניצב לציר: סיגמא ללא מישורי צומת המכילים את הציר, פאי עם מישור אחד, ודלתא עם שניים.">
 <T x={112} y={22} fill={C.ink} size={15}>חתך בניצב לציר הקשר</T>
 <circle cx="44" cy="82" r="22" fill={plus} opacity=".5"/><circle cx="44" cy="82" r="2.5" fill={C.ink}/>
 <T x={141} y={75} ltr fill={C.ink} size={17}>σ</T><T x={141} y={98} size={14}>ללא מישורי צומת</T>
 <ellipse cx="29" cy="165" rx="13" ry="20" fill={plus} opacity=".65"/><ellipse cx="59" cy="165" rx="13" ry="20" fill={minus} opacity=".65"/>
 <L x1={44} y1={138} x2={44} y2={192} stroke={C.ink} dash="4 4"/><circle cx="44" cy="165" r="2.5" fill={C.ink}/>
 <T x={141} y={157} ltr fill={C.ink} size={17}>π</T><T x={141} y={180} size={14}>מישור צומת אחד</T>
 {[[30,233,plus],[58,233,minus],[30,261,minus],[58,261,plus]].map(([x,y,fill])=><circle key={x+','+y} cx={x} cy={y} r="11" fill={fill} opacity=".65"/>)}
 <L x1={44} y1={219} x2={44} y2={275} stroke={C.ink} dash="4 4"/><L x1={16} y1={247} x2={72} y2={247} stroke={C.ink} dash="4 4"/>
 <T x={141} y={240} ltr fill={C.ink} size={17}>δ</T><T x={141} y={263} size={14}>שני מישורי צומת</T>
 <T x={112} y={314} size={14}>צבע מציין פאזה, לא מטען</T>
 </Fig>}
function MobileEnergy(){return <Fig viewBox="0 0 224 260" label="שבירת קשרים מעלה את האנתלפיה ב־657 קילו ג׳אול, ויצירתם מורידה אותה ב־770; התגובה משחררת 113 קילו ג׳אול למול.">
 <T x={112} y={23} fill={C.ink} size={15}>מסלול אנתלפיה חשבונאי</T>
 <L x1={10} y1={161} x2={62} y2={161} stroke={plus} w={3}/><T x={36} y={186} size={14}>מגיבים</T>
 <L x1={85} y1={75} x2={139} y2={75} stroke="#f0c978" w={3}/><T x={112} y={60} size={14}>קשרים שבורים</T>
 <L x1={164} y1={183} x2={216} y2={183} stroke={plus} w={3}/><T x={190} y={208} size={14}>תוצרים</T>
 <Arrow x1={74} y1={160} x2={74} y2={78} stroke="#f0c978" id="iqp-mobile-break"/><T x={44} y={119} ltr size={14}>+657</T>
 <Arrow x1={152} y1={78} x2={152} y2={181} stroke={plus} id="iqp-mobile-form"/><T x={183} y={132} ltr size={14}>−770</T>
 <L x1={62} y1={161} x2={216} y2={161} dash="4 5"/>
 <T x={112} y={244} fill={C.ink} ltr size={14}>ΔH = −113 kJ/mol</T>
 </Fig>}
function MobileHeat(){return <Fig viewBox="0 0 224 300" label="אלף ג׳אול עוברים ממאגר חם ב־400 קלווין למאגר קר ב־300 קלווין. האנטרופיה הכוללת עולה ב־0.833 ג׳אול לקלווין.">
 <Box x={31} y={9} w={162} h={80} fill="#392932" stroke="#f0a09a"/><Box x={31} y={146} w={162} h={80} fill="#183a49" stroke={plus}/>
 <T x={112} y={31} fill={C.ink} size={15}>מאגר חם</T><T x={112} y={51} ltr fill={C.ink} size={14}>400 K</T><T x={112} y={73} ltr size={14}>ΔS = −2.500 J/K</T>
 <Arrow x1={98} y1={99} x2={98} y2={136} stroke={plus} w={2.6} id="iqp-mobile-heat"/><T x={137} y={123} ltr fill={C.ink} size={14}>1000 J</T>
 <T x={112} y={169} fill={C.ink} size={15}>מאגר קר</T><T x={112} y={189} ltr fill={C.ink} size={14}>300 K</T><T x={112} y={211} ltr size={14}>ΔS = +3.333 J/K</T>
 <T x={112} y={267} fill={C.ink} ltr size={15}>ΔS_total = +0.833 J/K</T>
 </Fig>}
function MobileValence(){return <Fig viewBox="0 0 224 268" label="שני אטומי מימן עם אלקטרון באורביטל 1s בכל אטום יוצרים תיאור מקומי של קשר עם שני אלקטרונים מזווגים.">
 <T x={112} y={23} fill={C.ink} size={15}>שני אלקטרונים, זוג קושר</T>
 <circle cx="68" cy="67" r="24" fill={plus} fillOpacity=".25" stroke={plus}/><circle cx="156" cy="67" r="24" fill={plus} fillOpacity=".25" stroke={plus}/>
 <T x={68} y={74} ltr fill={C.ink} size={20}>↑</T><T x={156} y={74} ltr fill={C.ink} size={20}>↓</T>
 <T x={68} y={110} ltr size={14}>H · 1s¹</T><T x={156} y={110} ltr size={14}>H · 1s¹</T>
 <Arrow x1={112} y1={124} x2={112} y2={148} stroke={C.ink} w={2.5} id="iqp-mobile-vb"/>
 <ellipse cx="91" cy="196" rx="36" ry="30" fill={plus} fillOpacity=".25" stroke={plus}/><ellipse cx="133" cy="196" rx="36" ry="30" fill={plus} fillOpacity=".25" stroke={plus}/>
 <circle cx="91" cy="196" r="2.5" fill={C.ink}/><circle cx="133" cy="196" r="2.5" fill={C.ink}/><T x={112} y={203} ltr fill={C.ink} size={16}>↑↓</T>
 <T x={112} y={252} ltr fill={C.ink} size={15}>H₂ · σ(1s–1s)</T>
 </Fig>}
const compactFigures={'prep-vb-pair':MobileValence,'prep-overlap-symmetry':MobileSymmetry,'prep-energy-ledger':MobileEnergy,'prep-heat-flow':MobileHeat};
const figures={'prep-vb-pair':ValencePair,'prep-overlap-symmetry':Symmetry,'prep-energy-ledger':EnergyLedger,'prep-heat-flow':HeatFlow};
export function InorganicPrepFigure({block}){
 const [zoom,setZoom]=useState(false);const Drawing=figures[block.figure],Compact=compactFigures[block.figure];
 if(!Drawing)throw Error('Unknown preparation figure '+block.figure);
 return <figure data-prep-figure={block.figure} className={'figure-block'+(zoom?' zoomed':'')}><button className="fig-zoom" type="button" aria-expanded={zoom} aria-label={zoom?'הקטנת התרשים':'הגדלת התרשים'} onClick={()=>setZoom(v=>!v)}>{zoom?'הקטנה ←':'הגדלה +'}</button>{zoom&&<p className="iqp-figure-hint">בתרשים המוגדל אפשר לגלול הצידה.</p>}<div className="fig-scroll" role="region" aria-label="איור הוראה" tabIndex={zoom?0:undefined}><div className="iqp-wide-drawing"><Drawing/></div>{!zoom&&<div className="iqp-mobile-drawing"><Compact/></div>}</div><figcaption>{block.text}</figcaption></figure>;
}
