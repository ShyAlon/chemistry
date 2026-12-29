import {bidiElement} from './bidi-display.js';
import React from 'react';
import {SourceTooltip} from './SourceTooltip.jsx';
import {paperRoute,papersForCourse} from './paper-discussions.js';
import {prepPathForCourse,prepPathRoute} from './prep-paths.js';

// Compact per-course shortcuts: one thin bar of chips, each with its
// explanation in a tap/hover tooltip instead of a stacked full-width panel.
export function CourseActions({course,glossaryCount}){
 // A course with an assessment path gets one entry for it; everything else on
 // this bar becomes a quiet secondary link, so there is one obvious way in.
 const path=prepPathForCourse(course.id);
 const items=[],secondary=[];
 const add=(...list)=>{for(const item of list)(path&&!item.primary?secondary:items).push(item)};
 if(path)add({href:prepPathRoute(path.course,path.id),label:path.label,title:path.title,body:path.intro,primary:true});
 if(course.id==='nano')add({href:'course/nano/batteries',label:'סוללות · יחידת רשות',title:'איך תא ליתיום־יון עובד?',body:'שלושה שיעורים קצרים על פריקה, טעינה וגרפיט. התחזיות לתרגול עצמי ואינן נשמרות.'});
 for(const p of papersForCourse(course.id)){
  const nano=course.id==='nano';
  add({href:paperRoute(p),paper:true,label:<>מדריך דיון · <bdi dir="ltr">{p.short}</bdi></>,
   title:p.title,
   body:nano?'מה הטענה, איזו ראיה תומכת בה, מה עדיין לא הוכח ואיך מסבירים את זה בקול. ניתוח איורים, חישובים ושאלות המשך לדיון.':p.subtitle,
   note:nano?'מסלולי קריאה נפרדים. מדריכי הדיון אינם משנים את ההתקדמות בנושאי הקורס.':null});
 }
 if(course.id==='nuclear')add({href:'course/nuclear/E10',label:'משימת הפוסטר',title:'משימת הפוסטר - רוב הציון בקורס הזה',body:'מדריך מלא לבניית פוסטר מדעי: בחירת נושא, מבנה אפשרי שנלמד מניתוח הדוגמה שצורפה, עומק מול רוחב, איורים ומספרים, וצ\'ק-ליסט לפני ההגשה.'});
 if(course.id==='84101')add(
  {href:'course/84101/practice',label:'שאלות ברמת בחינה',title:'שאלות ברמת בחינה',body:'16 שאלות רב־שלביות. גזים ממשיים קודם: תיקוני לחץ, חישוב פרמטרים לאחור, בויל ותגובה לפני דחיסה. וגם גבישים, פאזות, תמיסות ושאלות הבחינה הקיימות. מנסים סעיף ורק אז חושפים פתרון.'},
  {href:'course/84101/exercises',label:'תרגילי הקורס',title:'תרגילי הקורס',body:'כל תרגיל בית, בוחן ותרגול של הקורס, שאלה אחר שאלה, עם הפריט באתר שמכסה אותה. אפשר לפתוח תרגיל ולדעת בדיוק איפה לתרגל כל שאלה.'},
  {href:'course/84101/mock-exam',label:'בחינה לדוגמה',title:'בחינה לדוגמה במספרים משתנים',body:'5 שאלות רב־שלביות עם מספרים חדשים בכל פעם, שעון עצר עם השהיה, בדיקה אוטומטית בסובלנות 5% וסימון עצמי לסעיפי הסבר אחרי חשיפת תשובות מודל. מבחנים נשמרים שלושה חודשים.'});
 if(course.id==='general-chemistry-2')add({href:'course/general-chemistry-2/exercises',label:'תרגילי הקורס',title:'תרגילי הקורס',body:'כל תרגיל כיתה ותרגול של הקורס, שאלה אחר שאלה, עם הפריט באתר שמכסה אותה. אפשר לפתוח תרגיל ולדעת בדיוק איפה לתרגל כל שאלה.'});
 if(course.id==='solid-state')add({href:'course/solid-state/quiz-2',label:'הכנה לבוחן 2',title:'מאלקטרונים לפסגות עקיפה',body:'מדריך משולב: אור ופער אנרגיה, סימום ורמת פרמי, מישורי מילר ועקיפה. איורים מקוריים, 19 תרגילים מקוריים עם פתרונות ושאלות השוואה לבדיקה עצמית, עם קישורים לנושאי הקורס.'},{href:'course/solid-state/exercises',label:'תרגילי הקורס',title:'תרגילי הקורס',body:'כל תרגול ובוחן תרגול של הקורס, שאלה אחר שאלה, עם הפריט באתר שמכסה אותה. אפשר לפתוח תרגיל ולדעת בדיוק איפה לתרגל כל שאלה.'});
 if(course.id==='84102')add({href:'course/84102/exercises',label:'תרגילי הקורס',title:'תרגילי הקורס',body:'כל תרגיל בית של הקורס, שאלה אחר שאלה, עם הפריט באתר שמכסה אותה. אפשר לפתוח תרגיל ולדעת בדיוק איפה לתרגל כל שאלה.'},
  {href:'course/84102/quiz-prep',label:'מדריך ההסברים המלא',title:'מדריך הכנה משולב לאי־אורגנית',body:'רדיוס וזיקה, קישור ולואיס, גאומטריה וקוטביות, תורת קשר הערכיות מן הבסיס, קשרי σ/π/δ, MO והכלאה, אנתלפיה ואנטרופיה. הסברים, איורים, דוגמאות מודרכות ותרגול עם משוב וקישורים לחומר הקורס.'},
  {href:'course/84102/practice',label:'תרגול בוחן 1 (מבנה אטומי)',title:'תרגול בוחן 1',body:'8 תרגולים, 10 שאלות אמריקאיות בכל אחד, במבנה האטומי של בוחן 1. פתרונות והסברים אחרי הגשה.'});
if(glossaryCount>0)add({href:'course/'+course.id+'/glossary',label:'מילון המונחים',title:'מילון המונחים של הקורס',body:`${glossaryCount} מונחים מוגדרים, מקובצים לפי נושאי הקורס, עם סינון בעברית ובאנגלית. כל מונח מקשר לנושא שמלמד אותו.`});
 if(!items.length&&!secondary.length)return null;
 return <><nav className="action-bar" aria-label="קיצורי הקורס">{items.map(it=><span key={it.href} className={'action-item'+(it.paper?' paper-entry':'')}>
  <a className="action-chip" href={'#'+it.href}>{it.label} <span aria-hidden="true">←</span></a>
  <SourceTooltip label={it.title}><p>{it.body}</p>{it.note&&<p className="muted">{it.note}</p>}</SourceTooltip>
 </span>)}</nav>{secondary.length>0&&<ul className="action-secondary" aria-label="עוד בקורס">{secondary.map(it=><li key={it.href}><a href={'#'+it.href}>{it.label}</a></li>)}</ul>}</>
}
