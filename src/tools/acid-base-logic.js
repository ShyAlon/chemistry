// Acid-base tool logic: a salt in water (hydrolysis), the volume needed to reach a target pH, a weak acid
// solution, and mixing a weak acid with a strong base. Course model: GC2 E4 (pH, weak acids, salt hydrolysis)
// and E5 (common ion). Kw = 1.0e-14 at 25 °C; a conjugate base gets Kb = Kw/Ka and a conjugate acid Ka = Kw/Kb.
// Every answer is solved with water autoionization included, and the course's own checks (root approximation
// under 5%, water below 1%) are shown next to it, so the rounded pH matches the lesson's worked answers.
import {fmt,parseNum,looksThousands} from './gas-logic.js';
import {elements} from '../reference-data.js';

export const KW=1e-14;
const MASS=new Map(elements.map(e=>[e.s,Number(e.m)]));

// Ionization constants at 25 °C: the topic's typical-constants list (E4). They are the defaults in the form, and an
// exercise that gives its own constant types it over them, so a worksheet's own answers can be reproduced exactly.
export const ACIDS=[
 {id:'CH3COOH',formula:'CH₃COOH',ion:'CH₃COO⁻',name:'חומצה אצטית',ka:1.8e-5},
 {id:'HCOOH',formula:'HCOOH',ion:'HCOO⁻',name:'חומצה פורמית',ka:1.8e-4},
 {id:'HF',formula:'HF',ion:'F⁻',name:'חומצה פלואורידית',ka:6.6e-4},
 {id:'HCN',formula:'HCN',ion:'CN⁻',name:'חומצה ציאנידית',ka:6.2e-10},
 {id:'C6H5COOH',formula:'C₆H₅COOH',ion:'C₆H₅COO⁻',name:'חומצה בנזואית',ka:6.3e-5},
 {id:'C6H5OH',formula:'C₆H₅OH',ion:'C₆H₅O⁻',name:'פנול',ka:1.0e-10}
];
export const BASES=[
 {id:'NH3',formula:'NH₃',ion:'NH₄⁺',name:'אמוניה',kb:1.8e-5},
 {id:'CH3NH2',formula:'CH₃NH₂',ion:'CH₃NH₃⁺',name:'מתילאמין',kb:4.2e-4},
 {id:'C2H5NH2',formula:'C₂H₅NH₂',ion:'C₂H₅NH₃⁺',name:'אתילאמין',kb:4.3e-4},
 {id:'(C2H5)2NH',formula:'(C₂H₅)₂NH',ion:'(C₂H₅)₂NH₂⁺',name:'דיאתילאמין',kb:6.9e-4},
 {id:'C5H5N',formula:'C₅H₅N',ion:'C₅H₅NH⁺',name:'פירידין',kb:1.5e-9},
 {id:'C6H5NH2',formula:'C₆H₅NH₂',ion:'C₆H₅NH₃⁺',name:'אנילין',kb:7.4e-10}
];
export const acidById=id=>ACIDS.find(a=>a.id===id)||null;
export const baseById=id=>BASES.find(b=>b.id===id)||null;

// Every ion the tool knows. kind: spectator (no reaction with water in this model), base (conjugate base of a
// weak acid), acid (conjugate acid of a weak base) or amphiprotic (reacts both ways).
export const CATIONS={
 Na:{formula:'Na⁺',name:'יון הנתרן',kind:'spectator'},
 K:{formula:'K⁺',name:'יון האשלגן',kind:'spectator'},
 NH4:{formula:'NH₄⁺',name:'יון האמוניום',kind:'acid',base:'NH3'},
 CH3NH3:{formula:'CH₃NH₃⁺',name:'יון המתילאמוניום',kind:'acid',base:'CH3NH2'},
 C5H5NH:{formula:'C₅H₅NH⁺',name:'יון הפירידיניום',kind:'acid',base:'C5H5N'}
};
export const ANIONS={
 Cl:{formula:'Cl⁻',name:'יון הכלוריד',kind:'spectator'},
 Br:{formula:'Br⁻',name:'יון הברומיד',kind:'spectator'},
 I:{formula:'I⁻',name:'יון היודיד',kind:'spectator'},
 NO3:{formula:'NO₃⁻',name:'יון החנקה',kind:'spectator'},
 CH3COO:{formula:'CH₃COO⁻',name:'יון האצטט',kind:'base',acid:'CH3COOH'},
 HCOO:{formula:'HCOO⁻',name:'יון הפורמאט',kind:'base',acid:'HCOOH'},
 F:{formula:'F⁻',name:'יון הפלואוריד',kind:'base',acid:'HF'},
 CN:{formula:'CN⁻',name:'יון הציאניד',kind:'base',acid:'HCN'},
 C6H5COO:{formula:'C₆H₅COO⁻',name:'יון הבנזואט',kind:'base',acid:'C6H5COOH'},
 C6H5O:{formula:'C₆H₅O⁻',name:'יון הפנוקסיד',kind:'base',acid:'C6H5OH'},
 HCO3:{formula:'HCO₃⁻',name:'יון הביקרבונט',kind:'amphiprotic',pka1:6.35,pka2:10.33},
 H2PO4:{formula:'H₂PO₄⁻',name:'יון הדיהידרוגן־פוספט',kind:'amphiprotic',pka1:2.15,pka2:7.20},
 HPO4:{formula:'HPO₄²⁻',name:'יון המימן־פוספט',kind:'amphiprotic',pka1:7.20,pka2:12.38}
};

// Salts of the topic. comp is the composition used for the molar mass (same atomic weights as the element cards).
// cations/anions is the ratio the salt dissociates in; it is 1:1 everywhere except Na₂HPO₄.
export const SALTS=[
 {id:'NaCl',formula:'NaCl',name:'נתרן כלורי',cation:'Na',anion:'Cl',comp:{Na:1,Cl:1}},
 {id:'KBr',formula:'KBr',name:'אשלגן ברומי',cation:'K',anion:'Br',comp:{K:1,Br:1}},
 {id:'CH3COONa',formula:'CH₃COONa',name:'נתרן אצטט',cation:'Na',anion:'CH3COO',comp:{C:2,H:3,O:2,Na:1}},
 {id:'HCOONa',formula:'HCOONa',name:'נתרן פורמאט',cation:'Na',anion:'HCOO',comp:{C:1,H:1,O:2,Na:1}},
 {id:'NaF',formula:'NaF',name:'נתרן פלואורידי',cation:'Na',anion:'F',comp:{Na:1,F:1}},
 {id:'KCN',formula:'KCN',name:'אשלגן ציאנידי',cation:'K',anion:'CN',comp:{K:1,C:1,N:1}},
 {id:'NH4Cl',formula:'NH₄Cl',name:'אמוניום כלורי',cation:'NH4',anion:'Cl',comp:{N:1,H:4,Cl:1}},
 {id:'NH4NO3',formula:'NH₄NO₃',name:'אמוניום חנקתי',cation:'NH4',anion:'NO3',comp:{N:2,H:4,O:3}},
 {id:'NH4CH3COO',formula:'NH₄CH₃COO',name:'אמוניום אצטט',cation:'NH4',anion:'CH3COO',comp:{C:2,H:7,O:2,N:1}},
 {id:'NaHCO3',formula:'NaHCO₃',name:'נתרן ביקרבונטי',cation:'Na',anion:'HCO3',comp:{Na:1,H:1,C:1,O:3}},
 {id:'NaH2PO4',formula:'NaH₂PO₄',name:'נתרן דיהידרוגן־פוספט',cation:'Na',anion:'H2PO4',comp:{Na:1,H:2,P:1,O:4}},
 {id:'Na2HPO4',formula:'Na₂HPO₄',name:'נתרן מימן־פוספט',cation:'Na',anion:'HPO4',comp:{Na:2,H:1,P:1,O:4},cationCount:2}
];
export const saltById=id=>SALTS.find(s=>s.id===id)||null;
export const saltCation=s=>CATIONS[s.cation];
export const saltAnion=s=>ANIONS[s.anion];

const SUB={'₀':'0','₁':'1','₂':'2','₃':'3','₄':'4','₅':'5','₆':'6','₇':'7','₈':'8','₉':'9'};
export const asciiText=s=>String(s??'').replace(/[₀-₉]/g,c=>SUB[c]).replace(/\s+/g,'');
// A typed salt formula: the table's own form, or the same ions written in the other order (NaCH3COO).
export function findSalt(text){
 const t=asciiText(text);
 if(!t)return null;
 return SALTS.find(s=>asciiText(s.formula)===t||s.cation+s.anion===t||s.anion+s.cation===t)||null;
}

// Molar mass from the site's own atomic weights, with the terms kept for the step line.
export function molarMass(salt){
 const parts=Object.entries(salt.comp).map(([sym,count])=>({sym,count,m:MASS.get(sym)}));
 return {value:parts.reduce((sum,p)=>sum+p.count*p.m,0),parts};
}
const massLine=salt=>{
 const {parts,value}=molarMass(salt);
 return 'M('+salt.formula+') = '+parts.map(p=>p.count===1?fmt(p.m):p.count+'×'+fmt(p.m)).join(' + ')+' = '+fmt(value,4)+' g/mol';
};

// ---------- equilibria ----------
// Weak base B with Kb: o^3 + Kb o^2 - (Kw + Kb c) o - Kb Kw = 0 (Newton from the quadratic root).
export function baseSolve(K,c){
 const approx=Math.sqrt(K*c);
 const quad=(-K+Math.sqrt(K*K+4*K*c))/2;
 let o=Math.max(quad,Math.sqrt(KW));
 for(let i=0;i<100;i++){
  const f=((o+K)*o-(KW+K*c))*o-K*KW,fp=(3*o+2*K)*o-(KW+K*c),d=f/fp;
  o-=d;
  if(!Number.isFinite(o)||Math.abs(d)<1e-16*Math.max(o,1e-7))break;
 }
 if(!(o>0))o=quad;
 const extent=o-KW/o;
 return {x:o,extent,approx,quad,percent:100*extent/c,waterMatters:100*KW/(o*o)>1};
}
// Weak acid HA with Ka: h^3 + Ka h^2 - (Kw + Ka c) h - Ka Kw = 0.
export function acidSolve(K,c){
 const approx=Math.sqrt(K*c);
 const quad=(-K+Math.sqrt(K*K+4*K*c))/2;
 let h=Math.max(quad,Math.sqrt(KW));
 for(let i=0;i<100;i++){
  const f=((h+K)*h-(KW+K*c))*h-K*KW,fp=(3*h+2*K)*h-(KW+K*c),d=f/fp;
  h-=d;
  if(!Number.isFinite(h)||Math.abs(d)<1e-16*Math.max(h,1e-7))break;
 }
 if(!(h>0))h=quad;
 const extent=h-KW/h;
 return {x:h,extent,approx,quad,percent:100*extent/c,waterMatters:100*KW/(h*h)>1};
}

// Two decimals, rounded half up, so ½(2.15+7.20)=4.675 reads as 4.68 like the lesson.
const f2=v=>(Math.round(v*100+1e-7)/100).toFixed(2);
const phOf=h=>f2(-Math.log10(h));
const pOHof=oh=>f2(-Math.log10(oh));
const M=v=>fmt(v)+' M';

// ---------- input parsing ----------
const readNumber=(txt,{positive=true}={})=>{
 if(String(txt??'').trim()==='')return {why:'need'};
 if(looksThousands(txt))return {why:'thousands'};
 const v=parseNum(txt);
 if(!Number.isFinite(v))return {why:'num'};
 if(positive&&v<=0)return {why:'pos'};
 return {value:v};
};
const SUP={'⁰':'0','¹':'1','²':'2','³':'3','⁴':'4','⁵':'5','⁶':'6','⁷':'7','⁸':'8','⁹':'9'};
// A K typed by the student: 5.7e-10, 5.7·10⁻¹⁰, 5.7×10^-10 or 1,8e-4 (comma decimal).
export function parseK(text){
 let t=String(text??'').trim().replace(/\s+/g,'');
 if(!t)return NaN;
 t=t.replace(/[·×]/g,'*');
 t=t.replace(/\*?10\^?([-−⁻+⁺]?)([⁰¹²³⁴⁵⁶⁷⁸⁹]+|\d+)/g,(m,sign,digits)=>{
  const d=[...String(digits)].map(c=>SUP[c]??c).join('');
  return 'e'+((sign==='-'||sign==='−'||sign==='⁻')?'-':'')+d;
 });
 return parseNum(t);
}

// ---------- mode 1: a salt in water ----------
export function saltResult({saltId,conc,kText}={}){
 const salt=saltById(saltId);
 if(!salt)return {status:'empty'};
 const cat=saltCation(salt),an=saltAnion(salt);
 const cNum=readNumber(conc);
 if(cNum.why)return {status:'invalid',bad:[{k:'c',why:cNum.why}]};
 const c=cNum.value;
 const ratio=salt.cationCount||1;
 const typedK=parseK(kText);
 const kGiven=Number.isFinite(typedK)&&typedK>0?typedK:null;

 const catKind=cat.kind,anKind=an.kind;
 const kind=catKind==='acid'&&anKind==='base'?'both':anKind==='base'?'basic':catKind==='acid'?'acidic':anKind==='amphiprotic'?'amphiprotic':'neutral';
 const dissolution=salt.formula+'(s) → '+(ratio>1?ratio+' ':'')+cat.formula+' + '+an.formula;
 const steps=[{title:'פירוק המלח במים',lines:[dissolution],why:ratio>1?'המלח מתפרק ליונים ביחס שכתוב בנוסחה.':'המלח מתפרק ליונים, וכל יון נמצא בריכוז השווה לריכוז המלח.'}];
 const spectatorSpecies=[
  {label:'['+cat.formula+']',value:M(c*ratio),num:c*ratio},
  {label:'['+an.formula+']',value:M(c*ratio),num:c*ratio}
 ];

 if(kind==='neutral'){
  return {status:'ok',mode:'salt',salt,c,kind,ratio,
   species:[...spectatorSpecies,{label:'[H₃O⁺]',value:M(1e-7),num:1e-7},{label:'[OH⁻]',value:M(1e-7),num:1e-7}],
   steps:[...steps,{title:'אין הידרוליזה',lines:['[H₃O⁺] = [OH⁻] = 1.0×10⁻⁷ M'],why:'שני היונים יונים צופים: אף אחד מהם אינו חומצה או בסיס חלש, ולכן המים קובעים את ה-pH.'}],
   notes:['התמיסה נייטרלית: המלח לא מוסיף חומצה או בסיס לתמיסה.'],
   pH:'7.00',pOH:'7.00',h:1e-7,oh:1e-7,answerText:'pH = 7.00, pOH = 7.00'};
 }

 if(kind==='both'){
  const acid=acidById(an.acid),bse=baseById(cat.base);
  const ka=acid.ka,kaC=KW/bse.kb;
  const pKa=-Math.log10(ka),pKaC=-Math.log10(kaC);
  const h=Math.sqrt(ka*kaC);
  const p=phOf(h),po=pOHof(KW/h);
  const same=Math.abs(Number(p)-7)<0.25;
  return {status:'ok',mode:'salt',salt,c,kind,ratio,
   species:[...spectatorSpecies,{label:'[H₃O⁺]',value:M(h),num:h},{label:'[OH⁻]',value:M(KW/h),num:KW/h}],
   steps:[...steps,
    {title:'שני היונים מגיבים עם המים',lines:[an.formula+' + H₂O ⇌ '+acid.formula+' + OH⁻',cat.formula+' + H₂O ⇌ '+bse.formula+' + H₃O⁺'],why:'האניון הוא בסיס והקטיון הוא חומצה, ולכן הם פועלים זה נגד זה.'},
    {title:'הקבועים',lines:['Kb('+an.formula+') = Kw / Ka = '+fmt(KW/ka),'Ka('+cat.formula+') = Kw / Kb = '+fmt(kaC)],why:'כל יון מקבל את הקבוע של החומר הצמוד שלו.'},
    {title:'ה-pH נקבע מהיחס בין השניים',lines:['pH = ½(pKa + pKa של הקטיון) = ½('+pKa.toFixed(2)+' + '+pKaC.toFixed(2)+') = '+p],why:'כששני היונים בעלי עוצמה דומה ה-pH קרוב ל־7; יחס שונה מטה אותו לצד החומצי או הבסיסי.'}],
   notes:[same?'החומצה והבסיס הצמודים בעלי עוצמה כמעט שווה, ולכן ה-pH כמעט נייטרלי.':'החומצה והבסיס הצמודים אינם שווים בעוצמתם, ולכן ה-pH נוטה לצד החזק יותר.',
    'הקירוב תקף כששני היונים מגיבים במידה דומה, וה-pH כמעט אינו תלוי בריכוז המלח.'],
   pH:p,pOH:po,h,oh:KW/h,answerText:'pH = '+p+', pOH = '+po};
 }

 if(kind==='amphiprotic'){
  const p=(an.pka1+an.pka2)/2,h=Math.pow(10,-p);
  return {status:'ok',mode:'salt',salt,c,kind,ratio,
   species:[...spectatorSpecies,{label:'[H₃O⁺]',value:M(h),num:h},{label:'[OH⁻]',value:M(KW/h),num:KW/h}],
   steps:[...steps,
    {title:'יון אמפוטרי',lines:[an.formula+' יכול גם למסור פרוטון וגם לקבל אחד'],why:'האניון הזה הוא חומצה והבסיס הצמוד שלה בעת ובעונה אחת.'},
    {title:'ה-pH בין שני ה-pKa',lines:['pH ≈ ½(pKa₁ + pKa₂) = ½('+an.pka1.toFixed(2)+' + '+an.pka2.toFixed(2)+') = '+f2(p)],why:'הפרוטון מתחלק בין שני מצבים שכנים, ולכן ה-pH יושב ביניהם וכמעט אינו תלוי בריכוז המלח.'}],
   notes:['הקירוב תקף כשריכוז המלח גדול מ-Ka₁; בריכוז נמוך מאוד גם יינון המים משנה את התוצאה.'],
   pH:f2(p),pOH:f2(14-p),h,oh:KW/h,answerText:'pH = '+f2(p)+', pOH = '+f2(14-p)};
 }

 // One hydrolyzing ion, the other one a spectator.
 const basic=kind==='basic';
 const reacting=basic?an:cat,spectator=basic?cat:an;
 const conj=basic?acidById(an.acid):baseById(cat.base);
 const Ktable=basic?KW/conj.ka:KW/conj.kb;
 const parentTable=basic?conj.ka:conj.kb;
 // An exercise gives the constant of the acid (Ka) or base (Kb) the salt came from, so the field takes that one.
 const parentK=kGiven||parentTable;
 const K=basic?KW/parentK:KW/parentK;
 const s=basic?baseSolve(K,c):acidSolve(K,c);
 const x=s.x;
 const p=basic?f2(14+Math.log10(x)):phOf(x),po=basic?pOHof(x):f2(14+Math.log10(x));
 const leftover=Math.max(c-s.extent,0);
 const Kname=basic?'Kb':'Ka';
 const ionLabel=basic?'[OH⁻]':'[H₃O⁺]',otherLabel=basic?'[H₃O⁺]':'[OH⁻]';
 const ionValue=basic?x:KW/x,otherValue=basic?KW/x:x;
 const species=[
  {label:'['+spectator.formula+']',value:M(c*(ratio>1&&spectator===cat?ratio:1)),num:c},
  {label:'['+reacting.formula+']',value:M(leftover),num:leftover},
  {label:'['+conj.formula+']',value:M(s.extent),num:s.extent},
  {label:ionLabel,value:M(ionValue),num:ionValue},
  {label:otherLabel,value:M(otherValue),num:otherValue}
 ];
 const eq=basic?an.formula+' + H₂O ⇌ '+conj.formula+' + OH⁻':cat.formula+' + H₂O ⇌ '+conj.formula+' + H₃O⁺';
 const kLine=Kname+' = 1.0×10⁻¹⁴ / '+fmt(parentK)+' = '+fmt(K)+(kGiven?' (הקבוע שהוזן)':'');
 const stepsAll=[...steps,
  {title:'היון שמגיב עם המים',lines:[eq],why:(basic?'האניון הוא הבסיס הצמוד של חומצה חלשה, ולכן הוא מקבל פרוטון מן המים.':'הקטיון הוא החומצה הצמודה של בסיס חלש, ולכן הוא מוסר פרוטון למים.')+' '+spectator.name+' נשאר יון צופה.'},
  {title:'קבוע ההידרוליזה',lines:[basic?'Kb = Kw / Ka':'Ka = Kw / Kb',kLine],why:'הקבוע של התגובה הזו מתקבל מהקבוע של החומר הצמוד וממכפלת היונים של המים.'},
  {title:'ריכוז היון שנוצר',lines:[Kname+' = x² / (C − x)','x = √('+Kname+'·C) = '+M(s.approx)+(s.percent>5?'':' (קירוב השורש)')],why:'קירוב השורש מתאים כששיעור ההידרוליזה קטן מ־5% מריכוז המלח.'},
  ...(s.percent>5?[{title:'לא מזניחים את הירידה בריכוז',lines:['x = (−K + √(K² + 4KC)) / 2 = '+M(s.quad)],why:'שיעור ההידרוליזה הוא '+s.percent.toFixed(2)+'%, כלומר יותר מ־5%, ולכן פותרים את המשוואה הריבועית.'}]:[]),
  {title:basic?'pOH ואז pH':'pH ואז pOH',
   lines:basic?['pOH = −log('+fmt(x)+') = '+po,'pH = 14 − '+po+' = '+p]:['pH = −log('+fmt(x)+') = '+p,'pOH = 14 − '+p+' = '+po],
   why:'ב-25 °C סכום ה-pH וה-pOH הוא 14.'}
 ];
 const notes=[];
 if(s.waterMatters)notes.push('התמיסה מדוללת כל כך שיינון המים משנה את התוצאה, ולכן החישוב כולל אותו.');
 if(kGiven)notes.push('החישוב משתמש בקבוע שהוזן ('+fmt(parentK)+'). ברירת המחדל של הנושא היא '+fmt(parentTable)+'.');
 if(basic)notes.push('התמיסה בסיסית מפני שהאניון הוא בסיס, ולא מפני שהקטיון נושא מטען חיובי.');
 return {status:'ok',mode:'salt',salt,c,kind,ratio,species,steps:stepsAll,notes,pH:p,pOH:po,h:KW/x,oh:x,x,percent:s.percent,K,Ktable,
  answerText:'pH = '+p+', pOH = '+po};
}

// ---------- mode 2: how much water to reach a target pH ----------
export function volumeResult({saltId,mass,pH,kText,mText}={}){
 const salt=saltById(saltId);
 if(!salt)return {status:'empty'};
 const cat=saltCation(salt),an=saltAnion(salt);
 const kind=an.kind==='base'?'basic':cat.kind==='acid'?'acidic':an.kind==='amphiprotic'?'amphiprotic':'neutral';
 const mNum=readNumber(mass),pNum=readNumber(pH,{positive:false});
 const bad=[];
 if(mNum.why)bad.push({k:'mass',why:mNum.why});
 if(pNum.why)bad.push({k:'pH',why:pNum.why==='pos'?'num':pNum.why});
 else if(pNum.value<0||pNum.value>14)bad.push({k:'pH',why:'range'});
 if(bad.length)return {status:'invalid',bad};
 const target=pNum.value;
 if(kind==='neutral')return {status:'noanswer',why:'neutral'};
 if(kind==='amphiprotic')return {status:'noanswer',why:'amphiprotic',pH:(an.pka1+an.pka2)/2};
 const basic=kind==='basic';
 const conj=basic?acidById(an.acid):baseById(cat.base);
 const typedK=parseK(kText);
 const kGiven=Number.isFinite(typedK)&&typedK>0?typedK:null;
 const parentTable=basic?conj.ka:conj.kb;
 const parentK=kGiven||parentTable;
 const K=KW/parentK;
 if(basic&&target<=7)return {status:'noanswer',why:'side',pH:target,basic:true};
 if(!basic&&target>=7)return {status:'noanswer',why:'side',pH:target,basic:false};

 const oh=basic?Math.pow(10,-(14-target)):KW/Math.pow(10,-target);
 const h=KW/oh;
 const x=Math.max(basic?oh-h:h-oh,0);
 const C=basic?x+x*oh/K:x+x*h/K;
 const typedM=parseK(mText);
 const mm=Number.isFinite(typedM)&&typedM>0?typedM:molarMass(salt).value;
 const n=mNum.value/mm,V=n/C;
 if(!(C>0)||!Number.isFinite(V))return {status:'noanswer',why:'side',pH:target,basic};
 const steps=[
  {title:'מולים של המלח',lines:[massLine(salt),'n = '+fmt(mNum.value)+' g / '+fmt(mm,4)+' g/mol = '+fmt(n,4)+' mol'],why:'המסה המולרית מחושבת מהמסות האטומיות של היסודות.'},
  {title:'מה נדרש מה-pH',lines:basic
   ?['pH = '+target.toFixed(2),'pOH = 14 − '+target.toFixed(2)+' = '+(14-target).toFixed(2),'[OH⁻] = 10^(−'+(14-target).toFixed(2)+') = '+M(oh),'[H₃O⁺] = Kw / [OH⁻] = '+M(h)]
   :['pH = '+target.toFixed(2),'[H₃O⁺] = 10^(−'+target.toFixed(2)+') = '+M(h),'[OH⁻] = Kw / [H₃O⁺] = '+M(oh)],
   why:'מהחומציות הרצויה מקבלים את ריכוזי היונים בתמיסה.'},
  {title:'ריכוז המלח שנדרש',lines:[(basic?'x = [OH⁻] − [H₃O⁺] = ':'x = [H₃O⁺] − [OH⁻] = ')+M(x),(basic?'Kb = Kw / Ka = 1.0×10⁻¹⁴ / ':'Ka = Kw / Kb = 1.0×10⁻¹⁴ / ')+fmt(parentK)+' = '+fmt(K),'K = x·'+(basic?'[OH⁻]':'[H₃O⁺]')+' / (C − x)',(basic?'C = x + x·[OH⁻] / Kb = ':'C = x + x·[H₃O⁺] / Ka = ')+M(C)],
   why:'מביטוי שיווי המשקל מבודדים את ריכוז המלח הכולל.'},
  {title:'נפח התמיסה',lines:['V = n / C = '+fmt(n,4)+' mol / '+fmt(C,4)+' M = '+fmt(V,4)+' L'],why:'נפח התמיסה הסופית. בהנחה שנפח המוצק ושינוי הנפח בהמסה זניחים, זה גם בקירוב נפח המים.'}
 ];
 return {status:'ok',mode:'volume',salt,mass:mNum.value,n,C,V,pH:target.toFixed(2),pOH:(14-target).toFixed(2),K,steps,
  notes:['המלח מוצק, ולכן הנפח המחושב הוא נפח התמיסה ולא נפח המים בלבד.'],
  answerText:'V = '+fmt(V,3)+' L'};
}

// ---------- mode 3: a weak acid solution ----------
export function acidResult({acidId,conc,kText}={}){
 const acid=acidById(acidId);
 if(!acid)return {status:'empty'};
 const cNum=readNumber(conc);
 if(cNum.why)return {status:'invalid',bad:[{k:'c',why:cNum.why}]};
 const c=cNum.value;
 const typedK=parseK(kText);
 const K=Number.isFinite(typedK)&&typedK>0?typedK:acid.ka;
 const s=acidSolve(K,c);
 const x=s.x,p=phOf(x),po=pOHof(KW/x);
 const steps=[
  {title:'חומצה חלשה מתפרקת חלקית',lines:[acid.formula+' + H₂O ⇌ '+acid.ion+' + H₃O⁺'],why:'רק חלק מן המולקולות מוסרות פרוטון, ולכן ריכוז החומצה יורד ב-x.'},
  {title:'קבוע היינון',lines:['Ka = x² / (C − x) = '+fmt(K),'x = √(Ka·C) = '+M(s.approx)+(s.percent>5?'':' (קירוב השורש)')],why:'קירוב השורש מתאים כששיעור היינון קטן מ־5%.'},
  ...(s.percent>5?[{title:'לא מזניחים את x במכנה',lines:['x = (−Ka + √(Ka² + 4KaC)) / 2 = '+M(s.quad)],why:'שיעור היינון הוא '+s.percent.toFixed(2)+'%, ולכן פותרים את המשוואה הריבועית.'}]:[]),
  {title:'pH ו-pOH',lines:['pH = −log('+fmt(x)+') = '+p,'pOH = 14 − '+p+' = '+po],why:'סכום ה-pH וה-pOH הוא 14 ב-25 °C.'},
  {title:'ריכוזים בשיווי משקל',lines:['['+acid.formula+'] = '+M(c-s.extent),'['+acid.ion+'] = '+M(s.extent),'[H₃O⁺] = '+M(x),'[OH⁻] = '+M(KW/x)],why:'ה-x שנוצר הוא גם ריכוז האניון וגם ריכוז ההידרוניום.'}
 ];
 const notes=['שיעור היינון: '+s.percent.toFixed(2)+'% של החומצה.'];
 if(s.waterMatters)notes.push('התמיסה מדוללת כל כך שיינון המים משנה את התוצאה, ולכן החישוב כולל אותו.');
 return {status:'ok',mode:'acid',acid,c,K,percent:s.percent,species:[
  {label:'['+acid.formula+']',value:M(c-s.extent),num:c-s.extent},
  {label:'['+acid.ion+']',value:M(s.extent),num:s.extent},
  {label:'[H₃O⁺]',value:M(x),num:x},{label:'[OH⁻]',value:M(KW/x),num:KW/x}],steps,notes,pH:p,pOH:po,h:x,oh:KW/x,
  answerText:'pH = '+p+', pOH = '+po};
}

// ---------- mode 4: a weak acid mixed with a strong base ----------
export const STRONG_BASES=[
 {id:'NaOH',formula:'NaOH',ion:'Na⁺',name:'נתרן הידרוקסידי'},
 {id:'KOH',formula:'KOH',ion:'K⁺',name:'אשלגן הידרוקסידי'}
];
export function mixResult({acidId,acidC,acidV,baseV,baseC,baseId='NaOH',kText}={}){
 const acid=acidById(acidId);
 if(!acid)return {status:'empty'};
 const strongBase=STRONG_BASES.find(b=>b.id===baseId)||STRONG_BASES[0];
 const nums={acidC:readNumber(acidC),acidV:readNumber(acidV),baseV:readNumber(baseV),baseC:readNumber(baseC)};
 const bad=Object.entries(nums).filter(([,v])=>v.why).map(([k,v])=>({k,why:v.why}));
 if(bad.length)return {status:'invalid',bad};
 const typedK=parseK(kText);
 const K=Number.isFinite(typedK)&&typedK>0?typedK:acid.ka;
 const na=nums.acidC.value*nums.acidV.value/1000,nb=nums.baseC.value*nums.baseV.value/1000;
 const Vtot=(nums.acidV.value+nums.baseV.value)/1000;
 const steps=[{title:'מולים בכל תמיסה',lines:[
  'n('+acid.formula+') = '+fmt(nums.acidC.value)+' M × '+fmt(nums.acidV.value/1000)+' L = '+fmt(na,4)+' mol',
  'n(OH⁻) = '+fmt(nums.baseC.value)+' M × '+fmt(nums.baseV.value/1000)+' L = '+fmt(nb,4)+' mol'],why:'מחשבים מולים לפני הערבוב, כי הנפח משתנה והמולים לא.'},
  {title:'סתירה',lines:[acid.formula+' + OH⁻ → '+acid.ion+' + H₂O'],why:'חומצה ובסיס חזק נצרכים ביחס 1:1, עד שאחד מהם נגמר.'}];

 if(Math.abs(na-nb)/Math.max(na,nb)<0.005){
  const c=na/Vtot;
  const s=baseSolve(KW/K,c);
  const p=f2(14+Math.log10(s.x)),po=pOHof(s.x);
  return {status:'ok',mode:'mix',case:'equivalence',acid,strongBase,na,nb,Vtot,c,K,
   species:[{label:'['+strongBase.ion+']',value:M(c),num:c},{label:'['+acid.ion+']',value:M(c-s.extent),num:c-s.extent},{label:'['+acid.formula+']',value:M(s.extent),num:s.extent},{label:'[OH⁻]',value:M(s.x),num:s.x},{label:'[H₃O⁺]',value:M(KW/s.x),num:KW/s.x}],
   steps:[...steps,
    {title:'בנקודת השקילות נוצר מלח',lines:['n(חומצה) = n(OH⁻), ולכן כל החומצה הפכה לאניון','C = '+fmt(na,4)+' mol / '+fmt(Vtot)+' L = '+M(c)],why:'אין עודף חומצה או בסיס חזק; את ה-pH קובע המלח שנוצר.'},
    {title:'הידרוליזה של האניון',lines:[acid.ion+' + H₂O ⇌ '+acid.formula+' + OH⁻','Kb = Kw / Ka = 1.0×10⁻¹⁴ / '+fmt(K)+' = '+fmt(KW/K),'x = √(Kb·C) = '+M(s.approx)],why:'האניון הוא הבסיס הצמוד של חומצה חלשה, ולכן התמיסה בסיסית ולא נייטרלית.'},
    ...(s.percent>5?[{title:'לא מזניחים את x',lines:['x = (−Kb + √(Kb² + 4KbC)) / 2 = '+M(s.quad)],why:'שיעור ההידרוליזה הוא '+s.percent.toFixed(2)+'%, ולכן פותרים את המשוואה הריבועית.'}]:[]),
    {title:'pH ו-pOH',lines:['pOH = −log('+fmt(s.x)+') = '+po,'pH = 14 − '+po+' = '+p],why:'מההידרוקסיד עוברים ל-pH.'}],
   pH:p,pOH:po,h:KW/s.x,oh:s.x,
   notes:['בנקודת השקילות של חומצה חלשה עם בסיס חזק ה-pH בסיסי, ולא 7.'],
   answerText:'pH = '+p+', pOH = '+po};
 }
 if(nb>na){
  const oh=(nb-na)/Vtot,h=KW/oh,p=phOf(h),po=pOHof(oh);
  return {status:'ok',mode:'mix',case:'base',acid,strongBase,na,nb,Vtot,K,
   species:[{label:'[OH⁻]',value:M(oh),num:oh},{label:'[H₃O⁺]',value:M(h),num:h}],
   steps:[...steps,{title:'עודף בסיס חזק',lines:['n(OH⁻) בעודף = '+fmt(nb-na,4)+' mol','[OH⁻] = '+fmt(nb-na,4)+' / '+fmt(Vtot)+' = '+M(oh),'pOH = '+po,'pH = '+p],why:'הבסיס החזק שנשאר קובע את ה-pH; ההידרוליזה של האניון זניחה לידו.'}],
   pH:p,pOH:po,h,oh,notes:['הבסיס החזק שבעודף מדכא את ההידרוליזה של האניון.'],answerText:'pH = '+p+', pOH = '+po};
 }
 const nA=na-nb,cA=nA/Vtot,cB=nb/Vtot;
 const p=(-Math.log10(K)+Math.log10(cB/cA)).toFixed(2);
 const h=Math.pow(10,-Number(p));
 return {status:'ok',mode:'mix',case:'buffer',acid,strongBase,na,nb,Vtot,K,
  species:[{label:'['+acid.formula+']',value:M(cA),num:cA},{label:'['+acid.ion+']',value:M(cB),num:cB},{label:'[H₃O⁺]',value:M(h),num:h},{label:'[OH⁻]',value:M(KW/h),num:KW/h}],
  steps:[...steps,
   {title:'עודף חומצה: נוצר בופר',lines:['נשארו '+fmt(nA,4)+' מול חומצה ו־'+fmt(nb,4)+' מול אניון','pH = pKa + log([A⁻]/[HA]) = '+(-Math.log10(K)).toFixed(2)+' + log('+fmt(cB/cA,3)+') = '+p],why:'תערובת של חומצה חלשה והבסיס הצמוד שלה היא בופר.'},
   {title:'ריכוזים',lines:['[HA] = '+fmt(nA,4)+' / '+fmt(Vtot)+' = '+M(cA),'[A⁻] = '+fmt(nb,4)+' / '+fmt(Vtot)+' = '+M(cB)],why:'שני הריכוזים מחושבים בנפח הכולל של התערובת.'}],
  pH:p,pOH:(14-Number(p)).toFixed(2),h,oh:KW/h,
  notes:['זהו קירוב הנדרסון־האסלבלך; הוא מתאים כשהריכוזים גדולים מריכוזי היונים בתמיסה.'],
  answerText:'pH = '+p};
}

// ---------- route and sharing ----------
const clampNum=(v,lo,hi)=>{const n=parseNum(v);return Number.isFinite(n)&&n>=lo&&n<=hi?n:null};
const segNum=(v,lo,hi)=>{const n=clampNum(v,lo,hi);return n==null?null:String(n)};
export function parseAcidBase(segments){
 const [mode,id,...rest]=segments;
 const saltIds=SALTS.map(s=>s.id),acidIds=ACIDS.map(a=>a.id);
 if(!mode)return {tool:'acid-base',mode:'salt',saltId:'CH3COONa',conc:'0.20'};
 if(mode==='salt'&&saltIds.includes(id))return {tool:'acid-base',mode:'salt',saltId:id,conc:segNum(rest[0],1e-9,5)??'0.20'};
 if(mode==='acid'&&acidIds.includes(id))return {tool:'acid-base',mode:'acid',acidId:id,conc:segNum(rest[0],1e-9,5)??'0.050'};
 if(mode==='volume'&&saltIds.includes(id)){
  const mass=segNum(rest[0],1e-6,1e6),pH=segNum(rest[1],0,14);
  return {tool:'acid-base',mode:'volume',saltId:id,mass:mass??'',pH:pH??''};
 }
 if(mode==='mix'&&acidIds.includes(id))return {tool:'acid-base',mode:'mix',acidId:id,
  acidC:segNum(rest[0],1e-9,5)??'0.10',acidV:segNum(rest[1],1e-6,1e6)??'100',
  baseV:segNum(rest[2],1e-6,1e6)??'100',baseC:segNum(rest[3],1e-9,5)??'0.10'};
 return {tool:'acid-base'};
}
export function acidBasePath(state){
 const num=v=>{const n=parseNum(v);return Number.isFinite(n)?String(n):''};
 const salt=state.saltId&&saltById(state.saltId),acid=state.acidId&&acidById(state.acidId);
 if(state.mode==='acid'&&acid&&num(state.conc))return 'tools/acid-base/acid/'+acid.id+'/'+num(state.conc);
 if(state.mode==='volume'&&salt&&num(state.mass)&&num(state.pH))return 'tools/acid-base/volume/'+salt.id+'/'+num(state.mass)+'/'+num(state.pH);
 if(state.mode==='mix'&&acid&&num(state.acidC)&&num(state.acidV)&&num(state.baseV)&&num(state.baseC))return 'tools/acid-base/mix/'+acid.id+'/'+num(state.acidC)+'/'+num(state.acidV)+'/'+num(state.baseV)+'/'+num(state.baseC);
 if(salt&&num(state.conc))return 'tools/acid-base/salt/'+salt.id+'/'+num(state.conc);
 return 'tools/acid-base';
}
