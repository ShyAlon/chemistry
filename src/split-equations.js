// Render-time split of a Hebrew paragraph around its equations. The stored text is never changed: the segments rejoin to
// the original string. An equation is a left-to-right run (no Hebrew letters) with =, ≈, ⇌ or an arrow, or a multi-term
// expression with a spaced + − / × · ÷ operator (several terms). A lone product, single formulas, ions, numbers with units and symbols stay inline.
const HE=/[\u0590-\u05FF]/;
const EQ=/[=≈⇌→⟶←]/;
const EXPR=/\s[+−\-/^×·÷]\s/;
const count=(s,c)=>s.split(c).length-1;
// A given value such as R=8.3145, M(N₂)=28 g/mol or 1 Å=0.1 nm is a number with a unit, not an equation: it stays inline.
const NUM=/^[−-]?\d[\d.,]*(?:\s*[×x]\s*10[⁻⁰-⁹-]+)?(?:\s+[^\s=]+|[°%][^\s=]*)?$/;
const SYM=/^[^\s=+−×·÷\/^]+$/;
export const isValueAssignment=piece=>{
 const sides=piece.trim().replace(/[.,;:!?]+$/,'').split('=');
 return sides.length===2&&(SYM.test(sides[0].trim())||NUM.test(sides[0].trim()))&&NUM.test(sides[1].trim())&&!/\s[+−\-\/^×·÷]\s/.test(piece);
};
export const isEquationRun=run=>{
 const core=run.replace(/^[(\[“"'.,;:!?]+|[)\]”"'.,;:!?]+$/g,'');
 if(core&&core.split(/[;,]\s+/).every(isValueAssignment))return false;
 if(!core||!/[A-Za-z0-9α-ωΑ-ΩΔ]/.test(core))return false;
 if(EQ.test(core))return true;
 return EXPR.test(core)&&/[A-Za-z]/.test(core);
};
// Split at a separator only outside brackets, so "(E° ≈ 1.10 V, n = 2)" is never cut into two boxes with unbalanced brackets.
const splitTop=(r,sepRe)=>{const out=[],seps=[];let depth=0,start=0;const g=new RegExp(sepRe.source,'g');let m;
 const dAt=new Array(r.length+1).fill(0);for(let i=0;i<r.length;i++){dAt[i+1]=dAt[i]+('([{'.includes(r[i])?1:')]}'.includes(r[i])?-1:0)}
 while((m=g.exec(r))){if(dAt[m.index]===0){out.push(r.slice(start,m.index));seps.push(m[0].trim());start=m.index+m[0].length}}
 out.push(r.slice(start));out.seps=seps;return out};
const startsWithOperator=r=>/^[=≈⇌→⟶←+−×·÷/^-]/.test(r);
const endsWithOperator=r=>/[=≈⇌→⟶←+−×·÷/^-]$/.test(r.replace(/[.,;:!?]+$/,''));
// segments: [{t:'text'|'eq',s}]. A run that cannot be shown alone (starts or ends with an operator, which means a Hebrew
// word sits inside the formula) stays inline; skipped() reports those for a manual look.
export function splitEquations(text,skipped){
 const parts=String(text??'').split(/(\s+)/);
 const segs=[];let buf='',run='';
 const pushText=s=>{buf+=s};
 const flushText=()=>{const t=buf.trim();if(t)segs.push({t:'text',s:t});buf=''};
 const flushRun=()=>{
  if(!run)return;
  const whole=run.trim();run='';
  // a sentence mark followed by a space ends one thing and starts another: handle each sentence of the run on its own
  const pieces=whole.split(/(?<=[.!?])\s+(?=\S)/);
  pieces.forEach((piece,pi)=>{
  let r=piece,lead='',tail='';
  // unbalanced brackets belong to the Hebrew sentence around the run
  while(r.endsWith(')')&&count(r,')')>count(r,'(')){tail=')'+tail;r=r.slice(0,-1).trimEnd()}
  while(r.startsWith('(')&&count(r,'(')>count(r,')')){lead+='(';r=r.slice(1).trimStart()}
  // a parenthetical that opens or closes in the Hebrew around the run is never cut by a box: the whole piece stays inline
  const cut2=lead||tail||count(r,'(')!==count(r,')')||count(r,'[')!==count(r,']');
  if(cut2){pushText(lead+r+tail+' ');return}
  // two or more given values in a row (a = 3.60, b = 0.0400, R = 0.08206) share one boxed "given" line
  const vals=splitTop(r,/[;,]\s+/);
  const givenList=vals.length>1&&vals.every(isValueAssignment);
  if(givenList){pushText(lead);flushText();segs.push({t:'eq',s:r});pushText(tail?tail+' ':'');return}
  if(!isEquationRun(r)||startsWithOperator(r)||endsWithOperator(r)){
   if(isEquationRun(r)&&skipped)skipped.push(r);
   pushText(lead+r+tail+' ');return;
  }
  pushText(lead);flushText();
  const keep=(arr,d)=>arr.map((p,i)=>i<arr.length-1?p+d[i]:p);
  // "a = 1, b = 2" and "a = 1; b = 2": one line each, only when every piece is an equation (so "x = 1, 2, 3" stays whole)
  const cut=splitTop(r,/[;,]\s+/);
  const sep=cut.seps;
  let lines=[r];
  if(cut.length>1&&cut.every(p=>EQ.test(p)&&isEquationRun(p)))lines=keep(cut,sep);
  else{const semi=splitTop(r,/;\s+/);if(semi.filter(isEquationRun).length>1)lines=semi.map((p,i)=>i<semi.length-1?p+';':p)}
  lines.forEach(p=>segs.push({t:'eq',s:p}));
  pushText(tail?tail+' ':'');
  });
 };
 for(const p of parts){
  if(/^\s+$/.test(p)){if(run)run+=p;else pushText(p);continue}
  if(!p)continue;
  // A bare em or en dash is sentence punctuation (a minus is U+2212), so it ends the run and stays with the Hebrew text.
  if(HE.test(p)||/^[—–]+$/.test(p)){flushRun();pushText(p)}else run+=p;
 }
 flushRun();flushText();
 return segs;
}

// Existing course-specific layouts take precedence over shared prose placement.
export const splitEnabled=(courseId,topicId)=>courseId==='84101'||courseId==='84102'&&['P15','P16'].includes(topicId);
