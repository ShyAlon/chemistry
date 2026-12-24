import React from 'react';
import {bidiElement} from './bidi-display.js';

export function AufbauChart(){
 return <section className="iq2-aufbau"><h2>Aufbau · סדר אכלוס אלקטרונים</h2>
  <svg viewBox="0 0 300 170" role="img" aria-label="טבלת תתי־קליפות: חצי האלכסונים נקראים מלמעלה למטה, מימין לשמאל">
   <defs><marker id="iq2-arrow" markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto"><path d="M0,0 L6,3 L0,6 Z" fill="#558293"/></marker></defs>
   {[2,3,4,5,6,7,8].map(sum=>{const pts=[];for(let l=3;l>=0;l--){const n=sum-l;if(n>=l+1&&n<=7)pts.push([50+l*62,12+(n-1)*23]);}return pts.length>1?<line key={sum} x1={pts[0][0]+12} y1={pts[0][1]-7} x2={pts.at(-1)[0]-18} y2={pts.at(-1)[1]+7} stroke="#558293" strokeWidth="1.2" markerEnd="url(#iq2-arrow)"/>:null;})}
   {Array.from({length:7},(_,i)=>i+1).flatMap(n=>['s','p','d','f'].map((l,j)=>n>j?<text key={n+l} x={50+j*62} y={17+(n-1)*23} textAnchor="middle" fontSize="13" fill="#132b36" stroke="white" strokeWidth="4" paintOrder="stroke">{n+l}</text>:null))}
  </svg>
  <div className="iq2-equation" dir="ltr">{['1s','2s','2p','3s','3p','4s','3d','4p','5s','4d','5p','6s','4f','5d','6p','7s','5f','6d','7p'].map((label,i)=><React.Fragment key={label}>{i>0?' ':''}<span className="iq2-filling-step">{i>0?'→ ':''}{label}</span></React.Fragment>)}</div>
  <table><caption>קיבולת תתי־קליפות</caption><thead><tr><th>תת־קליפה</th><th>s</th><th>p</th><th>d</th><th>f</th></tr></thead><tbody><tr><th>אורביטלים</th><td>1</td><td>3</td><td>5</td><td>7</td></tr><tr><th>אלקטרונים</th><td>2</td><td>6</td><td>10</td><td>14</td></tr></tbody></table>
  <p className="iq2-legend">כל אלכסון נקרא מהקצה העליון הימני מטה ושמאלה. מוצגות גם תתי־קליפות ריקות לסדר; לרשימת האכלוס עקבו אחר החצים והסדרה שמתחת.</p>
  <ol><li>פאולי: עד שני אלקטרונים בספינים הפוכים בכל אורביטל. הונד: ברמות שוות אנרגיה מאכלסים יחידים בספינים מקבילים לפני זיווג.</li><li>Cr: ‏[Ar]3d⁵4s¹; ‏Cu: ‏[Ar]3d¹⁰4s¹. בקטיוני מעבר מסירים תחילה את ns ורק אחר כך (n−1)d: ‏Fe²⁺ = [Ar]3d⁶.</li></ol>
 </section>;
}
const core=[
 ['2','sp','קווי','180°','BeCl₂'],['3','sp²','משולש מישורי','120°','BF₃'],['4','sp³','טטראהדרלי','109.5°','CH₄'],['5','sp³d*','דו־פירמידה משולשת','90°,120°','PCl₅'],['6','sp³d²*','אוקטאהדרלי','90°','SF₆']
];
const shapes=[
 ['AX₂E','sp²','זוויתי','<120°','SO₂'],['AX₃E','sp³','פירמידה משולשת','≈107°','NH₃'],['AX₂E₂','sp³','זוויתי','≈104.5°','H₂O'],['AX₄E','sp³d*','נדנדה','<90°,<120°','SF₄'],['AX₃E₂','sp³d*','צורת T','≈90°','ClF₃'],['AX₂E₃','sp³d*','קווי','180°','XeF₂'],['AX₅E','sp³d²*','פירמידה ריבועית','≈90°','BrF₅'],['AX₄E₂','sp³d²*','ריבוע מישורי','90°','XeF₄']
];
export function VBStructureTables(){
 return <section><h2>טבלאות מבנים · VB והכלאה / VSEPR</h2>
  <table><caption>ללא זוגות בודדים במרכז</caption><thead><tr>{['SN','הכלאה','צורה','זוויות','דוגמה'].map(h=><th key={h}>{h}</th>)}</tr></thead><tbody>{core.map(row=><tr key={row[0]}>{row.map((v,i)=><td key={i}>{i===2?v:<bdi dir="ltr">{v}</bdi>}</td>)}</tr>)}</tbody></table>
  <table><caption>עם זוגות בודדים · A מרכז, X אטום קשור, E זוג בודד</caption><thead><tr>{['AXₘEₙ','הכלאה','צורת אטומים','זוויות','דוגמה'].map(h=><th key={h}>{h}</th>)}</tr></thead><tbody>{shapes.map(row=><tr key={row[0]}>{row.map((v,i)=><td key={i}>{i===2?v:<bdi dir="ltr">{v}</bdi>}</td>)}</tr>)}</tbody></table>
  <p className="iq2-legend">הכלאה היא תיאור VB מקומי; הצורה נקבעת כאן באמצעות VSEPR. ‏* תוויות פורמליות בקורס למבנים היפרוולנטיים. אין להסיק מהן השתתפות ממשית של d. זוויות NH₃ ו־H₂O הן ערכים מקורבים למולקולות אלה; אינן קבועות לכל AX₃E או AX₂E₂.</p>
  <table><caption>מה נשאר לקשרי π?</caption><thead><tr><th>הכלאה</th><th>הרכב</th><th>p לא מוכלאים</th><th>דוגמה</th></tr></thead><tbody><tr><td>sp</td><td>s + p</td><td>2</td><td>C₂H₂: שני π</td></tr><tr><td>sp²</td><td>s + 2p</td><td>1</td><td>C₂H₄: אחד π</td></tr><tr><td>sp³</td><td>s + 3p</td><td>0</td><td>CH₄: רק σ</td></tr></tbody></table>
 </section>;
}
export function QuickChecks(){return <section><h2>בדיקות מהירות לפני הגשה</h2><ol><li>מטען פורמלי: ב־NH₄⁺ החנקן: ‏5−0−8/2=+1; לכל H מטען 0.</li><li>MO: ‏O₂⁺ נוצר בהסרת אלקטרון מ־π*: סדר הקשר עולה מ־2 ל־2.5; נותר אלקטרון לא מזווג אחד.</li><li>סף גיבס: ‏ΔH=40 kJ·mol⁻¹, ‏ΔS=100 J·mol⁻¹·K⁻¹ ← ‏T*=400 K. ספונטני מעל 400 K בהנחת קביעות הערכים.</li><li>סכום המטענים, מספר האלקטרונים ואיזון האטומים חייבים להתאים לנתוני השאלה. ציינו יחידות, תנאי תוקף וסימן בתשובה.</li></ol></section>}
