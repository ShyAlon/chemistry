// A single, idempotent display boundary. Stored answers, formulas and units stay raw.
const LRI='\u2066',RLI='\u2067',PDI='\u2069';
const hebrew=/[\u0590-\u05ff]/;
const ltr=/[A-Za-z0-9\u00b2\u00b3\u00b5\u00b9\u00bc-\u00be\u00c0-\u02ff\u0370-\u03ff\u2070-\u209e]/;
const closeFor={'(':')','[':']','{':'}'};
function closingAt(text,start){const stack=[];for(let i=start;i<text.length;i++){if(closeFor[text[i]])stack.push(closeFor[text[i]]);else if(Object.values(closeFor).includes(text[i])){if(text[i]!==stack.pop())return -1;if(!stack.length)return i}}return -1}
// Split only unambiguous statement boundaries outside brackets. A comma in
// n=1,2,3 stays in the formula; the comma in "s, l=1" separates statements.
// A top-level semicolon also separates prose labels, as in "4s²3d⁴; Cu הוא".
function scientificParts(part){const out=[];let depth=0,start=0;for(let i=0;i<part.length;i++){
 if('([{'.includes(part[i]))depth++;else if(')]}'.includes(part[i]))depth=Math.max(0,depth-1);
 if(!depth&&((part[i]===';'&&/^\s*[A-Za-z\u0370-\u03ff]/u.test(part.slice(i+1)))||(/[,;]/.test(part[i])&&/^\s*[A-Za-z\u0370-\u03ff][A-Za-z0-9_\u0370-\u03ff]*\s*[=≈<>≤≥]/u.test(part.slice(i+1)))||(part[i]==='.'&&/^\s+[A-Za-z0-9\u0370-\u03ff]/u.test(part.slice(i+1))))){out.push(part.slice(start,i),part[i]);start=i+1}
 }out.push(part.slice(start));return out}
function plain(text){
 // The first strong LTR character starts a scientific/Latin run. Brackets with
 // Hebrew content are already separate, so delimiters cannot leak across runs.
 const parts=text.split(/([\u0590-\u05ff]+)/u).flatMap(part=>hebrew.test(part)?[part]:scientificParts(part));
 return parts.map((part,index)=>{if(hebrew.test(part)||!ltr.test(part))return part;
   // A numbered label ("שלב 1 - ...") stays in the Hebrew flow, outside the formula run.
   const label=(parts[index-1]==='שלב'&&!/[\u0590-\u05ff]$/.test(parts[index-2]||''))?(part.match(/^\s*\d{1,2}\s*[-\u2013](?:\s+(?=\S)|\s*$)/u)||[''])[0]:'';
   // "N:" or "N)" after a Hebrew word is a list or step number: it stays in the Hebrew flow, not in the Latin run that follows. A ratio such as "1 : 5" has a space before the colon and a number after it, so it is not a label.
   const numbered=!label&&hebrew.test(parts[index-1]||'')?(part.match(/^\s*\d{1,3}[:)]\s+(?=\S)/u)||[''])[0]:'';
   if(numbered&&!/^\d+(?:[.,]\d+)?(?:\s|$)/u.test(part.slice(numbered.length))){const rest=part.slice(numbered.length);return numbered+(ltr.test(rest)?plain(rest):rest)}
   if(label){const rest=part.slice(label.length);return label+(ltr.test(rest)?plain(rest):rest)}
   let start=part.search(/[A-Za-z0-9\u00b2\u00b3\u00b5\u00b9\u00bc-\u00be\u00c0-\u02ff\u0370-\u03ff\u2070-\u209e]/u);
   // Keep opening formula delimiters with the run, e.g. (SI), [Pa=kg/(m·s²)].
   const connectedHyphen=part.startsWith('-')&&hebrew.test(parts[index-1]||'');
   while(start>0&&'([{+−-±√∑∫'.includes(part[start-1])&&!(start===1&&connectedHyphen))start--;
   let end=part.length;
   while(end>start&&/[\s.,;:!?،]/u.test(part[end-1]))end--;
   // A spaced dash or slash after a Latin or numeric label, as in "P15 - לעבור", is punctuation between the label and the Hebrew: it stays out of the run so it is drawn between them.
   {const m=part.slice(start,end).match(/\s[-\u2013\u2014\/|]+$/u);if(m){end-=m[0].length;while(end>start&&/[\s.,;:!?\u060c]/u.test(part[end-1]))end--}}
   // A connecting Hebrew hyphen is punctuation, not a minus sign in the formula.
   // A closing bracket in the run whose opener sits just before it, as in "(=n²)", pulls the whole pair into the run so both mirror together.
   {const opens=[];for(let k=start;k<end;k++){if(closeFor[part[k]])opens.push(closeFor[part[k]]);else if(Object.values(closeFor).includes(part[k])){if(opens[opens.length-1]===part[k])opens.pop();else{const opener=Object.keys(closeFor).find(o=>closeFor[o]===part[k]);const at=part.lastIndexOf(opener,start-1);if(at>=0&&at<start)start=at}}}}
   // Direction marks inside a Latin run only reorder its numbers and signs ("0.34" would show as "0.34+"); the run is already isolated.
   const prefix=part.slice(0,start),body=part.slice(start,end).replace(/[\u200e\u200f]/g,''),suffix=part.slice(end);
   return prefix+LRI+body+PDI+suffix;
 }).join('');
}
function normalize(text){let out='',buffer='';for(let i=0;i<text.length;i++){
 if(closeFor[text[i]]){const end=closingAt(text,i);if(end>=0){const inside=text.slice(i+1,end);if(hebrew.test(inside)){out+=plain(buffer)+RLI+text[i]+normalize(inside)+text[end]+PDI;buffer='';i=end;continue}}}
 buffer+=text[i];
 }return out+plain(buffer)}
export function normalizeBidiText(value){if(typeof value!=='string')return value;return normalize(value.replace(/[\u2066-\u2069]/g,''))}
