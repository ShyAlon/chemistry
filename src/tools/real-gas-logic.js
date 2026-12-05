// Real gas calculator, van der Waals: (P + a n²/V²)(V − nb) = nRT, Z = PV/(nRT). V is the total volume.
import {R,fmt,parseNum,looksThousands,unitOf,toBase,convLine,UNITS,BASE} from './gas-logic.js';
export const KNOWN_GASES=[
 // a and b as given in the course exercises, in L²·atm/mol² and L/mol.
 {id:'co2',label:'CO₂',a:'3.592',b:'0.04267'},
 {id:'he',label:'He',a:'0.0341',b:'0.0237'},
 {id:'nh3',label:'NH₃',a:'4.170',b:'0.03707'}
];
export const MODES=[{id:'pz',label:'לחץ ומקדם דחיסות'},{id:'a',label:'הקבוע a ממקדם דחיסות'}];
export const REAL_UNITS={v:UNITS.v,n:UNITS.n,t:UNITS.t};
export const DEFAULT_REAL_UNITS={v:'L',n:'mol',t:'K'};
export const REAL_EXAMPLES=[
 {id:'co2',label:'P של CO₂ ב־300 K',mode:'pz',vals:{n:'1',v:'1',t:'300',a:'3.592',b:'0.04267'},units:{v:'L',n:'mol',t:'K'},molar:''},
 {id:'a',label:'a מ־Z = 0.950',mode:'a',vals:{n:'0.500',v:'1',t:'300',b:'0.0400',z:'0.950'},units:{v:'L',n:'mol',t:'K'},molar:''}
];
const SYMS={n:'n',v:'V',t:'T',a:'a',b:'b',z:'Z'};
const BAD_NAMES={n:'כמות חומר',v:'נפח',t:'טמפרטורה',a:'a',b:'b',z:'מקדם דחיסות',molar:'מסה מולרית'};
export {BAD_NAMES};
const needed=mode=>mode==='a'?['n','v','t','b','z']:['n','v','t','a','b'];

export function realGasResult(input){
 const {mode,vals={},units=DEFAULT_REAL_UNITS,molar:molarTxt=''}=input;
 if(!MODES.some(m=>m.id===mode))return {status:'empty'};
 const keys=needed(mode);
 const typed=keys.filter(k=>String(vals[k]??'').trim()!=='');
 if(!typed.length)return {status:'empty',mode};
 const missing=keys.filter(k=>!typed.includes(k));
 if(missing.length)return {status:'need',mode,missing};
 const needsMolar=unitOf('n',units.n).molar;
 const bad=[],num={};
 for(const k of keys){
  const v=parseNum(vals[k]);
  if(!Number.isFinite(v)||looksThousands(vals[k])){bad.push({k,why:looksThousands(vals[k])?'thousands':'num'});continue}
  if(k==='t'){if(toBase('t',v,units.t)<=0)bad.push({k,why:'zero'})}
  else if(v<=0)bad.push({k,why:'pos'});
  num[k]=v;
 }
 let molar=NaN;
 if(needsMolar){molar=parseNum(molarTxt);const e=String(molarTxt).trim()==='';
  if(e||!Number.isFinite(molar)||looksThousands(molarTxt)||molar<=0)bad.push({k:'molar',why:e?'need':looksThousands(molarTxt)?'thousands':!Number.isFinite(molar)?'num':'pos'})}
 if(bad.length)return {status:'invalid',mode,bad};
 const n=toBase('n',num.n,units.n,molar),V=toBase('v',num.v,units.v),T=toBase('t',num.t,units.t),b=num.b;
 const free=V-n*b;
 if(free<=0)return {status:'invalid',mode,bad:[{k:'v',why:'nb'}]};
 const conv=[['n',n],['v',V],['t',T]].filter(([k])=>units[k]!==BASE[k]).map(([k,x])=>convLine(k,num[k],units[k],x,molar));
 const convStep={title:'ממירים ליחידות של R',lines:conv.length?conv:['כל הערכים כבר ביחידות של R'],why:'נפח בליטרים, כמות חומר במולים וטמפרטורה בקלווין. a ביחידות של L²·atm/mol² ו־b ביחידות של L/mol.'};
 const freeStep={title:'הנפח הפנוי',lines:[`V − nb = ${fmt(V)} L − ${fmt(n)} mol × ${fmt(b)} L/mol = ${fmt(free)} L`],why:'המולקולות תופסות נפח, ולכן הנפח שהן יכולות לנוע בו קטן מ־V. הוא חייב להיות חיובי.'};
 if(mode==='a'){
  const Z=num.z,ratio=V/free,diff=ratio-Z,a=diff*V*R*T/n;
  if(!(a>0))return {status:'invalid',mode,bad:[{k:'z',why:'range',bound:ratio}]};
  return {status:'ok',mode,answer:a,unit:'L²·atm/mol²',answerText:`a = ${fmt(a,4)} L²·atm/mol²`,
   steps:[
    {title:'הנוסחה והנעלם',lines:['Z = V / (V − nb) − an / (VRT)','a = (V / (V − nb) − Z) × VRT / n',`R = ${R} L·atm/(mol·K)`],why:'מבודדים את a ממקדם הדחיסות של ואן דר ואלס. V הוא הנפח הכולל.'},
    convStep,freeStep,
    {title:'היחס בין הנפחים',lines:[`V / (V − nb) = ${fmt(V)} L / ${fmt(free)} L = ${fmt(ratio)}`,`V / (V − nb) − Z = ${fmt(ratio)} − ${fmt(Z)} = ${fmt(diff)}`],why:'ההפרש הזה שווה לאיבר המשיכה an / (VRT), ולכן הוא חייב להיות חיובי.'},
    {title:'מציבים ומחשבים',lines:[`a = ${fmt(diff)} × (${fmt(V)} L × ${R} L·atm/(mol·K) × ${fmt(T)} K) / ${fmt(n)} mol`,`a = ${fmt(a,4)} L²·atm/mol²`],why:'היחידות מצטמצמות ל־L²·atm/mol².'}
   ]};
 }
 const a=num.a,rep=n*R*T/free,att=a*n*n/(V*V),P=rep-att,Pid=n*R*T/V,Z=P*V/(n*R*T);
 return {
  status:'ok',mode,warn:P>0?'':'negative',answer:P,unit:'atm',Pideal:Pid,Z,answerText:`P = ${fmt(P,4)} atm, Z = ${fmt(Z,4)}`,
  steps:[
   {title:'הנוסחה',lines:['(P + an² / V²)(V − nb) = nRT','P = nRT / (V − nb) − an² / V²',`R = ${R} L·atm/(mol·K)`],why:'איבר ראשון: הדחייה בין המולקולות (הנפח שלהן). איבר שני: המשיכה ביניהן, שמקטינה את הלחץ.'},
   convStep,freeStep,
   {title:'איבר הדחייה',lines:[`nRT / (V − nb) = (${fmt(n)} mol × ${R} L·atm/(mol·K) × ${fmt(T)} K) / ${fmt(free)} L = ${fmt(rep)} atm`],why:'זה הלחץ אם יש רק נפח מולקולרי, בלי משיכה.'},
   {title:'איבר המשיכה',lines:[`an² / V² = (${fmt(a)} L²·atm/mol² × (${fmt(n)} mol)²) / (${fmt(V)} L)² = ${fmt(att)} atm`],why:'המשיכה בין המולקולות מורידה את הלחץ.'},
   {title:'הלחץ',lines:[`P = ${fmt(rep)} atm − ${fmt(att)} atm = ${fmt(P,4)} atm`],why:'לשם השוואה, לגז אידיאלי הלחץ היה nRT / V.'},
   {title:'לחץ אידיאלי ומקדם דחיסות',lines:[`P אידיאלי = nRT / V = ${fmt(Pid)} atm`,`Z = PV / (nRT) = (${fmt(P,6)} atm × ${fmt(V)} L) / (${fmt(n)} mol × ${R} L·atm/(mol·K) × ${fmt(T)} K) = ${fmt(Z,4)}`],why:'Z קטן מ־1 כשהמשיכה חשובה יותר, וגדול מ־1 כשהנפח המולקולרי חשוב יותר.'}
  ]};
}
