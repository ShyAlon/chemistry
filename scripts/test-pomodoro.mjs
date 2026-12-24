// Pomodoro timer browser gates: real Chromium against the local stub build.
// No external network, models, databases or accounts.
import {reloadDocument} from './browser-page.mjs';
import {launchChrome} from './launch-chrome.mjs';
import {createServer} from 'node:http';
import {readFile,mkdir,mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import assert from 'node:assert/strict';

const root=path.resolve(new URL('..',import.meta.url).pathname);
const screenshots=process.env.SCREENSHOTS;
if(screenshots)await mkdir(screenshots,{recursive:true});
const server=createServer(async(req,res)=>{
 try{const file=path.join(root,process.env.DIST_DIR||'dist',decodeURIComponent(req.url.split('?')[0]).replace(/^\/chemistry\//,'')||'index.html');
 res.setHeader('Content-Type',({'.html':'text/html','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.png':'image/png'})[path.extname(file)]||'application/octet-stream');res.end(await readFile(file));
 }catch{res.statusCode=404;res.end('Not found')}
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const origin=`http://127.0.0.1:${server.address().port}`;
const profile=await mkdtemp(path.join(tmpdir(),'chem-pomo-'));
const {chrome,endpoint}=await launchChrome(profile);
let ws;
try{
 const port=new URL(endpoint).port;
 const tabs=await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
 ws=new WebSocket(tabs.find(t=>t.type==='page').webSocketDebuggerUrl);
 await new Promise(r=>ws.addEventListener('open',r,{once:true}));
 let id=0;const pending=new Map();
 ws.addEventListener('message',e=>{const m=JSON.parse(e.data);if(m.method==='Fetch.requestPaused'){const p=m.params;ws.send(JSON.stringify({id:++id,method:p.request.url.startsWith(origin+'/')?'Fetch.continueRequest':'Fetch.failRequest',params:p.request.url.startsWith(origin+'/')?{requestId:p.requestId}:{requestId:p.requestId,errorReason:'BlockedByClient'}}))}if(m.method==='Runtime.exceptionThrown')console.error('PAGE EXCEPTION',m.params.exceptionDetails?.exception?.description||JSON.stringify(m.params).slice(0,1500));if(m.id){const [resolve,reject]=pending.get(m.id)||[];pending.delete(m.id);m.error?reject?.(Error(JSON.stringify(m.error))):resolve?.(m.result)}});
 const call=(method,params={})=>new Promise((resolve,reject)=>{const n=++id;pending.set(n,[resolve,reject]);ws.send(JSON.stringify({id:n,method,params}))});
 const js=async expression=>{const r=await call('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error(JSON.stringify(r.exceptionDetails));return r.result.value};
 const ready=async selector=>{for(let i=0;i<100;i++){if(await js(`document.readyState==='complete' && !!document.querySelector(${JSON.stringify(selector)})`)){await js('new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))');return;}await new Promise(r=>setTimeout(r,50))}throw Error('Missing '+selector+' :: '+(await js('document.body.innerText.slice(0,1200)')))};
 const shot=async name=>{if(screenshots){const r=await call('Page.captureScreenshot',{format:'png',captureBeyondViewport:false});await (await import('node:fs/promises')).writeFile(path.join(screenshots,name+'.png'),Buffer.from(r.data,'base64'))}};
 await call('Fetch.enable',{patterns:[{urlPattern:'*'}]});
 await call('Network.enable');await call('Runtime.enable');await call('Page.enable');
 await call('Page.addScriptToEvaluateOnNewDocument',{source:`if(navigator.serviceWorker)navigator.serviceWorker.register=()=>Promise.reject(new Error('Workers tested by dedicated PWA suite'));
window.__setField=(el,v)=>{const proto=el.tagName==='TEXTAREA'?HTMLTextAreaElement.prototype:HTMLInputElement.prototype;Object.getOwnPropertyDescriptor(proto,'value').set.call(el,v);el.dispatchEvent(new Event('input',{bubbles:true}));};`});
 const KEY='spectra-pomodoro-v1';
 const wait=ms=>new Promise(r=>setTimeout(r,ms));
 const rect=sel=>js(`(()=>{const e=document.querySelector(${JSON.stringify(sel)});if(!e)return null;const r=e.getBoundingClientRect();return {l:r.left,t:r.top,r:r.right,b:r.bottom,w:r.width,h:r.height}})()`);
 const overlap=(a,b)=>!(a.r<=b.l||b.r<=a.l||a.b<=b.t||b.b<=a.t);

 for(const width of [320,390,1280]){
  await call('Emulation.setDeviceMetricsOverride',{width,height:844,deviceScaleFactor:1,mobile:false});
  await call('Page.navigate',{url:origin+'/chemistry/index.html#course/84101'});await ready('.action-bar').catch(async e=>{console.log('ERRS',JSON.stringify(globalThis.__errs||0));console.log('BODY',(await js('document.body.innerText')).slice(0,300));throw e});
  await js(`localStorage.removeItem(${JSON.stringify(KEY)})`);
  await call('Page.reload');await wait(800);await ready('.pomo-chip');
  // Default on, no setup: chip is visible with the default focus length.
  assert.match(await js(`document.querySelector('.pomo-chip').textContent`),/ריכוז.*25:00/,'default 25:00 focus');
  const chip=await rect('.pomo-chip'),chat=await rect('.chat-fab');
  assert.ok(chip&&chip.w>0&&chip.h>=44,'chip has a 44px tap height');
  if(chat)assert.ok(!overlap(chip,chat),`${width}: chip does not overlap the chat button`);
  assert.ok(await js('document.documentElement.scrollWidth<=innerWidth+1'),`${width}: no horizontal overflow`);
  await shot('pomodoro-chip-'+width);

  // Open, start, check it counts down, and that it survives a reload by end time.
  await js(`document.querySelector('.pomo-chip').click()`);await ready('.pomo-panel');
  const panel=await rect('.pomo-panel');
  assert.ok(panel.l>=0&&panel.r<=width&&panel.t>=0,`${width}: panel inside the viewport`);
  assert.equal(await js(`document.querySelector('.pomo-clock').textContent`),'25:00');
  await js(`[...document.querySelectorAll('.pomo-actions button')].find(b=>b.textContent==='התחלה').click()`);
  await wait(2300);
  const t1=await js(`document.querySelector('.pomo-clock').textContent`);
  assert.notEqual(t1,'25:00','clock is running');
  await shot('pomodoro-panel-'+width);
  await call('Page.reload');await ready('.pomo-chip');await wait(300);
  const stored=JSON.parse(await js(`localStorage.getItem(${JSON.stringify(KEY)})`));
  assert.equal(stored.running,true,'running state persisted');
  assert.match(await js(`document.querySelector('.pomo-chip').textContent`),/24:5\d|25:00/,'resumed after reload');

  // Pause freezes the clock.
  await js(`document.querySelector('.pomo-chip').click()`);await ready('.pomo-panel');
  await js(`[...document.querySelectorAll('.pomo-actions button')].find(b=>b.textContent==='השהיה').click()`);
  const p1=await js(`document.querySelector('.pomo-clock').textContent`);await wait(1600);
  assert.equal(await js(`document.querySelector('.pomo-clock').textContent`),p1,'paused clock is frozen');

  // Settings: change the focus length; default restore.
  await js(`document.querySelector('.pomo-settings summary').click()`);
  await js(`window.__setField(document.getElementById('pomo-focus'),'50')`);
  assert.equal(JSON.parse(await js(`localStorage.getItem(${JSON.stringify(KEY)})`)).settings.focus,50,'focus length saved');
  await js(`[...document.querySelectorAll('.pomo-settings button')].find(b=>b.textContent.includes('ברירת מחדל')).click()`);
  assert.equal(JSON.parse(await js(`localStorage.getItem(${JSON.stringify(KEY)})`)).settings.focus,25,'defaults restored');

  // Sounds: off by default, then kind and volume appear and are saved; restore-defaults keeps them.
  const st=()=>js(`JSON.parse(localStorage.getItem(${JSON.stringify(KEY)})).settings`);
  assert.equal((await st()).sound,false,'sound is off by default');
  assert.equal(await js(`!!document.getElementById('pomo-kind')`),false,'no sound controls until ticked');
  await js(`document.querySelector('.pomo-check input').click()`);await wait(200);
  assert.equal((await st()).sound,true);
  assert.equal(await js(`document.getElementById('pomo-kind').options.length`),3,'three sounds');
  await js(`(()=>{const e=document.getElementById('pomo-kind');e.value='tap';e.dispatchEvent(new Event('change',{bubbles:true}))})()`);
  await js(`window.__setField(document.getElementById('pomo-vol'),'30')`);await wait(200);
  const ss=await st();assert.equal(ss.soundKind,'tap','sound choice saved');assert.equal(ss.volume,30,'volume saved');
  assert.ok(await js(`!![...document.querySelectorAll('.pomo-settings button')].find(b=>b.textContent.includes('השמעה לדוגמה'))`),'preview button');
  assert.ok(await js('document.documentElement.scrollWidth<=innerWidth+1'),`${width}: no overflow with sound controls`);
  const pr=await rect('.pomo-panel');assert.ok(pr.t>=0&&pr.b<=844&&pr.r<=width,`${width}: panel with all settings stays inside the viewport`);
  await shot('pomodoro-sound-'+width);
  await js(`[...document.querySelectorAll('.pomo-settings button')].find(b=>b.textContent.includes('ברירת מחדל')).click()`);await wait(200);
  const sd=await st();assert.equal(sd.soundKind,'tap','restore-defaults keeps sound choice');assert.equal(sd.volume,30);
  await js(`document.querySelector('.pomo-check input').click()`);await wait(200);
  assert.equal((await st()).sound,false,'sound can be switched off again');

  // Ambient: off by default; plays only while a focus round runs; stops on pause, skip and in breaks.
  const amb=()=>js(`document.querySelector('.pomo').dataset.ambient`);
  assert.equal((await st()).ambient,'off','ambient is off by default');
  assert.equal(await js(`!!document.getElementById('pomo-ambvol')`),false,'no ambient volume until a scene is chosen');
  const pick=async v=>{await js(`(()=>{const e=document.getElementById('pomo-amb');e.value=${JSON.stringify(v)};e.dispatchEvent(new Event('change',{bubbles:true}))})()`);await wait(250)};
  const press=async label=>js(`[...document.querySelectorAll('.pomo-actions button')].find(b=>b.textContent==${JSON.stringify(label)}).click()`);
  assert.equal(await js(`document.getElementById('pomo-amb').options.length`),4,'off, rain, spring, shore');
  await pick('rain');
  assert.equal(await amb(),'','choosing a scene while paused plays nothing');
  await js(`window.__setField(document.getElementById('pomo-ambvol'),'20')`);await wait(150);
  assert.equal((await st()).ambientVolume,20,'ambient volume saved');
  await press('המשך');await wait(500);
  assert.equal(await amb(),'rain','rain plays during a running focus round');
  await pick('shore');assert.equal(await amb(),'shore','scene switches live');
  await press('השהיה');await wait(250);assert.equal(await amb(),'','pause silences ambient');
  await press('המשך');await wait(400);assert.equal(await amb(),'shore','resumes with the round');
  await press('דילוג');await wait(300);
  assert.equal(await js(`document.querySelector('.pomo').dataset.mode`),'rest');
  assert.equal(await amb(),'','silent in a break');
  await js(`[...document.querySelectorAll('.pomo-settings button')].find(b=>b.textContent.includes('ברירת מחדל')).click()`);await wait(200);
  assert.equal((await st()).ambient,'shore','restore-defaults keeps the ambient choice');
  assert.ok(await js('document.documentElement.scrollWidth<=innerWidth+1'),`${width}: no overflow with ambient controls`);
  await shot('pomodoro-ambient-'+width);
  await pick('off');await press('דילוג');await wait(200);await press('איפוס');await wait(200);assert.equal(await js(`document.querySelector('.pomo').dataset.mode`),'focus','back to a fresh focus round');

  // Finish a round: fake an end time in the past and wake the page.
  await js(`(()=>{const o=JSON.parse(localStorage.getItem(${JSON.stringify(KEY)}));o.running=true;o.endsAt=Date.now()-1000;localStorage.setItem(${JSON.stringify(KEY)},JSON.stringify(o))})()`);
  await call('Page.reload');await ready('.pomo-chip');await wait(1500);
  assert.match(await js(`document.querySelector('.pomo-toast').textContent`),/סבב ריכוז הסתיים/,'end-of-round message');
  const done=JSON.parse(await js(`localStorage.getItem(${JSON.stringify(KEY)})`));
  assert.equal(done.today.count,1,'round counted once');assert.equal(done.mode,'rest');assert.equal(done.running,false,'break waits for the user');
  await shot('pomodoro-done-'+width);
 }
 // Exercise the actual Web Audio scheduling path with an activated document.
 await call('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:false});
 await call('Page.navigate',{url:origin+'/chemistry/?alarm-proof=1#course/84101'});await ready('.pomo-chip');
 await js(`localStorage.removeItem(${JSON.stringify(KEY)});dispatchEvent(new StorageEvent('storage',{key:${JSON.stringify(KEY)}}))`);
 await js(`(()=>{window.__toneStarts=[];if(!window.__toneProbe){window.__toneProbe=1;const start=OscillatorNode.prototype.start;OscillatorNode.prototype.start=function(at){window.__toneStarts.push({wall:Date.now(),at});return start.call(this,at)}}})()`);
 await js("document.querySelector('.pomo-chip').click()");await ready('.pomo-settings summary');await js("document.querySelector('.pomo-settings summary').click()");
 await call('Runtime.evaluate',{expression:"document.querySelector('.pomo-check input').click()",userGesture:true});
 assert.equal(await js("document.querySelector('#pomo-alarm-plays').value"),'4');
 assert.equal(await js("document.querySelector('#pomo-alarm-gap').value"),'5');
 await js("window.__setField(document.querySelector('#pomo-alarm-plays'),'3');const gap=document.querySelector('#pomo-alarm-gap');gap.value='3';gap.dispatchEvent(new Event('change',{bubbles:true}));const tone=document.querySelector('#pomo-kind');tone.value='tap';tone.dispatchEvent(new Event('change',{bubbles:true}));gap.scrollIntoView({block:'center'});");
 await wait(400);await shot('pomodoro-repeat-settings-390');
 const configured=JSON.parse(await js(`localStorage.getItem(${JSON.stringify(KEY)})`)).settings;
 assert.equal(configured.alarmPlays,3);assert.equal(configured.alarmGap,3);
 await js(`(()=>{if(!window.__toneProbe){window.__toneProbe=1;const start=OscillatorNode.prototype.start;OscillatorNode.prototype.start=function(at){window.__toneStarts.push({wall:Date.now(),at});return start.call(this,at)}};window.__toneStarts=[];const o=JSON.parse(localStorage.getItem(${JSON.stringify(KEY)}));o.running=true;o.endsAt=Date.now()+500;localStorage.setItem(${JSON.stringify(KEY)},JSON.stringify(o));dispatchEvent(new StorageEvent('storage',{key:${JSON.stringify(KEY)}}))})()`);
 await ready('.pomo-stop');await shot('pomodoro-alert-stop-390');
 for(let i=0;i<100&&await js('window.__toneStarts.length')<4;i++)await wait(50);
 const notes=await js('window.__toneStarts');assert.equal(notes.length,4,'two two-note cues are scheduled');
 assert.ok(Math.abs(notes[2].wall-notes[0].wall-3000)<450,'selected 3s cadence is reflected in Web Audio scheduling: '+JSON.stringify(notes));
 await js("document.querySelector('.pomo-stop').click()");await wait(3250);
 assert.equal(await js('window.__toneStarts.length'),4,'Stop cancels the remaining cue');
 assert.ok(await js("!!document.querySelector('.pomo-toast [role=status]')&&!document.querySelector('.pomo-stop')&&document.activeElement.matches('.pomo-x')"),'completion stays visible and focus moves to dismiss');
 await js(`(()=>{document.querySelector('.pomo-x').click();const o=JSON.parse(localStorage.getItem(${JSON.stringify(KEY)}));o.running=true;o.endsAt=Date.now()-120000;o.mode='focus';localStorage.setItem(${JSON.stringify(KEY)},JSON.stringify(o));dispatchEvent(new StorageEvent('storage',{key:${JSON.stringify(KEY)}}))})()`);
 await ready('.pomo-toast [role=status]');assert.equal(await js('window.__toneStarts.length'),4,'stale expiration does not sound');
 assert.equal(await js("!!document.querySelector('.pomo-stop')"),false,'no Stop button for stale silent completion');
 // Two tabs share one timer: the hidden tab completes the round, the visible
 // tab announces it and owns the only sound train; a later skip stays quiet.
 {
  const t1id=(await (await fetch(`http://127.0.0.1:${port}/json/list`)).json()).find(t=>t.type==='page').id;
  const t2=await (await fetch(`http://127.0.0.1:${port}/json/new?about:blank`,{method:'PUT'})).json();
  const ws2=new WebSocket(t2.webSocketDebuggerUrl);
  await new Promise(r=>ws2.addEventListener('open',r,{once:true}));
  let id2=0;const pending2=new Map();
  ws2.addEventListener('message',e=>{const m=JSON.parse(e.data);if(m.method==='Runtime.exceptionThrown')console.error('TAB 2 EXCEPTION',m.params.exceptionDetails?.exception?.description||JSON.stringify(m.params));if(m.method==='Network.loadingFailed')console.error('TAB 2 NETWORK',JSON.stringify(m.params));if(m.id){const [resolve,reject]=pending2.get(m.id)||[];pending2.delete(m.id);m.error?reject?.(Error(JSON.stringify(m.error))):resolve?.(m.result)}});
  const call2=(method,params={})=>new Promise((resolve,reject)=>{const n=++id2;pending2.set(n,[resolve,reject]);ws2.send(JSON.stringify({id:n,method,params}))});
  const js2=async expression=>{const r=await call2('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error(JSON.stringify(r.exceptionDetails));return r.result.value};
  try{
   await call2('Runtime.enable');await call2('Page.enable');await call2('Network.enable');
   await call2('Page.addScriptToEvaluateOnNewDocument',{source:`if(navigator.serviceWorker)navigator.serviceWorker.register=()=>Promise.reject(new Error('Workers tested by dedicated PWA suite'))`});
   await call2('Page.navigate',{url:origin+'/chemistry/?timer-tab=2#/course/84101'});
   await fetch(`http://127.0.0.1:${port}/json/activate/${t1id}`);
   await ready('.pomo-chip');
   for(let i=0;i<100;i++){if(await js2("document.readyState==='complete'&&!!document.querySelector('.pomo-chip')"))break;await wait(50)}
   assert.equal(await js('document.hidden'),false,'tab 1 is the visible tab');
   assert.equal(await js2('document.hidden'),true,'tab 2 is hidden');
   await js(`(()=>{const o=JSON.parse(localStorage.getItem(${JSON.stringify(KEY)}));o.settings={...o.settings,sound:true,volume:60,alarmPlays:2,alarmGap:3};o.mode='focus';o.running=false;o.completion=null;localStorage.setItem(${JSON.stringify(KEY)},JSON.stringify(o));dispatchEvent(new StorageEvent('storage',{key:${JSON.stringify(KEY)}}))})()`);
   await wait(300);
   const probe='window.__toneStarts=[];if(!window.__toneProbe){window.__toneProbe=1;const st=OscillatorNode.prototype.start;OscillatorNode.prototype.start=function(at){window.__toneStarts.push({wall:Date.now(),at});return st.call(this,at)}}';
   await js(`(()=>{${probe}})()`);await js2(`(()=>{${probe}})()`);
   const tallyBefore=JSON.parse(await js(`localStorage.getItem(${JSON.stringify(KEY)})`)).today.count;
   // Delay only the visible tab's completion callback to force the other tab
   // to persist the natural finish; the real storage event still propagates.
   await js(`(()=>{const request=navigator.locks.request.bind(navigator.locks);navigator.locks.request=(key,...args)=>key==='spectra-focus-round-end'?new Promise(resolve=>setTimeout(resolve,2200)).then(()=>request(key,...args)):request(key,...args)})()`);
   await js2(`(()=>{window.__naturalWrites=0;const set=Storage.prototype.setItem;Storage.prototype.setItem=function(key,value){if(key===${JSON.stringify(KEY)}&&JSON.parse(value).completion?.event==='focus-done')window.__naturalWrites++;return set.call(this,key,value)}})()`);
   // Hidden tab 2 finishes the round on its own tick.
   await js2(`(()=>{const o=JSON.parse(localStorage.getItem(${JSON.stringify(KEY)}));o.running=true;o.endsAt=Date.now()+400;localStorage.setItem(${JSON.stringify(KEY)},JSON.stringify(o));dispatchEvent(new StorageEvent('storage',{key:${JSON.stringify(KEY)}}))})()`);
   await ready('.pomo-toast [role=status]');
   assert.match(await js("document.querySelector('.pomo-toast [role=status]').textContent"),/הסתיים/,'visible tab announces the completion');
   for(let i=0;i<120&&await js('window.__toneStarts.length')<2;i++)await wait(50);
   assert.ok((await js('window.__toneStarts.length'))>=2,'visible tab plays the cue');
   assert.equal(await js("!!document.querySelector('.pomo-stop')"),true,'Stop is offered while the train rings');
   await shot('pomodoro-two-tab-visible-notice');
   assert.equal(await js2('window.__naturalWrites'),1,'the hidden tab wrote the natural completion');
   assert.equal(await js2("!!document.querySelector('.pomo-stop')"),false,'hidden tab never offered Stop');
   for(let i=0;i<160&&await js("!!document.querySelector('.pomo-stop')");i++)await wait(50);
   assert.equal(await js("!!document.querySelector('.pomo-stop')"),false,'train finished and Stop cleared');
   assert.equal(await js('window.__toneStarts.length'),4,'exactly one train: two cues, two notes each');
   assert.equal(await js2('window.__toneStarts.length'),0,'hidden completing tab stays silent');
   const done=JSON.parse(await js(`localStorage.getItem(${JSON.stringify(KEY)})`));
   assert.equal(done.today.count,tallyBefore+1,'exactly one tally across both tabs');
   assert.ok(done.completion&&done.completion.event==='focus-done','natural completion marker persisted');
   await wait(400);
   const heard=await js('window.__toneStarts.length');
   // A skip written by the other tab is not a completion: no new notice, no sound.
   await js("document.querySelector('.pomo-x').click()");
   await js2(`(()=>{const o=JSON.parse(localStorage.getItem(${JSON.stringify(KEY)}));o.mode='rest';o.running=false;o.endsAt=null;o.remainingMs=300000;o.completion=null;localStorage.setItem(${JSON.stringify(KEY)},JSON.stringify(o))})()`);
   await wait(800);
   assert.equal(await js('window.__toneStarts.length'),heard,'skip in another tab stays silent');
   assert.equal(await js("!!document.querySelector('.pomo-toast [role=status]')"),false,'skip in another tab shows no completion notice');
   // A second completion rings in tab 1. Switch after the first cue,
   // dismiss the synced notice in tab 2 and verify neither tab revives it.
   await js(`(()=>{window.__toneStarts=[];const o=JSON.parse(localStorage.getItem(${JSON.stringify(KEY)}));o.settings.alarmGap=5;o.mode='focus';o.running=true;o.endsAt=Date.now()+300;o.completion=null;localStorage.setItem(${JSON.stringify(KEY)},JSON.stringify(o));dispatchEvent(new StorageEvent('storage',{key:${JSON.stringify(KEY)}}))})()`);
   await ready('.pomo-stop');
   assert.equal(await js('window.__toneStarts.length'),2,'owner started precisely one cue before switching');
   await fetch(`http://127.0.0.1:${port}/json/activate/${t2.id}`);
   assert.equal(await js('document.hidden'),true);
   assert.equal(await js2('document.hidden'),false);
   assert.equal(await js2("!!document.querySelector('.pomo-toast [role=status]')"),true,'tab 2 shows the synced notice');
   await js2("document.querySelector('.pomo-x').click()");
   await call2('Page.navigate',{url:origin+'/chemistry/?timer-tab=reloaded#/course/84101'});
   for(let i=0;i<100;i++){try{if(await js2("location.search.includes('reloaded')&&document.readyState==='complete'&&!!document.querySelector('.pomo-chip')"))break;}catch{}await wait(50)}
   assert.equal(await js2("!!document.querySelector('.pomo-chip')"),true,'tab 2 is loaded: '+await js2("location.href+' '+document.readyState+' '+document.body?.innerHTML?.slice(0,320)"));
   await wait(5350);
   assert.equal(await js2("!!document.querySelector('.pomo-toast [role=status]')"),false,'dismissed notice stays gone after reload');
   assert.equal(await js("!!document.querySelector('.pomo-toast [role=status]')"),false,'dismissal reaches the prior owner');
   assert.equal(await js('window.__toneStarts.length'),2,'hidden owner never starts a second cue');
   await fetch(`http://127.0.0.1:${port}/json/activate/${t1id}`);
  }finally{ws2.close();await fetch(`http://127.0.0.1:${port}/json/close/${t2.id}`)}
 }
 // On a short phone lesson, the modal sidebar temporarily owns input;
 // after closing it the timer's Stop control must again be reachable.
 {
  await call('Emulation.setDeviceMetricsOverride',{width:320,height:568,deviceScaleFactor:1,mobile:true});
  await call('Page.navigate',{url:origin+'/chemistry/?timer-sidebar=1#/course/84102/P17'});
  await ready('.topic-sidebar-trigger');await ready('.pomo-chip');
  const tap=async sel=>{
   const r=await rect(sel),x=r.l+r.w/2,y=r.t+r.h/2;
   assert.ok(await js(`document.elementFromPoint(${x},${y})?.closest(${JSON.stringify(sel)})!==null`),sel+' can be reached');
   await call('Input.dispatchMouseEvent',{type:'mousePressed',button:'left',clickCount:1,x,y});
   await call('Input.dispatchMouseEvent',{type:'mouseReleased',button:'left',clickCount:1,x,y});
  };
  await tap('.topic-sidebar-trigger');await ready('.topic-sidebar[open]');
  await js(`(()=>{const o=JSON.parse(localStorage.getItem(${JSON.stringify(KEY)}));o.settings={...o.settings,sound:true,alarmPlays:4,alarmGap:5};o.mode='focus';o.running=true;o.endsAt=Date.now()+300;o.completion=null;localStorage.setItem(${JSON.stringify(KEY)},JSON.stringify(o));dispatchEvent(new StorageEvent('storage',{key:${JSON.stringify(KEY)}}))})()`);
  await ready('.pomo-stop');await shot('pomodoro-sidebar-modal-320');
  await tap('.topic-sidebar-close');
  for(let i=0;i<70&&await js("!!document.querySelector('.topic-sidebar[open]')");i++)await wait(40);
  assert.equal(await js("!!document.querySelector('.topic-sidebar[open]')"),false,'sidebar closes');
  const notice=await rect('.pomo-toast'),header=await rect('.header'),chip=await rect('.pomo-chip'),chat=await rect('.chat-fab');
  assert.ok(notice.t>=header.b&&!overlap(notice,chip)&&(!chat||!overlap(notice,chat)),'notice fits between header and bottom controls');
  await shot('pomodoro-sidebar-stop-320');
  await tap('.pomo-chip');await ready('.pomo-panel');
  for(const type of ['keyDown','keyUp'])await call('Input.dispatchKeyEvent',{type,key:'Escape',code:'Escape',windowsVirtualKeyCode:27});
  assert.equal(await js("!!document.querySelector('.pomo-panel')"),false,'Escape closes the timer panel while ringing');
  assert.equal(await js("document.activeElement?.matches('.pomo-chip')"),true,'Escape returns focus to the timer button');
  assert.equal(await js("!!document.querySelector('.pomo-stop')"),true,'Escape does not stop an active alarm');
  await tap('.pomo-stop');
  assert.equal(await js("!!document.querySelector('.pomo-stop')"),false,'Stop works after closing sidebar');
  assert.equal(await js("!!document.querySelector('.pomo-toast [role=status]')"),true,'notice remains after Stop');
 }
 // Actual touch and keyboard dismissal on a phone-size page, without
 // changing the running deadline or eating the outside control's click.
 {
  const visit=origin+'/chemistry/?timer-dismiss=1#/course/84102/P17';
  await call('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:1});
  await call('Page.navigate',{url:visit});await ready('.topic-sidebar-trigger');await ready('.pomo-chip');
  const touch=async sel=>{const r=await rect(sel),x=r.l+r.w/2,y=r.t+r.h/2;
   assert.ok(await js(`!!document.elementFromPoint(${x},${y})?.closest(${JSON.stringify(sel)})`),sel+' is reachable');
   await call('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});
   await call('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  };
  const key=async(key,code,modifiers=0)=>{for(const type of ['keyDown','keyUp'])await call('Input.dispatchKeyEvent',{type,key,code:key==='k'?'KeyK':key,windowsVirtualKeyCode:code,modifiers})};
  await touch('.pomo-chip');await ready('.pomo-panel');
  assert.equal(await js("document.querySelector('.pomo-chip').getAttribute('aria-controls')"),'pomo-panel');
  await touch('.pomo-chip');
  assert.equal(await js("!!document.querySelector('.pomo-panel')"),false,'tapping the pill again still closes settings');
  assert.equal(await js("document.querySelector('.pomo-chip').getAttribute('aria-expanded')"),'false');
  await touch('.pomo-chip');await ready('.pomo-panel');
  await touch('.pomo-actions .primary');await ready('.pomo[data-running=true]');
  await touch('.pomo-settings summary');await ready('.pomo-settings[open]');
  const deadline=await js(`JSON.parse(localStorage.getItem(${JSON.stringify(KEY)})).endsAt`);
  await key('k',75,2);await ready('.search-panel input');
  assert.equal(await js("document.activeElement?.matches('.search-panel input')"),true);
  await key('Escape',27);
  assert.equal(await js("!!document.querySelector('.search-panel')"),false,'Escape closes Search first');
  assert.equal(await js("!!document.querySelector('.pomo-panel')"),true,'Escape in Search does not close the timer behind it');
  await key('Escape',27);
  assert.equal(await js("document.activeElement?.matches('.pomo-chip')"),true,'next Escape closes timer and restores focus');
  await touch('.pomo-chip');await ready('.pomo-panel');await shot('pomodoro-before-outside-tap-320');
  await touch('.topic-sidebar-trigger');await ready('.topic-sidebar[open]');
  assert.equal(await js("!!document.querySelector('.pomo-panel')"),false,'outside tap closed the timer and activated the outside button');
  assert.equal(await js(`JSON.parse(localStorage.getItem(${JSON.stringify(KEY)})).endsAt`),deadline,'outside tap and Escape leave running deadline unchanged');
  await key('Escape',27);await wait(550);await shot('pomodoro-after-outside-tap-320');
  // Desktop mouse click does not require a focus or layout change to be outside.
  await call('Emulation.setTouchEmulationEnabled',{enabled:false});
  await call('Emulation.setDeviceMetricsOverride',{width:1280,height:900,deviceScaleFactor:1,mobile:false});
  const mouse=async (x,y)=>{
   await call('Input.dispatchMouseEvent',{type:'mousePressed',button:'left',clickCount:1,x,y});
   await call('Input.dispatchMouseEvent',{type:'mouseReleased',button:'left',clickCount:1,x,y});
  };
  const pill=await rect('.pomo-chip');await mouse(pill.l+pill.w/2,pill.t+pill.h/2);await ready('.pomo-panel');
  await mouse(640,125);
  assert.equal(await js("!!document.querySelector('.pomo-panel')"),false,'outside desktop click closes the settings');
  assert.equal(await js(`JSON.parse(localStorage.getItem(${JSON.stringify(KEY)})).endsAt`),deadline,'desktop dismissal also preserves the deadline');

  // Hover is passive: it must not take focus from an active timer field.
  const move=async(x,y)=>call('Input.dispatchMouseEvent',{type:'mouseMoved',x,y,buttons:0});
  const pillAgain=await rect('.pomo-chip');await mouse(pillAgain.l+pillAgain.w/2,pillAgain.t+pillAgain.h/2);await ready('.pomo-panel');
  await js(`document.querySelector('.pomo-settings summary').click()`);await ready('.pomo-settings[open]');
  await js(`document.querySelector('#pomo-focus').focus()`);
  await move(640,180);await move(1255,180);await wait(450);
  assert.equal(await js("!!document.querySelector('.topic-sidebar[open]')"),false,'right-edge hover yields while a timer field is focused');
  assert.equal(await js("document.activeElement?.matches('#pomo-focus')"),true,'the timer field keeps focus');
  await shot('pomodoro-hover-keeps-timer-focus');
  // Leave the edge and take focus out of the field without clicking outside.
  // Now hover may open the drawer on top of settings; it gets Escape first.
  await move(640,180);
  await js(`document.querySelector('.pomo-chip').focus()`);
  await move(1255,180);await ready('.topic-sidebar[open]');await ready('.topic-sidebar-trigger[aria-expanded="true"]');
  assert.equal(await js("!!document.querySelector('.pomo-panel')"),true,'hover did not click outside timer settings');
  await key('Escape',27);
  // dialog.close() clears [open] before the close event restores focus to the
  // sidebar trigger. Wait for React's close-handler update before pressing Escape again.
  await ready('.topic-sidebar-trigger[aria-expanded="false"]');
  assert.equal(await js("!!document.querySelector('.topic-sidebar[open]')"),false,'first Escape closes the drawer');
  assert.equal(await js("!!document.querySelector('.pomo-panel')"),true,'first Escape leaves timer settings open');
  await key('Escape',27);
  await ready('.pomo-chip[aria-expanded="false"]:focus');
  assert.equal(await js("!!document.querySelector('.pomo-panel')"),false,'next Escape closes timer settings');
  assert.equal(await js("document.activeElement?.matches('.pomo-chip')"),true,'focus returns to the timer button');
  assert.equal(await js(`JSON.parse(localStorage.getItem(${JSON.stringify(KEY)})).endsAt`),deadline,'the hover and Escape sequence preserves the deadline');
 }
 console.log('Pomodoro browser PASSED: default-on chip, no overlap with chat, 320/390/1280 layouts, countdown, reload by end time, pause, settings, actual repeat cadence and Stop, stale silent completion, two-tab completion with one sound train, cross-tab dismissal, round count, sidebar coexistence and panel dismissal.');
}finally{ws?.close();chrome.kill('SIGTERM');server.close();await rm(profile,{recursive:true,force:true,maxRetries:4,retryDelay:300})}
