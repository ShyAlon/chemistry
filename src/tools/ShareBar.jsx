// Required: the JSX transform in this repo emits bidiElement calls for text, so every JSX file imports it.
import {bidiElement} from '../bidi-react.js';
import React,{useState} from 'react';
import {pageUrl,shareLinks} from './share.js';

// Share button for a tool state. Phones with a share sheet use it. Everywhere else a panel offers Copy and direct
// WhatsApp, Telegram and X links (plain links, no third-party scripts).
export function ShareBar({path,text}){
 const [open,setOpen]=useState(false),[copied,setCopied]=useState('');
 const url=pageUrl(path);
 const click=async()=>{
  if(typeof navigator.share==='function'){
   try{await navigator.share({title:'Chemistry',text,url});return}catch(e){if(e&&e.name==='AbortError')return}
  }
  setOpen(o=>!o);
 };
 const copy=async()=>{
  try{await navigator.clipboard.writeText(url);setCopied('הקישור הועתק')}catch{setCopied('לא הצלחתי להעתיק. אפשר ללחוץ על הקישור ולהעתיק אותו ידנית.')}
 };
 return <section className="tool-share" aria-label="שיתוף">
  <button className="tool-btn" aria-expanded={open} onClick={click}>שיתוף</button>
  {open&&<div className="share-panel">
   <input className="tools-filter share-url" dir="ltr" readOnly value={url} aria-label="קישור לשיתוף" onFocus={e=>e.target.select()}/>
   <div className="tool-chips">
    <button className="tool-chip" onClick={copy}>העתקת קישור</button>
    {shareLinks(url,text).map(l=><a key={l.id} className="tool-chip share-link" href={l.href} target="_blank" rel="noopener noreferrer"><bdi dir="ltr">{l.label}</bdi></a>)}
   </div>
   <p className="tool-hint" aria-live="polite">{copied}</p>
  </div>}
 </section>;
}
