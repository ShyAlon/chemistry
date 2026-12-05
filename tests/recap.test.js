import {revertCourseText} from './content-text-revert.js';
import {revertG11,revertG1} from './g11-revert.js';
import {fixT40} from './g15-t40.js';
import catalogueSource from '#catalogue';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {beforeRecap} from './practice-baseline.js';
import {undoNotation} from './notation-baseline.js';
import {numericCorrect,parseRoute} from '../src/logic.js';
import {courses as formulas} from '../src/reference-formulas.js';
const data=structuredClone(catalogueSource);data.courses=data.courses.map(revertCourseText); // reviewed pre-sweep wording; the sweep is pinned in fixtures/content-text-before.json
const course=data.courses[0],added=course.topics.slice(10,12),find=id=>course.topics.find(t=>t.id===id);
const digest=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
const q=(t,n)=>find(t).content.quiz.find(q=>q.id===n);

test('recap edition integrates all ten topics plus affinity and mixed review, with full answers',()=>{
 assert.deepEqual(added.map(t=>t.id),['P11','P12']);
 assert.equal(course.topics.length,16);assert.equal(course.topics.flatMap(t=>t.content.quiz).length,159);
 assert.equal(course.topics.flatMap(t=>t.content.worked.filter(w=>w.recap)).length,23);
 for(const t of course.topics.slice(0,10)){
  assert.ok(t.source.includes('Recap lesson 1'));assert.ok(t.source.includes('שיעור הכנה לבוחן'));
  assert.ok(t.recapSources.recapSlides&&t.recapSources.examPrepSlides);
  assert.ok(t.content.theory.some(b=>b.recap));assert.ok(t.content.worked.some(w=>w.recap));
 }
 for(const t of added){
  assert.equal(t.provenance.answerAuthority,'independently-computed-not-official');
  assert.ok(t.provenance.verificationSources.every(s=>s.startsWith('https://')));
  assert.ok(t.content.theory.some(b=>b.style==='Figure'));assert.ok(t.content.theory.some(b=>b.style==='Callout'));
  assert.equal(new Set(t.content.quiz.map(q=>q.id)).size,t.content.quiz.length);
  for(const q of t.content.quiz){assert.ok(q.prompt&&q.answer);if(q.type==='mcq'){assert.equal(q.options.length,4);assert.ok(q.options[q.correct])}if(q.type==='numeric'){const f=q.fields[0];assert.ok(numericCorrect([String(f.value)],[f.unit],q.fields));assert.ok(!numericCorrect(['0'],[f.unit],q.fields),'zero must not pass a small answer');assert.ok(!numericCorrect([String(f.value*1.1)],[f.unit],q.fields),'10% error must fail')}}
 }
});
test('all 57 previous inorganic questions and IDs stay byte-for-byte identical',()=>{
 assert.equal(digest(course.topics.slice(0,10).map(t=>({id:t.id,quiz:t.content.quiz}))), '972387670deeb57c9f0554dd4f94dcca4ec5fe37b5ebed67eabcbb61edac2b71');
});
test('entire General Chemistry course is unchanged outside the flagged batch3 exam-gap additions',()=>{
 const c=JSON.parse(JSON.stringify(data.courses[1]));
 // G3 quiz 4 gained the additive answerLines display field (one LTR line per compound); the baseline keeps the pre-field digest.
 delete c.topics.find(t=>t.id==='G3').content.quiz.find(q=>q.id===4).answerLines;for(const g of ['G2','G4'])for(const q of c.topics.find(t=>t.id===g).content.quiz){delete q.answerLines;delete q.answerNote}
 for(const t of c.topics){if(t.id==='G15')for(const b of t.content.theory)fixT40(b);t.content.theory=undoNotation(t).content.theory;t.source=t.source.split(' תוספת הכנה למבחן:')[0];for(const k of ['theory','worked','quiz'])t.content[k]=t.content[k].filter(b=>!b.batch3&&!b.batch4&&!b.batch5&&!b.finalPrep);}
 // G10 quiz 1 answer was intentionally repaired in the source audit (3718.55 -> 3718.45 = 3/2*8.3145*298.15); keep the pre-repair text so the baseline digest still proves every other byte.
 c.topics.find(t=>t.id==='G10').content.quiz.find(x=>x.id===1).answer='Ēₖ=3RT/2=3718.55 J/mol.';
 // G10 worked 1 answer line repaired in the same audit round (3718.55 -> 3718.45); same fixture pattern.
 c.topics.find(t=>t.id==='G10').content.worked[0].content=['GC4 עמ׳ 7: מה האנרגיה הקינטית התרגומית הממוצעת למול ב-25°C? R=8.3145.','E=1.5×8.3145×298.15=3718.55 J/mol. למולקולה מחלקים ב-6.022×10²³ ומקבלים כ-6.175×10⁻²¹ J.'];
 // G10 worked 2 question line lost its GC4 page locators in the page-locator sweep; baselines keep the pre-sweep line.
 c.topics.find(t=>t.id==='G10').content.worked[1].content[0]='GC4 עמ׳ 20: N₂ נותן בתא ריק 0.200 atm לאחר זמן נתון. מה לחץ Br₂ באותו זמן ובאותם תנאים? M(N₂)=28, M(Br₂)=160.';
 // G9 question lines lost their course-material locators in the page-locator sweep; baselines keep the pre-sweep lines.
 {const g9=c.topics.find(t=>t.id==='G9');g9.content.worked[0].content[0]='תרגיל בית 4 שאלה 2: גז עובר מ-2.50 ל-1.50 L ומ-25°C ל-50°C. הלחץ ההתחלתי 1.10 atm.';g9.content.worked[1].content[0]='שאלות לדוגמא 2: H₂ ב-762 mmHg וב-2.35 L, He ב-728 mmHg וב-3.17 L, אותה טמפרטורה. מה הלחץ הסופי?';g9.content.quiz.find(q=>q.id===3).prompt='תרגיל בית 4 שאלה 5: גז שמסתו 0.382 g נאסף בנפח 0.256 L ב-28°C. לחץ כולל 1.006 atm ולחץ אדי מים 0.037 atm. R=0.082. מה המסה המולרית?';g9.content.quiz.find(q=>q.id===4).prompt='תרגיל בית 4 שאלה 1: תערובת CH₄ ו-C₂H₂ בלחץ 63 mmHg נותנת בשריפה CO₂ בלחץ 96 mmHg באותו V,T. מה השבר המולי של CH₄?';g9.content.quiz.find(q=>q.id===5).prompt='תרגיל בית 4 שאלה 7: 3 mol N₂F₄, מחצית מתפרקת ל-2NF₂. מה הלחץ החלקי של NF₂ אם הלחץ הכולל 750 mmHg?'}
 {const th=c.topics.find(t=>t.id==='G10').content.theory;
 for(const b of th)delete b.id; // stable ids added for source-coverage mapping; baseline keeps the pre-id digest.
 }
 revertG11(c.topics.find(t=>t.id==='G11'));revertG11(c.topics.find(t=>t.id==='G12'));revertG1(c.topics.find(t=>t.id==='G1'));revertG1(c.topics.find(t=>t.id==='G2'));revertG1(c.topics.find(t=>t.id==='G4'));revertG1(c.topics.find(t=>t.id==='G5'));revertG1(c.topics.find(t=>t.id==='G6'));revertG1(c.topics.find(t=>t.id==='G7'));revertG1(c.topics.find(t=>t.id==='G8'));revertG1(c.topics.find(t=>t.id==='G16'));revertG1(c.topics.find(t=>t.id==='G3'));revertG11(c.topics.find(t=>t.id==='G4'));
 // Errata-note rewordings (course material named by topic); same fixture pattern as the corrections file.
 {const g=c.topics.find(t=>t.id==='G13').content.theory.find(b=>b.text.startsWith('בדיקת סימן'));g.text='בדיקת סימן: אם T₂ > T₁, נקבל P₂ > P₁. בעמ׳ 13 במקור מופיע מינוס מיותר לפני (1/T₁ − 1/T₂); כאן הנוסחה מתוקנת. שטח פנים משנה את קצב האידוי ואת זמן ההגעה לשיווי משקל, לא את לחץ האדים בשיווי משקל כל עוד נותר נוזל.'}
 {const g=c.topics.find(t=>t.id==='G15').content.theory.find(b=>b.text.startsWith('בחומר הקורס על תכונות'));g.text='בעמ׳ 63, 68 ו-74 במקור מופיעים סימני מינוס לא עקביים; לחץ אוסמוטי והעלאת רתיחה אינם שליליים בהגדרות כאן. לעיתים מגדירים את שינוי טמפרטורת הקיפאון כשלילי; זהו הבדל בהגדרה, לא בפיזיקה.'}
 {const g=c.topics.find(t=>t.id==='G11').content.theory.find(b=>b.text.includes("ללא קשרי מימן היינו "));g.text=g.text.replace("ללא קשרי מימן היינו מצפים לנקודת רתיחה נמוכה בהרבה מ-100 °C, בדומה ל-H₂S.","בלי קשרי מימן, מים היו גז בטמפרטורת החדר ולא היו חיים כפי שאנחנו מכירים.")} // G11 life-claim overclaim repaired in the source audit; baseline keeps the pre-repair sentence.
 for(const id of ['G1','G2','G3','G4','G5','G6','G7','G8','G9','G11','G12','G13','G14','G15','G16'])for(const b of c.topics.find(t=>t.id===id).content.theory){delete b.id;fixT40(b)} // G13/G14/G15 gained stable theory-block ids for source-coverage mapping (batch 1); same fixture pattern as G10.
 assert.equal(digest(c),'d0929b3c50f11fd0e378302cf578afd9983ba6cb1110881864eb9dac452d0cf3');
});
test('reviewed earlier inorganic data reconstructs with only documented additions and corrections',()=>{
 assert.equal(digest(course.topics.slice(0,10).map(beforeRecap)),'38794353613b1767eb4ca7f3b11b6f5be37a781ab2cb084488bcba2515cc5126');
 const changes=JSON.parse(readFileSync(new URL('../src/recap-corrections.json',import.meta.url)));
 assert.equal(changes.length,15);
 assert.ok(find('P6').content.theory.some(b=>b.text.includes('P(r)=r²|R(r)|²')));
 assert.ok(find('P8').content.theory.some(b=>b.text.includes('אינו פתרון מדויק')));
 assert.ok(find('P10').content.theory.some(b=>b.text.includes('אנרגיית קשירה חיובית')));
});
test('independent numeric checks cover every new numeric answer and sign convention',()=>{
 const h=6.62607015e-34,c=299792458,e=1.602176634e-19,m=9.1093837139e-31;
 const values={P11:{1:349,2:-24,5:(10+2)/2},P12:{1:16/4,2:13.6*(1/4-1/16),3:h*c/(13.6*e)*1e9,4:h*c/(13.6*(1/4-1/25)*e)*1e9,5:h/(2*m*2.5*e)**.5*1e9,6:h/(4*Math.PI*m*.15e-9),7:4*(7.9/13.6)**.5,8:13.6*3.25**2/36,14:1254-384,17:h/(1.7e6*2.5e-10)/1e-30}};
 for(const [id,questions]of Object.entries(values))for(const [n,v]of Object.entries(questions))assert.ok(Math.abs(q(id,+n).fields[0].value/v-1)<1e-12,id+'/'+n);
 const all=added.flatMap(t=>t.content.quiz.filter(q=>q.type==='numeric'));assert.equal(all.length,13);
 assert.equal(q('P12',17).fields[0].unit,'10⁻³⁰ kg');
 // Source concept-check keys: 4x, 2.55 eV; 91.2 nm; three electrons; free Fe3+ d5.
 assert.equal(q('P12',9).options[q('P12',9).correct],'3');assert.equal(q('P12',10).options[q('P12',10).correct],'Fe³⁺');
});
test('new topic routes and formula coverage coexist',()=>{
 for(const t of added){assert.equal(parseRoute('course/84102/'+t.id,data.courses).topicId,t.id);assert.ok(formulas[0].topics.some(x=>x.id===t.id))}
});
