import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {mkdir,mkdtemp,readFile,rm,writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {extname,join,resolve} from 'node:path';
import {launchChrome} from './launch-chrome.mjs';
import {reloadDocument} from './browser-page.mjs';

const root=resolve(process.env.DIST_DIR||'dist-test');
const out=process.env.THEME_SCREENSHOTS;
if(out)await mkdir(out,{recursive:true});
const types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.png':'image/png','.webmanifest':'application/manifest+json'};
const server=createServer(async(req,res)=>{
 try{
  const url=new URL(req.url,'http://localhost');
  if(!url.pathname.startsWith('/chemistry/'))throw Error('Outside app base');
  const file=resolve(root,decodeURIComponent(url.pathname.slice(11))||'index.html');
  if(!file.startsWith(root+'/'))throw Error('Outside app base');
  const data=await readFile(file);res.setHeader('Content-Type',types[extname(file)]||'application/octet-stream');res.end(data);
 }catch{res.statusCode=404;res.end('Not found')}
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const origin=`http://127.0.0.1:${server.address().port}`;
const profile=await mkdtemp(join(tmpdir(),'chem-theme-'));
let chrome,ws;
try{
 const launched=await launchChrome(profile,{loopbackOnly:true});chrome=launched.chrome;
 const tabs=await(await fetch(`http://127.0.0.1:${new URL(launched.endpoint).port}/json/list`)).json();
 ws=new WebSocket(tabs.find(t=>t.type==='page').webSocketDebuggerUrl);
 await new Promise(r=>ws.addEventListener('open',r,{once:true}));
 let id=0;const pending=new Map(),errors=[];
 ws.addEventListener('message',e=>{const m=JSON.parse(e.data);if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails);if(m.id){const [r,j]=pending.get(m.id)||[];pending.delete(m.id);m.error?j?.(Error(JSON.stringify(m.error))):r?.(m.result)}});
 const call=(method,params={})=>new Promise((r,j)=>{const n=++id;pending.set(n,[r,j]);ws.send(JSON.stringify({id:n,method,params}))});
 const js=async expression=>{const r=await call('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error(JSON.stringify(r.exceptionDetails));return r.result.value};
 const until=async expression=>{for(let i=0;i<120;i++){if(await js(expression))return;await new Promise(r=>setTimeout(r,50))}throw Error('Timed out: '+expression)};
 const go=async route=>{await js(`location.hash=${JSON.stringify(route)};scrollTo(0,0)`);await until(`document.querySelector('.app')?.dataset.route===${JSON.stringify(route)}`)};
 const size=(width,height)=>call('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:false});
 const shown=selector=>until(`!!document.querySelector(${JSON.stringify(selector)})`);
 const shot=async name=>{if(!out)return;await js('new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))');await writeFile(join(out,name+'.png'),Buffer.from((await call('Page.captureScreenshot',{format:'png'})).data,'base64'));};
 const click=selector=>js(`document.querySelector(${JSON.stringify(selector)}).click()`);
 const choose=async value=>{
  await click('.avatar-trigger');await shown('.theme-setting select');
  await js(`{const select=document.querySelector('.theme-setting select'); select.value=${JSON.stringify(value)}; select.dispatchEvent(new Event('change',{bubbles:true}));}`);
  await until(`document.documentElement.dataset.theme===${JSON.stringify(value)}`);
  await click('.avatar-trigger');
 };
 const fits=async label=>assert.ok(await js(`document.documentElement.scrollWidth<=innerWidth+1`),label+' page must not scroll horizontally');
 // WCAG contrast of every ink selector against the nearest painted paper selector.
 const readable=(ink,paper)=>js(`(()=>{
  const l=c=>{const rgb=c.match(/\\d+/g).slice(0,3).map(n=>Number(n)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);return rgb[0]*.2126+rgb[1]*.7152+rgb[2]*.0722};
  const b=${JSON.stringify(paper)},samples=[...document.querySelectorAll(${JSON.stringify(ink)})];
  return samples.length>0&&samples.every(el=>{let bg=el.closest(b);while(bg&&getComputedStyle(bg).backgroundColor==='rgba(0, 0, 0, 0)')bg=bg.parentElement;const a=l(getComputedStyle(el).color),z=l(getComputedStyle(bg).backgroundColor);return (Math.max(a,z)+.05)/(Math.min(a,z)+.05)>=4.5});
 })()`);
 const progress=()=>js(`JSON.stringify(Object.entries(localStorage).filter(([k])=>k.startsWith('spectra-account-progress-v1:')))`);
 await call('Page.enable');await call('Runtime.enable');
 await call('Page.addScriptToEvaluateOnNewDocument',{source:`if(navigator.serviceWorker)navigator.serviceWorker.register=()=>Promise.reject(Error('No service worker in this focused theme test'))`});
 await size(1280,930);await call('Page.navigate',{url:origin+'/chemistry/'});await shown('.course-picker-grid');
 await until("typeof window.__setStubUser==='function'&&document.querySelector('.progress-state')?.dataset.state==='saved'");
 assert.equal(await js('document.title'),'Chemistry');
 assert.equal(await js("document.querySelector('.brand [dir=ltr]').firstChild.textContent"),'Chemistry');
 assert.equal(await js('document.documentElement.dataset.theme||"classic"'),'classic');
 assert.equal(await js("document.querySelector('.site-footer').textContent.includes('סקרנות היא אנרגיה')"),true);
 await shown('.chemistry-backdrop');await shown('.course-card-art');await fits('Classic desktop');await shot('chemistry-classic-home-desktop');
 const initial=await progress();const courseCount=await js("document.querySelectorAll('.course-selection').length");
 await choose('academic');
 assert.equal(await js("document.querySelector('.course-picker h1').textContent"),'קורסים בכימיה');
 assert.equal(await js("document.querySelectorAll('.course-selection').length"),courseCount);
 assert.equal(await js("!!document.querySelector('.chemistry-backdrop,.course-card-art,.brand-sub')"),false);
 assert.equal(await js("document.querySelector('.site-footer').textContent"),'Chemistry');
 assert.equal(await js("localStorage.getItem('chemistry-theme-v1')"),'academic');
 await fits('Academic desktop');await shot('chemistry-academic-home-desktop');
 await go('course/84102');await shown('.academic-course-head');await shown('.topic-card');assert.equal(await js("!!document.querySelector('.hero')"),false);
 await go('course/84102/P14');await shown('.theory h3');
 const theory=await js("document.querySelector('article.theory').innerText");
 await size(390,880);await fits('Academic lesson at 390px');await shot('chemistry-academic-lesson-phone');
 await shown('.figure-block .fig-zoom');
 assert.ok(await js("document.querySelector('.fig-zoom').getBoundingClientRect().bottom<=document.querySelector('.fig-scroll').getBoundingClientRect().top"),'Academic phone zoom does not cover the art');
 await click('.topic-hero .source-trigger');await shown('.source-popover');
 assert.equal(await js("getComputedStyle(document.querySelector('.source-popover')).backgroundColor"),'rgb(45, 57, 67)');
 await until("Number(getComputedStyle(document.querySelector('.source-popover')).opacity)>=.99");await shot('chemistry-academic-tooltip-phone');await click('.source-close');
 await click('.theory .el-pill.concept-pill');await shown('.concept-card');
 assert.equal(await js("getComputedStyle(document.querySelector('.concept-card').closest('.el-card')).backgroundColor"),'rgb(45, 57, 67)');await click('.el-card-close');
 for(const route of ['', 'course/84102','course/84102/P14','references','tools']){
  await size(320,780);await go(route);await until("[...document.querySelectorAll('main')].some(el=>el.getAttribute('role')!=='status')");await fits('Academic at 320px '+route);
 }
 await go('course/84102/P14');await shown('.theory h3');
 await reloadDocument(call,js);await shown('.theory h3');
 assert.equal(await js('document.documentElement.dataset.theme'),'academic');assert.equal(await js("document.querySelector('meta[name=theme-color]').content"),'#131a20');
 await size(390,880);await click('.avatar-trigger');await shown('.theme-setting select');await shot('chemistry-theme-switcher-phone');await click('.avatar-trigger');
 await choose('classic');await fits('Classic lesson at 390px');
 assert.equal(await js("document.querySelector('article.theory').innerText"),theory,'switching keeps the actual lesson text');
 assert.equal(await progress(),initial,'theme switch does not write learning progress');
 await size(320,780);await fits('Classic lesson at 320px');
 // The assessment path page builds its own cards and its own strip. They take
 // the active theme's surface, ink and accent, and Classic keeps its paint.
 for(const [theme,surface] of [['classic','rgb(16, 24, 39)'],['academic','rgb(26, 34, 42)'],['scratchpad','rgb(255, 253, 244)']]){
  await choose(theme);
  for(const width of [320,390,1280]){
   await size(width,900);await go('course/84102/quiz-2');await shown('.prep-step .prep-step-name');
   assert.equal(await js("getComputedStyle(document.querySelector('.prep-step')).backgroundColor"),surface,`prep path step cards take the ${theme} surface at ${width}`);
   assert.ok(await readable('.prep-step-name,.prep-step-meta,.prep-step-state','.prep-step'),`prep path step text meets 4.5:1 on ${theme} at ${width}`);
   assert.ok(await readable('.prep-lead,.prep-page .topic-hero .eyebrow,.prep-extras a','.prep-page'),`prep path intro, eyebrow and links meet 4.5:1 on ${theme} at ${width}`);
   assert.ok(await readable('.prep-continue','.prep-continue'),`prep path button meets 4.5:1 on ${theme} at ${width}`);
   await fits(`prep path ${theme} at ${width}`);await shot(`chemistry-${theme}-prep-path-${width}`);
  }
  await size(390,880);await go('course/84102/P13');await shown('.prep-strip .prep-strip-next');
  assert.ok(await readable('.prep-strip-where,.prep-strip-next','.prep-strip'),`prep step strip meets 4.5:1 on ${theme}`);
  await fits(`prep strip ${theme} at 390`);await shot(`chemistry-${theme}-prep-strip-390`);
 }
 await choose('academic');await js('window.__setStubUser(null)');await shown('.auth-form');
 assert.equal(await js("document.querySelector('.landing-name').textContent"),'Chemistry');
 await size(390,850);await shot('chemistry-academic-sign-in-phone');
 assert.deepEqual(errors,[]);console.log('PASS Classic default, two themes, reload preference, unchanged course and lesson, account-menu selection, 320/390/1280 layouts and sign-in brand.');
}finally{ws?.close();chrome?.kill('SIGTERM');server.close();await rm(profile,{recursive:true,force:true,maxRetries:4,retryDelay:200});}
