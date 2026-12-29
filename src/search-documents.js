import defaultCatalogue from '#catalogue';
import {papers,paperRoute} from './paper-discussions.js';
import {resolveConstants} from './constants.js';
import {sessions} from './practice-sessions.js';
import {pages as referencePages} from './reference-pages.js';
import {constants,courses as formulaCourses} from './reference-formulas.js';
import {exam84101} from './exam-84101.js';
import {glossaryDocs} from './glossary-data.js';
import {solidStateQuiz2Docs} from './solid-state-quiz2.js';
import {inorganicPrepDocs} from './inorganic-quiz-prep.js';
import {prepPathDocs} from './prep-paths.js';


function makeDoc({route,kind,context,title,head=[],body=[],titleBoost}){
 return {route,kind,context,title,head,body,...(titleBoost===undefined?{}:{titleBoost})};
}
export function collectDocs(catalogue=defaultCatalogue){
 const docs=[];
 for(const course of catalogue.courses){
  docs.push(makeDoc({
   route:'course/'+course.id,kind:'קורס',context:course.name,title:course.name,
   head:[course.englishName||''],
   body:[course.description||''],
  }));
  for(const topic of course.topics){
   const content=topic.content||{theory:[],worked:[],quiz:[]};
   docs.push(makeDoc({
    route:'course/'+course.id+'/'+topic.id,kind:'נושא',context:course.name,
    title:topic.name,
    head:[topic.id,topic.title||'',...(content.theory||[]).filter(p=>p.style==='Heading').map(p=>p.text||'')],
    body:[
     ...(content.theory||[]).filter(p=>p.style!=='Heading').map(p=>resolveConstants(p.text||'')),
     ...(content.worked||[]).flatMap(w=>[w.title||'',...(w.content||[])]),
     ...(content.quiz||[]).flatMap(q=>[q.prompt||'',...(q.options||[]),q.answer||'']),
    ],
   }));
  }
 }
 // One doc per glossary term: the term names are heading-weight fields and the
 // definition is the body, so a topic whose title matches still outranks a term,
 // while the term's stable deep link (course/<id>/glossary/<slug>) is the result
 // users can land on and share. Kind chip: מונח.
 const courseNames=Object.fromEntries(catalogue.courses.map(c=>[c.id,c.name]));
 for(const g of glossaryDocs()){
  docs.push(makeDoc({
   route:g.route,kind:g.kind,context:courseNames[g.course]||'קורס לא זמין',
   title:g.title,head:g.headings,body:[g.body],
   // Term names carry heading weight, not title weight: a topic whose title
   // matches the query still outranks the glossary term that names it.
   titleBoost:1,
  }));
 }
 for(const paper of papers){
  const nuclear=paper.courseId==='nuclear';
  docs.push(makeDoc({
   route:paperRoute(paper),kind:'מאמר',context:courseNames[paper.courseId],
   title:paper.title,
   head:[paper.short||'',paper.subtitle||'',paper.kind||'',...(paper.sections||[]).map(s=>s.title||''),...(paper.englishTitle?[paper.englishTitle]:[])],
   body:[
    paper.opener||'',
    ...(paper.sections||[]).flatMap(s=>s.paragraphs||[]),
    ...(paper.figures||[]).flatMap(f=>[f.title||'',f.caption||'']),
    ...(paper.examples||[]).flatMap(e=>[e.title||'',...(e.steps||[])]),
    ...(paper.oral||[]).map(q=>typeof q==='string'?q:(q.q||q.prompt||'')),
    ...(nuclear?paper.figures.flatMap(f=>[f.observe,f.claim,f.limit]):[]),
    ...(nuclear?paper.examples.flatMap(e=>[e.prompt,e.answer]):[]),
    ...(nuclear?paper.terms.flatMap(t=>[t.term,t.definition,...(t.aliases||[])]):[]),
   ],
  }));
 }
 docs.push(makeDoc({
  route:'course/84102/practice',kind:'תרגול',context:'כימיה אי-אורגנית',
  title:'תרגולים מעורבים לבוחן',
  head:sessions.map((s,i)=>'תרגול '+(i+1)),
  body:sessions.flatMap(s=>(s.questions||[]).flatMap(q=>[q.prompt||'',...(q.options||[]),q.explanation||''])),
 }));
 docs.push(makeDoc({
  route:'course/84101/practice',kind:'בחינה',context:'כימיה כללית א׳',
  title:'שאלות ברמת בחינה',
  head:exam84101.flatMap(p=>[p.id+' '+p.title,p.topics||'']),
  body:exam84101.flatMap(p=>[p.given||'',...p.parts.flatMap(part=>[part.question||'',...(part.solution||[])])]),
 }));
 for(const page of referencePages){
  const extra=[];
  if(page.id==='formulas'){
   extra.push(...constants.map(([label,formula,note])=>[label,formula,note||''].join(' ')));
   for(const fc of formulaCourses)for(const t of fc.topics)extra.push(t.title,...t.items.map(([label,formula,note])=>[label,formula,note||''].join(' ')));
  }
  docs.push(makeDoc({
   route:'references/'+page.id,kind:'מקרא',context:'מקראות',
   title:page.title,head:[],body:[page.desc,...extra],
  }));
 }
 for(const doc of solidStateQuiz2Docs())docs.push(makeDoc(doc));
 for(const doc of inorganicPrepDocs())docs.push(makeDoc(doc));
 for(const doc of prepPathDocs())docs.push(makeDoc(doc));
 return docs;
}
