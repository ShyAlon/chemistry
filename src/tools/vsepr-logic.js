import {cleanFormula} from './share.js';
// VSEPR tool logic: the shape for X bonded atoms and E lone pairs on the central atom.
// Shapes and names come from the course geometry table; angles are the accepted textbook values.
import {GEOMETRY_ROWS} from '../geometry-table-data.js';

export const X_RANGE=[2,6];
export const E_RANGE=[0,4];
export const DEFAULT_INPUT={x:4,e:0};

// Bond angle text per AXmEn type. "כ" marks a measured value, otherwise the angle is ideal.
const ANGLES={
 'AX₂':'180°','AX₃':'120°','AX₂E':'קטנה מ‑120°, למשל SO₂ כ‑119°',
 'AX₄':'109.5°','AX₃E':'קטנה מ‑109.5°, למשל NH₃ כ‑107°','AX₂E₂':'קטנה מ‑109.5°, למשל H₂O כ‑104.5°',
 'AX₅':'90°, 120° ו‑180°','AX₄E':'בין שני האטומים האקסיאליים קטנה מ‑180°, בין שני האקווטוריאליים קטנה מ‑120°, ובין אקסיאלי לאקווטוריאלי קטנה מ‑90°','AX₃E₂':'בין האטום האקווטוריאלי לכל אקסיאלי קטנה מ‑90°, למשל ClF₃ כ‑87.5°, ובין שני האקסיאליים קטנה מ‑180°','AX₂E₃':'180°',
 'AX₆':'90°','AX₅E':'בין האטום העליון לאטומי הבסיס קטנה מ‑90°, למשל BrF₅ כ‑85°','AX₄E₂':'90°','AX₃E₃':'אין דוגמה בקורס','AX₂E₄':'180°'
};
// Lone pairs squeeze the bond angles only where symmetry does not fix them.
const FIXED_BY_SYMMETRY=new Set(['AX₂E₃','AX₄E₂','AX₂E₄','AX₃E₃']);
const whyAngle=(type,e)=>!e?'אין זוגות לא קושרים, ולכן הזוויות הן הזוויות האידאליות של הצורה.'
 :FIXED_BY_SYMMETRY.has(type)?'הזוגות הלא קושרים מסודרים בסימטריה, ולכן הזוויות בין האטומים הקשורים נשארות אידאליות.'
 :e===1?'הזוג הלא קושר דוחס את הקשרים יותר מזוג קושר, ולכן הזוויות קטנות מהאידאליות.'
 :'זוג לא קושר דוחס את הקשרים יותר מזוג קושר, ולכן הזוויות קטנות מהאידאליות. עם יותר זוגות לא קושרים הדחיסה גדולה יותר.';

export function cellFor(x,e){
 const row=GEOMETRY_ROWS.find(r=>r.domains===x+e);
 const cell=row?.cells.find(c=>c.lp===e);
 return cell&&cell.bonds.length===x?{row,cell}:null;
}
export const isValid=(x,e)=>x>=X_RANGE[0]&&x<=X_RANGE[1]&&e>=E_RANGE[0]&&e<=E_RANGE[1]&&!!cellFor(x,e);

// Every shape in the table with a known example, used as quick-fill chips.
export const EXAMPLES=GEOMETRY_ROWS.flatMap(r=>r.cells.filter(c=>c.example).map(c=>({formula:c.example,x:c.bonds.length,e:c.lp})));

export function vseprResult(x,e){
 const f=cellFor(x,e);if(!f)return null;
 const {row,cell}=f;
 return {
  x,e,domains:x+e,type:cell.type,shape:cell.name,electron:row.electron,example:cell.example,bonds:cell.bonds,lps:cell.lps,
  angle:ANGLES[cell.type]||'',
  steps:[
   {title:'סופרים אזורי אלקטרונים',line:`${x} + ${e} = ${x+e}`,why:'קשר כפול או משולש נספר כאזור אחד, וגם זוג לא קושר נספר כאזור.'},
   {title:'גיאומטריית אזורי האלקטרונים',line:row.electron,why:'האזורים דוחים זה את זה ומתרחקים עד שהמרחק ביניהם הגדול ביותר.'},
   {title:e?'מסירים את הזוגות הלא קושרים מהציור':'אין זוגות לא קושרים',line:cell.name,why:e?'הצורה המולקולרית היא מיקום האטומים בלבד, והזוגות הלא קושרים רק קובעים אותה.':'הצורה המולקולרית זהה לגיאומטריית אזורי האלקטרונים.'},
   {title:'זווית הקשר',line:ANGLES[cell.type]||'',why:whyAngle(cell.type,e)}
  ]
 };
}
export function parseToolsRoute(route){
 const p=route.replace(/^\/?/,'').split('/').filter(Boolean);
 if(p[0]!=='tools')return null;
 if(!p[1])return {tool:''};
 if(p[1]==='lewis')return {tool:'lewis',formula:cleanFormula(p.slice(2).join('/'))};
 if(p[1]==='mo')return {tool:'mo',formula:cleanFormula(p[2]),compare:cleanFormula(p[3])};
 if(p[1]==='gas')return {tool:'gas'};
 if(p[1]==='gas-real')return {tool:'gas-real'};
 // The acid-base tool parses its own state from these segments, so this module stays free of its data and code.
 if(p[1]==='acid-base')return {tool:'acid-base',segments:p.slice(2)};
 if(p[1]!=='vsepr')return {tool:'',invalid:true};
 const m=/^(\d)-(\d)$/.exec(p[2]||'');
 const x=m?+m[1]:DEFAULT_INPUT.x,e=m?+m[2]:DEFAULT_INPUT.e;
 return {tool:'vsepr',...(isValid(x,e)?{x,e}:DEFAULT_INPUT)};
}
export const TOOLS=[
 {id:'vsepr',title:'צורת מולקולה (VSEPR)',blurb:'מהי הצורה והזווית של מולקולה, לפי מספר הקשרים והזוגות הלא קושרים.',input:'בוחרים מספר אטומים קשורים וזוגות לא קושרים',keywords:'vsepr גאומטריה צורה זווית קשר זוג לא קושר טטראדר מכופפת פירמידה אוקטהדר'}

 ,{id:'lewis',title:'מבנה לואיס',blurb:'מבנה לואיס של מולקולה או יון, כולל כל מבני התהודה, עם מטענים פורמליים.',input:'כותבים נוסחה של מולקולה או יון',keywords:'lewis לואיס תהודה רזוננס מטען פורמלי אלקטרוני ערכיות אוקטט'}
 ,{id:'mo',title:'אורביטלים מולקולריים (MO)',blurb:'דיאגרמת MO של מולקולה דו־אטומית או יון: מילוי, סדר קשר ומגנטיות, עם השוואה בין חלקיקים.',input:'כותבים מולקולה דו־אטומית או יון',keywords:'mo מסלולים אורביטלים מולקולריים סדר קשר פאראמגנטי דיאמגנטי σ π אנטי קושר n2 o2 co no'}
 ,{id:'gas',title:'גז אידיאלי',blurb:'חישוב לחץ, נפח, כמות חומר או טמפרטורה לפי PV = nRT, עם הצבה ויחידות.',input:'בוחרים את הנעלם וממלאים את שלושת הנתונים',keywords:'gas גז אידיאלי pv nrt לחץ נפח טמפרטורה מולים קלווין אטמוספרה r'}
 ,{id:'gas-real',title:'גז אמיתי (ואן דר ואלס)',blurb:'לחץ ומקדם דחיסות לפי משוואת ואן דר ואלס, או a ממקדם דחיסות, עם הצבה ויחידות.',input:'כותבים n, V, T, a ו־b',keywords:'gas real גז אמיתי ואן דר ואלס van der waals מקדם דחיסות z a b לחץ'}
 ,{id:'acid-base',title:'חומצה-בסיס: pH של תמיסות',blurb:'מלח במים, חומצה חלשה או ערבוב עם בסיס חזק: פירוק ליונים, הידרוליזה, pH ו-pOH, ריכוזים ושלבי פתרון.',input:'בוחרים מלח או חומצה וממלאים ריכוז, מסה או נפחים',keywords:'acid base חומצה בסיס מלח מלחים הידרוליזה ph poh ריכוזים ka kb אצטט אמוניום ציאניד פלואוריד בופר סתירה ערבוב נפח מים'}
];
export function filterTools(q){
 const s=q.trim().toLowerCase();
 return s?TOOLS.filter(t=>(t.title+' '+t.blurb+' '+t.input+' '+t.keywords).toLowerCase().includes(s)):TOOLS;
}
