// One ordered study path per assessment: review a topic, answer its quiz, then
// move on to the next topic. The path page is the single entry for the
// assessment; its steps are ordinary topics, so the review/worked/quiz flow and
// saved progress are the same ones every lesson uses. The last step is the
// review topic that holds the mixed check for that assessment.
export const prepPaths=[
 {
  course:'84102',
  id:'quiz-2',
  label:'הכנה לבוחן 2',
  title:'בוחן 2 · כימיה אי־אורגנית',
  context:'כימיה אי־אורגנית',
  intro:'שלבים בסדר הלימוד. בכל שלב קוראים את ההסבר, פותרים את התרגילים הפתורים, ועונים על הבוחן של הנושא עם הסבר לכל תשובה. בסוף השלב עוברים לשלב הבא.',
  steps:['P13','P11','P14','P15','P16','P17'],
  final:{topic:'P18',label:'בוחן מסכם',intro:'שאלות מעורבות מכל השלבים, עם הסבר לכל תשובה.'},
  extras:[
   {href:'course/84102/quiz-prep',label:'מדריך ההסברים המלא'},
   {href:'course/84102/quiz-prep/recall',label:'דף חזרה ונוסחאות'},
   {href:'course/84102/exercises',label:'תרגילי הקורס'},
  ],
 },
];

// Review topics of an earlier assessment: they belong to that assessment, not to
// the lesson map. Kept reachable from the current path page.
export const legacyReviewTopics=[
 {course:'84102',topic:'P12',href:'course/84102/P12',label:'חזרה לבוחן 1'},
];

export const prepPathRoute=(course,id)=>'course/'+course+'/'+id;
export const prepPathHref=path=>'#'+prepPathRoute(path.course,path.id);
export const prepPathForCourse=courseId=>prepPaths.find(path=>path.course===courseId)||null;

export function parsePrepPathRoute(route){
 const parts=String(route).replace(/^[#/]+/,'').split('/');
 if(parts.length!==3)return null;
 const path=prepPaths.find(p=>p.course===parts[1]&&p.id===parts[2]);
 return path?{path,courseId:path.course,id:path.id}:null;
}

// Steps in study order, the final mixed check included, each with its 1-based place.
export function prepPathSteps(path){
 return [...path.steps.map((topic,index)=>({topic,index:index+1,final:false})),{topic:path.final.topic,index:path.steps.length+1,final:true}];
}

// Where a topic sits in its assessment path, and what comes next. Null for a
// topic that is not part of a path.
export function prepStepForTopic(courseId,topicId){
 const path=prepPathForCourse(courseId);
 if(!path)return null;
 const steps=prepPathSteps(path),at=steps.findIndex(step=>step.topic===topicId);
 if(at<0)return null;
 const step=steps[at];
 return {path,index:step.index,total:steps.length,final:step.final,prev:steps[at-1]||null,next:steps[at+1]||null};
}

// The next destination for a path step: the next step, else the path page.
export function prepNextOf(step){
 if(!step)return null;
 if(step.next)return {href:'course/'+step.path.course+'/'+step.next.topic,label:step.next.final?'לבוחן המסכם':'לשלב הבא'};
 return {href:prepPathRoute(step.path.course,step.path.id),label:'לסיכום ההכנה'};
}

// Review topics never appear in the lesson map: they are a summary of topics
// that are already there, and the map is the list of lessons.
export function isReviewTopic(courseId,topicId){
 const path=prepPathForCourse(courseId);
 if(path&&path.final.topic===topicId)return true;
 return legacyReviewTopics.some(entry=>entry.course===courseId&&entry.topic===topicId);
}

export function prepPathExtras(path){
 return [...path.extras,...legacyReviewTopics.filter(entry=>entry.course===path.course).map(({href,label})=>({href,label}))];
}

export function prepPathDocs(){
 return prepPaths.map(path=>({
  route:prepPathRoute(path.course,path.id),kind:'הכנה לבוחן',context:path.context,title:path.title,
  head:[path.label,'מסלול הכנה','בוחן'],body:[path.intro,path.final.intro],
 }));
}
