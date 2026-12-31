import {restorePreP9P10Coverage} from './inorganic-wording-fixture.js';
import {revertOrbitalGuide} from './orbital-guide-revert.js';
import {revertCourseText} from './content-text-revert.js';
import {revertG11,revertG1} from './g11-revert.js';
import {fixT40} from './g15-t40.js';
import catalogueSource from '#catalogue';
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {finalPrep84101 as layer,finalPrepExam as exam} from '../src/final-prep-84101.js';
import {numericCorrect} from '../src/logic.js';
import {undoNotation,undoFormulaReview} from './notation-baseline.js';
import inorganicPractice from './fixtures/inorganic-six-practice.json' with {type:'json'};
import inorganicLegacy from './fixtures/inorganic-legacy-reviewed-delta.json' with {type:'json'};
// Hash every scoped new string before restoring just those fields in physical test copies.
// This preserves the original catalogue and #291 baselines without allowing drift elsewhere.
function revertReviewedInorganicLegacy(topic){
 const rows=inorganicLegacy.topics[topic.id];assert.ok(rows?.length,topic.id);
 const seen=new Set();
 for(const {path,before,approvedSha256} of rows){
  const ref=JSON.stringify(path);assert.ok(path[0]==='content'&&!seen.has(ref),topic.id+ref);seen.add(ref);
  const parent=path.slice(0,-1).reduce((object,key)=>object[key],topic),key=path.at(-1);
  assert.ok(typeof parent[key]==='string' || (Array.isArray(before) && Array.isArray(parent[key]) && path.at(-1)==='answerLines'),topic.id+ref);
  assert.equal(createHash('sha256').update(JSON.stringify(parent[key])).digest('hex'),approvedSha256,topic.id+ref+': reviewed legacy wording changed');
  parent[key]=before;
 }
}

// Preserve the exact #291 W5 and historical catalogue attestations underneath
// the independently reviewed copy edit. Leave every other field in those checks.
function revertP16Worked5Grammar(topic){
 if(topic.id!=='P16')return;
 const w=topic.content.worked[4];
 assert.equal(w.title,inorganicPractice.P16.additions[0].title);
 assert.equal(createHash('sha256').update(JSON.stringify(w)).digest('hex'),'27cbfb136adecb89dbdcb6c4f8b9f8f112767700ed87daaa0ebf51c808d16d8e','P16 worked 5 exact grammar correction');
 const b=w.solutionBlocks[0];
 b.text=b.text.replace('נמוכות יותר בצד שלו','נמוך יותר בצד שלו');
 assert.equal(createHash('sha256').update(JSON.stringify(w)).digest('hex'),inorganicPractice.P16.additions[0].sha256,'P16 worked 5 matches #291 after reverting only the grammar');
}

const catalogue=structuredClone(catalogueSource);
const course=catalogue.courses.find(c=>c.id==='84101');
const topic=id=>course.topics.find(t=>t.id===id);
const R=.08206,NA=6.022e23;
const close=(a,b,rel=1e-8)=>assert.ok(Math.abs(a-b)<=rel*Math.max(1,Math.abs(b)),`${a} != ${b}`);
const includesValues=(text,values)=>{for(const [n,d] of values)assert.ok(text.includes(n.toFixed(d)),`Missing independently calculated ${n.toFixed(d)}`)};
const blocksText=x=>x.solutionBlocks.map(b=>b.math||b.text).join(' ');
const w=(id,i)=>blocksText(layer[id].worked[i]);
const e=id=>exam.find(e=>e.id===id).parts.map(blocksText).join(' ');

test('Solid State SS5-SS8 repair additions and corrections are present in the live catalogue',()=>{
 // Positive assertions next to the before-repair fixture substitution below: reverting one of these repairs must still fail even though the fixture keeps the baseline hash.
 const ss=catalogue.courses.find(c=>c.id==='solid-state');const tp=id=>ss.topics.find(t=>t.id===id);
 assert.ok(tp('SS5').content.theory.some(b=>b.id==='SS5-t19'&&b.text.includes('פלדיום')),'SS5-t19 Pd/Sn callout missing');
 assert.ok(tp('SS6').content.theory.some(b=>b.id==='SS6-t19'&&b.figure==='light-behavior-triptych'),'SS6-t19 triptych figure missing');
 assert.ok(tp('SS6').content.theory.some(b=>b.id==='SS6-t20'&&b.figure==='absorption-edge-sketch'),'SS6-t20 absorption sketch missing');
 assert.ok(tp('SS6').content.worked.some(w=>w.title==='סוג 5: סף הבליעה של אור אדום בסיליקון'),'SS6 red-light threshold worked example missing');
 assert.ok(tp('SS8').content.theory.some(b=>b.id==='SS8-t09'&&b.text.includes('4.436×10²²')),'SS8-t09 rounding-order wording missing');
 assert.ok(tp('SS8').content.worked.find(w=>w.title.startsWith('סוג 1: צפיפות נושאים')).content.some(l=>l.includes('4.436×10²²')),'SS8 worked-1 rounding-order line missing');
 assert.ok(tp('SS8').content.quiz.find(q=>q.id===4).answer.includes('4.436×10²²'),'SS8 quiz 4 rounding-order answer missing');
 assert.ok(tp('SS8').content.quiz.find(q=>q.id===5).answer.includes('8.88×10¹⁶'),'SS8 quiz 5 rounding-order answer missing');
 assert.ok(tp('SS6').content.theory.some(b=>b.id==='SS6-t10'&&b.text.includes('עולה בקנה אחד')),'SS6-t10 model-conditional wording missing');
 assert.ok(tp('SS6').content.quiz.find(q=>q.id===5).answer.includes('אינו הוכחה'),'SS6 quiz 5 conditional answer missing');
 assert.ok(tp('SS6').content.worked.find(w=>w.title.startsWith('סוג 5')).content.some(l=>l.includes('מותרת אנרגטית')),'SS6 worked-5 energetically-allowed wording missing');
 assert.ok(tp('SS7').content.theory.some(b=>b.id==='SS7-t05'&&b.text.includes('e^(-Eg/(2k_B·T))')&&b.text.includes('במונה של המעריכון')),'SS7-t05 exponent grouping missing');
});

test('the Inorganic practice batch adds only the exact six worked examples to P14–P17',()=>{
 const digest=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
 assert.deepEqual(Object.values(inorganicPractice).map(t=>t.additions.length),[2,2,1,1]);
 for(const [id,{baseSha256,additions}] of Object.entries(inorganicPractice)){
  const topic=JSON.parse(readFileSync(new URL(`../src/content/84102/topics/${id}.json`,import.meta.url),'utf8'));
  revertP16Worked5Grammar(topic);
  revertOrbitalGuide(topic);
  const previous=topic.content.worked.length-additions.length;
  assert.deepEqual(additions.map(a=>a.i),additions.map((_,j)=>previous+j+1),id+': additions must be at the end');
  for(const {i,title,sha256} of additions){const w=topic.content.worked[i-1];assert.equal(w.title,title);assert.equal(digest(w),sha256,id+'/worked/'+i);}
  topic.content.worked.splice(previous);
  revertReviewedInorganicLegacy(topic);
  assert.equal(digest(topic),baseSha256,id+': every pre-existing lesson field must match');
 }
});

test('final preparation is append-only on exact reviewed main; every other byte of the parsed catalogue is retained',()=>{
 const original=structuredClone(catalogue);
 // Quiz 2 updates only the obsolete course-scope notice. Pin the exact new
 // fields, then restore their historical values in this test copy only.
 {const ss=original.courses.find(c=>c.id==='solid-state');
  assert.equal(ss.quizScope,"נושאי התרגול לבוחן 2: ספים אופטיים, סימום ומוליכות, מדדי מילר ועקיפת קרני X.");
  assert.equal(ss.sourceNotes[2],"מדריך ההכנה לבוחן 2 כולל תרגילים מקוריים על מוליכים למחצה, מישורי מילר ועקיפה. נושאי התרגול אינם קובעים את היקף הבוחן.");
  const before=JSON.parse(readFileSync(new URL('./fixtures/solid-state-before-expansion.json',import.meta.url)));
  ss.quizScope=before.quizScope;ss.sourceNotes[2]=before.sourceNotes[2];
 }

 for(const t of original.courses.find(c=>c.id==='84102').topics){revertP16Worked5Grammar(t);revertOrbitalGuide(t);}
 // Only P16 survives this older global fixture. Revert its exact later text edits before position-based historical substitutions.
 revertReviewedInorganicLegacy(original.courses.find(c=>c.id==='84102').topics.find(t=>t.id==='P16'));
 // 84102/P16 gained three additive blocks (P16-t59, P16-t60 stepped MO figures, P16-t61 paramagnetic/diamagnetic definition) after this snapshot. They are additive and sit mid-lesson, and the
 // content-text revert below is index-based, so they are dropped first; every other P16 byte is still pinned.
 {const p=original.courses.find(c=>c.id==='84102').topics.find(t=>t.id==='P16');p.content.theory=p.content.theory.filter(b=>!['P16-t59','P16-t60','P16-t61'].includes(b.id));}
 // The historical hash still sees P16; strip only the new, independently pinned tail entry above.
 {const p=original.courses.find(c=>c.id==='84102').topics.find(t=>t.id==='P16');const [w]=inorganicPractice.P16.additions;assert.equal(p.content.worked.length,w.i);assert.equal(p.content.worked.at(-1).title,w.title);p.content.worked.pop();}
 original.courses=original.courses.map(revertCourseText); // the content-text sweep is pinned in fixtures/content-text-before.json
 for(const t of original.courses.find(c=>c.id==='84102').topics)restorePreP9P10Coverage(t);
 // Nuclear E5 was intentionally repaired (source coverage). Its pre-repair topic is kept verbatim as a fixture so the
 // original hash still proves every OTHER topic is byte-identical; E5 itself is pinned by the nuclear snapshot test.
 {const n=original.courses.find(c=>c.id==='nuclear'),i=n.topics.findIndex(t=>t.id==='E5');n.topics[i]=JSON.parse(readFileSync(new URL('./fixtures/nuclear-E5-before-repair.json',import.meta.url)))}
 // Nuclear E6 was intentionally repaired (source coverage, stable ids, reviewer corrections); same fixture pattern as E5.
 {const n=original.courses.find(c=>c.id==='nuclear'),i=n.topics.findIndex(t=>t.id==='E6');n.topics[i]=JSON.parse(readFileSync(new URL('./fixtures/nuclear-E6-before-repair.json',import.meta.url)))}
 // Nuclear E7 was intentionally repaired (source coverage, stable ids, arithmetic and unit corrections); same fixture pattern as E5/E6.
 {const n=original.courses.find(c=>c.id==='nuclear'),i=n.topics.findIndex(t=>t.id==='E7');n.topics[i]=JSON.parse(readFileSync(new URL('./fixtures/nuclear-E7-before-repair.json',import.meta.url)))}
// Nuclear E10 was intentionally repaired (source coverage against the sample poster, stable ids, corrections with citations); same fixture pattern as E7.
{const n=original.courses.find(c=>c.id==='nuclear'),i=n.topics.findIndex(t=>t.id==='E10');n.topics[i]=JSON.parse(readFileSync(new URL('./fixtures/nuclear-E10-before-repair.json',import.meta.url)))}
 // Nuclear E4 was intentionally repaired (source coverage, stable ids, corrections with citations); same fixture pattern as E7.
{const n=original.courses.find(c=>c.id==='nuclear'),i=n.topics.findIndex(t=>t.id==='E4');n.topics[i]=JSON.parse(readFileSync(new URL('./fixtures/nuclear-E4-before-repair.json',import.meta.url)))}
// Nuclear E3 was intentionally repaired (source coverage, stable ids, unsupported-claim and internal-code removals); same fixture pattern as E5-E7.
{const n=original.courses.find(c=>c.id==='nuclear'),i=n.topics.findIndex(t=>t.id==='E3');n.topics[i]=JSON.parse(readFileSync(new URL('./fixtures/nuclear-E3-before-repair.json',import.meta.url)))}
// Nuclear E2 was intentionally repaired (source coverage, stable ids, unsupported-claim and internal-code removals); same fixture pattern as E5-E7.
{const n=original.courses.find(c=>c.id==='nuclear'),i=n.topics.findIndex(t=>t.id==='E2');n.topics[i]=JSON.parse(readFileSync(new URL('./fixtures/nuclear-E2-before-repair.json',import.meta.url)))}
 // Nuclear E8 was intentionally repaired (source coverage, stable ids, arithmetic and unsupported-claim corrections); same fixture pattern as E5-E7.
 {const n=original.courses.find(c=>c.id==='nuclear'),i=n.topics.findIndex(t=>t.id==='E8');n.topics[i]=JSON.parse(readFileSync(new URL('./fixtures/nuclear-E8-before-repair.json',import.meta.url)))}
 // Nuclear E9 was intentionally repaired (source coverage, stable ids, unsupported-claim and internal-code removals); same fixture pattern as E5-E7.
 {const n=original.courses.find(c=>c.id==='nuclear'),i=n.topics.findIndex(t=>t.id==='E9');n.topics[i]=JSON.parse(readFileSync(new URL('./fixtures/nuclear-E9-before-repair.json',import.meta.url)))}
// Nuclear E1 was intentionally repaired (source coverage, stable ids, unsupported-claim and internal-code removals); same fixture pattern as E5-E7.
 {const n=original.courses.find(c=>c.id==='nuclear'),i=n.topics.findIndex(t=>t.id==='E1');n.topics[i]=JSON.parse(readFileSync(new URL('./fixtures/nuclear-E1-before-repair.json',import.meta.url)))}
// Solid State SS1-SS4 gained stable theory-block ids for source-coverage mapping; same fixture pattern as E5/E6.
 // SS5-SS8 were intentionally repaired (source coverage against TA 4/TA 5/MM TA 6, stable ids, corrections, two additive SS6 figures); same fixture pattern.
 for(const id of ['SS1','SS2','SS3','SS4','SS5','SS6','SS7','SS8']){const n=original.courses.find(c=>c.id==='solid-state'),i=n.topics.findIndex(t=>t.id===id);n.topics[i]=JSON.parse(readFileSync(new URL('./fixtures/solid-state-'+id+'-before-repair.json',import.meta.url)))}
 {const n=original.courses.find(c=>c.id==='solid-state');n.topics=n.topics.filter(t=>!['SS9','SS10','SS11','SS12','SS13'].includes(t.id));} // SS9 (P-N junctions and devices, from TA 7) is new content after this snapshot; the hash keeps proving every pre-existing byte.
 original.courses=original.courses.filter(c=>c.id!=='general-chemistry-2');
 // G3 quiz 4 gained the additive answerLines display field (one LTR line per compound); the baseline keeps the pre-field digest.
 delete original.courses.find(c=>c.id==='84101').topics.find(t=>t.id==='G3').content.quiz.find(q=>q.id===4).answerLines;for(const g of ['G2','G4'])for(const q of original.courses.find(c=>c.id==='84101').topics.find(t=>t.id===g).content.quiz){delete q.answerLines;delete q.answerNote}
 // Nano N13 is a new topic authored after the reviewed-main snapshot this hash protects; drop it so the hash still proves every pre-existing byte is retained.
 {const n=original.courses.find(c=>c.id==='nano');n.topics=n.topics.filter(t=>!['N13','N14','N15','N16','N17','N18','N19','N20'].includes(t.id));}
  // The final-prep fixture pins the 84102 inorganic recap as it was before P13 existed. P13 is a later, separate topic, so it is removed from this one fixture copy; the shipped catalogue still contains it and is tested elsewhere.
 {const n=original.courses.find(c=>c.id==='84102');n.topics=n.topics.filter(t=>!['P13','P14','P15','P17','P18'].includes(t.id));}
 // 84102/P3 isotope-abundance example rephrased (pill-adjacent parentheses); the baseline keeps the pre-repair sentence.
 {const b=original.courses.find(c=>c.id==='84102').topics.find(t=>t.id==='P3').content.theory[7];b.text='איזוטופים (isotopes): אותו Z, A שונה. דוגמה: Ne-20 (90.5%), Ne-21 (0.3%), Ne-22 (9.2%).';}
 // 84102/P11 electron affinity now uses the standard EA symbol with the sign convention in words instead of the minted EA_course label; the baseline keeps the pre-fix strings.
 {const p=original.courses.find(c=>c.id==='84102').topics.find(t=>t.id==='P11');
  p.content.theory[4].text='ΔE_attach = −EA_course';
  p.content.theory[5].text='דוגמת הקורס לכלור: ΔE≈−349 kJ/mol ולכן EA_course≈+349 kJ/mol. מקורות אחרים, ובהם OpenStax, מכנים את ΔE עצמו EA. לכן כותבים את התהליך ואת הגדרת הסימן בכל פתרון, במקום להשוות מספרים בעלי סימנים שונים.';
  p.content.worked[0].content[1]='EA_course=−ΔE=+349 kJ/mol. התהליך אקסותרמי. מקור שמשתמש ב-EA=ΔE ירשום −349 לאותו תהליך; אין סתירה פיזיקלית.';
  p.content.worked[1].content[0]='תהליך הוספת אלקטרון דורש 24 kJ/mol. רשמו ΔE ו-EA_course.';
  p.content.worked[1].content[1]='ΔE=+24 kJ/mol כי יש להשקיע אנרגיה. EA_course=−24 kJ/mol. זו אינה אנרגיית יינון, מפני שאלקטרון נוסף ולא מוסר.';
  p.content.worked[2].content[0]='לצורך מודל בלבד נתונים IE=10 eV ו-EA_course=2 eV. חשבו (IE+EA)/2.';
  p.content.worked[2].content[1]='הממוצע הוא 6 eV. אם במקום EA_course ניתן ΔE_attach=−2 eV, יש להפוך תחילה את הסימן. אין לרשום 6 כערך Pauling חסר יחידות.';
  p.content.quiz[1].prompt='בתהליך הוספת אלקטרון נדרשים 24 kJ/mol. מה EA_course=−ΔE?';
  p.content.quiz[1].answer='המערכת קולטת אנרגיה: ΔE=+24 ולכן EA_course=−24 kJ/mol.';
  p.content.quiz[4].prompt='במודל Mulliken היפותטי IE=10 eV ו-EA_course=2 eV. חשבו (IE+EA)/2 ביחידות eV.';}
 for(const c of original.courses)for(const t of c.topics){
  if(c.id==='84101'&&t.id==='G15')for(const b of t.content.theory)fixT40(b);
  if(c.id==='84101')t.content.theory=undoNotation(t).content.theory;
  else undoFormulaReview(t);
  t.source=t.source.split(' תוספת הכנה למבחן:')[0];
  for(const key of ['theory','worked','quiz'])t.content[key]=t.content[key].filter(b=>!b.finalPrep&&!b.batch4&&!b.batch5);
 }
 // G10 quiz 1 answer was intentionally repaired in the source audit (3718.55 -> 3718.45); same fixture pattern as E5/E6/SS1-SS4 above.
 original.courses.find(c=>c.id==='84101').topics.find(t=>t.id==='G10').content.quiz.find(x=>x.id===1).answer='Ēₖ=3RT/2=3718.55 J/mol.';
 // G10 worked 1 ("סוג 1") answer line was intentionally repaired in the same audit round (3718.55 -> 3718.45) and later re-laid-out as short math lines; restore the whole pre-audit array.
 original.courses.find(c=>c.id==='84101').topics.find(t=>t.id==='G10').content.worked[0].content=['GC4 עמ׳ 7: מה האנרגיה הקינטית התרגומית הממוצעת למול ב-25°C? R=8.3145.','E=1.5×8.3145×298.15=3718.55 J/mol. למולקולה מחלקים ב-6.022×10²³ ומקבלים כ-6.175×10⁻²¹ J.'];
 // G10 worked 2 question line lost its GC4 page locators in the page-locator sweep; baselines keep the pre-sweep line.
 original.courses.find(c=>c.id==='84101').topics.find(t=>t.id==='G10').content.worked[1].content[0]='GC4 עמ׳ 20: N₂ נותן בתא ריק 0.200 atm לאחר זמן נתון. מה לחץ Br₂ באותו זמן ובאותם תנאים? M(N₂)=28, M(Br₂)=160.';
 // G9 question lines lost their course-material locators in the page-locator sweep; baselines keep the pre-sweep lines.
 {const g9=original.courses.find(c=>c.id==='84101').topics.find(t=>t.id==='G9');g9.content.worked[0].content[0]='תרגיל בית 4 שאלה 2: גז עובר מ-2.50 ל-1.50 L ומ-25°C ל-50°C. הלחץ ההתחלתי 1.10 atm.';g9.content.worked[1].content[0]='שאלות לדוגמא 2: H₂ ב-762 mmHg וב-2.35 L, He ב-728 mmHg וב-3.17 L, אותה טמפרטורה. מה הלחץ הסופי?';g9.content.quiz.find(q=>q.id===3).prompt='תרגיל בית 4 שאלה 5: גז שמסתו 0.382 g נאסף בנפח 0.256 L ב-28°C. לחץ כולל 1.006 atm ולחץ אדי מים 0.037 atm. R=0.082. מה המסה המולרית?';g9.content.quiz.find(q=>q.id===4).prompt='תרגיל בית 4 שאלה 1: תערובת CH₄ ו-C₂H₂ בלחץ 63 mmHg נותנת בשריפה CO₂ בלחץ 96 mmHg באותו V,T. מה השבר המולי של CH₄?';g9.content.quiz.find(q=>q.id===5).prompt='תרגיל בית 4 שאלה 7: 3 mol N₂F₄, מחצית מתפרקת ל-2NF₂. מה הלחץ החלקי של NF₂ אם הלחץ הכולל 750 mmHg?'}
 // G10 worked 11 (מהלך חופשי) and worked 12 (חימום Cv) were re-laid-out as short math lines in the visual review round; restore their pre-layout arrays.
 original.courses.find(c=>c.id==='84101').topics.find(t=>t.id==='G10').content.worked[10].content=['כלי מכיל CO₂ ב-27°C ובלחץ 0.60 atm. קוטר המולקולה ρ = 3.4 Å. מה המהלך החופשי הממוצע, וכמה פעמים בשנייה מתנגשת מולקולה ממוצעת?','P = 0.60×101325 = 60,795 Pa. λ = 8.314×300.15/(√2·π·(3.4×10⁻¹⁰)²×6.022×10²³×60,795) = 1.33×10⁻⁷ m, כלומר כ-133 nm. v_avg = √(8×8.314×300.15/(π×0.044)) = 380 m/s, ולכן z = 380/1.33×10⁻⁷ ≈ 2.9×10⁹ התנגשויות בשנייה. שימו לב: M הומר לק"ג למול, הלחץ לפסקל והקוטר למטר — לפני ההצבה.'];
 original.courses.find(c=>c.id==='84101').topics.find(t=>t.id==='G10').content.worked[11].content=['0.200 mol N₂ (מולקולה קווית) בכלי קשיח מחוממים מ-25°C ל-125°C. כמה חום נדרש, בג׳ול ובקלוריות?','N₂ קווית ← Cv = 5R/2. q = 0.200×2.5×8.314×100 = 416 J. בקלוריות: q = 0.200×2.5×1.987×100 = 99.4 cal. להשוואה: גז חד־אטומי באותה כמות היה דורש 0.200×1.5×8.314×100 = 249 J בלבד — אין לו סיבובים "להאכיל".'];
 // G10 worked 13 (van der Waals/Z) displayed-precision reconciliation (52.88 unrounded in the Z substitution); restore the pre-repair array.
 original.courses.find(c=>c.id==='84101').topics.find(t=>t.id==='G10').content.worked[12].content=['דוחסים 1.00 mol CO₂ ל-0.500 L ב-100°C. נתון a = 3.52 L²·atm/mol² ו-b = 0.0427 L/mol. חשבו את הלחץ לפי ואן דר ואלס, את מקדם הדחיסות Z, ומה לומדים ממנו.','אידיאלי: P = 0.08206×373.15/0.500 = 61.2 atm. ואן דר ואלס: P = RT/(V−b) − a/V² = 30.62/0.4573 − 3.52/0.25 = 66.96 − 14.08 = 52.9 atm. מקדם הדחיסות: Z = PV/RT = 52.9×0.500/30.62 = 0.863. Z<1: בתנאים אלה המשיכה הבין־מולקולרית (a) מנצחת את תיקון הנפח העצמי (b) — הגז נדחס יותר ממה שהמודל האידיאלי חוזה.'];
 // G10 theory 36/39 (post-undoNotation) gained source-audit applicability caveats (hard-sphere dilute-gas model; real-gas Cv slightly above classical values); same fixture pattern.
 {const th=original.courses.find(c=>c.id==='84101').topics.find(t=>t.id==='G10').content.theory;
 for(const b of th)delete b.id; // G10 gained stable theory-block ids for source-coverage mapping; same fixture pattern as SS1-SS4.
 revertG11(original.courses.find(c=>c.id==='84101').topics.find(t=>t.id==='G11'));revertG11(original.courses.find(c=>c.id==='84101').topics.find(t=>t.id==='G12'));revertG1(original.courses.find(c=>c.id==='84101').topics.find(t=>t.id==='G1'));revertG1(original.courses.find(c=>c.id==='84101').topics.find(t=>t.id==='G2'));revertG1(original.courses.find(c=>c.id==='84101').topics.find(t=>t.id==='G4'));revertG1(original.courses.find(c=>c.id==='84101').topics.find(t=>t.id==='G16'));revertG1(original.courses.find(c=>c.id==='84101').topics.find(t=>t.id==='G5'));revertG1(original.courses.find(c=>c.id==='84101').topics.find(t=>t.id==='G6'));revertG1(original.courses.find(c=>c.id==='84101').topics.find(t=>t.id==='G7'));revertG1(original.courses.find(c=>c.id==='84101').topics.find(t=>t.id==='G8'));revertG1(original.courses.find(c=>c.id==='84101').topics.find(t=>t.id==='G3'));revertG11(original.courses.find(c=>c.id==='84101').topics.find(t=>t.id==='G4'));
 {const g=original.courses.find(c=>c.id==='84101').topics.find(t=>t.id==='G11').content.theory.find(b=>b.text.includes("ללא קשרי מימן היינו "));g.text=g.text.replace("ללא קשרי מימן היינו מצפים לנקודת רתיחה נמוכה בהרבה מ-100 °C, בדומה ל-H₂S.","בלי קשרי מימן, מים היו גז בטמפרטורת החדר ולא היו חיים כפי שאנחנו מכירים.")} // G11 life-claim overclaim repaired in the source audit; baseline keeps the pre-repair sentence.
 // Errata-note rewordings (course material named by topic); same fixture pattern as the corrections file.
 {const g=original.courses.find(c=>c.id==='84101').topics.find(t=>t.id==='G13').content.theory.find(b=>b.text.startsWith('בדיקת סימן: אם T₂ > T₁, נ'));g.text='בדיקת סימן: אם T₂ > T₁, נקבל P₂ > P₁. בעמ׳ 13 במקור מופיע מינוס מיותר לפני (1/T₁ − 1/T₂); כאן הנוסחה מתוקנת. שטח פנים משנה את קצב האידוי ואת זמן ההגעה לשיווי משקל, לא את לחץ האדים בשיווי משקל כל עוד נותר נוזל.'}
 {const g=original.courses.find(c=>c.id==='84101').topics.find(t=>t.id==='G15').content.theory.find(b=>b.text.startsWith('בחומר הקורס על תכונות קול'));g.text='בעמ׳ 63, 68 ו-74 במקור מופיעים סימני מינוס לא עקביים; לחץ אוסמוטי והעלאת רתיחה אינם שליליים בהגדרות כאן. לעיתים מגדירים את שינוי טמפרטורת הקיפאון כשלילי; זהו הבדל בהגדרה, לא בפיזיקה.'}
 for(const id of ['G1','G2','G3','G4','G5','G6','G7','G8','G9','G11','G12','G13','G14','G15','G16'])for(const b of original.courses.find(c=>c.id==='84101').topics.find(t=>t.id===id).content.theory){delete b.id;fixT40(b)} // G13/G14/G15 gained stable theory-block ids for source-coverage mapping (batch 1); same fixture pattern as G10.
  th.find(b=>(b.text||'').includes('המהלך החופשי הממוצע λ')).text='המהלך החופשי הממוצע λ הוא המרחק שמולקולה עוברת בין התנגשות להתנגשות. הוא מתקצר כשהלחץ עולה (יותר מולקולות בדרך) וכשהמולקולות גדולות (קוטר ρ גדול — שטח חתך גדול יותר).';
  const cvb=th.find(b=>(b.text||'').includes('אלו ערכי מינימום'));
  cvb.text=cvb.text.replace('מתעוררת ו-Cv גדל מעבר להם, וגם סביב טמפרטורת החדר הערכים הנמדדים בגזים ממשיים מעט גבוהים מהמודל הקלאסי. לכן','מתעוררת ו-Cv גדל מעבר להם. לכן');}
 // G9 enrichment-layer paragraph (converted notation block) is not in the topic JSON, so the content-text fixture cannot reach it; restore the reviewed wording here.
 {const g=original.courses.find(c=>c.id==='84101').topics.find(t=>t.id==='G9').content.theory.find(b=>(b.text||'').includes('היחידה הקובעת את R'));g.text=g.text.replace('היא שגיאת היחידות הנפוצה. והטמפרטורה','היא שגיאת היחידות הנפוצה בקורס. והטמפרטורה')}
 assert.equal(createHash('sha256').update(JSON.stringify(original)).digest('hex'),'b906701f6c39d2883ee94a731810ba9d40fd78e6df7b6e2683e06bb95fa19da0');
 assert.equal(course.topics.length,16);
 for(const [id,add] of Object.entries(layer)){
  for(const k of ['theory','worked','quiz'])assert.deepEqual(topic(id).content[k].filter(x=>x.finalPrep).map(x=>{if(k!=='theory'||id!=='G12')return x;const {id:_ignored,...r}=x;return r}),add[k]);
  const ids=topic(id).content.quiz.map(q=>q.id);assert.equal(new Set(ids).size,ids.length);
  const origIds=topic(id).content.quiz.filter(q=>!q.finalPrep&&!q.batch5).map(q=>q.id);
  // G3's batch5 quiz additions (ids 6-22) already continue its original 1-5; the final-prep batch continues after all existing ids.
  const priorIds=topic(id).content.quiz.filter(q=>!q.finalPrep).map(q=>q.id);
  assert.equal(add.quiz[0].id,Math.max(...(id==='G3'?priorIds:origIds))+1);
 }
 assert.equal(Object.values(layer).flatMap(x=>x.worked).length,22);
 assert.equal(Object.values(layer).flatMap(x=>x.quiz).length,30);
 // The original eight exam objects are pinned down to their source serialization.
 // The eight givens were intentionally restructured for phone readability (one item per line, pure-LTR value lines,
 // explicit units; facts and numbers unchanged); the fixture digest was re-pinned, same pattern as the repairs above.
 // It was re-pinned again when the fission example's note about a source error was reworded as a plain explanation (no call-out of the source).
 let source=readFileSync(new URL('../src/exam-84101.js',import.meta.url),'utf8');
 source=source.replace("import {finalPrepExam} from './final-prep-84101.js';\n",'').replace(' ...finalPrepExam,\n','');
 const fixture=JSON.parse(readFileSync(new URL('./fixtures/final-prep-exam-baseline.json',import.meta.url)));
 assert.equal(createHash('sha256').update(source).digest('hex'),fixture.sourceSha256);
});

test('all new numeric quiz answers are independently recalculated and accepted with their units',()=>{
 const pressure=R*320/(.75-.04)-3.6/.75**2;
 const radius=Math.sqrt(3)/4*(200/(NA*12))**(1/3)*1e10;
 const expected={G3:[1.433/143.32*35.45/1.466*100,.512*R*428.15/(.706*.2)],G10:[3.6/(R*.04),pressure*.75/(R*320),R*300/.5*(1/.98-.95),1/.96-.04,(()=>{const nr=1*4*6*2.8*1000/(R*299.15);return .0731/(nr+.0731)*1e6})(),R*297.15*1.3243/(8.5-1.3243*.03707)-4.17*1.3243**2/8.5**2],G12:[radius,2000/12,Math.sqrt(2)/4*(4*63.546/(NA*8.933))**(1/3)*1e10],G13:[20*Math.exp(30000/8.314*(1/300-1/330)),.035*1.505*18/(R*300.15),8.314*Math.log(1/.655)/(1/88.451-1/92.338),1/(1/92.338-8.314*Math.log(1.4)/7392)],G15:[1.86*(3*.01+.02)/.1,.4,.05*R*298.15/.105,.7]};
 for(const [id,values] of Object.entries(expected)){
  const qs=layer[id].quiz.filter(q=>q.type==='numeric');assert.equal(qs.length,values.length);
  qs.forEach((q,i)=>{close(q.fields[0].value,values[i]);assert.ok(numericCorrect([String(values[i])],[q.fields[0].unit],q.fields));});
 }
 for(const add of Object.values(layer))for(const q of add.quiz){assert.ok(q.answer.length>30);if(q.type==='mcq'){assert.equal(q.options.length,4);assert.ok(q.options[q.correct]);}}
});

test('every new worked real-gas answer independently computes; fitted measurements reproduce both inputs',()=>{
 const pid=R*320/.75,rep=R*320/.71,att=3.6/.75**2,p=rep-att;
 includesValues(w('G10',0),[[pid,3],[rep,3],[att,3],[p,3],[p/pid,5],[rep-pid,3]]);
 const a=R*300/.5*(1/.98-.95);includesValues(w('G10',1),[[a,5]]);
 const P1=.2*R*320/.092-2.4*.2**2/.1**2,P2=.2*R*200/.092-2.4*.2**2/.1**2;
 const D=.2*R*(320-200)/(P1-P2),b=(.1-D)/.2,ainferred=(.2*R*320/D-P1)*.1**2/.2**2;
 close(b,.04);close(ainferred,2.4);const pt=.2*R*280/(.2-.2*b)-ainferred*.2**2/.2**2;
 includesValues(w('G10',2),[[P1-P2,6],[pt,5],[pt*.2/(.2*R*280),6]]);
 includesValues(w('G10',3),[[3.6/(R*.04),3],[1/.96-.04,6]]);
 const n=.5*10/(R*300),nb=.6*n,pMix=nb*R*330/(.3-nb*.035)-1.5*nb**2/.3**2;
 includesValues(w('G10',4),[[n,6],[nb,6],[.3-nb*.035,6],[pMix,5]]);
 const nTotal=.15,xi=.18-nTotal,produced=2*xi;close(produced,.06);close(produced/.1,.6);
 const pReact=produced*R*350/(.1-produced*.04)-3.6*produced**2/.1**2;
 includesValues(w('G10',5),[[pReact,5]]);
 // Critical units: a has pressure*volume²/mol²; b volume/mol; both Z terms dimensionless.
 const z1=1/(1-.04)-3.6/(R*320),z2=(R*320/(1-.04)-3.6)/(R*320);close(z1,z2);
});

test('all new worked crystal, phase and solution calculations independently recompute',()=>{
 const r=125e-10,ab=4*r/Math.sqrt(3),af=2*Math.sqrt(2)*r;
 includesValues(w('G12',0),[[ab*1e10,3],[af*1e10,3],[2*60/(NA*ab**3),5],[4*60/(NA*af**3),5]]);
 const a=(200/(NA*12))**(1/3);includesValues(w('G12',1),[[a*1e10,4],[Math.sqrt(3)*a/4*1e10,4],[2000/12,4]]);
 includesValues(w('G13',0),[[20*Math.exp(30000/8.314*(1/300-1/330)),5]]);
 includesValues(w('G13',1),[[.035*1.505*18/(R*300.15),6]]);
 const ns=3*.01+.02,nw=100/18;
 includesValues(w('G15',0),[[1.86*ns/.1,5],[ns*R*298.15/.105,5],[23.76*nw/(nw+ns),5]]);
 const particles=.8928*.5/1.86,alpha=particles/.1-2;close(alpha,.4);
 close(.1+.04,.06+2*.04);includesValues(w('G15',1),[[particles*R*300/.52,5]]);
 close(1.4625/58.5*2,.05);assert.ok(w('G15',2).includes('180.00'));
 const M=5.12*2.4/(1.2*.1),i=2.0925/(1.86*(4.8/M)/.1);close(M,102.4);close(i,2.4);close((i-1)/2,.7);
 includesValues(w('G15',3),[[M,5],[i,6]]);
 const a13c=(4*178.49/(NA*13.28))**(1/3);
 includesValues(w('G12',2),[[a13c*1e10,2],[a13c/(2*Math.sqrt(2))*1e10,2],[4*158.02/Math.sqrt(3),2],[13.28*(2/4)*(446.94/364.93)**3,2]]);
 const dH14=8.314*Math.log(1/.721)/(1/115.762-1/119.812),a14c=(4*83.798/(NA*3.091))**(1/3);
 includesValues(w('G13',2),[[dH14,1],[a14c*1e10,2],[a14c/(2*Math.sqrt(2))*1e10,2]]);
 includesValues(w('G13',3),[[8.314*Math.log(1/.488)/(1/91.683-1/96.114),1]]);
});

test('all eight new three-part exam scenarios independently recompute',()=>{
 assert.deepEqual(exam.map(p=>p.id),['E9','E10','E11','E12','E13','E14','E15','E16']);
 for(const p of exam){assert.equal(p.parts.length,3);assert.ok(p.given.length>80);}
 for(const [M,a,b] of [[44,3.592,.04267],[4,.0341,.0237]]){
  const n=20/M,pi=n*R*310,P=n*R*310/(1-n*b)-a*n*n;
  includesValues(e('E9'),[[n,6],[pi,5],[P,5],[P/pi,6]]);
 }
 const n=.15,V=.12,T1=330,T2=230,a=2,b=.045,D=V-n*b;
 const P1=n*R*T1/D-a*n*n/V**2,P2=n*R*T2/D-a*n*n/V**2;
 const backD=n*R*(T1-T2)/(P1-P2);close(backD,D);close((V-backD)/n,b);
 const Ptarget=n*R*290/(.24-n*b)-a*n*n/.24**2;
 includesValues(e('E10'),[[P1,6],[P2,6],[Ptarget,6],[Ptarget*.24/(n*R*290),6]]);
 const extent=.22-.18;close(2*extent/.12,2/3);const Pco=.08*R*340/(.12-.08*.04)-3.5*.08**2/.12**2;
 includesValues(e('E11'),[[Pco,6],[Pco*.12/(.08*R*340),6]]);
 includesValues(e('E12'),[[2.5/(R*.05),6],[1/.96-.04,6]]);
 const rad=125e-10,ab=4*rad/Math.sqrt(3),af=2*Math.sqrt(2)*rad,df=240/(NA*af**3);
 includesValues(e('E13'),[[ab*1e10,6],[af*1e10,6],[120/(NA*ab**3),6],[df,6],[180/df,6]]);
 includesValues(e('E14'),[[20*Math.exp(30000/8.314*(1/300-1/330)),6]]);
 const ns=.008*3+.016;includesValues(e('E15'),[[1.86*ns/.1,6],[ns*R*300/.11,6],[26.5*(100/18)/(100/18+ns),6]]);
 const ns16=.8556*.4/1.86;close(ns16,.184);close(ns16/.08-2,.3);close(.08+.024,.056+2*.024);
 includesValues(e('E16'),[[ns16,6],[ns16*R*300/.42,6]]);
});

test('Boyle curve values and model warnings are explicit',()=>{
 const a=3.592,b=.04267,TB=a/(R*b);
 for(const c of [0,.1,1,4]){const z=1/(1-b*c)-a*c/(R*TB);close(z-1,(b*c)**2/(1-b*c));}
 assert.ok(layer.G10.theory.some(x=>x.figure==='real-gas-boyle'));
 const figure=readFileSync(new URL('../src/figures-final-prep.jsx',import.meta.url),'utf8');
 assert.ok([...figure.matchAll(/size=\{(\d+)\}/g)].every(m=>+m[1]>=18));
 const text=layer.G10.theory.map(x=>x.text).join(' ');assert.ok(text.includes('מסדר שני'));assert.ok(text.includes('−130°C'));
 assert.ok(layer.G13.theory.some(x=>x.text.includes('הקריטית')&&x.text.includes('אומדן')));
});


test('all 46 new solutions use explicit prose/math blocks with no RTL text inside calculations',()=>{
 const solutions=[...Object.values(layer).flatMap(t=>t.worked),...exam.flatMap(p=>p.parts)];
 assert.equal(solutions.length,46);
 for(const s of solutions){assert.ok(s.solutionBlocks.length>0);for(const b of s.solutionBlocks){assert.ok(b.math||b.text);if(b.math)assert.ok(!/[\u0590-\u05ff]/u.test(b.math));}}
});
