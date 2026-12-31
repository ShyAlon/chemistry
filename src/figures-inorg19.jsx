import {bidiElement} from './bidi-react.js';
import React from 'react';
import {T,L,Arrow,Dot,Box,Fig,figurePalette as Paint} from './figures-core.jsx';
import {AnimatedFigure} from './anim-core.jsx';
import {complexes,geometries} from './inorganic19-figure-data.js';
import './figure-palette-orbitals.css';

// Original didactic drawings for Inorganic lesson 19 (main-group chemistry and
// coordination compounds). Concepts follow the lesson; no lecture artwork is
// reproduced. Numbers are the slide tables (density, melting point, emission
// lines) or values recomputed here from them (photon energy = 1240/lambda in eV).
// Text is sized for a 320px phone and kept to two or three short lines; the long
// explanations live in the lesson prose, not in the art.

const C=Paint;
const Ltr=p=><T {...p} ltr/>;
const TITLE=17,READ=15,SMALL=13;
// The zoom control floats over the top-right corner of the art, so every figure
// draws its content one padded band lower and leaves that strip empty.
const PAD=30;
const pad=node=><g transform={`translate(0 ${PAD})`}>{node}</g>;
const VIEW='0 -30 340 470';

// ---------------------------------------------------------------- alkali density
const alkali=['Li','Na','K','Rb','Cs'];
const alkaliDensity=[0.534,0.971,0.862,1.532,1.873];
const alkaliMelt=[180.5,97.8,63.7,39.1,28.4];

function densityFrame(t,{params:p}){
  const i=p.m,d=alkaliDensity[i];
  const y=v=>230-Math.round(v/2*150);
  return <>
    <T x={170} y={24} size={TITLE} fill={C.ink}>צפיפות מול מים</T>
    <L x1={44} y1={230} x2={330} y2={230} stroke={C.line} w={1.6}/>
    <L x1={44} y1={230} x2={44} y2={70} stroke={C.line} w={1.6}/>
    {[0,1,2].map(v=><g key={v}>
      <L x1={38} y1={y(v)} x2={44} y2={y(v)} stroke={C.line}/>
      <T x={34} y={y(v)+5} size={SMALL} anchor="end" fill={C.ink}>{v}</T>
    </g>)}
    <L x1={44} y1={y(1)} x2={330} y2={y(1)} stroke="#3a8fd8" dash="6 4" w={2}/>
    <T x={86} y={y(1)-8} size={SMALL} anchor="middle" fill={C.ink}>מים</T>
    {alkali.map((m,k)=>{
      const yy=y(alkaliDensity[k]);
      return <g key={m}>
        <Box x={62+k*54} y={yy} w={34} h={230-yy} stroke={k===i?C.ink:C.soft} fill={k===i?'#2f4a6b':C.faint} rx={3}/>
        <T x={79+k*54} y={252} size={READ} fill={k===i?C.ink:C.mut}>{m}</T>
      </g>;
    })}
    <T x={170} y={300} size={READ} fill={C.ink}>{alkali[i]+': '+alkaliDensity[i].toFixed(2)+' g/cm³'}</T>
    <T x={170} y={332} size={READ} fill={C.ink}>{d<1?'מתחת למים: הצפה':'מעל המים: שיקוע'}</T>
    <T x={170} y={366} size={SMALL} fill={C.ink}>התכה {alkaliMelt[i]} °C</T>
  </>;
}
const densitySpec={id:'inorg19-alkali-density',mode:'parameter-only',viewBox:VIEW,
  label:p=>`עמודות צפיפות של חמש מתכות אלקליות מול קו המים. ${alkali[p.m]}: צפיפות ${alkaliDensity[p.m]} גרם לסמ״ק, ${alkaliDensity[p.m]<1?'צפה':'שוקעת'}, נקודת התכה ${alkaliMelt[p.m]} מעלות.`,
  params:[{id:'m',label:'מתכת אלקלית',min:0,max:4,step:1,value:1,options:alkali}],
  frame:(t,c)=>pad(densityFrame(t,c))};

// ---------------------------------------------------------------- flame test
const flameNames=['Li','Na','K','Rb','Cs'];
const flameLambda=[671,589,405,780,456];
const flameColor=['#e8402a','#f2d33c','#7a3fb0','#b8485c','#3a6fd8'];
const flameColorHe=['ארגמן','צהוב','סגול','אדום־כחלחל','כחול'];

function flameFrame(t,{params:p}){
  const i=p.m,lam=flameLambda[i],e=1240/lam;
  const pos=30+Math.round((lam-380)/(760-380)*290);
  return <>
    <T x={170} y={24} size={TITLE} fill={C.ink}>קו פליטה</T>
    <defs><linearGradient id="inorg19-vis" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stopColor="#6a3fb0"/><stop offset="22%" stopColor="#3a6fd8"/>
      <stop offset="42%" stopColor="#3fb06a"/><stop offset="60%" stopColor="#f2d33c"/>
      <stop offset="80%" stopColor="#e8872a"/><stop offset="100%" stopColor="#c0392b"/>
    </linearGradient></defs>
    <rect x={30} y={70} width={290} height={44} rx={4} fill="url(#inorg19-vis)" opacity=".9"/>
    <L x1={30} y1={128} x2={320} y2={128} stroke={C.line} w={1.6}/>
    {[400,500,600,700].map(n=>{
      const xx=30+Math.round((n-380)/(760-380)*290);
      return <g key={n}><L x1={xx} y1={122} x2={xx} y2={134} stroke={C.line}/><T x={xx} y={154} size={SMALL} fill={C.ink}>{n}</T></g>;
    })}
    <T x={320} y={180} size={SMALL} anchor="end" fill={C.ink}>nm</T>
    <L x1={pos} y1={62} x2={pos} y2={122} stroke={C.ink} w={3}/>
    <Dot cx={pos} cy={92} r={7} fill={flameColor[i]} stroke={C.ink}/>
    <T x={170} y={228} size={READ} fill={C.ink}>{flameNames[i]+'  '+flameLambda[i]+' nm'}</T>
    <T x={170} y={260} size={READ} fill={C.ink}>{'צבע '+flameColorHe[i]}</T>
    <T x={170} y={296} size={READ} fill={C.ink}>{e.toFixed(2)+' eV'}</T>
    <T x={170} y={330} size={SMALL} fill={C.ink}>הפרש ns מול np</T>
  </>;
}
const flameSpec={id:'inorg19-flame',mode:'parameter-only',viewBox:VIEW,
  label:p=>`קו הפליטה של ${flameNames[p.m]} באורך ${flameLambda[p.m]} ננומטר, צבע ${flameColorHe[p.m]}, אנרגיית פוטון ${(1240/flameLambda[p.m]).toFixed(2)} אלקטרון וולט.`,
  params:[{id:'m',label:'יסוד',min:0,max:4,step:1,value:1,options:flameNames}],
  frame:(t,c)=>pad(flameFrame(t,c))};

// ---------------------------------------------------------------- oxygen species
const oxyFormula=['O²⁻','O₂²⁻','O₂⁻'];
const oxyKind=['תחמוצת','פרוקסיד','סופראוקסיד'];
const oxyNames=['תחמוצת O²⁻','פרוקסיד O₂²⁻','סופראוקסיד O₂⁻'];
const oxyValence=[8,14,13];
const oxyCharge=['−2','−2','−1'];
const oxyBond=['אין קשר O−O','קשר יחיד','קשר וחצי'];

function oxyFrame(t,{params:p}){
  const i=p.m,two=i>0;
  return <>
    <Ltr x={170} y={26} size={TITLE} fill={C.ink}>{oxyFormula[i]}</Ltr>
    <T x={170} y={54} size={READ} fill={C.ink}>{oxyKind[i]}</T>
    {two?
      <g>
        <Dot cx={110} cy={130} r={34} fill={C.faint} stroke={C.line} w={2.2}/>
        <T x={110} y={138} size={20} fill={C.ink}>O</T>
        <Dot cx={230} cy={130} r={34} fill={C.faint} stroke={C.line} w={2.2}/>
        <T x={230} y={138} size={20} fill={C.ink}>O</T>
        <L x1={146} y1={130} x2={194} y2={130} stroke={C.ink} w={3}/>
        {i===2&&<L x1={146} y1={142} x2={194} y2={142} stroke={C.ink} w={1.8} dash="6 4"/>}
      </g>:
      <g>
        <Dot cx={170} cy={130} r={34} fill={C.faint} stroke={C.line} w={2.2}/>
        <T x={170} y={138} size={20} fill={C.ink}>O</T>
        {Array.from({length:8},(_,k)=>{const a=k/8*Math.PI*2;
          return <Dot key={k} cx={170+Math.cos(a)*48} cy={130+Math.sin(a)*48} r={5} fill={C.mut}/>;})}
      </g>}
    <T x={170} y={212} size={READ} fill={C.ink}>{oxyBond[i]}</T>
    <T x={170} y={244} size={READ} fill={C.ink}>{oxyValence[i]+' אלקטרוני ערכיות'}</T>
    <T x={170} y={276} size={READ} fill={C.ink}>{'מטען '+oxyCharge[i]}</T>
    <T x={170} y={316} size={SMALL} fill={C.ink}>חמצן: −2 בתחמוצת</T>
    <T x={170} y={344} size={SMALL} fill={C.ink}>−1 בפרוקסיד, −½ בסופראוקסיד</T>
  </>;
}
const oxySpec={id:'inorg19-oxygen-species',mode:'parameter-only',viewBox:VIEW,
  label:p=>`${oxyKind[p.m]} ${oxyFormula[p.m]}: ${oxyBond[p.m]}, מטען ${oxyCharge[p.m]}, ${oxyValence[p.m]} אלקטרוני ערכיות.`,
  params:[{id:'m',label:'יון חמצן',min:0,max:2,step:1,value:1,options:oxyNames}],
  frame:(t,c)=>pad(oxyFrame(t,c))};

// ---------------------------------------------------------------- magnetic moment
const magNames=['Fe²⁺ 3d⁶','Fe³⁺ 3d⁵','Cu⁺ 3d¹⁰','Cu²⁺ 3d⁹','Cr³⁺ 3d³','Ti⁴⁺ 3d⁰'];
const magD=[6,5,10,9,3,0];
const magUnpaired=[4,5,0,1,3,0];
const magClass=['פאראמגנטי','פאראמגנטי','דיאמגנטי','פאראמגנטי','פאראמגנטי','דיאמגנטי'];
const fillD=n=>{const a=[0,0,0,0,0];let left=n;for(let k=0;k<5&&left>0;k++){a[k]=1;left--}for(let k=0;k<5&&left>0;k++){a[k]=2;left--}return a};

function magFrame(t,{params:p}){
  const i=p.m,occ=fillD(magD[i]),n=magUnpaired[i];
  const mu=n?Math.sqrt(n*(n+2)).toFixed(2):'0';
  return <>
    <Ltr x={170} y={26} size={TITLE} fill={C.ink}>{magNames[i]}</Ltr>
    <T x={170} y={54} size={SMALL} fill={C.ink}>אכלוס לפי הונד</T>
    {occ.map((k,j)=>{
      const x=20+j*60;
      return <g key={j}>
        <Box x={x} y={92} w={52} h={54} stroke={C.line} fill={C.faint} rx={5}/>
        {k>=1&&<Arrow x1={x+12} y1={140} x2={x+12} y2={98} stroke="#3a8fd8" id={'mu'+j}/>}
        {k===2&&<Arrow x1={x+40} y1={98} x2={x+40} y2={140} stroke="#c46a72" id={'md'+j}/>}
      </g>;
    })}
    <T x={170} y={192} size={READ} fill={C.ink}>{n+' לא־מזווגים'}</T>
    <T x={170} y={226} size={READ} fill={C.ink}>{'μ = '+mu+' μB'}</T>
    <T x={170} y={260} size={READ} fill={C.ink}>{magClass[i]}</T>
    <T x={170} y={298} size={SMALL} fill={C.ink}>{n?'יש מומנט מגנטי':'הכל מזווג'}</T>
  </>;
}
const magSpec={id:'inorg19-magnetic-moment',mode:'parameter-only',viewBox:VIEW,
  label:p=>`${magNames[p.m]}: ${magUnpaired[p.m]} אלקטרונים לא מזווגים, מומנט ${magUnpaired[p.m]?Math.sqrt(magUnpaired[p.m]*(magUnpaired[p.m]+2)).toFixed(2):'0'} מגנטון בוהר, ${magClass[p.m]}.`,
  params:[{id:'m',label:'יון',min:0,max:5,step:1,value:0,options:magNames}],
  frame:(t,c)=>pad(magFrame(t,c))};

// ---------------------------------------------------------------- complex anatomy
const cxNames=complexes.map(c=>c.formula);

function complexFrame(t,{params:p}){
  const c=complexes[p.m],cx=170,cy=110;
  return <>
    <Ltr x={170} y={24} size={TITLE} fill={C.ink}>{c.formula}</Ltr>
    {c.sites.map(([,],k)=>{
      const a=[-90,-30,30,90,150,210][k]*Math.PI/180;
      const x=cx+Math.cos(a)*78, y=cy+Math.sin(a)*62;
      return <g key={k}>
        <L x1={cx} y1={cy} x2={x} y2={y} stroke={C.soft} w={1.8}/>
        <Dot cx={x} cy={y} r={18} fill={C.faint} stroke={C.line} w={1.6}/>
        <T x={x} y={y+5} size={SMALL} fill={C.ink}>{c.ligand}</T>
      </g>;
    })}
    <Dot cx={cx} cy={cy} r={22} fill="#2f4a6b" stroke={C.ink} w={2.4}/>
    <T x={cx} y={cy+6} size={READ} fill="#f4f8ff">{c.center}</T>
    <T x={40} y={250} size={READ} anchor="start" fill={C.ink}>{'יון '+c.center}</T>
    <T x={40} y={282} size={READ} anchor="start" fill={C.ink}>{'ליגנד '+c.ligand}</T>
    <T x={40} y={314} size={READ} anchor="start" fill={C.ink}>{'חמצון '+c.on}</T>
    <T x={40} y={346} size={READ} anchor="start" fill={C.ink}>{'CN '+c.cn}</T>
    <T x={170} y={392} size={SMALL} fill={C.ink}>{c.outer}</T>
  </>;
}
const complexSpec={id:'inorg19-complex-anatomy',mode:'parameter-only',viewBox:VIEW,
  label:p=>`${complexes[p.m].formula}: יון מרכזי ${complexes[p.m].center}, ליגנד ${complexes[p.m].ligand}, מספר חמצון ${complexes[p.m].on}, מספר קואורדינציה ${complexes[p.m].cn}.`,
  params:[{id:'m',label:'קומפלקס',min:0,max:2,step:1,value:0,options:cxNames}],
  frame:(t,c)=>pad(complexFrame(t,c))};

// ---------------------------------------------------------------- geometries
const geoNames=geometries.map(g=>g.name+', CN '+g.cn);

function geoFrame(t,{params:p}){
  const g=geometries[p.m],cx=170,cy=150,r=g.id==='tetrahedral'?96:108;
  return <>
    <T x={170} y={26} size={TITLE} fill={C.ink}>{g.name}</T>
    {g.angles.map((a,k)=>{
      const x=cx+Math.cos(a*Math.PI/180)*r, y=cy+Math.sin(a*Math.PI/180)*r;
      return <g key={k}>
        <L x1={cx} y1={cy} x2={x} y2={y} stroke={C.soft} w={1.8}/>
        <Dot cx={x} cy={y} r={16} fill={C.faint} stroke={C.line} w={1.6}/>
        <T x={x} y={y+5} size={SMALL} fill={C.ink}>L</T>
      </g>;
    })}
    <Dot cx={cx} cy={cy} r={20} fill="#2f4a6b" stroke={C.ink} w={2.4}/>
    <T x={cx} y={cy+7} size={READ} fill="#f4f8ff">M</T>
    <T x={170} y={300} size={READ} fill={C.ink}>{'CN '+g.cn}</T>
    <T x={170} y={334} size={READ} fill={C.ink}>{'זווית '+g.angle}</T>
    <T x={170} y={370} size={SMALL} fill={C.ink}>{g.id==='square-planar'?'במישור אחד':'לא במישור אחד'}</T>
  </>;
}
const geoSpec={id:'inorg19-geometry',mode:'parameter-only',viewBox:VIEW,
  label:p=>`גיאומטריה ${geometries[p.m].name} עם ${geometries[p.m].cn} אתרים וזווית אופיינית ${geometries[p.m].angle}.`,
  params:[{id:'m',label:'גיאומטריה',min:0,max:3,step:1,value:3,options:geoNames}],
  frame:(t,c)=>pad(geoFrame(t,c))};

// ---------------------------------------------------------------- EDTA (static)
function EdtaFigure(){
  const donor=(x1,y1,x2,y2,ch)=>[
    <L key="b" x1={x1} y1={y1} x2={x2} y2={y2} stroke={C.line} w={2}/>,
    <Dot key="d" cx={x2} cy={y2} r={15} fill={C.faint} stroke={C.line} w={1.6}/>,
    <T key="t" x={x2} y={y2+5} size={SMALL} fill={C.ink}>{ch}</T>];
  return <Fig id="inorg19-edta" viewBox={VIEW}
    label="EDTA חופשי משמאל: שני אטומי חנקן וארבעה חמצני קרבוקסילט, שישה אתרי תרומה פנויים. מימין: אותו ליגנד עוטף יון מתכת מרכזי בשישה אתרי תרומה.">
    {pad(<>
      <T x={88} y={14} size={READ} fill={C.ink}>EDTA חופשי</T>
      <L x1={88} y1={92} x2={88} y2={110} stroke={C.line} w={2.4}/>
      <L x1={88} y1={126} x2={88} y2={144} stroke={C.line} w={2.4}/>
      <L x1={88} y1={160} x2={88} y2={178} stroke={C.line} w={2.4}/>
      <Dot cx={88} cy={78} r={17} fill={C.faint} stroke={C.line} w={1.6}/>
      <T x={88} y={84} size={SMALL} fill={C.ink}>N</T>
      <Dot cx={88} cy={192} r={17} fill={C.faint} stroke={C.line} w={1.6}/>
      <T x={88} y={198} size={SMALL} fill={C.ink}>N</T>
      {donor(88,60,40,40,'O')}{donor(88,60,136,40,'O')}
      {donor(88,210,40,230,'O')}{donor(88,210,136,230,'O')}
      <T x={88} y={290} size={SMALL} fill={C.ink}>שני חנקנים</T>
      <T x={88} y={318} size={SMALL} fill={C.ink}>ארבעה חמצנים</T>
      <T x={88} y={352} size={SMALL} fill={C.ink}>שישה אתרים פנויים</T>

      <L x1={176} y1={40} x2={176} y2={250} stroke={C.soft} dash="6 6"/>
      <T x={256} y={14} size={READ} fill={C.ink}>EDTA סביב מתכת</T>
      {[[-90,'N'],[-30,'O'],[30,'O'],[90,'N'],[150,'O'],[210,'O']].map(([a,ch],k)=>{
        const x=256+Math.cos(a*Math.PI/180)*62, y=130+Math.sin(a*Math.PI/180)*62;
        return <g key={k}>
          <L x1={256} y1={130} x2={x} y2={y} stroke={C.soft} w={1.8}/>
          <Dot cx={x} cy={y} r={15} fill={C.faint} stroke={C.line} w={1.6}/>
          <T x={x} y={y+5} size={SMALL} fill={C.ink}>{ch}</T>
        </g>;
      })}
      <Dot cx={256} cy={130} r={20} fill="#2f4a6b" stroke={C.ink} w={2.4}/>
      <T x={256} y={138} size={READ} fill="#f4f8ff">M</T>
      <T x={256} y={290} size={SMALL} fill={C.ink}>שישה אתרים קשורים</T>
      <T x={256} y={318} size={SMALL} fill={C.ink}>טבעת סגורה</T>
      <T x={256} y={352} size={SMALL} fill={C.ink}>אפקט הקלאט</T>
    </>)}
  </Fig>;
}

// ---------------------------------------------------------------- isomers
const isoNames=['[Pt(NH₃)₂Cl₂] cis','[Pt(NH₃)₂Cl₂] trans','[Pt(NH₃)₃Cl]⁺','[CoCl₂(NH₃)₄]⁺ cis','[CoCl₂(NH₃)₄]⁺ trans'];
const isoCount=['שני איזומרים','שני איזומרים','איזומר אחד','שני איזומרים','שני איזומרים'];
const isoNote=['כלורידים סמוכים','כלורידים מנוגדים','המיקומים שקולים','כלורידים סמוכים','כלורידים מנוגדים'];

function isoFrame(t,{params:p}){
  const i=p.m,cx=170,cy=130;
  if(i<3){
    const sq=[[cx,64],[cx,196],[cx-88,cy],[cx+88,cy]];
    const labels=i===0?['Cl','NH₃','Cl','NH₃']:i===1?['Cl','Cl','NH₃','NH₃']:['Cl','NH₃','NH₃','NH₃'];
    return <>
      <T x={cx} y={24} size={TITLE} fill={C.ink}>מרובעת־מישורית</T>
      <Box x={52} y={36} w={236} h={188} stroke={C.soft} dash="5 5" rx={8}/>
      {sq.map(([x,y],k)=><g key={k}>
        <L x1={cx} y1={cy} x2={x} y2={y} stroke={C.line} w={2}/>
        <Dot cx={x} cy={y} r={19} fill={labels[k]==='Cl'?'#8fb4d8':C.faint} stroke={C.line} w={1.6}/>
        <T x={x} y={y+5} size={SMALL} fill={C.ink}>{labels[k]}</T>
      </g>)}
      <Dot cx={cx} cy={cy} r={18} fill="#2f4a6b" stroke={C.ink} w={2.4}/>
      <T x={cx} y={cy+6} size={READ} fill="#f4f8ff">Pt</T>
      <T x={cx} y={266} size={READ} fill={C.ink}>{isoCount[i]}</T>
      <T x={cx} y={296} size={SMALL} fill={C.ink}>{isoNote[i]}</T>
      <T x={cx} y={330} size={SMALL} fill={C.ink}>{isoNames[i]}</T>
    </>;
  }
  const oc=[[cx,66],[cx,194],[cx-82,100],[cx+82,100],[cx-82,160],[cx+82,160]];
  const labels=i===3?['Cl','Cl','NH₃','NH₃','NH₃','NH₃']:['Cl','NH₃','NH₃','Cl','NH₃','NH₃'];
  return <>
    <T x={cx} y={24} size={TITLE} fill={C.ink}>אוקטהדרלית</T>
    {oc.map(([x,y],k)=><g key={k}>
      <L x1={cx} y1={cy} x2={x} y2={y} stroke={C.line} w={2}/>
      <Dot cx={x} cy={y} r={19} fill={labels[k]==='Cl'?'#8fb4d8':C.faint} stroke={C.line} w={1.6}/>
      <T x={x} y={y+5} size={SMALL} fill={C.ink}>{labels[k]}</T>
    </g>)}
    <Dot cx={cx} cy={cy} r={18} fill="#2f4a6b" stroke={C.ink} w={2.4}/>
    <T x={cx} y={cy+6} size={READ} fill="#f4f8ff">Co</T>
    <T x={cx} y={266} size={READ} fill={C.ink}>{isoCount[i]}</T>
    <T x={cx} y={296} size={SMALL} fill={C.ink}>{isoNote[i]}</T>
    <T x={cx} y={330} size={SMALL} fill={C.ink}>{isoNames[i]}</T>
  </>;
}
const isoSpec={id:'inorg19-isomers',mode:'parameter-only',viewBox:VIEW,
  label:p=>`${isoNames[p.m]}: ${isoCount[p.m]}.`,
  params:[{id:'m',label:'מקרה',min:0,max:4,step:1,value:0,options:isoNames}],
  frame:(t,c)=>pad(isoFrame(t,c))};

// ---------------------------------------------------------------- exports
const wrap=spec=>props=><AnimatedFigure spec={spec} accent={props.accent}/>;

export const inorg19Figures={
  'inorg19-alkali-density':wrap(densitySpec),
  'inorg19-flame':wrap(flameSpec),
  'inorg19-oxygen-species':wrap(oxySpec),
  'inorg19-magnetic-moment':wrap(magSpec),
  'inorg19-complex-anatomy':wrap(complexSpec),
  'inorg19-geometry':wrap(geoSpec),
  'inorg19-edta':EdtaFigure,
  'inorg19-isomers':wrap(isoSpec),
};
export const inorg19Schematic=new Set(Object.keys(inorg19Figures));
export const inorg19Specs=[densitySpec,flameSpec,oxySpec,magSpec,complexSpec,geoSpec,isoSpec];
