import {bidiElement as base} from './bidi-react.js';
import {normalizeSuperscriptChildren} from './superscripts.js';
// bidiElement for prose and equations: identical output, except Unicode superscript runs render as one <sup>.
// SVG text keeps its raw string (it cannot hold <sup>).
export function bidiElement(type,props,...children){return base(type,props,...(type==='text'||type==='tspan'?children:children.map(normalizeSuperscriptChildren)))}
