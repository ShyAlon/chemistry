import {formulaPieces} from './element-pills.js';

// Only explicitly annotated teaching content uses this path. Plain prose,
// including anything that looks like an equation, uses the normal tokenizer.
const recipes=new Map([
 ['general-chemistry-2/E11/E11-t24',{
  anchor:'(2CO + 2NO → 2CO₂ + N₂).',
  punctuation:'.',
  arrow:' → ',
  reactants:[['2','CO'],['2','NO']],
  products:[['2','CO₂'],['','N₂']],
 }],
]);
const approvedArrows=new Set([' → ',' ⇌ ']);
function renderSide(terms){return terms.map(([coefficient,formula])=>coefficient+formula).join(' + ');}
export function authoredReactionFor(course,topic,block){
 if(!block||typeof block.text!=='string'||block.runs||block.figure||block.table||block.definition||block.workedLink||block.symbols||(block.layout&&block.layout!=='prose'))return null;
 const recipe=recipes.get([course,topic,block.id].join('/'));
 if(!recipe||!/^[.,;:]?$/u.test(recipe.punctuation)||!approvedArrows.has(recipe.arrow)||!recipe.reactants.length||!recipe.products.length)return null;
 for(const [coefficient,formula] of [...recipe.reactants,...recipe.products]){
  const [piece,...rest]=formulaPieces(formula);
  if(!/^(?:[1-9][0-9]?)?$/u.test(coefficient)||rest.length||piece?.formula!==formula)return null;
 }
 const exact='('+renderSide(recipe.reactants)+recipe.arrow+renderSide(recipe.products)+')'+recipe.punctuation;
 if(exact!==recipe.anchor)return null;
 const start=block.text.indexOf(exact);
 if(start<0||block.text.indexOf(exact,start+1)>=0)return null;
 return {...recipe,start,end:start+exact.length};
}
