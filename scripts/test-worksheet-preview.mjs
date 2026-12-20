import {launchChrome} from './launch-chrome.mjs';
import {reloadDocument} from './browser-page.mjs';
import {createServer} from 'node:http';
import {readFile,readdir,mkdtemp,rm,writeFile,mkdir} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import assert from 'node:assert/strict';
import {demoDraft,demoPdfBytes} from '../src/homework/worksheet-preview.js';
const root=path.resolve(process.env.DIST_DIR||'dist'),out=process.env.WORKSHEET_SCREENSHOTS;
if(out)await mkdir(out,{recursive:true});
const types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.png':'image/png','.webmanifest':'application/manifest+json'};
const server=createServer(async(req,res)=>{try{const file=decodeURIComponent(req.url.split('?')[0]).replace(/^\/chemistry\//,'')||'index.html';const local=path.resolve(root,file);if(!local.startsWith(root+path.sep))throw Error('route');const body=await readFile(local);res.setHeader('Cache-Control','no-store');res.setHeader('Content-Type',types[path.extname(file)]||'application/octet-stream');res.end(body)}catch{res.statusCode=404;res.end('Not found')}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin=`http://127.0.0.1:${server.address().port}`;
const profile=await mkdtemp(path.join(tmpdir(),'chem-cx-'));
const {chrome,endpoint}=await launchChrome(profile);
let ws,id=0;const pending=new Map();
try{
 const tabs=await(await fetch(`http://127.0.0.1:${new URL(endpoint).port}/json/list`)).json();
 ws=new WebSocket(tabs.find(t=>t.type==='page').webSocketDebuggerUrl);await new Promise(r=>ws.addEventListener('open',r,{once:true}));
 ws.addEventListener('message',e=>{const m=JSON.parse(e.data);if(m.id){const [resolve,reject]=pending.get(m.id)||[];pending.delete(m.id);m.error?reject?.(Error(JSON.stringify(m.error))):resolve?.(m.result)}});
 const call=(method,params={})=>new Promise((resolve,reject)=>{const n=++id;pending.set(n,[resolve,reject]);ws.send(JSON.stringify({id:n,method,params}))});
 const js=async expression=>{if(!expression.includes(';'))expression='return ('+expression+')';const r=await call('Runtime.evaluate',{expression:'(async()=>{'+expression+'})()',returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error(JSON.stringify(r.exceptionDetails));return r.result.value};
 const wait=async condition=>{for(let i=0;i<200;i++){if(await js(condition))return;await new Promise(r=>setTimeout(r,50))}throw Error('Not ready: '+condition+' '+await js('location.href+" "+document.body.innerText.slice(0,300)'))};
 const navigate=async hash=>{await call('Page.navigate',{url:origin+'/chemistry/'+hash});await wait(`document.readyState==='complete'&&!!document.querySelector('.header')&&document.querySelector('.app')?.dataset.route===decodeURIComponent(location.hash.slice(1))&&[...document.querySelectorAll('main')].some(el=>el.offsetParent!==null&&el.getAttribute('role')!=='status')`)};
 const shot=async name=>{if(out)await writeFile(path.join(out,name+'.png'),Buffer.from((await call('Page.captureScreenshot',{format:'png'})).data,'base64'))};
 const production=path.resolve(process.env.WORKSHEET_PRODUCTION_DIST||'dist');
 for(const f of await readdir(path.join(production,'assets'))){
  if(!/\.(?:css|js)$/.test(f))continue;
  assert.doesNotMatch(f,/WorksheetPreview/i);
  assert.doesNotMatch(await readFile(path.join(production,'assets',f),'utf8'),/spectra-demo-worksheet-v[12]|Synthetic demo: 3 \+ 2|ws-demo-save|ws-review-public/);
 }
 await call('Runtime.enable');await call('Page.enable');await call('Network.enable');
 const outgoing=[];ws.addEventListener('message',e=>{const m=JSON.parse(e.data);if(m.method==='Network.requestWillBeSent'&&/^https?:/.test(m.params.request.url)&&!m.params.request.url.startsWith(origin+'/'))outgoing.push(m.params.request.url);});
 await call('Fetch.enable',{patterns:[{urlPattern:'*',requestStage:'Request'}]});
 ws.addEventListener('message',e=>{const m=JSON.parse(e.data);if(m.method==='Fetch.requestPaused'){const {requestId,request}=m.params;void (request.url.startsWith(origin+'/')?call('Fetch.continueRequest',{requestId}):call('Fetch.failRequest',{requestId,errorReason:'BlockedByClient'}));}});
 const route='#course/general-chemistry-2/homework';
 await call('Page.addScriptToEvaluateOnNewDocument',{source:`navigator.serviceWorker.register=()=>Promise.reject(new Error('worker tested separately'));${process.env.WORKSHEET_EXPECT_DISABLED==='1'?"sessionStorage.setItem('stub-progress-cloud',JSON.stringify([['users/stub-learner/homeworkAccess/import',{schema:1,mode:'import'}]]));":''}`});
 const size=(width,height=900)=>call('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:false});
 const click=selector=>js(`const e=document.querySelector(${JSON.stringify(selector)});if(!e)throw Error('control missing');e.click();return true;`);
 const phase=p=>wait(`document.querySelector('.ws-demo [data-phase]')?.dataset.phase===${JSON.stringify(p)}`);
 const select=v=>js(`const e=document.querySelector('.ws-scenario select');e.value=${JSON.stringify(v)};e.dispatchEvent(new Event('change',{bubbles:true}));return true;`);
 const sample=()=>click('.ws-sample');
 const noWrite=async()=>assert.ok(await js("Object.keys(window.__progressTest.cloud()).every(k=>k.endsWith('/homeworkAccess/import'))"));
 const file=path.join(profile,'synthetic.pdf'),wrong=path.join(profile,'unaccepted.pdf');await writeFile(file,demoPdfBytes());await writeFile(wrong,'not the synthetic fixture');
 const pick=async selected=>{const {root}=await call('DOM.getDocument');const {nodeId}=await call('DOM.querySelector',{nodeId:root.nodeId,selector:'.ws-picker input'});assert.ok(nodeId);await call('DOM.setFileInputFiles',{nodeId,files:[selected]});};
 const painted=()=>js('return new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve(true))));');
 const scroll=async selector=>{await js(`document.querySelector(${JSON.stringify(selector)}).scrollIntoView({block:'center',behavior:'instant'});return true;`);await painted();};
 const pressSpace=async()=>{await call('Input.dispatchKeyEvent',{type:'keyDown',key:' ',code:'Space',windowsVirtualKeyCode:32,nativeVirtualKeyCode:32,text:' '});await call('Input.dispatchKeyEvent',{type:'keyUp',key:' ',code:'Space',windowsVirtualKeyCode:32,nativeVirtualKeyCode:32});};
 // Compare with the unchanged older JSON picker, including its pre-existing mobile overflow.
 const measure=()=>js(`const demo=document.querySelector('.ws-demo'),now=document.documentElement.scrollWidth,x=scrollX,y=scrollY;
  demo.hidden=true;demo.style.display='none';const baseline=document.documentElement.scrollWidth;demo.hidden=false;demo.style.display='';window.scrollTo({left:x,top:y,behavior:'instant'});
  return {viewport:innerWidth,now,baseline,fit:now<=baseline+1&&[...document.querySelectorAll('.ws-demo, .ws-demo *')].every(e=>{const r=e.getBoundingClientRect();return !r.width||r.left>=-1&&r.right<=innerWidth+1;})};`);
 const fit=async()=> (await measure()).fit;
 await size(390);await navigate(route);
 if(process.env.WORKSHEET_EXPECT_DISABLED==='1'){
  await wait('!!document.querySelector(".hw-import")');assert.equal(await js('!!document.querySelector(".ws-demo")'),false);await noWrite();console.log('WORKSHEET OFF PASSED: existing importer visible; worksheet demo absent.');
 }else{
  await wait('!!document.querySelector(".ws-start")&&!!document.querySelector(".hw-import")');await click('.ws-start');await phase('idle');
  assert.equal(await js("document.querySelectorAll('.ws-trail time').length"),0);await pick(wrong);await wait('!!document.querySelector(".ws-demo [role=alert]")');await phase('idle');await noWrite();
  await select('disconnected');await pick(file);await phase('offer');await size(320);await scroll('.ws-generate');
  assert.ok(await fit());assert.ok(await js('document.querySelector(".ws-generate").getAttribute("aria-disabled")==="true" && document.querySelector("[role=tooltip]").innerText.includes("Mac")'));
  await js("document.querySelector('.ws-generate').focus();return true;");await pressSpace();await phase('offer');
  await call('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:1});
  const {x,y}=await js("const r=document.querySelector('.ws-generate').getBoundingClientRect();return {x:Math.round(r.x+r.width/2),y:Math.round(r.y+r.height/2)};");
  await call('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});await call('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await phase('offer');
  await call('Emulation.setTouchEmulationEnabled',{enabled:false});await shot('worksheet-disconnected-320');await noWrite();
  for(const v of ['credits-before','credit-unknown']){await select(v);await sample();await phase(v);assert.equal(await js('!!document.querySelector(".ws-generate")'),false);assert.equal(await js('document.querySelector("[data-stage=done]").dataset.status'), 'pending');}
  for(const v of ['credits-during','validation-failure']){await select(v);await sample();await phase('offer');if(v==='credits-during'){await js("document.querySelector('.ws-generate').focus();return true;");await pressSpace();}else await click('.ws-generate');await phase(v);assert.equal(await js('!!document.querySelector(".ws-result")'),false);assert.equal(await js('document.querySelector("[data-stage=done]").dataset.status'), 'pending');}
  await select('reuse');await sample();await phase('done');assert.ok(await js('document.querySelector(".ws-reused").innerText.includes("0")'));await size(390);await scroll('.ws-trail');assert.ok(await fit());await shot('worksheet-reused-390');
  const before=await js("[...document.querySelectorAll('.ws-trail time')].map(e=>e.dateTime)");assert.equal(before.length,7);assert.deepEqual(before,[...before].sort());
  await reloadDocument(call,js);await phase('done');assert.deepEqual(await js("[...document.querySelectorAll('.ws-trail time')].map(e=>e.dateTime)"),before);
  assert.ok(await js("!document.querySelector('.ws-demo-withdraw')&&document.querySelector('.ws-review-public').textContent.includes('לא יוצרות שיתוף חדש')"));
  await js("document.querySelector('.ws-demo-review').focus();return true;");await pressSpace();await wait('!!document.querySelector("[data-review-event=review-demo]")');
  assert.equal(await js('!!document.querySelector(".ws-demo-withdraw")'),false);await noWrite();
  await select('private-only');await sample();await phase('offer');await click('.ws-generate');await phase('done');
  assert.ok(await js("!document.querySelector('.ws-review-public')&&document.querySelector('.ws-review-private [data-ws-field=answer]').textContent.includes('חמישה')"));
  await click('.ws-demo-review');assert.equal(await js('!!document.querySelector(".ws-demo-withdraw")'),false);
  await size(390);assert.ok(await fit());await scroll('.ws-review-private');await shot('worksheet-private-only-390');
  await select('connected');await sample();await phase('offer');await click('.ws-generate');await phase('done');
  const draft=demoDraft('connected'),value=await js(`const p=document.querySelector('.ws-review-public');return [...p.querySelectorAll('[data-ws-field]')].map(e=>[e.dataset.wsField,e.textContent]);`);
  const solution=draft.projection;assert.deepEqual(value,[['label',solution.steps[0].label],['text',solution.steps[0].text],['math',solution.steps[0].math],['answer',solution.answer],['check',solution.check]]);
  assert.ok(await js("!document.querySelector('.ws-review-public').textContent.includes(document.querySelector('.ws-review-question p').textContent)&&document.querySelector('.ws-review-public bdi[dir=ltr]').textContent==='3 + 2 = 5'"));
  assert.ok(await js('document.querySelector(".ws-demo-save").disabled&&!document.querySelector(".ws-demo-withdraw")'));
  const previewTop=async()=>{await js("window.scrollTo({top:scrollY+document.querySelector('.ws-review-header').getBoundingClientRect().top-120,behavior:'instant'});return true;");await painted();
   assert.ok(await js("document.querySelector('.ws-review-header').getBoundingClientRect().top>=95&&document.querySelector('.ws-review-header').getBoundingClientRect().top<170"));};
  await size(320);const mobile=await measure();assert.ok(mobile.fit);await previewTop();await shot('worksheet-share-review-320');
  await size(1280);assert.ok(await fit());await previewTop();await shot('worksheet-share-review-1280');
  await js("document.querySelector('.ws-jump-review').focus();return true;");await pressSpace();
  assert.ok(await js("document.activeElement===document.querySelector('.ws-review-header h3')"));
  await size(390);await scroll('.ws-demo-review');await js("document.querySelector('.ws-demo-review').focus();return true;");await painted();await shot('worksheet-share-actions-390');
  await pressSpace();await wait('!!document.querySelector("[data-review-event=review-demo]")');await phase('done');
  assert.ok(await js('!document.querySelector(".ws-demo-save").disabled&&!document.querySelector("[data-review-event=save-demo]")&&document.activeElement===document.querySelector(".ws-demo-review")'));
  const tab=async()=>{await call('Input.dispatchKeyEvent',{type:'keyDown',key:'Tab',code:'Tab',windowsVirtualKeyCode:9});await call('Input.dispatchKeyEvent',{type:'keyUp',key:'Tab',code:'Tab',windowsVirtualKeyCode:9});};
  await tab();assert.ok(await js('document.activeElement===document.querySelector(".ws-demo-save")'));await pressSpace();await phase('saved');
  await tab();assert.ok(await js('document.activeElement===document.querySelector(".ws-demo-withdraw")'));await pressSpace();
  await wait('!!document.querySelector("[data-review-event=withdraw-demo]")');await phase('saved');
  await pressSpace();assert.equal(await js('document.querySelectorAll("[data-review-event=withdraw-demo]").length'),1);
  assert.ok(await js('document.querySelector(".ws-review-status").textContent.includes("עותקים שכבר התקבלו")&&document.querySelector(".ws-saved").textContent.includes("פרטית")'));
  const decisions=await js("[...document.querySelectorAll('.ws-review-log li')].map(e=>[e.dataset.reviewEvent,e.querySelector('time').dateTime])");
  assert.deepEqual(decisions.map(x=>x[0]),['review-demo','save-demo','withdraw-demo']);assert.deepEqual(decisions.map(x=>x[1]),decisions.map(x=>x[1]).sort());
  const aftermath=await measure();assert.ok(aftermath.fit);await scroll('.ws-review-actions');await shot('worksheet-shared-withdrawn-390');await noWrite();
  console.log('WORKSHEET VIEWPORTS:',JSON.stringify([mobile,aftermath]));
  await reloadDocument(call,js);await phase('saved');assert.deepEqual(await js("[...document.querySelectorAll('.ws-review-log li')].map(e=>[e.dataset.reviewEvent,e.querySelector('time').dateTime])"),decisions);
  await js("window.__progressTest.seed('users/worksheet-other/homeworkAccess/import',{schema:1,mode:'import'});window.__setStubUser('worksheet-other');return true;");await wait('!!document.querySelector(".ws-start")');assert.equal(await js('!!document.querySelector(".ws-result")'),false);
  await js("window.__setStubUser('stub-learner');return true;");await phase('saved');await noWrite();
  // A touch user can review and withdraw without implying a private save.
  await select('connected');await sample();await phase('offer');await click('.ws-generate');await phase('done');
  await call('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:1});
  const tapReview=async selector=>{
   await scroll(selector);
   const hit=await js(`const e=document.querySelector(${JSON.stringify(selector)}),r=e.getBoundingClientRect(),x=Math.round(r.left+r.width/2),y=Math.round(r.top+r.height/2);return {x,y,safe:e.contains(document.elementFromPoint(x,y))};`);
   assert.ok(hit.safe,selector);await call('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:hit.x,y:hit.y}]});
   await call('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  };
  await tapReview('.ws-demo-review');await wait('!!document.querySelector("[data-review-event=review-demo]")');
  await tapReview('.ws-demo-withdraw');await wait('!!document.querySelector("[data-review-event=withdraw-demo]")');
  assert.equal(await js('!!document.querySelector("[data-review-event=save-demo]")'),false);await noWrite();
  await call('Emulation.setTouchEmulationEnabled',{enabled:false});
  assert.deepEqual(outgoing,[]);
  console.log('WORKSHEET PREVIEW PASSED: synthetic-only picker, disabled keyboard/touch, honest credit states, revision and exact sharing projection, private/reused modes, keyboard review/save/withdrawal and touch review/withdrawal, timestamps/reload/account-scope, widths 320/390/1280, no Firebase or provider calls, production dead code absent.');
 }
}finally{ws?.close();chrome.kill();server.close();await rm(profile,{recursive:true,force:true,maxRetries:4,retryDelay:200});}
