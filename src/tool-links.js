// Topic <-> tool links. One registry, read by the topic page (tools for this topic) and by each tool page (topics that use it).
// kind 'app' is a page under #/tools/<id>; kind 'figure' is an interactive figure inside a lesson (figure id and block id).
// Labels are copied from the lesson content and checked against it by tests/tool-links.test.js, so a rename fails loudly.
export const TOOL_LINKS=[
 {id:'eq-explorer',kind:'figure',title:'חוקר שיווי משקל',figure:'eq-explorer',block:'E1-t71',topics:[{course:'general-chemistry-2',topic:'E1'}]},
 {id:'le-chatelier-sim',kind:'figure',title:'סימולציית לה שטלייה',figure:'le-chatelier-sim',block:'E2-t46',topics:[{course:'general-chemistry-2',topic:'E2'}]},
 {id:'eq-extract-tool',kind:'figure',title:'כלי מיצוי',figure:'eq-extract-tool',block:'E2-t50',topics:[{course:'general-chemistry-2',topic:'E2'}]},
 {id:'ab-direction-tool',kind:'figure',title:'כיוון תגובת חומצה-בסיס',figure:'ab-direction-tool',block:'E3-t50',topics:[{course:'general-chemistry-2',topic:'E3'}]},
 {id:'ph-weak-acid-tool',kind:'figure',title:'מחשבון pH לחומצה חלשה',figure:'ph-weak-acid-tool',block:'E4-t40',topics:[{course:'general-chemistry-2',topic:'E4'}]},
 {id:'buffer-tool',kind:'figure',title:'מחשבון בופר',figure:'buffer-tool',block:'E5-t37',topics:[{course:'general-chemistry-2',topic:'E5'}]},
 {id:'tit-curve-tool',kind:'figure',title:'עקומת טיטרציה',figure:'tit-curve-tool',block:'E6-t43',topics:[{course:'general-chemistry-2',topic:'E6'}]},
 {id:'ksp-tool',kind:'figure',title:'מחשבון מסיסות',figure:'ksp-tool',block:'E7-t53',topics:[{course:'general-chemistry-2',topic:'E7'}]},
 {id:'cal-tool',kind:'figure',title:'מחשבון חום (q = mcΔT)',figure:'thermo-cal-tool',block:'E8-t45',topics:[{course:'general-chemistry-2',topic:'E8'}]},
 {id:'vsepr',kind:'app',title:'צורת מולקולה (VSEPR)',topics:[{course:'84102',topic:'P14'},{course:'84102',topic:'P15'}]},
 {id:'lewis',kind:'app',title:'מבנה לואיס',topics:[{course:'84102',topic:'P14'},{course:'84102',topic:'P15'}]},
 {id:'mo',kind:'app',title:'אורביטלים מולקולריים (MO)',topics:[{course:'84102',topic:'P15'},{course:'84102',topic:'P16'}]},
 {id:'gas',kind:'app',title:'גז אידיאלי',topics:[{course:'84101',topic:'G9'}]},
 {id:'gas-real',kind:'app',title:'גז אמיתי (ואן דר ואלס)',topics:[{course:'84101',topic:'G10'}]},
 {id:'acid-base',kind:'app',title:'חומצה-בסיס: pH של תמיסות',topics:[{course:'general-chemistry-2',topic:'E4'}]},
];
export const toolHref=t=>t.kind==='app'?'#/tools/'+t.id:null;
export const toolBlockAnchor=block=>'topic-tool-'+block;
export const topicHref=({course,topic})=>'#course/'+course+'/'+topic+'/theory';
export const toolsForTopic=(course,topic)=>TOOL_LINKS.filter(t=>t.topics.some(x=>x.course===course&&x.topic===topic));
export const toolById=id=>TOOL_LINKS.find(t=>t.id===id)||null;
// Topic names as shown on the topic page.
export const TOPIC_LABELS={
 "84101/G9": "גזים אידיאליים ותערובות",
 "84101/G10": "תורה קינטית, אפוזיה וגזים ממשיים",
 "84102/P14": "מבנה לואיס, רזוננס, VSEPR וקוטביות",
 "84102/P15": "חריגות לאוקטט, VSEPR, מומנט דיפול ותורת MO",
 "84102/P16": "תורת MO למולקולות הטרו־גרעיניות: CO, NO ו־NO⁺",
 "general-chemistry-2/E1": "שיווי משקל כימי: Kc, Kp, Kx ו-Q",
 "general-chemistry-2/E2": "הסטת שיווי משקל והתפלגות בין ממיסים",
 "general-chemistry-2/E4": "pH, חומצות ובסיסים חלשים ופוליפרוטיים",
 "general-chemistry-2/E5": "בופרים ואפקט היון המשותף",
 "general-chemistry-2/E6": "טיטרציות ועקומות טיטרציה",
 "general-chemistry-2/E7": "מסיסות ומכפלת מסיסות (Ksp)",
 "general-chemistry-2/E8": "תרמודינמיקה א׳: חום, עבודה ואנתלפיה",
 "general-chemistry-2/E3": "חומצות ובסיסים: הגדרות ועוצמה"
};
