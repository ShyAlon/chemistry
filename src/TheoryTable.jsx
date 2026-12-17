import {bidiElement} from './bidi-display.js';
import React,{useEffect,useId,useRef,useState} from 'react';
import './theory-table.css';

export function TheoryTable({table}) {
 const {caption,columns,rows}=table;
 const id=useId(),scroll=useRef(null),grid=useRef(null);
 const [overflow,setOverflow]=useState(false);
 useEffect(()=>{
  const region=scroll.current,element=grid.current;
  const measure=()=>setOverflow(region.scrollWidth>region.clientWidth+1);
  measure();
  const observer=new ResizeObserver(measure);
  observer.observe(region);observer.observe(element);
  return()=>observer.disconnect();
 },[table]);
 return <div className="theory-table-block" dir="rtl">
  <span className="theory-table-title" id={id+'-title'}>{caption}</span>
  {overflow&&<p className="theory-table-hint" id={id+'-hint'}>אפשר לגלול את הטבלה הצידה כדי לראות את כל העמודות.</p>}
  <div ref={scroll} className="theory-table-scroll" role={overflow?'region':undefined} aria-labelledby={overflow?id+'-title':undefined} aria-describedby={overflow?id+'-hint':undefined} tabIndex={overflow?0:undefined}>
   <table ref={grid} className={table.wrapRowLabels?'theory-table theory-table-wrap-row-labels':'theory-table'} aria-labelledby={id+'-title'}>
    <thead><tr>{columns.map(({label},i)=><th key={i} scope="col">{label}</th>)}</tr></thead>
    <tbody>{rows.map((row,r)=><tr key={r}>{row.map((cell,c)=>{
     const Tag=c===0?'th':'td';
     const annotated=cell!==null&&typeof cell==='object';
    return <Tag key={c} scope={c===0?'row':undefined}><bdi dir={cell===null?'auto':columns[c].dir??'auto'}>{annotated?cell.text:cell??'לא צוינה'}</bdi>
     {annotated&&<bdi className="theory-table-note" dir={cell.noteDir??'auto'}>{cell.note}</bdi>}</Tag>;
    })}</tr>)}</tbody>
   </table>
  </div>
 </div>;
}
