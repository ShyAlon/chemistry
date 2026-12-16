// Topic drawer journeys on the real app with loopback-only data and auth.
import {launchChrome} from './launch-chrome.mjs';
import {createServer} from 'node:http';
import {readFile,mkdir,mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import assert from 'node:assert/strict';

const screenshots=process.env.SCREENSHOTS;
const dist=path.resolve(process.env.DIST_DIR||'dist-test');
if(screenshots)await mkdir(screenshots,{recursive:true});
const server=createServer(async(req,res)=>{
 try{const file=path.join(dist,decodeURIComponent(req.url.split('?')[0]).replace(/^\/chemistry\//,'')||'index.html');
 res.setHeader('Content-Type',({'.html':'text/html','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.png':'image/png'})[path.extname(file)]||'application/octet-stream');res.end(await readFile(file));
 }catch{res.statusCode=404;res.end('Not found')}
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const origin=`http://127.0.0.1:${server.address().port}`;
const profile=await mkdtemp(path.join(tmpdir(),'chem-planner-'));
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
 const ready=async selector=>{for(let i=0;i<100;i++){if(await poll(`document.readyState==='complete' && !!document.querySelector(${JSON.stringify(selector)})`)){await poll('new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))');return;}await new Promise(r=>setTimeout(r,50))}throw Error('Missing '+selector+' :: '+(await js('document.body.innerText.slice(0,1200)')))};
 const shot=async name=>{if(screenshots){const r=await call('Page.captureScreenshot',{format:'png',captureBeyondViewport:false});await (await import('node:fs/promises')).writeFile(path.join(screenshots,name+'.png'),Buffer.from(r.data,'base64'))}};
 await call('Fetch.enable',{patterns:[{urlPattern:'*'}]});
 await call('Network.enable');await call('Runtime.enable');await call('Page.enable');
 await call('Page.addScriptToEvaluateOnNewDocument',{source:`if(navigator.serviceWorker)navigator.serviceWorker.register=()=>Promise.reject(new Error('Workers tested by dedicated PWA suite'))`});
 const poll=async expr=>{try{return await js(expr)}catch(e){if(/-32000|navigated or closed|Execution context/.test(String(e.message)))return false;throw e}};
 const wait=ms=>new Promise(r=>setTimeout(r,ms));
 const until=async(expr,label=expr)=>{for(let i=0;i<130;i++){if(await poll(expr))return;await wait(40);}throw Error('Timed out: '+label);};
 let usingTouch=false;
 const tap=async(x,y)=>{
  if(usingTouch){await call('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});await call('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});return;}
  await call('Input.dispatchMouseEvent',{type:'mousePressed',button:'left',clickCount:1,x,y});await call('Input.dispatchMouseEvent',{type:'mouseReleased',button:'left',clickCount:1,x,y});
 };
 const click=async selector=>{
  const pos=await js(`(()=>{const el=document.querySelector(${JSON.stringify(selector)});el.scrollIntoView({block:'nearest'});const r=el.getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2};})()`);
  await tap(pos.x,pos.y);
 };
 const key=async(name,code)=>{for(const type of ['keyDown','keyUp'])await call('Input.dispatchKeyEvent',{type,key:name,code:name,windowsVirtualKeyCode:code});};
 const trigger='.topic-sidebar-trigger',drawer='.topic-sidebar',close='.topic-sidebar-close';
 const accessibleName=async()=>{
  const {root}=await call('DOM.getDocument');
  const {nodeId}=await call('DOM.querySelector',{nodeId:root.nodeId,selector:trigger});
  const {nodes}=await call('Accessibility.getPartialAXTree',{nodeId,fetchRelatives:false});
  return nodes.find(node=>node.role.value==='button')?.name?.value;
 };
 let visit=0;
 const route=async(course,id)=>{await call('Page.navigate',{url:origin+`/chemistry/?sidebar-test=${++visit}#/course/${course}/${id}`});await ready(trigger);await until(`document.querySelector('.topic-page .eyebrow bdi')?.textContent===${JSON.stringify(id)}`);};
 const closed=()=>until(`!document.querySelector('${drawer}[open]')&&document.querySelector('${trigger}').getAttribute('aria-expanded')==='false'`,'dialog closes and trigger reports collapsed');
 const headerFit=()=>js(`(()=>{const button=document.querySelector('${trigger}'),header=button.closest('.header');
  const r=button.getBoundingClientRect(), h=header.getBoundingClientRect();
  const intersect=(a,b)=>Math.min(a.right,b.right)>Math.max(a.left,b.left)+1&&Math.min(a.bottom,b.bottom)>Math.max(a.top,b.top)+1;
  const controls=[...header.querySelectorAll('button,.progress-state')].filter(e=>e.getClientRects().length);
  const conflicts=controls.filter(e=>e!==button&&intersect(r,e.getBoundingClientRect())).map(e=>e.className);
  const over=controls.filter(e=>{const b=e.getBoundingClientRect();return b.left<-.5||b.right>innerWidth+1;}).map(e=>e.className);
  const search=header.querySelector('.search-trigger').getBoundingClientRect();
  const bottomControls=[...document.querySelectorAll('.chat-fab,.pomo')].map(e=>e.getBoundingClientRect());
  return {ok:r.top>=0&&r.bottom<=h.bottom+1&&r.left>=0&&r.right<=innerWidth+1&&document.documentElement.scrollWidth<=innerWidth+1&&getComputedStyle(button).position!=='fixed'&&bottomControls.every(b=>!intersect(r,b))&&!conflicts.length&&!over.length&&search.width>=44&&search.height>=44,width:innerWidth,search:[search.width,search.height],scrollWidth:document.documentElement.scrollWidth,over,header:[h.top,h.bottom],trigger:[r.left,r.right,r.top,r.bottom],conflicts};})()`);

 const jump=async id=>{
  await click(`[data-topic-jump="${id}"]`);
  if(!await js("matchMedia('(prefers-reduced-motion: reduce)').matches"))assert.ok(await js(`document.querySelector('${drawer}').getAnimations().some(a=>a.animationName==='topic-sidebar-retract')`));
  await closed();
  try{await until(`(()=>{const el=document.getElementById(${JSON.stringify(id)});if(el!==document.activeElement)return false;
   const chrome=(document.querySelector('.reader-strip')||document.querySelector('.header')).getBoundingClientRect().bottom;
   const top=el.getBoundingClientRect().top;return top>=chrome-1&&top<=chrome+105;})()`,`${id} is focused and visible below site chrome`);}catch(error){console.error(await js(`(()=>{const e=document.getElementById(${JSON.stringify(id)});return {focus:document.activeElement.outerHTML.slice(0,200),target:e?.getBoundingClientRect().top,chrome:document.querySelector('.header').getBoundingClientRect().bottom,y:scrollY,drawer:document.querySelector('.topic-sidebar').open};})()`));throw error;}
 };
 for(const [width,height] of [[1280,900],[390,844],[320,568]]){
  usingTouch=width<700;
  await call('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:usingTouch});
  await call('Emulation.setTouchEmulationEnabled',{enabled:usingTouch,maxTouchPoints:1});
  await route('84102','P17');await closed();
  assert.equal(await js(`document.querySelector('${trigger}').getAttribute('aria-haspopup')`),'dialog');
  assert.equal(await accessibleName(),width<=520?'קטעים':'ניווט בנושא','accessible name matches visible launcher copy');
  assert.ok(await js(`(()=>{const r=document.querySelector('${trigger}').getBoundingClientRect();return r.left>=0&&r.right<=innerWidth&&r.bottom<=innerHeight&&r.height>=44})()`));
  if(width===390)await shot('phone-collapsed');
  await click(trigger);await until(`document.querySelector('${drawer}[open]')&&document.activeElement.matches('${close}')`,'open and focus moves in');
  assert.ok(await js(`document.querySelector('${drawer}').getAnimations().some(a=>a.animationName==='topic-sidebar-extend')`));
  assert.ok(await js(`document.querySelector('${drawer} .topic-orbit-rings').getAnimations().some(a=>a.animationName==='topic-sidebar-orbit')`));
  if(width===390&&screenshots){
   await js(`(()=>{const d=document.querySelector('${drawer}');for(const a of d.getAnimations({subtree:true})){a.pause();a.currentTime=120;}})()`);
   await shot('phone-orbit-opening');
   await js(`(()=>{for(const a of document.querySelector('${drawer}').getAnimations({subtree:true}))a.play();})()`);
  }
  await wait(570);
  const info=await js(`(()=>{const box=document.querySelector('${drawer}'),r=box.getBoundingClientRect(),n=box.querySelector('nav');return {x:r.x,right:r.right,height:r.height,navScroll:n.scrollHeight>n.clientHeight,links:n.querySelectorAll('[data-topic-jump]').length,overflow:box.scrollWidth>box.clientWidth+1}})()`);
  assert.ok(info.x>=0&&info.right<=width+1&&info.height<=height+1,JSON.stringify(info));
  assert.ok(info.links>=5&&!info.overflow);
  if(width===320)assert.ok(info.navScroll,'short phone gets inner scrolling');
  const label=width===1280?'desktop':width===390?'phone':'compact-phone';
  await shot(label+'-sidebar');
  if(width===1280){
   for(let i=0;i<12;i++){await key('Tab',9);assert.ok(await js(`document.querySelector('${drawer}').contains(document.activeElement)||document.activeElement===document.body`),'keyboard focus cannot reach underlying controls');}
   await key('Escape',27);await closed();assert.ok(await js(`document.activeElement.matches('${trigger}')`));
   await click(trigger);await wait(300);await tap(32,220);await closed();
   await click(trigger);await wait(300);
  }
  const theoryId=await js("[...document.querySelectorAll('[data-topic-jump^=topic-theory-]')].at(2).dataset.topicJump");
  await jump(theoryId);await wait(420);
  const fit=await headerFit();assert.ok(fit.ok,JSON.stringify(fit));
  await shot(label+'-theory-jump');
  await click(trigger);await wait(300);await jump('worked-2');await wait(410);
  assert.equal(await js("[...document.querySelectorAll('.tabs button')].findIndex(e=>e.getAttribute('aria-current')==='step')"),1);
  if(width===390)await shot('phone-worked-jump');
  await click(trigger);await wait(300);await jump('topic-quiz-start');
  assert.equal(await js("[...document.querySelectorAll('.tabs button')].findIndex(e=>e.getAttribute('aria-current')==='step')"),2);
  assert.ok(await js("location.hash==='#/course/84102/P17'&&document.documentElement.scrollWidth<=innerWidth+1"));
 }
 for(const width of [360,430,520,521,600,700,701,800,801,960,1020,1021,1100,1101,1150]){
  await call('Emulation.setDeviceMetricsOverride',{width,height:800,deviceScaleFactor:1,mobile:false});await wait(80);
  for(const y of [0,600]){await js(`window.scrollTo(0,${y})`);await wait(80);const fit=await headerFit();assert.ok(fit.ok,JSON.stringify(fit));if(width===520||width===521)await shot('header-'+width+'-'+y);}
  if(width===801){
   assert.equal(await accessibleName(),'ניווט בנושא','icon-only launcher retains a name');
   const more=()=>click('.hd-more-btn');
   const item=(i)=>click(`.hd-more-item:nth-of-type(${i})`);
   await more();await until("document.querySelectorAll('.hd-more-panel .hd-more-item').length===3");await shot('tablet-header-more');
   await key('Escape',27);await until("!document.querySelector('.hd-more-panel')&&document.activeElement.matches('.hd-more-btn')");
   await more();await item(3);await until("!!document.querySelector('.about')&&location.hash.endsWith('/P17')");
   await more();await item(2);await until("!!document.querySelector('.ref-page')&&location.hash.endsWith('references')");
   await route('84102','P17');await more();await item(1);await until("!!document.querySelector('.course-picker')&&!location.hash");
   await route('84102','P17');
  }
 }
 await call('Emulation.setDeviceMetricsOverride',{width:320,height:568,deviceScaleFactor:1,mobile:true});
 await call('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'reduce'}]});
 await route('84101','G3');await click(trigger);await until(`!!document.querySelector('${drawer}[open]')`);
 assert.equal(await js(`getComputedStyle(document.querySelector('${drawer}')).animationName`),'none');
 assert.equal(await js(`getComputedStyle(document.querySelector('${drawer} .topic-orbit-rings')).animationName`),'none');
 const generalHeading=await js("[...document.querySelectorAll('[data-topic-jump^=topic-theory-]')].at(1).dataset.topicJump");
 await jump(generalHeading);assert.ok(await js("document.activeElement.closest('.theory-reading-block')!==null"));
 await click(trigger);await jump('topic-formulas-start');assert.ok(await js("!!document.querySelector('.topic-formulas')"));
 await route('solid-state','SS9');await closed();assert.ok(await js("document.querySelector('.topic-sidebar-name').textContent.length>10"));
 console.log('Topic sidebar passed: desktop, 390px and 320px, animated open/retract, keyboard/Escape/backdrop, scroll and focus in theory, switch to worked/quiz/formulas, reader compatibility, route reset and reduced motion.');
}finally{ws?.close();chrome.kill('SIGTERM');server.close();await rm(profile,{recursive:true,force:true,maxRetries:4,retryDelay:300});}
