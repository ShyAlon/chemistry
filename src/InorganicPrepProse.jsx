import React from 'react';
import {bidiElement} from './bidi-display.js';
import {ConceptScope,ConceptText} from './ConceptText.jsx';
import {prepTermData,prepTermHref} from './inorganic-prep-terms.js';
import {inorganicPrepHref} from './inorganic-quiz-prep-routes.js';
const links=entry=>({href:prepTermHref(entry),chapter:entry.local?inorganicPrepHref(entry.chapter):null});
export function InorganicPrepProse({text}){
 return <ConceptScope course="prep" data={prepTermData} links={links} automatic><ConceptText text={text} renderPlain={part=>bidiElement(React.Fragment,null,part)}/></ConceptScope>;
}
