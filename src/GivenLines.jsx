import './given-lines.css';
import React from 'react';
import {bidiElement} from './bidi-display.js';
import {ScientificText} from './scientific-text.js';
import {splitGivenLines,givenLineDir} from './given-lines.js';
// One statement per line, so a phone never wraps one statement's numbers into
// the next. Value-led lines run left to right, Hebrew-led lines run right to left.
export function GivenLines({text}){
 return <div className="given-lines">{splitGivenLines(text).map((line,i)=>{
  const dir=givenLineDir(line);
  return <p key={i} dir={dir} className={'given-line'+(dir==='ltr'?' given-line-ltr':'')}><ScientificText runs={[line]}/></p>;
 })}</div>;
}
