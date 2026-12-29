import test from 'node:test';
import assert from 'node:assert/strict';
import catalogue from '#catalogue';
import {prepPaths,prepPathForCourse,prepPathRoute,parsePrepPathRoute,prepPathSteps,prepStepForTopic,prepNextOf,isReviewTopic,prepPathExtras,prepPathDocs,legacyReviewTopics} from '../src/prep-paths.js';
import {collectDocs} from '../src/search-documents.js';
import {parseInorganicPrepRoute,inorganicPrepRoute} from '../src/inorganic-quiz-prep-routes.js';
import {parseSolidStateQuiz2Route} from '../src/solid-state-quiz2-routes.js';
const course=id=>catalogue.courses.find(c=>c.id===id);
const topic=(id,topicId)=>course(id).topics.find(t=>t.id===topicId);

test('every assessment path names real topics, in one order, with a review topic at the end',()=>{
 assert.ok(prepPaths.length>0);
 const seen=new Set();
 for(const path of prepPaths){
  assert.ok(!seen.has(path.course+'/'+path.id),path.course+'/'+path.id);
  seen.add(path.course+'/'+path.id);
  assert.ok(path.label.length>2&&path.title.length>2&&path.intro.length>20,path.id);
  assert.equal(path.course,prepPathForCourse(path.course).course);
  const steps=prepPathSteps(path);
  assert.equal(new Set(steps.map(step=>step.topic)).size,steps.length,path.id+' repeats a topic');
  for(const step of steps){
   const t=topic(path.course,step.topic);
   assert.ok(t,path.id+' names a missing topic '+step.topic);
   assert.ok(t.content.quiz.length>0,step.topic+' has no quiz to answer');
  }
  assert.ok(steps.at(-1).final,'the last step is the mixed check');
  assert.equal(steps.at(-1).topic,path.final.topic);
  assert.ok(path.final.label.length>2&&path.final.intro.length>10);
  for(const extra of prepPathExtras(path))assert.ok(extra.href.length>3&&extra.label.length>2,extra.href);
 }
});

test('a step knows its place and hands off to the next one, the mixed check included',()=>{
 const path=prepPathForCourse('84102');
 const steps=prepPathSteps(path);
 const first=prepStepForTopic('84102',steps[0].topic);
 assert.equal(first.index,1);
 assert.equal(first.total,steps.length);
 assert.equal(first.prev,null);
 assert.equal(first.next.topic,steps[1].topic);
 assert.deepEqual(prepNextOf(first),{href:'course/84102/'+steps[1].topic,label:'לשלב הבא'});
 const beforeFinal=prepStepForTopic('84102',path.final.topic);
 assert.equal(beforeFinal.final,true);
 assert.equal(beforeFinal.next,null);
 assert.deepEqual(prepNextOf(beforeFinal),{href:'course/84102/quiz-2',label:'לסיכום ההכנה'});
 const lastRegular=prepStepForTopic('84102',path.steps.at(-1));
 assert.deepEqual(prepNextOf(lastRegular),{href:'course/84102/'+path.final.topic,label:'לבוחן המסכם'});
 assert.equal(prepStepForTopic('84102','P1'),null,'a topic outside the path has no step');
 assert.equal(prepStepForTopic('solid-state','SS5'),null);
 assert.equal(prepNextOf(null),null);
});

test('the path route parses on its own and does not claim another course route',()=>{
 assert.equal(parsePrepPathRoute('course/84102/quiz-2').path.id,'quiz-2');
 assert.equal(parsePrepPathRoute('#course/84102/quiz-2').path.id,'quiz-2');
 assert.equal(parsePrepPathRoute('/course/84102/quiz-2').path.id,'quiz-2');
 for(const bad of ['course/84102','course/84102/quiz-2/extra','course/84101/quiz-2','quiz-2','course/84102/quiz-1'])assert.equal(parsePrepPathRoute(bad),null,bad);
 assert.equal(parsePrepPathRoute('course/solid-state/quiz-2'),null,'solid state keeps its own route');
 assert.ok(parseSolidStateQuiz2Route('course/solid-state/quiz-2'));
 assert.equal(prepPathRoute('84102','quiz-2'),'course/84102/quiz-2');
});

test('review topics leave the lesson map and stay reachable from the path page',()=>{
 const path=prepPathForCourse('84102');
 assert.equal(isReviewTopic('84102',path.final.topic),true);
 assert.equal(isReviewTopic('84102','P12'),true);
 for(const step of path.steps)assert.equal(isReviewTopic('84102',step),false,step);
 assert.equal(isReviewTopic('solid-state','SS5'),false);
 const map=course('84102').topics.filter(t=>!isReviewTopic('84102',t.id));
 assert.equal(map.length,course('84102').topics.length-2);
 assert.ok(!map.some(t=>t.id===path.final.topic||t.id==='P12'));
 for(const entry of legacyReviewTopics){assert.ok(topic(entry.course,entry.topic),entry.topic);assert.ok(prepPathExtras(path).some(extra=>extra.href===entry.href),entry.label)}
});

test('the path page is searchable and the extended guide stays one link away',()=>{
 const routes=new Set(collectDocs(catalogue).map(doc=>doc.route));
 assert.ok(routes.has('course/84102/quiz-2'),'the path page is in the search index');
 assert.ok(routes.has(inorganicPrepRoute),'the guide is still indexed');
 assert.ok(prepPathDocs().every(doc=>doc.route.startsWith('course/')&&doc.title&&doc.body.length));
 const extras=prepPathExtras(prepPathForCourse('84102')).map(extra=>extra.href);
 assert.ok(extras.includes(inorganicPrepRoute),'the extended guide is linked from the path page');
 assert.ok(parseInorganicPrepRoute(inorganicPrepRoute));
});
