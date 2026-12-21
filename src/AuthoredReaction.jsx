import React from 'react';
import {bidiElement} from './bidi-display.js';
import {FormulaPill} from './element-pills.js';

function ReactionFace({reaction}){
 const side=(terms,opening='',closing='')=>terms.map(([coefficient,formula],i)=><React.Fragment key={i}>
  {i>0?' + ':null}<span style={{whiteSpace:'nowrap'}}>{i===0?opening:null}{coefficient}<FormulaPill formula={formula}>{formula}</FormulaPill>{i===terms.length-1?closing:null}</span>
 </React.Fragment>);
 return <bdi className="bidi-run bidi-eq" dir="ltr" data-authored-reaction="">{side(reaction.reactants,'(')}{reaction.arrow}{side(reaction.products,'',')'+reaction.punctuation)}</bdi>;
}
export function AuthoredReactionProse({reaction,text,Text}){
 // Render only when the entire exact authored span falls in one plain run;
 // never put a reaction card inside a glossary pill or invent a partial hit.
 const plain=value=>value?bidiElement(React.Fragment,null,value):null;
 function renderPlain(value,offset){
  const start=reaction.start-offset,end=reaction.end-offset;
  if(start<0||end>value.length||value.slice(start,end)!==reaction.anchor)return plain(value);
  return <>{plain(value.slice(0,start))}<ReactionFace reaction={reaction}/>{plain(value.slice(end))}</>;
 }
 return <p><Text text={text} renderPlain={renderPlain}/></p>;
}
