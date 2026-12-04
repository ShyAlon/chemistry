// Lewis tool logic: typed formula in, structure(s) from the engine in ../lewis.js out, plus resonance forms and plain facts for the steps.
import {lewisFor,parseFormula,checkStructure,val,fixFc} from '../lewis.js';

const SUBS='₀₁₂₃₄₅₆₇₈₉',SUPS='⁰¹²³⁴⁵⁶⁷⁸⁹';
const sub=s=>[...s].map(c=>SUBS[+c]).join('');
const sup=s=>[...s].map(c=>SUPS[+c]).join('');
// "SO4^2-", "SO4 2-", "NH4+", "CO₃²⁻" all become the form the engine reads. Without ^ or a space, a final sign means charge 1.
export function normalizeFormula(raw){
 let s=(raw||'').replace(/\s+/g,' ').trim().replace(/[−–]/g,'-');
 if(!s)return '';
 let charge='';
 const m=/^(.*?)(?:\s*\^\s*|\s+)(\d*)([+-])$/.exec(s)||null;
 if(m){s=m[1];charge=(m[2]&&m[2]!=='1'?sup(m[2]):'')+(m[3]==='+'?'⁺':'⁻')}
 else{const t=/^(.*?)([+-])$/.exec(s);if(t){s=t[1];charge=t[2]==='+'?'⁺':'⁻'}}
 s=s.replace(/[⁺⁻]$/,c=>{charge=charge||c;return ''});
 s=s.replace(/([A-Za-z)])(\d+)/g,(_,a,d)=>a+sub(d));
 return s.replace(/\s+/g,'')+charge;
}
export const EXAMPLES=['H₂O','CO₂','NH₃','CH₄','SO₂','O₃','NH₄⁺','CO₃²⁻','NO₃⁻','SO₄²⁻','PCl₅','XeF₄'];

const clone=st=>({...st,atoms:st.atoms.map(a=>({...a})),bonds:st.bonds.map(b=>[...b])});
const deg=(st,i)=>st.bonds.filter(b=>b[0]===i||b[1]===i).length;
function* uniquePerms(arr){
 const seen=new Set();
 function* go(a,k){if(k===a.length){const key=a.join();if(!seen.has(key)){seen.add(key);yield a.slice()}return}
  for(let i=k;i<a.length;i++){[a[k],a[i]]=[a[i],a[k]];yield* go(a,k+1);[a[k],a[i]]=[a[i],a[k]]}}
 yield* go(arr.slice(),0);
}
// All resonance forms: the bond orders of identical terminal atoms on one centre are redistributed among them.
export function resonanceForms(st,formula){
 let out=[st];
 st.atoms.forEach((c,ci)=>{
  const terms=st.bonds.map((b,bi)=>({b,bi,j:b[0]===ci?b[1]:b[1]===ci?b[0]:-1})).filter(t=>t.j>=0&&deg(st,t.j)===1);
  const bySym=new Map();terms.forEach(t=>{const k=st.atoms[t.j].sym;bySym.set(k,[...(bySym.get(k)||[]),t])});
  for(const group of bySym.values()){
   const orders=group.map(t=>t.b[2]);if(new Set(orders).size<2)continue;
   const next=[];
   for(const base of out)for(const perm of uniquePerms(group.map(t=>base.bonds[t.bi][2]))){
    const f=clone(base);
    group.forEach((t,k)=>{const o0=base.bonds[t.bi][2],o1=perm[k];f.bonds[t.bi][2]=o1;f.atoms[t.j].lone=base.atoms[t.j].lone+2*(o0-o1)});
    fixFc(f);next.push(f);
   }
   out=next;
  }
 });
 const seen=new Set();
 return out.filter(f=>{const key=f.bonds.map(b=>b.join('-')).join('|');if(seen.has(key))return false;seen.add(key);return checkStructure(f,formula).length===0});
}

const ELECTRONS=(counts,charge)=>{
 const parts=[...counts].map(([s,n])=>({s,n,v:val(s)}));
 return {parts,total:parts.reduce((a,p)=>a+p.n*p.v,0)-charge};
};
export function lewisResult(raw){
 const formula=normalizeFormula(raw);
 if(!formula)return {status:'empty'};
 const p=parseFormula(formula);
 if(!p)return {status:'unreadable',formula};
 const r=lewisFor(formula);
 if(r.status!=='ok')return {status:r.status,reason:r.reason,formula};
 const st=r.structure;
 const forms=r.resonance?resonanceForms(st,formula):[st];
 const {parts,total}=ELECTRONS(p.counts,p.charge);
 let ci=0;st.atoms.forEach((a,i)=>{if(deg(st,i)>deg(st,ci))ci=i});
 const centres=st.atoms.filter((a,i)=>deg(st,i)>1);
 const bondE=2*st.bonds.reduce((a,b)=>a+b[2],0),loneE=st.atoms.reduce((a,t)=>a+t.lone,0);
 const fcs=st.atoms.map((t,i)=>({sym:t.sym,fc:t.fc})).filter(x=>x.fc);
 const steps=[
  {title:'סופרים אלקטרוני ערכיות',line:parts.map(q=>q.n>1?`${q.n}×${q.v}`:`${q.v}`).join(' + ')+(p.charge?` ${p.charge>0?'−':'+'} ${Math.abs(p.charge)}`:'')+` = ${total}`,why:p.charge?'מוסיפים אלקטרון על כל מטען שלילי ומורידים על כל מטען חיובי.':'כל אטום תורם את אלקטרוני הערכיות שלו.'},
  centres.length===1
   ?{title:'האטום המרכזי והשלד',line:`${st.atoms[ci].sym}: ${deg(st,ci)} אטומים קשורים`,why:'האטום המרכזי הוא בדרך כלל זה שיש לו הכי הרבה שכנים, ומימן תמיד בקצה.'}
   :st.atoms.length===1?{title:'אטום בודד',line:'אין קשרים',why:'יש רק אטום אחד, ולכן כל האלקטרונים שלו לא קושרים.'}
   :{title:'השלד',line:centres.length?`${st.atoms.length} אטומים, ${st.bonds.length} קשרים, בלי אטום מרכזי יחיד`:`שני האטומים מחוברים`,why:centres.length?'יש כמה אטומים עם יותר משכן אחד, ולכן אין אטום מרכזי יחיד. ומימן תמיד בקצה.':'בין שני אטומים יש קשר אחד לפחות.'},
  {title:'קשרים ואלקטרונים לא קושרים',line:`${bondE} אלקטרונים קושרים, ${loneE===1?'אלקטרון אחד לא קושר':loneE+' אלקטרונים לא קושרים'}`,why:`סך האלקטרונים במבנה הוא ${bondE+loneE}, בדיוק כמספר שספרנו.`},
  {title:'מטען פורמלי',line:fcs.length?fcs.map(x=>`${x.sym} ${x.fc>0?'+':'−'}${Math.abs(x.fc)}`).join(', '):'כל המטענים הפורמליים 0',why:'מטען פורמלי הוא ערכיות פחות אלקטרונים לא קושרים פחות מספר הקשרים. הסכום שווה למטען הכולל.'}
 ];
 if(forms.length>1)steps.push({title:'מבני תהודה',line:`${forms.length} מבנים`,why:'הקשר הכפול יכול לעבור בין אטומים שווים. המבנה האמיתי הוא ממוצע של כולם.'});
 return {status:'ok',formula,forms,charge:p.charge,radical:r.radical,expanded:r.expanded,deficient:r.deficient,resonance:forms.length>1,steps};
}
