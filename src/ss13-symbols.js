import {SYMBOLS} from './symbol-defs.js';

// SS13 quantities are scoped so existing lessons retain their reviewed bindings.
export const ss13Symbols={
 "ss13:dG":{"sym":"ΔG","meaning":["שינוי אנרגיית גיבס ביחס לגביש ללא אתרים ריקים"]},
 "ss13:dH":{"sym":"ΔH","meaning":["שינוי אנתלפיה של הגביש"]},
 "ss13:dS":{"sym":"ΔS","meaning":["שינוי אנטרופיה של הגביש"]},
 "ss13:fv":{"sym":"fᵥ","meaning":["שבר אתרי הסריג הריקים בשיווי משקל"]},
 "ss13:nv":{"sym":"nᵥ","meaning":["מספר אתרי הסריג הריקים"]},
 "ss13:sites":{"sym":"N","meaning":["מספר אתרי הסריג הכולל"]},
 "ss13:pref":{"sym":"A","meaning":["גורם חסר יחידות הקשור לאנטרופיית היצירה"]},
 "ss13:dHv":{"sym":"ΔHᵥ","meaning":["אנתלפיית יצירת אתר ריק אחד, ביחידות eV"]},
 "ss13:kB":{"sym":"k_B","meaning":["קבוע בולצמן: 8.617×10⁻⁵ eV/K כאשר האנתלפיה נתונה ב־eV לאתר ריק"]},
 "ss13:f1":{"sym":"f₁","meaning":["שיעור אתרים ריקים בטמפרטורה הראשונה"]},
 "ss13:f2":{"sym":"f₂","meaning":["שיעור אתרים ריקים בטמפרטורה השנייה"]},
 "ss13:t1":{"sym":"T₁","meaning":["טמפרטורה מוחלטת במדידה הראשונה"]},
 "ss13:t2":{"sym":"T₂","meaning":["טמפרטורה מוחלטת במדידה השנייה"]},
 "ss13:stress":{"sym":"σ","meaning":["מאמץ הנדסי במתיחה, ביחידות Pa"]},
 "ss13:force":{"sym":"F","meaning":["כוח מתיחה, ביחידות N"]},
 "ss13:area":{"sym":"A₀","meaning":["שטח חתך התחלתי, ביחידות m²"]},
 "ss13:strain":{"sym":"ε","meaning":["עיבור הנדסי, חסר יחידות"]},
 "ss13:extension":{"sym":"ΔL","meaning":["שינוי האורך, באותן יחידות כמו האורך ההתחלתי"]},
 "ss13:length":{"sym":"L₀","meaning":["אורך התחלתי"]},
};
export const solidStateSymbolDefinitions={...SYMBOLS,...ss13Symbols};
