import React from 'react';
import {bidiElement} from './bidi-display.js';
import './paper-source-figures.css';

// Paper-owned media records keep provenance and reading guidance beside each image.
export function PaperSourceFigures({paper,ids=[]}){
 return ids.map(id=>{
  const media=paper.media.find(item=>item.id===id);
  const src=(import.meta.env?.BASE_URL||'/chemistry/')+media.path;
  return <figure className="paper-source-figure" key={id} data-source-figure={id}>
   <h3>{media.title}</h3>
   <a href={src} target="_blank" rel="noreferrer" aria-label={'פתיחת '+media.title+' בגודל מלא'}><img src={src} alt={media.alt} width={media.width} height={media.height} loading="lazy" decoding="async"/></a>
   <details><summary>הגדלה וקריאת הצירים</summary><div className="paper-source-zoom" tabIndex={0} role="region" aria-label={'תצוגה מוגדלת: '+media.title}><img src={src} alt={media.alt} width={media.width} height={media.height} loading="lazy"/></div></details>
   <figcaption><strong>מתוך המאמר · {media.locator}.</strong> {media.guide}<br/><a href={media.source} target="_blank" rel="noreferrer">Lin, Gao, Lou et al. · Nature 648 (2025) · DOI: 10.1038/s41586-025-09773-7</a><br/><small>© The Author(s), under exclusive licence to Springer Nature Limited 2025. חיתוך מהקובץ שסופק; אותיות הלוחות, הצירים, המקרא וסרגלי הקנה נשמרו.</small></figcaption>
  </figure>;
 });
}
