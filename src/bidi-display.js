import React from 'react';
import {bidiElement as base} from './bidi-react.js';
import {mathNotation} from './math-notation.js';
import {pillify} from './element-pills.js';
import {normalizeSuperscripts,normalizeSuperscriptChildren} from './superscripts.js';
// bidiElement for prose and equations: identical output, except Unicode superscript runs render as one <sup>.
// SVG text keeps its raw string (it cannot hold <sup>).
// Explicit bdi/bdo/display-math elements keep their strings raw in bidi-react (no caret parsing), so a rewritten string
// is parsed here; a string that normalization left alone stays exactly as authored.
const rawType=(type,props)=>type==='bdi'||type==='bdo'||(props?.dir==='ltr'&&props?.className==='display-math');
const parseChanged=child=>{if(typeof child==='string'){const n=normalizeSuperscripts(child);return n===child?child:mathNotation(n)}return Array.isArray(child)?child.map(parseChanged):child};
const NO_PILL=new Set(['text','tspan','bdi','bdo','button','a','summary','option','label','select','textarea','input','code','pre']);
const withPills=(type,props,out)=>!(typeof type==='string'||type===React.Fragment)||NO_PILL.has(type)||props?.dir==='ltr'&&props?.className==='display-math'?out:React.cloneElement(out,undefined,...pillify(out.props.children));
export const splitLabelColon=text=>typeof text==='string'?text.split(/(?<=(?:^|[\u0590-\u05ff]\s*)[A-Za-z\u0370-\u03ff][^\s:=<>≈≤≥+*\/|]*)(?=:\s+\d+(?:[.,]\d+)*(?:→\d+(?:[.,]\d+)*)?(?:\s?[A-Za-z°%]{1,5})?(?=\s+[\u0590-\u05ff]|[.,;](?=\s|$)|$))/u):[text];
// "PCl₃: 26" at the start of a Hebrew clause is a label and its value. As one string the bidi pass makes a single left-to-right run, so a right-to-left reader meets the value first. Splitting the string before the colon gives the label and the value their own runs and leaves the colon in the Hebrew flow. Render-time only; stored text is unchanged.
const prose=children=>children.flatMap(c=>typeof c==='string'?splitLabelColon(c):[c]).map(normalizeSuperscriptChildren);
export function bidiElement(type,props,...children){return withPills(type,props,base(type,props,...(type==='text'||type==='tspan'?children:rawType(type,props)?children.map(parseChanged).flat():props?.dir==='ltr'?children.map(normalizeSuperscriptChildren):prose(children))))}

// Formatted prose may isolate a token or mark emphasis before rendering the next
// fragment. Pass the authored text before that fragment without re-rendering it.
export function bidiProseFragment(text,{prefix='',key}={}){
 const out=base(React.Fragment,{key},...prose([text]));
 return React.cloneElement(out,undefined,...pillify(out.props.children,{prefix}));
}
