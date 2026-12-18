// Ranked site search, fully client-side.
// The browser index is generated at build time from course/reference data, so it is
// always in sync with the shipped content, works offline in the PWA and costs
// nothing: no server, no API, no model download. Lexical BM25-style ranking is
// the right tool here because site search is term lookup over ~60 known pages;
// see PR notes for the vector-search comparison.
import getSearchIndex from './search-index-provider.js';
import {normalizeText,tokenize} from './search-text.js';
export {normalizeText,tokenize} from './search-text.js';
import {variants} from './search-text.js';
// Cross-language aliases: the content teaches these scientists' laws in Hebrew
// transliteration only, so a Latin query would otherwise miss them. Each alias
// is verified against the shipped content; extend only with terms that appear.
const ALIASES={
 clausius:['קלאוזיוס'],clapeyron:['קלפירון'],graham:['גרהם'],effusion:['אפוזיה'],
 bohr:['בוהר'],planck:['פלנק'],photoelectric:['פוטואלקטרי'],maxwell:['מקסוול'],
 rydberg:['רידברג'],raoult:['ראול'],dalton:['דלטון'],avogadro:['אבוגדרו'],
 boltzmann:['בולצמן'],osmosis:['אוסמוזה'],
};
// Aliases must be normalized like indexed tokens (final letters, case).
const NORMALIZED_ALIASES=Object.fromEntries(Object.entries(ALIASES).map(([k,v])=>[k,v.flatMap(a=>tokenize(a))]));
// Query forms with weights: exact spelling 1, cross-language alias 0.9,
// prefix-stripped Hebrew variant 0.5 (recall without letting "יקוע" from
// "שיקוע" outrank a real match).
function queryForms(term){
 const forms=[{form:term,weight:1}];
 for(const alias of NORMALIZED_ALIASES[term]||[])forms.push({form:alias,weight:0.9});
 for(const variant of variants(term))if(variant!==term)forms.push({form:variant,weight:0.5});
 return forms;
}
// A half-typed word matches nothing exact ("ליגנ" while typing "ליגנד").
// When no exact/alias form exists in the index, expand to indexed tokens the
// term is a prefix of, at weight 0.7 — below a real match, above the 0.5
// prefix-strip recall. Shortest completions first, capped to bound cost.
function prefixForms(term,df){
 if(term.length<3)return [];
 const hits=[];
 for(const key of df.keys())if(key.length>term.length&&key.startsWith(term))hits.push(key);
 hits.sort((a,b)=>a.length-b.length);
 return hits.slice(0,5).map(form=>({form,weight:0.7}));
}

const K1=1.2,B=0.75;

export const buildSearchIndex=()=>getSearchIndex();

// The "shadow" suggestion: while the last word of the query is a strict prefix
// of a title/heading word, offer its completion. Returns the full completed
// query ("ליגנ" → "ליגנדים"), or null. A typed word that already exists in the
// vocabulary gets no suggestion. Shortest completion wins; ties go to the
// title seen first.
export function suggestCompletion(query){
 const raw=String(query||'');
 const tail=raw.match(/([\p{L}\p{N}]+)$/u);
 if(!tail)return null;
 const typed=normalizeText(tail[1]);
 if(typed.length<3)return null;
 const {vocab}=buildSearchIndex();
 if(vocab.has(typed))return null;
 let best=null;
 for(const [norm,word] of vocab){
  if(norm.length>typed.length&&norm.startsWith(typed)&&(!best||norm.length<best.norm.length))best={norm,word};
 }
 if(!best)return null;
 return raw.slice(0,raw.length-tail[1].length)+best.word;
}

// Whole-phrase aliases for English names of concepts taught only in Hebrew.
// Single-word equivalents live in ALIASES; these key the normalized full query.
const PHRASE_ALIASES={
 'mean free path':'מהלך חופשי',
 'collision frequency':'מהלך חופשי ומספר התנגשויות',
 'dew point':'נקודת טל',
};

export function searchSite(query,{limit=12}={}){
 const terms=[...new Set(tokenize(query))].filter(t=>t.length>1||/^[a-z0-9]/i.test(t));
 const normalizedQuery=normalizeText(query).replace(/\s+/g,' ').trim();
 const aliasPhrase=PHRASE_ALIASES[normalizedQuery];
 if(aliasPhrase)for(const t of tokenize(aliasPhrase))if(!terms.includes(t))terms.push(t);
 if(!terms.length)return [];
 const {docs,df,avg}=buildSearchIndex();
 const idf=t=>Math.log(1+(docs.length-(df.get(t)||0)+0.5)/((df.get(t)||0)+0.5));
 const phrase=aliasPhrase?normalizeText(aliasPhrase):normalizeText(terms.join(' '));
 const idfSum=terms.reduce((n,t)=>n+Math.max(idf(t),idf(t.slice(1))||0),0);
 // Index-backed forms per term, computed once: exact/alias, else prefix
 // expansion for a half-typed final word.
 const termForms=terms.map(term=>{
  const forms=queryForms(term);
  let present=forms.filter(f=>df.has(f.form));
  if(!present.length){forms.push(...prefixForms(term,df));present=forms.filter(f=>df.has(f.form))}
  return present;
 });
 // A doc whose whole title (sans English parenthetical) is one of the matched
 // forms is the exact thing being typed: the standalone term "ליגנד", not a
 // longer compound that merely contains it ("החלפת ליגנדים").
 const exactTitles=new Set(termForms.flatMap(present=>present.map(f=>f.form)));
 const scored=[];
 for(const doc of docs){
  let score=0;
  for(let ti=0;ti<terms.length;ti++){
   const present=termForms[ti];
   if(!present.length)continue;
   const tfW=present.reduce((n,f)=>n+f.weight*(doc.frequencies[f.form]||0),0);
   if(!tfW)continue;
   score+=Math.max(...present.map(f=>idf(f.form)))*(tfW*(K1+1))/(tfW+K1*(1-B+B*doc.length/avg));
  }
  if(!score)continue;
  if(terms.length>1){
   if(doc.plainTitle.includes(phrase))score+=idfSum*2;
   else if(doc.plainBody.includes(phrase))score+=idfSum*0.5;
  }
  scored.push({doc,score});
 }
 // Contract: a title match on a real page outranks glossary-term docs, so a
 // topic that names the concept in its title is never buried under its own
 // glossary entries. Term pages lead only when no page title matches.
 const titleHit=doc=>terms.some(t=>queryForms(t).some(f=>f.weight>=0.9&&doc.titleTokens.includes(f.form)));
 scored.sort((a,b)=>{
  // An exact multiword term beats pages matching only a broad word such as ננו.
  const da=!aliasPhrase&&terms.length>1&&a.doc.titleCore.replace(/[־‐–—-]/g,' ')===normalizedQuery;
  const db=!aliasPhrase&&terms.length>1&&b.doc.titleCore.replace(/[־‐–—-]/g,' ')===normalizedQuery;
  if(da!==db)return da?-1:1;
  const ta=a.doc.kind!=='מונח'&&titleHit(a.doc),tb=b.doc.kind!=='מונח'&&titleHit(b.doc);
  if(ta!==tb)return ta?-1:1;
  // Exact completed-title relevance beats a longer compound-term match when
  // otherwise comparable, below the page-title tier above.
  const ea=exactTitles.has(a.doc.titleCore),eb=exactTitles.has(b.doc.titleCore);
  if(ea!==eb)return ea?-1:1;
  return b.score-a.score;
 });
 return scored.slice(0,limit).map(({doc,score})=>({
  route:doc.route,kind:doc.kind,context:doc.context,title:doc.title,score,
  snippet:pickSnippet(doc,terms),
 }));
}

function pickSnippet(doc,terms){
 const forms=[...new Set(terms.flatMap(t=>queryForms(t).map(f=>f.form)))];
 const hit=text=>forms.some(f=>tokenize(text).includes(f));
 const source=[...doc.head,...doc.body].filter(Boolean);
 const found=source.find(hit)||source[0]||'';
 const text=String(found).replace(/\s+/g,' ').trim();
 if(text.length<=160)return text;
 const lower=normalizeText(text);
 let at=lower.length;
 for(const f of forms){const i=lower.indexOf(f);if(i>=0&&i<at)at=i}
 const start=Math.max(0,at-60);
 return (start>0?'…':'')+text.slice(start,start+160).trim()+(start+160<text.length?'…':'');
}
