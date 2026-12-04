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
// Formula pills: a chemical formula in prose (CO₂, H₃O⁺, CuSO₄·5H₂O) becomes the same kind of pill, with a card that
// shows a molar mass computed from the atomic masses in reference-data.js. Detection stays conservative so units and
// variables never pill: every segment must be real elements, homonuclear molecules come from an allowlist, dot segments
// must carry a digit or subscript (so V·T, H·P and P·V multiplication is out), a trailing slash or a unit exponent
// (Pa=..., K⁻¹) rejects the match, and a denylist covers orbital and prose abbreviations (BO, BP, LP−BP,
// FC, PV, UV, CB, VB, SI, CN the coordination number, BCC, FCC, ICP, ...). Ions pill too:
// the charge is a trailing sign, optionally with superscript digits before it (Fe²⁺, SO₄²⁻, H₃O⁺, OH⁻). A sign
// followed by a superscript digit is a unit exponent, not a charge (K⁻¹, m⁻²), and rejects the match centrally.
const FORMULA_HOMO=new Set(['H₂','He₂','Li₂','Be₂','B₂','C₂','N₂','O₂','F₂','Ne₂','Cl₂','Br₂','I₂','S₈','P₄','O₃']);
const FORMULA_DENY=new Set(['BO','BP','BP−BP','LP−BP','FC','PV','UV','CB','VB','SI','IC','IV','HS','SC','SP','SH','HO','CV','IO','PH','VI','CN','BCC','FCC','HCP','ICP','VIS','ISO','FIB','PVP','CNTs','HPGe','KIn','HIn','In⁻','IN']);
const EL='[A-Z][a-z]?';
const UNIT=`(?:${EL}|\\((?:${EL}[₀-₉]*)+\\))[₀-₉]*`; // an element, or a parenthesised group: Ca(OH)₂, Fe(CN)₆, (NH₄)₂SO₄
const FIRST=`(?:${EL}[₀-₉]*|\\((?:${EL}[₀-₉]*)+\\)[₀-₉]+)`; // a formula that opens with a group needs its subscript, so prose like (CF₃COOH) pills the inside
const FORMULA_CAND=new RegExp(`(?<![A-Za-z0-9₀-₉])${FIRST}(?:[−=≡–]?[₀-₉]*${UNIT})*(?:·[₀-₉0-9]*${UNIT}(?:[−=≡–]?[₀-₉]*${UNIT})*)*[·]?(?:[⁰¹²³⁴⁵⁶⁷⁸⁹]*[⁺⁻]+)?(?![a-zA-Z₀-ₜ])`,'g');
const ROMAN_GROUP=/\((?:I{1,3}|IV|VI{0,3}|IX|V|X)\)/; // oxidation states: Fe(III), Mn(VII), P(V)
const SUBD='₀₁₂₃₄₅₆₇₈₉';
// Split one string into text and formula pieces: [text|{formula,text}].
export function formulaPieces(text){
 if(typeof text!=='string'||!/[A-Z]/.test(text))return [text];
 const out=[];let at=0;
 for(const m of text.matchAll(FORMULA_CAND)){
  const s=m[0];const rest=text.slice(m.index+s.length);
  if(/[⁺⁻]/.test(s)&&/^[⁰¹²³⁴-⁹]/.test(rest))continue; // a unit exponent follows: K⁻¹
  if(/^·?[a-z]/.test(rest)&&(s.endsWith('·')||rest[0]==='·'))continue;
  if(rest.startsWith('_'))continue; // authored subscript markup MoF_x: not a plain formula
  if(s.endsWith('·')&&/^[a-z0-9]/.test(rest))continue; // a variable hydrate coefficient follows: UO₄·nH₂O
  if(rest.startsWith('/'))continue; // a unit definition follows: Pa=N/m²
  if(ROMAN_GROUP.test(s))continue; // an oxidation state, not a group
  if(/^\][⁰¹²³⁴-⁹]*[⁺⁻]/.test(rest)||/[Δδ∆]$/.test(text.slice(0,m.index)))continue; // [complex]³⁻ keeps its bracket as prose; ΔH(…) is a quantity
  if([...s.matchAll(/\(/g)].some(g=>!/^[₀-₉A-Z(]/.test(s[s.indexOf(')',g.index)+1]||'')))continue; // a group must carry a subscript or be followed by more formula: P(CO₂) and FC(N) are quantities
  const toks=s.match(/[A-Z][a-z]?/g)||[];
  if(!toks.every(x=>BY_SYMBOL.has(x)))continue;
  if(FORMULA_DENY.has(s))continue;
  if(/[A-Z][a-z]?[₁₂]V[₁₂]$/.test(s))continue; // dilution variables: C₁V₁ = C₂V₂, N₁V₁ = N₂V₂
  if(s.includes('·')){ // dot segments must carry a digit or subscript: CuSO₄·5H₂O, ·OH; a trailing dot marks a radical
   const segs=s.split('·');const internal=s.endsWith('·')?segs.slice(1,-1):segs.slice(1);
   if(internal.some(seg=>!/^[0-9₀-₉]/.test(seg)&&!/[₀-₉]/.test(seg)))continue;
  }
  const hasSub=/[₀-₉]/.test(s),mark=/[·⁺⁻]/.test(s),distinct=new Set(toks).size;
  if(distinct===1){ // a homonuclear molecule (allowlist) or a single-element ion; bare symbols stay prose
   if(!FORMULA_HOMO.has(s)&&!(mark&&!/·/.test(s)))continue;
  }
  if(m.index>at)out.push(text.slice(at,m.index));
  out.push({formula:s,text:s});at=m.index+s.length;
 }
 if(!out.length)return [text];
 if(at<text.length)out.push(text.slice(at));
 return out;
}
// Molar mass (g/mol) from atomic masses: subscripts multiply, a hydrate digit multiplies its whole segment. Bonds,
// charge and the radical dot are massless here. Returns null when an element has no standard atomic weight.
export function formulaMolarMass(formula){
 const stack=[0];let mult=1;
 for(const m of formula.matchAll(/·([0-9]+)?|\(|\)([₀-₉]*)|([A-Z][a-z]?)([₀-₉]*)/g)){
  if(m[0].startsWith('·')){mult=m[1]?+m[1]:1;continue}
  if(m[0]==='('){stack.push(0);continue}
  const n=v=>v?[...v].reduce((a,c)=>a*10+SUBD.indexOf(c),0):1;
  if(m[0].startsWith(')')){if(stack.length<2)return null;const g=stack.pop();stack[stack.length-1]+=g*n(m[2]);continue}
  const e=BY_SYMBOL.get(m[3]);if(!e||e.m==null)return null;
  stack[stack.length-1]+=e.m*n(m[4])*mult;
 }
 if(stack.length!==1)return null;
 return Math.round(stack[0]*100)/100;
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
export function ElementPill({sym,a,cardContent,ariaLabel,cls,children}){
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
  h('span',{ref,className:'el-pill'+(open?' open':'')+(cls?' '+cls:''),dir:'ltr',role:'button',tabIndex:0,'aria-haspopup':'dialog','aria-expanded':open,'aria-controls':open?id:undefined,
   onClick:()=>{cancel();setOpen(o=>!o)},
   onKeyDown:e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();setOpen(o=>!o)}else if(e.key==='Escape'){close()}},
   onPointerEnter:e=>{if(e.pointerType==='mouse'){cancel();timer.current=setTimeout(()=>setOpen(true),450)}},
   onPointerLeave:e=>{if(e.pointerType==='mouse'){cancel();timer.current=setTimeout(()=>setOpen(false),220)}}},children),
  open&&typeof document!=='undefined'&&createPortal(h('div',{ref:card,id,role:'dialog','aria-label':ariaLabel||('פרטי היסוד '+sym),className:'el-card'+(pos?' floating':''),style:pos||undefined,
   onKeyDown:e=>{if(e.key==='Escape'){close();ref.current&&ref.current.focus()}},
   onPointerEnter:e=>{if(e.pointerType==='mouse')cancel()},onPointerLeave:e=>{if(e.pointerType==='mouse'){cancel();timer.current=setTimeout(()=>setOpen(false),220)}}},
   h('button',{type:'button',className:'el-card-close','aria-label':'סגירה',onClick:()=>{close();ref.current&&ref.current.focus()}},'✕'),
   cardContent||h(IsotopeCard,{sym,a})),document.body));
}
// The formula card: computed molar mass as the headline, the constituent elements with their atomic masses below.
export function FormulaCard({formula}){
 const toks=formula.match(/[A-Z][a-z]?/g)||[];const seen=new Set(toks);
 const mass=formulaMolarMass(formula);
 const note=/^·|·$/.test(formula)?'רדיקל: המסה מחושבת ללא מסת האלקטרון הלא מזווג.':/[⁺⁻]/.test(formula)?'יון: המסה מחושבת ללא מסת האלקטרונים.':null;
 const row=(k,v)=>h('div',{key:k},h('dt',null,k),h('dd',null,v));
 return h('div',{className:'el-card-body'},
  h('div',{className:'el-card-title'},h('bdi',{dir:'ltr',className:'el-card-iso'},formula),' נוסחה כימית'),
  h('dl',null,
   row('מסה מולרית מחושבת',h('bdi',{dir:'ltr'},mass!=null?mass+' g/mol':'לא זמינה (ללא ערך תקני)')),
   [...seen].map(sym=>{const e=BY_SYMBOL.get(sym);return row(sym,e?h(React.Fragment,null,e.he,' · ',h('bdi',{dir:'ltr'},e.m!=null?e.m+' u':'')):sym)}),
   note?row('הערה',note):null));
}
export function FormulaPill({formula,children}){
 return h(ElementPill,{ariaLabel:'כרטיס נוסחה '+formula,cls:'el-pill-formula',cardContent:h(FormulaCard,{formula})},children);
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
  if(typeof c==='string')return splitIsotopes(c).flatMap(p=>{
   if(typeof p!=='string')return [pill(p)];
   // Every occurrence of a formula pills; density on phones is handled by the card being
   // tap-to-open. Isotope pieces were carved out above and never reach the formula tokenizer.
   return formulaPieces(p).map(f=>typeof f==='string'?f:h(FormulaPill,{formula:f.formula},f.text));
  });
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
