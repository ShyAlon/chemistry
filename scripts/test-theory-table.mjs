// SS3 table rendering and native RTL touch/keyboard scrolling on the loopback app.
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
 try{const location=decodeURIComponent(new URL(req.url,'http://127.0.0.1').pathname);
 if(!location.startsWith('/chemistry/'))throw Error('outside test mount');
 const file=path.resolve(dist,location.slice('/chemistry/'.length)||'index.html');
 if(!file.startsWith(dist+path.sep))throw Error('outside test build');
 res.setHeader('Content-Type',({'.html':'text/html','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.png':'image/png'})[path.extname(file)]||'application/octet-stream');res.end(await readFile(file));
 }catch{res.statusCode=404;res.end('Not found')}
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const origin=`http://127.0.0.1:${server.address().port}`;
const profile=await mkdtemp(path.join(tmpdir(),'chem-table-'));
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
 const sel='.theory-table-block .table-view-scroll', geometry=`(()=>{
  const e=document.querySelector('${sel}'),t=e.querySelector('table'),rect=e.getBoundingClientRect();
  return {left:rect.left,right:rect.right,top:rect.top,bottom:rect.bottom,width:e.clientWidth,scrollWidth:e.scrollWidth,scrollLeft:e.scrollLeft,pageWidth:document.documentElement.scrollWidth,innerWidth,bodyX:scrollX,hint:!!document.querySelector('.theory-table-block .table-view-hint'),role:e.getAttribute('role'),tabindex:e.getAttribute('tabindex'),dir:getComputedStyle(t).direction};
 })()`;
 const keyboard=async (key,code,modifiers=0)=>{for(const type of ['keyDown','keyUp'])await call('Input.dispatchKeyEvent',{type,key,code:key,windowsVirtualKeyCode:code,modifiers});};
 let didOverflow=false;
 for(const [width,height] of [[320,720],[390,844],[1280,900]]){
  const mobile=width<600;
  await call('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile});
  await call('Emulation.setTouchEmulationEnabled',{enabled:mobile,maxTouchPoints:1});
  await call('Page.navigate',{url:`${origin}/chemistry/?table-proof=${width}#/course/solid-state/SS3`});
  await ready(sel);
  await js(`(()=>{const e=document.querySelector('.theory-table-block');window.scrollTo({top:e.getBoundingClientRect().top+scrollY-${mobile?154:198},behavior:'instant'});})()`);
  await wait(300);
  const g=await js(geometry); assert.equal(g.dir,'rtl');assert.equal(g.innerWidth,width);assert.ok(g.left>=0&&g.right<=width+1&&g.pageWidth<=width+1,JSON.stringify(g));
  assert.deepEqual(await js(`Array.from(document.querySelectorAll('.theory-table tbody th bdi'),e=>[e.textContent,e.dir])`),[['0.155–0.225','ltr'],['0.225–0.414','ltr'],['0.414–0.732','ltr'],['0.732–1.000','ltr']]);
  assert.equal(await js(`document.querySelectorAll('.theory-table thead th[scope="col"]').length`),4);
  assert.equal(await js(`document.querySelectorAll('.theory-table tbody th[scope="row"]').length`),4);
  assert.deepEqual(await js(`Array.from(document.querySelectorAll('.theory-table tbody td:last-child bdi'),e=>e.textContent)`),['לא צוינה','ZnS','NaCl','CsCl']);
  assert.deepEqual(await js(`(()=>{const n=document.querySelector('.theory-table-note');return [n.textContent,n.dir];})()`),['Trigonal planar','ltr']);
  const overflow=g.scrollWidth>g.width+1;
  console.log('LAYOUT',width,JSON.stringify(g));
  assert.equal(g.hint,overflow); assert.equal(g.role,overflow?'region':null);assert.equal(g.tabindex,overflow?'0':null);
  await shot(`Spectra-SS3-table-${width}`);
  if(overflow && mobile){
   didOverflow=true;
   // A rightward swipe reveals more of an RTL table to the left.
   const x=Math.round(g.left+50),y=Math.round(g.top+Math.min(80,(g.bottom-g.top)/2));
   await call('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});
   for(let dx=14;dx<=112;dx+=14){await call('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:x+dx,y}]});await wait(22);}
   await call('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
   await until(`Math.abs(document.querySelector('${sel}').scrollLeft)>5`,'touch swipe moves the table');
   const moved=await js(geometry);assert.equal(moved.bodyX,g.bodyX);assert.equal(moved.pageWidth,g.pageWidth);
   await wait(250); await shot(`Spectra-SS3-table-${width}-swiped`);
   await call('Emulation.setTouchEmulationEnabled',{enabled:false});
   await js(`(()=>{const e=document.querySelector('${sel}');e.scrollLeft=0;const after=document.createElement('button');after.type='button';e.after(after);after.focus({preventScroll:true});})()`);
   await keyboard('Tab',9,8);
   assert.ok(await js(`document.activeElement.matches('${sel}')`),'Shift+Tab reaches the scrollable region');
   await js(`document.querySelector('${sel}').nextElementSibling.remove()`);
   await keyboard('ArrowLeft',37);
   await until(`Math.abs(document.querySelector('${sel}').scrollLeft)>5`,'ArrowLeft moves the focused RTL table');
   assert.equal((await js(geometry)).bodyX,g.bodyX);
  }
  if(width>=390)assert.ok(!overflow,'when four columns fit, no local scroll or hint is needed');
  console.log('PASS',width,JSON.stringify(g));
 }
 assert.ok(didOverflow,'exercise native phone overflow on at least one width');
}finally{ws?.close();chrome.kill();await new Promise(r=>server.close(r));await rm(profile,{force:true,recursive:true,maxRetries:4,retryDelay:100});}
