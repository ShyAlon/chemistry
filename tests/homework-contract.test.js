import {test} from 'node:test';
import assert from 'node:assert/strict';
import {homeworkHref,homeworkRoute,parseHomework} from '../src/homework/contract.js';
const course='general-chemistry-2';
const fixture=()=>({version:1,id:'local-one',course,title:'Synthetic metadata',provider:'manual',questions:[{id:'q-1',title:'Synthetic',prompt:'Local test string',steps:[{label:'Step',text:'Placeholder',math:'x = 1'}],answer:'Placeholder',check:'Placeholder',uncertainties:[]}]});
const parse=o=>parseHomework(JSON.stringify(o),course);
test('private homework routes differ by course and only allow bounded URL-safe ids',()=>{
 assert.deepEqual(homeworkRoute(homeworkHref(course,'local-one').slice(1)),{course,id:'local-one'});
 assert.deepEqual(homeworkRoute('/course/84102/homework'),{course:'84102',id:null});
 for(const route of ['course/84102/homework/../','course/84102/homework/foo/bar','course/84102/homework/%2f','course/84102/exercises','course/84102/homework/'+ 'a'.repeat(61)])assert.equal(homeworkRoute(route),null,route);
});
test('only strict, bounded, same-course review packets pass; no HTML is interpreted here',()=>{
 const p=fixture();assert.deepEqual(parse(p),p);
 for(const bad of [{...p,course:'84102'},{...p,credential:'local'},{...p,provider:'untrusted'},{...p,questions:[p.questions[0],p.questions[0]]}])assert.throws(()=>parse(bad));
 for(const q of [{...p.questions[0],steps:[]},{...p.questions[0],check:''},{...p.questions[0],answer:'a'.repeat(1801)},{...p.questions[0],uncertainties:['bad\u0000value']}])assert.throws(()=>parse({...p,questions:[q]}));
 assert.throws(()=>parseHomework('א'.repeat(80001),course),/packet-size/);
});

test('approved topic IDs and orbital diagram bounds validate before display',()=>{
 const p=fixture(),q=p.questions[0],s=q.steps[0];
 const d={title:'Orbital diagram',columns:[{label:'AO',levels:[{label:'1s',orbitals:[1]}]},{label:'MO',levels:[{label:'σ',orbitals:[2,0]}]}]};
 const add=diagram=>({...p,topics:['E1','E2'],questions:[{...q,steps:[{...s,diagram}]}]});
 assert.deepEqual(parse(add(d)),add(d));
 for(const topics of [['E1','E1'],['not-a-topic'],['E1',null]])assert.throws(()=>parse({...p,topics}),/packet-topics/);
 for(const diagram of [{...d,markup:'<svg/>'},{...d,columns:[]},{...d,columns:[...d.columns,...d.columns]},{...d,columns:[{label:'MO',levels:[{label:'σ',orbitals:[3]}]}]}])assert.throws(()=>parse(add(diagram)),/packet-questions/);
});
