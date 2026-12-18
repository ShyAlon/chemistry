import React from 'react';
import {bidiElement} from './bidi-display.js';
import {SourceTooltip} from './SourceTooltip.jsx';
import {ScientificText} from './ScientificContent.js';
import {FORMULA_TIP_HOVER_MS} from './Formula.js';
import {FormulaExplanationBody} from './FormulaExplanationBody.jsx';
import {mathNotation} from './math-notation.js';
import {resolveConstants,symbolRows} from './symbols.js';
import {inlineFormulaMatches} from './inline-formula-terms.js';
import './inline-formula-terms.css';

function FormulaCard({source,formula}){
 const rows=symbolRows(formula.symbols).map(([symbol,meaning],i)=>[
  formula.supplements[i]?.label||symbol,[...meaning,...formula.supplements[i]?.runs??[]],
 ]);
 const title='מקרא סמלים: '+(formula.shortLabel||formula.label);
 return <><SourceTooltip variant="inline-formula" label={title} triggerLabel={`${source.replaceAll('_',' ')}. מקרא סמלים: ${formula.label}`} triggerText={<bdi dir="ltr">{mathNotation(source)}</bdi>} hoverMs={FORMULA_TIP_HOVER_MS} closeLabel="סגירת המקרא">
  <FormulaExplanationBody display={formula.display} rows={rows} note={formula.note}/>
 </SourceTooltip><span className="inline-formula-print">{' ('}{rows.map(([symbol,runs],i)=><React.Fragment key={symbol}>{i>0?' | ':''}<bdi dir="ltr">{mathNotation(symbol)}</bdi>{': '}<ScientificText runs={runs}/></React.Fragment>)}{')'}</span></>;
}

// Match the full paragraph before concept decoration can split it into prose
// segments. Never wrap a partial hit that would cross another decoration.
export function InlineFormulaText({text,Text}){
 const matches=inlineFormulaMatches(resolveConstants(text));
 if(!matches.length)return <Text text={text}/>;
 const plain=(value,key)=>bidiElement(React.Fragment,{key},value);
 const renderPlain=(value,offset)=>{
  let from=0;const out=[];
  for(const match of matches){
   const start=match.start-offset,end=match.end-offset;
   if(start<from||end>value.length||value.slice(start,end)!==match.source)continue;
   if(start>from)out.push(plain(value.slice(from,start),'text-'+from));
   out.push(<FormulaCard key={'formula-'+start} source={match.source} formula={match.formula}/>);
   from=end;
  }
  if(from<value.length)out.push(plain(value.slice(from),'text-'+from));
  return out;
 };
 return <Text text={text} renderPlain={renderPlain}/>;
}
