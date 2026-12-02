// Render-time only. Unicode superscript runs mix glyph blocks (¹ ² ³ are Latin-1, the other digits and signs are
// not), so 10⁻¹⁸ draws its digits at different heights. Each run becomes the caret form the shared math notation
// already renders as one <sup> (10^{−18}). Authored strings, search text and read-aloud sources are never changed.
const MAP={'⁰':'0','¹':'1','²':'2','³':'3','⁴':'4','⁵':'5','⁶':'6','⁷':'7','⁸':'8','⁹':'9','⁺':'+','⁻':'−','⁽':'(','⁾':')'};
const RUN=/[⁰¹²³⁴⁵⁶⁷⁸⁹⁺⁻⁽⁾]*[⁰¹²³⁴⁵⁶⁷⁸⁹][⁰¹²³⁴⁵⁶⁷⁸⁹⁺⁻⁽⁾]*/g;
// Only a run that mixes the two glyph blocks is rewritten (10⁻¹⁸, m⁻¹, Fe²⁺ and the like). A run drawn entirely
// from one block (², ⁴⁰, 3d⁴) already has uniform height and stays exactly as authored.
// A run is also left alone unless a Latin letter, digit or closing bracket sits directly before it: the caret form
// needs a base inside the same left-to-right run, and a leading mass number (²³⁴U) or one after Hebrew would be split
// from its caret by the bidi pass. Those keep their authored characters.
const mixed=run=>/[¹²³]/.test(run)&&/[⁰⁴-⁹⁺⁻⁽⁾]/.test(run);
const BASE=/[A-Za-z0-9)\]%°]/;
export const normalizeSuperscripts=text=>typeof text==='string'&&/[¹²³]/.test(text)&&/[⁰⁴-⁹⁺⁻⁽⁾]/.test(text)?text.replace(RUN,(run,at,all)=>mixed(run)&&at>0&&BASE.test(all[at-1])?'^{'+[...run].map(c=>MAP[c]).join('')+'}':run):text;
export const normalizeSuperscriptChildren=child=>typeof child==='string'?normalizeSuperscripts(child):Array.isArray(child)?child.map(normalizeSuperscriptChildren):child;
