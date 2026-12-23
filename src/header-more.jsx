import {useEffect,useRef,useState} from 'react';
import {bidiElement} from './bidi-display.js';

// Phone top bar: the study entries stay on the bar and the rest sit one tap away in this menu.
// Wide screens keep every button on the bar; the menu button is hidden there by header-more.css.
export function HeaderMore({items,status}){
 const [open,setOpen]=useState(false);
 const root=useRef(null);
 useEffect(()=>{
  if(!open)return;
  const away=e=>{if(root.current&&!root.current.contains(e.target))setOpen(false)};
  const key=e=>{if(e.key==='Escape'){setOpen(false);root.current?.querySelector('.hd-more-btn')?.focus()}};
  document.addEventListener('pointerdown',away);document.addEventListener('keydown',key);
  return()=>{document.removeEventListener('pointerdown',away);document.removeEventListener('keydown',key)};
 },[open]);
 return <div className="hd-more" ref={root}>
  <button className="quiet hd-more-btn" aria-controls="hd-more-panel" aria-expanded={open} onClick={()=>setOpen(!open)}>עוד <span aria-hidden="true">▾</span></button>
  {open&&<div className="hd-more-panel panel" id="hd-more-panel" onKeyDown={e=>{if(e.key==='Tab'&&!e.shiftKey&&e.target===e.currentTarget.querySelector('.hd-more-item:last-of-type'))setOpen(false)}}>
   {items.map(i=><button key={i.label} className={i.className?'hd-more-item '+i.className:'hd-more-item'} onClick={()=>{setOpen(false);i.run();root.current?.querySelector('.hd-more-btn')?.focus({preventScroll:true})}}>{i.label}</button>)}
   {status&&<p className="hd-more-status">{status}</p>}
  </div>}
 </div>;
}
