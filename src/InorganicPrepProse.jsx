import React from 'react';
import {bidiElement} from './bidi-display.js';
import {ElementPill} from './element-pills.js';
import {Formula} from './Formula.js';
import {prepTermMatches,prepTermBySlug,prepTermHref} from './inorganic-prep-terms.js';
import {inorganicPrepHref} from './inorganic-quiz-prep-routes.js';
import './concept-pills.css';
export function InorganicPrepProse({text}){
 const matches=prepTermMatches(text);const parts=[];let end=0;
 for(const match of matches){
  if(end<match.start)parts.push(bidiElement(React.Fragment,{key:'p'+end},text.slice(end,match.start)));
  const t=prepTermBySlug.get(match.slug);if(!t)continue;
  parts.push(<ElementPill key={match.start} cls="concept-pill" dir={/[א-ת]/.test(match.form)?'rtl':'ltr'} ariaLabel={'הגדרה: '+t.he} cardContent={<div className="concept-card"><div className="el-card-title">{t.he}</div><p className="concept-definition">{t.def}</p>{t.eq&&<Formula expr={t.eq} symbols={t.eqSymbols}/>}<a href={prepTermHref(t)}>למונח במילון ←</a>{t.local&&<p><a href={inorganicPrepHref(t.chapter)}>להסבר ולתרגול בפרק ←</a></p>}</div>}>{match.form}</ElementPill>);
  end=match.end;
 }
 if(end<text.length)parts.push(bidiElement(React.Fragment,{key:'p'+end},text.slice(end)));
 return <>{parts}</>;
}
