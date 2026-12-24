import React,{useEffect,useLayoutEffect,useRef,useState} from 'react';
import {createPortal} from 'react-dom';
import {bidiElement} from './bidi-display.js';
import './pwa-update.css';
const store={ready:false,error:false,online:navigator.onLine},subs=new Set();
function publish(next){if(Object.keys(next).every(key=>store[key]===next[key]))return;Object.assign(store,next);subs.forEach(f=>f({...store}))}
function usePwaStatus(){const [v,setV]=useState({...store});useEffect(()=>{subs.add(setV);setV({...store});return()=>subs.delete(setV)},[]);return v}
const APPLY_TIMEOUT=12000;
const CHECK_INTERVAL=15*60*1000;
const CHECK_KEY='spectra-pwa-last-automatic-check-v1';
const VERSION_KEY='spectra-pwa-local-version-v1';
let lastCheckInPage=-Infinity;
function reserveAutomaticCheck(){
 // Monotonic fallback for storage-disabled tabs, shared timestamp for other tabs and reloads.
 const now=Date.now(),elapsed=performance.now();
 if(elapsed-lastCheckInPage<CHECK_INTERVAL)return false;
 try{
  const previous=Number(localStorage.getItem(CHECK_KEY));
  if(previous>0&&previous<=now&&now-previous<CHECK_INTERVAL)return false;
  localStorage.setItem(CHECK_KEY,String(now));
 }catch{}
 lastCheckInPage=elapsed;
 return true;
}
function recordRunningVersion(){
 // The HTML identifies the running bundle even when a different worker is waiting or controlling this tab.
 const version=document.querySelector('meta[name="chemistry-app-version"]')?.content;
 if(!version)return null;
 try{
  const previous=JSON.parse(localStorage.getItem(VERSION_KEY)||'null');
  if(previous?.version===version&&Number.isFinite(previous.at)&&previous.at>0&&previous.at<=8640000000000000)return previous;
  const entry={version,at:Date.now(),first:!previous?.version};
  localStorage.setItem(VERSION_KEY,JSON.stringify(entry));
  return entry;
 }catch{return null}
}
const localDate=new Intl.DateTimeFormat('he-IL',{dateStyle:'short',timeStyle:'short'});
export function PwaVersionTime({entry}){
 const date=entry&&new Date(entry.at);
 return <p className="avatar-version-time">{entry?.first?'הגרסה נטענה לראשונה במכשיר:':'עדכון אחרון במכשיר:'} {date?<time dateTime={date.toISOString()}><bdi dir="ltr">{localDate.format(date)}</bdi></time>:'לא תועד'}</p>;
}

function waitForInstall(worker){
 if(!worker)return Promise.resolve();
 return new Promise((resolve,reject)=>{
  const finish=error=>{clearTimeout(timer);worker.removeEventListener('statechange',check);error?reject(error):resolve()};
  const check=()=>{if(worker.state==='redundant')finish(new Error('Update installation failed'));else if(['installed','activating','activated'].includes(worker.state))finish()};
  const timer=setTimeout(()=>finish(new Error('Update installation still pending')),30000);
  worker.addEventListener('statechange',check);check();
 });
}

export function usePwaUpdate(){
 const [available,setAvailable]=useState(false),[phase,setPhase]=useState(null);
 const [versionEntry,setVersionEntry]=useState(null);
 useEffect(()=>{setVersionEntry(recordRunningVersion())},[]);
 const registration=useRef(null),attempt=useRef(null),installed=useRef(null),updateRequest=useRef(null);
 const requestUpdate=r=>{
  if(updateRequest.current?.registration===r)return updateRequest.current.promise;
  const request={registration:r,promise:Promise.resolve().then(()=>r.update()).finally(()=>{if(updateRequest.current===request)updateRequest.current=null})};
  updateRequest.current=request;
  return request.promise;
 };
 const clearAttempt=()=>{const previous=attempt.current;attempt.current=null;if(previous)clearTimeout(previous.timer);return previous};
 useEffect(()=>{
  const sw=navigator.serviceWorker;
  if(!sw||!import.meta.env.PROD)return;
  let live=true,controller=sw.controller,watching;
  const inspect=()=>{if(!live||!registration.current)return;const r=registration.current;
   publish({ready:!!r.active,error:false,online:navigator.onLine});
   setAvailable(!!(r.waiting||installed.current||attempt.current));
  };
  const watch=()=>{watching?.removeEventListener('statechange',inspect);watching=registration.current?.installing;watching?.addEventListener('statechange',inspect);inspect()};
  const changed=()=>{
   const next=sw.controller;
   if(controller&&next&&controller!==next)installed.current=next;
   controller=next;
   // Only the specific worker accepted by this tab can reload it, and only while the attempt is live.
   if(next&&attempt.current?.worker===next){
    const accepted=clearAttempt();
    if(performance.now()<accepted.deadline){location.reload();return}
    setPhase('failed');
   }
   inspect();
  };
  const check=()=>{
   const eligible=()=>live&&registration.current&&document.visibilityState==='visible'&&navigator.onLine;
   if(!eligible()||registration.current.waiting||registration.current.installing||installed.current||updateRequest.current)return;
   const request=()=>{const r=registration.current;if(eligible()&&!r.waiting&&!r.installing&&!installed.current&&!updateRequest.current&&reserveAutomaticCheck())requestUpdate(r).catch(()=>{})};
   // Serialize the shared reservation when multiple visible tabs wake together.
   if(navigator.locks)navigator.locks.request(CHECK_KEY,request).catch(()=>{});
   else request();
  };
  let wasVisible=document.visibilityState==='visible';
  const visibility=()=>{const visible=document.visibilityState==='visible';if(visible&&!wasVisible)check();wasVisible=visible};
  const network=event=>{publish({online:navigator.onLine});if(event.type==='online')check()};
  publish({ready:false,error:false,online:navigator.onLine});
  addEventListener('online',network);addEventListener('offline',network);sw.addEventListener('controllerchange',changed);
  document.addEventListener('visibilitychange',visibility);
  sw.register(import.meta.env.BASE_URL+'sw.js',{scope:import.meta.env.BASE_URL,updateViaCache:'none'}).then(reg=>{
   if(!live)return;
   registration.current=reg;reg.addEventListener('updatefound',watch);watch();sw.ready.then(inspect);
  }).catch(()=>{if(live)publish({error:true})});
  return()=>{live=false;clearAttempt();registration.current?.removeEventListener('updatefound',watch);registration.current=null;
   watching?.removeEventListener('statechange',inspect);removeEventListener('online',network);removeEventListener('offline',network);
   sw.removeEventListener('controllerchange',changed);document.removeEventListener('visibilitychange',visibility)};
 },[]);
 const dismiss=()=>{clearAttempt();setPhase(null)};
 const apply=()=>{
  if(attempt.current)return;
  const r=registration.current,worker=r?.waiting;
  if(!worker&&installed.current&&installed.current===navigator.serviceWorker.controller){location.reload();return}
  if(!worker){setPhase('failed');if(r)requestUpdate(r).catch(()=>{});return}
  const pending={worker,deadline:performance.now()+APPLY_TIMEOUT,timer:setTimeout(()=>{if(attempt.current===pending){clearAttempt();setPhase('failed')}},APPLY_TIMEOUT)};
  attempt.current=pending;setPhase('applying');
  try{worker.postMessage({type:'ACTIVATE_UPDATE'})}catch{clearAttempt();setPhase('failed')}
 };
 const refresh=async()=>{
  const r=registration.current,ready=()=>!!(r?.waiting||installed.current);
  if(ready())return 'ready';
  if(!navigator.onLine)return 'offline';
  if(!r)return 'unavailable';
  try{
   if(!r.installing)await requestUpdate(r);
   if(!ready())await waitForInstall(r.installing);
   return ready()?'ready':'current';
  }catch{return ready()?'ready':navigator.onLine?'unavailable':'offline'}
 };
 return {available:available||!!phase,phase,versionEntry,open:()=>setPhase('confirm'),dismiss,apply,refresh};
}

const updateIcon=<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M20 11a8 8 0 1 0-2 6m2-10v4h-4m-4 2V8m0 5 2-2m-2 2-2-2"/></svg>;
export function PwaControls({update}){
 const {available,phase,open,dismiss,apply}=update,dialog=useRef(null),trigger=useRef(null),later=useRef(null),status=useRef(null),wasOpen=useRef(false);
 useLayoutEffect(()=>{
  if(phase){const box=dialog.current;if(!box.open)box.showModal();(phase==='applying'?status.current:later.current)?.focus({preventScroll:true});wasOpen.current=true}
  else if(wasOpen.current){wasOpen.current=false;trigger.current?.focus({preventScroll:true})}
 },[phase]);
 return <>
  <span className="pwa-update-announcement" role="status">{available?'גרסה חדשה מוכנה לעדכון.':''}</span>
  {available&&<button type="button" ref={trigger} className="pwa-update-trigger" data-ready={!phase} aria-haspopup="dialog" onClick={open}>{updateIcon}<span>גרסה חדשה</span></button>}
  {phase&&createPortal(<dialog ref={dialog} className="pwa-update-dialog" aria-labelledby="pwa-update-title" aria-describedby="pwa-update-detail" onCancel={event=>{event.preventDefault();dismiss()}}>
   <div className="pwa-update-card">
    <span className="pwa-update-icon">{updateIcon}</span>
    {phase==='confirm'?<><h2 id="pwa-update-title">לעדכן את האפליקציה?</h2><p id="pwa-update-detail">ההתקדמות שנשמרה תישאר. טקסט שעדיין לא נשלח עלול להימחק אחרי הטעינה מחדש.</p></>:phase==='applying'?<div ref={status} tabIndex={-1} role="status"><h2 id="pwa-update-title">מעדכנים את האפליקציה…</h2><p id="pwa-update-detail">העמוד ייטען מחדש כשהעדכון יסתיים.</p></div>:<><h2 id="pwa-update-title">העדכון לא הושלם</h2><p id="pwa-update-detail">אפשר להמשיך ללמוד בגרסה הפתוחה ולנסות שוב בהמשך.</p></>}
    {phase!=='applying'&&<div className="pwa-update-actions"><button type="button" className="pwa-update-apply" onClick={apply}>{phase==='failed'?'לנסות שוב':'לעדכן ולטעון מחדש'}</button><button type="button" ref={later} className="pwa-update-later" onClick={dismiss}>{phase==='failed'?'להמשיך ללמוד':'לא עכשיו'}</button></div>}
   </div>
  </dialog>,document.body)}
 </>;
}
// Offline and iPhone instructions, opened from the avatar menu.
export function PwaDialog({onClose}){
 const {ready,error,online}=usePwaStatus(),box=useRef(null);
 useEffect(()=>{box.current?.focus({preventScroll:true})},[]);
 useEffect(()=>{const esc=e=>{if(e.key==='Escape'){e.preventDefault();onClose()}};document.addEventListener('keydown',esc);return()=>document.removeEventListener('keydown',esc)},[onClose]);
 return createPortal(<div className="ra-overlay" onPointerDown={e=>{if(e.target===e.currentTarget)onClose()}}>
  <section ref={box} tabIndex={-1} className="ra-dialog panel pwa-dialog" role="dialog" aria-modal="true" aria-labelledby="pwa-title">
   <h2 id="pwa-title">שמירה באייפון ושימוש ללא רשת</h2>
   <p role="status" className="pwa-status">{error?'השמירה לשימוש ללא רשת לא הושלמה. אפשר להמשיך ללמוד עם חיבור ולנסות שוב בפתיחה הבאה.':ready?(online?'מוכן ללמידה ללא רשת במכשיר הזה.':'אין חיבור לרשת. לומדים מהגרסה השמורה במכשיר.'):(online?'מכין את חומר הלימוד לשימוש ללא רשת…':'אין חיבור. השמירה לשימוש ללא רשת עדיין לא אושרה.')}</p>
   <p>באייפון: פתחו ב־Safari, לחצו שיתוף, ואז ״הוסף למסך הבית״. אם מופיעה האפשרות ״פתיחה כיישום אינטרנט״, הפעילו אותה. פתחו פעם אחת מהאייקון עם חיבור וחכו לאישור שהחומר מוכן ללא רשת.</p>
   <p>ההתקדמות משויכת לחשבון המחובר ומסתנכרנת כשיש חיבור. עותק מקומי ושינויים ממתינים נשמרים לפי חשבון בדפדפן הזה. דפדפן או התקנה נפרדים עשויים להשתמש בעותק מקומי אחר. אל תמחקו את נתוני הדפדפן או האפליקציה. האחסון המקומי אינו מוצפן. שמירה מקומית אינה גיבוי מובטח; המערכת עשויה לפנות אחסון.</p>
   <p>ההתקדמות שייכת לחשבון. עותק מקומי ושינויים ממתינים נשמרים במכשיר; הם אינם מוצפנים. אין איסוף ביקורים או זמן צפייה.</p>
   <p>עדכונים נבדקים בשקט בפתיחה, ובחזרה לאפליקציה או לחיבור לרשת לכל היותר פעם ב־15 דקות. אפשר לבדוק מיד דרך התפריט האישי. גרסה חדשה מוצעת לעדכון, בלי טעינה מחדש באמצע תרגול. קישורים למקורות חיצוניים דורשים רשת.</p>
   <button className="secondary ra-close" onClick={onClose}>סגירה</button>
  </section>
 </div>,document.body);
}
