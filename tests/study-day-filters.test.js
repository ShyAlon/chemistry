import test from 'node:test';
import assert from 'node:assert/strict';
import {taskType,filterTasks,STARTER_TASKS} from '../src/study-day/model.js';

const L=STARTER_TASKS.map((t,i)=>({...t,id:'t'+i}));
test('task types are derived from titles',()=>{
 assert.equal(taskType({title:'P15 - שאלות תרגול'}),'תרגילים');
 assert.equal(taskType({title:'סט תרגול 2 למבחן החוזר'}),'תרגילים');
 assert.equal(taskType({title:'מבחן לדוגמה בתנאי זמן'}),'הכנה למבחן');
 assert.equal(taskType({title:'חזרת נוסחאות - דף העיון'}),'חזרה');
 assert.equal(taskType({title:'P16 - קריאה ראשונה'}),'לימוד');
 assert.equal(taskType({title:'מפגש קבוצה - להכין שאלות'}),'תרגילים');
 assert.equal(taskType({title:'משהו אחר'}),'אחר');
});
test('filters combine and search ignores case and padding',()=>{
 assert.equal(filterTasks(L,{}).length,L.length);
 assert.ok(filterTasks(L,{course:'84101'}).every(t=>t.course==='84101'));
 assert.ok(filterTasks(L,{type:'תרגילים'}).every(t=>taskType(t)==='תרגילים'));
 assert.equal(filterTasks(L,{q:'  p16 '}).length,2);
 assert.equal(filterTasks(L,{q:'p16',course:'84101'}).length,0);
});
