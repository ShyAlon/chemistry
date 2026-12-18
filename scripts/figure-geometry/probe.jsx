// Renders every registered figure so the geometry guard can measure real SVG
// layout. Not part of the app bundle; built only by scripts/test-figures.mjs.
import React from 'react';
import {createRoot} from 'react-dom/client';
import {figures} from '../../src/figures.jsx';
import {inorgVisualFigures} from '../../src/figures-84102-visual.jsx';
import {gc1VisualFigures} from '../../src/figures-gc1-visual.jsx';
import {nanoConceptFigures} from '../../src/figures-nano-concepts.jsx';
import {nanoVisualFigures} from '../../src/figures-nano-visual.jsx';
import {nanoPvMaterialsFigures} from '../../src/figures-nano-pv-materials.jsx';
import {nanoPvFigures} from '../../src/figures-nano-pv.jsx';
import {ss6VisualFigures} from '../../src/figures-ss6-visual.jsx';
import {gc2E1bFigures} from '../../src/figures-gc2-visual-e1b.jsx';
import {gc2E2bFigures} from '../../src/figures-gc2-visual-e2b.jsx';
import {gc2E3bFigures} from '../../src/figures-gc2-visual-e3b.jsx';
import {gc2E4bFigures} from '../../src/figures-gc2-visual-e4b.jsx';
import {gc2E5bFigures} from '../../src/figures-gc2-visual-e5b.jsx';
import {gc2E6bFigures} from '../../src/figures-gc2-visual-e6b.jsx';
import {gc2E7bFigures} from '../../src/figures-gc2-visual-e7b.jsx';
import {gc2E8bFigures} from '../../src/figures-gc2-visual-e8b.jsx';
import {gc2E9bFigures} from '../../src/figures-gc2-visual-e9b.jsx';
import {gc2E11bFigures} from '../../src/figures-gc2-visual-e11b.jsx';
import {gc2E12bFigures} from '../../src/figures-gc2-visual-e12b.jsx';
import {gc2E13bFigures} from '../../src/figures-gc2-visual-e13b.jsx';
import {gc2E9Figures} from '../../src/figures-gc2-visual-e9.jsx';
import {gc2E10Figures} from '../../src/figures-gc2-visual-e10.jsx';
import {gc2E11Figures} from '../../src/figures-gc2-visual-e11.jsx';
import {gc2E12Figures} from '../../src/figures-gc2-visual-e12.jsx';
import {gc2E13Figures} from '../../src/figures-gc2-visual-e13.jsx';
// GC2 visual figures are probed under a gc2v: prefix; they are checked for text outside the viewBox only.
const visual=Object.fromEntries(Object.entries({...gc2E1bFigures,...gc2E2bFigures,...gc2E3bFigures,...gc2E4bFigures,...gc2E5bFigures,...gc2E6bFigures,...gc2E7bFigures,...gc2E8bFigures,...gc2E9bFigures,...gc2E11bFigures,...gc2E12bFigures,...gc2E13bFigures,...gc2E9Figures,...gc2E10Figures,...gc2E11Figures,...gc2E12Figures,...gc2E13Figures}).map(([k,v])=>['gc2v:'+k,v]));
const inorg=Object.fromEntries(Object.entries(inorgVisualFigures).map(([k,v])=>['inorgv:'+k,v]));
const gc1v=Object.fromEntries(Object.entries(gc1VisualFigures).map(([k,v])=>['gc1v:'+k,v]));
const nanov=Object.fromEntries(Object.entries({...nanoVisualFigures,...nanoPvFigures,...nanoPvMaterialsFigures,...nanoConceptFigures}).map(([k,v])=>['nanov:'+k,v]));
const ss6v=Object.fromEntries(Object.entries(ss6VisualFigures).map(([k,v])=>['ss6v:'+k,v]));
const all={...figures,...visual,...inorg,...gc1v,...nanov,...ss6v};
window.__figureIds=Object.keys(all);
const root=createRoot(document.getElementById('root'));
root.render(<div>{Object.entries(all).map(([id,F])=><section key={id} data-fig={id}><F accent="#71e4f4"/></section>)}</div>);
