import React,{useEffect,useId,useRef,useState} from 'react';
import {createPortal} from 'react-dom';
import {bidiElement} from './bidi-react.js';
import {topicSections} from './topic-sidebar-sections.js';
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
 const [open,setOpen]=useState(false);
 const groups=topicSections(topic,hasFormulas);
 useEffect(()=>()=>clearTimeout(timer.current),[]);
 const launch=()=>{
  if(dialog.current.open)return;
  dialog.current.showModal();setOpen(true);closeButton.current.focus();
 };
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
 if(!groups.length)return null;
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
    <nav className="topic-sidebar-nav" aria-label="קטעי הנושא">
     {groups.map(group=><section className="topic-sidebar-group" key={group.tab} data-current={tab===group.tab?'true':undefined}>
      <h3>{group.label}</h3><ul>{group.rows.map((row,index)=><li key={row.id}>
       <button type="button" data-topic-jump={row.id} onClick={()=>retract({id:row.id,tab:group.tab})}>
        <span className="topic-sidebar-index" aria-hidden="true" dir="ltr">{String(index+1).padStart(2,'0')}</span>{bidiElement('span',{className:'topic-sidebar-label'},row.label)}<span className="topic-sidebar-arrow" aria-hidden="true">↙</span>
       </button>
      </li>)}</ul>
     </section>)}
    </nav>
   </div>
  </dialog>
 </div>;
}
