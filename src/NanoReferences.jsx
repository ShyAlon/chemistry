import {bidiElement} from './bidi-react.js';
import React from 'react';
import references from './nano-references.json';
import './nano-references.css';

export function NanoReferences({topic}) {
 const refs=references.topics[topic];
 if(!refs)return null;
 return <section className="nano-references" aria-label="מקורות וקריאה נוספת">
  <h3>מקורות וקריאה נוספת</h3>
  <p>ההסברים, הדוגמאות והתרשימים נוסחו מחדש. המקורות הבאים תומכים במושגים ומאפשרים להעמיק בהם.</p>
  <ul>{refs.map(id=>{const r=references.sources[id];return <li key={id}>
   <a href={r.url} target="_blank" rel="noreferrer"><bdi dir="ltr">{r.citation}</bdi> ↗</a>
   <p>{r.scope}</p>
  </li>})}</ul>
 </section>;
}
