import React from 'react';
import {createPortal} from 'react-dom';
import {elements} from './reference-data.js';
import {lewisFor,lewisForGroup,val} from './lewis.js';
import {ionicNotation,ionicSpecies} from './ionic-notation.js';
import {LewisSvg,plan as lewisPlan} from './lewis-svg.js';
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
const FORMULA_CAND=new RegExp(`(?<![A-Za-z₀-₉])${FIRST}(?:[−=≡–]?[₀-₉]*${UNIT})*(?:·[₀-₉0-9]*${UNIT}(?:[−=≡–]?[₀-₉]*${UNIT})*)*[·]?(?:[⁰¹²³⁴⁵⁶⁷⁸⁹]*[⁺⁻]+)?(?![a-zA-Z₀-ₜ])`,'g');
const ROMAN_GROUP=/\((?:I{1,3}|IV|VI{0,3}|IX|V|X)\)/; // oxidation states: Fe(III), Mn(VII), P(V)
const SUBD='₀₁₂₃₄₅₆₇₈₉';
// Split one string into text and formula pieces: [text|{formula,text}].
function scanFormulas(text,prefix=''){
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
  // A formula right after an ASCII digit is pilled only as a leading coefficient (2NO₂, 3H₂O): the digits must start a
  // token, and the formula must carry real subscripts. All-ASCII (2NO, H2O) and mid-number matches stay prose.
  if(/[0-9]/.test(text[m.index-1]||'')){const lead=text.slice(0,m.index).match(/(?:^|[^A-Za-z0-9.,])(\d{1,2})$/);if(!lead||!/[₀-₉]/.test(s))continue}
  const toks=s.match(/[A-Z][a-z]?/g)||[];
  if(!toks.every(x=>BY_SYMBOL.has(x)))continue;
  if(FORMULA_DENY.has(s))continue;
  if(/[A-Z][a-z]?[₁₂]V[₁₂]$/.test(s))continue; // dilution variables: C₁V₁ = C₂V₂, N₁V₁ = N₂V₂
  if(s.includes('·')){ // dot segments must carry a digit or subscript: CuSO₄·5H₂O, ·OH; a trailing dot marks a radical
   const segs=s.split('·');const internal=s.endsWith('·')?segs.slice(1,-1):segs.slice(1);
   if(internal.some(seg=>!/^[0-9₀-₉]/.test(seg)&&!/[₀-₉]/.test(seg)))continue;
  }
  const hasSub=/[₀-₉]/.test(s),mark=/[·⁺⁻]/.test(s),distinct=new Set(toks).size;
  if(distinct===1){ // a bare symbol is a group only when introduced as one
   const bareGroup=s===toks[0]&&isGroupContext(prefix+text.slice(0,m.index));
   if(!FORMULA_HOMO.has(s)&&!(mark&&!/·/.test(s))&&!bareGroup)continue;
  }
  if(m.index>at)out.push(text.slice(at,m.index));
  out.push({formula:s,text:s});at=m.index+s.length;
 }
 if(!out.length)return [text];
 if(at<text.length)out.push(text.slice(at));
 return out;
}
// Symbol lists: a list of element symbols pills one symbol at a time, so (B, Al) and Na, Mg, Al, Si read left to right.
// Bracketed (R1): two or more symbols separated by comma, ו- or או inside one pair of round brackets.
// Unbracketed (R2): three or more symbols, comma-separated with an optional final ו-X, and at least one two-letter symbol.
// Both need EVERY item to be a table symbol (so P, V, T and (Cx, Cy) stay prose), and neither fires when the list is
// part of a formula or a quantity: a subscript, charge, bracket-subscript, slash, dot, equals or letter touches it.
const SYM='[A-Z][a-z]?';
const CONJ='\\s+(?:ו[-־]?|או\\s+)'; // Hebrew "and" attaches to the last item: Cl ו-O. "or" stands apart: Au או Pt
const LIST_R1=new RegExp(`\\(\\s*(${SYM}(?:\\s*,\\s*${SYM}|${CONJ}${SYM})+)\\s*\\)(?![₀-₉¹²³⁰-⁹⁺⁻(\\[])`,'g');
const LIST_R2=new RegExp(`(?<![A-Za-z0-9₀-₉_/·.=(\\[]|[A-Za-z]\\s*,\\s*)(${SYM}(?:\\s*,\\s*${SYM})+(?:\\s+ו[-־]?${SYM})?)(?![A-Za-z0-9₀-₉¹²³⁰-⁹⁺⁻_/·=)\\]])`,'g');
function symbolItems(list){return [...list.matchAll(/[A-Z][a-z]?/g)].map(m=>({sym:m[0],i:m.index}))}
function listOk(list,two){const it=symbolItems(list);return it.every(x=>BY_SYMBOL.has(x.sym))&&(!two||(it.length>=3&&it.some(x=>x.sym.length===2)))}
export function formulaPieces(text,{prefix=''}={}){
 if(typeof text!=='string'||!/[A-Z]/.test(text))return [text];
 const hits=[];
 for(const m of text.matchAll(LIST_R1)){if(listOk(m[1],false)){const base=m.index+m[0].indexOf(m[1]);hits.push({base,list:m[1],end:m.index+m[0].length})}}
 for(const m of text.matchAll(LIST_R2)){if(listOk(m[1],true)&&!hits.some(h=>m.index<h.end&&m.index+m[0].length>h.base))hits.push({base:m.index,list:m[1],end:m.index+m[0].length})}
 if(!hits.length)return scanFormulas(text,prefix);
 hits.sort((a,b)=>a.base-b.base);
 const out=[];let at=0;
 const push=x=>{if(typeof x==='string'){if(typeof out.at(-1)==='string')out[out.length-1]+=x;else out.push(x)}else out.push(x)};
 for(const h of hits){
  for(const x of scanFormulas(text.slice(at,h.base),prefix+text.slice(0,at)))push(x);
  let cur=0;for(const it of symbolItems(h.list)){if(it.i>cur)push(h.list.slice(cur,it.i));push({formula:it.sym,text:it.sym});cur=it.i+it.sym.length}
  at=h.base+h.list.length;
 }
 for(const x of scanFormulas(text.slice(at),prefix+text.slice(0,at)))push(x);
 return out.filter(x=>x!=='');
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
export function ElementPill({sym,a,cardContent,ariaLabel,cls,dir="ltr",children}){
 const [open,setOpen]=React.useState(false);const [inert,setInert]=React.useState(false);const [pos,setPos]=React.useState(null);
 const ref=React.useRef(null);const card=React.useRef(null);const id=React.useId();const timer=React.useRef(0);
 const focusCard=React.useRef(false);
 React.useEffect(()=>{if(ref.current&&ref.current.parentElement&&ref.current.parentElement.closest('button,a,summary,label,select'))setInert(true)},[]);
 React.useEffect(()=>()=>clearTimeout(timer.current),[]);
 React.useLayoutEffect(()=>{
  if(!open||!ref.current)return;
  const place=()=>{if(window.innerWidth<=700){setPos(null);return}
   const r=ref.current.getBoundingClientRect(),viewportWidth=document.documentElement.clientWidth;
   const w=Math.min(340,viewportWidth-16);
   const left=Math.min(Math.max(8,r.left+r.width/2-w/2),viewportWidth-w-8);
   const viewport=window.innerHeight,gutter=8,gap=6;
   const height=Math.min(viewport-2*gutter,(card.current?.scrollHeight??258)+2);
   const below=viewport-gutter-r.bottom-gap,above=r.top-gap-gutter;
   const preferBelow=below>=height||below>=above;
   const ideal=preferBelow?r.bottom+gap:r.top-gap-height;
   const top=Math.max(gutter,Math.min(ideal,viewport-gutter-height));
   setPos({left,width:w,top});};
  place();
  if(focusCard.current){focusCard.current=false;card.current?.focus({preventScroll:true});}
  const observer=new ResizeObserver(place);if(card.current)observer.observe(card.current);
  const onScroll=e=>{if(!card.current?.contains(e.target))place()};
  window.addEventListener('scroll',onScroll,true);window.addEventListener('resize',place);
  const away=e=>{if(!ref.current.contains(e.target)&&!(card.current&&card.current.contains(e.target)))setOpen(false)};
  document.addEventListener('pointerdown',away);
  return()=>{observer.disconnect();window.removeEventListener('scroll',onScroll,true);window.removeEventListener('resize',place);document.removeEventListener('pointerdown',away)};
 },[open]);
 const cancel=()=>clearTimeout(timer.current);
 const close=()=>{cancel();setOpen(false)};
 if(inert)return h('span',{ref,className:'el-pill el-pill-inert',dir},children);
 return h(React.Fragment,null,
  h('span',{ref,className:'el-pill'+(open?' open':'')+(cls?' '+cls:''),dir,role:'button',tabIndex:0,'aria-haspopup':'dialog','aria-expanded':open,'aria-controls':open?id:undefined,
   onClick:()=>{cancel();setOpen(o=>!o)},
   onKeyDown:e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();cancel();focusCard.current=!open;setOpen(!open)}else if(e.key==='Escape'){close()}},
   onPointerEnter:e=>{if(e.pointerType==='mouse'){cancel();timer.current=setTimeout(()=>setOpen(true),450)}},
   onPointerLeave:e=>{if(e.pointerType==='mouse'){cancel();timer.current=setTimeout(()=>setOpen(false),220)}}},children),
  open&&typeof document!=='undefined'&&createPortal(h('div',{ref:card,id,role:'dialog',tabIndex:-1,'aria-label':ariaLabel||('פרטי היסוד '+sym),className:'el-card'+(pos?' floating':''),style:pos||undefined,
   onKeyDown:e=>{if(e.key==='Escape'){close();ref.current&&ref.current.focus()}},
   onPointerEnter:e=>{if(e.pointerType==='mouse')cancel()},onPointerLeave:e=>{if(e.pointerType==='mouse'){cancel();timer.current=setTimeout(()=>setOpen(false),220)}}},
   h('button',{type:'button',className:'el-card-close','aria-label':'סגירה',onClick:()=>{close();ref.current&&ref.current.focus()}},'✕'),
   cardContent||h(IsotopeCard,{sym,a})),document.body));
}
// Lewis section: structure from the engine in lewis.js, shown only when the structure passed its checks.
function IonicDiagram({formula}){
 const ions=ionicSpecies(formula);
 return h('div',{className:'ionic-notation',dir:'ltr',role:'img','aria-label':ionicNotation(formula)},ions.map((ion,i)=>{
  const magnitude=Math.abs(ion.charge),charge=(magnitude>1?magnitude:'')+(ion.charge>0?'+':'−');
  const monatomic=/^[A-Z][a-z]?$/.test(ion.formula);
  const result=monatomic?null:lewisFor(ion.formula+(magnitude>1?[...String(magnitude)].map(c=>'⁰¹²³⁴⁵⁶⁷⁸⁹'[+c]).join(''):'')+(ion.charge>0?'⁺':'⁻'));
  const st=monatomic?{atoms:[{sym:ion.formula,fc:0,lone:ion.charge<0?val(ion.formula)-ion.charge:0}],bonds:[]}:result?.structure;
  return h('span',{className:'ionic-species',key:i},ion.count>1?h('span',{className:'ionic-count'},ion.count):null,
   st?h(LewisSvg,{st,total:ion.charge,label:ion.formula+' '+charge}):h('span',null,'['+ion.formula+']',h('sup',null,charge)));
 }));
}
export const GroupDiagramAssets=React.createContext(null);
function LewisPanel({formula,group=false}){
 const diagrams=React.useContext(GroupDiagramAssets);
 const diagram=group?diagrams?.get(formula):null;
 const notation=group?null:ionicNotation(formula);
 if(notation)return h('div',{className:'lewis-box'},h('h3',null,'כתיב יוני'),h(IonicDiagram,{formula}),h('p',{className:'lewis-note'},'הנוסחה מתארת יחס בין יונים בסריג היוני.'));
 const r=group?lewisForGroup(formula):lewisFor(formula);
 const lab='מבנה לואיס';
 if(r.status==='ion')return null;
 if(r.status==='metalion')return h('div',{className:'lewis-box'},h('h3',null,lab),h('p',{className:'lewis-note'},'יון של מתכת: מבנה לואיס מתאים לאטומים לא־מתכתיים, ולכן לא מוצג כאן.'));
 if(r.status==='none'&&r.reason==='metal-compound')return h('div',{className:'lewis-box'},h('h3',null,lab),h('p',{className:'lewis-note'},'לא בטוח: בתרכובת עם מתכת אין כאן הכרעה בין מבנה יוני למולקולרי, ולכן מבנה לואיס לא מוצג.'));
 if(r.status==='ionic')return h('div',{className:'lewis-box'},h('h3',null,lab),h('p',{className:'lewis-note'},'חומר יוני: אין מבנה לואיס של מולקולה. הנוסחה מתארת יחס בין יונים.'));
 if(r.status==='none')return /[A-Z].*[A-Z]|[₂-₉]/.test(formula)&&!/[−=≡–·]/.test(formula)?h('div',{className:'lewis-box'},h('h3',null,lab),h('p',{className:'lewis-note'},'לא בטוח: המבנה הזה מחוץ למודל שהקורס מלמד, ולכן לא מוצג כאן.')):null;
 const st=r.structure,ion=r.charge!==0;
 const notes=[];
 const {omitted,box,bracket}=lewisPlan(st,r.charge);
 if(r.radical)notes.push('רדיקל: יש אלקטרון לא מזווג (נקודה בודדת).');
 if(r.resonance)notes.push('יש מבני תהודה: הקשר הכפול יכול לעבור בין אטומים שווים, והמבנה האמיתי הוא ממוצע שלהם.');
 if(r.expanded)notes.push('אוקטט מורחב: האטום המרכזי (מחזור 3 ומעלה) עם יותר מ־8 אלקטרונים, כדי להקטין מטען פורמלי.');
 if(r.deficient)notes.push('חסר אלקטרונים: פחות מ־8 סביב האטום המרכזי.');
 if(ion)notes.push(h('span',{key:'ion'},'יון: המטען הכולל ',h('bdi',{dir:'ltr'},(r.charge>0?'+':'−')+Math.abs(r.charge)),' כתוב ליד הסוגריים.'));
 if(st.atoms.some(a=>a.fc)&&omitted.length<st.atoms.filter(a=>a.fc).length)notes.push('מטענים פורמליים מסומנים בעיגול ליד האטום.');
 if(omitted.length)notes.push(h('span',{key:'fc'},'מטענים פורמליים'+(omitted.length<st.atoms.filter(a=>a.fc).length?' נוספים':'')+': ',omitted.map((o,k)=>h(React.Fragment,{key:k},k?', ':'',h('bdi',{dir:'ltr'},o.sym+' '+(o.fc>0?'+':'−')+Math.abs(o.fc))))));
 const drawing=diagram?.src?h('img',{className:'lewis-svg',src:diagram.src,alt:diagram.alt,style:{maxWidth:Math.max(140,(box.x1-box.x0+(bracket?46:20))*1.6)+'px'}}):h(LewisSvg,{st,total:r.charge,label:'מבנה לואיס של '+formula});
 return h('div',{className:'lewis-box'},h('h3',null,lab),drawing,notes.length?h('ul',null,notes.map((t,i)=>h('li',{key:i},t))):null);
}
// The formula card: computed molar mass as the headline, the constituent elements with their atomic masses below.
export function FormulaCard({formula,group=false}){
 if(group)return h(FunctionalGroupCard,{formula});
 const toks=formula.match(/[A-Z][a-z]?/g)||[];const seen=new Set(toks);
 const mass=formulaMolarMass(formula);
 const note=/^·|·$/.test(formula)?'רדיקל: המסה מחושבת ללא מסת האלקטרון הלא מזווג.':/[⁺⁻]/.test(formula)?'יון: המסה מחושבת ללא מסת האלקטרונים.':null;
 const row=(k,v)=>h('div',{key:k},h('dt',null,k),h('dd',null,v));
 return h('div',{className:'el-card-body'},
  h('div',{className:'el-card-title'},h('bdi',{dir:'ltr',className:'el-card-iso'},formula),' נוסחה כימית'),
  h('dl',null,
   row('מסה מולרית מחושבת',h('bdi',{dir:'ltr'},mass!=null?mass+' g/mol':'לא זמינה (ללא ערך תקני)')),
   [...seen].map(sym=>{const e=BY_SYMBOL.get(sym);return row(sym,e?h(React.Fragment,null,e.he,' · ',h('bdi',{dir:'ltr'},e.m!=null?e.m+' u':'')):sym)}),
   note?row('הערה',note):null),
  h(LewisPanel,{formula}));
}
export function FormulaPill({formula,children,group=false}){
 return h(ElementPill,{ariaLabel:'כרטיס נוסחה '+formula,cls:'el-pill-formula',cardContent:h(FormulaCard,{formula,group})},children);
}
// Group context comes from prose labels, never from a formula allowlist.
export const isGroupContext=prefix=>/(?:^|[^\p{L}\p{M}\p{N}_])(?:[ובלכמשה]?(?:קצה|קבוצת|קבוצה)|(?:functional|attached)\s+group|molecular\s+end)\s*(?:[:־-]\s*|\s+)$/iu.test(prefix);
export function FunctionalGroupCard({formula}){
 return h('div',{className:'el-card-body'},
  h('div',{className:'el-card-title'},h('bdi',{dir:'ltr'},formula),' · קבוצה במולקולה'),
  h('p',null,'הנוסחה כאן מתארת קבוצה המחוברת לשאר המולקולה בקשר יחיד. ',h('bdi',{dir:'ltr'},'R'),' מסמן את שאר המולקולה, ואינו סמל של יסוד.'),
  h(LewisPanel,{formula,group:true}),
  h('p',{className:'lewis-note'},'לא מוצגת מסה מולרית: הקבוצה אינה מולקולה נפרדת.'));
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
// ScientificText hands pillify the text already cut into bidi runs: "C, H, Cl ו-O" arrives as a run "C, H, Cl", the string
// " ו-" and a run "O". A list that ends in a Hebrew conjunction would never be seen whole, so the list pass is run once on the
// joined text (run + connector + next run) and each run takes its own share of the result.
const CONNECTOR=/^\s*(?:ו[-־]?|או)\s*$/;
const kids=x=>[].concat(x.props.children??[]).flat(Infinity);
const isRun=x=>React.isValidElement(x)&&typeof x.props?.className==='string'&&x.props.className.includes('bidi-run')&&!x.props.className.includes('bidi-eq')&&x.props.dir==='ltr'&&kids(x).length>0&&kids(x).every(k=>typeof k==='string');
const runText=x=>kids(x).join('');
const plain=t=>splitIsotopes(t).every(p=>typeof p==='string');
const slicePieces=(pieces,from,to)=>{
 const out=[];let pos=0;
 for(const p of pieces){const t=typeof p==='string'?p:p.text;const s=Math.max(from,pos),e=Math.min(to,pos+t.length);pos+=t.length;
  if(e<=s)continue;
  const item=typeof p==='string'?t.slice(s-(pos-t.length),e-(pos-t.length)):p;
  if(typeof item==='string'&&typeof out.at(-1)==='string')out[out.length-1]+=item;else out.push(item)}
 return out;
};
function joinedLists(flat){
 const forced=new Map();
 for(let i=0;i+2<flat.length;i++){
  const a=flat[i],mid=flat[i+1],b=flat[i+2];
  if(!isRun(a)||typeof mid!=='string'||!CONNECTOR.test(mid)||!isRun(b))continue;
  const ta=runText(a),tb=runText(b);if(!plain(ta)||!plain(tb))continue;
  // the neighbouring characters decide the bracket and quantity guards ((Cr ו־Sn) keeps its brackets in the Hebrew strings)
  const before=typeof flat[i-1]==='string'?flat[i-1].slice(-3):'',after=typeof flat[i+3]==='string'?flat[i+3].slice(0,3):'';
  const pieces=formulaPieces(before+ta+mid+tb+after);if(!pieces.some(p=>typeof p!=='string'))continue;
  const a0=before.length,b0=a0+ta.length+mid.length;
  forced.set(i,slicePieces(pieces,a0,a0+ta.length));
  forced.set(i+2,slicePieces(pieces,b0,b0+tb.length));
 }
 return forced;
}
// Give short RTL asides and parenthesized symbol lists their own visual unit.
// A symbol list may wrap between items, but a bracket or comma cannot be stranded.
const bracketedCommas=new RegExp(`(?<![A-Za-z0-9₀-₉_/·.=(\\[])\\((\\s*${SYM}(?:\\s*,\\s*${SYM})+\\s*)\\)(?![A-Za-z0-9₀-₉¹²³⁰-⁹⁺⁻_/·=(\\[])`,'gu');
function parenthesizedLists(text,previous,renderText){
 const hits=[...text.matchAll(bracketedCommas)].filter(m=>listOk(m[1],false));
 if(hits.length!==1)return null;
 // Only split a lead token when the preceding Hebrew words identify a prose label.
 // A letter before a list can be a function name; a number can be part of a quantity.
 const hit=hits[0],prefix=text.slice(0,hit.index).trim(),suffix=text.slice(hit.index+hit[0].length).trim();
 const blockLabel=/^[spdf]$/u.test(prefix)&&/(?:^|[^\u0590-\u05ff])בלוק$/u.test(previous);
 const groupLabel=/^[0-9]{1,3}$/u.test(prefix)&&/(?:^|[^\u0590-\u05ff])קבוצה$/u.test(previous);
 if(suffix||prefix&&!blockLabel&&!groupLabel)return null;
 const out=[];let offset=0;
 for(const m of hits){
  if(m.index>offset)out.push(...renderText(text.slice(offset,m.index)));
  const items=symbolItems(m[1]);
  out.push(h('bdi',{key:'paren-'+m.index,dir:'ltr',className:'el-paren-list'+(items.length===2?' el-paren-short':'')},items.map(({sym,i},j)=>{
   const left=j===0?'('+m[1].slice(0,i):'';
   const right=j===items.length-1?m[1].slice(i+sym.length)+')':m[1].slice(i+sym.length,items[j+1].i);
   return h('span',{key:j,className:'el-paren-item'},left,h(FormulaPill,{formula:sym},sym),right);
  })));
  offset=m.index+m[0].length;
 }
 if(offset<text.length)out.push(...renderText(text.slice(offset)));
 return out;
}
const runPlain=c=>typeof c==='string'?c:React.isValidElement(c)&&c.type==='bdi'?kids(c).map(runPlain).join(''):'\uFFFC';
const shortRtlParen=text=>text.length<=22&&(/^\(\d{1,3} [\u05d0-\u05ea]+(?: [\u05d0-\u05ea]+)?\)$/u.test(text)||[...text.matchAll(LIST_R1)].some(m=>m[0]===text&&/[\u05d0-\u05ea]/u.test(m[1])&&listOk(m[1],false)&&symbolItems(m[1]).length===2));
const asNodes=(pieces,prefix='')=>pieces.map(f=>{
 if(typeof f==='string'){prefix+=f;return f}
 const group=isGroupContext(prefix);prefix+=f.text;
 return h(FormulaPill,{formula:f.formula,group},f.text);
});
export function pillify(children,{prefix=''}={}){
 const flat=[].concat(children??[]).flat(Infinity);const forced=joinedLists(flat);
 let before=prefix;
 return rekey(flat.flatMap((c,idx)=>{
  const context=before;before+=runPlain(c);
  // mathNotation turns a charge into a <sup> element after the text, so the string itself ends right before it: a list whose
  // last item carries that charge (Na, Mg, Al³⁺) must be ruled out the way the plain-text guard rules it out.
  const supNext=React.isValidElement(flat[idx+1])&&flat[idx+1].type==='sup';
  const textNodes=t=>{
   let lead=context;
   return splitIsotopes(t).flatMap((p,pi,all)=>{
    const here=lead;lead+=typeof p==='string'?p:p.text;
    if(typeof p!=='string')return [pill(p)];
    if(supNext&&pi===all.length-1){const ps=formulaPieces(p+'\u00B3',{prefix:here});const last=ps.at(-1);
     if(typeof last==='string'&&last.endsWith('\u00B3')){ps[ps.length-1]=last.slice(0,-1);return asNodes(ps.filter(x=>x!==''),here)}}
    return asNodes(formulaPieces(p,{prefix:here}),here);
   });
  };
  if(typeof c==='string')return textNodes(c);
  if(React.isValidElement(c)&&typeof c.props?.className==='string'&&c.props.className.includes('bidi-run')){
   // Don't cross a superscript or separate a list used as a quantity. Runs with nested
   // math nodes fail isRun; split superscripts are also checked at the sibling boundary.
   const next=runPlain(flat[idx+1]).trimStart();
   const previous=runPlain(flat[idx-1]).trimEnd();
   const mathNeighbor=supNext||flat[idx+1]?.type==='sub'||/^[₀-₉¹²³⁰-⁹⁺⁻=≈<>≤≥+−*×÷/⁄→←↔\-]/u.test(next)||/[=≈<>≤≥+−*×÷/⁄→←↔\-]$/u.test(previous);
   if(isRun(c)&&!forced.has(idx)&&!mathNeighbor){
    const grouped=parenthesizedLists(runText(c),previous,text=>text.trim()?[React.cloneElement(c,undefined,...pillify(text))]:[text]);
    if(grouped)return grouped;
   }
   // "2, Q" in a Hebrew sentence arrives as one left-to-right run, which a reader scanning right to left meets as "Q, 2".
   // A run that is only short tokens joined by commas is cut into one isolate per token; the commas stay in the Hebrew flow.
   if(c.props.dir==='ltr'&&!forced.has(idx)&&!/bidi-eq/.test(c.props.className)&&kids(c).length>0&&kids(c).every(k=>typeof k==='string')){
    const text=runText(c);
    if(/^[A-Za-z0-9.+\-\/=]+(?:, [A-Za-z0-9.+\-\/=]+)+$/u.test(text)&&formulaPieces(text).every(x=>typeof x==='string')){
     const parts=text.split(', ');
     return parts.flatMap((t,k)=>[...(k?[', ']:[]),React.cloneElement(c,{key:'tok'+idx+'_'+k,className:'bidi-run bidi-short'},t)]);
    }
   }
   const inner=forced.has(idx)?asNodes(forced.get(idx)):pillify(c.props.children,{prefix:context});
   // An equation block (arrows, =) is one left-to-right unit: its pills stay inside it. Any other run is split around its pills,
   // so a pill sits in the surrounding right-to-left flow and the text next to it cannot be reordered against it.
   if(c.props.dir==='rtl'&&!mathNeighbor&&shortRtlParen(runPlain(c)))return [React.cloneElement(c,{className:c.props.className+' el-paren-short'},...inner)];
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
