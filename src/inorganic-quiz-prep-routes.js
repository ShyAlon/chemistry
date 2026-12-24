export const inorganicPrepRoute='course/84102/quiz-prep';
export const inorganicPrepChapters=[
 {id:'radii',title:'רדיוס אטומי ויוני',topics:['P13'],prerequisites:['P8','P9'],sheets:['hw6']},
 {id:'affinity-ionic',title:'זיקה, אלקטרושליליות וקישור יוני',topics:['P11'],prerequisites:['P14'],sheets:['hw6','hw8']},
 {id:'lewis',title:'לואיס, מטען פורמלי ורזוננס',topics:['P14'],sheets:['hw8','hw9']},
 {id:'geometry',title:'VSEPR וצורה במרחב',topics:['P14','P15'],sheets:['hw9']},
 {id:'dipoles',title:'קוטביות ומומנט דיפול',topics:['P15'],sheets:['hw9']},
 {id:'valence-bond',title:'תורת קשר הערכיות: מתחילים מהבסיס',topics:['P17'],sheets:['rec11','hw11']},
 {id:'bond-types',title:'קשרי σ, π ו־δ: איך הם נוצרים?',topics:['P17','P15'],sheets:['rec11','hw11']},
 {id:'molecular-orbitals',title:'תורת MO, סדר קשר ומגנטיות',topics:['P15'],sheets:['hw10']},
 {id:'heteronuclear',title:'MO באטומים שונים: CO, NO ו־HF',topics:['P16','P17'],sheets:['hw10']},
 {id:'hybridization',title:'הכלאה, צימוד ומולקולות גדולות',topics:['P17'],sheets:['rec11','hw11']},
 {id:'enthalpy',title:'אנרגיות קשר, אנתלפיה וחוק הס',topics:[],prerequisites:['P14'],sheets:[]},
 {id:'entropy',title:'ספונטניות ואנטרופיה',topics:[],sheets:[]},
];
export const inorganicPrepHref=(part='')=>'#'+inorganicPrepRoute+(part?'/'+part:'');
export function parseInorganicPrepRoute(route){
 const parts=String(route).replace(/^[#/]+/,'').split('/');
 if(parts.slice(0,3).join('/')!==inorganicPrepRoute)return null;
 if(parts.length===3)return {tab:'map'};
 if(parts.length===4&&inorganicPrepChapters.some(c=>c.id===parts[3]))return {tab:'learn',chapter:parts[3]};
 if(parts.length===4&&['map','recall'].includes(parts[3]))return {tab:parts[3]};
 if(parts[3]==='practice'&&parts.length<=5){
  if(parts.length===4)return {tab:'practice',question:1};
  if(/^[1-9]\d?$/.test(parts[4])&&Number(parts[4])<=42)return {tab:'practice',question:Number(parts[4])};
 }
 if(parts[3]==='terms'&&(parts.length===4||parts.length===5&&/^[a-z][a-z0-9-]*$/.test(parts[4])))return {tab:'terms',slug:parts[4]||null};
 return null;
}
export const inorganicPrepForTopic=id=>inorganicPrepChapters.filter(c=>c.topics.includes(id));
