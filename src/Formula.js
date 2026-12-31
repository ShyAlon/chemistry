import React from 'react';
import {mathNotation} from './math-notation.js';
import {normalizeSuperscripts} from './superscripts.js';
import {normalizeBidiText} from './bidi.js';
import {resolveConstants,symbolRows} from './symbols.js';
import {ScientificText,Definition} from './ScientificContent.js';
import {formulaMetadata} from './formula-metadata.js';
import {formulaPresentation} from './formula-presentation.js';

// The only public formula-display decision point. Callers supply content and
// context, never choose a tooltip implementation, parse math or assemble styles.
export function Formula({text,expr,symbols,context,variant='block',card}){
 const value=expr??text;
 const metadata=formulaMetadata(value,{symbols,context});
 symbols=metadata?.symbols;
 const explanation=metadata?.explanation;
 if(value?.def)return React.createElement(Definition,{definition:value.def,raw:variant==='print'});
 if(value?.order)return React.createElement('div',{className:'orbital-order',dir:'ltr'},...value.order.map((line,i)=>React.createElement('div',{key:i,className:'fx'},...mathLine(line,variant==='print'))));
 const source=String(value??'');
 if(variant==='block'&&source.includes(' ; ')&&!explanation)return React.createElement(React.Fragment,null,...source.split(' ; ').map((part,i)=>React.createElement(Formula,{key:i,text:part,symbols,context:metadata,variant})));
 const typeset=formulaPresentation(source);
 return (symbols?.length||explanation)&&variant!=='print'?React.createElement(SymbolFormula,{text:source,typeset,symbols,explanation,variant,card}):React.createElement(PlainDisplay,{text:source,typeset:variant==='print'?null:typeset,variant,card});
}
// Compatibility API for existing tests/consumers. Both route into Formula.
export const DisplayMath=props=>React.createElement(Formula,props);
export const FormulaTip=props=>React.createElement(Formula,props);

const isFormula=t=>/[=≥≤≈→<>]|[+−·×√]/.test(t);
function CompactFace({text,raw}){
 if(text.includes('frac{')&&/ {3,}/.test(text))return React.createElement('span',{className:'chips'},React.createElement('bdi',{dir:'ltr',className:'chip fx authored-math-lines'},...resolveConstants(text).split(/ {3,}/).map((line,i)=>React.createElement('span',{key:i,className:'authored-math-line'},...mathLine(line,raw)))));
 const parts=resolveConstants(text).split(/ ; /).map(x=>x.trim()).filter(Boolean);
 if(parts.length===1&&!isFormula(parts[0]))return React.createElement('span',{className:'ref-prose'},parts[0]);
 return React.createElement('span',{className:'chips'},...parts.map((c,i)=>{
  if(c.includes(' → '))return React.createElement('span',{key:i,className:'chain'},...c.split(' → ').flatMap((x,j)=>[j>0&&React.createElement('span',{key:'a'+j,className:'chain-arrow','aria-hidden':'true'},'←'),React.createElement('bdi',{key:j,dir:'ltr',className:'chip fx'},...mathLine(x,raw))]));
  const hp=c.match(/^([\u0590-\u05ff][\u0590-\u05ff ]*): (.+)$/);
  if(hp&&isFormula(hp[2]))return React.createElement('span',{key:i,className:'chip-group'},React.createElement('span',{className:'chip-label'},hp[1]+':'),React.createElement('bdi',{dir:'ltr',className:'chip fx'},...mathLine(hp[2],raw)));
  return isFormula(c)?React.createElement('bdi',{key:i,dir:'ltr',className:'chip fx'},...mathLine(c,raw)):React.createElement('span',{key:i,className:'chip chip-text'},c);
 }));
}
// Equations are LTR; items that mix Hebrew prose (sheet alternatives like
// 'כליאה ∝ 1/R²') get an RTL paragraph direction, with each math run LTR-isolated
// by normalizeBidiText so reciprocals and operators keep their order and meaning.
const mathDir=text=>/[\u0590-\u05ff]/.test(text)?'rtl':'ltr';
const mathLine=(line,raw)=>{const text=raw?line:normalizeSuperscripts(line);
 if(!/[\u0590-\u05ff]/.test(text))return mathNotation(text);
 const normalized=normalizeBidiText(text);
 // A formula whose Hebrew appears only as a subscript ("(m_מלא − m_ריק) / V") is one left-to-right expression.
 // Isolated as a whole, its brackets keep their sides; left in the RTL paragraph the pair mirrors and the
 // opening bracket is drawn on the wrong side of the group.
 if(!/_[\u2069\u2067]*[\u0590-\u05FF]/.test(normalized))return mathNotation(normalized);
 return mathNotation('\u2066'+normalized.replace(/[\u2066-\u2069]/g,'')+'\u2069')};
// Display equations wrap on phones (equation-wrap.css). Numbers, signs and a symbol with its subscript stay whole tokens, so
// a break can fall between operands but never inside 0.468750 or m_solvent. Text content is unchanged.
const displayTokens=nodes=>{
 const flat=[nodes].flat(Infinity),out=[];let k=0;
 for(const node of flat){
  if(typeof node==='string'){
   node.split(/([+−-]?\d+(?:[.,]\d+)*)/g).forEach((part,i)=>{if(!part)return;if(i%2)out.push(React.createElement('span',{key:'t'+k++,className:'math-token'},part));else out.push(part)});
   continue;
  }
  if(node&&node.type==='sub'&&typeof out[out.length-1]==='string'){
   const m=out[out.length-1].match(/[A-Za-zΑ-Ωα-ω]$/);
   if(m){out[out.length-1]=out[out.length-1].slice(0,-1)||undefined;if(out[out.length-1]===undefined)out.pop();out.push(React.createElement('span',{key:'t'+k++,className:'math-token'},m[0],node));continue}
  }
  out.push(node);
 }
 return out.map((x,i)=>typeof x==='string'?x:React.cloneElement(x,{key:'d'+i}));
};
// A Hebrew display line is one right-to-left sequence of operands. Each operand between top-level signs is its own isolate, so
// "3 קשרים + 1 LP = 4 קבוצות" reads in order instead of merging "1 LP = 4" into a single left-to-right run.
const OPERAND_SIGN=/ (=|\+|−|→|⇒|≈|←) /g;
const splitOperands=line=>{const parts=[];let last=0,depth=0,m;const marks=[];for(let i=0;i<line.length;i++){const c=line[i];if('([{'.includes(c))depth++;else if(')]}'.includes(c))depth=Math.max(0,depth-1);marks[i]=depth}
 OPERAND_SIGN.lastIndex=0;while((m=OPERAND_SIGN.exec(line))){if(marks[m.index]>0)continue;parts.push(line.slice(last,m.index),m[1]);last=m.index+m[0].length}
 parts.push(line.slice(last));return parts};
// A short bracketed ion concentration is one unit even in a breakable equation.
// Don't split explicit fraction, root or exponent bodies before the notation parser.
const displayIon=/\[[A-Z][A-Za-z0-9₀-₉]*[⁰¹²³⁴⁵⁶⁷⁸⁹]*[⁺⁻]\]/gu;
const displayMathLine=line=>{
 const parts=[];let from=0,scan=0,depth=0;
 for(const match of line.matchAll(displayIon)){
  while(scan<match.index){const char=line[scan++];if(char==='{'||char==='(')depth++;else if(char==='}'||char===')')depth=Math.max(0,depth-1)}
  if(depth)continue;
  parts.push(...displayTokens(mathLine(line.slice(from,match.index))),React.createElement('span',{className:'math-ion'},...mathLine(match[0]).flat(Infinity)));
  from=match.index+match[0].length;
 }
 if(!from)return displayTokens(mathLine(line));
 parts.push(...displayTokens(mathLine(line.slice(from))));
 return parts.map((part,i)=>typeof part==='string'?part:React.cloneElement(part,{key:i}));
};
const displayLine=line=>{
 if(!/[\u0590-\u05ff]/.test(line))return displayMathLine(line);
 const parts=splitOperands(line);if(parts.length<3)return displayMathLine(line);
 const out=[];parts.forEach((p,i)=>{if(i%2){out.push(' ',p,' ')}else out.push(React.createElement('bdi',{key:'o'+i,dir:'rtl'},...displayMathLine(p)))});
 return out};
function PlainDisplay({text,typeset,variant,card}){if(variant==='compact'||variant==='print')return React.createElement(CompactFace,{text:typeset||text,raw:variant==='print'});return React.createElement('div',{className:card?'display-math eq-card':'display-math',dir:mathDir(text),tabIndex:0,'aria-label':'נוסחה'},...resolveConstants(typeset||text).split(/ {3,}/).map((line,i)=>React.createElement('div',{key:i},...displayLine(line))));}

// A formula with a symbol popup. The trigger is the formula itself: hovering it
// (mouse) for half a second opens the popup, keyboard focus opens it at once and
// a tap (touch) toggles it; it stays open while the pointer or focus is inside,
// Escape closes it. The popup fades in over a second and fades out in half that
// time. The ⓘ hint and the ✕ button exist only where hover does not. Printing
// hides the popup and prints the same list under the formula.
export const FORMULA_TIP_HOVER_MS=500;
const LEAVE_GRACE_MS=180;
export function SymbolList({rows}){return React.createElement('dl',null,...rows.map(([sym,meaning],i)=>React.createElement('div',{key:i},React.createElement('dt',null,React.createElement('bdi',{dir:'ltr'},...mathNotation(sym))),React.createElement('dd',null,React.createElement(ScientificText,{runs:Array.isArray(meaning)?meaning:[meaning]})))))}
function SymbolFormula({text,symbols=[],explanation,typeset,variant,card}){
 const [open,setOpen]=React.useState(false);const [place,setPlace]=React.useState(null);const id=React.useId();const rows=symbolRows(symbols);
 const touch=React.useRef(null);const tip=React.useRef(null);const pop=React.useRef(null);const face=React.useRef(null);const timers=React.useRef({open:0,close:0});
 React.useEffect(()=>()=>{clearTimeout(timers.current.open);clearTimeout(timers.current.close)},[]);
 const cancel=()=>{clearTimeout(timers.current.open);clearTimeout(timers.current.close)};
 const scheduleOpen=()=>{cancel();timers.current.open=setTimeout(()=>setOpen(true),FORMULA_TIP_HOVER_MS)};
 const scheduleClose=()=>{cancel();timers.current.close=setTimeout(()=>setOpen(false),LEAVE_GRACE_MS)};
 // Keep the popup inside the viewport: on wide screens it opens on the side with more room and scrolls inside;
 // on narrow screens CSS turns it into a bottom sheet with its own scrolling.
 React.useLayoutEffect(()=>{
  if(!open||typeof window==='undefined'||!tip.current||!pop.current)return;
  const update=()=>{
   if(window.innerWidth<=700){setPlace(null);return}
   const r=tip.current.getBoundingClientRect();const below=window.innerHeight-r.bottom-72,above=r.top-84,need=pop.current.scrollHeight+10;
   const next=need<=below?{above:false,max:below}:above>below?{above:true,max:Math.max(Math.min(above,need),180)}:{above:false,max:Math.max(below,180)};
   setPlace(previous=>previous?.above===next.above&&previous?.max===next.max?previous:next);
  };
  update();
  // Native keyboard focus can scroll after the opening layout effect. Keep the
  // same placement rules, but refresh them after that scroll and later resizes.
  const frame=window.requestAnimationFrame(update);
  // Collapsing sidebars can reflow earlier paragraphs without another scroll.
  const observer=new ResizeObserver(update);observer.observe(tip.current);
  const article=tip.current.closest('article');if(article)observer.observe(article);
  window.addEventListener('scroll',update,true);window.addEventListener('resize',update);
  return()=>{window.cancelAnimationFrame(frame);observer.disconnect();window.removeEventListener('scroll',update,true);window.removeEventListener('resize',update)};
 },[open]);
 React.useEffect(()=>{
  if(!open)return;
  const away=e=>{if(tip.current&&!tip.current.contains(e.target)){cancel();setOpen(false)}};
  document.addEventListener('pointerdown',away);return()=>document.removeEventListener('pointerdown',away);
 },[open]);
 const heading=symbols.length?'מקרא סמלים':'הסבר הסימון';
 const legend=()=>React.createElement(React.Fragment,null,explanation&&React.createElement('p',{className:'formula-explanation'},React.createElement(ScientificText,{runs:[explanation]})),symbols.length>0&&React.createElement(SymbolList,{rows}));
 const lines=()=>resolveConstants(typeset||text).split(explanation&&!symbols.length?/ {3,}| ; /:/ {3,}/).map((line,i)=>React.createElement('div',{key:i},...displayLine(line)));
 return React.createElement('div',{ref:tip,className:'formula-tip'+(variant==='compact'?' formula-compact':'')+(open?' open':'')+(place?.above?' above':''),
  onFocus:()=>{cancel();setOpen(true)},onBlur:e=>{if(!e.currentTarget.contains(e.relatedTarget))setOpen(false)},
  onKeyDown:e=>{if(e.key==='Escape'){cancel();setOpen(false);face.current&&face.current.focus()}}},
  React.createElement('div',{className:'formula-face'},
   React.createElement('div',{ref:face,className:variant==='compact'?'display-math formula-compact-face':card?'display-math eq-card':'display-math',dir:mathDir(text),tabIndex:0,'aria-describedby':id,'aria-label':'נוסחה, עם הסבר לסמלים',
    onPointerEnter:e=>{if(e.pointerType==='mouse')scheduleOpen()},onPointerLeave:e=>{if(e.pointerType==='mouse')scheduleClose()},
    onPointerDown:e=>{touch.current=e.pointerType==='mouse'?null:{wasOpen:open}},
    onClick:()=>{if(touch.current){const w=touch.current.wasOpen;touch.current=null;cancel();setOpen(!w)}}},
    ...(variant==='compact'?[React.createElement(CompactFace,{key:'compact',text:typeset||text})]:lines()),
    React.createElement('span',{className:'formula-hint','aria-hidden':'true'},'ⓘ'))),
  React.createElement('div',{ref:pop,className:'formula-pop',id,role:'tooltip',style:place&&!place.above?{maxHeight:place.max}:place?{maxHeight:place.max}:undefined,
   onPointerEnter:e=>{if(e.pointerType==='mouse')cancel()},onPointerLeave:e=>{if(e.pointerType==='mouse')scheduleClose()}},
   React.createElement('div',{className:'formula-pop-head'},React.createElement('div',{className:'formula-pop-title'},heading),React.createElement('button',{type:'button',className:'formula-pop-close','aria-label':'סגירת המקרא',onClick:e=>{e.stopPropagation();touch.current=null;cancel();setOpen(false);face.current&&face.current.focus()}},'✕')),
   React.createElement('div',{className:card?'formula-pop-eq eq-card':'formula-pop-eq',dir:mathDir(text)},...lines()),
   legend()),
  React.createElement('div',{className:'formula-print-key'},React.createElement('div',{className:'formula-pop-title'},heading),legend()));
}
