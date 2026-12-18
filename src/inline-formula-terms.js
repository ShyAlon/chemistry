import {normalizeBidiText} from './bidi.js';

// One reviewed meaning for an entire formula signature, never meanings by glyph.
// Use authored spelling and exact case; only operator spacing can differ.
const signature=text=>text.replace(/[ \t]*([=/])[ \t]*/g,'$1');
const phaseTransitionEntropy=Object.freeze({
 label:'אנטרופיה במעבר פאזה',
 shortLabel:'מעבר פאזה',
 display:'ΔS = frac{ΔH_tr}{T_tr}',
 symbols:Object.freeze(['gc2:dStr','gc2:dHtr','gc2:Ttr']),
 note:'הסימון tr מציין מעבר פאזה. הקשר חל על מעבר הפיך בטמפרטורת המעבר ובלחץ קבוע.',
 supplements:Object.freeze([
  Object.freeze({label:'ΔS',runs:[' (למול), ב־',{math:'J/(mol·K)'}]}),
  Object.freeze({runs:['; אם הנתון ב־',{math:'kJ/mol'},', ממירים לג׳אול למול']}),
 ]),
});
const registry=new Map([[signature('ΔS = ΔH_tr / T_tr'),phaseTransitionEntropy]]);
const authoredMarkup=/<[A-Za-z!/]|[`$]|https?:\/\/|www\.|\\[([]|\]\(/iu;
const isolated=/\u2066([^\u2066-\u2069]+)\u2069/gu;

export function inlineFormulaMatches(text){
 if(typeof text!=='string'||!text.includes('=')||authoredMarkup.test(text))return [];
 const directed=normalizeBidiText(text);
 // Offsets must index the displayed source, never a rewritten or shorter string.
 if(directed.replace(/[\u2066-\u2069]/gu,'')!==text)return [];
 let cursor=0,offset=0;
 return [...directed.matchAll(isolated)].flatMap(m=>{
  offset+=directed.slice(cursor,m.index).replace(/[\u2066-\u2069]/gu,'').length;
  const source=m[1],start=offset,end=start+source.length;
  offset=end;cursor=m.index+m[0].length;
  const formula=registry.get(signature(source));
  return formula?[{start,end,source,formula}]:[];
 });
}
