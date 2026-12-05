// Ideal gas calculator: PV = nRT with R = 0.08206 L·atm/(mol·K). Every value is converted to atm, L, mol and K first.
export const R=0.08206;
export const VARS=['p','v','n','t'];
export const SYM={p:'P',v:'V',n:'n',t:'T'};
export const NAMES={p:'לחץ',v:'נפח',n:'כמות חומר',t:'טמפרטורה'};
// base = value * mul, or value / div, or value + add (Celsius). "molar" means grams divided by the molar mass.
export const UNITS={
 p:[{u:'atm',mul:1},{u:'bar',mul:0.986923},{u:'kPa',div:101.325},{u:'mmHg',div:760}],
 v:[{u:'L',mul:1},{u:'mL',div:1000}],
 n:[{u:'mol',mul:1},{u:'g',molar:true}],
 t:[{u:'K',mul:1},{u:'°C',add:273.15}]
};
export const BASE={p:'atm',v:'L',n:'mol',t:'K'};
export const DEFAULT_UNITS={p:'atm',v:'L',n:'mol',t:'K'};
export const EXAMPLES=[
 {id:'stp',label:'V ב־0 °C וב־1 atm',unknown:'v',vals:{p:'1',n:'1',t:'0'},units:{p:'atm',v:'L',n:'mol',t:'°C'},molar:''},
 {id:'tank',label:'P במכל של 5 L',unknown:'p',vals:{v:'5',n:'2',t:'300'},units:{p:'atm',v:'L',n:'mol',t:'K'},molar:''},
 {id:'grams',label:'V מגרמים של O₂',unknown:'v',vals:{p:'760',n:'16',t:'25'},units:{p:'mmHg',v:'L',n:'g',t:'°C'},molar:'32'}
];

const SUP={'0':'⁰','1':'¹','2':'²','3':'³','4':'⁴','5':'⁵','6':'⁶','7':'⁷','8':'⁸','9':'⁹','-':'⁻'};
export function fmt(x,sig=6){
 if(x===0)return '0';
 if(x<0)return '−'+fmt(-x,sig);
 const a=Math.abs(x);
 if(a>=1e5||a<1e-3){
  const [m,e]=x.toExponential(sig-1).split('e');
  return `${m.includes('.')?m.replace(/0+$/,'').replace(/\.$/,''):m}×10${String(+e).split('').map(c=>SUP[c]||'').join('')}`;
 }
 return String(Number(x.toPrecision(sig)));
}
export function parseNum(s){
 const t=String(s??'').trim().replace(',','.');
 return /^[+-]?(\d+\.?\d*|\.\d+)(e[+-]?\d+)?$/i.test(t)?Number(t):NaN;
}
// A comma followed by exactly three digits after a non-zero integer part (a leading zero cannot be thousands), a dot-thousands-comma-decimal number, or a space between digit groups, looks like a thousands separator. It is rejected, not guessed.
export const looksThousands=s=>{const t=String(s??'').trim();return /(?:^|[^\d.,])[1-9]\d*,\d{3}(?!\d)/.test(t)||/\d,\d{3},\d{3}/.test(t)||/\d\.\d{3},\d/.test(t)||/^[+-]?\d{1,3}( \d{3})+([.,]\d+)?$/.test(t)};
const badWhy=s=>looksThousands(s)?'thousands':'num';
export const unitOf=(k,u)=>UNITS[k].find(x=>x.u===u)||UNITS[k][0];
export const toBase=(k,val,un,molar)=>{const d=unitOf(k,un);return d.add!==undefined?val+d.add:d.molar?val/molar:d.div?val/d.div:val*(d.mul??1)};
const fromBase=(k,b,un,molar)=>{const d=unitOf(k,un);return d.add!==undefined?b-d.add:d.molar?b*molar:d.div?b*d.div:b/(d.mul??1)};
// "V = 250 mL ÷ 1000 = 0.25 L"
export function convLine(k,val,un,base,molar){
 const d=unitOf(k,un);
 const op=d.add!==undefined?` + ${d.add}`:d.molar?` ÷ ${fmt(molar)} g/mol`:d.div?` ÷ ${d.div}`:` × ${d.mul}`;
 return `${SYM[k]} = ${fmt(val)} ${un}${op} = ${fmt(base)} ${BASE[k]}`;
}
const FORMULA={p:'P = nRT / V',v:'V = nRT / P',n:'n = PV / RT',t:'T = PV / nR'};

// input: {unknown, vals:{p,v,n,t} as typed text, units:{p,v,n,t}, molar:'text'}
export function gasResult(input){
 const {unknown,vals={},units=DEFAULT_UNITS}=input;
 const molarTxt=input.molar??'';
 if(!VARS.includes(unknown))return {status:'empty'};
 const known=VARS.filter(k=>k!==unknown);
 const typed=known.filter(k=>String(vals[k]??'').trim()!=='');
 const needsMolar=VARS.some(k=>(k===unknown||typed.includes(k))&&unitOf(k,units[k]).molar);
 if(!typed.length&&!(needsMolar&&String(molarTxt).trim()!==''))return {status:'empty',unknown};
 const missing=known.filter(k=>!typed.includes(k));
 if(missing.length)return {status:'need',unknown,missing};
 const num={},bad=[];
 for(const k of known){
  const v=parseNum(vals[k]);
  const u=units[k];
  if(!Number.isFinite(v)||looksThousands(vals[k])){bad.push({k,why:badWhy(vals[k])});continue}
  if(k==='t'){if(toBase('t',v,u)<=0)bad.push({k,why:'zero'});}
  else if(v<=0)bad.push({k,why:'pos'});
  num[k]=v;
 }
 let molar=NaN;
 if(needsMolar){molar=parseNum(molarTxt);if(!Number.isFinite(molar)||looksThousands(molarTxt)||molar<=0)bad.push({k:'molar',why:String(molarTxt).trim()===''?'need':looksThousands(molarTxt)?'thousands':!Number.isFinite(molar)?'num':'pos'})}
 if(bad.length)return {status:'invalid',unknown,bad};
 const b={};
 for(const k of known)b[k]=toBase(k,num[k],units[k],molar);
 const {p,v,n,t}=b;
 const ans=unknown==='p'?n*R*t/v:unknown==='v'?n*R*t/p:unknown==='n'?p*v/(R*t):p*v/(n*R);
 if(!Number.isFinite(ans)||ans<=0)return {status:'invalid',unknown,bad:[{k:unknown,why:'range'}]};
 const outUnit=units[unknown];
 const out=fromBase(unknown,ans,outUnit,molar);
 const conv=known.filter(k=>units[k]!==BASE[k]).map(k=>convLine(k,num[k],units[k],b[k],molar));
 const sub={p:()=>`P = (${fmt(n)} mol × ${R} L·atm/(mol·K) × ${fmt(t)} K) / ${fmt(v)} L`,
  v:()=>`V = (${fmt(n)} mol × ${R} L·atm/(mol·K) × ${fmt(t)} K) / ${fmt(p)} atm`,
  n:()=>`n = (${fmt(p)} atm × ${fmt(v)} L) / (${R} L·atm/(mol·K) × ${fmt(t)} K)`,
  t:()=>`T = (${fmt(p)} atm × ${fmt(v)} L) / (${fmt(n)} mol × ${R} L·atm/(mol·K))`}[unknown]();
 const conv2=outUnit!==BASE[unknown];
 const resLines=[`${SYM[unknown]} = ${fmt(ans,conv2?6:4)} ${BASE[unknown]}`];
 if(conv2){
  const d=unitOf(unknown,outUnit);
  const op=d.add!==undefined?` − ${d.add}`:d.molar?` × ${fmt(molar)} g/mol`:d.div?` × ${d.div}`:` ÷ ${d.mul}`;
  resLines.push(`${SYM[unknown]} = ${fmt(ans,6)} ${BASE[unknown]}${op} = ${fmt(out,4)} ${outUnit}`);
 }
 return {
  status:'ok',unknown,answer:out,unit:outUnit,base:ans,
  answerText:`${SYM[unknown]} = ${fmt(out,4)} ${outUnit}`,
  steps:[
   {title:'הנוסחה והנעלם',lines:['PV = nRT',FORMULA[unknown],`R = ${R} L·atm/(mol·K)`],why:`מבודדים את ${SYM[unknown]} מהנוסחה. הערך של R מתאים ללחץ באטמוספרות ולנפח בליטרים.`},
   {title:'ממירים ליחידות של R',lines:conv.length?conv:['כל הערכים כבר ביחידות של R'],why:'לחץ באטמוספרות, נפח בליטרים, כמות חומר במולים וטמפרטורה בקלווין. טמפרטורה ב־°C ממירים תמיד לקלווין.'},
   {title:'מציבים',lines:[sub],why:'מציבים את המספרים עם היחידות, ובודקים שהיחידות מצטמצמות לאחת.'},
   {title:'התוצאה',lines:resLines,why:'התוצאה מעוגלת ל־4 ספרות משמעותיות. בבחינה מעגלים לפי מספר הספרות המשמעותיות בנתונים.'}
  ]
 };
}
