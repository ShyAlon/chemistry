// Real gas calculator, van der Waals: (P + a n²/V²)(V − nb) = nRT, Z = PV/(nRT). V is the total volume.
import {R,fmt,parseNum,looksThousands,unitOf,toBase,convLine,UNITS,BASE} from './gas-logic.js';
export const KNOWN_GASES=[
 // a and b as given in the course exercises, in L²·atm/mol² and L/mol.
 {id:'co2',label:'CO₂',a:'3.592',b:'0.04267'},
 {id:'he',label:'He',a:'0.0341',b:'0.0237'},
 {id:'nh3',label:'NH₃',a:'4.170',b:'0.03707'}
];
export const MODES=[{id:'pz',label:'לחץ ומקדם דחיסות'},{id:'a',label:'הקבוע a ממקדם דחיסות'},{id:'n',label:'n מלחץ מדוד'}];
export const REAL_UNITS={v:UNITS.v,n:UNITS.n,t:UNITS.t,p:UNITS.p};
export const DEFAULT_REAL_UNITS={v:'L',n:'mol',t:'K',p:'atm'};
export const REAL_EXAMPLES=[
 {id:'co2',label:'P של CO₂ ב־300 K',mode:'pz',vals:{n:'1',v:'1',t:'300',a:'3.592',b:'0.04267'},units:{v:'L',n:'mol',t:'K'},molar:''},
 {id:'nh3',label:'n של NH₃ מ־3.72 atm',mode:'n',vals:{p:'3.72',v:'8.50',t:'297.15',a:'4.170',b:'0.03707'},units:{v:'L',n:'mol',t:'K',p:'atm'},molar:''},
 {id:'a',label:'a מ־Z = 0.950',mode:'a',vals:{n:'0.500',v:'1',t:'300',b:'0.0400',z:'0.950'},units:{v:'L',n:'mol',t:'K'},molar:''}
];
const SYMS={n:'n',v:'V',t:'T',a:'a',b:'b',z:'Z',p:'P'};
const BAD_NAMES={p:'לחץ',n:'כמות חומר',v:'נפח',t:'טמפרטורה',a:'a',b:'b',z:'מקדם דחיסות',molar:'מסה מולרית'};
export {BAD_NAMES};
const needed=mode=>mode==='a'?['n','v','t','b','z']:mode==='n'?['p','v','t','a','b']:['n','v','t','a','b'];

// P(n) from the van der Waals equation, V total volume.
const pOf=(n,V,T,a,b)=>n*R*T/(V-n*b)-a*n*n/(V*V);
// All n in (0, V/b) with P(n) = Pm, found by scanning for sign changes and halving the interval.
export function solveN(Pm,V,T,a,b){
 const top=V/b,roots=[];
 // P(0) = 0 < Pm, so the first sign change is always found: start near 0 with log-spaced points, then a linear scan.
 const xs=[];
 for(let i=0;i<=600;i++)xs.push(top*Math.pow(10,-12+9*i/600));
 for(let i=1;i<4000;i++)xs.push(top*(0.001+0.999*i/4000));
 let x0=xs[0],g0=pOf(x0,V,T,a,b)-Pm;
 for(let i=1;i<xs.length;i++){
  const x1=xs[i],g1=pOf(x1,V,T,a,b)-Pm;
  if(g0*g1<0){let lo=x0,hi=x1,glo=g0;for(let k=0;k<300;k++){const mid=(lo+hi)/2,gm=pOf(mid,V,T,a,b)-Pm;if(gm*glo<=0)hi=mid;else{lo=mid;glo=gm}}roots.push((lo+hi)/2)}
  x0=x1;g0=g1;
 }
 return roots.filter(r=>Math.abs(pOf(r,V,T,a,b)-Pm)<=1e-6*Pm);
}
function nResult(input){
 const {vals={},units=DEFAULT_REAL_UNITS}=input,mode='n';
 const keys=needed(mode);
 const typed=keys.filter(k=>String(vals[k]??'').trim()!=='');
 if(!typed.length)return {status:'empty',mode};
 const missing=keys.filter(k=>!typed.includes(k));
 if(missing.length)return {status:'need',mode,missing};
 const bad=[],num={};
 for(const k of keys){
  const v=parseNum(vals[k]);
  if(!Number.isFinite(v)||looksThousands(vals[k])){bad.push({k,why:looksThousands(vals[k])?'thousands':'num'});continue}
  if(k==='t'){if(toBase('t',v,units.t)<=0)bad.push({k,why:'zero'})}
  else if(v<=0)bad.push({k,why:'pos'});
  num[k]=v;
 }
 if(bad.length)return {status:'invalid',mode,bad};
 const pu=units.p||'atm';
 const P=toBase('p',num.p,pu),V=toBase('v',num.v,units.v),T=toBase('t',num.t,units.t),a=num.a,b=num.b;
 const roots=solveN(P,V,T,a,b);
 if(!roots.length)return {status:'invalid',mode,bad:[{k:'p',why:'noroot'}]};
 const n=roots[0],top=V/b,n0=P*V/(R*T),free=V-n*b;
 const conv=[['p',P],['v',V],['t',T]].filter(([k])=>(k==='p'?pu:units[k])!==BASE[k]).map(([k,x])=>convLine(k,num[k],k==='p'?pu:units[k],x));
 // Show hand iteration only if the initial guess and every iterate stay physical
 // and it reaches the already selected numerical root at a relative tolerance.
 const physical=x=>Number.isFinite(x)&&x>0&&x<top&&V-x*b>0;
 const it=[];let x=n0,conv_ok=false;
 if(physical(x))for(let i=0;i<60;i++){
  x=(P+a*x*x/(V*V))*(V-x*b)/(R*T);
  if(!physical(x))break;
  if(i<3)it.push(x);
  if(Math.abs(x-n)/n<=1e-9){conv_ok=true;break}
 }
 const c3=a*b/(V*V),c2=-a/V,c1=R*T+P*b,c0=-P*V;
 const initialPressure=P+a*n0*n0/(V*V),initialFree=V-n0*b;
 const coefficients=[
  `(ab / V²) = (${fmt(a)} L²·atm/mol² × ${fmt(b)} L/mol) / (${fmt(V)} L)² = ${fmt(c3)} L·atm/mol³`,
  `−(a / V) = −(${fmt(a)} L²·atm/mol²) / (${fmt(V)} L) = ${fmt(c2)} L·atm/mol²`,
  `RT + Pb = (${R} L·atm/(mol·K) × ${fmt(T)} K) + (${fmt(P)} atm × ${fmt(b)} L/mol) = ${fmt(c1)} L·atm/mol`,
  `−PV = −(${fmt(P)} atm × ${fmt(V)} L) = ${fmt(c0)} L·atm`
 ];
 const firstIteration=()=>[
  `P + an₀² / V² = ${fmt(P)} atm + (${fmt(a)} L²·atm/mol² × (${fmt(n0)} mol)²) / (${fmt(V)} L)² = ${fmt(initialPressure)} atm`,
  `V − n₀b = ${fmt(V)} L − ${fmt(n0)} mol × ${fmt(b)} L/mol = ${fmt(initialFree)} L`,
  `n₁ = (${fmt(initialPressure)} atm × ${fmt(initialFree)} L) / (${R} L·atm/(mol·K) × ${fmt(T)} K) = ${fmt(it[0])} mol`
 ];
 const Pchk=pOf(n,V,T,a,b),Z=P*V/(n*R*T);
 const steps=[
  {title:'הנוסחה והנעלם',lines:['(P + an² / V²)(V − nb) = nRT','(ab / V²)n³ − (a / V)n² + (RT + Pb)n − PV = 0',`R = ${R} L·atm/(mol·K)`],why:'n מופיע בשני מקומות, ולכן המשוואה מעוקבת ב־n ואי אפשר לבודד אותו בצעד אחד. פותחים סוגריים ומעבירים הכול לצד אחד.'},
  {title:'ממירים ליחידות של R',lines:conv.length?conv:['כל הערכים כבר ביחידות של R'],why:'לחץ באטמוספרות, נפח בליטרים וטמפרטורה בקלווין. a ו־b כבר ב־L²·atm/mol² וב־L/mol.'},
  {title:'ניחוש התחלתי מגז אידיאלי',lines:[`n₀ = PV / (RT) = (${fmt(P)} atm × ${fmt(V)} L) / (${R} L·atm/(mol·K) × ${fmt(T)} K) = ${fmt(n0)} mol`],why:'מתחילים מכמות החומר שהייתה יוצאת אילו הגז היה אידיאלי. זו נקודת התחלה לבדיקה, לא תוצאה של מודל ואן דר ואלס.'},
  {title:'מציבים במשוואה המעוקבת',lines:[...coefficients,`${fmt(c3)} n³ ${c2<0?'−':'+'} ${fmt(Math.abs(c2))} n² + ${fmt(c1)} n ${c0<0?'−':'+'} ${fmt(Math.abs(c0))} = 0`],why:'המקדמים מוצגים אחרי ההצבה ובעיגול. נשאר למצוא את כמות החומר.'},
  ...(conv_ok?[{title:'פותרים בהצבות חוזרות',lines:['n = (P + an² / V²)(V − nb) / (RT)',...firstIteration(),...it.slice(1).map((v,i)=>`n${'₂₃'[i]} = ${fmt(v)} mol`),'ממשיכים עד שהערך מפסיק להשתנות'],why:'במקרה הזה ההצבות מתכנסות לפתרון. הערכים המוצגים מעוגלים.'}]:[{title:'הצבות חוזרות',lines:['ההצבות החוזרות לא נתנו תוצאה שימושית.'],why:'הכלי מוצא את הפתרון בשיטה נומרית במקום להסתמך על ההצבות.'}]),
  {title:'התוצאה',lines:[`n = ${fmt(n,4)} mol`,`V − nb = ${fmt(V)} L − ${fmt(n)} mol × ${fmt(b)} L/mol = ${fmt(free)} L`,...(roots.length>1?[`פתרונות נוספים של המשוואה: ${roots.slice(1).map(r=>fmt(r,4)).join(', ')} mol`]:[])],why:'הכלי מוצא את הפתרון של המשוואה בשיטה נומרית, בלי להסתמך על מספר הסיבובים בהצבות החוזרות.'+(roots.length>1?' בטמפרטורה הזאת למשוואה יש כמה פתרונות מתמטיים. הפתרון הקטן הוא מצב של גז. הגדולים הם צפיפות של נוזל או מצב לא יציב, ולכן לא משתמשים בהם.':'')},
  {title:'בדיקה',lines:[`P = nRT / (V − nb) − an² / V² = ${fmt(Pchk,6)} atm`,`הלחץ שנתנו: ${fmt(P)} atm`,`Z = PV / (nRT) = ${fmt(Z,4)}`],why:'מציבים את n בחזרה בנוסחת הלחץ. אם יוצא הלחץ שנתנו, n נכון.'}
 ];
 return {status:'ok',mode,answer:n,unit:'mol',roots,Z,n0,iterations:conv_ok,answerText:`n = ${fmt(n,4)} mol`,warn:roots.length>1?'multi':'',steps};
}

export function realGasResult(input){
 const {mode,vals={},units=DEFAULT_REAL_UNITS,molar:molarTxt=''}=input;
 if(!MODES.some(m=>m.id===mode))return {status:'empty'};
 if(mode==='n')return nResult(input);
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
   {title:'לחץ אידיאלי ומקדם דחיסות',lines:[`P(ideal) = nRT / V = ${fmt(Pid)} atm`,`Z = PV / (nRT) = (${fmt(P,6)} atm × ${fmt(V)} L) / (${fmt(n)} mol × ${R} L·atm/(mol·K) × ${fmt(T)} K) = ${fmt(Z,4)}`],why:'Z קטן מ־1 כשהמשיכה חשובה יותר, וגדול מ־1 כשהנפח המולקולרי חשוב יותר.'}
  ]};
}
