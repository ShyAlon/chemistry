// Share links for the molecule tools. The link is the tool route, so it needs no server and works from the cache.
// Untrusted input: a shared formula is kept only if it is short and made of formula characters, and it is only ever
// shown as text and parsed by the tool's own parser.
const SUB='₀₁₂₃₄₅₆₇₈₉',SUP='⁰¹²³⁴⁵⁶⁷⁸⁹';
export const SAFE_FORMULA=/^[A-Za-z0-9^+\-() \u2080-\u2089\u2070\u00b9\u00b2\u00b3\u2074-\u2079\u207a\u207b\u2212]{1,24}$/;
export const cleanFormula=s=>{const t=String(s??'').trim();return SAFE_FORMULA.test(t)?t:''};
// Plain-keyboard form of a formula: O₂²⁻ becomes O2^2-, NO⁺ becomes NO+, NO₃⁻ becomes NO3-.
export function asciiFormula(f){
 let out='',run='';
 const flush=()=>{
  if(!run)return;
  const sign=run.includes('+')?'+':'-',digits=run.replace(/[+-]/g,'');
  out+=digits?'^'+digits+sign:sign;run='';
 };
 for(const c of String(f)){
  const u=SUP.indexOf(c);
  if(u>=0){run+=String(u);continue}
  if(c==='⁺'){run+='+';continue}
  if(c==='⁻'||c==='−'){run+='-';continue}
  flush();
  const d=SUB.indexOf(c);out+=d>=0?String(d):c;
 }
 flush();
 return out;
}
const seg=s=>encodeURIComponent(s);
// Route (without #) for a tool state, or '' when there is nothing to share.
export const toolPath={
 vsepr:(x,e)=>`tools/vsepr/${x}-${e}`,
 lewis:formula=>formula?`tools/lewis/${seg(asciiFormula(formula))}`:'tools/lewis',
 mo:(formula,second)=>formula?`tools/mo/${seg(asciiFormula(formula))}${second?'/'+seg(asciiFormula(second)):''}`:'tools/mo'
};
export const pageUrl=(path,loc=globalThis.location)=>`${loc.origin}${loc.pathname}#${path}`;
export function shareLinks(url,text){
 const u=encodeURIComponent(url),t=encodeURIComponent(text);
 return [
  {id:'whatsapp',label:'WhatsApp',href:`https://wa.me/?text=${encodeURIComponent(text+'\n'+url)}`},
  {id:'telegram',label:'Telegram',href:`https://t.me/share/url?url=${u}&text=${t}`},
  {id:'x',label:'X',href:`https://twitter.com/intent/tweet?text=${t}&url=${u}`}
 ];
}
// Keep the address bar equal to the tool state, without adding history entries.
export function setLiveLink(path,loc=globalThis.location,hist=globalThis.history){
 const want='#'+path;
 if(loc.hash!==want)hist.replaceState(hist.state,'',loc.pathname+loc.search+want);
}
