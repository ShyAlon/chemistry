import {deepTest} from './lib/test-lanes.mjs';
import {reloadDocument} from './browser-page.mjs';
import {buildManifest,toView} from '../src/progress-model.js';
import {sessions as progressSessions} from '../src/practice-sessions.js';
import catalogueSource from '#catalogue';
import {spawn} from 'node:child_process';
import {launchChrome} from './launch-chrome.mjs';
import {createServer} from 'node:http';
import {readFile,mkdir,mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import assert from 'node:assert/strict';
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {bidiElement} from '../src/bidi-react.js';
import {DisplayMath} from '../src/scientific-text.js';
import {loadStyles} from './lib/load-styles.mjs';

// Real Chromium, local build only: no external network, models, databases or accounts.
const root=path.resolve(new URL('..',import.meta.url).pathname);
const screenshots=process.env.SCREENSHOTS;
if(screenshots)await mkdir(screenshots,{recursive:true});
const data=structuredClone(catalogueSource);
const exact=data.courses[0].topics[0].content.theory.find(p=>p.text?.startsWith('החריגים Cr')).text;
const fixture=renderToStaticMarkup(React.createElement('html',{dir:'rtl',lang:'he'},
 React.createElement('head',null,React.createElement('meta',{charSet:'utf-8'}),React.createElement('style',null,await loadStyles(root))),
 React.createElement('body',null,React.createElement('article',{className:'theory panel',style:{margin:24}},
 bidiElement('p',{id:'exact'},exact),
 bidiElement('p',null,'נתון: ΔH_vap = 40.7 kJ/mol; T_1 = 300 K; x_A = 0.25; P°_A = 80 kPa'),
 React.createElement('div',{className:'solution',style:{width:250}},bidiElement('p',{id:'temperature'},'ΔT_b=0.512·0.200=0.1024°C, ולכן טמפרטורת הרתיחה עולה.')),
 React.createElement(DisplayMath,{text:'ln(P₂/P₁) = (ΔH_vap/R)·(1/T₁ − 1/T₂)'})))));
const server=createServer(async(req,res)=>{
 if(req.url==='/chemistry/__fixture'){res.setHeader('Content-Type','text/html; charset=utf-8');return res.end(fixture)}
 try{const file=path.join(root,process.env.DIST_DIR||'dist',decodeURIComponent(req.url.split('?')[0]).replace(/^\/chemistry\//,'')||'index.html');
 res.setHeader('Content-Type',({'.html':'text/html','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.png':'image/png'})[path.extname(file)]||'application/octet-stream');res.end(await readFile(file));
 }catch{res.statusCode=404;res.end('Not found')}
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const origin=`http://127.0.0.1:${server.address().port}`;
const profile=await mkdtemp(path.join(tmpdir(),'chem-browser-'));
const {chrome,endpoint}=await launchChrome(profile);
let ws;
try{
 const port=new URL(endpoint).port;
 const tabs=await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
 ws=new WebSocket(tabs.find(t=>t.type==='page').webSocketDebuggerUrl);
 await new Promise(r=>ws.addEventListener('open',r,{once:true}));
 let id=0;const pending=new Map();
 ws.addEventListener('message',e=>{const m=JSON.parse(e.data);if(m.method==='Fetch.requestPaused'){const p=m.params;ws.send(JSON.stringify({id:++id,method:p.request.url.startsWith(origin+'/')?'Fetch.continueRequest':'Fetch.failRequest',params:p.request.url.startsWith(origin+'/')?{requestId:p.requestId}:{requestId:p.requestId,errorReason:'BlockedByClient'}}));}if(m.method==='Runtime.exceptionThrown')console.error(JSON.stringify(m.params));if(m.id){const [resolve,reject]=pending.get(m.id)||[];pending.delete(m.id);m.error?reject?.(Error(JSON.stringify(m.error))):resolve?.(m.result)}});
 const call=(method,params={})=>new Promise((resolve,reject)=>{const n=++id;pending.set(n,[resolve,reject]);ws.send(JSON.stringify({id:n,method,params}))});
 const js=async expression=>{const r=await call('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error(JSON.stringify(r.exceptionDetails));return r.result.value};
 const ready=async selector=>{for(let i=0;i<100;i++){if(await js(`document.readyState==='complete' && !!document.querySelector(${JSON.stringify(selector)})`)){await js('new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))');return;}await new Promise(r=>setTimeout(r,50))}throw Error('Missing '+selector)};
 const shot=async name=>{if(screenshots){await js(`Promise.all((document.querySelector(".source-popover")?.getAnimations()||[]).map(a=>a.finished.catch(()=>{})))`);const r=await call('Page.captureScreenshot',{format:'png',captureBeyondViewport:false});await (await import('node:fs/promises')).writeFile(path.join(screenshots,name+'.png'),Buffer.from(r.data,'base64'))}};
 // Check the actual compiled Scratchpad palette, including a saved card after submit.
 const cardColors=()=>js(`(() => {
  const luminance=color=>{
   const rgb=color.match(/[0-9.]+/g).map(Number);
   if(rgb.length!==3)return null;
   return rgb.map(v=>v/255).map(s=>s<=.04045?s/12.92:((s+.055)/1.055)**2.4)
    .reduce((total,v,i)=>total+v*[.2126,.7152,.0722][i],0);
  };
  const ratio=(ink,paper)=>{
   const a=luminance(ink),b=luminance(paper);
   return a===null||b===null?0:(Math.max(a,b)+.05)/(Math.min(a,b)+.05);
  };
  return [...document.querySelectorAll('.practice-session-card,.practice-page>.cal-list')].flatMap(card=>{
   const fill=getComputedStyle(card).backgroundColor;
   return [...card.querySelectorAll('h2,p,.primary,summary')].filter(target=>target.getClientRects().length).map(target=>{
    const css=getComputedStyle(target),button=target.matches('.primary');
    return {kind:target.className||target.tagName,contrast:ratio(css.color,button?css.backgroundColor:fill)};
   });
  });
 })()`);
 const checkScratchpad=async (width,saved=false)=>{
  await js(`localStorage.setItem('chemistry-theme-v1','scratchpad')`);
  await reloadDocument(call,js);await ready('.practice-session-grid');
  assert.equal(await js('document.documentElement.dataset.theme'),'scratchpad');
  assert.ok(await js(`!!document.querySelector('main.mixed-practice-page > .practice-session-grid')`),'Only the mixed-practice list opts into its scoped palette');
  if(saved){
   await js(`document.querySelector('.practice-page>.cal-list summary').click()`);
   await shot('practice-scratchpad-calibration-'+width);
  }
  const colors=await cardColors();
  assert.equal(colors.filter(c=>c.kind==='H2').length,8);
  assert.equal(colors.filter(c=>c.kind==='primary').length,8);
  if(saved){
   assert.ok(colors.some(c=>c.kind==='practice-saved'),'Saved-score text is measured');
   assert.ok(colors.some(c=>c.kind==='SUMMARY'),'Calibration disclosure is measured');
   await js(`document.querySelector('.practice-page>.cal-list summary').click();scrollTo(0,document.querySelector('.practice-session-card').offsetTop-140)`);
   assert.ok(await js(`document.querySelector('.practice-saved + .primary')?.textContent==='ניסיון נוסף'`),'Retry button is present');
  }
  await shot('practice-scratchpad-'+(saved?'saved-':'')+width);
  assert.ok(colors.every(c=>c.contrast>=4.5),`Scratchpad practice cards at ${width}px: ${JSON.stringify(colors)}`);
  console.log(`Scratchpad practice cards at ${width}px${saved?' with saved scores':''}: ${Math.min(...colors.map(c=>c.contrast)).toFixed(2)}:1 minimum text contrast`);
  await js(`localStorage.removeItem('chemistry-theme-v1')`);
  await reloadDocument(call,js);await ready('.practice-session-grid');
 };
 await call('Fetch.enable',{patterns:[{urlPattern:'*'}]});
 await call('Network.enable');await call('Runtime.enable');await call('Page.enable');await call('Page.addScriptToEvaluateOnNewDocument',{source:`if(navigator.serviceWorker)navigator.serviceWorker.register=()=>Promise.reject(new Error('Workers tested by dedicated PWA suite'))`});
 

 const {sessions}=await import('../src/practice-sessions.js');
 const fullStudy=deepTest('study');
 const testedSessions=fullStudy?sessions:sessions.slice(0,1);
 for(const width of [320,390,1280]){
  await call('Emulation.setDeviceMetricsOverride',{width,height:844,deviceScaleFactor:1,mobile:false});
  await call('Page.navigate',{url:origin+'/chemistry/index.html#course/84102/practice'});await ready('.practice-session-grid');
  assert.equal(await js(`document.querySelectorAll('.practice-session-card').length`),8);
  assert.ok(await js('document.documentElement.scrollWidth<=innerWidth+1'));
  await shot('practice-sessions-'+width);
  await checkScratchpad(width);
  if(width!==390)continue;
  const prior='{"P7":{"complete":true,"score":7,"answers":{"keep":{"correct":true}}}}';
  await js(`localStorage.setItem('spectra-course-84102-progress-v1',${JSON.stringify(prior)})`);
  await reloadDocument(call,js);await ready('.practice-session-grid');
  for(const [si,s] of testedSessions.entries()){
   await js(`document.querySelectorAll('.practice-session-card button')[${si}].click()`);await ready('.practice-question');
   assert.equal(await js(`document.querySelectorAll('.practice-question').length`),10);
   assert.equal(await js(`document.querySelector('.practice-submit .primary').disabled`),true);
   assert.equal(await js(`document.querySelectorAll('.practice-question .feedback').length`),0,'No key before submit');
   assert.equal(await js(`document.querySelectorAll('.cal-tap').length`),0,'Confidence tap only appears once an answer is chosen');
   for(let i=0;i<10;i++){
    // First session deliberately includes one wrong answer; others all correct.
    const pick=si===0&&i===0?(s.questions[i].correct+1)%4:s.questions[i].correct;
    await js(`document.querySelectorAll('.practice-question')[${i}].querySelectorAll('.choices button')[${pick}].click()`);
    // Calibration: session 1 marks the wrong answer "sure" and question 2 "unsure"; every other question stays unmarked.
    if(si===0&&(i===0||i===1))await js(`document.querySelectorAll('.practice-question')[${i}].querySelectorAll('.cal-tap button')[${i===0?0:1}].click()`);
   }
   if(si===0){assert.equal(await js(`document.querySelectorAll('.cal-tap').length`),10);assert.equal(await js(`document.querySelectorAll('.cal-tap button[aria-pressed=true]').length`),2);assert.ok(await js(`[...document.querySelectorAll('.cal-tap button')].every(b=>b.getBoundingClientRect().height>=44)`),'tap targets are at least 44px');}
   assert.equal(await js(`document.querySelector('.practice-submit .primary').disabled`),false);
   if(si===0){await js(`document.querySelector('.practice-question').scrollIntoView({block:'start'})`);await shot('practice-question-390');}
   await js(`document.querySelector('.practice-submit .primary').click()`);await ready('.practice-question .feedback');
   assert.ok(await js(`document.querySelector('.practice-counter').textContent.includes('${si===0?'9':'10'}/10')`));
   assert.equal(await js(`document.querySelectorAll('.practice-question .feedback a').length`),10);
   assert.equal(await js(`document.querySelectorAll('.cal-badge').length`),si===0?1:0,'Badge only on the sure-and-wrong question');
   assert.equal(await js(`document.querySelectorAll('.cal-tap').length`),0,'Taps are gone after reveal');
   assert.ok(await js('document.documentElement.scrollWidth<=innerWidth+1'));
   await ready('.progress-state[data-state="saved"]');
   const cache=JSON.parse(await js(`localStorage.getItem('spectra-account-progress-v1:stub-learner:cache')`));
   const stored=toView(cache.records,buildManifest('stub-learner',data.courses.map(c=>({...c,topics:c.topics.map(t=>({...t,...t.content}))})),progressSessions))['84102'];
   assert.equal(await js(`localStorage.getItem('spectra-course-84102-progress-v1')`),prior,'Unowned legacy answers untouched');assert.equal(stored.P7,undefined,'Legacy data not assigned to account');assert.equal(stored._practice[s.id].score,si===0?9:10);
   if(si===0){await js(`document.querySelector('.practice-question .feedback').scrollIntoView({block:'center'})`);await shot('practice-feedback-390');}
   await js(`document.querySelector('.practice-session-heading button').click()`);await ready('.practice-session-grid');
  }
  await reloadDocument(call,js);await ready('.practice-session-grid');assert.equal(await js(`document.querySelectorAll('.practice-saved').length`),testedSessions.length);
  assert.equal(await js(`document.querySelector('.cal-list summary').textContent.includes('(1)')`),true,'Confident-but-wrong list survives a reload');
  const log=JSON.parse(await js(`localStorage.getItem('chem.calibration.v1.stub-learner')`));assert.equal(log.e.length,2);assert.deepEqual(log.e.map(e=>[e.c,e.ok]),[[1,0],[0,1]]);
  // Sync: both outcomes reach the account store, and a device with an empty local log gets them back.
  for(let n=0;n<50&&(await js(`JSON.parse(sessionStorage.getItem('stub-progress-cloud')||'[]').filter(([p])=>p.includes('/calibration/')).length`))<2;n++)await new Promise(r=>setTimeout(r,100));
  assert.equal(await js(`JSON.parse(sessionStorage.getItem('stub-progress-cloud')||'[]').filter(([p])=>p.includes('/calibration/')).length`),2,'calibration outcomes stored per item in the account');
  await js(`localStorage.removeItem('chem.calibration.v1.stub-learner');localStorage.removeItem('chem.calibration.v1.stub-learner.synced')`);await reloadDocument(call,js);await ready('.practice-session-grid');
  for(let n=0;n<50&&!(await js(`!!document.querySelector('.cal-list summary')&&document.querySelector('.cal-list summary').textContent.includes('(1)')`));n++)await new Promise(r=>setTimeout(r,100));
  assert.equal(await js(`document.querySelector('.cal-list summary').textContent.includes('(1)')`),true,'second device restores the list from the account');
  assert.equal(await js(`document.querySelector('.cal-list').open`),false);await js(`document.querySelector('.cal-list summary').click()`);assert.ok(await js(`document.querySelector('.cal-list li').textContent.includes('התשובה הנכונה')`));
  assert.ok(await js('document.documentElement.scrollWidth<=innerWidth+1'));await shot('practice-calibration-list-390');
  await shot('practice-saved-sessions-390');
  await checkScratchpad(390,true);
  await call('Page.navigate',{url:origin+'/chemistry/index.html#course/84102'});await ready('.action-bar');
  // The quiz-1 practice link is one of the course's secondary links, not a chip.
  const practiceLink='.action-bar a[href="#course/84102/practice"],.action-secondary a[href="#course/84102/practice"]';
  assert.ok(await js(`!!document.querySelector(${JSON.stringify(practiceLink)})`),'the course page links the practice sessions');
  await js(`document.querySelector(${JSON.stringify(practiceLink)}).click()`);await ready('.practice-session-grid');
 }
 // Related routes reuse the list/card classes but must not opt into the 84102 palette.
 await js(`localStorage.setItem('chemistry-theme-v1','scratchpad')`);
 await reloadDocument(call,js);await ready('.practice-session-grid');
 for(const width of [390,1280]){
  await call('Emulation.setDeviceMetricsOverride',{width,height:844,deviceScaleFactor:1,mobile:false});
  for(const route of ['practice','mock-exam']){
   await call('Page.navigate',{url:origin+'/chemistry/index.html#course/84101/'+route});
   await ready(route==='practice'?'.practice-session-card .exercise-index':'.practice-session-grid[aria-label="מבחנים"]');
   assert.equal(await js('document.documentElement.dataset.theme'),'scratchpad');
   assert.equal(await js(`document.querySelectorAll('.mixed-practice-page').length`),0,`84101 ${route} does not opt in`);
   await shot('scratchpad-unaffected-84101-'+route+'-'+width);
  }
 }
 console.log('Practice browser PASSED: 320/390/1280 layouts; '+testedSessions.length+'/'+sessions.length+' sessions taken and saved; scoring, explanations, progress and calibration reloaded.');
}finally{ws?.close();chrome.kill('SIGTERM');server.close();await rm(profile,{recursive:true,force:true,maxRetries:4,retryDelay:300})}
