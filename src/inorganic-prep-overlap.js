// Fixed internuclear z axis; idealized symmetry, not a prediction of net stability.
export const overlapCases=[
 {id:'ss',label:'1s(A) + 1s(B)',kind:'sigma',reason:'חפיפה חזיתית בעלת סימטריה סביב ציר הקשר: σ. אין צורך בהכלאה.'},
 {id:'spz',label:'s(A) + p_z(B)',kind:'sigma',reason:'אורביטל p מכוון לאורך ציר הקשר z ולכן החפיפה המותרת חזיתית: σ.'},
 {id:'spx',label:'s(A) + p_x(B)',kind:'none',reason:'שני סימני p_x נותנים תרומות שוות והפוכות מול s הסימטרי, ולכן החפיפה מתאפסת.'},
 {id:'pxpx',label:'p_x(A) + p_x(B)',kind:'pi',reason:'שני p_x מקבילים וניצבים לציר z. מתקבלת חפיפה צידית עם מישור צומת המכיל את הציר: π.'},
 {id:'pxpy',label:'p_x(A) + p_y(B)',kind:'none',reason:'האוריינטציות מאונכות זו לזו בסימטריה הנתונה. התרומות לחפיפה מבטלות זו את זו.'},
 {id:'pzpz',label:'p_z(A) + p_z(B)',kind:'sigma',reason:'שני האורביטלים מצביעים לאורך ציר הגרעינים. המותרת היא סימטריית σ, לא π רק מפני שמדובר ב־p.'},
 {id:'dz2',label:'d_z²(A) + d_z²(B)',kind:'sigma',reason:'לאונות לאורך ציר z סימטריית σ. אורביטל d אינו מחייב סימטריית δ.'},
 {id:'dxz',label:'d_xz(A) + d_xz(B)',kind:'pi',reason:'לאורביטלי d_xz ביחס לציר z יש סימטריית π תואמת, עם מישור צומת אחד המכיל את הציר.'},
 {id:'dxy',label:'d_xy(A) + d_xy(B)',kind:'delta',reason:'ארבע האונות בשני המרכזים מכוונות בסימטריית δ מתאימה: שני מישורי צומת המכילים את ציר z.'},
];
