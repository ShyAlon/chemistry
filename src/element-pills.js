import React from 'react';
import {createPortal} from 'react-dom';
import {elements} from './reference-data.js';
// Element pills: an isotope written in prose (²³⁸U, U-235) becomes one small left-to-right pill, so Hebrew text around it
// cannot reorder it. Tap, click, hover or keyboard focus opens a card with the element's data (reference-data.js: NIST, CIAAW,
// PubChem). The authored text is never changed: the pill shows the same characters, search and read-aloud read the source.
// Only unambiguous notation is detected (a table symbol with a mass number). Bare symbols and Hebrew names are not.
const BY_SYMBOL=new Map(elements.map(e=>[e.s,e]));
const SUP={'⁰':0,'¹':1,'²':2,'³':3,'⁴':4,'⁵':5,'⁶':6,'⁷':7,'⁸':8,'⁹':9};
const GLYPH=/(?<![A-Za-z0-9])([⁰¹²³⁴-⁹]{1,3})([A-Z][a-z]?)(?![a-z₀-₉⁰-⁹⁺⁻])/g;
const HYPHEN=/(?<![A-Za-z0-9-])([A-Z][a-z]?)-(\d{1,3})(?!\d|\.\d|[A-Za-z])/g;
const QUICK=/[⁰¹²³⁴-⁹][A-Z]|[A-Z][a-z]?-\d/;
const valid=(sym,a)=>{const e=BY_SYMBOL.get(sym);return e&&a>=e.z&&a<=3*e.z+20?e:null};
// Split one string into text and isotope pieces: [{text}|{iso:{sym,a},text}].
export function splitIsotopes(text){
 if(typeof text!=='string'||!QUICK.test(text))return [text];
 const hits=[];
 for(const m of text.matchAll(GLYPH)){const a=+[...m[1]].map(c=>SUP[c]).join('');if(valid(m[2],a))hits.push({i:m.index,text:m[0],sym:m[2],a})}
 for(const m of text.matchAll(HYPHEN)){const a=+m[2];if(valid(m[1],a))hits.push({i:m.index,text:m[0],sym:m[1],a})}
 if(!hits.length)return [text];
 hits.sort((x,y)=>x.i-y.i);const out=[];let at=0;
 for(const h of hits){if(h.i<at)continue;if(h.i>at)out.push(text.slice(at,h.i));out.push({iso:{sym:h.sym,a:h.a},text:h.text});at=h.i+h.text.length}
 if(at<text.length)out.push(text.slice(at));
 return out;
}
const h=React.createElement;
const SUPD='⁰¹²³⁴⁵⁶⁷⁸⁹';const sup=n=>[...String(n)].map(d=>SUPD[+d]).join('');
const period=z=>[2,10,18,36,54,86,118].findIndex(n=>z<=n)+1;
const configText=e=>(e.core?'['+e.core.replace(/[\[\]]/g,'')+'] ':'')+e.cfg.map(([o,n])=>o+sup(n)).join(' ');
export function IsotopeCard({sym,a}){
 const e=BY_SYMBOL.get(sym);const n=a-e.z;
 const row=(k,v)=>h('div',{key:k},h('dt',null,k),h('dd',null,v));
 return h('div',{className:'el-card-body'},
  h('div',{className:'el-card-title'},h('bdi',{dir:'ltr',className:'el-card-iso'},sup(a)+sym),' ',e.he,h('span',{className:'el-card-en'},' · ',h('bdi',{dir:'ltr'},e.n))),
  h('dl',null,
   row('מספר אטומי (Z)',h('bdi',{dir:'ltr'},String(e.z))),
   row('מספר מסה (A)',h('bdi',{dir:'ltr'},String(a))),
   row('פרוטונים',h('bdi',{dir:'ltr'},String(e.z))),
   row('נייטרונים',h('bdi',{dir:'ltr'},String(n))),
   row('אלקטרונים (אטום ניטרלי)',h('bdi',{dir:'ltr'},String(e.z))),
   row('מסה אטומית ממוצעת',h('bdi',{dir:'ltr'},e.m?e.m+' u':'ללא ערך תקני (A='+e.mn+')')),
   row('מחזור',h('bdi',{dir:'ltr'},String(period(e.z)))),
   row('קבוצה',e.p>7?'בלוק f':h('bdi',{dir:'ltr'},String(e.g))),
   row('מבנה אלקטרוני',h('bdi',{dir:'ltr'},configText(e))),
   e.en?row('אלקטרושליליות (פאולינג)',h('bdi',{dir:'ltr'},String(e.en))):null));
}
export function ElementPill({sym,a,children}){
 const [open,setOpen]=React.useState(false);const [inert,setInert]=React.useState(false);const [pos,setPos]=React.useState(null);
 const ref=React.useRef(null);const card=React.useRef(null);const id=React.useId();const timer=React.useRef(0);
 React.useEffect(()=>{if(ref.current&&ref.current.parentElement&&ref.current.parentElement.closest('button,a,summary,label,select'))setInert(true)},[]);
 React.useEffect(()=>()=>clearTimeout(timer.current),[]);
 React.useLayoutEffect(()=>{
  if(!open||!ref.current)return;
  const place=()=>{if(window.innerWidth<=700){setPos(null);return}
   const r=ref.current.getBoundingClientRect();const w=Math.min(340,window.innerWidth-16);
   const left=Math.min(Math.max(8,r.left+r.width/2-w/2),window.innerWidth-w-8);
   const below=window.innerHeight-r.bottom;const need=card.current?card.current.offsetHeight+10:260;
   setPos({left,width:w,...(below>=need||below>=r.top?{top:r.bottom+6}:{bottom:window.innerHeight-r.top+6})})};
  place();window.addEventListener('scroll',place,true);window.addEventListener('resize',place);
  const away=e=>{if(!ref.current.contains(e.target)&&!(card.current&&card.current.contains(e.target)))setOpen(false)};
  document.addEventListener('pointerdown',away);
  return()=>{window.removeEventListener('scroll',place,true);window.removeEventListener('resize',place);document.removeEventListener('pointerdown',away)};
 },[open]);
 const cancel=()=>clearTimeout(timer.current);
 const close=()=>{cancel();setOpen(false)};
 if(inert)return h('span',{ref,className:'el-pill el-pill-inert',dir:'ltr'},children);
 return h(React.Fragment,null,
  h('span',{ref,className:'el-pill'+(open?' open':''),dir:'ltr',role:'button',tabIndex:0,'aria-haspopup':'dialog','aria-expanded':open,'aria-controls':open?id:undefined,
   onClick:()=>{cancel();setOpen(o=>!o)},
   onKeyDown:e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();setOpen(o=>!o)}else if(e.key==='Escape'){close()}},
   onPointerEnter:e=>{if(e.pointerType==='mouse'){cancel();timer.current=setTimeout(()=>setOpen(true),450)}},
   onPointerLeave:e=>{if(e.pointerType==='mouse'){cancel();timer.current=setTimeout(()=>setOpen(false),220)}}},children),
  open&&typeof document!=='undefined'&&createPortal(h('div',{ref:card,id,role:'dialog','aria-label':'פרטי היסוד '+sym,className:'el-card'+(pos?' floating':''),style:pos||undefined,
   onKeyDown:e=>{if(e.key==='Escape'){close();ref.current&&ref.current.focus()}},
   onPointerEnter:e=>{if(e.pointerType==='mouse')cancel()},onPointerLeave:e=>{if(e.pointerType==='mouse'){cancel();timer.current=setTimeout(()=>setOpen(false),220)}}},
   h('button',{type:'button',className:'el-card-close','aria-label':'סגירה',onClick:()=>{close();ref.current&&ref.current.focus()}},'✕'),
   h(IsotopeCard,{sym,a})),document.body));
}
// Replace isotope text in rendered prose children with pills. Only the strings of this element and of its own bidi runs are
// touched: nested elements were already processed when they were created.
const pill=p=>h(ElementPill,{sym:p.iso.sym,a:p.iso.a},p.text);
const isPill=x=>React.isValidElement(x)&&x.type===ElementPill;
// Duplicate sibling keys make React repeat or drop children on update. The pieces come from several strings and runs that
// were separate arrays before they were flattened here, so their own keys collide; only those duplicates are re-keyed.
// Authored keys (like a routed page's key) must survive pillify: React uses them for component identity and remounts.
const rekey=list=>{const seen=new Set();return list.map((x,i)=>{
 if(!React.isValidElement(x)||x.key===null)return x;
 if(seen.has(x.key))return React.cloneElement(x,{key:'pk'+i});
 seen.add(x.key);return x;
})};
export function pillify(children){
 return rekey([].concat(children??[]).flat(Infinity).flatMap(c=>{
  if(typeof c==='string')return splitIsotopes(c).map(p=>typeof p==='string'?p:pill(p));
  if(React.isValidElement(c)&&typeof c.props?.className==='string'&&c.props.className.includes('bidi-run')){
   const inner=pillify(c.props.children);
   // An equation block (arrows, =) is one left-to-right unit: its pills stay inside it. Any other run is split around its pills,
   // so a pill sits in the surrounding right-to-left flow and the text next to it cannot be reordered against it.
   if(!inner.some(isPill)||c.props.className.includes('bidi-eq')||c.props.dir!=='ltr')return [React.cloneElement(c,undefined,...inner)];
   const out=[];let group=[];
   const flush=()=>{if(group.length){let tail='';const last=group[group.length-1];if(typeof last==='string'){const m=last.match(/[\s,;:.]+$/);if(m&&m[0].length<last.length){tail=m[0];group[group.length-1]=last.slice(0,-tail.length)}}
    if(group.every(x=>typeof x==='string'&&!x.trim()))out.push(group.join(''));else out.push(React.cloneElement(c,undefined,...group));if(tail)out.push(tail);group=[]}};
   for(const x of inner){if(isPill(x)){flush();out.push(x)}else group.push(x)}
   flush();return out;
  }
  return [c];
 }));
}
