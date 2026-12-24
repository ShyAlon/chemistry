import guide from './inorganic-quiz-prep-data.json' with {type:'json'};
import {inorganicPrepRoute,inorganicPrepChapters} from './inorganic-quiz-prep-routes.js';
export {guide};
// Fixed internuclear z axis: idealized symmetry, not a prediction of net stability.
export const overlapCases=guide.overlapLab.cases;
export const prepFormulaContext=block=>({kind:'equation',explanation:block.explanation});
const textOf=blocks=>blocks.flatMap(b=>[b.text,...(b.table?.rows.flatMap(row=>row.map(String))||[])]);
export function inorganicPrepDocs(){
 const base=inorganicPrepRoute,kind='הכנה לבוחן',context='כימיה אי־אורגנית';
 return [
  {route:base,kind,context,title:guide.title,head:['הכנה לבוחן באי אורגנית','Inorganic quiz preparation','רדיוס אטומי ועד תרמודינמיקה'],body:[guide.intro,guide.scope]},
  ...inorganicPrepChapters.map(c=>({route:base+'/'+c.id,kind,context,title:'הכנה לבוחן: '+c.title,head:[...guide.chapters[c.id].blocks.filter(b=>b.style==='Heading').map(b=>b.text),...(c.id==='bond-types'?['סיגמא פאי דלתא','sigma pi delta','σ π δ']:[])],body:[guide.chapters[c.id].motivation,...textOf(guide.chapters[c.id].blocks),...guide.chapters[c.id].examples.flatMap(e=>[e.title,e.prompt,...textOf(e.solution)])]})),
  ...guide.questions.map(q=>({route:base+'/practice/'+q.id,kind,context,title:'הכנה לבוחן · שאלה '+q.id+': '+q.title,head:[inorganicPrepChapters.find(c=>c.id===q.chapter).title],body:[q.prompt]})),
  ...guide.terms.map(t=>({route:base+'/terms/'+t.slug,kind:'מונח',context,title:t.he+(t.en?' ('+t.en+')':''),head:[t.he,t.en,...(t.aliases||[])],body:[t.def],titleBoost:1})),
  {route:base+'/map',kind,context,title:'מפת הכנה לבוחן באי־אורגנית',head:['חומרי לימוד','תרגילים','סדר למידה'],body:inorganicPrepChapters.map(c=>c.title)},
  {route:base+'/recall',kind,context,title:'דף חזרה לבוחן באי־אורגנית',head:['נוסחאות','רשימת בדיקה'],body:textOf(guide.recall)},
 ];
}
export const chapterSourceLinks={
 'valence-bond':['תורת קשר הערכיות · OpenStax','https://openstax.org/books/chemistry-2e/pages/8-1-valence-bond-theory'],
 radii:['מגמות מחזוריות וזיקה · OpenStax','https://openstax.org/books/chemistry-2e/pages/6-5-periodic-variations-in-element-properties'],
 'affinity-ionic':['קישור יוני וקוולנטי · OpenStax','https://openstax.org/books/chemistry-2e/pages/7-2-covalent-bonding'],
 lewis:['לואיס · OpenStax','https://openstax.org/books/chemistry-2e/pages/7-3-lewis-symbols-and-structures'],
 geometry:['צורה וקוטביות · OpenStax','https://openstax.org/books/chemistry-2e/pages/7-6-molecular-structure-and-polarity'],
 dipoles:['צורה וקוטביות · OpenStax','https://openstax.org/books/chemistry-2e/pages/7-6-molecular-structure-and-polarity'],
 'bond-types':['סימטריית σ, π ו־δ · UC Davis / LibreTexts','https://chem.libretexts.org/Courses/University_of_California_Davis/Chem_124A%3A_Fundamentals_of_Inorganic_Chemistry/05%3A_Molecular_Orbitals/5.01%3A_Formation_of_Molecular_Orbitals_from_Atomic_Orbitals/5.1.03%3A_Molecular_orbitals_from_d_orbitals'],
 'molecular-orbitals':['תורת MO · OpenStax','https://openstax.org/books/chemistry-2e/pages/8-4-molecular-orbital-theory'],
 heteronuclear:['תורת MO · OpenStax','https://openstax.org/books/chemistry-2e/pages/8-4-molecular-orbital-theory'],
 hybridization:['אורביטלים היברידיים · OpenStax','https://openstax.org/books/chemistry-2e/pages/8-2-hybrid-atomic-orbitals'],
 enthalpy:['אנתלפיה וחוק הס · OpenStax','https://openstax.org/books/chemistry-2e/pages/5-3-enthalpy'],
 entropy:['החוק השני והשלישי · OpenStax','https://openstax.org/books/chemistry-2e/pages/16-3-the-second-and-third-laws-of-thermodynamics'],
};
