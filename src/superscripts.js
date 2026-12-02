// Render-time only. Unicode superscript runs mix glyph blocks (¹ ² ³ are Latin-1, the other digits and signs are
// not), so 10⁻¹⁸ draws its digits at different heights. Each run becomes the caret form the shared math notation
// already renders as one <sup> (10^{−18}). Authored strings, search text and read-aloud sources are never changed.
const MAP={'⁰':'0','¹':'1','²':'2','³':'3','⁴':'4','⁵':'5','⁶':'6','⁷':'7','⁸':'8','⁹':'9','⁺':'+','⁻':'−','⁽':'(','⁾':')'};
const RUN=/[⁰¹²³⁴⁵⁶⁷⁸⁹⁺⁻⁽⁾]*[⁰¹²³⁴⁵⁶⁷⁸⁹][⁰¹²³⁴⁵⁶⁷⁸⁹⁺⁻⁽⁾]*/g;
// Only a run that mixes the two glyph blocks is rewritten (10⁻¹⁸, ⁻¹, ²⁺ and the like). A run drawn entirely
// from one block (², ⁴⁰, 3d⁴) already has uniform height and stays exactly as authored.
const mixed=run=>/[¹²³]/.test(run)&&/[⁰⁴-⁹⁺⁻⁽⁾]/.test(run);
export const normalizeSuperscripts=text=>typeof text==='string'&&/[¹²³]/.test(text)&&/[⁰⁴-⁹⁺⁻⁽⁾]/.test(text)?text.replace(RUN,run=>mixed(run)?'^{'+[...run].map(c=>MAP[c]).join('')+'}':run):text;
export const normalizeSuperscriptChildren=child=>typeof child==='string'?normalizeSuperscripts(child):Array.isArray(child)?child.map(normalizeSuperscriptChildren):child;
