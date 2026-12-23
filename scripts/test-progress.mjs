import {reloadDocument} from './browser-page.mjs';
import {createServer} from 'node:http';import {readFile,mkdtemp,mkdir,writeFile,rm} from 'node:fs/promises';import {tmpdir} from 'node:os';import path from 'node:path';import assert from 'node:assert/strict';import {launchChrome} from './launch-chrome.mjs';import catalogue from '#catalogue';
const root=process.cwd(),out=process.env.SCREENSHOTS||'.local-test/progress-screens';await mkdir(out,{recursive:true});
const server=createServer(async(req,res)=>{try{const name=decodeURIComponent(req.url.split('?')[0]).replace(/^\/chemistry\//,'')||'index.html';if(name.includes('..'))throw Error('path');const file=path.join(root,'dist-test',name);res.setHeader('Content-Type',({'.html':'text/html','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.png':'image/png'})[path.extname(file)]||'application/octet-stream');res.end(await readFile(file));}catch{res.statusCode=404;res.end('Not found')}});await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin=`http://127.0.0.1:${server.address().port}`,profile=await mkdtemp(path.join(tmpdir(),'chem-progress-'));
const {chrome,endpoint}=await launchChrome(profile);let ws;const errors=[];let checks=0;
try{
 const tabs=await(await fetch(`http://127.0.0.1:${new URL(endpoint).port}/json/list`)).json();ws=new WebSocket(tabs.find(t=>t.type==='page').webSocketDebuggerUrl);await new Promise(r=>ws.addEventListener('open',r,{once:true}));let id=0;const pending=new Map();
 ws.addEventListener('message',e=>{const m=JSON.parse(e.data);if(m.method==='Fetch.requestPaused'){const p=m.params;ws.send(JSON.stringify({id:++id,method:p.request.url.startsWith(origin+'/')?'Fetch.continueRequest':'Fetch.failRequest',params:p.request.url.startsWith(origin+'/')?{requestId:p.requestId}:{requestId:p.requestId,errorReason:'BlockedByClient'}}));}if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails);if(m.id){const [r,j]=pending.get(m.id)||[];pending.delete(m.id);m.error?j?.(Error(JSON.stringify(m.error))):r?.(m.result)}});
 const call=(method,params={})=>new Promise((r,j)=>{const n=++id;pending.set(n,[r,j]);ws.send(JSON.stringify({id:n,method,params}))});
 const js=async expression=>{const r=await call('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error(JSON.stringify(r.exceptionDetails));return r.result.value};
 const until=async(expression,label=expression)=>{for(let i=0;i<120;i++){if(await js(expression)){checks++;return;}await new Promise(r=>setTimeout(r,50));}throw Error('Timed out: '+label)};
 const reload=()=>reloadDocument(call,js);
 const ready=selector=>until(`!!document.querySelector(${JSON.stringify(selector)})&&[...document.querySelectorAll("main")].some(el=>el.offsetParent!==null&&el.getAttribute("role")!=="status")`),shot=async name=>{await js('new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))');const r=await call('Page.captureScreenshot',{format:'png',captureBeyondViewport:false});await writeFile(path.join(out,name+'.png'),Buffer.from(r.data,'base64'));};
 await call('Fetch.enable',{patterns:[{urlPattern:'*'}]});await call('Runtime.enable');await call('Page.enable');await call('Page.addScriptToEvaluateOnNewDocument',{source:"window.confirm=()=>true;if(navigator.serviceWorker)navigator.serviceWorker.register=()=>Promise.reject(Error('Hermetic progress test'))"});
 await call('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:false});await call('Page.navigate',{url:origin+'/chemistry/index.html#course/84102/P7'});await ready('.tabs');assert.equal(await js('typeof window.__progressTest'),'object','Stub build required');await js("window.__setStubUser('progress-a')");await until("document.querySelector('.avatar-trigger')?.getAttribute('aria-label').includes('progress-a')");await ready('.progress-state[data-state="saved"]');
 await js("localStorage.setItem('spectra-course-84102-progress-v1',JSON.stringify({P7:{complete:true,answers:{private:'unowned'}}}))");await reload();await ready('.progress-state[data-state="saved"]');await js('document.querySelectorAll(".tabs button")[2].click()');await ready('.question:not(:has(.feedback))');
 const quiz=catalogue.courses.find(c=>c.id==='84102').topics.find(t=>t.id==='P7').content.quiz;
 await js("window.__progressTest.fail('unavailable')");await js(`document.querySelectorAll('.choices button')[${quiz[0].correct}].click()`);await js("document.querySelector('.check-answer').click()");await ready('.feedback.correct');await ready('.progress-state[data-state="device"]');await js('scrollTo(0,0)');await shot('offline-390');
 await reload();await ready('.progress-state[data-state="device"]');await js('document.querySelectorAll(".tabs button")[2].click()');await ready('.question');await js("document.querySelectorAll('.question-steps button')[0].click()");await ready('.feedback.correct');assert.ok(await js("localStorage.getItem('spectra-course-84102-progress-v1').includes('unowned')"));
 await js("window.__progressTest.fail(null);document.querySelector('.progress-notice>.quiet').click()");await ready('.progress-state[data-state="saved"]');assert.equal(await js("Object.keys(window.__progressTest.cloud()).filter(k=>k.includes('studyProgress')).length"),1);
 // A new local installation reads the same acknowledged account result.
 await js("Object.keys(localStorage).filter(k=>k.startsWith('spectra-account-progress-v1:progress-a:')).forEach(k=>localStorage.removeItem(k))");await reload();await ready('.progress-state[data-state="saved"]');await js('document.querySelectorAll(".tabs button")[2].click()');await ready('.question');await js("document.querySelectorAll('.question-steps button')[0].click()");await ready('.feedback.correct');
 // Same-question conflicts deliberately use last server write, without a chooser.
 await js("document.querySelectorAll('.question-steps button')[1].click();window.__progressTest.fail('unavailable')");await ready('.choices');await js(`document.querySelectorAll('.choices button')[${quiz[1].correct}].click()`);await js("document.querySelector('.check-answer').click()");await ready('.progress-state[data-state="device"]');
 await js(`(()=>{const p='users/progress-a/studyProgress/84102~P7',d=window.__progressTest.cloud()[p];d.answers['2']={correct:false,kind:'mcq',at:'2026-11-22T16:00:00.000Z'};window.__progressTest.seed(p,d);window.__progressTest.fail(null);document.querySelector('.progress-notice>.quiet').click()})()`);await ready('.progress-state[data-state="saved"]');assert.equal(await js("window.__progressTest.cloud()['users/progress-a/studyProgress/84102~P7'].answers['2'].correct"),true);assert.equal(await js("!!document.querySelector('.progress-conflict')"),false);
 for(const width of [320,390,1280]){await call('Emulation.setDeviceMetricsOverride',{width,height:900,deviceScaleFactor:1,mobile:false});await js('scrollTo(0,0)');assert.ok(await js('document.documentElement.scrollWidth<=innerWidth+1'));await shot('saved-'+width);}
 // A delayed A transaction cannot become a B write or flash A state in B.
 await js("window.__progressTest.delay(250);document.querySelectorAll('.question-steps button')[2].click()");await ready('.choices');await js(`document.querySelectorAll('.choices button')[${quiz[2].correct}].click()`);await js("document.querySelector('.check-answer').click();window.__setStubUser('progress-b')");await until("document.querySelector('.avatar-trigger')?.getAttribute('aria-label').includes('progress-b')");await js('document.querySelectorAll(".tabs button")[2].click()');await ready('.question:not(:has(.feedback))');assert.equal(await js("Object.keys(window.__progressTest.cloud()).some(k=>k.startsWith('users/progress-b/studyProgress/'))"),false);
 await js("window.__progressTest.delay(0);window.__setStubUser('progress-a')");await ready('.progress-state[data-state="saved"]');await js('document.querySelectorAll(".tabs button")[2].click()');await ready('.question');await js("document.querySelectorAll('.question-steps button')[0].click()");await ready('.feedback.correct');
 // Full local-storage failure is visible, not reported as durable offline saving.
 await js("document.querySelectorAll('.question-steps button')[3].click();window.__progressTest.fail('unavailable');window.__oldSetItem=Storage.prototype.setItem;Storage.prototype.setItem=function(k,v){if(k.startsWith('spectra-account-progress-v1:'))throw Error('quota');return window.__oldSetItem.call(this,k,v)}");await ready('.self-grade,textarea');await js("[...document.querySelectorAll('.question button')].find(b=>b.textContent.includes('השוואה לפתרון')).click()");await ready('.self-grade');await js("document.querySelector('.self-grade .primary').click()");await ready('.progress-notice [role="alert"]');await js('scrollTo(0,0)');await call('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:false});await shot('storage-failure-390');
 await js("Storage.prototype.setItem=window.__oldSetItem;window.__progressTest.fail(null);document.querySelector('.progress-notice>.quiet').click()");await ready('.progress-state[data-state="saved"]');
 // Reset acknowledges physical removal, leaves reset fences, and keeps legacy keys.
 await js("document.querySelector('.avatar-trigger').click()");await ready('.avatar-reset');for(const width of [390,1280]){await call('Emulation.setDeviceMetricsOverride',{width,height:900,deviceScaleFactor:1,mobile:false});await shot('account-menu-'+width);}
 await js("document.querySelector('.avatar-reset').click()");await ready('.reset-confirm');await shot('reset-review-1280');await call('Emulation.setDeviceMetricsOverride',{width:390,height:900,deviceScaleFactor:1,mobile:false});await shot('reset-review-390');await js("document.querySelector('.reset-destructive').click()");await until("!document.querySelector('.reset-confirm')");await ready('.progress-state[data-state="saved"]');assert.equal(await js("Object.keys(window.__progressTest.cloud()).filter(k=>k.startsWith('users/progress-a/studyProgress/')).length"),0);assert.ok(await js("localStorage.getItem('spectra-course-84102-progress-v1').includes('unowned')"));
 // Exercise the real inline notice on the route in the report, without waiting on a live account.
 await js("location.hash='course/84102/P15'");await ready('.topic-page .tabs');
 const themePaint={classic:'rgb(17, 29, 44)',academic:'rgb(26, 34, 42)',scratchpad:'rgb(255, 253, 244)'};
 const noticePaint=()=>js(`(()=>{
  const box=document.querySelector('.progress-notice'),label=box.querySelector('strong'),button=box.querySelector('button'),p=getComputedStyle(box),b=getComputedStyle(button),r=box.getBoundingClientRect();
  const raw=c=>c.match(/[\\d.]+/g).slice(0,3).map(Number),l=c=>raw(c).map(x=>x/255).map(x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4).reduce((v,x,i)=>v+x*[.2126,.7152,.0722][i],0);
  const ratio=(a,b)=>{const n=l(a),m=l(b);return (Math.max(n,m)+.05)/(Math.min(n,m)+.05)};
  return {background:p.backgroundColor,label:getComputedStyle(label).color,action:b.color,text:ratio(getComputedStyle(label).color,p.backgroundColor),
   button:ratio(b.color,p.backgroundColor),edge:ratio(p.borderTopColor,p.backgroundColor),focus:b.outlineStyle==='solid'?ratio(b.outlineColor,p.backgroundColor):0,
   fits:r.left>=0&&r.right<=innerWidth+.5&&r.top>=document.querySelector('.header').getBoundingClientRect().bottom-.5&&document.documentElement.scrollWidth<=innerWidth+.5,
   target:button.getBoundingClientRect().height,route:location.hash,sync:label.textContent};
 })()`);
 const key=async (key,code)=>{const spec={key,code:key===' '?'Space':key,windowsVirtualKeyCode:code};await call('Input.dispatchKeyEvent',{type:'keyDown',...spec,...(key===' '?{text:' '}: {})});await call('Input.dispatchKeyEvent',{type:'keyUp',...spec})};
 for(const [theme,expected] of Object.entries(themePaint)){
  await js(`localStorage.setItem('chemistry-theme-v1',${JSON.stringify(theme)})`);await reload();await ready('.progress-state[data-state="saved"]');
  await js("window.__progressTest.delay(4500);window.dispatchEvent(new Event('focus'))");
  await until(`document.querySelector('.progress-notice [role="status"]')?.textContent==='מסנכרנים'`);
  for(const [width,height] of [[320,568],[390,844],[1329,755]]){
   await call('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:false});await js('new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))');
   const p=await noticePaint(),context=JSON.stringify({theme,width,...p});
   assert.equal(p.background,expected,context);assert.equal(p.sync,'מסנכרנים',context);assert.equal(p.route,'#course/84102/P15',context);
   assert.ok(p.text>=4.5&&p.button>=4.5&&p.fits&&p.target>=44,context);
   if(theme==='classic')assert.deepEqual([p.label,p.action],['rgb(232, 237, 246)','rgb(176, 189, 204)']);
   else assert.ok(p.edge>=3,context);
   await shot(`${theme}-P15-sync-${width}`);console.log('Progress theme',context);
  }
  await ready('.progress-state[data-state="saved"]');assert.equal(await js("!!document.querySelector('.progress-notice')"),false);
  await js("window.__progressTest.delay(0);window.__progressTest.fail('permission-denied');window.dispatchEvent(new Event('focus'))");
  await ready('.progress-state[data-state="attention"]');
  assert.match(await js("document.querySelector('.progress-notice').innerText"),/אין כרגע הרשאה לשמירה בחשבון/);
  const alert=await noticePaint();assert.equal(alert.background,expected);assert.ok(alert.text>=4.5&&alert.button>=4.5&&alert.fits);
  await key('Tab',9);await js("document.querySelector('.progress-notice>.quiet').focus({preventScroll:true})");
  assert.ok(await js("document.activeElement.matches('.progress-notice>.quiet:focus-visible')"));
  if(theme!=='classic')assert.ok((await noticePaint()).focus>=3);
  await shot(`${theme}-P15-attention-1329`);
  await js("window.__progressTest.fail(null)");await key(' ',32);await ready('.progress-state[data-state="saved"]');
  assert.equal(await js("!!document.querySelector('.progress-notice')"),false,'Keyboard retry clears notice on save');
 }
 assert.deepEqual(errors,[]);console.log(JSON.stringify({checks,network:'loopback-only; Firebase fully stubbed',screenshots:out,journeys:['offline reload/recovery','fresh local cache reads acknowledged account data','same-answer last-write-wins','A/B switch with delayed transaction','storage failure and recovery','verified reset, legacy untouched','P15 notices and keyboard retry across three themes and widths']}));
}finally{ws?.close();chrome.kill('SIGTERM');server.close();await rm(profile,{recursive:true,force:true,maxRetries:4,retryDelay:300});}
