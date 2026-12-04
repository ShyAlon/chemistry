#!/usr/bin/env node
// Builds src/course-exercises-84101.json: for every course exercise sheet, exam and recitation of the
// general-chemistry-1 course, which app item covers each question. It reads only the coverage maps
// (supportingSources), adds no questions and no numbers.
//   node scripts/build-course-exercises.mjs          writes the file
//   node scripts/build-course-exercises.mjs --check  fails when the file is stale
import fs from 'node:fs';import path from 'node:path';import {fileURLToPath} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const COURSE='84101';
// Display order and Hebrew titles, keyed by the source file name in the coverage maps.
export const SHEETS=[
 ['תרגיל חזרה- חומר תחילת הקורס.doc','review','תרגיל חזרה: חומר תחילת הקורס'],
 ['תרגיל 2.docx','ex2','תרגיל 2'],
 ['כימיה כללית תרגול 2 -בת-אל .pdf','rec2','תרגול 2'],
 ['תרגול 3 - אטומים,מולקולות וסטויכומטריה בת-אל-b.pdf','rec3','תרגול 3'],
 ['תרגיל בית 3.pdf','hw3','תרגיל בית 3'],
 ['תרגול 4- גורם מגביל ותמיסות בת-אל.pdf','rec4','תרגול 4'],
 ['תרגיל_בית_4.pdf','hw4','תרגיל בית 4'],
 ['פתרונות_תרגיל_בית_4_מאוחד_מתוקן.pdf','hw4s','פתרונות תרגיל בית 4 (מתוקן)'],
 ['תרגיל בית 5 א.pdf','hw5','תרגיל בית 5 א'],
 ['תרגול 6 א׳ כוחות בין מולקולרים ותכונות קוליגטיביו.pdf','rec6','תרגול 6 א'],
 ['תרגיל בית 6 א+ב.pdf','hw6','תרגיל בית 6 א+ב'],
 ['בוחן אמצע כימיה כללית תשפז.pdf','mid','בוחן אמצע'],
 ['שאלות לדוגמא כימיה כללית תשפז.pdf','sample','שאלות לדוגמה'],
 ['שאלות נוספות תרגול לבחינה כימהי כללית א תשפז.pdf','extra','שאלות נוספות לתרגול לבחינה'],
 ['שאלות דוגמאות בחינה סופית  כימהי כללית תשפז.pdf','final','שאלות לדוגמה לבחינה סופית'],
];
// Hebrew reason shown for a question that no lesson item carries (own wording of the coverage-map reason).
export const REASONS={
 'mid|Q2':'שאלה רב־נושאית (סטויכיומטריה וגזים). השלבים שבה, המרת טמפרטורה לקלווין והמרות יחידות לחץ, נלמדים בנושאים שלהם. השאלה עצמה אינה פריט נפרד.',
 'mid|Q1':'הסעיף שייך לנושא אחר, והמשוואה בו אינה מאוזנת. הוא אינו פריט נפרד כאן.',
 'hw6|Q4':'נתוני השאלה אינם עקביים (הם גוררים נקודת רתיחה נורמלית של כ־29.7− מעלות), ולכן לא נבנה ממנה פריט.',
 'hw6|Q22':'השיטה נלמדת (תערובת אידיאלית: שברי מול, לחצים חלקיים והרכב האדים). אין פריט ייעודי עם נתוני התרגיל.',
 'hw6|Q12':'השיטה נלמדת (השוואת נקודות רתיחה של תמיסות). אין פריט ייעודי עם נתוני התרגיל.',
 'final|Q13ה':'השיטה נלמדת (לחץ כולל והרכב אדים של תערובת). אין פריט ייעודי עם נתוני התרגיל.',
 'final|Q11ב':'השיטה נלמדת (השוואת נקודות רתיחה של תמיסות). אין פריט ייעודי עם נתוני התרגיל.',
 'final|Q3ג':'הנוסחה נלמדת (עליית נקודת הרתיחה עם i=2). לא נבנה פריט מהנתונים: תמיסה של 50% משקלי רחוקה ממודל התמיסה המדוללת וחורגת ממסיסות NaCl במים.',
};
const STRENGTH={'data-and-method':2,'method-only':1,'not-covered':0};
export function refLabel(ref){
 const m=/^Q(\d+)(?:([א-ת]+)(?:-([א-ת]+))?)?$/u.exec(ref);if(!m)return null;
 return 'שאלה '+m[1]+(m[3]?` סעיפים ${m[2]}-${m[3]}`:m[2]?` סעיף ${m[2]}`:'');
}
function parseTarget(topic,t){
 const m=/^(?:([A-Za-z0-9_-]+)\/)?(theory|worked|quiz):(.+)$/.exec(t);
 return {topic:m[1]||topic,kind:m[2],id:m[3]};
}
const linkKey=l=>l.topic+'/'+l.kind+'/'+l.id;
export function build(){
 const bySheet=new Map(SHEETS.map(s=>[s[0],new Map()]));
 const topicsOrder=[];
 const dir=path.join(root,'ingest',COURSE,'coverage');
 for(const f of fs.readdirSync(dir).sort()){
  const cov=JSON.parse(fs.readFileSync(path.join(dir,f),'utf8'));
  for(const s of cov.supportingSources||[]){
   const refs=bySheet.get(s.file);if(!refs)throw new Error('sheet without a title: '+s.file);
   for(const it of s.items){
    const rec=refs.get(it.ref)||{ref:it.ref,use:'not-covered',links:new Map(),topics:new Set()};
    if(STRENGTH[it.use]>STRENGTH[rec.use])rec.use=it.use;
    for(const t of it.targets||[]){const l=parseTarget(cov.topic,t);rec.links.set(linkKey(l),l)}
    if(it.use!=='not-covered')rec.topics.add(cov.topic);
    refs.set(it.ref,rec);
   }
  }
 }
 const sheets=[];
 for(const [file,id,title] of SHEETS){
  const refs=[...bySheet.get(file).values()];
  const rows=[],lessons=new Map();
  for(const r of refs){
   const label=refLabel(r.ref);
   const links=[...r.links.values()];
   if(label===null){ // deck pages: grouped by lesson, with no page numbers
    for(const l of links){if(!lessons.has(l.topic))lessons.set(l.topic,new Map());lessons.get(l.topic).set(linkKey(l),l)}
    for(const t of r.topics)if(!lessons.has(t))lessons.set(t,new Map());
    continue;
   }
   const row={ref:r.ref,label,use:r.use,links};
   if(r.use==='not-covered'){const reason=REASONS[id+'|'+r.ref];if(!reason)throw new Error('missing reason for '+id+'|'+r.ref);row.reason=reason}
   rows.push(row);
  }
  const num=r=>{const m=/^Q(\d+)/.exec(r.ref);return Number(m[1])};
  rows.sort((a,b)=>num(a)-num(b)||a.ref.localeCompare(b.ref,'he'));
  const out={id,title,rows};
  if(lessons.size)out.lessons=[...lessons].map(([topic,m])=>({topic,links:[...m.values()]}));
  sheets.push(out);
 }
 return {course:COURSE,sheets};
}
const target=path.join(root,'src','course-exercises-84101.json');
const text=()=>JSON.stringify(build(),null,1)+'\n';
if(process.argv[1]===fileURLToPath(import.meta.url)){
 if(process.argv.includes('--check')){if(fs.readFileSync(target,'utf8')!==text()){console.error('src/course-exercises-84101.json is stale; run scripts/build-course-exercises.mjs');process.exit(1)}console.log('course exercises up to date')}
 else{fs.writeFileSync(target,text());console.log('written',path.relative(root,target))}
}
