import {NanoReferences} from './NanoReferences.jsx';
import {TheoryReader} from './TheoryReader.jsx';
import {LongFormulaTheory} from './LongFormulaTheory.jsx';
import {authoredReactionFor} from './authored-reactions.js';
import {AuthoredReactionProse} from './AuthoredReaction.jsx';
import {LongFormulaProse} from './LongFormulaProse.jsx';
import {formulaBlockKey,isTheoryProse} from './long-formula-rows.js';
import {DenseTheoryLayout} from './DenseTheoryLayout.jsx';
import {reviewedTheoryLayout} from './reviewed-theory-layout.js';
import {HeaderMore} from './header-more.jsx';
import {useProgress,ProgressNotice,progressLabels} from './Progress.jsx';
import {FinalPrepSolution} from './FinalPrepSolution.jsx';
import {AuthGate} from './AuthGate.jsx';
import {Chat} from './Chat.jsx';
import {PomodoroTimer} from './pomodoro/PomodoroTimer.jsx';
const Planner=lazy(()=>import('./planner/Planner.jsx').then(m=>({default:m.Planner})));
import {auth as firebaseAuth,db as firebaseDb} from './firebase-init.js';
import {signOut} from 'firebase/auth';
const PaperDiscussion=lazy(()=>import('./PaperDiscussion.jsx').then(m=>({default:m.PaperDiscussion})));
import {CourseActions} from './CourseActions.jsx';
import {parseInorganicPrepRoute} from './inorganic-quiz-prep-routes.js';
import {parsePrepPathRoute,prepStepForTopic,prepNextOf,isReviewTopic} from './prep-paths.js';
const InorganicQuizPrep=lazy(()=>import('./InorganicQuizPrep.jsx').then(m=>({default:m.InorganicQuizPrep})));
const PrepPath=lazy(()=>import('./PrepPath.jsx').then(m=>({default:m.PrepPath})));
import {parseSolidStateQuiz2Route,quiz2ForTopic,quiz2Href} from './solid-state-quiz2-routes.js';
const SolidStateQuiz2=lazy(()=>import('./SolidStateQuiz2.jsx').then(m=>({default:m.SolidStateQuiz2})));
const NanoBatteries=lazy(()=>import('./NanoBatteries.jsx').then(m=>({default:m.NanoBatteries})));
import {paperFromRoute,paperRoute} from './paper-discussions.js';
import {isNuclearPosterRoute,nuclearPosterRoute} from './nuclear-poster-routes.js';
const NuclearPosterPrep=lazy(()=>import('./NuclearPosterPrep.jsx').then(m=>({default:m.NuclearPosterPrep})));
import {PwaControls,usePwaUpdate} from './PwaControls.jsx';
import {watchScroll} from './fade-chrome.js';
const PracticeSessions=lazy(()=>import('./PracticeSessions.jsx').then(m=>({default:m.PracticeSessions})));
const ExamPractice=lazy(()=>import('./ExamPractice.jsx').then(m=>({default:m.ExamPractice})));
const MockExam=lazy(()=>import('./mock-exam/MockExam.jsx').then(m=>({default:m.MockExam})));
import {topicFocus,hasExercises} from './course-exercise-routes.js';
import {homeworkRoute} from './homework/contract.js';
import {useHomeworkEntitlement} from './homework/access.js';
const HomeworkDesk=lazy(()=>import('./homework/HomeworkDesk.jsx').then(m=>({default:m.HomeworkDesk})));
const HomeworkBacklinks=lazy(()=>import('./homework/HomeworkDesk.jsx').then(m=>({default:m.HomeworkBacklinks})));
const CourseExercises=lazy(()=>import('./CourseExercises.jsx').then(m=>({default:m.CourseExercises})));
import {ChemistryBackdrop} from './ChemistryBackdrop.jsx';
import {PageTitle} from './PageTitle.jsx';
import {ScientificText,Definition} from './scientific-text.js';
import {Formula} from './Formula.js';
import {TopicFormulas,topicFormulas} from './TopicFormulas.jsx';
import {AvatarMenu} from './AvatarMenu.jsx';
import {ReaderStrip} from './ReaderChrome.jsx';
import {bidiElement} from './bidi-display.js';
import {SolutionText,ProblemText,PromptText} from './SolutionText.jsx';
import {RecitationBlocks} from './RecitationBlocks.jsx';
import {Inorganic11Prompt} from './Inorganic11Prompt.jsx';
import {WorkedSolutionBlocks} from './WorkedSolutionBlocks.jsx';
import {OriginalPracticeBlocks} from './OriginalPracticeBlocks.jsx';
import {ConceptScope,ConceptText} from './ConceptText.jsx';
import {planTopicConcepts} from './concept-terms.js';
import {TheoryTable} from './TheoryTable.jsx';
import React,{lazy,Suspense,useState,useEffect,useRef,useMemo} from 'react';
import {TopicContent} from './TopicContent.jsx';
import {TopicSidebar} from './TopicSidebar.jsx';
import {theoryAnchor} from './topic-sidebar-sections.js';
import {RouteBoundary} from './RouteBoundary.jsx';
const FigureBlock=lazy(()=>import('./TopicFigure.jsx').then(m=>({default:m.FigureBlock})));
const SS13FigureBlock=lazy(()=>import('./figures-ss13.jsx').then(m=>({default:m.SS13FigureBlock})));
const SS13Formula=lazy(()=>import('./SS13Formula.jsx').then(m=>({default:m.SS13Formula})));
import {createRoot} from 'react-dom/client';
import catalogue from 'virtual:catalogue-summary';
import {resolveConstants} from './constants.js';
import {SplitBlocks,splitEnabled,splitResolved} from './SplitBlocks.jsx';
import {wavelengthColor,numericCorrect,parseNumber,configuration,parseRoute} from './logic.js';
import './style.css';
import './theme.css';
import './theme-popovers.css';
import './scratchpad-poster-study.css';
import './scratchpad.css';
import './scratchpad-practice.css';
import './theme-status.css';
import {APP_NAME,ThemeProvider,useTheme} from './theme.jsx';
import './floating-clearance.css';
import './equation-wrap.css';
import './radii-lists.css';
import './fade-chrome.css';
import './element-pills.css';
import './lewis.css';
import './glossary-say.css';
import './header-more.css';
import './pwa-nav.css';
import './sticky-tabs.css';
import './prep-path.css';
import './theme/tokens.css';
import {PwaNav} from './PwaNav.jsx';
import {isStandalone,loadView,launchRoute} from './pwa-nav.js';
import {orbitalFor} from './orbitals.js';
import {parseReferenceRoute,isNanoBatteriesRoute,isToolsRoute} from './route-matchers.js';
const References=lazy(()=>import('./references.jsx').then(m=>({default:m.References})));
const ToolsApp=lazy(()=>import('./tools/ToolsApp.jsx').then(m=>({default:m.ToolsApp})));
import {ToolChips} from './ToolChips.jsx';
import {toolsForTopic,toolBlockAnchor} from './tool-links.js';
const Glossary=lazy(()=>import('./Glossary.jsx').then(m=>({default:m.Glossary})));
import {glossary,parseGlossaryRoute} from './glossary-data.js';
import {SourceTooltip} from './SourceTooltip.jsx';
import {SearchBox} from './SearchBox.jsx';
const courses=catalogue.courses.filter(c=>c.topics?.length).map(c=>({...c,topics:c.topics.map(t=>({...t,...t.content,color:t.spectrum?`color-mix(in srgb, ${wavelengthColor(t.spectrum.accentWave)} 65%, white)`:c.accent,wave:t.spectrum?.accentWave}))}));
// A shared link can carry a broken escape; fall back to the raw text instead of crashing the app.
const readRoute=()=>{const h=location.hash.slice(1);try{return decodeURIComponent(h)}catch{return h}};
// Worked answers with several calculations (a compound, its fraction and its percent) set each calculation on its
// own full LTR line via optional answerLines; the plain answer string stays as the fallback and for search.
const AnswerProse=({text})=><>{text}</>;
function AnswerBody({q}){return Array.isArray(q.answerLines)&&q.answerLines.length?<><div className="answer-lines">{q.answerLines.map((l,i)=>/[\u0590-\u05FF]/.test(l)?<p key={i} className="answer-text" dir="rtl"><LongFormulaProse text={l} Text={AnswerProse}/></p>:<div key={i} className="answer-line" dir="ltr">{l}</div>)}</div>{q.answerNote?<p className="answer-note"><LongFormulaProse text={q.answerNote} Text={AnswerProse}/></p>:null}</>:<SolutionText text={q.answer} Rich={Rich}/>}
function Rich({text,runs,renderPlain}){return runs?<ScientificText runs={runs}/>:renderPlain?<>{renderPlain(resolveConstants(text),0)}</>:<>{resolveConstants(text)}</>}

function Spectrum({topic,large=false}){return <div className={'spectrum '+(large?'large':'')} aria-label={'קווי פליטה של '+topic.spectrum.name}><span className="spectrum-baseline"/>{topic.spectrum.lines.map((w,i)=><i key={w} title={w+' nm'} style={{left:`${6+(w-400)/300*88}%`,background:wavelengthColor(w),color:wavelengthColor(w),height:large?`${35+(i%3)*23}%`:undefined}}/>)}</div>}
function Atom({topics,progress,onSelect}){const complete=topics.filter(t=>progress[t.id]?.complete).length;
 const positions=[[359,168],[453,216],[483,341],[415,450],[304,492],[171,448],[104,338],[131,219],[221,121],[335,69]];
 return <div className="atom-wrap"><div className="atom-glow"/><svg className="atom" viewBox="0 0 600 580" role="img" aria-label={`מפת אטום אינטראקטיבית, ${complete} מתוך ${topics.length} נושאים הושלמו`}><defs><radialGradient id="core"><stop stopColor="#d3faff"/><stop offset=".15" stopColor="#69d7ec"/><stop offset=".5" stopColor="#127588" stopOpacity=".28"/><stop offset="1" stopColor="#127588" stopOpacity="0"/></radialGradient><filter id="blur"><feGaussianBlur stdDeviation="6"/></filter></defs><g fill="none" strokeWidth="1"><circle cx="300" cy="290" r="219" stroke="#263044" strokeDasharray="2 8"/><circle cx="300" cy="290" r="159" stroke="#223447" strokeDasharray="2 8"/>{[0,60,120].map((angle,i)=><g key={i} transform={`rotate(${angle} 300 290)`}><ellipse cx="300" cy="290" rx="216" ry="91" stroke="#456776" opacity=".55"/><ellipse cx="300" cy="290" rx="265" ry="131" stroke="#253445" opacity=".6"/></g>)}</g><circle cx="300" cy="290" r="94" fill="url(#core)"/><circle cx="300" cy="290" r="28" fill="#75d8eb" opacity=".12" stroke="#9ef4ff"/><text x="300" y="294" textAnchor="middle" fill="#d6faff" fontSize="28" fontFamily="Arial">{complete}<tspan fontSize="15" fill="#82a6b5"> /{topics.length}</tspan></text><text x="300" y="319" textAnchor="middle" fill="#a3c3ce" fontSize="15">נושאים הושלמו</text>{topics.map((t,i)=>{const [x,y]=topics.length===10?positions[i]:[300+210*Math.cos(-Math.PI/2+2*Math.PI*i/topics.length),290+210*Math.sin(-Math.PI/2+2*Math.PI*i/topics.length)];const done=progress[t.id]?.complete;return <g key={t.id} className="atom-node" role="button" tabIndex="0" aria-label={`${t.id} ${t.name}${done?' הושלם':''}`} onClick={()=>onSelect(t.id)} onKeyDown={e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();onSelect(t.id)}}} style={{'--accent':t.color}}><circle cx={x} cy={y} r="24" fill="#0a1322" stroke={done?t.color:'#344758'}/><circle cx={x} cy={y} r={done?11:5} fill={done?t.color:'#536b7d'} className={done?'electron filled':'electron'}/>{done&&<circle cx={x} cy={y} r="18" stroke={t.color} opacity=".35" fill="none"/>}<text x={x} y={y-34} textAnchor="middle" fill={done?t.color:'#b0bfce'} fontSize="17" fontFamily="Arial">{t.id}</text></g>})}</svg><div className="atom-caption"><span className="live-dot"/> כל בוחן שהושלם מוסיף אלקטרון</div><div className="config" dir="ltr">{configuration(complete).length?configuration(complete).map(([s,n])=><span key={s}>{s}<sup>{n}</sup></span>):<span>1s<sup>0</sup> 2s<sup>0</sup> 2p<sup>0</sup></span>}</div></div>}
function HomeworkRelated({user,course,topicId,term}){
 const [open,setOpen]=useState(false);
 return <details className="hw-related" onToggle={e=>setOpen(e.currentTarget.open)}><summary>{term?'שיעורי הבית שלי עם המונח הזה':'שיעורי הבית שלי בנושא הזה'}</summary>{open&&<Suspense fallback={<p role="status">טוענים…</p>}><HomeworkBacklinks user={user} course={course} topicId={topicId} term={term}/></Suspense>}</details>;
}
function App({user}){
 const pwaUpdate=usePwaUpdate();
 const academic=useTheme().theme!=='classic';const [route,setRoute]=useState(readRoute),[saveError,setSaveError]=useState(''),[about,setAbout]=useState(false),[sidebarMount,setSidebarMount]=useState(null);const {state:progressState,store:progressStore,saveAnswer,savePractice}=useProgress(user.uid,courses);const allProgress=progressState.progress;useEffect(()=>{const fn=()=>{setRoute(readRoute());window.scrollTo(0,0)};addEventListener('hashchange',fn);return()=>removeEventListener('hashchange',fn)},[]);
 // Floating controls rest translucent and turn solid while the page scrolls.
 useEffect(()=>watchScroll(),[]);
 // Scroll-linked compaction preserves the shared header and every navigation action.
 useEffect(()=>{
  const root=document.documentElement;let frame;
  const update=()=>{frame=null;const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;root.style.setProperty('--scroll-progress',String(reduced?(scrollY>80?1:0):Math.min(1,Math.max(0,scrollY/120))))};
  const scroll=()=>{if(!frame)frame=requestAnimationFrame(update)};
  const measure=()=>{for(const [selector,key] of [['.header','--chrome-header'],['.site-footer','--chrome-footer']])root.style.setProperty(key,document.querySelector(selector).getBoundingClientRect().height+'px')};
  const observer=new ResizeObserver(measure);observer.observe(document.querySelector('.header'));observer.observe(document.querySelector('.site-footer'));
  addEventListener('scroll',scroll,{passive:true});update();measure();
  return()=>{removeEventListener('scroll',scroll);cancelAnimationFrame(frame);observer.disconnect()};
 },[]);
 const homeworkAccess=useHomeworkEntitlement(__SPECTRA_PRIVATE_HOMEWORK__,user.uid,{db:firebaseDb,account:firebaseAuth});const homeworkEnabled=homeworkAccess==='granted';const hw=__SPECTRA_PRIVATE_HOMEWORK__?homeworkRoute(route):null;const hwCourse=hw&&hasExercises(hw.course)?courses.find(c=>c.id===hw.course):null; const activePaper=paperFromRoute(route);const isPractice=route.replace(/^\//,'')==='course/84102/practice';const isExam=route.replace(/^\//,'')==='course/84101/practice';const isMock=route.replace(/^\//,'')==='course/84101/mock-exam';const isExercises=(()=>{const m=/^course\/([^/]+)\/exercises$/.exec(route.replace(/^\//,''));return !!m&&hasExercises(m[1])})();const isPlanner=route.replace(/^\//,'')==='planner';const isRef=!!parseReferenceRoute(route);const isTools=isToolsRoute(route);const gloss=parseGlossaryRoute(route);const glossCourse=gloss?courses.find(c=>c.id===gloss.courseId):null;const resolved=parseRoute(route,courses);const course=resolved.course;const topics=course?.topics||[];const progress=allProgress[course?.id]||{};const mapTopics=course?topics.filter(topic=>!isReviewTopic(course.id,topic.id)):topics;const prepRoute=parsePrepPathRoute(route);const byId=Object.fromEntries(topics.map(t=>[t.id,t]));
 const navigate=id=>{location.hash=course?'course/'+course.id+(id?'/'+id:''):''};const pickCourse=id=>{location.hash='course/'+id};
 const record=(id,question,value)=>{try{saveAnswer(course.id,id,question,value);setSaveError('')}catch{setSaveError('לא ניתן להוסיף תוצאה כרגע. פתרו שינויים ממתינים ונסו שוב; התשובה נשארת בעמוד.')}};
 const resetAll=()=>progressStore.reset('all');
 const reset=async id=>{if(!course||!confirm((id?'לאפס את הבוחן בנושא הזה בחשבון ובמכשיר הזה?':'לאפס את ההתקדמות בקורס הזה בחשבון ובמכשיר הזה?')+' זה איפוס התקדמות, לא מחיקת מידע אישית. תוצאות ממתינות במכשיר אחר שהיה לא מקוון עלולות לחזור כשיתחבר.'))return;try{await progressStore.reset(id?'topic.'+course.id+'.'+id:'course.'+course.id);setSaveError('')}catch{setSaveError('האיפוס לא אושר כהושלם. התחברו לרשת, סנכרנו ונסו שוב.')}};
 const signout=()=>{if(progressStore.snapshot().volatile&&!confirm('יש עבודה שלא נשמרה באחסון המקומי או בחשבון. יציאה כעת עלולה לאבד אותה. לצאת בכל זאת?'))return;return signOut(firebaseAuth)};
 const t=byId[resolved.topicId];const done=mapTopics.filter(t=>progress[t.id]?.complete).length;const next=mapTopics.find(t=>!progress[t.id]?.complete)||mapTopics[0];
 return <div className="app" data-route={route} style={{'--topic-accent':t?.color||course?.accent||'#71e4f4','--lesson-accent':t?.color||course?.accent||'#71e4f4'}}>{!academic&&<ChemistryBackdrop/>}<Chat user={user}/><PomodoroTimer/><header className="header"><AvatarMenu versionEntry={pwaUpdate.versionEntry} onRefresh={pwaUpdate.refresh} saveStatus={progressLabels[progressState.phase]} courses={courses} progress={allProgress} onReset={resetAll} user={user} onSignOut={signout}/><button className="brand" onClick={()=>{location.hash=''}} aria-label={APP_NAME+' - חזרה לבחירת קורס'}>{!academic&&<span className="brand-icon"><i/><i/><i/><i/></span>}<span dir="ltr">{APP_NAME}{!academic&&<span className="brand-sub">CHEMISTRY, IN YOUR ORBIT</span>}</span></button><SearchBox/><div className="header-tools">{t&&<span className="topic-sidebar-slot" ref={setSidebarMount}/>} {course&&<button className="quiet course-switch hd-wide" onClick={()=>{location.hash=''}}>כל הקורסים</button>}<PwaControls update={pwaUpdate}/><button className="quiet hd-tools" onClick={()=>{location.hash='tools'}}>כלים</button><button className="quiet hd-wide" onClick={()=>{location.hash='references'}}>מקראות</button><span className="local-label progress-state" data-state={progressState.phase}><span className="live-dot"/> {progressLabels[progressState.phase]}</span><button className="quiet hd-wide" onClick={()=>setAbout(!about)} aria-expanded={about}>{academic?'אודות':'על המעבדה'}</button><HeaderMore status={progressLabels[progressState.phase]} items={[...(pwaUpdate.available?[{label:'כלים',className:'hd-update-tools-item',run:()=>{location.hash='tools'}}]:[]),...(course?[{label:'כל הקורסים',run:()=>{location.hash=''}}]:[]),{label:'מקראות',run:()=>{location.hash='references'}},{label:academic?'אודות':'על המעבדה',run:()=>{const el=document.querySelector('.about');const seen=el&&el.getBoundingClientRect().top>=0&&el.getBoundingClientRect().top<innerHeight*.6;if(about&&seen){setAbout(false);return}setAbout(true);setTimeout(()=>document.querySelector('.about')?.scrollIntoView({block:'start',behavior:'auto'}),60)}}]}/></div></header><ReaderStrip/><PwaNav route={route}/><ProgressNotice state={progressState} store={progressStore}/>{saveError&&<div role="alert" className="warning">{saveError}</div>}{about&&<section className="about panel"><h2>{academic?'אודות האתר':'מעבדה קטנה. הבנה גדולה.'}</h2><p>הקורסים שלך, עם סיכומים, פתרונות ובחנים. לכל קורס מפת אטום והתקדמות נפרדות. ההתקדמות משויכת לחשבון המחובר ונשלחת ל-Firestore. עותק מקומי ושינויים ממתינים נשמרים לפי חשבון בדפדפן הזה; רק אישור מהשרת מציין שמירה בחשבון. אין איסוף ביקורים או זמן צפייה. מנהלי הפרויקט יכולים לגשת לנתוני החשבון; האחסון המקומי אינו מוצפן.</p><p>מפת האטום של כל קורס היא המחשה של התקדמות, לא תמונה פיזיקלית של אורביטלים. סדר הלמידה נפרד מסדר האכלוס. תצוגת האכלוס מונה אלקטרון לכל בוחן שהושלם, לפי סדר האכלוס.</p><p>צבעי הנושאים בקורסים הספקטרליים נגזרים מאורכי גל של קווי פליטה אמיתיים מנתוני NIST. צבע מסך הוא קירוב, לא שחזור ספקטרלי. עוצמת הקווים כאן עיצובית.</p>{course&&<button className="quiet danger" onClick={()=>reset()}>איפוס ההתקדמות בקורס הזה</button>}</section>}
 <RouteBoundary route={route}><Suspense fallback={<main className="route-loading" role="status" aria-live="polite">טוענים את העמוד…</main>}>{prepRoute&&course?<PrepPath path={prepRoute.path} course={course} progress={progress}/>:parseInorganicPrepRoute(route)?<InorganicQuizPrep route={route} course={course}/>:parseSolidStateQuiz2Route(route)?<SolidStateQuiz2 route={route}/>:isNanoBatteriesRoute(route)?<NanoBatteries/>:isNuclearPosterRoute(route)?<NuclearPosterPrep/>:activePaper?<PaperDiscussion key={paperRoute(activePaper)} paper={activePaper} courseName={course?.name}/>:isPlanner?<Planner key={user.uid} user={user} courses={courses}/>:isMock?<MockExam user={user}/>:hwCourse?(homeworkEnabled?<HomeworkDesk key={user.uid+':'+hwCourse.id+':'+(hw.id||'')} user={user} course={hwCourse} id={hw.id}/>:<main className="hw-unavailable">{homeworkAccess==='checking'?<p role="status">טוענים…</p>:<p>שיעורי הבית אינם זמינים בחשבון הזה.</p>}</main>):isExercises?<CourseExercises course={course} homeworkEnabled={homeworkEnabled}/>:isExam?<ExamPractice/>:isPractice?<PracticeSessions user={user} saved={progress._practice} onSave={(session,result)=>savePractice(course.id,session,result)}/>:isTools?<ToolsApp route={route}/>:isRef?<References route={route}/>:gloss&&glossCourse?<Glossary key={glossCourse.id} course={glossCourse} route={route} homeworkRelated={homeworkEnabled&&gloss.valid&&gloss.slug?<HomeworkRelated key={gloss.slug} user={user} course={glossCourse.id} term={gloss.slug}/>:null}/>:!course?<CoursePicker academic={academic} courses={courses} allProgress={allProgress} onSelect={pickCourse} invalid={resolved.invalid}/>:t?<TopicContent courseId={course.id} topic={t}>{loaded=><Topic key={course.id+'-'+t.id+'-'+route} sidebarMount={sidebarMount} user={user} homeworkEnabled={homeworkEnabled} focus={topicFocus(route)} course={course.id} spectral={course.id!=='nuclear'&&course.spectrum!==false&&!!t.spectrum} topic={loaded} state={progress[t.id]} record={(question,value)=>record(t.id,question,value)} reset={()=>reset(t.id)} onHome={()=>navigate('')} onNext={()=>navigate(topics[(topics.indexOf(t)+1)%topics.length].id)}/>}</TopicContent>:<main>{!academic&&<div className="course-breadcrumb">{course.name}</div>}{resolved.invalid&&<p className="warning">הנושא לא נמצא בקורס הזה. אפשר לבחור נושא במפה.</p>}{academic?<section className="academic-course-head"><PageTitle>{course.name}</PageTitle><p className="academic-course-summary">{done} מתוך {mapTopics.length} נושאים הושלמו</p><button className="primary" onClick={()=>navigate(next.id)}>{done?'ממשיכים ללמוד':'מתחילים ב'+next.name}<span aria-hidden="true">←</span></button></section>:<section className="hero"><div className="hero-copy"><div className="eyebrow"><span/> המרחב שלך להבנת החומר</div><PageTitle>הכול מתחיל<br/>ב<span className="glow-text">אלקטרון אחד.</span></PageTitle><p className="hero-description">מסיכום לתרגול, מתרגול להבנה.<br/>{mapTopics.length} נושאים. אטום אחד שמתמלא איתך.</p><button className="primary" onClick={()=>navigate(next.id)}><span className="primary-label">{done?'ממשיכים ללמוד':'מתחילים ב'+next.name}</span><span>←</span></button><div className="hero-stats"><span><strong>{done}<small>/{mapTopics.length}</small></strong> נושאים הושלמו</span><span><strong>{mapTopics.reduce((n,t)=>n+t.quiz.length,0)}</strong> שאלות לתרגול</span><span><strong>100%</strong> בקצב שלך</span></div></div><Atom topics={mapTopics} progress={progress} onSelect={navigate}/></section>}<section className="course"><CourseActions course={course} glossaryCount={glossary[course.id]?.length||0}/><div className="section-heading"><div>{!academic&&<div className="eyebrow">מפת הקורס</div>}<h2>{academic?'נושאי הקורס':'בונים הבנה, שכבה אחרי שכבה.'} {course.sourceNotes?.length>0&&<SourceTooltip label="על חומר הלימוד והפתרונות בקורס">{course.sourceNotes.map((note,i)=><p key={i}><Rich text={note}/></p>)}</SourceTooltip>}</h2></div><span className="muted">לפי סדר הלימוד</span></div>{course.quizScope&&<p className="quiz-scope"><strong>הבוחן הקרוב:</strong> {course.quizScope}</p>}<div className="topic-grid">{mapTopics.map((topic,i)=><button key={topic.id} className={'topic-card '+(progress[topic.id]?.complete?'completed':'')} onClick={()=>navigate(topic.id)} style={{'--accent':topic.color}}><div className="topic-number" dir="ltr">{String(i+1).padStart(2,'0')}</div><div className="card-body"><div className="card-kicker"><bdi>{topic.id}</bdi><span>{progress[topic.id]?.complete?`הושלם · ${progress[topic.id].score}/${topic.quiz.length}`:i===0?'נקודת ההתחלה שלך':`${topic.quiz.length} שאלות · סיכום ותרגול`}</span></div><h3>{topic.name}</h3>{!academic&&course.id!=='nuclear'&&course.spectrum!==false&&topic.spectrum&&<div className="card-spectrum"><Spectrum topic={topic}/><span dir="ltr">{topic.spectrum.symbol} I</span></div>}</div><span className="card-arrow">{progress[topic.id]?.complete?'✓':'↖'}</span></button>)}</div></section></main>}</Suspense></RouteBoundary><div className="floating-clearance" aria-hidden="true"/><footer className="site-footer">{academic?<bdi dir="ltr">{APP_NAME}</bdi>:<>סקרנות היא אנרגיה. הופכים אותה להבנה.<span><bdi dir="ltr">{APP_NAME}</bdi> / הגרסה האישית שלך</span></>}</footer></div>
}
function CoursePicker({academic,courses,allProgress,onSelect,invalid}){return <main className="course-picker"><section className="picker-heading">{academic?<PageTitle>קורסים בכימיה</PageTitle>:<><div className="eyebrow">המרחב שלך ללמידה</div><PageTitle>כל קורס הוא<br/><span className="glow-text">עולם שלם לגלות.</span></PageTitle><p>בוחרים קורס, נכנסים לאטום שלו, ומתקדמים נושא אחר נושא.</p></>}</section>{invalid&&<p className="warning">הכתובת לא נמצאה. בחרו קורס כדי להמשיך.</p>}<section className="course-picker-grid" aria-label="הקורסים שלי">{courses.map(c=>{const done=c.topics.filter(t=>allProgress[c.id]?.[t.id]?.complete).length;return <button key={c.id} className="course-selection panel" style={{'--accent':c.accent}} onClick={()=>onSelect(c.id)}>{!academic&&<div className="course-card-art" aria-hidden="true"><span>✧</span><i/><i/><i/></div>}<div className="course-selection-body">{!academic&&<div className="eyebrow">{c.topics.length} נושאים</div>}<h2>{c.name}</h2><p dir="ltr" className="course-english">{c.englishName}</p><p>{c.description}</p><div className="course-selection-footer"><span>{done} מתוך {c.topics.length} הושלמו</span><strong>{academic?'לקורס':'למפת הקורס'} ←</strong></div></div></button>})}</section><p className="planner-entry"><a className="action-chip" href="#planner">תכנון למידה: מועדי בחינות ובחנים <span aria-hidden="true">←</span></a></p><p className="picker-privacy"><span className="live-dot"/> לכל קורס התקדמות משלו, לפי החשבון המחובר. שינויים ממתינים נשמרים גם במכשיר.</p></main>}
// Quantitative animation captions live outside the horizontally scrolling
// figure so they stay legible on narrow screens and in the zoomed view.

function Topic({user,homeworkEnabled,course,topic:t,state,record,reset,onHome,onNext,spectral,focus,sidebarMount}){
 const academic=useTheme().theme!=='classic';
 const prepStep=prepStepForTopic(course,t.id),prepNext=prepNextOf(prepStep);
 const recitationTheoryAnswer=focus?.kind==='theory'&&t.theory.some(p=>p.id===focus.id)?focus.id:null;
 const [tab,setTab]=useState(focus?.kind||'theory');const columns=useRef(null),[jump,setJump]=useState(()=>focus?.kind==='worked'?{tab:'worked',id:'worked-'+focus.id}:recitationTheoryAnswer?{tab:'theory',id:'topic-theory-solution-'+recitationTheoryAnswer}:null);
 const formulas=!!topicFormulas(course,t.id);
 const inlineToolBlocks=new Set(toolsForTopic(course,t.id).filter(tool=>tool.kind==='figure').map(tool=>tool.block));
 const conceptPlan=useMemo(()=>planTopicConcepts(course,t,t.id),[course,t]);
 const jumpTo=target=>{setTab(target.tab);setJump(target);};
 useEffect(()=>{
  if(!jump||tab!==jump.tab)return;
  let frame=requestAnimationFrame(()=>{
   const el=document.getElementById(jump.id);
   if(!el||!columns.current?.contains(el)){setJump(null);return;}
   el.focus({preventScroll:true});
   // Recheck after scroll-linked header/column compaction has settled, so text
   // reflow cannot shift the heading away from the chrome even on a long jump.
   const align=remaining=>{
    if(!el.isConnected||document.activeElement!==el){setJump(null);return;}
    const chrome=jump.tab==='worked'?'.header,.reader-strip,.pwa-back':'.header,.reader-strip';
    const top=Math.max(0,...Array.from(document.querySelectorAll(chrome),part=>part.getBoundingClientRect().bottom));
    const delta=el.getBoundingClientRect().top-top-14;
    if(Math.abs(delta)>2)window.scrollTo({top:scrollY+delta,behavior:'instant'});
    if(remaining)frame=requestAnimationFrame(()=>align(remaining-1));else setJump(null);
   };
   align(3);
  });
  return()=>cancelAnimationFrame(frame);
 },[jump,tab]);
 // The spectral column scrolls away with the page: shrink its card first, then
 // collapse the track so the lesson reclaims the width. Mirrors the page-title
 // shrink-then-leave behavior; binary and immediate under reduced motion.
 useEffect(()=>{
  const grid=columns.current;if(!grid)return;let frame;
  const wide=matchMedia('(min-width:801px)'),reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const update=()=>{
   frame=null;const aside=grid.querySelector(':scope>aside');if(!aside)return;
   if(!wide.matches){grid.style.setProperty('--aside-collapse','0');grid.style.setProperty('--aside-shrink','0');grid.classList.remove('aside-collapsed');return}
   const header=parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--chrome-header'))||84;
   // Geometry must not depend on the collapse state: a collapsed (zero-width) aside reports a different height, which would shift progress and flip the state back. Start comes from the grid top; the aside height is measured only while the column is open.
   const open=!grid.classList.contains('aside-collapsed');if(open||!grid._asideH)grid._asideH=aside.offsetHeight;
   const start=grid.getBoundingClientRect().top+scrollY-(header+16);
   const p=Math.max(0,Math.min(1,(scrollY-start)/Math.max(grid._asideH,160)));
   const shrink=reduced.matches?0:Math.min(1,p/.45);
   // Layout is never scrubbed: width changes reflow the lesson text, so the column drops out in one step once the card is fully faded, with a hysteresis band so scroll-anchoring nudges cannot flip it back and forth.
   const was=grid.classList.contains('aside-collapsed');const collapse=reduced.matches?(p>=1?1:0):(was?(p<.45?0:1):(p>=.55?1:0));
   grid.style.setProperty('--aside-shrink',String(shrink));grid.style.setProperty('--aside-collapse',String(collapse));grid.classList.toggle('aside-collapsed',collapse>=1);
  };
  const schedule=()=>{if(!frame)frame=requestAnimationFrame(update)};
  addEventListener('scroll',schedule,{passive:true});addEventListener('resize',schedule);wide.addEventListener('change',schedule);reduced.addEventListener('change',schedule);update();
  return()=>{removeEventListener('scroll',schedule);removeEventListener('resize',schedule);wide.removeEventListener('change',schedule);reduced.removeEventListener('change',schedule);cancelAnimationFrame(frame)};
 },[]);
 const renderBlock=(p,i)=>{
 const allowed=conceptPlan.theory[i];
 const Text=allowed.length?ConceptText:Rich;
 const layout=reviewedTheoryLayout(course,t.id,p);
 const reaction=isTheoryProse(p)?authoredReactionFor(course,t.id,p):null;
 const split=splitEnabled(course,t.id);
 const prose=inline=><LongFormulaTheory key={i} text={p.text} blockKey={formulaBlockKey(course,t.id,p.id)} Text={Text} split={split} inline={inline}/>;
 const block=layout?<DenseTheoryLayout key={i} parts={layout} Text={Text}/>:reaction?<AuthoredReactionProse key={i} reaction={reaction} Text={Text} text={p.text}/>:p.table?<TheoryTable key={i} table={p.table}/>:p.style.startsWith('Heading')?<h3 key={i} id={theoryAnchor(i)} data-topic-target tabIndex={-1}><Text text={p.text}/></h3>:p.definition?<Definition key={i} definition={p.definition}/>:p.layout==='equation'?(course==='solid-state'&&t.id==='SS13'?<SS13Formula key={i} text={p.text} symbols={p.symbols}/>:<Formula key={i} text={p.text} symbols={p.symbols} card={p.card}/>):p.style==='Figure'?(course==='solid-state'&&t.id==='SS13'?<SS13FigureBlock key={i} p={p} accent={t.color} CaptionText={Text}/>:<FigureBlock key={i} p={p} accent={t.color} CaptionText={Text} jumpAnchor={inlineToolBlocks.has(p.id)?toolBlockAnchor(p.id):undefined}/>):p.style==='Callout'?<div key={i} className="callout"><span className="callout-icon">⚠</span><p><Text text={p.text}/></p></div>:p.workedLink?<div key={i}>{isTheoryProse(p)?prose(false):split?<SplitBlocks text={p.text} Text={Text}/>:<p><Text text={p.text}/></p>}<p><a href={'#course/'+course+'/'+t.id+'/worked/'+p.workedLink.id}>{p.workedLink.label}</a></p></div>:isTheoryProse(p)?prose(true):split?<SplitBlocks key={i} text={p.text} Text={Text}/>:<p key={i}><Text text={p.text}/></p>;
 const rendered=Text===ConceptText?<ConceptScope key={i} course={course} topic={t.id} allowed={allowed}>{block}</ConceptScope>:block;
 return recitationTheoryAnswer&&recitationTheoryAnswer===p.id?<div key={i} id={'topic-theory-solution-'+p.id} data-topic-target tabIndex={-1}>{rendered}</div>:rendered;
 };
 return <main className="topic-page"><TopicSidebar mount={sidebarMount} topic={t} tab={tab} hasFormulas={formulas} onJump={jumpTo}/><button className="back quiet" onClick={onHome}>{academic?'→ לנושאי הקורס':'→ למפת האטום'}</button><section className="topic-hero"><div>{!academic&&<div className="eyebrow"><bdi>{t.id}</bdi> / המסלול שלך בכימיה</div>}<PageTitle>{t.name} {t.source&&<SourceTooltip label="מקורות הנושא"><Rich text={t.source}/></SourceTooltip>}</PageTitle></div>{!academic&&<Orbital topic={t}/>}</section><nav className="tabs" aria-label="שלבי הלמידה">{[['theory','01',academic?'תאוריה':'מבינים את העיקר'],['worked','02',academic?'תרגילים פתורים':'רואים איך פותרים'],['quiz','03',academic?'בוחן':'בודקים את עצמנו'],...(formulas?[['formulas','04','נוסחאות']]:[])].map(([key,n,label])=><button className={tab===key?'active':''} key={key} onClick={()=>setTab(key)} aria-current={tab===key?'step':undefined}>{!academic&&<span>{n}</span>}{label}</button>)}</nav><ToolChips course={course} topic={t.id} onJump={jumpTo}/>{prepStep&&<div className="prep-strip"><span className="prep-strip-where">שלב <bdi>{prepStep.index}</bdi> מתוך <bdi>{prepStep.total}</bdi> · {prepStep.path.label}</span><a className="prep-strip-next" href={'#'+prepNext.href}>{prepNext.label} ←</a></div>}{course==='solid-state'&&quiz2ForTopic(t.id)&&<p className="sq2-topic-link"><a className="action-chip" href={quiz2Href(quiz2ForTopic(t.id).id)}>הכנה לבוחן 2: {quiz2ForTopic(t.id).title} ←</a><SourceTooltip label="מה לומדים במדריך לבוחן?"><p>הסברים, איורים, תרגילים מקוריים עם פתרונות ובדיקה עצמית. כל פרק מחובר לנושאי הקורס ולמילון המונחים.</p></SourceTooltip></p>}{course==='nuclear'&&t.id==='E10'&&<p><a className="secondary nuclear-poster-link" href={'#'+nuclearPosterRoute}>תרגול להצגת הפוסטר ←</a></p>}<div className="topic-columns" ref={columns}><section className="lesson-main">{tab==='theory'?<><div className="lesson-intro" id="topic-theory-start" data-topic-target tabIndex={-1}>{!academic&&<span className="eyebrow">התיאוריה בקצרה</span>}<h2>{academic?'תאוריה':'קודם התמונה הגדולה.'}</h2></div>{course==='84101'?<TheoryReader topic={t} renderBlock={renderBlock}/>:<article className="theory panel">{t.theory.map(renderBlock)}{course==='nano'&&<NanoReferences topic={t.id}/>}</article>}<button className="primary" onClick={()=>{setTab('worked');window.scrollTo(0,0)}}>עוברים לתרגול <span>←</span></button></>:tab==='worked'?<><div className="lesson-intro">{!academic&&<span className="eyebrow">תרגילים פתורים</span>}<h2>{academic?'תרגילים פתורים':'מנסים קודם. חושפים אחר כך.'}</h2></div>{t.worked.map((w,i)=><Worked key={i} exercise={w} course={course} topic={t.id} allowed={conceptPlan.worked[i]} index={i} anchor={'worked-'+(i+1)} split={splitEnabled(course,t.id)}/>)}<button className="primary" onClick={()=>{setTab('quiz');window.scrollTo(0,0)}}>מוכנים לבוחן <span>←</span></button></>:tab==='formulas'?<TopicFormulas courseId={course} topic={t} sidebarAnchor/>:<Quiz startId={focus?.kind==='quiz'?focus.id:null} course={course} topic={t} state={state} record={record} reset={reset} onNext={prepNext?()=>{location.hash=prepNext.href}:onNext} nextLabel={prepNext?.label} spectral={spectral}/>}</section><aside>{spectral&&<div className="side-card panel"><span className="eyebrow">החתימה הספקטרלית</span><h3>{t.spectrum.name} <bdi>{t.spectrum.symbol} I</bdi><SourceTooltip label="מקור קווי הפליטה"><a href={t.spectrum.source} target="_blank" rel="noreferrer">קווי הפליטה ב-NIST ↗</a></SourceTooltip></h3><Spectrum topic={t} large/>{!academic&&<p>הבנה נכונה משחררת אנרגיה.<br/>התשובה שלך מדליקה את הקווים.</p>}<div className="wavelengths" dir="ltr">{t.spectrum.lines.map(w=><span key={w} style={{borderColor:wavelengthColor(w)}}>{w.toFixed(2)} nm</span>)}</div><small className="muted">צבעי מסך מקורבים; עוצמת הקווים להמחשה.</small></div>}{!academic&&<div className="side-note"><span>↗</span><p>אין צורך לזכור הכול בבת אחת.<br/>נושא אחד, ואז הבא.</p></div>}</aside></div>{homeworkEnabled&&hasExercises(course)&&<HomeworkRelated user={user} course={course} topicId={t.id}/>}</main>}
function Orbital({topic:t}){const o=orbitalFor(t);if(!o)return null;return <figure className="orbital-frame"><div className="orbital-topline"><span>האורביטל שבחומר</span><bdi dir="ltr">{o.label}</bdi></div><div className="orbital-stage"><div className="orbital-halo"/><img src={o.src} alt={o.alt} width="1100" height="950"/></div><figcaption><h3>{o.shape}<SourceTooltip label="על ההדמיה והמקור"><p>משטח סכמטי של אורביטל, לא צילום ולא מסלול אלקטרון. אין קנה מידה; גוון ההדמיה אינו פליטת אור. מוצג ללא סימון הפאזה, ואינו מראה את כל הנודות הרדיאליות.</p><a href={o.source} target="_blank" rel="noreferrer">Benjah-bmm27 / Wikimedia Commons ↗</a><span className="orbital-license">נחלת הכלל. תמונת המקור לא שונתה.</span></SourceTooltip></h3><p>{o.note}</p></figcaption></figure>}
function Worked({exercise:w,course,topic,allowed,index,anchor,split}){const [show,setShow]=useState(false);const SolutionProse=allowed.length?ConceptText:Rich;return <article id={anchor} className="worked panel" data-topic-target tabIndex={-1}><div className="exercise-index" dir="ltr">EXERCISE {String(index+1).padStart(2,'0')}</div><h3><Rich text={w.title}/></h3>{course==='84102'&&topic==='P17'&&w.connectivityMaps?<Inorganic11Prompt exercise={w} Rich={Rich}/>:w.originalPractice?<OriginalPracticeBlocks blocks={w.recitationPrompt} Rich={Rich}/>:w.recitationPrompt?(course==='solid-state'&&topic==='SS13'&&w.recitationPrompt.some(b=>b.type==='figure')?<WorkedSolutionBlocks blocks={w.recitationPrompt} FigureBlock={SS13FigureBlock} Rich={Rich}/>:<RecitationBlocks blocks={w.recitationPrompt} Rich={Rich}/>):split?<SplitBlocks text={w.content[0]||''} Text={({text})=><ProblemText text={text} Rich={Rich}/>}/>:<p><ProblemText text={w.content[0]||''} Rich={Rich}/></p>}<button className="secondary" onClick={()=>setShow(!show)} aria-expanded={show}>{show?'הסתרת הפתרון':'חשבתי על זה. מציגים פתרון'}<span>{show?'−':'+'}</span></button>{show&&<ConceptScope course={course} topic={topic} allowed={allowed}><div className="solution">{w.originalPractice?<OriginalPracticeBlocks blocks={w.recitationSolution} Rich={({text})=><LongFormulaProse text={text} Text={SolutionProse}/>}/>:w.recitationSolution?<WorkedSolutionBlocks blocks={w.recitationSolution} FigureBlock={FigureBlock} Rich={({text})=><LongFormulaProse text={text} Text={SolutionProse}/>}/>:w.solutionBlocks?<FinalPrepSolution blocks={w.solutionBlocks} contextId={w.title} Prose={allowed.length?ConceptText:undefined}/>:w.content.slice(1).map((p,i)=><SolutionText key={i} text={p} Rich={SolutionProse}/>)}</div></ConceptScope>}</article>}
function Quiz({course,topic:t,state,record,reset,onNext,nextLabel,spectral,startId}){const answers=state?.answers||{};const first=t.quiz.findIndex(q=>!answers[q.id]);const wanted=startId==null?-1:t.quiz.findIndex(q=>String(q.id)===String(startId));const [index,setIndex]=useState(wanted>=0?wanted:first<0?0:first);const q=t.quiz[index];const answered=Object.keys(answers).length;const complete=state?.complete;return <><div className="lesson-intro" id="topic-quiz-start" data-topic-target tabIndex={-1}><span className="eyebrow">בוחן עצמי / {t.id}</span><h2>{complete?'האנרגיה כבר כאן.':spectral?'תורך לשחרר פוטון.':'תורך לבדוק את עצמך.'}</h2><p className="muted">משוב מיידי בכל תשובה. בשאלות פתוחות משווים למפתח ומעריכים בכנות.</p></div><div className="quiz-progress"><span>{answered} מתוך {t.quiz.length} נענו</span><div><i style={{width:`${answered/t.quiz.length*100}%`}}/></div></div><div className="question-steps" aria-label="ניווט שאלות">{t.quiz.map((item,i)=><button key={item.id} aria-label={'שאלה '+(i+1)} aria-current={i===index?'step':undefined} className={(index===i?'current ':'')+(answers[item.id]?(answers[item.id].correct?'right':'wrong'):'')} onClick={()=>setIndex(i)}>{answers[item.id]?(answers[item.id].correct?'✓':'·'):i+1}</button>)}</div><Question key={t.id+'-'+q.id} spectral={spectral} question={q} result={answers[q.id]} onResult={r=>record(q.id,r)} topic={t} split={splitEnabled(course,t.id)}/><div className="quiz-actions"><button className="secondary" disabled={index===0} onClick={()=>setIndex(index-1)}>→ הקודמת</button><button className="primary" disabled={index===t.quiz.length-1} onClick={()=>setIndex(index+1)}>לשאלה הבאה ←</button></div>{complete&&<div className="completion panel" role="status"><span className="completion-atom">✧</span><h2>{spectral?'עוד אלקטרון באטום שלך.':'עוד נושא הושלם.'}</h2><p>השלמת את הבוחן: {state.score} מתוך {t.quiz.length} תשובות נכונות, כולל הערכה עצמית בשאלות פתוחות.</p><button className="primary" onClick={onNext}>{nextLabel||'לנושא הבא'} ←</button></div>}<button className="quiet reset" onClick={reset}>איפוס הבוחן ותרגול מחדש</button></>}
// The JSX factory (bidiElement) splits option text at LTR runs into sibling
// bdi.bidi-run elements; in the flex button each sibling would become its own
// flex item and the Hebrew fragments between isolates would shrink to slivers
// on narrow screens. The wrapper span keeps the whole option one flex item.
// Ranking rows get the same narrow-phone treatment without touching bound
// CSS: the item bdi may shrink (minWidth:0) and the arrow buttons stack in a
// column (44px instead of ~95px), so item text keeps most of the row width.
function Question({spectral=true,question:q,result,onResult,topic:t,split=false}){const [choice,setChoice]=useState(null),[values,setValues]=useState(q.fields?.map(()=> '')||[]),[units,setUnits]=useState(q.fields?.map(()=> '')||[]),[rank,setRank]=useState(q.order?[...q.order].reverse():[]),[draft,setDraft]=useState(''),[reveal,setReveal]=useState(false);const [photon,setPhoton]=useState(false);const flash=useRef();useEffect(()=>()=>clearTimeout(flash.current),[]);const submit=correct=>{onResult({correct,at:new Date().toISOString(),kind:q.type});if(correct&&spectral){setPhoton(true);flash.current=setTimeout(()=>setPhoton(false),2800)}};const check=()=>submit(q.type==='mcq'?choice===q.correct:q.type==='ranking'?rank.join('|')===q.order.join('|'):numericCorrect(values,units,q.fields));return <article className={'question panel '+(photon?'photon-firing':'')} style={{'--accent':t.color}}><div className="exercise-index">שאלה {q.id} / {q.type==='mcq'?'בדיקת הבנה':q.type==='numeric'?'חישוב ויחידות':q.type==='ranking'?'דירוג':'תשובה פתוחה'}</div>{split&&splitResolved(q.prompt).some(x=>x.t==='eq')?<div className="question-prompt" role="heading" aria-level="3"><SplitBlocks text={q.prompt} Text={Rich}/></div>:<h3><PromptText text={q.prompt} Rich={Rich}/></h3>}{!result&&<>{q.type==='mcq'&&<div className="choices">{q.options.map((o,i)=><button key={i} className={choice===i?'selected':''} onClick={()=>setChoice(i)} aria-pressed={choice===i}><span>{'אבגדהוזחט'[i]}</span><span style={{flex:1,minWidth:0}}><Rich text={o}/></span></button>)}</div>}{q.type==='numeric'&&<div className="numeric-fields">{q.fields.map((f,i)=><div key={i}><label htmlFor={'number-'+i}>{q.fields.length>1?'ערך '+(i+1):'התוצאה שלך'}</label><div className="numeric-row"><input id={'number-'+i} type="text" inputMode="text" dir="ltr" placeholder={'\u2067למשל 1.9e16\u2069'} value={values[i]} onChange={e=>setValues(values.map((v,j)=>i===j?e.target.value:v))}/><select aria-label={'יחידות לערך '+(i+1)} value={units[i]} onChange={e=>setUnits(units.map((v,j)=>i===j?e.target.value:v))}><option value="">בחירת יחידות</option>{[...new Set([f.unit,'eV','J','nm','m','pm','cal','m/s','ללא יחידות'])].map(u=><option key={u} value={u}>{u}</option>)}</select></div></div>)}<p className="input-hint">אפשר לכתוב מספר רגיל, 1.9e16 או 1.9×10^16. יחידות שקילות כמו m/nm/pm או J/eV/cal מומרות אוטומטית. סבילות עיגול 1.5%.</p></div>}{q.type==='ranking'&&<div className="rank"><p>סדרו {q.direction}. הפריט הראשון הוא הראשון בסדר; החצים מזיזים אותו ברשימה.</p>{rank.map((item,i)=><div className="rank-row" key={item}><span>{i+1}</span><bdi dir="ltr" style={{minWidth:0}}>{item}</bdi><div style={{flexDirection:'column',gap:6}}>{[-1,1].map(d=><button key={d} disabled={i+d<0||i+d>=rank.length} aria-label={`${d<0?'העלה':'הורד'} ${item}`} onClick={()=>{const copy=[...rank];[copy[i],copy[i+d]]=[copy[i+d],copy[i]];setRank(copy)}}>{d<0?'↑':'↓'}</button>)}</div></div>)}</div>}{q.type==='written'?<><label htmlFor="written">הפתרון שלך (נשאר כאן עד למעבר שאלה)</label><textarea id="written" placeholder="כדאי לכתוב את הדרך, לא רק את התשובה..." value={draft} onChange={e=>setDraft(e.target.value)}/><button className="secondary" onClick={()=>setReveal(true)}>השוואה לפתרון המלא</button>{reveal&&<div className="solution"><AnswerBody q={q}/><p>האם הפתרון שלך תואם למפתח?</p><div className="self-grade"><button className="primary" onClick={()=>submit(true)}>כן, פתרתי נכון ✓</button><button className="secondary" onClick={()=>submit(false)}>עדיין לא, צריך חזרה</button></div></div>}</>:<button className="primary check-answer" disabled={q.type==='mcq'?choice===null:q.type==='numeric'?values.some(v=>!Number.isFinite(parseNumber(v)))||units.some(u=>!u):false} onClick={check}>בדיקת תשובה <span>↗</span></button>}</>}{result&&<div className={'feedback '+(result.correct?'correct':'incorrect')} role="status"><div className="feedback-title"><span>{result.correct?'✧':'↻'}</span><h3>{result.correct?(spectral?'נכון. פוטון נפלט!':'נכון!'):'כמעט. בואו נבין את הדרך.'}</h3></div>{spectral&&<Spectrum topic={t}/>}<AnswerBody q={q}/>{q.type==='written'&&<small>השאלה סומנה בהערכה עצמית.</small>}</div>}{photon&&<div className="photon-burst" aria-hidden="true">{Array.from({length:12},(_,i)=><i key={i} style={{'--a':i*30+'deg'}}/>)}</div>}</article>}

// Installed app: reopen on the last viewed page. Only when opened on the bare address and the page still exists;
// any link with its own page or query wins, and a removed topic or course falls back to the home page.
const restorablePage=route=>{const r=route.replace(/^\//,''),parts=r.split('/').filter(Boolean);
 if(r==='planner'||isToolsRoute(r)||parseReferenceRoute(r)?.valid||paperFromRoute(r)||isNuclearPosterRoute(r)||isNanoBatteriesRoute(r)||parseSolidStateQuiz2Route(r)||parseInorganicPrepRoute(r)||parsePrepPathRoute(r))return true;
 const hw=__SPECTRA_PRIVATE_HOMEWORK__?homeworkRoute(r):null;if(hw&&hasExercises(hw.course))return courses.some(c=>c.id===hw.course);
 const g=parseGlossaryRoute(r);if(g)return courses.some(c=>c.id===g.courseId);
 if(parts[0]!=='course')return false;const c=courses.find(x=>x.id===parts[1]);if(!c)return false;
 if(!parts[2]||c.topics.some(t=>t.id===parts[2]))return true;
 return parts.length===3&&(parts[2]==='practice'||parts[2]==='mock-exam'||(parts[2]==='exercises'&&hasExercises(c.id)));};
const launch=launchRoute({hash:location.hash,search:location.search,view:loadView(),standalone:isStandalone(),isRestorable:restorablePage});
if(launch.restored){history.replaceState(null,'',location.pathname+location.search+'#'+launch.route);
 // The page is built a moment after launch; keep nudging to the saved position until it is tall enough or the reader scrolls.
 if(launch.y>0){let n=0,stop=false;const halt=()=>{stop=true};addEventListener('touchstart',halt,{once:true,passive:true});addEventListener('wheel',halt,{once:true,passive:true});
  const tick=()=>{if(stop||n++>40)return;if(document.documentElement.scrollHeight>=launch.y+innerHeight){scrollTo(0,launch.y);return}requestAnimationFrame(()=>setTimeout(tick,50))};tick()}}
createRoot(document.getElementById('root')).render(<ThemeProvider><AuthGate>{user=><App key={user.uid} user={user}/>}</AuthGate></ThemeProvider>);
