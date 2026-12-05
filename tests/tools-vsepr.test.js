import test from 'node:test';
import assert from 'node:assert/strict';
import {vseprResult,isValid,cellFor,parseToolsRoute,filterTools,EXAMPLES,DEFAULT_INPUT} from '../src/tools/vsepr-logic.js';
import {GEOMETRY_ROWS} from '../src/geometry-table-data.js';

test('every geometry table cell is reachable and gives its own shape', () => {
 for(const row of GEOMETRY_ROWS)for(const c of row.cells){
  const x=c.bonds.length,e=c.lp;assert.ok(isValid(x,e),c.type);
  const r=vseprResult(x,e);assert.equal(r.shape,c.name);assert.equal(r.type,c.type);assert.equal(r.domains,x+e);assert.ok(r.angle,c.type+' has an angle line');
  assert.equal(r.steps.length,4);assert.equal(r.steps[0].line,`${x} + ${e} = ${x+e}`);
 }
});
test('impossible inputs are rejected', () => {
 assert.equal(cellFor(5,2),null);assert.equal(isValid(1,0),false);assert.equal(isValid(7,0),false);assert.equal(isValid(2,5),false);
 assert.equal(vseprResult(6,1),null);
});
test('known molecules', () => {
 const by=f=>EXAMPLES.find(x=>x.formula===f);
 assert.deepEqual([by('H₂O').x,by('H₂O').e],[2,2]);assert.equal(vseprResult(by('NH₃').x,by('NH₃').e).shape,'פירמידה משולשת');
 assert.equal(vseprResult(by('SF₄').x,by('SF₄').e).shape,'נדנדה');assert.equal(vseprResult(by('XeF₄').x,by('XeF₄').e).shape,'מישורית מרובעת');
 assert.equal(vseprResult(2,3).angle,'180°');assert.equal(vseprResult(4,0).angle,'109.5°');
});
test('route parsing and prefill', () => {
 assert.deepEqual(parseToolsRoute('/tools'),{tool:''});assert.deepEqual(parseToolsRoute('tools/vsepr/3-1'),{tool:'vsepr',x:3,e:1});
 assert.deepEqual(parseToolsRoute('/tools/vsepr/9-9'),{tool:'vsepr',...DEFAULT_INPUT});assert.equal(parseToolsRoute('/references/geometry'),null);
 assert.equal(parseToolsRoute('/tools/nope').invalid,true);
});
test('landing filter', () => {
 assert.equal(filterTools('').length,5);assert.equal(filterTools('vsepr').length,1);assert.equal(filterTools('  צורה ').length,1);assert.equal(filterTools('qqq').length,0);
});
test('angle wording is complete and the why line matches symmetry', () => {
 assert.match(vseprResult(4,1).angle,/180°/);assert.match(vseprResult(4,1).angle,/120°/);assert.match(vseprResult(4,1).angle,/90°/);
 assert.match(vseprResult(4,2).steps[3].why,/נשארות אידאליות/);assert.match(vseprResult(3,1).steps[3].why,/דוחס/);assert.match(vseprResult(4,0).steps[3].why,/אידאליות/);
 assert.doesNotMatch(vseprResult(4,2).steps[3].why,/דוחס/);
 assert.doesNotMatch(vseprResult(3,1).steps[3].why,/יותר זוגות/,'one lone pair does not talk about more lone pairs');
 assert.match(vseprResult(3,2).steps[3].why,/יותר זוגות/);
});
