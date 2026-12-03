// Givens are authored one logical item per line, separated by \n: a wrapped
// paragraph used to mix one statement's numbers into the next on a phone.
// Value lines (no Hebrew, or just a short connector) read left to right;
// Hebrew-led lines keep the page direction.
const HEBREW=/[\u0590-\u05ff]/;
const HEBREW_GLOBAL=/[\u0590-\u05ff]/g;
const LATIN=/[A-Za-z0-9\u00b2\u00b3\u00b5\u00b9\u00bc-\u00be\u00c0-\u02ff\u0370-\u03ff\u2070-\u209e]/;
export function splitGivenLines(text){
 if(typeof text!=='string'||!text.trim())return [];
 return text.split(/\n+/).map(l=>l.trim()).filter(Boolean);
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

// Longest Hebrew-free segment of a line. Such a segment renders as one bidi-run
// with white-space:nowrap; past GIVEN_LTR_LIMIT chars it is wider than a phone
// column and must be allowed to wrap at its spaces.
export const GIVEN_LTR_LIMIT=30;
export function longestLtrSegment(line){
 let best=0;
 for(const seg of line.split(/[\u0590-\u05ff]+/)){
  const len=seg.trim().length;
  if(len>best)best=len;
 }
 return best;
}
