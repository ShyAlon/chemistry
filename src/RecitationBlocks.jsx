import React from 'react';
import {bidiElement} from './bidi-display.js';
import {Formula} from './Formula.js';
import formulaContexts from './recitation-formula-contexts.json';
import graphUrl from './recitation-4-q5b.svg';
import './recitation-blocks.css';
import {TheoryTable} from './TheoryTable.jsx';

export function RecitationBlocks({blocks,Rich}) {
 return <div className="recitation-blocks">{blocks.map((b,i)=>{
  if(b.type==='formula')return <Formula key={i} text={b.text} context={formulaContexts[b.text]}/>;
  if(b.type==='rec4Graph')return <figure className="recitation-graph" key={i}>
   <img src={graphUrl} width="660" height="350" alt="גרף שינוי האנרגיה החופשית מול הטמפרטורה. שתי נקודות הגרף מפורטות בנתונים."/>
  </figure>;
  if(b.type==='table')return <TheoryTable key={i} label={b.caption?undefined:'טבלת נתוני תרגול'} table={{caption:b.caption,columns:b.rows[0].map((label,j)=>({label,dir:b.columnDirs?.[j]??(b.caption?'auto':'ltr')})),rows:b.rows.slice(1)}}/>;
  return bidiElement('p',{key:i},<Rich text={b.text}/>);
 })}</div>;
}
