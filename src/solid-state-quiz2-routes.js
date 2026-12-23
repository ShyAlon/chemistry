export const solidStateQuiz2Route='course/solid-state/quiz-2';
export const quiz2PracticeCount=12;
export const quiz2Sections=[
 {id:'optics',title:'אור ופער האנרגיה',topics:['SS5','SS6'],questions:[1,2,3,4]},
 {id:'doping',title:'סימום, נושאים וטמפרטורה',topics:['SS7','SS8'],questions:[5,6,7,8,9]},
 {id:'planes',title:'מישורים ומדדי מילר',topics:['SS11'],questions:[10,11,12]},
 {id:'diffraction',title:'עקיפה, זיהוי סריג ורדיוס',topics:['SS10','SS12'],questions:[13,14,15,16,17,18,19]},
];
export function parseSolidStateQuiz2Route(route){
 const parts=String(route).replace(/^[#/]+/,'').split('/');
 if(parts.slice(0,3).join('/')!==solidStateQuiz2Route)return null;
 if(parts.length===3)return {tab:'theory',section:null};
 if(parts.length===4&&quiz2Sections.some(s=>s.id===parts[3]))return {tab:'theory',section:parts[3]};
 if(parts.length===4&&parts[3]==='recall')return {tab:'recall'};
 if(['solutions','practice'].includes(parts[3])&&parts.length<=5){
  const count=parts[3]==='solutions'?quiz2Sections.flatMap(s=>s.questions).length:quiz2PracticeCount;
  if(parts.length===4)return {tab:parts[3],question:null};
  if(/^[1-9]\d?$/.test(parts[4])&&Number(parts[4])<=count)return {tab:parts[3],question:Number(parts[4])};
 }
 return null;
}
export const quiz2Href=(path='')=>'#'+solidStateQuiz2Route+(path?'/'+path:'');
export const quiz2ForTopic=id=>quiz2Sections.find(s=>s.topics.includes(id));
