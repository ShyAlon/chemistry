import React from 'react';
import {bidiElement} from './bidi-display.js';
import {RecitationBlocks} from './RecitationBlocks.jsx';
import ester from './inorganic-eleven-figures/ester.svg';
import aspirin from './inorganic-eleven-figures/aspirin.svg';
import cytosine from './inorganic-eleven-figures/cytosine.svg';
import adenine from './inorganic-eleven-figures/adenine.svg';
import './inorganic-eleven-figures/prompt.css';

const figures={
 ester:[ester,410,192,'אסטר עם טבעת פניל',['a','b','c','d','e']],
 aspirin:[aspirin,380,224,'אספירין',['A','B','C','1','2','3']],
 cytosine:[cytosine,318,227,'ציטוזין',['a','b','c']],
 adenine:[adenine,356,213,'אדנין',['a','b','c','d','e']],
};
export function Inorganic11Prompt({exercise,Rich}){
 return <>
  <div className="inorg11-graphs">
   {exercise.connectivityMaps.map(id=>{
    const [src,w,h,name,marks]=figures[id];
    return <figure key={id} className="inorg11-graph" data-structure={id}>
     <figcaption>{name}</figcaption>
     <img src={src} width={w} height={h} alt={`${name}. מרכזים מסומנים: ${marks.join(', ')}. מפת חיבור טקסטואלית מתחת לאיור.`}/>
    </figure>;
   })}
  </div>
  <RecitationBlocks blocks={exercise.recitationPrompt} Rich={Rich}/>
 </>;
}
