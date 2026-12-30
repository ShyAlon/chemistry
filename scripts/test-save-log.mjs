import {reloadDocument} from './browser-page.mjs';
import {createServer} from 'node:http';import {readFile,mkdtemp,mkdir,writeFile} from 'node:fs/promises';import {tmpdir} from 'node:os';import path from 'node:path';import assert from 'node:assert/strict';import {launchChrome} from './launch-chrome.mjs';import catalogue from '#catalogue';
// Hermetic: a stub build, loopback only, fake identities. Proves that a refused
// save reaches the save log, that the notice names it, and that the log is
// readable, copyable and survives a reload.
const root=process.cwd(),out=process.env.SCREENSHOTS||'.local-test/save-log-screens';await mkdir(out,{recursive:true});
const server=createServer(async(req,res)=>{try{const name=decodeURIComponent(req.url.split('?')[0]).replace(/^\/chemistry\//,'')||'index.html';if(name.includes('..'))throw Error('path');const file=path.join(root,'dist-test',name);res.setHeader('Content-Type',({'.html':'text/html','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.png':'image/png'})[path.extname(file)]||'application/octet-stream');res.end(await readFile(file));}catch{res.statusCode=404;res.end('Not found')}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin=`http://127.0.0.1:${server.address().port}`,profile=await mkdtemp(path.join(tmpdir(),'chem-save-log-'));
const {chrome,endpoint}=await launchChrome(profile);let ws;const errors=[];
try{
 const tabs=await(await fetch(`http://127.0.0.1:${new URL(endpoint).port}/json/list`)).json();ws=new WebSocket(tabs.find(t=>t.type==='page').webSocketDebuggerUrl);await new Promise(r=>ws.addEventListener('open',r,{once:true}));let id=0;const pending=new Map();
 ws.addEventListener('message',e=>{const m=JSON.parse(e.data);if(m.method==='Fetch.requestPaused'){const p=m.params;ws.send(JSON.stringify({id:++id,method:p.request.url.startsWith(origin+'/')?'Fetch.continueRequest':'Fetch.failRequest',params:p.request.url.startsWith(origin+'/')?{requestId:p.requestId}:{requestId:p.requestId,errorReason:'BlockedByClient'}}));}if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails);if(m.id){const [r,j]=pending.get(m.id)||[];pending.delete(m.id);m.error?j?.(Error(JSON.stringify(m.error))):r?.(m.result)}});
 const call=(method,params={})=>new Promise((r,j)=>{const n=++id;pending.set(n,[r,j]);ws.send(JSON.stringify({id:n,method,params}))});
 const js=async expression=>{const r=await call('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error(JSON.stringify(r.exceptionDetails));return r.result.value};
 const until=async(expression,label=expression)=>{for(let i=0;i<120;i++){if(await js(expression))return;await new Promise(r=>setTimeout(r,50));}throw Error('Timed out: '+label)};
 const ready=selector=>until(`!!document.querySelector(${JSON.stringify(selector)})&&[...document.querySelectorAll("main")].some(el=>el.offsetParent!==null&&el.getAttribute("role")!=="status")`);
 const shot=async name=>{await js('new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))');const r=await call('Page.captureScreenshot',{format:'png',captureBeyondViewport:false});await writeFile(path.join(out,name+'.png'),Buffer.from(r.data,'base64'));};
 const size=(width,height=900)=>call('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:false});
 const reload=()=>reloadDocument(call,js);
 await call('Fetch.enable',{patterns:[{urlPattern:'*'}]});await call('Runtime.enable');await call('Page.enable');
 await call('Page.addScriptToEvaluateOnNewDocument',{source:"window.confirm=()=>true;if(navigator.serviceWorker)navigator.serviceWorker.register=()=>Promise.reject(Error('Hermetic save-log test'))"});
 const quiz=catalogue.courses.find(c=>c.id==='84102').topics.find(t=>t.id==='P7').content.quiz,question=quiz[0].id;
 const openQuiz=async()=>{await ready('.tabs');await js('document.querySelectorAll(".tabs button")[2].click()');await ready('.question:not(:has(.feedback))')};
 const answer=async()=>{await js(`document.querySelectorAll('.choices button')[${quiz[0].correct}].click()`);await js("document.querySelector('.check-answer').click()");await ready('.feedback.correct')};
 const openLog=async()=>{await js("document.querySelector('.avatar-trigger').click()");await ready('.avatar-savelog');await js("document.querySelector('.avatar-savelog').click()");await ready('.save-log')};
 const logText=()=>js("document.querySelector('.save-log-text').value");
 const noticeText=()=>js("document.querySelector('.progress-notice')?.textContent||''");

 await size(390,844);
 await call('Page.navigate',{url:origin+'/chemistry/index.html#course/84102/P7'});
 await ready('.tabs');assert.equal(await js('typeof window.__progressTest'),'object','Stub build required');
 await js("window.__setStubUser('save-log-a')");await until("document.querySelector('.avatar-trigger')?.getAttribute('aria-label').includes('save-log-a')");await ready('.progress-state[data-state="saved"]');

 // A refused save: the row, the named notice, the disabled retry.
 await js("window.__progressTest.fail('permission-denied')");await openQuiz();await answer();
 await until("!!document.querySelector('.progress-state[data-state=\"attention\"]')");
 const notice=await noticeText();
 assert.match(notice,/השרת דחה את השמירה בחשבון/,'the notice says the server refused the save');
 assert.ok(notice.includes(String(question)),'the notice names the question');
 assert.equal(await js("document.querySelector('.progress-notice .quiet').disabled"),true,'retry is disabled for a server refusal');
 assert.match(notice,/שינוי אחד ממתין/,'a single pending change reads in the singular');
 await openLog();
 assert.ok((await logText()).includes('permission-denied'),'the refused save is in the copied log');
 assert.ok(await js(`[...document.querySelectorAll('.save-log-rows li')].some(li=>li.textContent.includes('denied')&&li.textContent.includes('permission-denied'))`),'the refused save is a row');
 assert.ok(await js(`[...document.querySelectorAll('.save-log-groups li')].some(li=>li.textContent.includes('permission-denied'))`),'the failure is grouped by record and code');
 assert.ok((await logText()).includes('build:'),'the log records which build produced it');
 await js("document.querySelector('.save-log-actions .primary').click()");await until("document.querySelector('.save-log-notice')?.textContent.length>0",'copy feedback');
 await shot('save-log-390-classic');
 await js("document.querySelector('.save-log-close').click()");await until("!document.querySelector('.save-log')");
 await js('scrollTo(0,0)');await shot('denial-390-classic');

 // The log survives a reload and is reachable by URL.
 await reload();await until("document.querySelector('.avatar-trigger')?.getAttribute('aria-label').includes('save-log-a')");
 await js("location.hash='#debug/log'");await ready('.save-log');
 assert.ok((await logText()).includes('permission-denied'),'the log survives a reload');
 await js("document.querySelector('.save-log-close').click()");await until("!document.querySelector('.save-log')");
 assert.equal(await js("location.hash"),'','the debug link does not leave a route behind');

 // Clearing empties it, and a save that succeeds leaves a saved row.
 await openLog();await js("[...document.querySelectorAll('.save-log-actions .secondary')].find(b=>b.textContent.includes('ניקוי')).click()");await until("document.querySelector('.save-log-text').value.includes('entries: 0')",'clear');
 await js("document.querySelector('.save-log-close').click()");await until("!document.querySelector('.save-log')");
 await js("window.__progressTest.fail(null);document.querySelector('.progress-notice .quiet')?.click()");await until("!!document.querySelector('.progress-state[data-state=\"saved\"]')");
 await openLog();assert.ok((await logText()).includes('saved'),'an accepted save is logged as saved');
 await js("document.querySelector('.save-log-close').click()");await until("!document.querySelector('.save-log')");

 // The dialog and the notice in both themes and both widths.
 for(const theme of ['classic','scratchpad']){
  await js(`localStorage.setItem('chemistry-theme-v1',${JSON.stringify(theme)})`);await reload();await until("document.querySelector('.avatar-trigger')?.getAttribute('aria-label').includes('save-log-a')");
  for(const [width,height] of [[390,844],[1280,900]]){
   await size(width,height);await openLog();await shot(`save-log-${width}-${theme}`);await js("document.querySelector('.save-log-close').click()");await until("!document.querySelector('.save-log')");
   assert.ok(await js('document.documentElement.scrollWidth<=innerWidth+1'),`no horizontal overflow at ${width} in ${theme}`);
  }
 }
 assert.deepEqual(errors,[],'No runtime exceptions');
 console.log('save log: refused save logged, named in the notice, copyable, persisted, both themes and widths');
}finally{
 try{ws?.close()}catch{}
 chrome.kill('SIGKILL');server.close();
}
