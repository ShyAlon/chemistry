import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {courseOptions,GENERAL_COURSE} from '../src/study-day/courses.js';
const catalogue=JSON.parse(fs.readFileSync(new URL('../src/content/courses.json',import.meta.url),'utf8'));
const list=Array.isArray(catalogue)?catalogue:catalogue.courses;
test('the task form lists every site course, then the general bucket',()=>{
 const o=courseOptions(list);
 assert.deepEqual(o.map(x=>x[0]),[...list.map(c=>c.id),'general']);
 for(const id of ['84102','84101','nano','nuclear','solid-state','general-chemistry-2'])assert.ok(o.some(x=>x[0]===id),id);
 assert.equal(o.at(-1)[1],GENERAL_COURSE.name);
});
test('names come from the catalogue, duplicates and bad rows are dropped',()=>{
 const n=courseOptions([{id:'a',name:'א'},{id:'a',name:'ב'},{id:'',name:'x'},null,{id:'general',name:'x'},{id:'b'}]);
 assert.deepEqual(n,[['a','א'],['b','קורס ללא שם'],['general','כללי']]);
 assert.deepEqual(courseOptions(undefined),[['general','כללי']]);
});
test('every course id fits the stored task rule of at most 20 characters',()=>{
 for(const [id] of courseOptions(list))assert.ok(id.length<=20,id);
 const rules=fs.readFileSync(new URL('../operations/firestore/progress.rules',import.meta.url),'utf8');
 assert.ok(rules.includes('d.course.size()<=20'));
});
