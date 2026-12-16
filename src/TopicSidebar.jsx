import React,{useEffect,useId,useRef,useState} from 'react';
import {createPortal} from 'react-dom';
import {bidiElement} from './bidi-react.js';
import {topicSections,filterTopicSections} from './topic-sidebar-sections.js';
import './topic-sidebar.css';

function Orbit({className}){
 return <svg aria-hidden="true" className={className} viewBox="0 0 56 56" fill="none">
  <g className="topic-orbit-rings" stroke="currentColor" strokeWidth="1.6">
   <ellipse cx="28" cy="28" rx="24" ry="10"/>
   <ellipse cx="28" cy="28" rx="24" ry="10" transform="rotate(60 28 28)"/>
   <ellipse cx="28" cy="28" rx="24" ry="10" transform="rotate(-60 28 28)"/>
   <circle cx="50" cy="24" r="2.5" fill="currentColor"/>
  </g>
  <circle cx="28" cy="28" r="3.8" fill="currentColor"/>
 </svg>;
}

export function TopicSidebar({mount,topic,tab,hasFormulas,onJump}){
 const id=useId(),dialog=useRef(null),trigger=useRef(null),closeButton=useRef(null),afterClose=useRef(null),timer=useRef(0);
 const [open,setOpen]=useState(false),[query,setQuery]=useState('');
 const allGroups=topicSections(topic,hasFormulas),groups=filterTopicSections(allGroups,query),filtering=query.trim().length>0;
 useEffect(()=>()=>clearTimeout(timer.current),[]);
 const launch=()=>{
  if(dialog.current.open)return;
  setQuery('');dialog.current.showModal();setOpen(true);closeButton.current.focus();
 };
 const inZoneNow=useRef(false),armed=useRef(true),dwell=useRef(0),launchRef=useRef(null);
 launchRef.current=launch;
 useEffect(()=>{
  // Mouse-only convenience: hovering the rightmost 5% of the page opens the drawer. The button stays for touch and keyboard.
  const inZone=event=>{const width=document.documentElement.clientWidth;return event.clientX>=width*.95&&event.clientX<width&&event.clientY>=0&&event.clientY<=innerHeight;};
  const busy=()=>{
   if(document.visibilityState!=='visible'||!document.hasFocus())return true;
   if(document.querySelector('dialog[open],[aria-modal="true"]'))return true;
   const el=document.activeElement;
   return !!el&&(el.isContentEditable||/^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName));
  };
  const move=event=>{
   if(event.pointerType!=='mouse')return;
   if(event.buttons){cancel(false);return;}
   inZoneNow.current=inZone(event);
   if(!inZoneNow.current){cancel(true);return;}
   if(!armed.current||dwell.current||!dialog.current||dialog.current.open||busy())return;
   dwell.current=setTimeout(()=>{dwell.current=0;if(armed.current&&inZoneNow.current&&dialog.current&&!dialog.current.open&&!busy()){armed.current=false;launchRef.current();}},140);
  };
  const cancel=rearm=>{clearTimeout(dwell.current);dwell.current=0;if(rearm)armed.current=true;else if(inZoneNow.current)armed.current=false;};
  const press=event=>{if(event.pointerType==='mouse')cancel(false);};
  const leave=()=>cancel(true);
  const away=()=>cancel(true);
  window.addEventListener('blur',away);document.addEventListener('visibilitychange',away);
  document.addEventListener('pointerdown',press,true);document.addEventListener('pointermove',move);document.documentElement.addEventListener('pointerleave',leave);
  return()=>{window.removeEventListener('blur',away);document.removeEventListener('visibilitychange',away);document.removeEventListener('pointerdown',press,true);document.removeEventListener('pointermove',move);document.documentElement.removeEventListener('pointerleave',leave);clearTimeout(dwell.current);};
 },[]);
 const finish=()=>{
  const box=dialog.current;if(!box?.open)return;
  clearTimeout(timer.current);box.classList.remove('is-retracting');box.close();
 };
 const retract=jump=>{
  const box=dialog.current;if(!box?.open||box.classList.contains('is-retracting'))return;
  afterClose.current=jump||null;
  if(matchMedia('(prefers-reduced-motion: reduce)').matches){finish();return;}
  box.classList.add('is-retracting');timer.current=setTimeout(finish,240);
 };
 const closed=()=>{
  setOpen(false);
  const jump=afterClose.current;afterClose.current=null;
  if(jump)onJump(jump);else trigger.current?.focus({preventScroll:true});
 };
 if(!allGroups.length)return null;
 return <div className="topic-sidebar-ui">
  {mount&&createPortal(<button className="topic-sidebar-trigger" type="button" ref={trigger} aria-haspopup="dialog" aria-expanded={open} aria-controls={id} onClick={launch}>
   <Orbit className="topic-orbit-small"/><span className="topic-sidebar-trigger-full">ניווט בנושא</span><span className="topic-sidebar-trigger-short">קטעים</span>
  </button>,mount)}
  <dialog id={id} className="topic-sidebar" ref={dialog} aria-labelledby={id+'-title'} onClose={closed}
    onCancel={event=>{event.preventDefault();retract();}}
    onClick={event=>{if(event.target===event.currentTarget)retract();}}
    onAnimationEnd={event=>{if(event.target===event.currentTarget&&event.animationName==='topic-sidebar-retract')finish();}}>
   <div className="topic-sidebar-inner">
    <div className="topic-sidebar-chrome">
     <div className="topic-sidebar-heading"><Orbit className="topic-orbit-large"/><div><span className="topic-sidebar-kicker"><bdi>{topic.id}</bdi> / מפת קריאה</span><h2 id={id+'-title'}>ניווט בנושא</h2></div></div>
     <button className="topic-sidebar-close" ref={closeButton} type="button" aria-label="סגירת הניווט בנושא" onClick={()=>retract()}>×</button>
     {bidiElement('p',{className:'topic-sidebar-name'},topic.name)}
    </div>
    <div className="topic-sidebar-filter" role="search">
     <input type="search" className="topic-sidebar-filter-input" value={query} placeholder="סינון קטעים" aria-label="סינון קטעי הנושא" aria-controls={id+'-nav'} autoComplete="off" enterKeyHint="search"
      onChange={event=>setQuery(event.target.value)}
      onKeyDown={event=>{if(event.key==='Escape'&&query){event.preventDefault();event.stopPropagation();setQuery('');}}}/>
     <p className="topic-sidebar-filter-status" role="status" aria-live="polite">{filtering?(groups.length?'':'לא נמצאו קטעים'):''}</p>
    </div>
    <nav id={id+'-nav'} className="topic-sidebar-nav" aria-label="קטעי הנושא">
     {groups.map(group=><section className="topic-sidebar-group" key={group.tab} data-current={tab===group.tab?'true':undefined}>
      <h3>{group.label}</h3><ul>{group.rows.map(row=><li key={row.id}>
       <button type="button" data-topic-jump={row.id} onClick={()=>retract({id:row.id,tab:group.tab})}>
        <span className="topic-sidebar-index" aria-hidden="true" dir="ltr">{String(row.number).padStart(2,'0')}</span>{bidiElement('span',{className:'topic-sidebar-label'},row.label)}<span className="topic-sidebar-arrow" aria-hidden="true">↙</span>
       </button>
      </li>)}</ul>
     </section>)}
    </nav>
   </div>
  </dialog>
 </div>;
}
