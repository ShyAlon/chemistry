// Render-level bidi hazard detector. It normalizes a string with the app's own display boundary, orders the
// result with the UAX #9 oracle, and reports every place where the reading order a person gets from the
// screen differs from the logical reading order of the Hebrew sentence.
import {visualOrder,charType} from './uba-oracle.js';
import {normalizeBidiText} from '../src/bidi.js';
const heb=/[\u0590-\u05ff]/,CTRL=/[\u2066-\u2069]/;
const OPEN={'(':')','[':']','{':'}'};
export const HAZARD_CLASSES={
 'label-in-run':'A step or list number ("שלב 3:", "1)") is drawn inside the Latin run that follows it, so the number appears after the formula.',
 'toplevel-ltr-split':'Latin or digits outside any isolate are separated by a space, slash, sign or another run, so the browser swaps their order.',
 'run-edge':'A Latin run starts or ends with a space, a sentence mark or Hebrew, so the mark is drawn on the wrong side of the formula.',
 'run-brackets':'A Latin run carries an unmatched bracket, which the browser draws facing the wrong way next to Hebrew.',
 'run-order':'The characters of one Latin run are not drawn left to right, in one block.',
 'label-separator':'A spaced dash, colon or slash between a Latin or numeric label and Hebrew text is not drawn between the two, as in "P15 - ..." shown as "- P15 ...".',
 'run-no-latin':'An isolate holds no Latin letter or digit, so it protects nothing and may move punctuation.',
};
export function hazards(text,normalize=normalizeBidiText){
 const s=normalize(text);const v=visualOrder(s);const out=[];
 const pos=new Array(v.chars.length);v.order.forEach((ci,k)=>pos[ci]=k);
 const inIso=new Array(v.chars.length).fill(false);for(const [f,t] of v.match)for(let q=f+1;q<t;q++)inIso[q]=true;
 // top-level LTR characters separated by neutrals or isolates
 let prev=-1;
 for(let q=0;q<v.chars.length;q++){const c=v.chars[q];if(inIso[q])continue;
  if(heb.test(c)){prev=-1;continue}
  const t=charType(c);
  if(t==='L'||t==='EN'){if(prev>=0&&q-prev>1)out.push({cls:'toplevel-ltr-split',span:v.chars.slice(prev,q+1).join('').replace(CTRL,'')});prev=q}}
 // A bracket pair whose two ends sit in different containers (inside a run and outside it, or in two runs) is drawn with mismatched mirroring.
 {const owner=new Array(v.chars.length).fill(-1);for(const [f,t] of v.match)for(let q=f+1;q<t;q++)owner[q]=f;
  const st=[];for(let q=0;q<v.chars.length;q++){const c=v.chars[q];if(OPEN[c])st.push([c,q]);else if(c===')'||c===']'||c==='}'){const top=st[st.length-1];if(top&&OPEN[top[0]]===c){st.pop();if(owner[top[1]]!==owner[q])out.push({cls:'run-brackets',span:v.chars.slice(top[1],q+1).join('').replace(CTRL,'').slice(0,30)})}}}}
 // "label SEP hebrew": the separator must be drawn between the label and the Hebrew word.
 for(const m of s.matchAll(/([A-Za-z0-9][^\s\u2066-\u2069]*)[\u2066-\u2069]*\s+([-\u2013\u2014:\/|])[\u2066-\u2069]*\s+[\u2066-\u2069]*([\u0590-\u05ff])/gdu)){
  const lab=m.indices[1][1]-1,sep=m.indices[2][0],he=m.indices[3][0];
  const a=pos[lab],b=pos[sep],c=pos[he];
  if(!((a<b&&b<c)||(c<b&&b<a)))out.push({cls:'label-separator',span:m[0].replace(CTRL,'').slice(0,30)});
 }
 for(const [from,to] of v.match){
  if(v.chars[from]!=='\u2066')continue;
  const inner=v.chars.slice(from+1,to).join('');
  const before=v.chars.slice(0,from).join('').replace(CTRL,'');
  if(/[\u0590-\u05ff]\s*$/.test(before)&&/^\d{1,3}[:)]\s+\S/.test(inner)&&!/^\d{1,3}[:)]\s+\d+(?:[.,]\d+)?(?:\s|$)/.test(inner))out.push({cls:'label-in-run',span:inner.slice(0,30)});
  if(/^[\s.,;:!?\u060c]|[\s.,;:!?\u060c]$/.test(inner)||heb.test(inner.replace(/[\u2066-\u2069][^\u2066-\u2069]*[\u2066-\u2069]/g,'')))out.push({cls:'run-edge',span:inner.slice(0,30)});
  if(!/[A-Za-z0-9\u00b2\u00b3\u00b9\u00bc-\u00be\u00c0-\u02ff\u0370-\u03ff\u2070-\u209e]/.test(inner))out.push({cls:'run-no-latin',span:inner.slice(0,30)});
  const direct=[];for(let q=from+1;q<to;q++)if(!CTRL.test(v.chars[q])&&!/[\u200e\u200f]/.test(v.chars[q]))direct.push(q);
  const seen=v.order.filter(q=>direct.includes(q));
  if(seen.some((q,k)=>q!==direct[k]))out.push({cls:'run-order',span:inner.slice(0,30)});
 }
 return out;
}
export const hazardKey=h=>h.cls;
