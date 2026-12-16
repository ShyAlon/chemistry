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
 await js(`localStorage.removeItem(${JSON.stringify(KEY)});dispatchEvent(new Event('pomodoro-sync'))`);
 await js(`(()=>{window.__toneStarts=[];const start=OscillatorNode.prototype.start;OscillatorNode.prototype.start=function(at){window.__toneStarts.push({wall:Date.now(),at});return start.call(this,at)};})()`);
 await js("document.querySelector('.pomo-chip').click()");await ready('.pomo-settings summary');await js("document.querySelector('.pomo-settings summary').click()");
 await call('Runtime.evaluate',{expression:"document.querySelector('.pomo-check input').click()",userGesture:true});
 assert.equal(await js("document.querySelector('#pomo-alarm-plays').value"),'4');
 assert.equal(await js("document.querySelector('#pomo-alarm-gap').value"),'5');
 await js("window.__setField(document.querySelector('#pomo-alarm-plays'),'3');const gap=document.querySelector('#pomo-alarm-gap');gap.value='3';gap.dispatchEvent(new Event('change',{bubbles:true}));const tone=document.querySelector('#pomo-kind');tone.value='tap';tone.dispatchEvent(new Event('change',{bubbles:true}));gap.scrollIntoView({block:'center'});");
 await wait(400);await shot('pomodoro-repeat-settings-390');
 const configured=JSON.parse(await js(`localStorage.getItem(${JSON.stringify(KEY)})`)).settings;
 assert.equal(configured.alarmPlays,3);assert.equal(configured.alarmGap,3);
 await js(`(()=>{window.__toneStarts=[];const o=JSON.parse(localStorage.getItem(${JSON.stringify(KEY)}));o.running=true;o.endsAt=Date.now()+500;localStorage.setItem(${JSON.stringify(KEY)},JSON.stringify(o));dispatchEvent(new Event('pomodoro-sync'))})()`);
 await ready('.pomo-stop');await shot('pomodoro-alert-stop-390');
 for(let i=0;i<100&&await js('window.__toneStarts.length')<4;i++)await wait(50);
 const notes=await js('window.__toneStarts');assert.equal(notes.length,4,'two two-note cues are scheduled');
 assert.ok(Math.abs(notes[2].wall-notes[0].wall-3000)<450,'selected 3s cadence is reflected in Web Audio scheduling: '+JSON.stringify(notes));
 await js("document.querySelector('.pomo-stop').click()");await wait(3250);
 assert.equal(await js('window.__toneStarts.length'),4,'Stop cancels the remaining cue');
 assert.ok(await js("!!document.querySelector('.pomo-toast [role=status]')&&!document.querySelector('.pomo-stop')&&document.activeElement.matches('.pomo-x')"),'completion stays visible and focus moves to dismiss');
 await js(`(()=>{document.querySelector('.pomo-x').click();const o=JSON.parse(localStorage.getItem(${JSON.stringify(KEY)}));o.running=true;o.endsAt=Date.now()-120000;o.mode='focus';localStorage.setItem(${JSON.stringify(KEY)},JSON.stringify(o));dispatchEvent(new Event('pomodoro-sync'))})()`);
 await ready('.pomo-toast [role=status]');assert.equal(await js('window.__toneStarts.length'),4,'stale expiration does not sound');
 assert.equal(await js("!!document.querySelector('.pomo-stop')"),false,'no Stop button for stale silent completion');
 console.log('Pomodoro browser PASSED: default-on chip, no overlap with chat, 320/390/1280 layouts, countdown, reload by end time, pause, settings, actual repeat cadence and Stop, stale silent completion and round count.');
}finally{ws?.close();chrome.kill('SIGTERM');server.close();await rm(profile,{recursive:true,force:true,maxRetries:4,retryDelay:300})}
