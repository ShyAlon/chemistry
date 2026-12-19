import catalogue from './content-store.mjs';
import {reviewedTheoryLayout} from '../src/reviewed-theory-layout.js';
import {auditLongFormulaSpans,displayLongFormulaSpans,formulaBlockKey,isTheoryProse} from '../src/long-formula-rows.js';
import {resolveConstants} from '../src/constants.js';
import {splitEnabled,splitEquations} from '../src/split-equations.js';
import {isCalculationStep,splitSolutionSteps} from '../src/solution-steps.js';
import {exam84101} from '../src/exam-84101.js';
import {sessions} from '../src/practice-sessions.js';
import {templates84101} from '../src/mock-exam/templates-84101.js';
import {createAttempt} from '../src/mock-exam/attempt.js';
import {revealedMockBlocks} from '../src/mock-exam/revealed-blocks.js';

const fresh=()=>({blocks:0,reviewed:0,unknown:0,ambiguous:0,newRows:0,existingRows:0,retainedMixed:0});
const summary={topics:0,theory:fresh(),worked:fresh(),quizReveal:fresh(),pastExamReveal:fresh(),practiceReveal:fresh(),mockRevealSample:fresh()};
const byCourse={},candidates=[];
function scan(surface,course,topic,block,text,{existing=false,legacySplit=false}={}){
 const key=formulaBlockKey(course,topic,block);
 const per=byCourse[course]??={};per[surface]??=fresh();
 const tally=name=>{summary[surface][name]++;per[surface][name]++;};
 tally('blocks');
 const pieces=legacySplit?splitEquations(resolveConstants(text)):null;
 const oldBox=pieces?.some(s=>s.t==='eq');
 const eligibleFromLegacy=new Set(oldBox?pieces.filter(s=>s.t==='text').flatMap(s=>displayLongFormulaSpans(s.s,key).map(x=>x.source)):[]);
 for(const {source,count,reason,status} of auditLongFormulaSpans(text,key)){
  tally(status);
  const placement=status==='ambiguous'?'unchanged':existing||oldBox&&pieces.some(s=>s.t==='eq'&&s.s.includes(source))?'existingRows'
   :oldBox&&!eligibleFromLegacy.has(source)?'retainedMixed':'newRows';
  if(placement!=='unchanged')tally(placement);
  candidates.push({surface,key,status,placement,source,count,reason});
 }
}
function scanSteps(surface,course,topic,id,text){
 const steps=splitSolutionSteps(text);
 steps.forEach((step,j)=>scan(surface,course,topic,`${id}/${j+1}`,step,{existing:steps.length>1&&isCalculationStep(step)}));
}
for(const {id:course,topics} of catalogue.courses){
 summary.topics+=topics.length;
 for(const {id:topic,content:{theory,worked,quiz}} of topics){
  for(const [i,block] of theory.entries()){
   if(!isTheoryProse(block)||reviewedTheoryLayout(course,topic,block))continue;
   scan('theory',course,topic,block.id??`theory-${i+1}`,block.text,{legacySplit:splitEnabled(course,topic)});
  }
  for(const [i,w] of (worked??[]).entries()){
   const id=`worked-${i+1}`;
   if(w.recitationSolution){w.recitationSolution.forEach((b,j)=>{if(!b.type||['text','paragraph','formula'].includes(b.type))scan('worked',course,topic,id+'/'+(j+1),b.text,{existing:b.type==='formula'});});}
   else if(w.solutionBlocks){w.solutionBlocks.forEach((b,j)=>scan('worked',course,topic,id+'/'+(j+1),b.math??b.text,{existing:!!b.math}));}
   else w.content.slice(1).forEach((p,j)=>scanSteps('worked',course,topic,id+'/'+(j+1),p));
  }
  for(const q of quiz??[]){
   const id=`quiz-${q.id}`;
   if(q.answerLines?.length){q.answerLines.forEach((t,j)=>scan('quizReveal',course,topic,id+'/'+(j+1),t,{existing:!/[\u0590-\u05ff]/u.test(t)}));if(q.answerNote)scan('quizReveal',course,topic,id+'/note',q.answerNote);}
   else if(q.answer)scanSteps('quizReveal',course,topic,id,q.answer);
  }
 }
}
for(const p of exam84101)for(const part of p.parts){
 if(part.solutionBlocks)part.solutionBlocks.forEach((b,j)=>scan('pastExamReveal','84101',p.id,part.label+'/'+(j+1),b.math??b.text,{existing:!!b.math}));
 else part.solution.forEach((t,j)=>scanSteps('pastExamReveal','84101',p.id,part.label+'/'+(j+1),t));
}
for(const s of sessions)for(const q of s.questions)scan('practiceReveal','84102',q.topic,q.id,q.explanation);
// Five repeatable papers, not a claim about every generated mock variation.
for(let i=1;i<=5;i++){
 const a=createAttempt(templates84101,{seed:i,id:`formula-audit-${i}`});
 for(const q of a.questions)for(const p of q.parts){
  for(const [j,t] of (p.solution??(p.modelAnswer?[p.modelAnswer]:[])).entries()){
   revealedMockBlocks(t).forEach((b,k)=>scan('mockRevealSample','84101',q.templateId,`${i}/${p.label}/${j+1}/${k+1}`,b.text,{existing:!!b.math}));
  }
 }
}
console.log(JSON.stringify({summary,byCourse,...(process.argv.includes('--details')?{candidates}:{})},null,2));
