import React from 'react';
import {bidiElement} from './bidi-display.js';
import {paperSources} from './paper-discussions.js';
import './paper-source-figures.css';

export function PaperSourceFigures({paper,ids=[]}){
 return ids.map(id=>{
  const figure=paper.figureReferences?.find(item=>item.id===id);
  const url=figure?.source??paperSources[figure?.sourceKey]?.url;
  if(!url)return null;
  return <aside className="paper-source-figure" key={id} data-source-figure={id} aria-label={figure.title}>
   <h3>{figure.title}</h3>
   <p>{figure.description}</p>
   <p>{figure.guide}</p>
   <a href={url} target="_blank" rel="noreferrer" aria-label={'פתיחת '+figure.locator+' באתר המו״ל בחלון חדש'}>{figure.locator} באתר המו״ל ↗</a>
  </aside>;
 });
}
