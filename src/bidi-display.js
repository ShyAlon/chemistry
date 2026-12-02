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
export function bidiElement(type,props,...children){return withPills(type,props,base(type,props,...(type==='text'||type==='tspan'?children:rawType(type,props)?children.map(parseChanged).flat():children.map(normalizeSuperscriptChildren))))}
