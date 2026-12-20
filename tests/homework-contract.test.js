import {test} from 'node:test';
import assert from 'node:assert/strict';
import {homeworkHref,homeworkRoute,linkedTopics,parseHomework} from '../src/homework/contract.js';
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

test('question lesson links and bounded shared orbital ranks remain safe and optional',()=>{
 const p=fixture();p.topics=['E1'];const q=p.questions[0];q.topics=['E1','E2'];q.steps[0].diagram={title:'Shared ordinal axis',columns:[{label:'AO',levels:[{label:'2p',orbitals:[1],row:2}]},{label:'MO',levels:[{label:'π',orbitals:[2],row:1},{label:'σ',orbitals:[0],row:3}]}]};
 assert.deepEqual(parse(p),p);assert.deepEqual(linkedTopics(p),['E1','E2']);
 for(const row of [2.5,25,1,undefined]){const bad=structuredClone(p);bad.questions[0].steps[0].diagram.columns[1].levels[1].row=row;assert.throws(()=>parse(bad),/packet-questions/);}
 const bad=structuredClone(p);bad.questions[0].topics=['../../public'];assert.throws(()=>parse(bad),/packet-questions/);
});

test('private study sources accept only text and explicit credential-free HTTPS links',()=>{
 const p=fixture();p.sources=[{label:'Lesson'},{label:'External reference',url:'https://example.org'}];assert.deepEqual(parse(p),p);
 for(const url of ['javascript:alert(1)','file:///etc/passwd','http://example.org','https://user:pass@example.org'])assert.throws(()=>parse({...p,sources:[{url,label:'Bad'}]}),/packet-sources/);
});
