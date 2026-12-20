import {launchChrome} from './launch-chrome.mjs';
import {reloadDocument} from './browser-page.mjs';
import {createServer} from 'node:http';
import {readFile,readdir,mkdtemp,rm,writeFile,mkdir} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import assert from 'node:assert/strict';
import {demoPdfBytes} from '../src/homework/worksheet-preview.js';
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
  assert.doesNotMatch(await readFile(path.join(production,'assets',f),'utf8'),/spectra-demo-worksheet-v1|Synthetic demo: 3 \+ 2|ws-demo-save/);
 }
 await call('Runtime.enable');await call('Page.enable');await call('Network.enable');
 const outgoing=[];ws.addEventListener('message',e=>{const m=JSON.parse(e.data);if(m.method==='Network.requestWillBeSent'&&/^https?:/.test(m.params.request.url)&&!m.params.request.url.startsWith(origin+'/'))outgoing.push(m.params.request.url);});
 await call('Fetch.enable',{patterns:[{urlPattern:'*',requestStage:'Request'}]});
 ws.addEventListener('message',e=>{const m=JSON.parse(e.data);if(m.method==='Fetch.requestPaused'){const {requestId,request}=m.params;void (request.url.startsWith(origin+'/')?call('Fetch.continueRequest',{requestId}):call('Fetch.failRequest',{requestId,errorReason:'BlockedByClient'}));}});
 const route='#course/general-chemistry-2/homework';
 await call('Page.addScriptToEvaluateOnNewDocument',{source:`navigator.serviceWorker.register=()=>Promise.reject(new Error('worker tested separately'));if(!sessionStorage.getItem('stub-progress-cloud'))sessionStorage.setItem('stub-progress-cloud',JSON.stringify([['users/stub-learner/homeworkAccess/import',{schema:1,mode:'import'}],['users/worksheet-other/homeworkAccess/import',{schema:1,mode:'import'}]]));`});
 const size=(width,height=900)=>call('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:false});
 const click=selector=>js(`const e=document.querySelector(${JSON.stringify(selector)});if(!e)throw Error('control missing');e.click();return true;`);
 const phase=p=>wait(`document.querySelector('.ws-demo [data-phase]')?.dataset.phase===${JSON.stringify(p)}`);
 const select=v=>js(`const e=document.querySelector('.ws-scenario select');e.value=${JSON.stringify(v)};e.dispatchEvent(new Event('change',{bubbles:true}));return true;`);
 const sample=()=>click('.ws-sample');
 const noWrite=async()=>assert.ok(await js("Object.keys(window.__progressTest.cloud()).every(k=>k.endsWith('/homeworkAccess/import'))"));
 const file=path.join(profile,'synthetic.pdf'),wrong=path.join(profile,'unaccepted.pdf');await writeFile(file,demoPdfBytes());await writeFile(wrong,'not the synthetic fixture');
 const pick=async selected=>{const {root}=await call('DOM.getDocument');const {nodeId}=await call('DOM.querySelector',{nodeId:root.nodeId,selector:'.ws-picker input'});assert.ok(nodeId);await call('DOM.setFileInputFiles',{nodeId,files:[selected]});};
 const scroll=selector=>js(`document.querySelector(${JSON.stringify(selector)}).scrollIntoView({block:'center',behavior:'instant'});return true;`);
 const pressSpace=async()=>{await call('Input.dispatchKeyEvent',{type:'keyDown',key:' ',code:'Space',windowsVirtualKeyCode:32,nativeVirtualKeyCode:32,text:' '});await call('Input.dispatchKeyEvent',{type:'keyUp',key:' ',code:'Space',windowsVirtualKeyCode:32,nativeVirtualKeyCode:32});};
 // The old JSON picker has pre-existing intrinsic overflow at 320; compare with it unchanged.
 const fit=()=>js(`const demo=document.querySelector('.ws-demo'),now=document.documentElement.scrollWidth;demo.hidden=true;demo.style.display='none';const unchanged=document.documentElement.scrollWidth;demo.hidden=false;demo.style.display='';return now<=unchanged+1 && [...document.querySelectorAll('.ws-demo, .ws-demo *')].every(e=>{const r=e.getBoundingClientRect();return !r.width||r.left>=-1&&r.right<=innerWidth+1;});`);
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
  await size(1280);await scroll('.ws-result');assert.ok(await fit());await shot('worksheet-done-desktop');
  assert.ok(await js('document.querySelector(".ws-demo-save").disabled'));await click('.ws-result input[type=checkbox]');await click('.ws-demo-save');await phase('saved');await noWrite();
  await js("window.__setStubUser('worksheet-other');return true;");await wait('!!document.querySelector(".ws-start")');assert.equal(await js('!!document.querySelector(".ws-result")'),false);
  await js("window.__setStubUser('stub-learner');return true;");await phase('saved');await noWrite();
  assert.deepEqual(outgoing.filter(url=>/api\.github\.com|copilot|firestore\.googleapis\.com/i.test(url)),[]);
  console.log('WORKSHEET PREVIEW PASSED: synthetic-only picker, disabled keyboard/touch, honest credits/reuse/validation states, timestamps/reload/payer-scope, separate demo save, widths 320/390/1280, no Firebase or provider calls, production dead code absent.');
 }
}finally{ws?.close();chrome.kill();server.close();await rm(profile,{recursive:true,force:true,maxRetries:4,retryDelay:200});}
