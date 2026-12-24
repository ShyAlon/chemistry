// Required: the JSX transform in this repo emits bidiElement calls for text, so every JSX file imports it.
import {bidiElement} from './bidi-react.js';
import React,{useEffect,useId,useRef,useState} from 'react';
import './table-view.css';

export function TableView({caption,label,children,className='',scrollClassName='',tableClassName='',dir}) {
 const id=useId(),scroll=useRef(null),table=useRef(null);
 const [overflow,setOverflow]=useState(false);
 useEffect(()=>{
  const region=scroll.current,element=table.current;
  const measure=()=>setOverflow(region.scrollWidth>region.clientWidth+1);
  measure();
  if(typeof ResizeObserver==='undefined'){
   window.addEventListener('resize',measure);
   return()=>window.removeEventListener('resize',measure);
  }
  const observer=new ResizeObserver(measure);
  observer.observe(region);observer.observe(element);
  return()=>observer.disconnect();
 },[]);
 const titleId=id+'-caption',hintId=id+'-hint';
 return <div className={'table-view-block'+(className?' '+className:'')} dir={dir}>
  {caption&&<div className="table-view-title" aria-hidden="true">{caption}</div>}
  {overflow&&<p className="table-view-hint" id={hintId}>אפשר לגלול את הטבלה הצידה כדי לראות את כל העמודות.</p>}
  <div ref={scroll} className={'table-view-scroll'+(scrollClassName?' '+scrollClassName:'')} role={overflow?'region':undefined} aria-labelledby={overflow&&caption?titleId:undefined} aria-label={overflow&&!caption?label:undefined} aria-describedby={overflow?hintId:undefined} tabIndex={overflow?0:undefined}>
   <table ref={table} className={'table-view-table'+(tableClassName?' '+tableClassName:'')} aria-labelledby={caption?titleId:undefined} aria-label={caption?undefined:label} dir={dir}>
    {caption&&<caption className="table-view-caption" id={titleId}>{caption}</caption>}
    {children}
   </table>
  </div>
 </div>;
}
