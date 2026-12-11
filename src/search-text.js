// Normalize scientific notation and Hebrew spelling variants so that "H₂O",
// "H2O", "מים" typed with non-final letters and Latin in any case all match.
const SUBSUP={'₀':'0','₁':'1','₂':'2','₃':'3','₄':'4','₅':'5','₆':'6','₇':'7','₈':'8','₉':'9','⁰':'0','¹':'1','²':'2','³':'3','⁴':'4','⁵':'5','⁶':'6','⁷':'7','⁸':'8','⁹':'9','₊':'+','⁻':'-','⁺':'+','₋':'-'};
const FINALS={'ך':'כ','ם':'מ','ן':'נ','ף':'פ','ץ':'צ'};
export function normalizeText(text){
 return String(text||'')
  .replace(/[₀-₉⁰-⁹¹²³₊⁻⁺₋]/g,ch=>SUBSUP[ch]||ch)
  .toLowerCase()
  .replace(/[ךםןףץ]/g,ch=>FINALS[ch]);
}
export function tokenize(text){
 // Hebrew letters only (U+05D0-U+05EA): maqaf and cantillation split tokens.
 return normalizeText(text).match(/[a-z0-9]+|[\u05d0-\u05ea]+/g)||[];
}

// Hebrew tokens are often written with or without a one-letter prefix
// (ו/ה/ב/כ/ל/מ/ש). Index both forms so either spelling finds the page.
const HEBREW_PREFIXES='והבכלמש';
// Note: tokenize() runs after final-letter normalization, so a plural ים/ן
// ending reaches us as ימ/נ; suffix variants cover plural/suffix spelling
// differences (קיבול vs קיבולי, התנגשות vs התנגשויות) at reduced weight.
const HEBREW_SUFFIXES=['ימ','ות','י'];
export function variants(token){
 if(!/^[\u05d0-\u05ea]/.test(token)||token.length<4)return [token];
 const out=[token];
 if(HEBREW_PREFIXES.includes(token[0]))out.push(token.slice(1));
 const cut=HEBREW_SUFFIXES.find(s=>token.endsWith(s));
 if(cut&&token.length-cut.length>=3)out.push(token.slice(0,-cut.length));
 return out;
}
