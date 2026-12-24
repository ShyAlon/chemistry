import {orbitalGuideFigures} from './figures-orbital-guide.jsx';
import {bidiElement} from './bidi-react.js';
import React from 'react';
import {C,T,L,Arrow,Dot,Fig,figurePalette as Paint} from './figures-core.jsx';
import {AnimatedFigure} from './anim-core.jsx';
import './figure-palette-orbitals.css';

// Original, qualitative diagrams. Orbital colors label phase, never charge.
const pos='#7ab6f6',neg='#f3979f',sig='#f2c77d';
const Ltr=p=><T {...p} ltr/>;
const orb=(x,y,r,fill,op=.45)=><ellipse cx={x} cy={y} rx={r} ry={r*.65} fill={fill} opacity={op}/>;
function pair(x,y,angle,r=19){return <g transform={`rotate(${angle} ${x} ${y})`}>{orb(x+r*.79,y,r,pos,.72)}{orb(x-r*.79,y,r,neg,.72)}</g>}
const center=(x,y,text)=><><Dot cx={x} cy={y} r={12} fill={C.faint} stroke={C.line}/><Ltr x={x} y={y+4} size={11}>{text}</Ltr></>;
// The static figures share these role aliases. Dark and printed diagrams retain their original shades.
const staticPaint={
 phasePlus:`var(--figure-phase-plus-edge, ${pos})`,
 phaseMinus:`var(--figure-phase-minus-edge, ${neg})`,
 sigma:`var(--figure-bonding, ${sig})`,
 substituent:`var(--figure-action, ${pos})`,
};
const StaticT=p=><T palette={Paint} {...p}/>;
const StaticLtr=p=><StaticT {...p} ltr/>;
const staticCenter=(x,y,text)=><><Dot cx={x} cy={y} r={12} fill={Paint.faint} stroke={Paint.line}/><StaticLtr x={x} y={y+4} size={11}>{text}</StaticLtr></>;
const hfNames=['F 2s','F 2pₓ','F 2pᵧ','F 2p_z'];
const hfAnswer=['סימטריה מתאימה, פער האנרגיה גדול','חפיפה מתאפסת בגלל הסימטריה','חפיפה מתאפסת בגלל הסימטריה','חפיפה לאורך הציר והתאמת אנרגיה'];
const hfSpec={id:'inorg-hf-overlap',mode:'timeline',viewBox:'0 0 360 185',duration:7,poster:0,
 label:p=>`השוואת H 1s עם ${hfNames[p.orb]} לאורך הציר z. ציור איכותי.`,
 params:[{id:'orb',label:'אורביטל הפלואור',min:0,max:3,step:1,value:0,options:hfNames}],
 stages:[{at:0,label:'בודקים את האורביטלים'},{at:.5,label:'השוואת התנאים'}],
 frame:(t,{params:p})=><>
  <L x1={34} y1={79} x2={326} y2={79} stroke={C.mut} dash="4 4"/><Ltr x={318} y={70} size={14}>z</Ltr>
  {orb(115,79,32,pos)}
  {p.orb===0?<><circle cx="245" cy="79" r="35" fill={pos} opacity=".43"/><circle cx="245" cy="79" r="13" fill={neg} opacity=".45"/></>:pair(245,79,p.orb===3?180:90,26)}
  {center(115,79,'H')}{center(245,79,'F')}
  <Ltr x={115} y={136} size={15}>H 1s</Ltr><Ltr x={245} y={136} size={15}>{hfNames[p.orb]}</Ltr>
  <T x={180} y={166} size={15} fill={t>=.5?sig:C.ink}>{t>=.5?hfAnswer[p.orb]:'האם אורביטלים אלה מתערבבים משמעותית?'}</T>
 </>};
function HfLevels(){const levels=[[41,'σ*','–',staticPaint.sigma],[129,'σ','↑↓',staticPaint.sigma],[168,'n  (≈ F 2s)','↑↓',staticPaint.phasePlus]];
 return <Fig id="inorg-hf-levels" label="רמות HF וספירת אלקטרוני הערכיות. רמות לא קושרות מסומנות n. אנרגיה עולה כלפי מעלה." viewBox="0 -37 360 244">
  <Arrow x1={57} y1={177} x2={57} y2={39} stroke={Paint.mut} id="hf-energy"/><StaticLtr x={35} y={47} size={14}>E</StaticLtr>
  {levels.map(([y,n,e,c])=><g key={n}><L x1={117} y1={y} x2={203} y2={y} stroke={c} w={2.2}/><StaticLtr x={160} y={y-4} size={15}>{e}</StaticLtr><StaticLtr x={253} y={y+4} size={14}>{n}</StaticLtr></g>)}
  <L x1={113} y1={92} x2={151} y2={92} stroke={staticPaint.phasePlus} w={2.2}/><L x1={165} y1={92} x2={203} y2={92} stroke={staticPaint.phasePlus} w={2.2}/>
  <StaticLtr x={132} y={88} size={15}>↑↓</StaticLtr><StaticLtr x={184} y={88} size={15}>↑↓</StaticLtr><StaticLtr x={253} y={96} size={14}>n (2pₓ, 2pᵧ)</StaticLtr>
  <StaticT x={180} y={196} size={13}>n = לא־קושר · רמות ערכיות בלבד</StaticT>
 </Fig>}
const shapeNames=['sp','sp²','sp³','sp³d','sp³d²'];
const shapeEnds=[[[95,85],[269,85]],[[128,115],[232,115],[180,25]],[[98,103],[262,103],[162,26],[206,160]],[[86,77],[268,78],[213,112],[180,15],[180,155]],[[106,85],[254,85],[180,19],[180,153],[147,107],[213,63]]];
const shapeSpec={id:'inorg-hybrid-shapes',mode:'timeline',viewBox:'0 -37 360 245',duration:7,
 label:p=>`היטל של ${p.groups+2} כיווני הכלאה. ${shapeNames[p.groups]}, ${p.groups>2?'גיאומטריה במודל המבוא.':`נותרו ${2-p.groups} אורביטלי p.`}`,
 params:[{id:'groups',label:'מספר האזורים סביב האטום',min:0,max:4,step:1,value:1,options:['2','3','4','5','6']}],
 stages:[{at:0,label:'אורביטלים על אטום אחד'},{at:.45,label:'כיוונים במרחב'}],
 frame:(t,{params:p})=><>
  {t>=.45?shapeEnds[p.groups].map(([x,y],i)=><g key={i}><L x1={180} y1={85} x2={x} y2={y} stroke={sig} w={i===3?4:2} dash={(p.groups===2&&i===2||p.groups===4&&i===5)?'5 4':undefined}/><ellipse cx={x} cy={y} rx={13} ry={9} transform={`rotate(${Math.atan2(y-85,x-180)*180/Math.PI} ${x} ${y})`} fill={sig} opacity={.65}/></g>):<><Ltr x={124} y={48} size={17}>s</Ltr><Ltr x={218} y={48} size={17}>p × {Math.min(p.groups+1,3)}</Ltr>{p.groups>=3&&<Ltr x={296} y={48} size={17}>d × {p.groups-2}</Ltr>}{p.groups>=3&&<T x={180} y={70} size={12}>סימון גיאומטרי של מודל המבוא</T>}</>}
  {center(180,85,'A')}
  <Ltr x={102} y={185} size={17} fill={sig}>{t>=.45?shapeNames[p.groups]:''}</Ltr>
  <T x={220} y={185} size={15}>{t>=.45?['שני p נשארים','אורביטל p אחד נותר','לא נשאר p לא מוכלא','דו־פירמידה טריגונלית','אוקטהדרון'][p.groups]:'הכיוונים יופיעו בשלב הבא'}</T>
  {t>=.45&&p.groups===2&&<T x={108} y={145} size={12} fill={C.mut}>היטל של טטרהדרון</T>}
 </>};
function BondOverlap(){return <Fig id="inorg-bond-overlap" label="שלושה חתכי קשרים: באתאן רק חפיפת סיגמא; באתן גם זוג אונות פאי; באתין שני זוגות פאי במישורים ניצבים." viewBox="0 0 360 401">
 {['C₂H₆','C₂H₄','C₂H₂'].map((m,i)=>{const y=55+i*100;return <g key={m}>
  <StaticLtr x={56} y={y+5} size={16}>{m}</StaticLtr><L x1={127} y1={y} x2={303} y2={y} stroke={Paint.mut} dash="3 3"/>
  <ellipse cx="215" cy={y} rx="56" ry="10" fill={staticPaint.sigma} opacity=".7"/>
  {i>0&&<><ellipse cx="215" cy={y-22} rx="58" ry="9" fill={staticPaint.phasePlus} opacity="var(--figure-orbital-lobe-opacity, .65)"/><ellipse cx="215" cy={y+22} rx="58" ry="9" fill={staticPaint.phaseMinus} opacity="var(--figure-orbital-lobe-opacity, .65)"/></>}
  {i===2&&<><ellipse cx="215" cy={y-10} rx="60" ry="5" fill="none" stroke={staticPaint.phasePlus} strokeWidth="2" strokeDasharray="4 3"/><ellipse cx="215" cy={y+10} rx="60" ry="5" fill="none" stroke={staticPaint.phaseMinus} strokeWidth="2" strokeDasharray="4 3"/></>}
  {staticCenter(148,y,'C')}{staticCenter(282,y,'C')}
  <StaticLtr x={215} y={y+49} size={14} fill={staticPaint.sigma}>{['σ','σ + π','σ + π + π'][i]}</StaticLtr>
 </g>})}
 <L x1={57} y1={345} x2={57} y2={387} stroke={staticPaint.phasePlus} w={3}/><L x1={36} y1={366} x2={78} y2={366} stroke={staticPaint.phaseMinus} w={3}/>
 <Dot cx={57} cy={366} r={4} fill={Paint.ink}/><StaticT x={208} y={362} size={14}>מבט קצה בקשר משולש</StaticT><StaticT x={208} y={382} size={13}>שני כיווני π ניצבים</StaticT>
 </Fig>}
const twistSpec={id:'inorg-pi-twist',mode:'parameter-only',viewBox:'0 -37 360 257',
 label:'מבט קצה לאורך ציר הקשר. פיתול בין אורביטלי p משנה את החפיפה הצידית אך לא את סימטריית הסיגמא סביב הציר.',
 params:[{id:'angle',label:'זווית הפיתול במעלות',min:0,max:90,step:15,value:0}],
 frame:(_,{params:p})=>{
 const angle=p.angle;
 return <>
  <T x={180} y={22} size={15}>מבט לאורך ציר הקשר</T>
  <circle cx="180" cy="92" r="44" fill="none" stroke={sig} strokeWidth="2" strokeDasharray="3 4"/>
  <g transform="rotate(90 180 92)">{orb(151,92,25,pos,.42)}{orb(209,92,25,neg,.42)}</g>
  <g data-figure-result='twist-orbital' transform={`rotate(${90+angle} 180 92)`}><ellipse cx="151" cy="92" rx="25" ry="16" fill="none" stroke={pos} strokeWidth="2.5"/><ellipse cx="209" cy="92" rx="25" ry="16" fill="none" stroke={neg} strokeWidth="2.5"/></g>
  <Dot cx={180} cy={92} r={5} fill={C.ink}/>
  <Ltr x={285} y={96} fill={sig} size={17}>{angle}°</Ltr>
  <T x={177} y={158} size={14}>המעגל מסמן את סימטריית σ סביב הציר</T>
  <T x={91} y={185} size={14}>חפיפת π יחסית</T>
  <rect x="167" y="174" width="128" height="13" rx="4" fill="none" stroke={C.mut}/>
  <rect data-figure-result='overlap-bar' x="168" y="175" width={angle===90?0:126*Math.cos(angle*Math.PI/180)} height="11" rx="3" fill={pos}/>
  <T x={180} y={211} size={12} fill={C.mut}>קירוב צורני בלבד, לא גרף אנרגיה</T>
 </>}};
function CisTrans(){return <Fig id="inorg-cis-trans" label="שני איזומרים של 1,2־דיכלורואתן. בציס הכלורים באותו צד של הקשר הכפול, בטרנס הם בצדדים מנוגדים." viewBox="0 -37 360 206">
 {[false,true].map((trans,i)=>{const a=34+i*169,b=a+78;return <g key={i}>
  <L x1={a+19} y1={82} x2={b-2} y2={82} stroke={Paint.ink}/><L x1={a+19} y1={88} x2={b-2} y2={88} stroke={Paint.ink}/>
  {[false,true].map(right=>{const x=right?b+10:a+7,dx=right?1:-1,hal=right&&trans?1:-1;return <g key={String(right)}>
   <L x1={x+dx*8} y1={85+hal*8} x2={x+dx*22} y2={85+hal*28} stroke={staticPaint.substituent}/><L x1={x+dx*8} y1={85-hal*8} x2={x+dx*22} y2={85-hal*28} stroke={Paint.mut}/>
   <StaticLtr x={x+dx*27} y={89+hal*39} size={14} fill={staticPaint.substituent}>Cl</StaticLtr><StaticLtr x={x+dx*27} y={89-hal*39} size={14}>H</StaticLtr>
   <StaticLtr x={x} y={90} size={15}>C</StaticLtr>
  </g>})}
  <StaticT x={(a+b)/2+8} y={153} size={16}>{trans?'טרנס':'ציס'}</StaticT>
 </g>})}
 </Fig>}
function SCharacter(){return <Fig id="inorg-s-character" label="חלקו של אורביטל s: רבע ב-sp3, שליש ב-sp2 וחצי ב-sp." viewBox="0 -37 360 211">
 <T x={161} y={25} size={14} fill={Paint.sLabel}>החלק של s</T><T x={251} y={25} size={14} fill={Paint.pLabel}>החלק של p</T>
 {[['sp³',.25,'25%'],['sp²',1/3,'≈33%'],['sp',.5,'50%']].map(([n,f,q],i)=>{const y=48+i*40;return <g key={n}><Ltr palette={Paint} x={55} y={y+13} size={17}>{n}</Ltr><rect x="91" y={y} width={188*f} height="16" fill={Paint.sBand}/><rect x={91+188*f} y={y} width={188*(1-f)} height="16" fill={Paint.pBand}/><Ltr palette={Paint} x={315} y={y+13} size={15}>{q}</Ltr></g>})}
 </Fig>}
const wrap=spec=>function InorgAnimation({accent}){return <AnimatedFigure spec={spec} accent={accent}/>};
export const inorg15Figures={...orbitalGuideFigures,'inorg-hf-overlap':wrap(hfSpec),'inorg-hf-levels':HfLevels,'inorg-hybrid-shapes':wrap(shapeSpec),'inorg-bond-overlap':BondOverlap,'inorg-pi-twist':wrap(twistSpec),'inorg-s-character':SCharacter,'inorg-cis-trans':CisTrans};
export const inorg15Schematic=new Set(Object.keys(inorg15Figures));
