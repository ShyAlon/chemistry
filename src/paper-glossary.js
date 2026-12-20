import {glossary} from './glossary-data.js';
import {conceptMatches} from './concept-terms.js';

const perovskiteTerms=[
 ['פרובסקיט','משפחת חומרים בעלי מבנה גבישי מסוג ABX₃. בתאי שמש משתמשים בין היתר בפרובסקיטים הלידיים של עופרת או בדיל, הבולעים אור ומאפשרים יצירה והובלה של נושאי מטען.','Perovskite','פרובסקיטים'],
 ['טנדם','תא שמש המשלב שני תאי משנה או יותר בעלי פערי פסים שונים, כדי לנצל חלקים שונים של ספקטרום השמש. במאמר שני תאי המשנה מחוברים בטור, ולכן הזרם מוגבל על ידי התא שמפיק פחות זרם.','Tandem','בטנדם'],
 ['רקומבינציה','מפגש של אלקטרון וחור שבו הם חדלים לשמש נושאי מטען חופשיים. האנרגיה יכולה להשתחרר כאור או לעבור לחומר ללא פליטת אור. בתא שמש התהליך מתחרה באיסוף המטען.','Recombination','רקומבינציה לא־קרינתית'],
 ['חור','נושא מטען חיובי אפקטיבי הנובע מהיעדר אלקטרון בפס הערכיות. תנועת אלקטרונים הממלאים מצבים חסרים מתוארת כתנועת חורים.','חורים'],
 ['ממשק קבור','גבול בין שתי שכבות הנמצא בתוך המבנה של התא. פגמים ויישור רמות האנרגיה בו משפיעים על חילוץ מטען ועל רקומבינציה.','הממשק הקבור','בממשק הקבור'],
 ['חומצה סולפנילית','המולקולה SA המשמשת במאמר לטיפול בממשק. היא כוללת טבעת בנזן וקבוצות אמינו וחומצה סולפונית; במצב זוויטריוני מופיעות קבוצות אמוניום וסולפונט בעלות מטענים מנוגדים.','SA','sulfanilic acid'],
 ['PEDOT:PSS','תערובת של פולימר מוליך ופוליסטירן סולפונט, המשמשת כאן בשכבת הולכת החורים. זהו חומר פולימרי, ולכן אין לו מסה מולרית יחידה של מולקולה קטנה.'],
 ['דיפול','הפרדה מרחבית בין מטען חיובי לשלילי. סידור דיפולים בממשק יכול לשנות את הפוטנציאל המקומי ואת יישור רמות האנרגיה.','דיפולים','dipolar'],
 ['מתח מעגל פתוח','המתח בין מגעי התא כשאין זרם חיצוני. הפסדי רקומבינציה יכולים להקטין אותו.','Voc'],
 ['צפיפות זרם קצר','הזרם ליחידת שטח כאשר המתח בין מגעי התא הוא אפס. תלויה בין היתר בבליעת אור ובאיסוף המטען.','Jsc'],
 ['ספקטרוסקופיית פוטואלקטרונים בקרני X','שיטה המודדת אנרגיות של אלקטרונים הנפלטים לאחר הקרנה בקרני X, כדי ללמוד על הרכב ועל סביבה כימית סמוך לפני השטח.','XPS'],
 ['ספקטרוסקופיית פוטואלקטרונים באולטרה־סגול','שיטה המודדת אלקטרונים הנפלטים בהארת אולטרה־סגול ומסייעת להעריך פונקציית עבודה ורמות אנרגיה סמוך לפני השטח.','UPS'],
 ['מיקרוסקופיית כוח קלווין','שיטת מיפוי של הפרשי פוטנציאל מגע מקומיים באמצעות גשוש סורק. הפרשנות תלויה בכיול ובתנאי המדידה.','KPFM'],
 ['ספקטרומטריית מסות של יונים שניוניים בזמן מעוף','שיטה המזהה יונים הנפלטים מפני השטח בעקבות הפצצה ביונים. פרופיל עומק מסייע ללמוד על פיזור רכיבים בין שכבות.','TOF-SIMS'],
 ['התאמת זרם','תכנון תאי המשנה כך שיפיקו זרמים דומים. בחיבור בטור אותו זרם עובר בשניהם, ולכן תא שמפיק פחות זרם מגביל את הטנדם.'],
];
const paperTerms={
 'shape-2026':[
  ['פלזמון משטח מקומי','תנודה קולקטיבית של אלקטרוני ההולכה בננו־חלקיק מתכתי המגיבה לאור. תדר התהודה תלוי בין היתר בחומר, בצורה ובסביבה הדיאלקטרית.','LSPR'],
  ['קודמן','חומר מוצא המספק את האטומים או היונים שמהם נוצר הננו־גביש. קצב תגובתו יכול להשפיע על גרעינות וגדילה.','קודמנים','הקודמן'],
  ['פאות','המשטחים הגבישיים החיצוניים של החלקיק. הבדלים בספיחה ובקצב הגדילה על פאות שונות יכולים לשנות את צורתו.','פאה'],
 ],
 'pbse-2017':[
  ['קודמן','חומר מוצא שמגיב כדי לספק חומר לבניית הננו־גבישים. המרת הקודמן, גרעינות וגדילה הם שלבים שונים.','קודמנים','הקודמן'],
  ['רוחב בחצי גובה','רוחב הפס בין שתי הנקודות שבהן עוצמתו היא מחצית מעוצמת השיא. הוא תלוי בצורת הקו ובתרומות הרחבה שונות.','FWHM'],
  ['הבשלת אוסטוולד','תהליך שבו חלקיקים קטנים מתמוססים וחומר מהם עובר לחלקיקים גדולים יותר. המאמר בוחן את חשיבותו בתנאים מסוימים.','Ostwald ripening'],
  ['צריבת חור ספקטרלי חולפת','ניסוי שבו עירור בטווח אנרגיות צר בוחר תת־אוכלוסייה, ומעקב אחר שינוי הבליעה מסייע להפריד תרומה פנימית מרוחב האוסף.','transient spectral hole burning','hole burning'],
 ],
 'co2-to-co':[
  ['רדיוליזה','שינוי כימי הנגרם מקליטת קרינה מייננת בחומר. במים נוצרים בין היתר מינים תגובתיים שיכולים להשפיע על תגובות החיזור.'],
  ['אלקטרוקטליזה','האצת תגובה אלקטרוכימית באמצעות זרז בממשק האלקטרודה והאלקטרוליט. הזרז משפיע על קצב התגובה ועל בחירת התוצרים.'],
 ],
};
const cache=new WeakMap();
const forms=entry=>[entry.he,entry.en,...(entry.aliases??[]),...(entry.pillForms??[])].filter(value=>typeof value==='string'&&value.trim());
const normalized=value=>value.toLowerCase();
// Match the reading, evidence and discussion text, not URLs, figure IDs,
// citation metadata, or the glossary's own definitions.
const paperProse=paper=>[
 paper.title,paper.subtitle,paper.opener,paper.collapseNote,
 ...(paper.sections??[]).flatMap(section=>[section.title,...(section.paragraphs??[])]),
 ...(paper.figures??[]).flatMap(figure=>[figure.title,figure.observe,figure.claim,figure.limit,figure.question]),
 ...(paper.examples??[]).flatMap(example=>[example.title,example.prompt,example.answer]),
 ...(paper.oral??[]).flat(),
].filter(text=>typeof text==='string');
export function paperGlossary(paper){
 if(cache.has(paper))return cache.get(paper);
 const authored=[...(paper.terms??[]).map((t,i)=>({slug:'paper-'+i,he:t.term,def:t.definition,aliases:[t.term.replace(/\s*\([^)]*\)/gu,''),...(t.term.startsWith('EQE ')?['EQE']:[]),...Array.from(t.term.matchAll(/\(([^)]+)\)/gu),match=>match[1])]})),
 ...[...(paperTerms[paper.id]??[]),...(paper.id==='perovskite-tandem-2025'?perovskiteTerms:[])].map(([he,def,...aliases],i)=>({slug:'extra-'+i,he,def,aliases}))];
 const localNames=new Set(authored.flatMap(forms).map(normalized));
 const courseEntries=(glossary[paper.courseId]??[]).flatMap(entry=>{
  if(localNames.has(normalized(entry.he)))return [];
  // A course alias (for example LSPR) must not make a paper's definition
  // ambiguous. Preserve all other names, without modifying the course data.
  const collisions=forms(entry).filter(form=>localNames.has(normalized(form)));
  return [collisions.length?{...entry,pillExcludedForms:[...(entry.pillExcludedForms??[]),...collisions]}:entry];
 });
 const candidates={paper:[...authored,...courseEntries]};
 const used=new Set(paperProse(paper).flatMap(text=>conceptMatches(text,'paper',{data:candidates})).map(match=>match.slug).filter(Boolean));
 const entries=[...authored,...courseEntries.filter(entry=>used.has(entry.slug))];
 const result={entries,data:{paper:entries},bySlug:new Map(entries.map(entry=>[entry.slug,entry]))};cache.set(paper,result);return result;
}
export const paperTermMatches=(text,paper)=>conceptMatches(text,'paper',{data:paperGlossary(paper).data}).filter(match=>match.slug);
