import {bidiElement} from './bidi-display.js';
import React,{useState,useRef,useId,useLayoutEffect,useEffect} from 'react';
import {createPortal} from 'react-dom';

// A compact source disclosure, styled as a tooltip. Unlike a native title it
// works with touch, keyboard and links, without taking space in the reading flow.
export function SourceTooltip({label='מקורות',triggerText,triggerClass='',triggerLabel=label,closeLabel='סגירת המקור',hoverMs=500,variant,children}){
 const long=variant==='long-formula';
 const inline=variant==='inline-formula'||long;
 const id=useId(),trigger=useRef(null),panel=useRef(null),timer=useRef(null),opening=useRef(null);
 const pinned=useRef(false),returningFocus=useRef(false);const [open,setOpen]=useState(false),[position,setPosition]=useState({left:12,top:12});
 const clear=()=>clearTimeout(timer.current);
 const cancelOpening=()=>clearTimeout(opening.current);
 const dismiss=(restore=false)=>{clear();cancelOpening();pinned.current=false;if(restore){if(inline){returningFocus.current=true;trigger.current?.focus({preventScroll:true});returningFocus.current=false}else trigger.current?.focus()}setOpen(false)};
 const show=()=>{clear();cancelOpening();document.dispatchEvent(new CustomEvent('source-tooltip-open',{detail:id}));setOpen(true)};
 const enter=()=>{clear();cancelOpening();opening.current=setTimeout(show,hoverMs)};
 const leave=()=>{clear();cancelOpening();if(!pinned.current)timer.current=setTimeout(()=>{if(!panel.current?.contains(document.activeElement)&&document.activeElement!==trigger.current)setOpen(false)},160)};
 useLayoutEffect(()=>{
  if(!open)return;
  const place=()=>{
   if(!trigger.current||!panel.current)return;
   const a=trigger.current.getBoundingClientRect(),b=panel.current.getBoundingClientRect();
   if(inline&&innerWidth<=700){setPosition({});return;}
   const left=Math.max(12,Math.min(a.right-b.width,innerWidth-b.width-12));
   if(long){
    // A tall legend should scroll in the available space, not cover its own
    // trigger. Never place it over the sticky header when there is room below.
    const inset=Math.max(12,(document.querySelector('.header')?.getBoundingClientRect().bottom??0)+8);
    const above=a.top-inset-8,below=innerHeight-a.bottom-20;
    const need=Math.min(540,innerHeight*.6,panel.current.scrollHeight+2);
    const lower=below>=need||below>=above;
    const maxHeight=Math.max(0,Math.min(need,lower?below:above));
    setPosition({left,top:lower?a.bottom+8:a.top-maxHeight-8,maxHeight});return;
   }
   const below=innerHeight-a.bottom-8;
   const top=below>=b.height?a.bottom+8:Math.max(12,Math.min(a.top-b.height-8,innerHeight-b.height-12));
   setPosition({left,top});
  };
  place();addEventListener('resize',place);addEventListener('scroll',place,true);
  const outside=e=>{if(!trigger.current?.contains(e.target)&&!panel.current?.contains(e.target))dismiss()};
  const key=e=>{if(e.key==='Escape'){e.preventDefault();dismiss(true)}};
  const route=()=>dismiss();document.addEventListener('pointerdown',outside);document.addEventListener('keydown',key);addEventListener('hashchange',route);
  return()=>{removeEventListener('resize',place);removeEventListener('scroll',place,true);document.removeEventListener('pointerdown',outside);document.removeEventListener('keydown',key);removeEventListener('hashchange',route)};
 },[open,children,inline,long]);
 useEffect(()=>{const other=e=>{if(e.detail!==id)dismiss()};document.addEventListener('source-tooltip-open',other);return()=>{clearTimeout(timer.current);clearTimeout(opening.current);document.removeEventListener('source-tooltip-open',other)}},[id]);
 const activate=()=>{clear();if(pinned.current)dismiss();else{show();pinned.current=true}};
 const blur=e=>{if(!panel.current?.contains(e.relatedTarget)&&e.relatedTarget!==trigger.current&&!pinned.current)dismiss()};
 return <span className={inline?'source-tooltip '+(long?'long-formula-tooltip':'inline-formula'):'source-tooltip'}><button ref={trigger} type="button" className={'source-trigger'+(triggerClass?' '+triggerClass:'')} aria-label={triggerLabel} aria-haspopup="dialog" aria-expanded={open} aria-controls={open?id:undefined}
  onPointerEnter={e=>{if(e.pointerType==='mouse')enter()}} onPointerLeave={leave} onFocus={()=>{if(!returningFocus.current)(inline?show:enter)()}} onBlur={blur}
  onClick={activate}
  onKeyDown={e=>{if(e.key==='Escape'){dismiss();return}if(inline&&(e.key==='Enter'||e.key===' ')){e.preventDefault();if(!e.repeat)activate();return}if(open&&(e.key==='ArrowDown'||(!inline&&e.key==='Tab'&&!e.shiftKey))){e.preventDefault();panel.current?.querySelector('a,button')?.focus()}}}><span aria-hidden="true">{triggerText||'ⓘ'}</span></button>
 {open&&createPortal(<section ref={panel} id={id} role="dialog" aria-modal="false" aria-label={label} className={inline?'source-popover formula-pop '+(long?'long-formula-pop':'inline-formula-pop'):'source-popover'} dir="rtl" style={position}
  onPointerEnter={clear} onPointerLeave={leave} onBlur={blur}>
  <div className="source-popover-head"><strong>{label}</strong><button type="button" className="source-close" aria-label={closeLabel} onClick={()=>dismiss(true)}>×</button></div>
  <div className="source-popover-body">{children}</div>
 </section>,document.body)}</span>
}
