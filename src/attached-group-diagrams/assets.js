import ammonium from './ammonium-end.svg';
import sulfonate from './sulfonate-end.svg';
import {groupDiagramCatalogue} from './catalogue.js';

// Static SVG imports, like authored exercise figures. Vite packages the exact
// saved bytes with the app; React context scopes this set to its authored use.
const sources={'ammonium-end.svg':ammonium,'sulfonate-end.svg':sulfonate};
export const groupDiagramAssets=new Map(Object.entries(groupDiagramCatalogue).map(([formula,{file,alt}])=>[formula,{src:sources[file],alt}]));
