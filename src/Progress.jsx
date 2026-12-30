import React,{useEffect,useLayoutEffect,useMemo,useRef,useState} from 'react';
import {bidiElement} from './bidi-display.js';
import {sessions} from './practice-sessions.js';import {buildManifest,recordId} from './progress-model.js';import {createProgressStore,progressPrefix} from './progress-store.js';import {auth,db} from './firebase-init.js';import {firebaseProgressGateway} from './progress-firebase.js';import {diagnostics} from './diagnostics/save-log.js';
const empty={phase:'loading',progress:{},pending:0,storageFailed:false,error:''};
export function useProgress(uid,courses){const [state,setState]=useState(empty),manifest=useMemo(()=>buildManifest(uid,courses,sessions),[uid,courses]);const store=useMemo(()=>{let storage;try{storage=localStorage}catch{storage={getItem(){throw Error('storage')},setItem(){throw Error('storage')}}}return createProgressStore({uid,storage,manifest,online:()=>navigator.onLine,gateway:firebaseProgressGateway(uid,manifest,{db,account:()=>auth.currentUser}),changed:setState,log:diagnostics.log});},[uid,manifest]);
 useEffect(()=>{diagnostics.attach({uid});diagnostics.attachStore(store);void store.start();const refresh=()=>void store.sync(),unload=e=>{if(store.snapshot().volatile){e.preventDefault();e.returnValue='';}};for(const event of ['online','offline','focus'])addEventListener(event,refresh);addEventListener('beforeunload',unload);
 // Another tab of the same account: take its answers and its queued work instead of overwriting them.
 const cacheKey=progressPrefix(uid)+'cache',onStorage=e=>{if(e.key===null||e.key===cacheKey)store.storageChanged()};addEventListener('storage',onStorage);
 return()=>{diagnostics.detachStore(store);store.close();for(const event of ['online','offline','focus'])removeEventListener(event,refresh);removeEventListener('beforeunload',unload);removeEventListener('storage',onStorage);};},[uid,store]);
 return {state,store,saveAnswer:(course,topic,question,value)=>store.enqueue(recordId(uid,course,topic),question,value),savePractice:(course,session,value)=>{const m=manifest[recordId(uid,course,session)];return store.enqueue(recordId(uid,course,session),'result',{choices:Object.keys(m.questions).map(q=>value.answers[q]),score:value.score,at:value.at});}};
}
export const progressLabels={loading:'טוענים התקדמות',syncing:'מסנכרנים',saved:'נשמר בחשבון',device:'נשמר במכשיר',attention:'נדרשת בדיקה'};
export function ProgressNotice({state,store}){
 if(state.phase==='saved'&&!state.storageFailed)return null;
 return <ProgressOverlay state={state} store={store}/>;
}
function ProgressOverlay({state,store}){
 const ref=useRef(null);
 useLayoutEffect(()=>{
  const notice=ref.current,app=notice.parentElement;
  const chrome=()=>[...app.querySelectorAll(':scope > .reader-strip, :scope > .pwa-back')];
  const lessonBack=()=>app.querySelector(':scope > .topic-page > .back');
  let frame=0;
  const setOffset=(key,n)=>{
   const value=n+'px';
   if(notice.style.getPropertyValue(key)!==value)notice.style.setProperty(key,value);
  };
  const measure=()=>{
   const height=chrome().reduce((total,el)=>{
    const style=getComputedStyle(el);
    return total+el.getBoundingClientRect().height+(parseFloat(style.marginBlockStart)||0)+(parseFloat(style.marginBlockEnd)||0);
   },0);
   const back=lessonBack()?.getBoundingClientRect(),panel=notice.getBoundingClientRect();
   setOffset('--status-chrome-clearance',height);
   // Leave the ordinary lesson Back clear on narrow screens. Do not reserve
   // vertical space for it once it scrolls out, or when it is beside the panel.
   setOffset('--status-lesson-back-edge',back&&back.left<panel.right&&back.right>panel.left?Math.max(0,back.bottom):0);
  };
  const schedule=()=>{if(!frame)frame=requestAnimationFrame(()=>{frame=0;measure()})};
  const resize=new ResizeObserver(schedule);
  const observe=()=>{resize.disconnect();[notice,...chrome(),lessonBack()].filter(Boolean).forEach(el=>resize.observe(el));measure()};
  // Reader and lesson controls can appear or resize while a sync is still in flight.
  const children=new MutationObserver(observe);children.observe(app,{childList:true});observe();
  // A viewport change can move Back without changing its own dimensions.
  addEventListener('resize',schedule);addEventListener('scroll',schedule,{passive:true});
  return()=>{children.disconnect();resize.disconnect();removeEventListener('resize',schedule);removeEventListener('scroll',schedule);cancelAnimationFrame(frame)};
 },[]);
 const pendingLabel=state.pending===1?'שינוי אחד ממתין':`${state.pending} שינויים ממתינים`;
 const blockedItems=state.blockedItems||[],first=blockedItems[0];
 const deniedOnly=state.blocked>0&&blockedItems.length>0&&blockedItems.every(item=>item.code==='permission-denied');
 const where=first?`${first.record}${first.question?' · שאלה '+first.question:''}`:'';
 const message=state.error.includes('reset')?'האיפוס לא אושר כהושלם. התחברו לרשת, סנכרנו ונסו שוב.'
  :state.error==='progress/unsupported-size'?'מספר רשומות ההתקדמות בחשבון גדול מהנתמך בגרסה הזאת. התשובות נשמרות במכשיר ולא אבדו. עדכנו או רעננו את האתר ונסו שוב.'
  :state.error.includes('permission')&&deniedOnly?`השרת דחה את השמירה בחשבון${where?' ('+where+')':''} בקוד ${first.code}. התשובה שמורה במכשיר ולא אבדה. אם זה נמשך, ייתכן שהאתר לא מעודכן: רענון ועדכון פותרים בדרך כלל.`
  :state.error.includes('permission')?'אין כרגע הרשאה לשמירה בחשבון. התוצאות לא אבדו והן שמורות במכשיר.'
  :state.error.includes('progress/')&&state.pending>0&&state.blocked>0?'חלק מהתוצאות נשמרו במכשיר אך לא נשמרו בחשבון. הן לא אבדו. אפשר לנסות שוב ידנית, וננסה גם בביקור הבא.'
  :'השמירה בחשבון טרם אושרה. ננסה שוב בחיבור פעיל; אפשר גם לנסות עכשיו.';
 return <section ref={ref} className="progress-notice status-surface status-overlay" aria-label="מצב שמירת התקדמות"><p role="status"><strong>{progressLabels[state.phase]}</strong>{state.pending>0&&` · ${pendingLabel}`}</p>{state.error&&<p>{message}</p>}{state.storageFailed&&<p role="alert">האחסון המקומי אינו זמין במלואו. סגירת העמוד עלולה לאבד עבודה שטרם נשמרה בחשבון.</p>}<button className="quiet" disabled={deniedOnly} title={deniedOnly?'השמירה הזו נדחתה על ידי השרת. ננסה שוב אוטומטית בביקור הבא.':undefined} onClick={()=>void store.retry()}>ניסיון סנכרון נוסף</button></section>;}
