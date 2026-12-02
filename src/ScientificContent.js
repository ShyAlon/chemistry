import React from 'react';
import {mathNotation} from './math-notation.js';
import {bidiElement as displayElement} from './bidi-display.js';
import {bidiElement as rawElement} from './bidi-react.js';
// Optional, explicit authored runs. Source strings stay intact for searching,
// provenance, answers and storage. No HTML parsing or DOM rewriting.
export function ScientificText({runs,raw}){const bidiElement=raw?rawElement:displayElement;return React.createElement(React.Fragment,null,...runs.map((run,i)=>typeof run==='string'?bidiElement(React.Fragment,{key:i},run):run.keep?React.createElement('span',{key:i,className:'math-unit'},React.createElement(ScientificText,{runs:run.keep,raw})):React.createElement('bdi',{key:i,dir:run.dir||'ltr',className:'inline-math'},...mathNotation(run.math))));}
export function Definition({definition,raw}){return React.createElement('div',{className:'scientific-definition'},
 React.createElement('p',null,React.createElement(ScientificText,{runs:definition.intro,raw})),
 React.createElement('p',null,React.createElement(ScientificText,{runs:definition.range,raw})),
 React.createElement('dl',{className:'math-definitions'},...definition.mappings.map(([term,value])=>React.createElement('div',{key:term},React.createElement('dt',null,React.createElement('bdi',{dir:'ltr'},term)),React.createElement('dd',null,React.createElement('bdi',{dir:'ltr'},value))))));}
