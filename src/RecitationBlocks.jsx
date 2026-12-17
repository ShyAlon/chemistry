import React from 'react';
import {bidiElement} from './bidi-display.js';
import {Formula} from './Formula.js';
import graphUrl from './recitation-4-q5b.svg';
import './recitation-blocks.css';
import {TheoryTable} from './TheoryTable.jsx';

export function RecitationBlocks({blocks,Rich}) {
 return <div className="recitation-blocks">{blocks.map((b,i)=>{
  if(b.type==='formula')return <Formula key={i} text={b.text}/>;
  if(b.type==='rec4Graph')return <figure className="recitation-graph" key={i}>
   <img src={graphUrl} width="660" height="350" alt="גרף שינוי האנרגיה החופשית מול הטמפרטורה. שתי נקודות הגרף מפורטות בנתונים."/>
  </figure>;
  if(b.type==='table'&&b.caption)return <TheoryTable key={i} table={{caption:b.caption,columns:b.rows[0].map((label,j)=>({label,dir:b.columnDirs?.[j]??'auto'})),rows:b.rows.slice(1)}}/>;
  if(b.type==='table')return <div className="recitation-table" key={i}><table><thead><tr>{b.rows[0].map((v,j)=><th scope="col" key={j}><bdi>{v}</bdi></th>)}</tr></thead><tbody>{b.rows.slice(1).map((row,r)=><tr key={r}><th scope="row"><bdi dir="ltr">{row[0]}</bdi></th>{row.slice(1).map((v,j)=><td key={j}><bdi dir="ltr">{v}</bdi></td>)}</tr>)}</tbody></table></div>;
  return bidiElement('p',{key:i},<Rich text={b.text}/>);
 })}</div>;
}
