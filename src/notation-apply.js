// Re-applies the reviewed notation conversions on top of the enrichment layer.
// scripts/apply-enrichment.mjs strips enrich-flagged blocks and re-appends the
// layer's original text; this puts the converted blocks (src/notation-blocks.json)
// back in place of the matching original paragraph. Final-prep paragraphs are
// converted inside src/final-prep-84101.js itself and are skipped here.
// An entry without a course field belongs to GC1 (84101), where the conversion
// started; entries for another course name it explicitly, so their stored
// before/after text is replayable instead of inert.
export const DEFAULT_NOTATION_COURSE='84101';
export function applyNotation(catalogue,entries){
 let n=0;
 for(const e of entries){
  if(e.finalPrep)continue;
  const course=catalogue.courses.find(c=>c.id===(e.course??DEFAULT_NOTATION_COURSE));
  if(!course)continue;
  const topic=course.topics.find(t=>t.id===e.topic);
  if(!topic)continue;
  const theory=topic.content.theory;
  const i=theory.findIndex(b=>b.text===e.before&&b.notationOf===undefined&&!b.finalPrep);
  if(i<0)continue;
  theory.splice(i,1,...structuredClone(e.blocks));n++;
 }
 return n;
}
