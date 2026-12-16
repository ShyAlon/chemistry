import test from 'node:test';
import assert from 'node:assert/strict';
import {filterTopicSections} from '../src/topic-sidebar-sections.js';

const groups=[{tab:'theory',label:'T',rows:[{id:'a',label:'Atomic Orbitals'},{id:'b',label:'מסלולים אטומיים'},{id:'c',label:'Bonding'}]},{tab:'quiz',label:'Q',rows:[{id:'d',label:'Quiz'}]}];
test('empty query keeps everything and numbers rows',()=>{
 const out=filterTopicSections(groups,'  ');
 assert.equal(out.length,2);assert.deepEqual(out[0].rows.map(r=>r.number),[1,2,3]);
});
test('matches every word, ignoring case, and drops empty groups',()=>{
 const out=filterTopicSections(groups,'orbitals ATOMIC');
 assert.deepEqual(out.map(g=>g.rows.map(r=>r.id)),[['a']]);
});
test('keeps original numbers and handles Hebrew and no matches',()=>{
 assert.equal(filterTopicSections(groups,'אטומיים')[0].rows[0].number,2);
 assert.deepEqual(filterTopicSections(groups,'xyz'),[]);
});
