// Data behind the Inorganic lesson 19 figures, kept plain so tests can count
// ligands and sites without a JSX build. Each complex lists exactly as many
// ligand sites as its coordination number; the drawing uses this list.
export const complexes=[
 {formula:'[Co(NH₃)₆]Cl₃',center:'Co',ligand:'NH₃',on:'+3',cn:6,outer:'3Cl⁻ מחוץ לסוגריים',
  sites:[[280,52],[280,150],[186,101],[374,101],[215,58],[345,144]]},
 {formula:'[Fe(CN)₆]³⁻',center:'Fe',ligand:'CN⁻',on:'+3',cn:6,outer:'אין יון חיצוני',
  sites:[[280,52],[280,150],[186,101],[374,101],[215,58],[345,144]]},
 {formula:'[Cu(H₂O)₆]SO₄',center:'Cu',ligand:'H₂O',on:'+2',cn:6,outer:'SO₄²⁻ מחוץ לסוגריים',
  sites:[[280,52],[280,150],[186,101],[374,101],[215,58],[345,144]]},
];
// One entry per geometry the lesson teaches: number of drawn sites equals the
// coordination number it names.
export const geometries=[
 {id:'linear',name:'קווית',cn:2,angle:'180°',angles:[0,180]},
 {id:'square-planar',name:'מרובעת־מישורית',cn:4,angle:'90°',angles:[0,90,180,270]},
 {id:'tetrahedral',name:'טטרהדרלית',cn:4,angle:'109.5°',angles:[35,145,215,325]},
 {id:'octahedral',name:'אוקטהדרלית',cn:6,angle:'90° ו־180°',angles:[0,60,120,180,240,300]},
];
// EDTA is hexadentate: two nitrogen and four oxygen donor atoms.
export const edtaDonors=['N','O','O','N','O','O'];
