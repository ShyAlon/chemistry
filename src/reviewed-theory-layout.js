// Presentation only. The complete, exact source text is reconstructed below
// so a source edit or a new route falls back to the normal prose renderer.
const recipes=new Map([
 ['general-chemistry-2/E9/E9-t30', [
  {type:'prose',text:"ΔG° הוא השינוי הסטנדרטי באנרגיית גיבס לתגובה, ביחס למצבי הייחוס של המשתתפים. "},
  {type:'activity-list',rows:[
   ["בגז אידאלי הפעילות היא P/P°, עם ", {math:"P° = 1 bar"}, ". "],
   ["בתמיסה אידאלית ודלילה אפשר לקרב את פעילות המומס ב־c/c°, עם ", {math:"c° = 1 M"}, ". "],
   ["פעילות פאזה טהורה במצב הייחוס היא אחת."],
  ]},
  {type:'equation',lead:" K חסר יחידות, ו־",formula:"ΔG° = −RT ln K",punctuation:": "},
  {type:'sign-cases',rows:[
   ["סימן שלילי פירושו ", {math:"K > 1"}, ", "],
   ["אפס נותן ", {math:"K = 1"}, ", "],
   ["וסימן חיובי נותן ", {math:"K < 1"}, "."],
  ]},
 ]],
 ['general-chemistry-2/E10/E10-t52', [
  {type:'equation',lead:"הפרש ההופכיים: ",formula:"U = 1/[A] − 1/a",punctuation:"\n"},
  {type:'equation',lead:"לוגריתם יחס הריכוזים: ",formula:"L = ln(c[A]/(a[C]))",punctuation:"\n"},
  {type:'equation',lead:"חוק הקצב המשולב: ",formula:"kt = U/d + L/d²",punctuation:""},
 ]],
 ['general-chemistry-2/E10/E10-t54', [
  {type:'equation',lead:"הפרש ההופכיים: ",formula:"U = 1/[A] − 1/a",punctuation:"\n"},
  {type:'equation',lead:"לוגריתם יחס הריכוזים: ",formula:"L = ln(b[A]/(a[B]))",punctuation:"\n"},
  {type:'equation',lead:"חוק הקצב המשולב: ",formula:"kt = U/D + L/D²",punctuation:""},
 ]],
]);
export const rowSource=row=>row.map(piece=>piece.math??piece).join('');
export const layoutSource=parts=>parts.map(p=>p.rows?p.rows.map(rowSource).join(''):p.type==='equation'?p.lead+p.formula+p.punctuation:p.text).join('');
export function reviewedTheoryLayout(course,topic,block){
 if(block.style!=='Normal'||block.runs||block.figure||block.table||block.definition||block.workedLink||block.symbols||(block.layout&&block.layout!=='prose'))return null;
 const recipe=recipes.get([course,topic,block.id].join('/'));
 return recipe&&layoutSource(recipe)===block.text?recipe:null;
}
