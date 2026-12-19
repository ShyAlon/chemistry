import {isolatedMathSpans} from './math-prose-spans.js';
import {resolveConstants} from './constants.js';

// This deliberately recognizes a small math language, not all Latin runs.
// Attached indices, marks and bounded operators count with their base;
// grouping fences and implicit multiplication have no authored token.
const digit=String.raw`(?:\d+(?:[.,]\d+)*|\.\d+)`;
const scientific=String.raw`(?:[ \u00a0]?[×·][ \u00a0]?10[⁺⁻⁰¹²³⁴⁵⁶⁷⁸⁹]+)?`;
const attachedUnit=String.raw`(?:[ \u00a0]+(?:J·s|C·m|[JmM]/[sKm][²³]?|°[CF]|[KJMuD]|[gL])(?=$|[ \u00a0)\]};≈=+−]))?`;
const marks=String.raw`[\p{M}°′″'⁰¹²³⁴⁵⁶⁷⁸⁹⁺⁻ᵀ₀-₉₊₋ₐₑₒₓₕₖₗₘₙₚₛₜᵢᵣᵤᵥ]*`;
const index=String.raw`(?:_(?:\{[A-Za-z0-9]+(?:,[A-Za-z0-9]+)*\}|[a-z]+(?:,[a-z]+)*|[A-Z]|\d+))?`;
const quantity=String.raw`(?:Δ[A-Za-z]|[A-Za-zΑ-ΡΣ-Ωα-ω])${marks}${index}${marks}`;
const relation=String.raw`[=≈≃≠∝≤≥<>⇌↔→←⟶⇒]`;
const operator=String.raw`[+−*/×·÷∗^±∓]`;
const token=new RegExp(String.raw`(?<number>${digit}${scientific}${marks}${attachedUnit})|(?<function>(?:ln|log|exp|sin|cos|tan)(?![a-z])|[∫∑Σ√]${marks})|(?<differential>d[A-ZΑ-Ω]${marks})|(?<quantity>${quantity})|(?<relation>${relation})|(?<operator>[-${operator.slice(1,-1)}])|(?<fence>[()\[\]{}])|(?<space>[\t \u00a0\u202f]+)`,'uy');
const hasRelation=new RegExp(relation,'u');
const hasExpression=/[+−×·÷*/∫∑Σ√]/u;
const activity=/^[A-Za-z][°′]?(?:_[A-Za-z0-9]+)?\s*=\s*[−+-]?\d[\d.,]*(?:\s+[a-zA-Z°]+)?$/u;
const bareUnit=/^(?:k?J|k?Pa|k?g|L|m|k?Wh|W|eV|cal|bar|atm)\s*[/·]\s*[(]?(?:mol|[Kgs]|cm|m)(?:[·/](?:mol|[Kgs]|cm|m))?[)]?$/u;
const partial=/^(?:[+−-]?\d[^=≈<>→←]{0,28}\s+[A-Z](?:\/[a-z]+)?\s+\(|(?:[1-7][spdf][⁰¹²³⁴⁵⁶⁷⁸⁹]+){2}|[1-7][spdf]\s*[<>≤≥]\s*[1-7][spdf])/u;
const fence={')':'(',']':'[','}':'{'};
const blankRun=/[A-Za-z]{2,}/g;
const knownAscii=new Set(['ln','log','exp','sin','cos','tan','dT','dx','dy','RT','PV','TS']);

export function classifyMath(source){
 if(!hasRelation.test(source)&&!hasExpression.test(source)||(activity.test(source)||bareUnit.test(source)))return {kind:'not-math'};
 // Avoid treating acronyms, English, given-value lists, units and chemical
 // spellings as sequences of variables. They can still go to manual review.
 if(partial.test(source)||/ {3,}|\b[lnm]\s*=\s*\d+\s*\([spdf]\s*[-−]|^[+−-]?\d[\d.,]*\s*°[CF]\s+[A-Z].*[=≈]/u.test(source)||/^(?:[A-Z]−[A-Z]\/)+[A-Z]−[A-Z]$/u.test(source))return {kind:'ambiguous',reason:'orbital shorthand, list, bond labels or detached given value'};
 const words=source.replace(new RegExp(String.raw`_(?:\{[A-Za-z0-9]+(?:,[A-Za-z0-9]+)*\}|[a-z]+(?:,[a-z]+)*|[A-Z]|\d+)`,'gu'),'_').match(blankRun)??[];
 if(words.some(w=>!knownAscii.has(w)))return {kind:'ambiguous',reason:'word, unit or compound'};
 const stack=[],tokens=[];let pos=0,first,last;
 while(pos<source.length){
  token.lastIndex=pos;const match=token.exec(source);
  if(!match)return {kind:'ambiguous',reason:'unrecognized notation or punctuation'};
  pos=token.lastIndex;
  const kind=Object.keys(match.groups).find(k=>match.groups[k]!==undefined);
  if(kind==='space')continue;
  if(kind==='operator'&&match[0]==='^'&&['quantity','fence','number'].includes(last)){
   const power=/^[+−-]?(?:\d+|[A-Za-zΑ-Ωα-ω])(?=$|[\s[)\]{}+−×*·/=≈<>])/u.exec(source.slice(pos));
   if(power){pos+=power[0].length;continue;}
  }
  if(kind==='fence'){
   if(fence[match[0]]){if(stack.pop()!==fence[match[0]]||last==='relation'||last==='operator')return {kind:'ambiguous',reason:'unbalanced or incomplete groups'};}
   else stack.push(match[0]);
   if(fence[match[0]])last='fence';
   continue;
  }
  if((kind==='relation'||kind==='operator')&&(last==='relation'||last==='operator')&&!/^[+−-]$/u.test(match[0]))return {kind:'ambiguous',reason:'adjacent signs'};
  first??=kind;last=kind;tokens.push(match[0]);
 }
 if(stack.length||first==='relation'||last==='relation'||last==='operator')return {kind:'ambiguous',reason:'partial expression'};
 if(tokens.length<3)return {kind:'not-math'};
 return {kind:'math',count:tokens.length};
}

const math=value=>({math:value});
const e9={
 source:'S°(T) = ∫₀ᵀ [C_p,m(T′)/T′] dT′ + Σ (ΔH_tr/T_tr)',
 label:'אנטרופיה מולרית לפי החוק השלישי',
 chunks:['S°(T) =','∫₀ᵀ frac{C_{p,m}(T′)}{T′} dT′','+ Σ frac{ΔH_tr}{T_tr}'],
 rows:[
  ['S°(T)',['האנטרופיה המולרית הסטנדרטית בטמפרטורה ',math('T'),', ביחידות ',math('J/(mol·K)'),'.']],
  ['C_{p,m}(T′)',['קיבול החום המולרי בלחץ קבוע בטמפרטורה ',math('T′'),', ביחידות ',math('J/(mol·K)'),'.']],
  ['T',['הטמפרטורה הסופית, בקלווין.']],
  ['T′',['משתנה האינטגרציה: הטמפרטורה לאורך המסלול, בקלווין.']],
  ['ΔH_tr',['אנתלפיית המעבר המולרית, ביחידות ',math('J/mol'),'.']],
  ['T_tr',['טמפרטורת מעבר הפאזה, בקלווין.']],
  ['∫₀ᵀ',['מוסיפים את תרומת החימום מ־',math('0 K'),' עד ',math('T'),', על פני תחומי הטמפרטורה של כל פאזה.']],
  ['Σ',['סוכמים את תרומות מעברי הפאזה בדרך. כל מנה ',math('ΔH_tr/T_tr'),' ביחידות ',math('J/(mol·K)'),'.']],
 ],
};
const g10={
 source:'M̄ = x_AM_A + (1 − x_A)M_B',
 label:'מסה מולרית של תערובת בינרית',
 chunks:['M̄ = x_{A}M_{A}','+ (1 − x_{A})M_{B}'],
 rows:[
  ['M̄',['המסה המולרית הממוצעת של התערובת, ביחידות ',math('g/mol'),'.']],
  ['x_A',['השבר המולי של הרכיב ',math('A'),', ללא יחידות.']],
  ['1 − x_A',['השבר המולי של הרכיב ',math('B'),', ללא יחידות.']],
  ['M_A',['המסה המולרית של הרכיב ',math('A'),', ביחידות ',math('g/mol'),'.']],
  ['M_B',['המסה המולרית של הרכיב ',math('B'),', ביחידות ',math('g/mol'),'.']],
 ],
};
const registry=new Map([['general-chemistry-2/E9/E9-t18',e9],['84101/G10/G10-t107',g10]]);
export const formulaBlockKey=(course,topic,id)=>[course,topic,id].join('/');
export const isTheoryProse=block=>!block.runs&&!block.table&&!block.definition&&!block.figure&&(!block.layout||block.layout==='prose')&&['Normal','List Bullet'].includes(block.style);
export function auditLongFormulaSpans(text,key){
 const displayed=resolveConstants(text);
 return isolatedMathSpans(displayed).flatMap(span=>{
  let shape=classifyMath(span.source);
  const lead=displayed.slice(Math.max(0,span.start-3),span.start);
  if(shape.kind==='math'&&shape.count>7&&/[\u0590-\u05ff](?:[-־])?$/u.test(lead))shape={kind:'ambiguous',reason:'attached Hebrew word or prefix'};
  if(shape.kind==='not-math'||shape.kind==='math'&&shape.count<=7)return [];
  const record=registry.get(key);
  const legend=shape.kind==='math'&&record?.source===span.source?record:null;
  return [{...span,...shape,status:shape.kind==='ambiguous'?'ambiguous':legend?'reviewed':'unknown',legend}];
 });
}
export const displayLongFormulaSpans=(text,key)=>auditLongFormulaSpans(text,key).filter(span=>span.kind==='math');
export const reviewedLongFormulaSpans=(text,key)=>registry.has(key)?auditLongFormulaSpans(text,key).filter(span=>span.legend):[];
