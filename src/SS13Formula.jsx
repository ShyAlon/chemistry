import {bidiElement} from './bidi-react.js';
import React from 'react';
import {Formula,SymbolList} from './Formula.js';
import {solidStateSymbolDefinitions} from './ss13-symbols.js';

export function SS13Formula({text,symbols}){
 const rows=symbols.map(id=>{
  const row=solidStateSymbolDefinitions[id];
  if(!row)throw new Error('Missing SS13 symbol '+id);
  return [row.sym,row.meaning];
 });
 return <div className="ss13-equation"><Formula text={text}/><details><summary>מקרא סמלים</summary><SymbolList rows={rows}/></details></div>;
}
