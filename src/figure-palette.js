import './figure-palette.css';

// SVG presentation attributes use these semantic tokens. The fallback is the
// original dark paint, including when the SVG is rendered on its own or printed.
const legacyRoles={
 line:['axis','#3d5068'],soft:['guide','#26344a'],faint:['surface','#1b2637'],
 ink:['ink','#e8edf6'],mut:['muted','#93a5b8'],dim:['subdued','#61748a'],warn:['warning','#f09797'],
};
const roles={
 ...legacyRoles,
 sLabel:['s-label','#f2c77d'],sBand:['s-band','#f2c77d'],
 pLabel:['p-label','#7ab6f6'],pBand:['p-band','#7ab6f6'],
 bonding:['bonding','#8ecae6'],antibonding:['antibonding','#f09797'],
 phasePlusEdge:['phase-plus-edge','#7aa7f0'],phaseMinusEdge:['phase-minus-edge','#f0c978'],
 phasePlusFill:['phase-plus-fill','#3d5068'],phaseMinusFill:['phase-minus-fill','#3d5068'],
 electron:['electron','#71e4f4'],
};
// Legacy figures keep their original fixed paint until they adopt the tokens.
// To adopt, give shared atoms the figurePalette and use named tokens for explicit
// paint. Add the figure ID to the Scratchpad allowlist only after a contrast and
// geometry review. New roles need a dark fallback here and a light value in CSS.
export const legacyFigurePaint=Object.freeze(Object.fromEntries(Object.entries(legacyRoles).map(([role,[,dark]])=>[role,dark])));
export const figurePalette=Object.freeze(Object.fromEntries(Object.entries(roles).map(([role,[name,dark]])=>[role,`var(--figure-${name}, ${dark})`])));
