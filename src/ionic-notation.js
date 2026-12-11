import {elements} from './reference-data.js';

const SUB='₀₁₂₃₄₅₆₇₈₉',SUP='⁰¹²³⁴⁵⁶⁷⁸⁹';
const count=s=>s?[...s].reduce((n,c)=>10*n+SUB.indexOf(c),0):1;
const charge=n=>(Math.abs(n)>1?[...String(Math.abs(n))].map(c=>SUP[+c]).join(''):'')+(n>0?'⁺':'⁻');
const ANIONS={'F':-1,'Cl':-1,'Br':-1,'I':-1,'O':-2,'S':-2,'N':-3,'P':-3,'H':-1,'OH':-1,'NO₃':-1,'NO₂':-1,'SO₄':-2,'SO₃':-2,'CO₃':-2,'HCO₃':-1,'PO₄':-3,'CH₃COO':-1,'CN':-1,'ClO₄':-1,'MnO₄':-1,'CrO₄':-2,'Cr₂O₇':-2};
const CATIONS=new Map(elements.filter(e=>e.b==='s'&&e.g<=2&&e.s!=='H'&&e.s!=='He'&&e.s!=='Be').map(e=>[e.s,e.g]));
for(const [s,q] of [['Al',3],['Zn',2],['Ag',1],['NH₄',1]])CATIONS.set(s,q);

// Only reviewed formula units from course examples and their common salts.
// Charge balance alone does not identify how a compound bonds in context.
const FORMULA_UNITS=new Set([
 'NaCl','CaCl₂','MgO','Na₂S','NaOH','KNO₃','Na₂SO₄','Ca(OH)₂',
 '(NH₄)₂SO₄','NH₄Cl','Al₂O₃','AgCl','Ag₂CrO₄','CaF₂','CaSO₄',
 'BaCl₂','Ba(NO₃)₂','BaSO₄',
]);
export function ionicSpecies(formula){
 if(!FORMULA_UNITS.has(formula))return null;
 const m=/^(\(NH₄\)|NH₄|[A-Z][a-z]?)([₀-₉]*)(.+)$/.exec(formula);
 if(!m)return null;
 const cation=m[1].replace(/[()]/g,''),positive=CATIONS.get(cation),nc=count(m[2]);
 if(!positive||!nc)return null;
 const rest=m[3];let anion,na;
 if(Object.hasOwn(ANIONS,rest)){anion=rest;na=1}
 else{
  const group=/^\((.+)\)([₀-₉]+)$/.exec(rest);
  const atom=/^([A-Z][a-z]?)([₀-₉]*)$/.exec(rest);
  const part=group||atom;if(!part)return null;
  anion=part[1];na=count(part[2]);
 }
 const negative=ANIONS[anion];
 if(!negative||!na||nc*positive+na*negative!==0)return null;
 return [{'formula':cation,'charge':positive,'count':nc},{'formula':anion,'charge':negative,'count':na}];
}
export function ionicNotation(formula){
 return ionicSpecies(formula)
  ?.map(i=>(i.count>1?i.count+' ':'')+i.formula+charge(i.charge)).join(' + ')??null;
}
