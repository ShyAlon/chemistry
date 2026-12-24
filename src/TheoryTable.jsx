import {bidiElement} from './bidi-display.js';
import React from 'react';
import {TableView} from './TableView.jsx';
import './theory-table.css';

export function TheoryTable({table,label}) {
 const {caption,columns,rows}=table;
 return <TableView caption={caption} label={label} className="theory-table-block" tableClassName={table.wrapRowLabels?'theory-table theory-table-wrap-row-labels':'theory-table'} dir="rtl">
   <thead><tr>{columns.map(({label,dir},i)=><th key={i} scope="col"><bdi dir={dir??'auto'}>{label}</bdi></th>)}</tr></thead>
   <tbody>{rows.map((row,r)=><tr key={r}>{row.map((cell,c)=>{
     const Tag=c===0?'th':'td';
     const annotated=cell!==null&&typeof cell==='object';
     return <Tag key={c} scope={c===0?'row':undefined}><bdi dir={cell===null?'auto':columns[c].dir??'auto'}>{annotated?cell.text:cell??'לא צוינה'}</bdi>
     {annotated&&<bdi className="theory-table-note" dir={cell.noteDir??'auto'}>{cell.note}</bdi>}</Tag>;
    })}</tr>)}</tbody>
  </TableView>;
}
