// Molecular orbital tool logic: diatomic molecules and ions of period 1 and 2 atoms (course 84102, topics P15 and P16).
// Simplified teaching models: valence electrons only (the 1s core pair cancels), 2s mixes with 2s and 2p with 2p.
// The calculator uses one of two 2p orderings; their labels refer to the homonuclear teaching diagrams.
// For heteronuclear pairs the ordering shown is a model assumption, not a rule for real molecules.
// The more electronegative atom is drawn with lower atomic orbitals. Bond order = (bonding - antibonding) / 2.
export const VALENCE={H:1,He:2,Li:1,Be:2,B:3,C:4,N:5,O:6,F:7,Ne:8};
const PERIOD={H:1,He:1,Li:2,Be:2,B:2,C:2,N:2,O:2,F:2,Ne:2};
// Pauling electronegativity for the atoms that can differ in a pair. He and Ne have none, so only He2 and Ne2 are supported.
export const EN={H:2.20,Li:0.98,Be:1.57,B:2.04,C:2.55,N:3.04,O:3.44,F:3.98};
export const EXAMPLES=['H₂','He₂⁺','Li₂','B₂','C₂','N₂','O₂','O₂⁻','F₂','CO','NO','NO⁺','CN⁻'];
const SUBD='₀₁₂₃₄₅₆₇₈₉',SUPD='⁰¹²³⁴⁵⁶⁷⁸⁹';
const sup=s=>[...String(s)].map(c=>SUPD[+c]).join('');
const ascii=s=>[...s].map(c=>{const i=SUBD.indexOf(c);if(i>=0)return String(i);const j=SUPD.indexOf(c);if(j>=0)return String(j);return c==='⁺'?'+':c==='⁻'?'-':c==='−'||c==='–'?'-':c}).join('');

// Returns {a,b,charge} or {error}. Accepts N2, N₂, O2-, O2^2-, O₂²⁻, CO+, NO, He2+.
export function parseSpecies(raw){
 let s=ascii(String(raw??'')).replace(/\s+/g,' ').trim();
 if(!s)return {empty:true};
 let m=/^([A-Z][a-z]?)2(.*)$/.exec(s),a,b,rest;
 if(m&&VALENCE[m[1]]!==undefined){a=b=m[1];rest=m[2]}
 else{
  m=/^([A-Z][a-z]?)([A-Z][a-z]?)(.*)$/.exec(s);
  if(!m)return {error:'format'};
  a=m[1];b=m[2];rest=m[3];
 }
 if(VALENCE[a]===undefined||VALENCE[b]===undefined)return {error:'atoms',bad:VALENCE[a]===undefined?a:b};
 let charge=0;
 rest=rest.trim();
 if(rest){
  const c=(a===b?/^(?:\^\s*|\s*)(\d?)([+-])$/:/^(?:\^\s*(\d?)|\s*())([+-])$/).exec(rest);
  if(!c)return {error:'format'};
  charge=(c[1]?+c[1]:1)*(c[c.length-1]==='+'?1:-1);
 }
 return {a,b,charge};
}
export const formulaOf=(a,b,charge)=>{
 const mag=Math.abs(charge);
 return `${a}${a===b?'₂':''}${a===b?'':b}${charge?(mag>1?sup(mag):'')+(charge>0?'⁺':'⁻'):''}`;
};

function levelsFor(period,family){
 if(period===1)return [{id:'s1',label:'σ1s',anti:false,n:1},{id:'s1*',label:'σ*1s',anti:true,n:1}];
 const s=[{id:'s2',label:'σ2s',anti:false,n:1},{id:'s2*',label:'σ*2s',anti:true,n:1}];
 const sg={id:'p',label:'σ2p',anti:false,n:1},pi={id:'pi',label:'π2p',anti:false,n:2,names:['π2px','π2py']};
 const tail=[{id:'pi*',label:'π*2p',anti:true,n:2,names:['π*2px','π*2py']},{id:'p*',label:'σ*2p',anti:true,n:1}];
 return [...s,...(family==='O2'?[sg,pi]:[pi,sg]),...tail];
}
function fill(levels,e){
 let rem=e;
 return levels.map(l=>{
  const m=Math.min(rem,2*l.n);rem-=m;
  const ups=Math.min(m,l.n),downs=m-ups;
  return {...l,orbitals:Array.from({length:l.n},(_,i)=>({up:i<ups,down:i<downs}))};
 });
}
const count=l=>l.orbitals.reduce((n,o)=>n+(o.up?1:0)+(o.down?1:0),0);
const unpairedOf=l=>l.orbitals.filter(o=>o.up!==o.down).length;
export const nameOf=(l,i)=>l.names?l.names[i]:l.label;
const fmtBO=x=>String(x);
export const configOf=filled=>filled.flatMap(l=>l.orbitals.map((o,i)=>[nameOf(l,i),(o.up?1:0)+(o.down?1:0)])).filter(([,n])=>n>0).map(([nm,n])=>`(${nm})${sup(n)}`).join('');

export function moResult(raw){
 const p=parseSpecies(raw);
 if(p.empty)return {status:'empty'};
 if(p.error==='atoms')return {status:'unsupported',reason:'atoms',bad:p.bad};
 if(p.error)return {status:'bad'};
 const {a,b,charge}=p;
 const homo=a===b;
 if(PERIOD[a]!==PERIOD[b])return {status:'unsupported',reason:'periods'};
 if(!homo&&['H','Li','Be'].some(x=>x===a||x===b))return {status:'unsupported',reason:'lowz'};
 if(!homo&&(EN[a]===undefined||EN[b]===undefined))return {status:'unsupported',reason:'noble'};
 const period=PERIOD[a];
 const total=VALENCE[a]+VALENCE[b]-charge;
 const cap=period===1?4:16;
 if(total<=0)return {status:'unsupported',reason:'none',formula:formulaOf(a,b,charge)};
 if(total>cap)return {status:'unsupported',reason:'many',formula:formulaOf(a,b,charge)};
 const oFamily=['O','F','Ne'].some(x=>x===a||x===b);
 const family=period===1?'s':oFamily?'O2':'N2';
 const filled=fill(levelsFor(period,family),total);
 const bonding=filled.filter(l=>!l.anti).reduce((n,l)=>n+count(l),0);
 const anti=filled.filter(l=>l.anti).reduce((n,l)=>n+count(l),0);
 const bo=(bonding-anti)/2;
 const unpaired=filled.reduce((n,l)=>n+unpairedOf(l),0);
 const formula=formulaOf(a,b,charge);
 const lower=homo?null:EN[a]>EN[b]?a:b;
 const order=filled.map(l=>l.label).join(' < ');
 const chargeTerm=charge>0?` − ${charge}`:charge<0?` + ${-charge}`:'';
 const why2=period===1?'באטומים של מחזור 1 יש רק אורביטל 1s, ולכן נוצרים רק σ1s קושר ו־σ*1s אנטי־קושר.'
  :!homo?`בדיאגרמה הפשוטה שמציג הכלי, ${oFamily?'σ2p מתחת ל־π2p (סדר משפחת O₂)':'π2p מתחת ל־σ2p (סדר משפחת N₂)'}. זהו סדר הרמות שנבחר למודל, לא כלל למולקולות הטרו־גרעיניות.`
  :oFamily?'בדיאגרמות ההומו־גרעיניות הנלמדות כאן עבור O₂, F₂ ו־Ne₂, אורביטל σ2p נמצא מתחת לאורביטלי π2p (סדר משפחת O₂).'
  :['Li','Be'].includes(a)?`ב־${a}₂ ממלאים רק את σ2s ואת σ*2s, והסדר של σ2p ו־π2p לא משנה. משתמשים בסדר של משפחת N₂.`
  :'בדיאגרמות ההומו־גרעיניות הנלמדות כאן עבור B₂, C₂ ו־N₂, אורביטלי π2p נמצאים מתחת לאורביטל σ2p (סדר משפחת N₂, בגלל ערבוב s−p).';
 const steps=[
  {title:'סופרים אלקטרוני ערכיות',lines:[`${a} ${VALENCE[a]} + ${b} ${VALENCE[b]}${chargeTerm} = ${total}`],
   why:`כל אטום תורם את אלקטרוני הערכיות שלו. יון שלילי מוסיף אלקטרונים, יון חיובי מוריד. אלקטרוני הליבה (1s) לא נספרים, כי הם ממלאים זוג קושר ואנטי־קושר שמבטלים זה את זה.`},
  {title:'בוחרים סדר אורביטלים',lines:[order],why:why2+(homo?'':` ${lower} אלקטרושלילי יותר, ולכן האורביטלים האטומיים שלו מצוירים נמוך יותר, והאורביטלים המולקולריים הקושרים דומים יותר לאורביטלים שלו.`)},
  {title:'ממלאים אלקטרונים',lines:[configOf(filled)],why:'ממלאים מהאנרגיה הנמוכה לגבוהה (Aufbau), עד שניים בכל אורביטל (Pauli). באורביטלים ניוונים, כמו π, קודם אלקטרון בודד בכל אחד ורק אחר כך זוגות (Hund).'},
  {title:'סדר קשר',lines:[`קושרים: ${bonding}, אנטי־קושרים: ${anti}`,`BO = (${bonding} − ${anti}) / 2 = ${fmtBO(bo)}`],why:bo<=0?'BO שווה ל־0 או קטן ממנו: אין קשר יציב, והמולקולה לא מתקיימת.':'סדר קשר גדול יותר פירושו קשר חזק וקצר יותר. סדר קשר יכול להיות גם חצי־שלם.'},
  {title:'מגנטיות',lines:[unpaired?`${unpaired} אלקטרונים לא מזווגים`:'אין אלקטרונים לא מזווגים',unpaired?'פאראמגנטי':'דיאמגנטי'],why:unpaired?'אלקטרון לא מזווג גורם למשיכה למגנט: החומר פאראמגנטי.':'כל האלקטרונים מזווגים, והחומר נדחה ממגנט: דיאמגנטי.'}
 ];
 return {status:'ok',formula,a,b,charge,homo,lower,period,family,total,levels:filled,bonding,anti,bo,unpaired,magnetic:unpaired?'פאראמגנטי':'דיאמגנטי',config:configOf(filled),steps};
}

// Compare two species: bond order decides length and strength. When the pair of atoms is the same, say which orbital changed.
export function compareResult(rawA,rawB){
 const x=moResult(rawA),y=moResult(rawB);
 if(x.status!=='ok'||y.status!=='ok')return {status:x.status!=='ok'?'first':'second',first:x,second:y};
 const lines=[];
 const d=y.bo-x.bo;
 if(y.bo<=0||x.bo<=0){lines.push(`${y.bo<=0?y.formula:x.formula} עם BO ${fmtBO(y.bo<=0?y.bo:x.bo)} לא מתקיים כמולקולה יציבה.`)}
 if(d===0)lines.push('סדר הקשר שווה, ולכן אי אפשר לדרג את אורך הקשר ואת עוצמתו לפי סדר קשר.');
 else{
  const hi=d>0?y:x,lo=d>0?x:y;
  const same=x.a===y.a&&x.b===y.b;
  lines.push(same?`סדר הקשר של ${hi.formula} גבוה יותר (${fmtBO(hi.bo)} לעומת ${fmtBO(lo.bo)}): הקשר שלו קצר וחזק יותר, ואנרגיית הקשר שלו גבוהה יותר.`
   :`סדר הקשר של ${hi.formula} גבוה יותר (${fmtBO(hi.bo)} לעומת ${fmtBO(lo.bo)}), ולכן בדרך כלל קשר חזק יותר. אי אפשר לדרג אורך קשר בין אטומים שונים לפי סדר קשר בלבד.`);
 }
 let change='';
 if(x.a===y.a&&x.b===y.b&&x.family===y.family&&Math.abs(y.total-x.total)===1){
  const add=y.total>x.total;
  const ix=x.levels.findIndex((l,i)=>count(l)!==count(y.levels[i]));
  const l=x.levels[ix];
  if(ix>=0)change=`${add?'נוסף':'הוצא'} אלקטרון ${add?'אל ':'מ־'}${l.label}, אורביטל ${l.anti?'אנטי־קושר':'קושר'}, ולכן סדר הקשר ${(l.anti===add)?'קטן':'גדל'}.`;
 }
 return {status:'ok',first:x,second:y,lines,change,magnetismSame:x.magnetic===y.magnetic};
}
