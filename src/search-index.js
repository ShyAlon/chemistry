import {normalizeText,tokenize,variants} from './search-text.js';

export function createSearchIndex(docs){
 const df=new Map();
 for(const doc of docs){
  doc.titleTokens=doc.title?tokenize(doc.title).flatMap(variants):[];
  doc.headTokens=doc.head.flatMap(t=>tokenize(t).flatMap(variants));
  doc.bodyTokens=doc.body.flatMap(t=>tokenize(t).flatMap(variants));
  doc.length=doc.titleTokens.length+doc.headTokens.length+doc.bodyTokens.length;
  doc.frequencies=Object.create(null);
  for(const [tokens,weight] of [[doc.titleTokens,doc.titleBoost||6],[doc.headTokens,3],[doc.bodyTokens,1]])
   for(const token of tokens)doc.frequencies[token]=(doc.frequencies[token]||0)+weight;
  doc.plainTitle=normalizeText(doc.title);
  // Title without its English parenthetical: the match target for an exact
  // completed-word hit ("ליגנד" the standalone term, not "החלפת ליגנדים").
  doc.titleCore=normalizeText(doc.title.replace(/\s*\([^)]*\)/g,' ')).replace(/\s+/g,' ').trim();
  doc.plainBody=normalizeText(doc.body.join(' '));
  const seen=new Set([...doc.titleTokens,...doc.headTokens,...doc.bodyTokens]);
  for(const token of seen)df.set(token,(df.get(token)||0)+1);
  delete doc.headTokens;delete doc.bodyTokens;
 }
 // Vocabulary for the shadow completion: raw words from titles and headings,
 // so the suggestion reads exactly like the site (final letters, casing).
 const vocab=new Map();
 const addWords=text=>{for(const w of String(text||'').split(/\s+/)){const raw=w.replace(/^[("'\[.,;:]+|[)"'\].,;:!?…—־-]+$/g,'');const n=normalizeText(raw);if(n.length>=3&&!vocab.has(n))vocab.set(n,raw)}};
 for(const doc of docs){addWords(doc.title);for(const h of doc.head)addWords(h)}
 const total=docs.reduce((n,d)=>n+d.length,0);
 return {docs,df,avg:total/docs.length||1,vocab};
}

