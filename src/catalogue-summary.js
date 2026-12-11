// Navigation and progress validation need question IDs/types, not lesson bodies.
// Keep the full catalogue contract authoritative; derive this view from it.
export function summarizeCatalogue(catalogue){
 return {courses:catalogue.courses.map(course=>({...course,topics:course.topics.map(({content,...topic})=>({
  ...topic,content:{theory:[],worked:[],quiz:content.quiz.map(({id,type})=>({id,type}))}
 }))}))};
}
