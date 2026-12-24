import {bidiElement} from './bidi-display.js';
import React from 'react';
import {SourceTooltip} from './SourceTooltip.jsx';
import {paperRoute,papersForCourse} from './paper-discussions.js';

// Compact per-course shortcuts: one thin bar of chips, each with its
// explanation in a tap/hover tooltip instead of a stacked full-width panel.
export function CourseActions({course,glossaryCount}){
 const items=[];
 if(course.id==='nano')items.push({href:'course/nano/batteries',label:'סוללות · יחידת רשות',title:'איך תא ליתיום־יון עובד?',body:'שלושה שיעורים קצרים על פריקה, טעינה וגרפיט. התחזיות לתרגול עצמי ואינן נשמרות.'});
 for(const p of papersForCourse(course.id)){
  const nano=course.id==='nano';
  items.push({href:paperRoute(p),paper:true,label:<>מדריך דיון · <bdi dir="ltr">{p.short}</bdi></>,
   title:p.title,
   body:nano?'מה הטענה, איזו ראיה תומכת בה, מה עדיין לא הוכח ואיך מסבירים את זה בקול. ניתוח איורים, חישובים ושאלות המשך לדיון.':p.subtitle,
   note:nano?'מסלולי קריאה נפרדים. מדריכי הדיון אינם משנים את ההתקדמות בנושאי הקורס.':null});
 }
 if(course.id==='nuclear')items.push({href:'course/nuclear/E10',label:'משימת הפוסטר',title:'משימת הפוסטר - רוב הציון בקורס הזה',body:'מדריך מלא לבניית פוסטר מדעי: בחירת נושא, מבנה אפשרי שנלמד מניתוח הדוגמה שצורפה, עומק מול רוחב, איורים ומספרים, וצ\'ק-ליסט לפני ההגשה.'});
 if(course.id==='84101')items.push(
  {href:'course/84101/practice',label:'שאלות ברמת בחינה',title:'שאלות ברמת בחינה',body:'16 שאלות רב־שלביות. גזים ממשיים קודם: תיקוני לחץ, חישוב פרמטרים לאחור, בויל ותגובה לפני דחיסה. וגם גבישים, פאזות, תמיסות ושאלות הבחינה הקיימות. מנסים סעיף ורק אז חושפים פתרון.'},
  {href:'course/84101/exercises',label:'תרגילי הקורס',title:'תרגילי הקורס',body:'כל תרגיל בית, בוחן ותרגול של הקורס, שאלה אחר שאלה, עם הפריט באתר שמכסה אותה. אפשר לפתוח תרגיל ולדעת בדיוק איפה לתרגל כל שאלה.'},
  {href:'course/84101/mock-exam',label:'בחינה לדוגמה',title:'בחינה לדוגמה במספרים משתנים',body:'5 שאלות רב־שלביות עם מספרים חדשים בכל פעם, שעון עצר עם השהיה, בדיקה אוטומטית בסובלנות 5% וסימון עצמי לסעיפי הסבר אחרי חשיפת תשובות מודל. מבחנים נשמרים שלושה חודשים.'});
 if(course.id==='general-chemistry-2')items.push({href:'course/general-chemistry-2/exercises',label:'תרגילי הקורס',title:'תרגילי הקורס',body:'כל תרגיל כיתה ותרגול של הקורס, שאלה אחר שאלה, עם הפריט באתר שמכסה אותה. אפשר לפתוח תרגיל ולדעת בדיוק איפה לתרגל כל שאלה.'});
 if(course.id==='solid-state')items.push({href:'course/solid-state/quiz-2',label:'הכנה לבוחן 2',title:'מאלקטרונים לפסגות עקיפה',body:'מדריך משולב: אור ופער אנרגיה, סימום ורמת פרמי, מישורי מילר ועקיפה. איורים מקוריים, 19 תרגילים מקוריים עם פתרונות ושאלות השוואה לבדיקה עצמית, עם קישורים לנושאי הקורס.'},{href:'course/solid-state/exercises',label:'תרגילי הקורס',title:'תרגילי הקורס',body:'כל תרגול ובוחן תרגול של הקורס, שאלה אחר שאלה, עם הפריט באתר שמכסה אותה. אפשר לפתוח תרגיל ולדעת בדיוק איפה לתרגל כל שאלה.'});
 if(course.id==='84102')items.push({href:'course/84102/quiz-prep',label:'הכנה לבוחן 2 · כימיה אי־אורגנית',title:'מדריך הכנה משולב לאי־אורגנית',body:'רדיוס וזיקה, קישור ולואיס, גאומטריה וקוטביות, תורת קשר הערכיות מן הבסיס, קשרי σ/π/δ, MO והכלאה, אנתלפיה ואנטרופיה. הסברים, איורים, דוגמאות מודרכות ותרגול עם משוב וקישורים לחומר הקורס.'},{href:'course/84102/exercises',label:'תרגילי הקורס',title:'תרגילי הקורס',body:'כל תרגיל בית של הקורס, שאלה אחר שאלה, עם הפריט באתר שמכסה אותה. אפשר לפתוח תרגיל ולדעת בדיוק איפה לתרגל כל שאלה.'},
  {href:'course/84102/practice',label:'תרגולים מעורבים לבוחן',title:'תרגולים מעורבים לבוחן',body:'8 תרגולים חדשים, 10 שאלות אמריקאיות בכל אחד. פתרונות והסברים אחרי הגשה.'});
 if(glossaryCount>0)items.push({href:'course/'+course.id+'/glossary',label:'מילון המונחים',title:'מילון המונחים של הקורס',body:`${glossaryCount} מונחים מוגדרים, מקובצים לפי נושאי הקורס, עם סינון בעברית ובאנגלית. כל מונח מקשר לנושא שמלמד אותו.`});
 if(!items.length)return null;
 return <nav className="action-bar" aria-label="קיצורי הקורס">{items.map(it=><span key={it.href} className={'action-item'+(it.paper?' paper-entry':'')}>
  <a className="action-chip" href={'#'+it.href}>{it.label} <span aria-hidden="true">←</span></a>
  <SourceTooltip label={it.title}><p>{it.body}</p>{it.note&&<p className="muted">{it.note}</p>}</SourceTooltip>
 </span>)}</nav>
}
