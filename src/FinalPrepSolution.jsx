import React from 'react';
import {bidiElement} from './bidi-display.js';
import {exerciseFormulaContext} from './formula-metadata.js';
import {LongFormulaProse} from './LongFormulaProse.jsx';
import {Formula} from './Formula.js';
// Keep authored math blocks; only the revealed prose uses the shared long-row rule.
const Plain=({text})=><>{text}</>;
export function FinalPrepSolution({blocks,contextId,Prose}){return <>{blocks.map((b,i)=>b.math?<Formula key={i} text={b.math} context={b.formulaContext||exerciseFormulaContext(contextId)}/>:<p key={i}><LongFormulaProse text={b.text} Text={Prose??Plain}/></p>)}</>}
