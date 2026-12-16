export const theoryAnchor = index => `topic-theory-${index+1}`;

export function topicSections(topic, hasFormulas){
 const theory=(topic.theory||[]).flatMap((block,index)=>block.style?.startsWith('Heading')&&block.text?.trim()?[{id:theoryAnchor(index),label:block.text}]:[]);
 if(topic.theory?.length&&theory[0]?.id!==theoryAnchor(0))theory.unshift({id:'topic-theory-start',label:'תחילת התיאוריה'});
 const worked=(topic.worked||[]).map((item,index)=>({id:`worked-${index+1}`,label:item.title?.trim()||`תרגיל ${index+1}`}));
 return [
  {tab:'theory',label:'תיאוריה',rows:theory},
  {tab:'worked',label:'תרגילים פתורים',rows:worked},
  {tab:'quiz',label:'בוחן עצמי',rows:topic.quiz?.length?[{id:'topic-quiz-start',label:'מעבר לבוחן'}]:[]},
  {tab:'formulas',label:'נוסחאות',rows:hasFormulas?[{id:'topic-formulas-start',label:'נוסחאות הנושא'}]:[]},
 ].filter(group=>group.rows.length);
}

const fold=text=>String(text||'').normalize('NFKC').toLowerCase().replace(/[\u0591-\u05c7]/g,'').replace(/\s+/g,' ').trim();
export function filterTopicSections(groups, query){
 const words=fold(query).split(' ').filter(Boolean);
 if(!words.length)return groups.map(group=>({...group,rows:group.rows.map((row,index)=>({...row,number:index+1}))}));
 return groups.map(group=>({...group,rows:group.rows.map((row,index)=>({...row,number:index+1})).filter(row=>{const label=fold(row.label);return words.every(word=>label.includes(word));})})).filter(group=>group.rows.length);
}
