// Lewis structures for the formula pills. Pure functions, no DOM.
// A structure is {atoms:[{sym,fc,lone}], bonds:[[i,j,order]], charge, flags}. `lone` counts non-bonding electrons on the atom.
// Course convention (84102 P14/P15): period 2 centres obey the octet (B, Be, Al stay electron-deficient); period 3 and below
// may expand the octet when that lowers formal charge (SO₄²⁻ is shown with two double bonds). SO₂ is the exception drawn in the lessons: one S=O, one S−O, a lone pair on S, and resonance.
// Every structure, generated or curated, passes the same checks (electron count, formal charges, bond orders). When no
// structure passes, the result is {status:'none'} and the UI says so instead of guessing.
import {elements} from './reference-data.js';
const EL=new Map(elements.map(e=>[e.s,e]));
const SUB='₀₁₂₃₄₅₆₇₈₉',SUP='⁰¹²³⁴⁵⁶⁷⁸⁹',SUPC='[⁰¹²³⁴-⁹]';
const TERMINAL=new Set(['H','F','Cl','Br','I','O','S']);
const COVALENT=new Set(['H','B','C','N','O','F','Si','P','S','Cl','As','Se','Br','Te','I','Xe','Kr','Be','Al','Ge','Sb']);
const HALO=new Set(['H','F','Cl','Br','I']);
const NONMETAL=new Set(['nonmetal','halogen','noble']);
export function parseFormula(f){
 const m=f.match(new RegExp('^([A-Za-z₀-₉]+?)('+SUPC+'*)([⁺⁻−])?$'));
 if(!m)return null;
 let charge=0;if(m[3]){m[3]=m[3]==='−'?'⁻':m[3];const n=m[2]?[...m[2]].reduce((a,c)=>a*10+SUP.indexOf(c),0):1;charge=m[3]==='⁺'?n:-n}
 else if(m[2])return null;
 const counts=new Map();const re=/([A-Z][a-z]?)([₀-₉]*)/g;let x,used='';
 while((x=re.exec(m[1]))){if(!EL.has(x[1]))return null;const n=x[2]?[...x[2]].reduce((a,c)=>a*10+SUB.indexOf(c),0):1;counts.set(x[1],(counts.get(x[1])||0)+n);used+=x[0]}
 if(used!==m[1])return null;
 return {counts,charge};
}
export const val=s=>{const g=EL.get(s).g;return s==='He'?2:g<=2?g:g>=13?g-10:null};
const en=s=>EL.get(s).en??0;
const period=s=>{const p=EL.get(s).p;return p>=9?6:p};
function bondSum(st,i){return st.bonds.reduce((a,[x,y,o])=>a+(x===i||y===i?o:0),0)}
// Checks every structure must pass. Returns a list of problems (empty = valid).
export function checkStructure(st,formula){
 const p=parseFormula(formula);if(!p)return ['formula'];
 const probs=[];
 const total=[...p.counts].reduce((a,[s,n])=>a+n*(val(s)??EL.get(s).g%10),0)-p.charge;
 const have=st.atoms.reduce((a,t)=>a+t.lone,0)+2*st.bonds.reduce((a,b)=>a+b[2],0);
 if(have!==total)probs.push('electrons '+have+'/'+total);
 const fcSum=st.atoms.reduce((a,t)=>a+t.fc,0);if(fcSum!==p.charge)probs.push('charge');
 st.atoms.forEach((t,i)=>{const v=val(t.sym)??0;if(val(t.sym)!=null&&t.fc!==v-t.lone-bondSum(st,i))probs.push('fc '+i);if(t.lone<0)probs.push('lone')});
 const atomsOk=st.atoms.map(t=>t.sym).sort().join()===[...p.counts].flatMap(([s,n])=>Array(n).fill(s)).sort().join();
 if(!atomsOk)probs.push('atoms');
 // General chemistry rules every structure must meet, curated or generated.
 st.atoms.forEach((t,i)=>{const b=bondSum(st,i),e=2*b+t.lone;
  if(t.sym==='H'&&b!==1&&st.atoms.length>1)probs.push('H bonds');
  if(period(t.sym)<=2&&e>(t.sym==='H'||t.sym==='He'?2:8))probs.push('octet '+i);
  if(Math.abs(t.fc)>1)probs.push('fc size '+i)});
 if(st.bonds.some(b=>b[2]>3))probs.push('bond order');
 if(st.bonds.some(b=>b[0]===b[1]))probs.push('self bond');
 if(!st.allowSeparation){
  const pos=st.atoms.filter(t=>t.fc>0),neg=st.atoms.filter(t=>t.fc<0);
  if(pos.some(a=>neg.some(b=>en(a.sym)>en(b.sym))))probs.push('charge against electronegativity');
  const deg=i=>st.bonds.filter(b=>b[0]===i||b[1]===i).length;
  if(st.atoms.some((t,i)=>t.fc>0&&['O','F','Cl','Br','I','S'].includes(t.sym)&&deg(i)===1&&st.atoms.length>2))probs.push('positive terminal');
 }
 return probs;
}
function finish(st,formula,how){
 const probs=checkStructure(st,formula);
 if(probs.length)return {status:'none',reason:probs.join(', ')};
 const radical=st.atoms.some(t=>t.lone%2===1);
 const eq=new Map();
 // Resonance: terminal atoms of the same element on one centre with different bond orders.
 let resonance=false;
 st.atoms.forEach((c,ci)=>{const nb=st.bonds.filter(b=>b[0]===ci||b[1]===ci).map(b=>({o:b[2],t:st.atoms[b[0]===ci?b[1]:b[0]],j:b[0]===ci?b[1]:b[0]})).filter(n=>st.bonds.filter(b=>b[0]===n.j||b[1]===n.j).length===1);
  const by=new Map();nb.forEach(n=>{const k=n.t.sym;by.set(k,(by.get(k)||new Set()).add(n.o))});
  if([...by.values()].some(s=>s.size>1)&&!st.noResonance)resonance=true});
 const expanded=st.atoms.some((t,i)=>period(t.sym)>=3&&2*bondSum(st,i)+t.lone>8);
 const deficient=st.atoms.some((t,i)=>['B','Be','Al'].includes(t.sym)&&2*bondSum(st,i)+t.lone<8);
 return {status:'ok',how,structure:st,radical,resonance,expanded,deficient,charge:parseFormula(formula).charge};
}
function generate(formula,attachment=null){
 const p=parseFormula(formula);if(!p)return null;
 const syms=[...p.counts].flatMap(([s,n])=>Array(n).fill(s));
 const cap=attachment?syms.push('H')-1:-1;
 if(syms.some(s=>!COVALENT.has(s)))return null;
 if(syms.some(s=>val(s)==null))return null;
 const total=syms.reduce((a,s)=>a+val(s),0)-p.charge;
 if(total<=0||total%2)return null; // odd electron count: radical, curated only
 const atoms=syms.map(s=>({sym:s,fc:0,lone:0}));const bonds=[];
 if(syms.length===1){const t=atoms[0];t.lone=total;t.fc=val(t.sym)-t.lone;return {atoms,bonds}}
 let ci;
 if(attachment){
  ci=0; // Condensed group notation names the bonded atom first.
  const tail=syms.slice(1,cap);
  if(syms[ci]!==attachment||tail.some(s=>!TERMINAL.has(s)||s===attachment))return null;
  // A star diagram would guess which oxygens/sulfurs carry existing hydrogens.
  if(tail.includes('H')&&tail.some(s=>s==='O'||s==='S'))return null;
 }else if(syms.length===2){if(!(syms.every(x=>HALO.has(x)||x==='O')&&syms[0]!==syms[1]||(syms[0]===syms[1]&&(HALO.has(syms[0])||syms[0]==='N'))))return null;ci=syms[0]==='H'?1:0;if(syms[0]===syms[1])ci=0}
 else{
  const cands=[...p.counts].filter(([s,n])=>n===1&&s!=='H').map(([s])=>s).sort((a,b)=>en(a)-en(b));
  if(!cands.length)return null;
  const cs=cands[0];ci=syms.indexOf(cs);
  const others=syms.filter((_,i)=>i!==ci);
  if(others.some(s=>!TERMINAL.has(s)))return null;
  if(['Si','Ge'].includes(cs)&&others.some(x=>x==='O'||x==='S'))return null;
 }
 const others=atoms.map((_,i)=>i).filter(i=>i!==ci);
 const Hs=others.filter(i=>atoms[i].sym==='H'),Os=others.filter(i=>atoms[i].sym==='O');
 const viaO=!attachment&&Hs.length&&atoms[ci].sym!=='O'&&Os.length>=Hs.length&&syms.length>2;
 const lostH=new Set();
 others.forEach(i=>{if(viaO&&atoms[i].sym==='H')return;bonds.push([ci,i,1])});
 if(viaO)Hs.forEach((h,k)=>bonds.push([Os[k],h,1]));
 // lone pairs on terminals to the octet, remaining electrons on the centre
 let left=total-2*bonds.length;
 const need=i=>atoms[i].sym==='H'?0:8-2*bondSum({bonds},i);
 for(const i of others){if(atoms[i].sym==='H')continue;const n=Math.min(need(i),left);atoms[i].lone=n;left-=n}
 if(left<0)return null;
 atoms[ci].lone=left;
 const st={atoms,bonds};
 const upd=()=>atoms.forEach((t,i)=>{t.fc=val(t.sym)-t.lone-bondSum(st,i)});
 upd();
 const conv=i=>{const b=bonds.find(b=>(b[0]===ci&&b[1]===i)||(b[1]===ci&&b[0]===i));if(!b||atoms[i].lone<2||atoms[ci].lone<0)return false;b[2]++;atoms[i].lone-=2;upd();return true};
 const octet=()=>2*bondSum(st,ci)+atoms[ci].lone;
 const per=period(atoms[ci].sym);
 const deficientOk=['B','Be','Al'].includes(atoms[ci].sym);
 if(per===2&&!deficientOk){
  // move lone pairs from the terminal with the most to form bonds until the centre has 8 electrons around it
  for(let guard=0;guard<8&&octet()<8;guard++){const t=others.filter(i=>atoms[i].lone>=2&&bonds.some(b=>b[0]===ci&&b[1]===i)).sort((a,b)=>atoms[b].lone-atoms[a].lone)[0];if(t==null||!conv(t))break}
 }else if(per>=3){
  for(let guard=0;guard<8&&atoms[ci].fc>0;guard++){const t=others.filter(i=>atoms[i].fc<0&&atoms[i].lone>=2&&bonds.some(b=>b[0]===ci&&b[1]===i))[0];if(t==null||!conv(t))break}
 }
 if(atoms.some((t,i)=>t.lone<0))return null;
 return st;
}
// Curated structures: atoms, bonds and lone electrons given explicitly, then checked like any other structure.
// fc is recomputed from lone electrons and bonds, so a typo shows up as a failed check, not a wrong drawing.
const A=(s,l)=>({sym:s,fc:0,lone:l});
const CURATED={
 'SO₂':{atoms:[A('S',2),A('O',4),A('O',6)],bonds:[[0,1,2],[0,2,1]]},
 'CO':{atoms:[A('C',2),A('O',2)],bonds:[[0,1,3]],allowSeparation:1},
 'NO':{atoms:[A('N',3),A('O',4)],bonds:[[0,1,2]],noResonance:1},
 'HCO⁺':{atoms:[A('H',0),A('C',0),A('O',2)],bonds:[[0,1,1],[1,2,3]],allowSeparation:1},
 'HNO':{atoms:[A('H',0),A('N',2),A('O',4)],bonds:[[0,1,1],[1,2,2]]},
 'NH₂OH':{atoms:[A('N',2),A('O',4),A('H',0),A('H',0),A('H',0)],bonds:[[0,1,1],[0,2,1],[0,3,1],[1,4,1]]},
 'CH₃SH':{atoms:[A('C',0),A('S',4),A('H',0),A('H',0),A('H',0),A('H',0)],bonds:[[0,1,1],[0,2,1],[0,3,1],[0,4,1],[1,5,1]]},
 'HCOOH':{atoms:[A('H',0),A('C',0),A('O',4),A('O',4),A('H',0)],bonds:[[0,1,1],[1,2,2],[1,3,1],[3,4,1]]},
 'HCOO⁻':{atoms:[A('H',0),A('C',0),A('O',4),A('O',6)],bonds:[[0,1,1],[1,2,2],[1,3,1]]},
 'NO⁺':{atoms:[A('N',2),A('O',2)],bonds:[[0,1,3]]},
 'CN⁻':{atoms:[A('C',2),A('N',2)],bonds:[[0,1,3]]},
 'O₂':{atoms:[A('O',4),A('O',4)],bonds:[[0,1,2]]},
 'N₂':{atoms:[A('N',2),A('N',2)],bonds:[[0,1,3]]},
 'NO₂':{atoms:[A('N',1),A('O',4),A('O',6)],bonds:[[0,1,2],[0,2,1]]},
 'N₂O':{atoms:[A('N',2),A('N',0),A('O',6)],bonds:[[0,1,2],[1,2,2]]},
 'HCN':{atoms:[A('H',0),A('C',0),A('N',2)],bonds:[[0,1,1],[1,2,3]]},
 'H₂O₂':{atoms:[A('H',0),A('O',4),A('O',4),A('H',0)],bonds:[[0,1,1],[1,2,1],[2,3,1]]},
 'N₂H₄':{atoms:[A('N',2),A('N',2),A('H',0),A('H',0),A('H',0),A('H',0)],bonds:[[0,1,1],[0,2,1],[0,3,1],[1,4,1],[1,5,1]]},
 'O₃':{atoms:[A('O',2),A('O',4),A('O',6)],bonds:[[0,1,2],[0,2,1]]},
 'P₄':{atoms:[A('P',2),A('P',2),A('P',2),A('P',2)],bonds:[[0,1,1],[0,2,1],[0,3,1],[1,2,1],[1,3,1],[2,3,1]],noResonance:1},
 'CH₃OH':{atoms:[A('C',0),A('O',4),A('H',0),A('H',0),A('H',0),A('H',0)],bonds:[[0,1,1],[0,2,1],[0,3,1],[0,4,1],[1,5,1]]},
 'C₂H₄':{atoms:[A('C',0),A('C',0),A('H',0),A('H',0),A('H',0),A('H',0)],bonds:[[0,1,2],[0,2,1],[0,3,1],[1,4,1],[1,5,1]]},
 'C₂H₂':{atoms:[A('C',0),A('C',0),A('H',0),A('H',0)],bonds:[[0,1,3],[0,2,1],[1,3,1]]},
 'C₂H₆':{atoms:[A('C',0),A('C',0),...Array(6).fill(0).map(()=>A('H',0))],bonds:[[0,1,1],[0,2,1],[0,3,1],[0,4,1],[1,5,1],[1,6,1],[1,7,1]]},
};
export const fixFc=st=>{st.atoms.forEach((t,i)=>{const v=val(t.sym);t.fc=v==null?0:v-t.lone-bondSum(st,i)});return st};
export function lewisFor(formula){
 const cur=CURATED[formula];
 if(cur){const st=fixFc({atoms:cur.atoms.map(a=>({...a})),bonds:cur.bonds.map(b=>[...b]),noResonance:cur.noResonance});st.allowSeparation=cur.allowSeparation;const r=finish(st,formula,'curated');return r}
 const p=parseFormula(formula);
 if(!p)return {status:'none',reason:'unparsed'};
 if(formula==='H⁺')return {status:'ion'};
 const syms=[...p.counts.keys()];
 const METALCAT=new Set(['alkali','alkaline','transition','post','lanthanide','actinide']);
 const metals=syms.filter(x=>!COVALENT.has(x)&&METALCAT.has(EL.get(x).cat));
 if(syms.some(x=>!COVALENT.has(x)&&!METALCAT.has(EL.get(x).cat)))return {status:'none',reason:'beyond-model'};
 if(metals.length){
  const sblock=metals.every(x=>{const e=EL.get(x);return e.b==='s'&&e.g<=2&&x!=='Be'});
  if(syms.length===1)return {status:'metalion'};
  if(sblock&&p.charge===0)return {status:'ionic'};
  return {status:'none',reason:'metal-compound'};
 }
 const st=generate(formula);
 if(!st)return {status:'none',reason:'beyond-model'};
 return finish(st,formula,'generated');
}
// An attached group has one external single bond. Cap that bond with H, validate
// the complete electron count/formal charges, then replace the cap with label R.
// R is deliberately not accepted by the molecular formula parser.
export function lewisForGroup(formula){
 const p=parseFormula(formula);
 if(!p)return {status:'none',reason:'unparsed'};
 const attachment=p.counts.keys().next().value;
 // Lewis group cards only model a small, single-centre group, never a chain.
 const counts=[...p.counts.values()];
 if(counts.some(n=>n<1||n>8)||p.counts.get(attachment)!==1||counts.reduce((a,b)=>a+b,0)>8)return {status:'none',reason:'beyond-model'};
 const capped=formula.replace(/([⁰¹²³⁴⁵⁶⁷⁸⁹]*[⁺⁻−])?$/, 'H$1');
 const st=generate(formula,attachment);
 if(!st)return {status:'none',reason:'beyond-model'};
 const result=finish(st,capped,'attached-group');
 if(result.status!=='ok')return result;
 const cap=st.atoms.length-1;
 const capBonds=st.bonds.filter(([a,b])=>a===cap||b===cap);
 if(capBonds.length!==1||capBonds[0][2]!==1)return {status:'none',reason:'attachment'};
 st.atoms[cap]={sym:'R',fc:0,lone:0};
 return result;
}
