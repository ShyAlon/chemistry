import {spawn} from 'node:child_process';
import {launchChrome} from './launch-chrome.mjs';
import {reloadDocument} from './browser-page.mjs';
import {createServer} from 'node:http';
import {readFile,mkdtemp,rm,writeFile,mkdir} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import assert from 'node:assert/strict';
let edition=1,offline=false,requests=0,failInstall=false;
const root=path.resolve(process.env.DIST_DIR||'dist'),out=process.env.PWA_SCREENSHOTS;
if(out)await mkdir(out,{recursive:true});
const server=createServer(async(req,res)=>{
 requests++;
 if(offline){res.statusCode=503;return res.end('Offline test')}
 try{
  let file=decodeURIComponent(req.url.split('?')[0]).replace(/^\/chemistry\//,'')||'index.html';
  if(failInstall&&file.startsWith('orbitals/')&&file.endsWith('.png')){res.statusCode=503;return res.end('Interrupted update')}
  let body=await readFile(path.join(root,file));
  if(file==='sw.js')body=Buffer.from(body.toString().replace(/const VERSION=(.+);/,`const VERSION=$1+'-test${edition}';`));
  if(file==='index.html')body=Buffer.from(body.toString().replace('</head>',`<meta name="test-edition" content="${edition}"/></head>`));
  res.setHeader('Cache-Control','no-store');
  res.setHeader('Content-Type',({'.html':'text/html','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.png':'image/png','.webmanifest':'application/manifest+json'})[path.extname(file)]||'application/octet-stream');res.end(body);
 }catch{res.statusCode=404;res.end('Not found')}
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin=`http://127.0.0.1:${server.address().port}`;
const profile=await mkdtemp(path.join(tmpdir(),'chem-pwa-'));
const {chrome,endpoint}=await launchChrome(profile);
let ws,id=0;const pending=new Map();
try{
 const tabs=await(await fetch(`http://127.0.0.1:${new URL(endpoint).port}/json/list`)).json();
 ws=new WebSocket(tabs.find(t=>t.type==='page').webSocketDebuggerUrl);await new Promise(r=>ws.addEventListener('open',r,{once:true}));
 ws.addEventListener('message',e=>{const m=JSON.parse(e.data);if(m.method==='Runtime.consoleAPICalled'&&m.params.type==='error')console.error('Browser error:',m.params.args.map(a=>a.description||a.value).join(' '));if(m.id){const [resolve,reject]=pending.get(m.id)||[];pending.delete(m.id);m.error?reject?.(Error(JSON.stringify(m.error))):resolve?.(m.result)}});
 const call=(method,params={})=>new Promise((resolve,reject)=>{const n=++id;pending.set(n,[resolve,reject]);ws.send(JSON.stringify({id:n,method,params}))});
 const js=async expression=>{if(!expression.includes(';'))expression='return ('+expression+')';const r=await call('Runtime.evaluate',{expression:'(async()=>{'+expression+'})()',returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error(JSON.stringify(r.exceptionDetails));return r.result.value};
 const wait=async condition=>{for(let i=0;i<200;i++){if(await js(condition))return;await new Promise(r=>setTimeout(r,50))}throw Error('Not ready: '+condition+' '+await js('JSON.stringify({url:location.href,text:document.body.innerText.slice(0,1000),cells:document.querySelectorAll(".pt-cell").length})'))};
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
 await js(`document.querySelector('.formula-print-tool details').open=true;document.querySelector('.formula-print-tool details .primary').click()`);await wait(`document.querySelectorAll('.fp-paper').length===2`);
 assert.equal(await js(`document.querySelector('.fp-toolbar .primary').disabled`),false);
 assert.equal(await js(`document.querySelectorAll('.fp-paper .fp-row').length`),98,'The offline print preview must include every compact row and constant');
 assert.ok(await js(`Array.from(document.querySelectorAll('.fp-paper h2')).some(h=>h.textContent.startsWith('P17 '))`),'P17 must be included in the default print selection');
 await js(`document.querySelectorAll('.ref-tabs button')[1].click()`);await wait(`!!document.querySelector('#ref-G16')`);
 assert.equal(await js(`localStorage.getItem('spectra-course-84102-progress-v1')`),progress);
 await openOffline();await shot('iphone-offline-status');await js(`document.querySelector('.ra-close').click();true`);
 offline=false;edition=2;await call('Network.emulateNetworkConditions',{offline:false,latency:0,downloadThroughput:-1,uploadThroughput:-1});
 await js(`(await navigator.serviceWorker.getRegistration()).update()`);await wait(`!!document.querySelector('.pwa-update')`);
 assert.equal(await js(`document.querySelector('meta[name=test-edition]').content`),'1','Update cannot reload current study session');
 await js(`window.scrollTo(0,0);true`);await shot('iphone-update-offer');
 ws.addEventListener('message',e=>{if(JSON.parse(e.data).method==='Page.javascriptDialogOpening')call('Page.handleJavaScriptDialog',{accept:true})});
 await js(`document.querySelector('.pwa-update button').click();true`).catch(()=>{});
 await wait(`document.querySelector('meta[name=test-edition]')?.content==='2'`);await wait(`!!document.querySelector('.header')`);
 assert.equal(await js(`localStorage.getItem('spectra-course-84102-progress-v1')`),progress,'Update must preserve progress');
 await js(`caches.open('unrelated-test')`);edition=3;failInstall=true;
 await js(`const reg=await navigator.serviceWorker.getRegistration();reg.addEventListener('updatefound',()=>{window.failedWorker=reg.installing},{once:true});await reg.update();`);
 await wait(`window.failedWorker?.state==='redundant'`);
 assert.ok(!(await js(`await caches.keys()`)).some(k=>k.endsWith('-test3')),'Failed update must remove its partial cache');
 assert.ok((await js(`await caches.keys()`)).includes('unrelated-test'),'Do not touch unrelated caches');
 assert.equal(await js(`document.querySelector('meta[name=test-edition]').content`),'2');
 assert.equal(await js(`localStorage.getItem('spectra-course-84102-progress-v1')`),progress);
 console.log('PWA PASSED: scoped complete precache, lazy bundles/images, first install readiness, offline reloads and both-course references/printing, update waits for explicit approval, activated new edition, progress unchanged. Requests:',requests);
}finally{ws?.close();chrome.kill('SIGTERM');server.close();await rm(profile,{recursive:true,force:true,maxRetries:4,retryDelay:300})}
