import React,{useEffect,useRef,useState} from 'react';
import {isStandalone,parentRoute,stackStep,saveView} from './pwa-nav.js';
import {bidiElement} from './bidi-display.js';

const routeOf=()=>{const h=location.hash.slice(1);try{return decodeURIComponent(h)}catch{return h}};

// Remembers the page and scroll position while the installed app is open, and shows a back button for it.
// A normal browser tab has its own back button, so nothing is shown or stored there.
export function PwaNav({route}){
 const standalone=useRef(isStandalone()).current;
 const stack=useRef([routeOf()]);
 const [depth,setDepth]=useState(1);
 useEffect(()=>{
  if(!standalone)return;
  const change=()=>{stack.current=stackStep(stack.current,routeOf());setDepth(stack.current.length)};
  addEventListener('hashchange',change);return()=>removeEventListener('hashchange',change);
 },[standalone]);
 useEffect(()=>{if(standalone)saveView(route,window.scrollY)},[standalone,route]);
 useEffect(()=>{
  if(!standalone)return;
  let timer;
  const save=()=>saveView(routeOf(),window.scrollY);
  const later=()=>{clearTimeout(timer);timer=setTimeout(save,400)};
  const hide=()=>{if(document.visibilityState==='hidden')save()};
  addEventListener('scroll',later,{passive:true});addEventListener('pagehide',save);document.addEventListener('visibilitychange',hide);
  return()=>{clearTimeout(timer);removeEventListener('scroll',later);removeEventListener('pagehide',save);document.removeEventListener('visibilitychange',hide)};
 },[standalone]);
 if(!standalone||!route)return null;
 const back=()=>{if(depth>1)history.back();else location.hash=parentRoute(route)};
 return <button type="button" className="pwa-back" onClick={back} aria-label="חזרה">→ חזרה</button>;
}
