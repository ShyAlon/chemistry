import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {once} from 'node:events';
import {readFile,mkdtemp,rm,writeFile,mkdir} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {launchChrome} from './launch-chrome.mjs';
import {reloadDocument} from './browser-page.mjs';
import {conceptPillMatches,conceptTextFields} from '../src/concept-terms.js';

const dist=path.resolve(process.env.DIST_DIR||'dist-test'),screens=process.env.CONCEPT_SCREENSHOTS;
if(screens)await mkdir(screens,{recursive:true});
const course='general-chemistry-2',prefix='/chemistry/';
let offline=false;
const server=createServer(async(req,res)=>{
 try{
  const p=new URL(req.url,'http://127.0.0.1').pathname;
  if(offline||!p.startsWith(prefix)){res.statusCode=503;return res.end()}
  const rel=decodeURIComponent(p.slice(prefix.length))||'index.html';
  const file=path.resolve(dist,rel);
  if(!file.startsWith(dist+path.sep)){res.statusCode=404;return res.end()}
  const data=await readFile(file);
  res.setHeader('Cache-Control','no-store');
  res.setHeader('Content-Type',({'.html':'text/html; charset=utf-8','.js':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.png':'image/png','.webmanifest':'application/manifest+json'})[path.extname(file)]||'application/octet-stream');
  return res.end(data);
 }catch{res.statusCode=404;res.end()}
});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const origin=`http://127.0.0.1:${server.address().port}`;
const profile=await mkdtemp(path.join(tmpdir(),'chem-concepts-'));
let ws,chrome,id=0;const pending=new Map(),exceptions=[];
const sorted=x=>[...x].sort();
const topics={};
for(const t of ['E8','E9'])topics[t]=JSON.parse(await readFile(new URL(`../src/content/${course}/topics/${t}.json`,import.meta.url),'utf8')).content;
const expected=(array,block)=>conceptTextFields(array,block).flatMap(({text})=>conceptPillMatches(text,course,block.conceptRefs).map(m=>m.form));
try{
 const launch=await launchChrome(profile);chrome=launch.chrome;
 const tabs=await (await fetch(`http://127.0.0.1:${new URL(launch.endpoint).port}/json/list`)).json();
 ws=new WebSocket(tabs.find(t=>t.type==='page').webSocketDebuggerUrl);await once(ws,'open');
 ws.addEventListener('message',e=>{
  const m=JSON.parse(e.data);
  if(m.method==='Runtime.exceptionThrown')exceptions.push(m.params.exceptionDetails.text);
  if(m.method==='Fetch.requestPaused'){
   const local=m.params.request.url.startsWith(origin+prefix);
   ws.send(JSON.stringify({id:++id,method:local?'Fetch.continueRequest':'Fetch.failRequest',params:{requestId:m.params.requestId,...(local?{}:{errorReason:'BlockedByClient'})}}));
  }
  if(m.id&&pending.has(m.id)){const [resolve,reject]=pending.get(m.id);pending.delete(m.id);m.error?reject(Error(JSON.stringify(m.error))):resolve(m.result)}
 });
 const call=(method,params={})=>new Promise((resolve,reject)=>{const n=++id;pending.set(n,[resolve,reject]);ws.send(JSON.stringify({id:n,method,params}))});
 const js=async expression=>{const r=await call('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error(JSON.stringify(r.exceptionDetails));return r.result.value};
 const wait=async expression=>{for(let i=0;i<160;i++){try{if(await js(expression))return}catch(e){if(!/context|undefined|null/i.test(e.message))throw e}await new Promise(r=>setTimeout(r,40))}throw Error('Not ready: '+expression)};
 const go=async(t,selector='.theory')=>{const hash=`course/${course}/${t}`;await call('Page.navigate',{url:origin+prefix+'#'+hash});await wait(`document.readyState==='complete'&&document.querySelector('.app')?.dataset.route===${JSON.stringify(hash)}&&!!document.querySelector(${JSON.stringify(selector)})`)};
 const click=selector=>js(`document.querySelector(${JSON.stringify(selector)}).click()`);
 const text=selector=>js(`Array.from(document.querySelectorAll(${JSON.stringify(selector)}),e=>e.textContent)`);
 const withinWidth=()=>js('document.documentElement.scrollWidth<=innerWidth+1');
 const shot=async name=>{if(!screens)return;await js('new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))');await writeFile(path.join(screens,name+'.png'),Buffer.from((await call('Page.captureScreenshot',{format:'png'})).data,'base64'))};
 const key=async (key,code=key)=>{const windowsVirtualKeyCode={Enter:13,Escape:27,Space:32}[code];const params={key,code,windowsVirtualKeyCode,nativeVirtualKeyCode:windowsVirtualKeyCode};await call('Input.dispatchKeyEvent',{type:'rawKeyDown',...params});await call('Input.dispatchKeyEvent',{type:'keyUp',...params})};
 const card='.el-card:has(.concept-card)';
 const trig=`[role=button].concept-pill`;
 const gibbs=[...topics.E9.theory.flatMap(b=>expected('theory',b))].find(x=>x.includes('גיבס'));
 const selectGibbs=`Array.from(document.querySelectorAll('.theory ${trig}')).find(e=>e.textContent===${JSON.stringify(gibbs)})`;
 const placetrigger=()=>js(`window.__pill=${selectGibbs};window.__pill.scrollIntoView({block:'center'});new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))`);
 const xy=()=>js(`(()=>{const r=window.__pill.getClientRects()[0];return {x:r.x+r.width/2,y:r.y+r.height/2}})()`);
 const checkCard=()=>js(`(()=>{const c=document.querySelector(${JSON.stringify(card)}),r=c.getBoundingClientRect();return r.x>=0&&r.y>=0&&r.right<=innerWidth+1&&r.bottom<=innerHeight+1&&c.scrollWidth<=c.clientWidth+1&&c.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))})()`);
 for(const d of ['Network','Runtime','Page'])await call(d+'.enable');
 await call('Fetch.enable',{patterns:[{urlPattern:'*'}]});
 for(const [width,height] of [[1280,900],[390,844],[320,844]]){
  await call('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:width<700});
  for(const t of ['E8','E9']){
   await go(t);
   assert.deepEqual(sorted(await text(`.theory ${trig}`)),sorted(topics[t].theory.flatMap(b=>expected('theory',b))),t+' theory exact forms');
   assert.ok(await withinWidth(),t+' theory fits '+width);
   assert.equal(await js(`!!document.querySelector('.theory :is(h3, a, table, figure, .display-math) ${trig}')`),false,'no pills in excluded theory elements');
   await click('.tabs button:nth-child(2)');await wait("!!document.querySelector('.worked')");
   assert.deepEqual(await text(`.worked ${trig}`),[],'no pills in unrevealed worked pages or prompts');
   for(const [i,b] of topics[t].worked.entries()){
    const want=expected('worked',b);if(!want.length)continue;
    const selector='#worked-'+(i+1);await click(selector+' > button');
    const got=await text(`${selector} .solution ${trig}`);
    assert.deepEqual(sorted(got),sorted(want),t+' worked '+(i+1)+' exact forms');
    assert.ok(await withinWidth(),t+' worked '+width);
   }
   await click('.tabs button:nth-child(3)');
   assert.deepEqual(await text(`.lesson-main ${trig}`),[],'no quiz pills');
  }
  await go('E9','.lesson-main');await click('.tabs button:nth-child(1)');await wait("!!document.querySelector('.theory')");await placetrigger();
  assert.ok(await js(`!!document.querySelector('.theory .el-pill-formula')`),'existing molecule pills still render');
  await shot('e9-prose-'+width);
  if(width>=700){
   await call('Input.dispatchMouseEvent',{type:'mouseMoved',...(await xy())});await wait(`!!document.querySelector(${JSON.stringify(card)})`);
   assert.ok(await checkCard());await call('Input.dispatchMouseEvent',{type:'mouseMoved',x:1,y:1});
   await wait(`!document.querySelector(${JSON.stringify(card)})`);
  }else{
   await call('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:1});
   await call('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[await xy()]});await call('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
   await wait(`!!document.querySelector(${JSON.stringify(card)})`);assert.ok(await checkCard());
   await click('.el-card:has(.concept-card) > .el-card-close');
   await call('Emulation.setTouchEmulationEnabled',{enabled:false});
  }
  await js('window.__pill.focus({preventScroll:true})');assert.ok(await js('document.activeElement===window.__pill&&window.__pill.isConnected'),'focus trigger before Enter');await key('Enter');await wait(`!!document.querySelector(${JSON.stringify(card)})`);
  assert.ok(await js(`document.activeElement===document.querySelector(${JSON.stringify(card)})`),'keyboard focus moves into card');
  assert.ok(await checkCard(),'card visible and in bounds '+width);await shot('e9-gibbs-card-'+width);
  await js('scrollBy(0,170)');await wait(`!!document.querySelector(${JSON.stringify(card)})`);assert.ok(await checkCard(),'open card follows scroll or stays docked');
  const [fromCard]=await text('.concept-card .concept-definition');
  await key('Escape');assert.ok(await js(`!document.querySelector(${JSON.stringify(card)})&&document.activeElement===window.__pill`),'Escape restores focus');
  await key(' ','Space');await wait(`!!document.querySelector(${JSON.stringify(card)})`);
  await click('.concept-card a');await wait(`location.hash.endsWith('/glossary/gibbs-energy')&&!!document.querySelector('#g-gibbs-energy')`);
  const [fromGlossary]=await text('#g-gibbs-energy dd p:not(.g-say)');assert.equal(fromCard,fromGlossary,'exact glossary definition at card deep link');
  for(const t of ['E2','E3']){await go(t);assert.deepEqual(await text(`.theory ${trig}`),[],'legacy untagged lesson stays plain')}
 }
 await wait('!!navigator.serviceWorker.controller');
 offline=true;await call('Network.emulateNetworkConditions',{offline:true,latency:0,downloadThroughput:0,uploadThroughput:0});
 await reloadDocument(call,js);await go('E9');await placetrigger();await js('window.__pill.click()');await wait(`!!document.querySelector(${JSON.stringify(card)})`);
 await click('.concept-card a');await wait(`location.hash.endsWith('/glossary/gibbs-energy')&&!!document.querySelector('#g-gibbs-energy')`);
 assert.deepEqual(exceptions,[]);
 console.log('Concept pills Chromium passed: exact E8/E9 spans, exclusions, legacy plain, molecule coexistence, mouse/touch/keyboard, focus/scroll/geometry at 320/390/1280, glossary equality and offline reload + navigation');
}finally{
 ws?.close();if(chrome){chrome.kill();await Promise.race([once(chrome,'close'),new Promise(r=>setTimeout(r,400))])}
 await rm(profile,{recursive:true,force:true,maxRetries:5});server.close();
}
