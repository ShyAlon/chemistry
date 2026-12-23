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
 const progress=()=>js(`JSON.stringify(Object.entries(localStorage).filter(([k])=>k.startsWith('spectra-account-progress-v1:')))`);
 await call('Page.enable');await call('Runtime.enable');
 await call('Page.addScriptToEvaluateOnNewDocument',{source:`if(navigator.serviceWorker)navigator.serviceWorker.register=()=>Promise.reject(Error('No service worker in this focused theme test'))`});
 await size(1280,930);await call('Page.navigate',{url:origin+'/chemistry/'});await shown('.course-picker-grid');
 await choose('scratchpad');
 assert.equal(await js('document.title'),'Chemistry');assert.equal(await js("getComputedStyle(document.documentElement).colorScheme"),'light');
 assert.equal(await js("localStorage.getItem('chemistry-theme-v1')"),'scratchpad');
 await fits('Scratchpad desktop');await shot('chemistry-scratchpad-home-desktop');
 await size(390,880);await fits('Scratchpad home phone');await shot('chemistry-scratchpad-home-phone');
 await go('course/84102');await shown('.academic-course-head');await fits('Scratchpad topic list phone');await shot('chemistry-scratchpad-course-phone');
 await go('course/84102/P14');await shown('.theory h3');await fits('Scratchpad lesson phone');await shot('chemistry-scratchpad-lesson-phone');
 await click('.topic-hero .source-trigger');await shown('.source-popover');
 assert.equal(await js("getComputedStyle(document.querySelector('.source-popover')).backgroundColor"),'rgb(255, 249, 223)');
 await until("Number(getComputedStyle(document.querySelector('.source-popover')).opacity)>=.99");await shot('chemistry-scratchpad-tooltip-phone');await click('.source-close');
 await click('.theory .el-pill.concept-pill');await shown('.concept-card');
 assert.equal(await js("getComputedStyle(document.querySelector('.concept-card').closest('.el-card')).backgroundColor"),'rgb(255, 249, 223)');await click('.el-card-close');
 await shown('figure.figure-block svg');await js("document.querySelector('.figure-block').scrollIntoView({block:'center'})");await shot('chemistry-scratchpad-diagram-phone');
 const figureAppearance=await js("getComputedStyle(document.querySelector('figure.figure-block')).backgroundColor");assert.equal(figureAppearance,'rgb(16, 24, 39)');
 await click('.fig-zoom');assert.equal(await js("document.querySelector('.fig-zoom').getAttribute('aria-expanded')"),'true');await click('.fig-zoom');
 assert.ok(await js("document.querySelector('.fig-zoom').getBoundingClientRect().bottom<=document.querySelector('.fig-scroll').getBoundingClientRect().top"),'Scratchpad phone zoom does not cover the art');
 await go('course/84102/P15');await shown('figcaption .el-pill-formula');await shown('.callout .el-pill-formula');
 assert.equal(await js("getComputedStyle(document.querySelector('.callout .el-pill-formula')).backgroundColor"),'rgb(237, 240, 252)','molecule chip on a light callout');
 assert.notEqual(await js("getComputedStyle(document.querySelector('figcaption .el-pill-formula')).backgroundColor"),'rgb(237, 240, 252)','figure caption keeps the dark palette');
 await size(320,800);await fits('Scratchpad figures at 320');
 await go('course/solid-state/SS3');await shown('.theory-table');await js("document.querySelector('.theory-table').scrollIntoView({block:'center'})");await fits('Scratchpad theory table at 320');await shot('chemistry-scratchpad-table-phone');
 await go('course/84102/P14');await shown('.theory h3');await reloadDocument(call,js);await shown('.theory h3');
 assert.equal(await js('document.documentElement.dataset.theme'),'scratchpad');assert.equal(await js("document.querySelector('meta[name=theme-color]').content"),'#f8dc62');
 const readable=(selector,backgroundSelector=selector)=>js(`(()=>{
  const l=c=>{const rgb=c.match(/\\d+/g).slice(0,3).map(n=>Number(n)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);return rgb[0]*.2126+rgb[1]*.7152+rgb[2]*.0722};
  const b=${JSON.stringify(backgroundSelector)},samples=[...document.querySelectorAll(${JSON.stringify(selector)})];
  return samples.length>0&&samples.every(el=>{let bg=el.closest(b);while(bg&&getComputedStyle(bg).backgroundColor==='rgba(0, 0, 0, 0)')bg=bg.parentElement;const a=l(getComputedStyle(el).color),z=l(getComputedStyle(bg).backgroundColor);return (Math.max(a,z)+.05)/(Math.min(a,z)+.05)>=4.5});
 })()`);
 for(const width of [1418,390]){
  await size(width,900);await go('course/84102');await shown('.topic-card h3 .el-pill');
  const pills=await js("[...document.querySelectorAll('.topic-card h3 .el-pill')].map(el=>el.textContent.trim())");
  assert.ok(['NO','CO','NO⁺','HF'].every(f=>pills.includes(f)),'molecule title pills are present');
  assert.ok(await readable('.topic-card h3 .el-pill'),'topic-list molecule pills meet 4.5:1 at '+width);
  await go('references/formulas/84102');await shown('#ref-P2 dd .chip');await fits('Scratchpad formula cards at '+width);
  const cards=()=>Promise.all([readable('#ref-P1 > h2,#ref-P1 .ref-items > div > dt,#ref-P2 > h2,#ref-P2 .ref-items > div > dt','.ref-topic'),readable('#ref-P1 dd .chip,#ref-P2 dd .chip')]);
  assert.ok((await cards()).every(Boolean),'P1/P2 headings, labels and formula chips meet 4.5:1 at '+width);
  await reloadDocument(call,js);await shown('#ref-P2 dd .chip');
  assert.equal(await js('document.documentElement.dataset.theme'),'scratchpad');
  assert.ok((await cards()).every(Boolean),'formula-card contrast survives refresh at '+width);
 }
 await go('course/84102/P1');await shown('.topic-page .tabs button:nth-child(4)');await click('.topic-page .tabs button:nth-child(4)');await shown('.topic-formulas .ref-items > div > dt');
 assert.ok(await readable('.topic-formulas .ref-items > div > dt','.ref-topic'),'lesson formula labels remain readable on the shared dark info card');
 await choose('academic');assert.equal(await js("getComputedStyle(document.documentElement).colorScheme"),'dark');await choose('classic');
 assert.deepEqual(errors,[]);console.log('Scratchpad passes theme persistence, unchanged switchover, light shell, figure and table rendering, zoom and page fit.');
}finally{ws?.close();chrome?.kill('SIGTERM');server.close();await rm(profile,{recursive:true,force:true,maxRetries:4,retryDelay:200});}
