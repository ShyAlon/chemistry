// Givens read as one statement per line. On a narrow screen a wrapped sentence
// used to mix its numbers with the next sentence's, so here every statement is
// its own block. Lines that start with a formula or a value render left to right;
// Hebrew-led lines keep the page direction. The split only happens at a statement
// boundary: '.' or ';' followed by whitespace and a fresh statement start, never
// inside a decimal or a unit. Joining the lines with one space rebuilds the input.
const HEBREW=/[\u0590-\u05ff]/;
const HEBREW_GLOBAL=/[\u0590-\u05ff]/g;
const LATIN=/[A-Za-z0-9\u00b2\u00b3\u00b5\u00b9\u00bc-\u00be\u00c0-\u02ff\u0370-\u03ff\u2070-\u209e]/;
const START=/[A-Za-z0-9\u00b2\u00b3\u00b5\u00b9\u00bc-\u00be\u00c0-\u02ff\u0370-\u03ff\u2070-\u209e\u0590-\u05ff(−±√]/;
export function splitGivenLines(text){
 if(typeof text!=='string'||!text.trim())return [];
 const lines=[];let start=0;
 for(let i=0;i<text.length-1;i++){
  if((text[i]!=='.'&&text[i]!==';')||!/\s/.test(text[i+1]))continue;
  const rest=text.slice(i+1).replace(/^\s+/,'');
  if(!START.test(rest[0]||''))continue;
  lines.push(text.slice(start,i+1));start=text.length-rest.length;
 }
 lines.push(text.slice(start));
 return lines.map(l=>l.trim()).filter(Boolean);
}
// A line with no Hebrew reads left to right (a value line like "M(CO₂) = 44.0"),
// and so does a value-led line whose Hebrew is just a connector ("He עם a = 0.0341").
// A Hebrew sentence that merely starts with a number stays in the page direction.
export function givenLineDir(line){
 const hebrews=line.match(HEBREW_GLOBAL);
 if(!hebrews)return 'ltr';
 const lat=line.search(LATIN);
 return lat!==-1&&lat<line.search(HEBREW)&&hebrews.length<=6?'ltr':'rtl';
}
