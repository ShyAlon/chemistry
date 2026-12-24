import {launchChrome} from './launch-chrome.mjs';
import {reloadDocument} from './browser-page.mjs';
import {createServer} from 'node:http';
import {readFile,mkdtemp,rm,writeFile,mkdir} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import assert from 'node:assert/strict';
let edition=1,offline=false,requests=0,workerRequests=0,failInstall=false,failCheck=false;
const root=path.resolve(process.env.DIST_DIR||'dist'),out=process.env.PWA_SCREENSHOTS;
if(out)await mkdir(out,{recursive:true});
const server=createServer(async(req,res)=>{
 requests++;if(req.url.split('?')[0]==='/chemistry/sw.js'){workerRequests++;if(failCheck){res.statusCode=503;return res.end('Update check interrupted')}}
 if(offline){res.statusCode=503;return res.end('Offline test')}
 try{
  let file=decodeURIComponent(req.url.split('?')[0]).replace(/^\/chemistry\//,'')||'index.html';
  if(failInstall&&file.startsWith('orbitals/')&&file.endsWith('.png')){res.statusCode=503;return res.end('Interrupted update')}
  let body=await readFile(path.join(root,file));
  if(file==='sw.js')body=Buffer.from(body.toString().replace(/const VERSION=(.+);/,`const VERSION=$1+'-test${edition}';`));
  if(file==='index.html')body=Buffer.from(body.toString().replace(/(chemistry-app-version" content="[^"]+)/,`$1-test${edition}`).replace('</head>',`<meta name="test-edition" content="${edition}"/></head>`));
  res.setHeader('Cache-Control','no-store');
  res.setHeader('Content-Type',({'.html':'text/html','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.png':'image/png','.webmanifest':'application/manifest+json'})[path.extname(file)]||'application/octet-stream');res.end(body);
 }catch{res.statusCode=404;res.end('Not found')}
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin=`http://127.0.0.1:${server.address().port}`;
const profile=await mkdtemp(path.join(tmpdir(),'chem-pwa-'));
const {chrome,endpoint}=await launchChrome(profile);
let ws,peerSocket,id=0;const pending=new Map();
try{
 const tabs=await(await fetch(`http://127.0.0.1:${new URL(endpoint).port}/json/list`)).json();
 ws=new WebSocket(tabs.find(t=>t.type==='page').webSocketDebuggerUrl);await new Promise(r=>ws.addEventListener('open',r,{once:true}));
 ws.addEventListener('message',e=>{const m=JSON.parse(e.data);if(m.method==='Runtime.consoleAPICalled'&&m.params.type==='error')console.error('Browser error:',m.params.args.map(a=>a.description||a.value).join(' '));if(m.method==='Runtime.exceptionThrown')console.error('Browser exception:',m.params.exceptionDetails);if(m.id){const [resolve,reject]=pending.get(m.id)||[];pending.delete(m.id);m.error?reject?.(Error(JSON.stringify(m.error))):resolve?.(m.result)}});
 const call=(method,params={})=>new Promise((resolve,reject)=>{const n=++id;pending.set(n,[resolve,reject]);ws.send(JSON.stringify({id:n,method,params}))});
 const js=async expression=>{if(!expression.includes(';'))expression='return ('+expression+')';const r=await call('Runtime.evaluate',{expression:'(async()=>{'+expression+'})()',returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error(JSON.stringify(r.exceptionDetails));return r.result.value};
 const wait=async condition=>{for(let i=0;i<360;i++){if(await js(condition))return;await new Promise(r=>setTimeout(r,50))}throw Error('Not ready: '+condition+' '+await js('JSON.stringify({url:location.href,text:document.body.innerText.slice(0,1000),cells:document.querySelectorAll(".pt-cell").length})'))};
 const navigate=async hash=>{await call('Page.navigate',{url:origin+'/chemistry/'+hash});await wait(`document.readyState==='complete'&&!!document.querySelector('.header')&&document.querySelector('.app')?.dataset.route===decodeURIComponent(location.hash.slice(1))&&[...document.querySelectorAll('main')].some(el=>el.offsetParent!==null&&el.getAttribute('role')!=='status')`)};
 const openOffline=async()=>{await js(`document.querySelector('.ra-overlay')?.querySelector('.ra-close')?.click();document.querySelector('.avatar-trigger').click();true`);await wait(`!!document.querySelector('.avatar-offline')`);await js(`document.querySelector('.avatar-offline').click();true`);await wait(`!!document.querySelector('.pwa-status')`)};
const shot=async name=>{if(out)await writeFile(path.join(out,name+'.png'),Buffer.from((await call('Page.captureScreenshot',{format:'png'})).data,'base64'))};
 await call('Network.enable');await call('Runtime.enable');await call('Page.enable');
 await call('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true});
 await navigate('');await wait(`!!navigator.serviceWorker.controller`);
 await wait(`!!document.querySelector('.avatar-trigger')`);await openOffline();
 await wait(`document.querySelector('.pwa-status').textContent.includes('מוכן')`);
 const initial=await js(`({keys:await caches.keys(),scope:(await navigator.serviceWorker.getRegistration()).scope,entries:(await(await caches.open((await caches.keys())[0])).keys()).map(r=>r.url)})`);
 assert.equal(initial.scope,origin+'/chemistry/');assert.ok(initial.entries.some(e=>e.includes('ion-data')),'Lazy ion bundle precached');assert.ok(initial.entries.some(e=>e.includes('/assets/SolidStateQuiz2-')&&e.endsWith('.js')),'Lazy Quiz 2 bundle precached');assert.ok(initial.entries.some(e=>e.includes('orbitals/')));
 const progress='{"P7":{"answers":{},"complete":true,"score":5}}';
 await js(`localStorage.setItem('spectra-course-84102-progress-v1',${JSON.stringify(progress)});true`);
 await shot('iphone-install-offline-ready');await js(`document.querySelector('.ra-close').click();true`);

 const readVersion=async()=>{
  await js(`document.querySelector('.avatar-trigger').click();true`);
  await wait(`!!document.querySelector('.avatar-version-time time')`);
  assert.ok(await js(`return (()=>{const row=document.querySelector('.avatar-version-time').getBoundingClientRect(),menu=document.querySelector('.avatar-menu').getBoundingClientRect();return row.top>=menu.top&&row.bottom<=menu.bottom&&row.left>=menu.left&&row.right<=menu.right})()`),'Version time is visible without scrolling inside the avatar menu');
  const info=await js(`({at:document.querySelector('.avatar-version-time time').dateTime,text:document.querySelector('.avatar-version-time').textContent})`);
  return info;
 };
 const closeAvatar=()=>js(`document.querySelector('.avatar-trigger').click();true`);
 const firstVersion=await readVersion();
 assert.match(firstVersion.text,/נטענה לראשונה/,'First version is labeled as such, not an update');
 await shot('classic-390-app-version-initial');await closeAvatar();
 // Separate focus-only events, a genuine visibility transition, and reconnect.
 // Count both app calls to the browser API and actual worker requests to the loopback server.
 await js(`window.testCheckCount=0;window.testClockSkew=0;const wall=Date.now,mono=performance.now.bind(performance),update=ServiceWorkerRegistration.prototype.update;Date.now=()=>wall()+window.testClockSkew;performance.now=()=>mono()+window.testClockSkew;ServiceWorkerRegistration.prototype.update=function(){window.testCheckCount++;return window.testLastCheck=update.call(this)};Object.defineProperty(document,'visibilityState',{configurable:true,get:()=>window.testHidden?'hidden':'visible'});Object.defineProperty(navigator,'onLine',{configurable:true,get:()=>!window.testOffline});localStorage.removeItem('spectra-pwa-last-automatic-check-v1');true`);
 const dispatchFocus=()=>js(`for(let i=0;i<5;i++)window.dispatchEvent(new Event('focus'));true`);
 const foreground=()=>js(`window.testHidden=true;document.dispatchEvent(new Event('visibilitychange'));window.testHidden=false;document.dispatchEvent(new Event('visibilitychange'));true`);
 const settleChecks=()=>js(`await navigator.locks.request('spectra-pwa-last-automatic-check-v1',()=>{});await window.testLastCheck?.catch(()=>{});true`);
 const workerStart=workerRequests;
 const countChecks=async(count,network,description)=>{
  await settleChecks();
  assert.deepEqual([await js(`window.testCheckCount`),workerRequests-workerStart],[count,network],description);
  console.log(`Update check evidence: ${description}: app calls=${count}, sw.js requests=${network} (cumulative)`);
 };
 await dispatchFocus();await countChecks(0,0,'Focus-only burst does nothing even when a check is due');
 await js(`window.testHidden=true;document.dispatchEvent(new Event('visibilitychange'));window.dispatchEvent(new Event('online'));true`);await countChecks(0,0,'Hidden tabs do not check');
 await js(`window.testOffline=true;true`);await foreground();await countChecks(0,0,'Offline foregrounding does not check');
 await js(`window.testOffline=false;true`);await foreground();await countChecks(1,1,'Foregrounding when due checks once');
 await js(`window.testClockSkew=14*60*1000;true`);await foreground();await js(`window.dispatchEvent(new Event('online'));true`);await countChecks(1,1,'Foreground and reconnect within 15 minutes are throttled');
 await js(`window.testClockSkew=15*60*1000;true`);await dispatchFocus();await countChecks(1,1,'Focus still does nothing after 15 minutes');
 await js(`window.dispatchEvent(new Event('online'));true`);await countChecks(2,2,'Reconnecting after 15 minutes may check once');
 assert.equal(await js(`!!document.querySelector('.pwa-update-trigger,.pwa-update-dialog,.avatar-refresh-status')`),false,'Background checks do not surface checking UI or offer a current release');
 assert.deepEqual(await readVersion(),firstVersion,'Automatic checks do not alter the running version time');
 const refreshStatus=()=>js(`document.querySelector('.avatar-refresh-status')?.textContent`);
 assert.equal(await refreshStatus(),'','Opening the avatar menu shows no feedback from an automatic check');
 const clickRefresh=(times=1)=>js(`const button=document.querySelector('.avatar-refresh');button.focus();for(let i=0;i<${times};i++)button.click();true`);
 await js(`window.testOffline=true;window.manualDraft='unsent manual check note';true`);
 const manualSession=await js(`[location.hash,performance.timeOrigin,window.manualDraft]`);
 await clickRefresh();await wait(`document.querySelector('.avatar-refresh-status')?.textContent.startsWith('אין חיבור')`);await countChecks(2,2,'Manual check offline gives feedback without making a request');
 await js(`window.testOffline=false;true`);await clickRefresh(2);await wait(`document.querySelector('.avatar-refresh-status')?.textContent.startsWith('בודקים')`);
 await wait(`document.querySelector('.avatar-refresh-status')?.textContent.startsWith('לא נמצא עדכון')`);
 assert.match(await refreshStatus(),/עדכנית/);await countChecks(3,3,'Manual check bypasses the 15-minute cooldown and reports current');
 assert.deepEqual(await js(`[location.hash,performance.timeOrigin,window.manualDraft]`),manualSession,'Manual checking does not reload or lose draft state');
 assert.equal(await js(`localStorage.getItem('spectra-course-84102-progress-v1')`),progress);
 await shot('classic-390-manual-check-current');
 failCheck=true;await clickRefresh();await wait(`document.querySelector('.avatar-refresh-status')?.textContent.startsWith('לא ניתן')`);failCheck=false;
 await countChecks(4,4,'A failed online manual check reports retry without reloading');await closeAvatar();
 await js(`localStorage.removeItem('spectra-pwa-last-automatic-check-v1');true`);

 // Installed-app navigation: standalone display mode shows a back button and reopens on the last viewed page.
 // iOS reports the installed app through navigator.standalone; the test page reads it from localStorage.
 await call('Page.addScriptToEvaluateOnNewDocument',{source:`Object.defineProperty(Navigator.prototype,'standalone',{get(){return localStorage.getItem('test-standalone')==='1'},configurable:true})`});
 const standalone=async on=>js(`localStorage.setItem('test-standalone',${on?"'1'":"'0'"});true`);
 const hashNow=()=>js(`location.hash`);const view=()=>js(`JSON.parse(localStorage.getItem('spectra-last-view')||'null')`);
 const leave=async()=>{await call('Page.navigate',{url:origin+'/leave-page'});await wait(`location.pathname==='/leave-page'&&document.readyState==='complete'`)};
 const fresh=async hash=>{await leave();await navigate(hash)};
 await standalone(false);await js(`localStorage.removeItem('spectra-last-view');true`);
 await fresh('#course/84102/P7');await wait(`document.querySelector('.theory')?.textContent.length>100`);
 assert.equal(await js(`!!document.querySelector('.pwa-back')`),false,'No back button in a normal browser tab');
 assert.equal(await view(),null,'A normal browser tab remembers nothing');await shot('iphone-browser-no-back-button');
 await standalone(true);
 await fresh('#course/84102/P7');await wait(`!!document.querySelector('.pwa-back')&&!!document.querySelector('.theory')`);
 await js(`window.scrollTo(0,600);true`);await wait(`window.scrollY>300`);await wait(`(JSON.parse(localStorage.getItem('spectra-last-view')||'null')?.y||0)>300`);
 assert.equal((await view()).route,'course/84102/P7');await js(`window.scrollTo(0,0);true`);await shot('iphone-standalone-back-button');await js(`window.scrollTo(0,600);true`);await wait(`(JSON.parse(localStorage.getItem('spectra-last-view')||'null')?.y||0)>300`);
 await fresh('');await wait(`document.querySelector('.theory')?.textContent.length>100`);
 assert.equal(await hashNow(),'#course/84102/P7','Reopening on the bare address returns to the last page');
 await wait(`window.scrollY>250`);
 await fresh('#course/84102/P8');await wait(`document.querySelector('.theory')?.textContent.length>100`);
 assert.equal(await hashNow(),'#course/84102/P8','A link with its own page wins over the remembered one');
 await leave();await js(`localStorage.setItem('spectra-last-view',JSON.stringify({route:'course/84102/P99',y:0}));true`);
 await navigate('');await wait(`!!document.querySelector('.header')`);
 assert.equal(await js(`location.hash.replace('#','')`),'','A removed topic falls back to the home page');assert.equal(await js(`!!document.querySelector('.pwa-back')`),false,'No back button on the home page');
 // Retired Study Day bookmarks use the normal invalid-route fallback;
 // an installed app must not reopen a remembered Study Day screen either.
 await fresh('#study-day');await wait(`!!document.querySelector('.course-picker .warning')`);
 assert.equal(await js(`!!document.querySelector('.course-selection')`),true);
 await leave();await js(`localStorage.setItem('spectra-last-view',JSON.stringify({route:'study-day',y:400}));true`);
 await navigate('');await wait(`!!document.querySelector('.course-picker')`);
 assert.equal(await hashNow(),'','Retired Study Day is no longer restorable');
 await fresh('#course/84102');await wait(`!!document.querySelector('.pwa-back')`);
 await js(`location.hash='course/84102/P7';true`);await wait(`document.querySelector('.theory')?.textContent.length>100`);
 await js(`document.querySelector('.pwa-back').click();true`);await wait(`location.hash==='#course/84102'`);
 await fresh('#course/84102/P7');await wait(`!!document.querySelector('.pwa-back')&&!!document.querySelector('.theory')`);await js(`document.querySelector('.pwa-back').click();true`);await wait(`location.hash==='#course/84102'`);
 await js(`location.hash='';true`);await wait(`localStorage.getItem('spectra-last-view')===null`);
 await fresh('');await wait(`!!document.querySelector('.header')`);assert.equal(await js(`location.hash.replace('#','')`),'','Leaving on the home page reopens on the home page');
 await standalone(false);
 offline=true;
 await call('Network.emulateNetworkConditions',{offline:true,latency:0,downloadThroughput:0,uploadThroughput:0});
 await navigate('#course/84102/P7');assert.ok(await js(`document.querySelector('.theory').textContent.length>100`));
 await navigate('#course/solid-state/quiz-2/solutions/19');
 // Do not use the same question in the old document as a reload marker.
 await reloadDocument(call,js);
 const quiz2Reveal='.sq2-question>button[aria-expanded="false"]:enabled';
 await wait(`document.querySelector('.sq2-question .exercise-index')?.textContent.endsWith('· 19') && !!document.querySelector(${JSON.stringify(quiz2Reveal)})`);
 assert.ok(await js(`!!navigator.serviceWorker.controller && !document.querySelector('#sq2-solution')`),'Offline reload starts with the answer hidden');
 await js(`document.querySelector(${JSON.stringify(quiz2Reveal)}).click();true`);
 await wait(`document.querySelector('#sq2-solution')?.textContent.includes('38.47')`);
 await shot('iphone-offline-solid-state-quiz2');
 await navigate('#references/periodic');await wait(`document.querySelectorAll('.pt-cell[aria-label]').length===118`);
 await navigate('#references/formulas');await wait(`!!document.querySelector('#ref-P9')`);
 assert.ok(await js(`!!document.querySelector('#ref-P17') && !document.querySelector('.formula-print-tool,.fp-paper,.fp-measure')`),'Offline references retain all topics without dynamic PDF generation');
 assert.equal(await js(`document.querySelectorAll('#ref-constants .ref-items>div').length`),14);
 await navigate('#references/inorganic-quiz2-sheet');await wait(`!!document.querySelector('.iq2-download')`);
 const diskPdf=await readFile(path.join(root,'formula-sheets','inorganic-quiz2.pdf'));
 const {createHash}=await import('node:crypto');
 const offlinePdf=await js(`return (async()=>{const res=await fetch(document.querySelector('.iq2-download').href),buffer=await res.arrayBuffer();return {ok:res.ok,hex:[...new Uint8Array(await crypto.subtle.digest('SHA-256',buffer))].map(b=>b.toString(16).padStart(2,'0')).join('')}})()`);
 assert.deepEqual(offlinePdf,{ok:true,hex:createHash('sha256').update(diskPdf).digest('hex')});
 await navigate('#references/formulas');await wait(`!!document.querySelector('#ref-P9')`);
 await js(`document.querySelectorAll('.ref-tabs button')[1].click()`);await wait(`!!document.querySelector('#ref-G16')`);
 assert.equal(await js(`localStorage.getItem('spectra-course-84102-progress-v1')`),progress);
 await openOffline();await shot('iphone-offline-status');await js(`document.querySelector('.ra-close').click();true`);
 const pwaOffer='.pwa-update-trigger',pwaDialog='.pwa-update-dialog[open]';
 const update=async()=>js(`(await navigator.serviceWorker.getRegistration()).update()`);
 const click=async sel=>js(`document.querySelector(${JSON.stringify(sel)}).click();true`);
 const key=async (key,code)=>{await call('Input.dispatchKeyEvent',{type:'rawKeyDown',key,code:key,windowsVirtualKeyCode:code});await call('Input.dispatchKeyEvent',{type:'keyUp',key,code:key,windowsVirtualKeyCode:code})};
 const settle=async()=>js(`await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))`);
 const resize=async(width,height)=>{await call('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:width<=520});await settle()};
 const geometry=()=>js(`(()=>{const top=s=>document.querySelector(s).getBoundingClientRect().top;const h=document.querySelector('.header').getBoundingClientRect();return [h.top,h.height,top('main'),top('.pwa-back')]})()`);
 const sizes=[[320,568],[351,780],[390,844],[520,844],[521,844],[620,844],[621,844],[700,860],[701,860],[1021,900],[1101,900],[1240,900],[1241,900],[1280,900]];
 const themes={classic:'rgb(17, 30, 43)',academic:'rgb(26, 34, 42)',scratchpad:'rgb(255, 253, 244)'};
 const selectTheme=async theme=>{await click('.avatar-trigger');await wait(`!!document.querySelector('.theme-setting select')`);await js(`const s=document.querySelector('.theme-setting select');s.value=${JSON.stringify(theme)};s.dispatchEvent(new Event('change',{bubbles:true}));true`);await wait(`document.documentElement.dataset.theme===${JSON.stringify(theme)}`);await key('Escape',27);await wait(`!document.querySelector('.theme-setting select')`);await settle()};
 offline=false;await call('Network.emulateNetworkConditions',{offline:false,latency:0,downloadThroughput:-1,uploadThroughput:-1});
 await standalone(true);await fresh('#/course/84102/P17');await wait(`!!document.querySelector('.pwa-back')&&!!document.querySelector('.topic-sidebar-trigger')`);
 const baseline=new Map();
 for(const theme of Object.keys(themes)){
  await selectTheme(theme);
  for(const [w,h] of sizes){await resize(w,h);baseline.set(theme+w,await geometry())}
 }
 assert.equal(await js(`!!document.querySelector('${pwaOffer}')`),false,'No notice when current');
 await selectTheme('classic');await resize(390,844);edition=2;
 const versionBeforeManual=await readVersion();const manualReloadMarker=await js(`performance.timeOrigin`);
 await clickRefresh();await wait(`!!document.querySelector('${pwaOffer}')&&document.querySelector('.avatar-refresh-status')?.textContent.startsWith('גרסה חדשה מוכנה')`);
 assert.equal(await js(`performance.timeOrigin`),manualReloadMarker,'Finding a new worker manually does not reload');
 assert.deepEqual(versionBeforeManual,firstVersion);await resize(390,844);await shot('classic-390-manual-check-ready');await closeAvatar();
 await call('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'reduce'}]});
 const ring=()=>js(`return (()=>{const ring=getComputedStyle(document.querySelector('${pwaOffer}'),'::after');return [ring.animationName,ring.opacity]})()`);
 assert.deepEqual(await ring(),['none','0.35'],'Reduced motion gets a steady outline');
 await shot('classic-390-update-steady-reduced-motion');
 await call('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'no-preference'}]});
 const pulseAt=ms=>js(`const pulse=document.getAnimations().find(a=>a.animationName==='pwa-update-pulse');pulse.pause();pulse.currentTime=${ms};true`);
 await wait(`document.getAnimations().some(a=>a.animationName==='pwa-update-pulse')`);
 await pulseAt(0);await settle();assert.deepEqual(await ring(),['pwa-update-pulse','0.35']);await shot('classic-390-update-pulse-rest');
 await pulseAt(1000);await settle();assert.deepEqual(await ring(),['pwa-update-pulse','0.95']);await shot('classic-390-update-pulse-peak');
 await js(`document.getAnimations().find(a=>a.animationName==='pwa-update-pulse').play();true`);
 assert.equal(await js(`document.querySelector('meta[name=test-edition]').content`),'1','Update cannot reload current study session');
 assert.deepEqual(await readVersion(),firstVersion,'An available update does not change the running version timestamp');await closeAvatar();
 const visibleControls=()=>js(`return (()=>{
  const h=document.querySelector('.header').getBoundingClientRect(), button=document.querySelector('${pwaOffer}'),r=button.getBoundingClientRect();
  const entries=[...document.querySelectorAll('.header button,.header .progress-state')].filter(e=>e.getClientRects().length).map(e=>({name:e.className,rect:e.getBoundingClientRect().toJSON()}));
  const overlaps=entries.filter(({name,rect:b})=>name!==button.className&&r.left<b.right-.5&&r.right>b.left+.5&&r.top<b.bottom-.5&&r.bottom>b.top+.5).map(e=>e.name);
  return {overlaps,over:entries.filter(({rect:b})=>b.left<-.5||b.right>innerWidth+.5||b.top<h.top-.5||b.bottom>h.bottom+.5).map(e=>e.name),controls:entries.map(e=>e.name),heightBox:h.toJSON(),clippedLabels:entries.filter(({name})=>name.includes('hd-more-btn')).map(({rect:b})=>document.querySelector('.hd-more-btn>span')?.getBoundingClientRect()).some(r=>r&&r.left<0),overflow:document.documentElement.scrollWidth>innerWidth,scrollWidth:document.documentElement.scrollWidth,rects:entries.map(({name,rect:{left,right,top,bottom}})=>[name,Math.round(left),Math.round(right),Math.round(top),Math.round(bottom)]),h:r.height,back:!!document.querySelector('.pwa-back')?.getClientRects().length};
 })()`);
 for(const [theme,surface] of Object.entries(themes)){
  await selectTheme(theme);
  for(const [w,h] of sizes){
   await resize(w,h);
   assert.deepEqual(await geometry(),baseline.get(theme+w),`${theme} ${w}: no header or content shift`);
   const fit=await visibleControls(), context=JSON.stringify({theme,w,...fit});
   assert.ok(!fit.overlaps.length&&!fit.over.length&&!fit.clippedLabels&&!fit.overflow&&fit.back&&fit.h>=44,context);
   for(const cls of ['topic-sidebar-trigger','search-trigger','pwa-update-trigger'])assert.ok(fit.controls.some(c=>String(c).split(' ').includes(cls)),context);
   if(w<=1240){
    assert.ok(fit.controls.some(c=>c.includes('hd-more-btn')),context);
    if(w===320||w===390||w===521){
     await click('.hd-more-btn');await wait(`!!document.querySelector('.hd-more-panel')`);
     const labels=await js(`[...document.querySelectorAll('.hd-more-item')].filter(e=>e.getClientRects().length).map(e=>e.innerText)`);
     for(const label of ['כל הקורסים','מקראות',...([320,521].includes(w)?['כלים']:[])])assert.ok(labels.includes(label),`${context}: missing ${label}`);
     await key('Escape',27);await wait(`!document.querySelector('.hd-more-panel')`);
    }
   }else assert.ok(fit.controls.some(c=>c.includes('hd-tools'))&&fit.controls.some(c=>c.includes('course-switch')),context);
   if(![320,390,1280].includes(w))continue;
   await shot(`${theme}-${w}-update-offer`);
   await click(pwaOffer);await wait(`!!document.querySelector('${pwaDialog}')`);
   const paint=await js(`return (()=>{const d=document.querySelector('${pwaDialog}'),b=d.getBoundingClientRect();return {visible:b.left>=0&&b.right<=innerWidth&&b.top>=0&&b.bottom<=innerHeight&&d.clientWidth>=d.scrollWidth,focused:document.activeElement.matches('.pwa-update-later'),background:getComputedStyle(d).backgroundColor}})()`);
   assert.deepEqual(paint,{visible:true,focused:true,background:surface},context);
   assert.equal(await js(`document.querySelector('#pwa-update-title').textContent`),'לעדכן את האפליקציה?');
   assert.match(await js(`document.querySelector('#pwa-update-detail').textContent`),/ההתקדמות שנשמרה תישאר.*טקסט שעדיין לא נשלח עלול להימחק/);
   assert.deepEqual(await js(`[...document.querySelectorAll('${pwaDialog} button')].map(b=>b.textContent)`),['לעדכן ולטעון מחדש','לא עכשיו']);
   await shot(`${theme}-${w}-update-confirm`);
   for(let i=0;i<4;i++){await key('Tab',9);assert.ok(await js(`document.activeElement===document.body||document.querySelector('${pwaDialog}').contains(document.activeElement)`),'Modal keeps keyboard focus out of the lesson')}
   await key('Escape',27);await wait(`!document.querySelector('${pwaDialog}')&&document.activeElement.matches('${pwaOffer}')`);
  }
 }
 await selectTheme('classic');await resize(390,844);
 await js(`window.scrollTo(0,600);window.pendingDraft='unsent study note';true`);await wait(`window.scrollY>=500`);await settle();
 const before=await js(`[location.hash,scrollY,performance.timeOrigin,window.pendingDraft]`);
 await click(pwaOffer);await wait(`!!document.querySelector('${pwaDialog}')`);await click('.pwa-update-later');
 await wait(`!document.querySelector('${pwaDialog}')&&document.activeElement.matches('${pwaOffer}')`);
 assert.deepEqual(await js(`[location.hash,scrollY,performance.timeOrigin,window.pendingDraft]`),before,'Deferral retains route, scroll and draft in the same document');
 // Suspend the real activation message to observe the applying UI before releasing it to the worker.
 const holdActivation=()=>js(`const proto=ServiceWorker.prototype,post=proto.postMessage;proto.postMessage=function(message){if(message.type!=='ACTIVATE_UPDATE')return post.call(this,message);window.releaseUpdate=()=>post.call(this,message);proto.postMessage=post};delete window.releaseUpdate;true`);
 await holdActivation();await click(pwaOffer);await click('.pwa-update-apply');
 await wait(`!!window.releaseUpdate&&document.querySelector('#pwa-update-title')?.textContent.startsWith('מעדכנים')`);
 assert.ok(await js(`!document.querySelector('${pwaDialog} button')`));await shot('classic-390-update-applying');
 assert.equal(await js(`document.querySelector('meta[name=test-edition]').content`),'1');
 await js(`window.releaseUpdate();true`).catch(()=>{});
 await wait(`document.querySelector('meta[name=test-edition]')?.content==='2'`);await wait(`!!document.querySelector('.header')`);
 assert.equal(await hashNow(),before[0],'Update reload retains the lesson route');
 assert.equal(await js(`localStorage.getItem('spectra-course-84102-progress-v1')`),progress,'Update must preserve progress');
 assert.equal(await js(`!!document.querySelector('${pwaOffer}')`),false,'Installed current edition no longer offers update');
 const secondVersion=await readVersion();
 assert.match(secondVersion.text,/עדכון אחרון במכשיר/);
 assert.ok(Date.parse(secondVersion.at)>Date.parse(firstVersion.at),'The new running edition records its local update time');
 await shot('classic-390-app-version-updated');await closeAvatar();
 await js(`caches.open('unrelated-test')`);edition=3;failInstall=true;
 await js(`const reg=await navigator.serviceWorker.getRegistration();reg.addEventListener('updatefound',()=>{window.failedWorker=reg.installing},{once:true});await reg.update();`);
 await wait(`window.failedWorker?.state==='redundant'`);
 assert.ok(!(await js(`await caches.keys()`)).some(k=>k.endsWith('-test3')),'Failed update must remove its partial cache');
 assert.ok((await js(`await caches.keys()`)).includes('unrelated-test'),'Do not touch unrelated caches');
 assert.equal(await js(`document.querySelector('meta[name=test-edition]').content`),'2');
 assert.equal(await js(`localStorage.getItem('spectra-course-84102-progress-v1')`),progress);
 assert.equal(await js(`!!document.querySelector('${pwaOffer}')`),false,'Failed install offers no update');
 // Keep a second, ordinary tab open across activation. Neither tab has authorized a late reload.
 const {targetId}=await call('Target.createTarget',{url:origin+'/chemistry/#/course/84102/P17',background:true});
 const peerInfo=(await (await fetch(`http://127.0.0.1:${new URL(endpoint).port}/json/list`)).json()).find(t=>t.id===targetId);
 peerSocket=new WebSocket(peerInfo.webSocketDebuggerUrl);await new Promise((resolve,reject)=>{peerSocket.addEventListener('open',resolve,{once:true});peerSocket.addEventListener('error',reject,{once:true})});
 let peerSeq=0;const peerPending=new Map();
 peerSocket.addEventListener('message',e=>{const m=JSON.parse(e.data);if(m.id){const result=peerPending.get(m.id);peerPending.delete(m.id);result?.(m)}});
 const peer=async expression=>{const n=++peerSeq;const r=await new Promise(resolve=>{peerPending.set(n,resolve);peerSocket.send(JSON.stringify({id:n,method:'Runtime.evaluate',params:{expression,returnByValue:true,awaitPromise:true}}))});assert.ok(!r.error&&!r.result.exceptionDetails,JSON.stringify(r.error||r.result.exceptionDetails));return r.result.result.value};
 for(let tries=0;tries<200&&!await peer(`!!navigator.serviceWorker.controller&&!!document.querySelector('.topic-sidebar-trigger')`);tries++)await new Promise(r=>setTimeout(r,50));
 assert.ok(await peer(`!!navigator.serviceWorker.controller&&!!document.querySelector('.topic-sidebar-trigger')`),'Second tab ready');
 await peer(`window.controllerBeforeUpdate=navigator.serviceWorker.controller;window.secondTabDraft='peer draft';true`);
 failInstall=false;edition=4;await update();await wait(`!!document.querySelector('${pwaOffer}')`);
 await selectTheme('scratchpad');
 const beforeTimeout=await js(`window.controllerBeforeUpdate=navigator.serviceWorker.controller;return [location.hash,performance.timeOrigin]`);
 await js(`const proto=ServiceWorker.prototype,post=proto.postMessage;proto.postMessage=function(message){proto.postMessage=post;throw new Error('Test message delivery failure')};true`);
 await click(pwaOffer);await click('.pwa-update-apply');
 await wait(`document.querySelector('#pwa-update-title')?.textContent==='העדכון לא הושלם'`);
 assert.ok(await js(`document.activeElement.matches('.pwa-update-later')`));
 await click('.pwa-update-later');await wait(`!document.querySelector('${pwaDialog}')&&document.activeElement.matches('${pwaOffer}')`);
 await holdActivation();await click(pwaOffer);await click('.pwa-update-apply');
 await wait(`!!window.releaseUpdate&&document.querySelector('#pwa-update-title')?.textContent.startsWith('מעדכנים')`);
 await wait(`document.querySelector('#pwa-update-title')?.textContent==='העדכון לא הושלם'`);await shot('scratchpad-390-update-retry');
 // The same accepted request reaches the worker after the timeout. It can activate but must not reload either tab.
 await js(`window.releaseUpdate();true`);
 await wait(`!!navigator.serviceWorker.controller&&navigator.serviceWorker.controller!==window.controllerBeforeUpdate`);
 assert.deepEqual(await js(`[location.hash,performance.timeOrigin]`),beforeTimeout,'Late activation must not reload the first tab');
 for(let tries=0;tries<200&&!await peer(`navigator.serviceWorker.controller!==window.controllerBeforeUpdate`);tries++)await new Promise(r=>setTimeout(r,50));
 assert.ok(await peer(`!!navigator.serviceWorker.controller&&navigator.serviceWorker.controller!==window.controllerBeforeUpdate`),'Second tab got the controller change');
 await new Promise(r=>setTimeout(r,250));
 assert.deepEqual(await js(`[location.hash,performance.timeOrigin]`),beforeTimeout,'No deferred automatic reload while the retry dialog is open');
 assert.equal(await peer(`document.querySelector('meta[name=test-edition]').content`),'2','Other tabs must not silently reload');
 assert.equal(await peer(`window.secondTabDraft`),'peer draft','Other tabs retain their working session');
 assert.deepEqual(await readVersion(),secondVersion,'Late worker activation without a reload does not change the running version time');await closeAvatar();
 await click('.pwa-update-apply');
 await wait(`document.querySelector('meta[name=test-edition]')?.content==='4'`);await wait(`!!document.querySelector('.header')`);
 assert.equal(await hashNow(),beforeTimeout[0]);assert.equal(await js(`localStorage.getItem('spectra-course-84102-progress-v1')`),progress);
 assert.equal(await peer(`window.secondTabDraft`),'peer draft','Explicit Retry reloads only the tab that asked');
 const fourthVersion=await readVersion();
 assert.ok(Date.parse(fourthVersion.at)>Date.parse(secondVersion.at),'Explicit retry loads and records the new version');
 await closeAvatar();await resize(320,568);assert.deepEqual(await readVersion(),fourthVersion);await shot('scratchpad-320-app-version-updated');await closeAvatar();
 await selectTheme('academic');assert.deepEqual(await readVersion(),fourthVersion);await shot('academic-320-app-version-updated');await closeAvatar();
 await call('Target.closeTarget',{targetId});
 await fresh(beforeTimeout[0]);assert.deepEqual(await readVersion(),fourthVersion,'Same-version reload retains the original timestamp');await closeAvatar();
 console.log('PWA PASSED: scoped complete precache, lazy bundles/images, first install readiness, offline reloads and both-course references and offline static Quiz 2 PDF, update waits for explicit approval, stable header and controls in all themes, deferral and focus, applying, delivery failure, timeout, late activation, explicit retry, cross-tab safety, progress unchanged, automatic check throttle, actual running version timestamp across reloads and offers. Requests:',requests);
}finally{peerSocket?.close();ws?.close();chrome.kill('SIGTERM');server.close();await rm(profile,{recursive:true,force:true,maxRetries:4,retryDelay:300})}
