// Planner browser gates: real Chromium against the local stub build.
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
 // Deterministic waits: reload is confirmed by a marker that only the old document carries, and an account switch by the avatar label.
 const reload=async sel=>{await js('window.__old=1');await call('Page.reload');for(let i=0;i<200;i++){if(await poll(`!window.__old&&document.readyState==='complete'&&!!document.querySelector(${JSON.stringify(sel)})`)){await poll('new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))');return}await wait(50)}throw Error('reload: missing '+sel)};
 const asUser=async(uid,label)=>{await js(`window.__setStubUser(${uid?JSON.stringify(uid):'null'})`);for(let i=0;i<200;i++){if(await poll(`(document.querySelector('.avatar-trigger')?.getAttribute('aria-label')||'').includes(${JSON.stringify(label)})`))return;await wait(50)}throw Error('account switch not shown: '+label)};
 const KEY='spectra-planner-v1:'+encodeURIComponent('stub-learner');
 const setVal=(sel,v)=>js(`(()=>{const el=document.querySelector(${JSON.stringify(sel)});const proto=el.tagName==='SELECT'?HTMLSelectElement.prototype:HTMLInputElement.prototype;Object.getOwnPropertyDescriptor(proto,'value').set.call(el,${JSON.stringify(v)});el.dispatchEvent(new Event(el.tagName==='SELECT'?'change':'input',{bubbles:true}))})()`);
 const iso=n=>js(`(()=>{const d=new Date();d.setDate(d.getDate()+${n});const p=x=>String(x).padStart(2,'0');return d.getFullYear()+'-'+p(d.getMonth()+1)+'-'+p(d.getDate())})()`);
 for(const width of [320,390,1280]){
  await call('Emulation.setDeviceMetricsOverride',{width,height:2800,deviceScaleFactor:1,mobile:false});
  await call('Page.navigate',{url:origin+'/chemistry/index.html#/'});await ready('.course-picker');
  await js(`localStorage.removeItem(${JSON.stringify(KEY)})`);
  assert.equal(await js(`document.querySelector('.planner-entry a').getAttribute('href')`),'#planner','entry link on the course picker');
  assert.equal(await js(`[...document.querySelectorAll('.header-tools>.quiet')].some(b=>b.textContent==='יום לימוד')`),true,'Study Day button in the top bar');
  await js(`[...document.querySelectorAll('.header-tools>.quiet')].find(b=>b.textContent==='יום לימוד').click()`);await wait(100);
  assert.match(await js(`location.hash`),/^#\/?study-day$/,'the top-bar button opens Study Day');
  await call('Page.navigate',{url:origin+'/chemistry/index.html#/'});await ready('.course-picker');
  await call('Page.navigate',{url:origin+'/chemistry/index.html#/planner'});await ready('.planner-form');
  assert.match(await js(`document.querySelector('.planner-list+*,.planner .muted')?.textContent||''`),/אין מועדים/,'empty state');
  // Invalid: no title.
  await js(`document.querySelector('.planner-form button[type=submit]').click()`);await wait(100);
  assert.match(await js(`document.querySelector('.planner-error')?.textContent||''`),/שם/,'title required');
  // Valid exam in 2 days, quiz in 9 days, one with a long unbroken title.
  for(const [title,kind,n,time] of [['מבחן סיום כימיה כללית','exam',2,'09:00'],['quiz '+'x'.repeat(70),'quiz',9,'']]){
   await setVal('.planner-form input[type=text]',title);await setVal('.planner-form select:nth-of-type(1)',kind);await setVal('.planner-form input[type=date]',await iso(n));await setVal('.planner-form input[type=time]',time);
   await js(`document.querySelector('.planner-form button[type=submit]').click()`);await wait(150);
  }
  const items=await js(`[...document.querySelectorAll('.planner-item')].map(e=>e.textContent)`);
  assert.equal(items.length,2,'two events listed');assert.match(items[0],/מחרתיים/,'soonest first with day count');assert.match(items[1],/בעוד 9 ימים/);
  const stored=JSON.parse(await js(`localStorage.getItem(${JSON.stringify(KEY)})`));assert.equal(stored.events.length,2);assert.equal(stored.uid,'stub-learner');
  assert.ok(await js(`document.documentElement.scrollWidth<=innerWidth+1`),'no horizontal overflow at '+width);
  for(const sel of ['.planner-form input','.planner-form select','.planner-form button','.planner-remove']){const small=await js(`[...document.querySelectorAll(${JSON.stringify(sel)})].filter(e=>e.getBoundingClientRect().height<44).length`);assert.equal(small,0,sel+' tap size at '+width)}
  await js(`document.querySelector('.planner-plan .primary').click()`);await wait(150);
  const nb=await js(`document.querySelectorAll('.planner-blocks .planner-item').length`);assert.ok(nb>=3,'plan proposes blocks: '+nb);
  assert.ok(await js(`!!document.querySelector('.planner-download')`),'ics download button');
  for(const sel of ['.planner-day','.planner-settings input','.planner-settings select','.planner-download','.planner-plan .primary']){const small=await js(`[...document.querySelectorAll(${JSON.stringify(sel)})].filter(e=>e.getBoundingClientRect().height<44).length`);assert.equal(small,0,sel+' tap size at '+width)}
  assert.ok(await js(`document.documentElement.scrollWidth<=innerWidth+1`),'no overflow with plan at '+width);
  await js(`document.querySelectorAll('.planner-day input')[0].click();document.querySelectorAll('.planner-day input')[1].click();document.querySelectorAll('.planner-day input')[2].click();document.querySelectorAll('.planner-day input')[3].click();document.querySelectorAll('.planner-day input')[4].click()`);await wait(100);
  assert.equal(await js(`document.querySelectorAll('.planner-blocks').length`),0,'settings change clears the stale plan at '+width);
  assert.match(await js(`document.querySelector('.planner-plan [role=alert]')?.textContent||''`),/לפחות יום/,'no study days is refused');
  assert.equal(await js(`document.querySelector('.planner-plan .primary').disabled`),true);
  await js(`document.querySelectorAll('.planner-day input')[0].click();document.querySelectorAll('.planner-day input')[1].click();document.querySelectorAll('.planner-day input')[2].click();document.querySelectorAll('.planner-day input')[3].click();document.querySelectorAll('.planner-day input')[4].click()`);await wait(100);
  await shot('planner-'+width);
  // Reload keeps data; a different account sees none.
  await reload('.planner-item');assert.equal(await js(`document.querySelectorAll('.planner-item').length`),2,'persists across reload');
  await asUser('other','לומד other');await reload('.planner-form');
  assert.equal(await js(`document.querySelectorAll('.planner-item').length`),0,'other account sees none');
  await asUser('stub-learner','לומד stub-learner');
  // Delete.
  await reload('.planner-item');await js(`document.querySelector('.planner-remove').click()`);await wait(150);
  assert.equal(await js(`document.querySelectorAll('.planner-item').length`),1,'delete removes one');
  // Week plan: subjects come from the catalogue, defaults unchanged, Nanomaterials opt-in.
  const catCount=JSON.parse(await readFile(new URL('../src/content/courses.json',import.meta.url),'utf8')).courses.length;
  const subs=await js(`[...document.querySelectorAll('.week-plan .planner-day')].map(e=>({t:e.textContent.trim(),on:e.querySelector('input').checked}))`);
  assert.equal(subs.length,catCount,'every catalogue course is a week-plan subject at '+width);
  assert.deepEqual(subs.filter(x=>x.on).map(x=>x.t),['כימיה אי-אורגנית','מצב מוצק','פוסטר גרעיני','כימיה כללית 2: שיעורי בית 2'],'default week subjects at '+width);
  const nanoIdx=subs.findIndex(x=>x.t.includes('ננו-חומרים'));
  assert.ok(nanoIdx>=0&&subs[nanoIdx].on===false,'Nanomaterials is listed but not selected at '+width);
  await js(`document.querySelector('.week-plan .primary').click()`);await wait(150);
  const countWeek=()=>js(`document.querySelectorAll('.week-plan .planner-blocks .planner-item').length`);
  assert.equal(await countWeek(),12,'default week: ten blocks plus two fixed items at '+width);
  assert.equal(await js(`[...document.querySelectorAll('.week-plan .planner-blocks .planner-item')].filter(e=>e.textContent.includes('ננו-חומרים')).length`),0,'no Nano block by default at '+width);
  assert.ok(await js(`!!document.querySelector('.week-plan .planner-download')`),'week calendar-file download at '+width);
  await js('document.querySelectorAll(`.week-plan .planner-day input`)['+nanoIdx+'].click()');await wait(100);
  assert.equal(await js(`document.querySelectorAll('.week-plan .planner-blocks').length`),0,'subject change clears the stale week at '+width);
  await js(`document.querySelector('.week-plan .primary').click()`);await wait(150);
  assert.equal(await countWeek(),12,'week with Nano: same ten time slots plus two fixed items, subjects share the day at '+width);
  assert.equal(await js(`[...document.querySelectorAll('.week-plan .planner-blocks .planner-item')].filter(e=>e.textContent.includes('ננו-חומרים')).length`),2,'Nano is interleaved on both study days at '+width);
  await shot('week-plan-'+width);
  assert.ok(await js(`document.documentElement.scrollWidth<=innerWidth+1`),'no overflow with the week plan at '+width);
 }
 console.log('Planner browser PASSED: entry link, Study Day top-bar button, validation, add/sort/countdown, persistence per account, delete, tap sizes and no overflow at 320/390/1280.');
}finally{ws?.close();chrome.kill('SIGTERM');server.close();await rm(profile,{recursive:true,force:true,maxRetries:4,retryDelay:300})}
