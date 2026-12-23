import guide from './solid-state-quiz2-data.json' with {type:'json'};
import {solidStateQuiz2Route,quiz2Sections} from './solid-state-quiz2-routes.js';
import symbols from './solid-state-quiz2-symbols.json' with {type:'json'};
export {guide};
export const quiz2FormulaContext=keys=>({kind:'equation',explanation:keys.map(key=>symbols[key].sym+' — '+symbols[key].meaning.join('')).join('\n')});
const blockText=blocks=>blocks.flatMap(b=>[b.text,...(b.table?.rows.flatMap(row=>row.map(String))||[])]);
// The site search uses these stable native routes, including individual questions.
export function solidStateQuiz2Docs(){
 const base=solidStateQuiz2Route,kind='הכנה לבוחן',context='מבוא לכימיה של מצב מוצק';
 return [
  {route:base,kind,context,title:guide.title,head:['בוחן 2','Quiz 2',...quiz2Sections.map(s=>s.title)],body:[guide.intro]},
  ...quiz2Sections.map(s=>({route:base+'/'+s.id,kind,context,title:'הכנה לבוחן 2: '+s.title,head:guide.theory[s.id].filter(b=>b.style==='Heading').map(b=>b.text),body:blockText(guide.theory[s.id])})),
  ...[['solutions',guide.questions],['practice',guide.practice]].flatMap(([tab,items])=>items.map(q=>({route:base+'/'+tab+'/'+q.id,kind,context,title:(tab==='solutions'?'בוחן 2 · שאלה ':'בוחן 2 · בדיקה עצמית ')+q.id+': '+q.title,head:[quiz2Sections.find(s=>s.id===q.section).title],body:[...blockText(q.prompt),...blockText(q.solution)]}))),
  {route:base+'/recall',kind,context,title:'בוחן 2: דף חזרה',head:['נוסחאות','בדיקות לפני ההגשה'],body:blockText(guide.recall)},
 ];
}
