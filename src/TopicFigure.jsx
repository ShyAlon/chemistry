import React,{useState} from 'react';
import {bidiElement} from './bidi-display.js';
import {ScientificText} from './scientific-text.js';
import {resolveConstants} from './constants.js';
function Rich({text,runs}){return runs?<ScientificText runs={runs}/>:<>{resolveConstants(text)}</>}
import {Figure as Gc1Figure,schematicFigures} from './figures-gc1.jsx';
import {radiiFigures} from './figures-radii.jsx';
import {lewisFigures} from './figures-lewis.jsx';
import {gc2VisualFigures as gc2VisualBase,gc2VisualSchematic as gc2SchemBase} from './figures-gc2-visual.jsx';
import {gc2E45Figures,gc2E45Schematic} from './figures-gc2-visual-e45.jsx';
import {gc2E6Figures,gc2E6Schematic} from './figures-gc2-visual-e6.jsx';
import {gc2E7Figures,gc2E7Schematic} from './figures-gc2-visual-e7.jsx';
import {gc2E8Figures,gc2E8Schematic} from './figures-gc2-visual-e8.jsx';
import {gc2E9Figures,gc2E9Schematic} from './figures-gc2-visual-e9.jsx';
import {gc2E10Figures,gc2E10Schematic} from './figures-gc2-visual-e10.jsx';
import {gc2E11Figures,gc2E11Schematic} from './figures-gc2-visual-e11.jsx';
import {gc2KineticsFigures,gc2KineticsSchematic} from './figures-gc2-visual-kinetics.jsx';
import {gc2E12Figures,gc2E12Schematic} from './figures-gc2-visual-e12.jsx';
import {gc2E13Figures,gc2E13Schematic} from './figures-gc2-visual-e13.jsx';
import {gc2E1bFigures,gc2E1bSchematic} from './figures-gc2-visual-e1b.jsx';
import {gc2E2bFigures,gc2E2bSchematic} from './figures-gc2-visual-e2b.jsx';
import {gc2E3bFigures,gc2E3bSchematic} from './figures-gc2-visual-e3b.jsx';
import {gc2Homework7Figures} from './figures-gc2-homework7.jsx';
import {gc2Homework6Figures} from './figures-gc2-homework6.jsx';
import {gc2E4bFigures,gc2E4bSchematic} from './figures-gc2-visual-e4b.jsx';
import {gc2E5bFigures,gc2E5bSchematic} from './figures-gc2-visual-e5b.jsx';
import {gc2E6bFigures,gc2E6bSchematic} from './figures-gc2-visual-e6b.jsx';
import {gc2E7bFigures,gc2E7bSchematic} from './figures-gc2-visual-e7b.jsx';
import {gc2E8bFigures,gc2E8bSchematic} from './figures-gc2-visual-e8b.jsx';
import {gc2E9bFigures,gc2E9bSchematic} from './figures-gc2-visual-e9b.jsx';
import {gc2E11bFigures,gc2E11bSchematic} from './figures-gc2-visual-e11b.jsx';
import {gc2E12bFigures,gc2E12bSchematic} from './figures-gc2-visual-e12b.jsx';
import {gc2E13bFigures,gc2E13bSchematic} from './figures-gc2-visual-e13b.jsx';
const gc2VisualFigures={...gc2Homework7Figures,...gc2Homework6Figures,...gc2VisualBase,...gc2E45Figures,...gc2E6Figures,...gc2E7Figures,...gc2E8Figures,...gc2E9Figures,...gc2E10Figures,...gc2E11Figures,...gc2KineticsFigures,...gc2E12Figures,...gc2E13Figures,...gc2E1bFigures,...gc2E2bFigures,...gc2E3bFigures,...gc2E4bFigures,...gc2E5bFigures,...gc2E6bFigures,...gc2E7bFigures,...gc2E8bFigures,...gc2E9bFigures,...gc2E11bFigures,...gc2E12bFigures,...gc2E13bFigures};
const gc2VisualSchematic=new Set([...gc2SchemBase,...gc2E45Schematic,...gc2E6Schematic,...gc2E7Schematic,...gc2E8Schematic,...gc2E9Schematic,...gc2E10Schematic,...gc2E11Schematic,...gc2KineticsSchematic,...gc2E12Schematic,...gc2E13Schematic,...gc2E1bSchematic,...gc2E2bSchematic,...gc2E3bSchematic,...gc2E4bSchematic,...gc2E5bSchematic,...gc2E6bSchematic,...gc2E7bSchematic,...gc2E8bSchematic,...gc2E9bSchematic,...gc2E11bSchematic,...gc2E12bSchematic,...gc2E13bSchematic]);
import {inorg15Figures,inorg15Schematic} from './figures-inorg15.jsx';
import {inorg19Figures,inorg19Schematic} from './figures-inorg19.jsx';
import {inorgVisualFigures,inorgVisualSchematic} from './figures-84102-visual.jsx';
import {ss6VisualFigures,ss6VisualSchematic} from './figures-ss6-visual.jsx';
import {ss9Figures,ss9Schematic} from './figures-ss9.jsx';
import {ss10Figures,ss10Schematic} from './figures-ss10.jsx';
import {ss11Figures,ss11Schematic} from './figures-ss11.jsx';
import {ss12Figures,ss12Schematic} from './figures-ss12.jsx';
import {ss14Figures,ss14Schematic} from './figures-ss14.jsx';
import {ss15Figures,ss15Schematic} from './figures-ss15.jsx';
import {ss16Figures,ss16Schematic} from './figures-ss16.jsx';
import {nanoVisualFigures} from './figures-nano-visual.jsx';
import {nanoPvFigures} from './figures-nano-pv.jsx';
import {nanoPvMaterialsFigures} from './figures-nano-pv-materials.jsx';
import {nanoConceptFigures} from './figures-nano-concepts.jsx';
import {gc1VisualFigures} from './figures-gc1-visual.jsx';
import {vseprFigures} from './figures-vsepr.jsx';
import {moFigures} from './figures-mo.jsx';
import {heteroMoFigures} from './figures-mo-hetero.jsx';
export const Figure=props=>{const R=inorg19Figures[props.id]||nanoConceptFigures[props.id]||inorg15Figures[props.id]||ss12Figures[props.id]||ss14Figures[props.id]||ss15Figures[props.id]||ss16Figures[props.id]||ss11Figures[props.id]||ss10Figures[props.id]||ss9Figures[props.id]||ss6VisualFigures[props.id]||radiiFigures[props.id]||gc2VisualFigures[props.id]||lewisFigures[props.id]||vseprFigures[props.id]||moFigures[props.id]||heteroMoFigures[props.id]||inorgVisualFigures[props.id]||gc1VisualFigures[props.id]||nanoVisualFigures[props.id]||nanoPvFigures[props.id]||nanoPvMaterialsFigures[props.id];return R?<R accent={props.accent||'#71e4f4'}/>:<Gc1Figure {...props}/>};

const animFigureNotes={'nuclear-half-life':' הדגימה האקראית היא הרצה אחת מזרע קבוע: כל הרצה אחרת שונה מעט, ורק בדגימה גדולה הדגימה קרובה לעקומה. חוק הדעיכה N = N₀·2^(−t/t½) זהה לכל איזוטופ. בשינוי זמן המחצית הציר עובר לחלון פיזי קבוע של 20 שניות: זמן מחצית קצר יותר פירושו שיותר גרעינים דעכו באותו זמן פיזי, כלומר דעיכה מהירה יותר.','chain-reaction':' מקדם ההכפלה k הוא הממוצע הצפוי של ההכפלה מדור אחד לדור העוקב (לא מספר הנייטרונים לביקוע); ההנפשה מציגה הכפלת שרשרת בין דורות ואינה מתארת את מנגנון הביקוע המיקרוסקופי של גרעין בודד.','lamer-burst':' הציור מציג את מודל LaMer - מודל איכותני בלי ערכים מספריים, לא מנגנון מבוסס לכל סינתזה; הבחירה היא בין שלושה משטרי ייצור מונומרים. איטי: הרוויה נשארת מתחת לרמה הקריטית בזמן המוצג, ולכן אין פרץ גרעינות ואין אוכלוסייה אחידה של גרעינים; אם נוצרים חלקיקים, ההיווצרות הדרגתית ולא אחידה - כך גם בשיטת הדילול של LaMer ו-Dinegar מתחת לתוספת הקריטית: לא נצפתה נקודת סוף חדה, רק עכירות הגדלה לאט. מבוקר (ברירת המחדל, ציור השיעור): במודל, פרץ גרעינות קצר אחד ואחריו גדילה בלבד, ולכן הגדלים כמעט אחידים. מהיר: הרוויה נבנית מחדש וגרעינות חוזרת - ציור סכמטי למצב שבו הגדלים אינם אחידים, והתוצאה האמיתית תלויה במערכת (LaMer ו-Dinegar, 1950).','carrier-creation':' הקריאה הכמותית מתחת לתרשים: ni ∝ T^(3/2)·e^(−Eg/2kBT) - הצפיפות רציפה וגדלה בכל טמפרטורה, וספירת הזוגות בתרשים להמחשה בלבד. היחס מנורמל ל-300 K עם פער אנרגיה קבוע Eg = 1.7 eV וצפיפויות מצבים אפקטיביות ∝ T^(3/2): מודל מנורמל להמחשה, לא תחזית כמותית לחומר מסוים.'};
// Light paint is opt-in for each reviewed illustration, never for an entire course.
const scratchpadLightArt=new Set(['inorg-s-character','mo-bonding','mo-fill-o2family','mo-co','mo-no','mo-o2','atom-ion-radii','vsepr-2-3','vsepr-4','vsepr-5','vsepr-6','orbital-guide-h2','orbital-guide-n2','orbital-guide-b2','orbital-guide-o2','orbital-guide-f2','orbital-guide-no','orbital-guide-oxygen-ions','orbital-guide-vsepr','inorg-hf-levels','inorg-bond-overlap','inorg-cis-trans','cubic-cells','born-haber-nacl','radius-ratio-ladder','net-dipole','solid-forms','bonding-families','ionic-transfer','ionic-melting','coordination-sketches','force-ranges','bond-type-scale','packing-ladder','cubic-directions','ss10-spacing-bridge','plane-spacing-sets','xrd-tube','xrd-two-spectra','coulomb-melting','born-haber-steps','ratio-pick','hydride-pairs','miller-steps','miller-102','bragg-path-difference','xrd-selection-grid','inorg19-alkali-density','inorg19-flame','inorg19-oxygen-species','inorg19-magnetic-moment','inorg19-complex-anatomy','inorg19-geometry','inorg19-edta','inorg19-isomers']);
export function FigureBlock({p,accent,CaptionText=Rich,jumpAnchor}){
  const [zoom,setZoom]=useState(false);
  const note=((schematicFigures.has(p.figure)||gc2VisualSchematic.has(p.figure)||ss6VisualSchematic.has(p.figure)||ss9Schematic.has(p.figure)||ss10Schematic.has(p.figure)||ss11Schematic.has(p.figure)||ss12Schematic.has(p.figure)||ss14Schematic.has(p.figure)||ss15Schematic.has(p.figure)||ss16Schematic.has(p.figure)||inorg15Schematic.has(p.figure)||inorg19Schematic.has(p.figure))?' התרשים סכמטי ואינו בקנה מידה.':'')+(animFigureNotes[p.figure]||'');
  return <figure id={jumpAnchor} data-topic-target={jumpAnchor?'':undefined} tabIndex={jumpAnchor?-1:undefined} className={zoom?'figure-block zoomed':'figure-block'} data-course-figure={p.figure} data-scratchpad-art={scratchpadLightArt.has(p.figure)?p.figure:undefined}>
    <button type="button" className="fig-zoom" onClick={()=>setZoom(z=>!z)} aria-expanded={zoom} aria-label={zoom?'הקטנת התרשים':'הגדלת התרשים'}>{zoom?'הקטנה ←':'הגדלה +'}</button>
    <div className="fig-scroll"><Figure id={p.figure} accent={accent}/></div>
    <figcaption><CaptionText text={p.text+note}/></figcaption>
  </figure>;
}
