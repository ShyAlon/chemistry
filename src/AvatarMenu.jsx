import React,{useState,useEffect,useRef} from 'react';
import {bidiElement} from './bidi-display.js';
import {initialsFor} from './auth-logic.js';
import {ReadAloudDialog} from './ReaderChrome.jsx';
import {createPortal} from 'react-dom';
import {PwaDialog,PwaVersionTime} from './PwaControls.jsx';
import './chrome-menu.css';
import {ThemeSetting} from './theme.jsx';
import {SaveLogDialog} from './diagnostics/SaveLogDialog.jsx';

export function HeliumAvatar(){return <svg className="helium-avatar" viewBox="0 0 64 64" aria-hidden="true"><g className="helium-nucleus"><circle cx="29" cy="30" r="5"/><circle cx="35" cy="34" r="5"/><circle cx="35" cy="28" r="4"/><circle cx="28" cy="36" r="4"/></g>{[0,1].map(i=><g key={i} transform={`translate(32 32) rotate(${i?58:-32}) scale(1 .48)`}><circle className="helium-orbit" r="26"/><g className={'helium-motion electron-'+i}><circle className="helium-electron" cx="26" cy="0" r="4.5"/></g></g>)}</svg>}

// The signed-in account avatar: the provider photo when one exists, else
// initials on the spectroscopy palette. The helium atom stays as the
// site's greeter on the landing page and the loading splash.
export function AccountAvatar({user}){
 if(user?.photoURL)return <img className="avatar-photo" src={user.photoURL} alt="" referrerPolicy="no-referrer"/>;
 return <span className="avatar-initials" aria-hidden="true">{initialsFor(user)}</span>;
}

export function AvatarMenu({courses,progress,onReset,user,onSignOut,saveStatus,versionEntry,onRefresh}){
 const [open,setOpen]=useState(false),[confirming,setConfirming]=useState(false),[error,setError]=useState(''),[busy,setBusy]=useState(false),[settingsOpen,setSettingsOpen]=useState(false),[pwaOpen,setPwaOpen]=useState(false),[logOpen,setLogOpen]=useState(false);
 const wrap=useRef(),trigger=useRef(),first=useRef(),cancel=useRef();
 const done=courses.reduce((n,c)=>n+c.topics.filter(t=>progress[c.id]?.[t.id]?.complete).length,0);
 const total=courses.reduce((n,c)=>n+c.topics.length,0);
 const close=()=>{setOpen(false);setConfirming(false);setError('');if(!refreshing.current)setRefreshStatus(null);trigger.current?.focus()};
 // #debug/log opens the save log directly, so a report can be reproduced by URL.
 useEffect(()=>{const check=()=>{if(location.hash!=='#debug/log')return;history.replaceState(null,'',location.pathname+location.search);setLogOpen(true)};check();addEventListener('hashchange',check);return()=>removeEventListener('hashchange',check)},[]);
 useEffect(()=>{if(!open)return;const outside=e=>{if(!wrap.current?.contains(e.target))close()};const esc=e=>{if(e.key==='Escape'){e.preventDefault();close()}};document.addEventListener('pointerdown',outside);document.addEventListener('keydown',esc);return()=>{document.removeEventListener('pointerdown',outside);document.removeEventListener('keydown',esc)}},[open]);
 useEffect(()=>{if(open)(confirming?cancel:first).current?.focus()},[open,confirming]);
 const reset=async()=>{setBusy(true);try{await onReset();close()}catch{setError('המחיקה טרם אושרה בחשבון ובמכשיר הזה. אפשר לנסות שוב; אין למחוק את החשבון לפני השלמתה.')}finally{setBusy(false)}};
 const signout=()=>{Promise.resolve(onSignOut?.()).catch(()=>setError('ההתנתקות נכשלה. אפשר לנסות שוב.'))};
 const [refreshStatus,setRefreshStatus]=useState(null),refreshing=useRef(false);
 const refresh=async()=>{
  if(refreshing.current)return;
  refreshing.current=true;setRefreshStatus('checking');
  try{setRefreshStatus(await onRefresh())}catch{setRefreshStatus('unavailable')}finally{refreshing.current=false}
 };
 const refreshLabel={checking:'בודקים אם יש גרסה חדשה…',current:'לא נמצא עדכון. הגרסה הזו עדכנית.',ready:'גרסה חדשה מוכנה. אפשר לעדכן מהסרגל העליון.',offline:'אין חיבור לרשת. אפשר לנסות שוב כשיש חיבור.',unavailable:'לא ניתן היה לבדוק עדכון. אפשר לנסות שוב.'};
 const name=user?.displayName||user?.email||'';
 return <div className="avatar-wrap" ref={wrap}><button ref={trigger} className="avatar-trigger" aria-label={'תפריט אישי - '+name} aria-expanded={open} aria-controls="personal-menu" onClick={()=>{if(open)close();else setOpen(true)}}><AccountAvatar user={user}/></button>{open&&<section id="personal-menu" className="avatar-menu panel" aria-label="תפריט אישי"><div className="avatar-menu-title"><div><h2>המרחב שלך</h2><p className="avatar-identity">{user?.displayName&&<span>{user.displayName} · </span>}<bdi dir="ltr">{user?.email}</bdi></p><PwaVersionTime entry={versionEntry}/></div><span dir="ltr" className="helium-label">He</span></div>{saveStatus&&<p role="status" style={{fontSize:18,marginTop:12}}>{saveStatus}</p>}<div className="avatar-progress"><strong>{done}<small> / {total}</small></strong><span>נושאים הושלמו בכל הקורסים</span><progress max={total} value={done} aria-label="התקדמות בכל הקורסים"/></div>{!confirming?<><div className="avatar-items" role="group"><button ref={first} className="avatar-item avatar-readaloud" onClick={()=>{setOpen(false);setConfirming(false);setSettingsOpen(true)}}><span aria-hidden="true">♪</span>הגדרות הקראה בקול</button><button className="avatar-item avatar-offline" onClick={()=>{setOpen(false);setConfirming(false);setPwaOpen(true)}}><span aria-hidden="true">⌂</span>שמירה באייפון ושימוש ללא רשת</button><div><button type="button" className="avatar-item avatar-refresh" aria-disabled={refreshStatus==='checking'} onClick={refresh}><span aria-hidden="true">⟳</span>בדיקת עדכון עכשיו</button><p className="avatar-refresh-status" role="status" aria-atomic="true">{refreshLabel[refreshStatus]}</p></div><ThemeSetting/><button className="avatar-item avatar-savelog" onClick={()=>{setOpen(false);setLogOpen(true)}}><span aria-hidden="true">▤</span>יומן שמירות (אבחון)</button><button className="avatar-item avatar-reset" onClick={()=>setConfirming(true)}><span aria-hidden="true">↺</span>איפוס כל ההתקדמות</button></div></>:<div className="reset-confirm" role="group" aria-labelledby="reset-heading"><h3 id="reset-heading">לאפס את כל ההתקדמות?</h3><p>האיפוס מסיר את התוצאות מהשרת ומהמכשיר הזה. זו אינה מחיקת חשבון או בקשת מחיקת מידע. שינוי ממתין במכשיר אחר שלא היה מקוון עלול להחזיר תוצאה כשיתחבר. חומר הלימוד ונתונים ישנים ללא חשבון נשארים.</p><div className="reset-confirm-actions"><button ref={cancel} className="secondary" onClick={()=>setConfirming(false)}>ביטול</button><button className="reset-destructive" disabled={busy} onClick={reset}>{busy?'מוחקים ובודקים…':'כן, לאפס התקדמות'}</button></div></div>}{error&&<p className="avatar-error" role="alert">{error}</p>}<button className="avatar-item avatar-signout" onClick={signout}><span aria-hidden="true">⇱</span>יציאה מהחשבון</button></section>}{settingsOpen&&createPortal(<ReadAloudDialog onClose={()=>{setSettingsOpen(false);trigger.current?.focus()}}/>,document.body)}{pwaOpen&&<PwaDialog onClose={()=>{setPwaOpen(false);trigger.current?.focus()}}/>}{logOpen&&<SaveLogDialog onClose={()=>{setLogOpen(false);trigger.current?.focus()}}/>}</div>
}
