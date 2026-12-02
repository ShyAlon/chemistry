import {bidiElement as base} from './bidi-react.js';
import {mathNotation} from './math-notation.js';
import {normalizeSuperscripts,normalizeSuperscriptChildren} from './superscripts.js';
// bidiElement for prose and equations: identical output, except Unicode superscript runs render as one <sup>.
// SVG text keeps its raw string (it cannot hold <sup>).
// Explicit bdi/bdo/display-math elements keep their strings raw in bidi-react (no caret parsing), so a rewritten string
// is parsed here; a string that normalization left alone stays exactly as authored.
const rawType=(type,props)=>type==='bdi'||type==='bdo'||(props?.dir==='ltr'&&props?.className==='display-math');
const parseChanged=child=>{if(typeof child==='string'){const n=normalizeSuperscripts(child);return n===child?child:mathNotation(n)}return Array.isArray(child)?child.map(parseChanged):child};
export function bidiElement(type,props,...children){return base(type,props,...(type==='text'||type==='tspan'?children:rawType(type,props)?children.map(parseChanged).flat():children.map(normalizeSuperscriptChildren)))}
