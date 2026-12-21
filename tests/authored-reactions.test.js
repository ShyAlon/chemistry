import {test} from 'node:test';
import assert from 'node:assert/strict';
import {authoredReactionFor} from '../src/authored-reactions.js';
import {formulaPieces} from '../src/element-pills.js';
import e11 from '../src/content/general-chemistry-2/topics/E11.json' with {type:'json'};
const block=e11.content.theory.find(b=>b.id==='E11-t24'),course='general-chemistry-2',id='E11';
const plain=text=>formulaPieces(text).filter(piece=>typeof piece!=='string').map(piece=>piece.formula);
test('authored reactions reconstruct the exact existing chemical equation without putting coefficients inside pills',()=>{
 const recipe=authoredReactionFor(course,id,block);
 assert.equal(block.text.slice(recipe.start,recipe.end),'(2CO + 2NO → 2CO₂ + N₂).');
 assert.deepEqual(recipe.reactants,[['2','CO'],['2','NO']]);
 assert.deepEqual(recipe.products,[['2','CO₂'],['','N₂']]);
 assert.deepEqual(plain(recipe.anchor),['CO₂','N₂'],'the plain prose tokenizer is unchanged');
});
test('no explicit reaction decoration for another route, ambiguous recipe, or an edited equation',()=>{
 assert.equal(authoredReactionFor(course,'E10',block),null);
 const anchor='(2CO + 2NO → 2CO₂ + N₂).';
 for(const changed of [anchor+anchor,anchor.replace('2NO','NO'),anchor.replace('N₂','N₂.5')])assert.equal(authoredReactionFor(course,id,{...block,text:block.text.replace(anchor,changed)}),null);
 const nonReactions=['2CO → TBD','2CO + 2PV → CO₂','2mL + 2CO → N₂','2CO → CO₂.5','7 mL - 2CO → CO₂','2CO → CO₂ - 2PV','2CO → CO₂\u00a0+ 2PV','2CO → CO₂,5','¹³2CO → CO₂'];
 for(const text of nonReactions){assert.equal(authoredReactionFor(course,id,{...block,text}),null);assert.ok(!plain(text).includes('CO'),text);}
});
