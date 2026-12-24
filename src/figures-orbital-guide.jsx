import {bidiElement} from './bidi-react.js';
import React from 'react';
import {T,L,Arrow,Dot,Fig,figurePalette as Paint} from './figures-core.jsx';

// Original teaching diagrams. Heights show level order, never measured energy gaps.
import {guidePaint} from './figure-palette-legacy-shades.js';
const {bonding:BOND,antibonding:ANTI,result:GREEN}=guidePaint;
const pair=n=>['','↑','↑↓'][n];
const levelsFor=family=>family==='s'?[['σ1s',1,false],['σ*1s',1,true]]:
 family==='nitrogen'?[['σ2s',1,false],['σ*2s',1,true],['π2p',2,false],['σ2p',1,false],['π*2p',2,true],['σ*2p',1,true]]:
 [['σ2s',1,false],['σ*2s',1,true],['σ2p',1,false],['π2p',2,false],['π*2p',2,true],['σ*2p',1,true]];
export function orbitalGuideState(electrons,family){
 let remaining=electrons,bonding=0,antibonding=0,unpaired=0;
 const levels=levelsFor(family).map(([label,deg,anti])=>{
  const n=Math.min(remaining,2*deg);remaining-=n;
  const fill=Array.from({length:deg},(_,i)=>(n>i?1:0)+(n>deg+i?1:0));
  if(anti)antibonding+=n;else bonding+=n;
  unpaired+=fill.filter(v=>v===1).length;
  return {label,deg,anti,fill};
 });
 if(remaining)throw Error('Electron count exceeds the displayed orbital model');
 return {levels,bonding,antibonding,unpaired,order:(bonding-antibonding)/2};
}
function OrbitalDiagram({name,electrons,family}){
 const {levels,bonding,antibonding,unpaired,order}=orbitalGuideState(electrons,family);
 return <Fig viewBox="0 0 440 580" label={`דיאגרמת ערכיות של ${name}: ${electrons} אלקטרונים, ${bonding} קושרים, ${antibonding} אנטי־קושרים, סדר קשר ${order}, ${unpaired===1?'אלקטרון לא־מזווג אחד':`${unpaired} אלקטרונים לא־מזווגים`}. אנרגיה עולה למעלה; מרווחי הרמות סכמטיים.`}><g transform="translate(0 80)">
  <T palette={Paint} x={220} y={26} ltr size={20} fill={Paint.ink}>{name}</T>
  <T palette={Paint} x={220} y={53} size={12} fill={Paint.mut}>כל קו הוא אורביטל; כל חץ הוא אלקטרון</T>
  <Arrow x1={38} y1={370} x2={38} y2={83} stroke={Paint.mut} id={'guide-E-'+name}/>
  <T palette={Paint} x={23} y={88} ltr size={15} fill={Paint.ink}>E</T>
  {levels.map(({label,deg,anti,fill},i)=>{
   const y=family==='s'?290-i*110:350-i*48;
   return <g key={label}>
    <T palette={Paint} x={111} y={y+5} ltr size={15} anchor="end" fill={anti?ANTI:BOND}>{label}</T>
    {fill.map((n,j)=>{const x=deg===1?203:153+j*105;return <g key={j}>
     <L x1={x-27} y1={y} x2={x+27} y2={y} stroke={anti?ANTI:BOND} w={2.3}/>
     <T palette={Paint} x={x} y={y-9} ltr size={20} fill={Paint.ink}>{pair(n)}</T>
    </g>;})}
   </g>;
  })}
  <T palette={Paint} x={220} y={396} size={13} fill={Paint.ink}>{bonding} קושרים · {antibonding} אנטי־קושרים</T>
  <T palette={Paint} x={220} y={425} ltr size={17} fill={GREEN}>BO = ({bonding} − {antibonding}) / 2 = {order}</T>
  <T palette={Paint} x={220} y={453} size={13} fill={Paint.ink}>{unpaired===1?'אלקטרון לא־מזווג אחד: פאראמגנטי':unpaired?`${unpaired} לא־מזווגים: פאראמגנטי`:'כל האלקטרונים מזווגים: דיאמגנטי'}</T>
  <T palette={Paint} x={220} y={483} size={11} fill={Paint.mut}>{family==='s'?'סדר הרמות סכמטי. שני האורביטלים בדיאגרמה נבנים מאורביטלי 1s של אטומי המימן.':'מרווחי האנרגיה סכמטיים; אורביטלי הליבה אינם מוצגים.'}</T>
 </g></Fig>;
}
function OxygenIonComparison(){
 const species=[['O₂⁺',11],['O₂',12],['O₂⁻',13],['O₂²⁻',14]];
 return <Fig viewBox="0 0 440 465" label="השוואת O₂ ויוניו. בסדר O₂⁺, O₂, O₂⁻ ו־O₂²⁻ יש באורביטלי π* אלקטרון אחד, שניים, שלושה וארבעה; סדרי הקשר הם בהתאמה 2.5, 2, 1.5 ו־1. ב־O₂ הניטרלי יש שני אלקטרונים לא־מזווגים."><g transform="translate(0 80)">
  <T palette={Paint} x={220} y={24} size={16} fill={Paint.ink}>אותן רמות נמוכות, מילוי π* משתנה</T>
  <T palette={Paint} x={70} y={58} size={13}>מין</T><T palette={Paint} x={212} y={58} ltr size={14}>π*2p</T><T palette={Paint} x={373} y={58} ltr size={14}>BO</T>
  {species.map(([name,n],i)=>{const s=orbitalGuideState(n,'oxygen');const fill=s.levels.find(l=>l.label==='π*2p').fill,y=105+i*62;return <g key={name}>
   <T palette={Paint} x={70} y={y} ltr size={19} fill={Paint.ink}>{name}</T>
   {fill.map((e,j)=><g key={j}><L x1={155+j*80} y1={y+5} x2={205+j*80} y2={y+5} stroke={ANTI} w={2}/><T palette={Paint} x={180+j*80} y={y-5} ltr size={20} fill={Paint.ink}>{pair(e)}</T></g>)}
   <T palette={Paint} x={373} y={y} ltr size={19} fill={GREEN}>{s.order}</T>
  </g>})}
  <T palette={Paint} x={220} y={351} size={12} fill={Paint.mut}>כל אלקטרון נוסף באורביטלי π* מפחית את סדר הקשר ב־0.5</T>
  <T palette={Paint} x={220} y={375} size={11} fill={Paint.mut}>עשרת האלקטרונים ברמות הנמוכות אינם משתנים</T>
 </g></Fig>;
}
function VseprComparison(){
 return <Fig viewBox="0 0 440 535" label="CO₂: צורה קווית ושני אזורים. H₂O: צורה זוויתית, שני קשרים ושני זוגות לא־קושרים. NH₃: פירמידה משולשת, שלושה קשרים וזוג לא־קושר אחד. כל צמד נקודות מייצג זוג לא־קושר על האטום המרכזי."><g transform="translate(0 80)">
  <T palette={Paint} x={220} y={25} size={16} fill={Paint.ink}>סופרים אזורי אלקטרונים, ואז קובעים את הצורה המולקולרית.</T>
  <T palette={Paint} x={57} y={93} ltr size={17} fill={Paint.ink}>CO₂</T>
  <T palette={Paint} x={200} y={93} ltr size={20} fill={BOND}>O=C=O</T>
  <T palette={Paint} x={355} y={88} ltr size={15}>AX₂</T><T palette={Paint} x={355} y={111} size={12}>קווית</T>
  <T palette={Paint} x={57} y={220} ltr size={17} fill={Paint.ink}>H₂O</T>
  <L x1={193} y1={206} x2={157} y2={248} stroke={BOND} w={2}/><L x1={207} y1={206} x2={243} y2={248} stroke={BOND} w={2}/>
  <T palette={Paint} x={200} y={204} ltr size={19} fill={Paint.ink}>O</T><T palette={Paint} x={151} y={265} ltr size={18}>H</T><T palette={Paint} x={249} y={265} ltr size={18}>H</T>
  {[[-18,-24],[-10,-24],[10,-24],[18,-24]].map(([dx,dy],i)=><Dot key={i} cx={200+dx} cy={200+dy} r={2.5} fill={GREEN}/>)}
  <T palette={Paint} x={355} y={212} ltr size={15}>AX₂E₂</T><T palette={Paint} x={355} y={236} size={12}>זוויתית</T>
  <T palette={Paint} x={57} y={355} ltr size={17} fill={Paint.ink}>NH₃</T>
  <L x1={192} y1={340} x2={147} y2={377} stroke={BOND} w={2}/><L x1={208} y1={340} x2={253} y2={377} stroke={BOND} w={2} dash="4 4"/>
  <path d="M197 344 L203 344 L208 393 L192 393 Z" fill={BOND} opacity={.7}/>
  <T palette={Paint} x={200} y={338} ltr size={19} fill={Paint.ink}>N</T><T palette={Paint} x={137} y={392} ltr size={18}>H</T><T palette={Paint} x={263} y={392} ltr size={18}>H</T><T palette={Paint} x={200} y={416} ltr size={18}>H</T>
  <Dot cx={196} cy={311} r={2.5} fill={GREEN}/><Dot cx={204} cy={311} r={2.5} fill={GREEN}/>
  <T palette={Paint} x={355} y={350} ltr size={15}>AX₃E</T><T palette={Paint} x={355} y={374} size={12}>פירמידה משולשת</T>
  <T palette={Paint} x={220} y={443} size={11} fill={Paint.mut}>היטלים סכמטיים; כל צמד נקודות מייצג זוג לא־קושר</T>
 </g></Fig>;
}
const diagram=(name,electrons,family)=>function GuideFigure(){return <OrbitalDiagram name={name} electrons={electrons} family={family}/>};
export const orbitalGuideFigures={
 'orbital-guide-h2':diagram('H₂',2,'s'),
 'orbital-guide-n2':diagram('N₂',10,'nitrogen'),
 'orbital-guide-b2':diagram('B₂',6,'nitrogen'),
 'orbital-guide-o2':diagram('O₂',12,'oxygen'),
 'orbital-guide-f2':diagram('F₂',14,'oxygen'),
 'orbital-guide-no':diagram('NO',11,'oxygen'),
 'orbital-guide-oxygen-ions':OxygenIonComparison,
 'orbital-guide-vsepr':VseprComparison
};
