import {launchChrome} from './launch-chrome.mjs';
import {createServer} from 'node:http';
import {readFile,mkdir,mkdtemp,writeFile,rm} from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {guideConceptFields} from './concept-coverage.mjs';
import {guideConceptBrowserProof} from './guide-concept-browser-proof.mjs';
import {guide} from '../src/solid-state-quiz2.js';

const dist=path.resolve(process.env.DIST_DIR||'dist-test');
const screenshots=process.env.QUIZ2_SCREENSHOTS;
if(screenshots)await mkdir(screenshots,{recursive:true});
const server=createServer(async(req,res)=>{try{
 const url=new URL(req.url,'http://local');const file=path.resolve(dist,decodeURIComponent(url.pathname).replace(/^\/chemistry\//,'')||'index.html');
 if(!file.startsWith(dist+path.sep))throw Error('outside build');
 res.setHeader('Content-Type',({'.html':'text/html; charset=utf-8','.js':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp'})[path.extname(file)]||'application/octet-stream');res.end(await readFile(file));
 }catch{res.statusCode=404;res.end('Not found')}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const origin=`http://127.0.0.1:${server.address().port}`,profile=await mkdtemp('/tmp/quiz2-browser-');
const {chrome,endpoint}=await launchChrome(profile,{loopbackOnly:true});let ws;
try{
 const tabs=await(await fetch(`http://127.0.0.1:${new URL(endpoint).port}/json/list`)).json();
 ws=new WebSocket(tabs.find(t=>t.type==='page').webSocketDebuggerUrl);await new Promise(r=>ws.addEventListener('open',r,{once:true}));let id=0;const pending=new Map(),errors=[],external=[];
 ws.addEventListener('message',e=>{const m=JSON.parse(e.data);
  if(m.method==='Runtime.consoleAPICalled'&&m.params.type==='error')errors.push(...m.params.args.map(x=>x.description||x.value));
  if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails.exception?.description||m.params.exceptionDetails.text);
  if(m.method==='Fetch.requestPaused'){const p=m.params,local=p.request.url.startsWith(origin+'/');if(!local)external.push(p.request.url);ws.send(JSON.stringify({id:++id,method:local?'Fetch.continueRequest':'Fetch.failRequest',params:local?{requestId:p.requestId}:{requestId:p.requestId,errorReason:'BlockedByClient'}}))}
  if(m.id){const pair=pending.get(m.id);pending.delete(m.id);if(pair)m.error?pair[1](Error(JSON.stringify(m.error))):pair[0](m.result)}
 });
 const call=(method,params={})=>new Promise((r,j)=>{const n=++id;pending.set(n,[r,j]);ws.send(JSON.stringify({id:n,method,params}))});
 const js=async expression=>{const r=await call('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error(JSON.stringify(r.exceptionDetails));return r.result.value};
 const proof=guideConceptBrowserProof(js,guideConceptFields('solid-state',guide),{course:'solid-state'});
 const until=async(expression,label=expression)=>{for(let i=0;i<120;i++){try{if(await js(expression))return}catch(e){if(!/Execution context|Cannot find context/.test(e.message))throw e}await new Promise(r=>setTimeout(r,40))}throw Error('Timeout: '+label+(errors.length?'\n'+errors.join('\n'):''))};
 const route=async suffix=>{await js(`location.hash=${JSON.stringify('course/solid-state/'+suffix)}`);await until(`document.querySelector('.app')?.dataset.route===${JSON.stringify('course/solid-state/'+suffix)}`);};
 const noOverflow=async label=>assert.ok(await js('document.documentElement.scrollWidth<=innerWidth+1'),label+' overflow');
 const shot=async name=>{if(screenshots){const s=await call('Page.captureScreenshot',{format:'png'});await writeFile(path.join(screenshots,name+'.png'),Buffer.from(s.data,'base64'))}};
 await call('Page.enable');await call('Runtime.enable');await call('Fetch.enable',{patterns:[{urlPattern:'*'}]});
 await call('Page.addScriptToEvaluateOnNewDocument',{source:`if(navigator.serviceWorker)navigator.serviceWorker.register=()=>Promise.reject(new Error('Worker isolated for browser tests'));`});
 await call('Page.navigate',{url:origin+'/chemistry/index.html#course/solid-state'});
 await until(`!!document.querySelector('a[href="#course/solid-state/quiz-2"]')`);
 const saved=await js(`localStorage.getItem('spectra-account-progress-v1:stub-learner:cache')`);
 await js(`document.querySelector('a[href="#course/solid-state/quiz-2"]').click()`);
 await until(`!!document.querySelector('.sq2-page .theory-reader')`);
 assert.ok(await js(`document.querySelectorAll('.sq2-page .concept-pill').length>3`));
 assert.ok(await js(`[...document.querySelectorAll('.sq2-page .el-pill-formula')].some(p=>p.textContent==='CdS')`),'chemical formula pill');
 await js(`document.querySelector('.sq2-page .concept-pill').focus()`);
 await call('Input.dispatchKeyEvent',{type:'keyDown',key:'Enter',code:'Enter',windowsVirtualKeyCode:13});await call('Input.dispatchKeyEvent',{type:'keyUp',key:'Enter',code:'Enter',windowsVirtualKeyCode:13});
 await until(`!!document.querySelector('.el-card[role="dialog"] .concept-card a[href*="glossary"]')`);
 await call('Input.dispatchKeyEvent',{type:'keyDown',key:'Escape',code:'Escape',windowsVirtualKeyCode:27});
 await until(`!document.querySelector('.el-card')`);
 await js(`document.querySelector('.sq2-page .formula-face [tabindex]').focus()`);await until(`!!document.querySelector('.sq2-page .formula-tip.open')`);
 assert.ok(await js(`document.querySelector('.sq2-page .formula-tip.open .formula-explanation').textContent.includes('אנרגיית הפוטון')`));
 await js(`document.querySelector('#sq2-wave').focus()`);await call('Input.dispatchKeyEvent',{type:'keyDown',key:'ArrowRight',code:'ArrowRight',windowsVirtualKeyCode:39});
 assert.equal(await js(`Number(document.querySelector('#sq2-wave').value)`),guide.values.photonWavelength+1);
 await js(`(()=>{const r=document.querySelector('#sq2-wave');const setter=Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set;setter.call(r,'450');r.dispatchEvent(new Event('input',{bubbles:true}));})()`);
 await until(`document.querySelector('.sq2-explorer [role="status"]').textContent.includes('מספיקה למעבר')`);
 await js(`document.querySelector('.sq2-chapter .source-trigger').click()`);await until(`!!document.querySelector('.source-popover[role="dialog"]')`);
 assert.ok(await js(`document.querySelector('.source-popover').textContent.includes('19 תרגילים')`));await js(`document.querySelector('.source-close').click()`);
 for(const width of [320,390,1280]){
  await call('Emulation.setDeviceMetricsOverride',{width,height:950,deviceScaleFactor:1,mobile:width<600});
  for(const section of ['optics','doping','planes','diffraction']){
   await route('quiz-2/'+section);await until(`!!document.querySelector('.sq2-page .theory-reader') && document.querySelector('.sq2-chapters [aria-current="page"]').getAttribute('href').endsWith('/'+${JSON.stringify(section)})`);
   if(width===1280)await proof.check(f=>f.key==='intro'||f.key.startsWith(section+'/theory/'),'chapter '+section);
   await noOverflow(section+' '+width);
   assert.ok(await js(`document.querySelectorAll('.sq2-page .concept-pill').length>0`));
   const clipped=await js(`(()=>[...document.querySelectorAll('.sq2-page svg text')].filter(t=>{if(!t.getClientRects().length)return false;const b=t.getBBox(),v=t.ownerSVGElement.viewBox.baseVal;return b.x<v.x-1||b.y<v.y-1||b.x+b.width>v.x+v.width+1||b.y+b.height>v.y+v.height+1}).map(t=>t.textContent))()`);
   assert.deepEqual(clipped,[],section+' clipped SVG labels');
   if(width===390&&section==='doping'){
    await js(`document.querySelector('.sq2-page .concept-pill').click()`);await until(`!!document.querySelector('.el-card')`);
    assert.ok(await js(`(()=>{const r=document.querySelector('.el-card').getBoundingClientRect();return r.left>=0&&r.right<=innerWidth+1})()`),'mobile concept card fits');
    await js(`document.querySelector('.el-card-close').click()`);
   }
   if(section==='planes'){
    await js(`document.querySelector('.sq2-page .fig-zoom').click()`);assert.ok(await js(`!!document.querySelector('.sq2-page .figure-block.zoomed')`));await noOverflow('zoom '+width);await js(`document.querySelector('.sq2-page .fig-zoom').click()`);
   }
   if(screenshots){await js(`document.querySelector(${JSON.stringify(width<600&&section==='planes'?'.sq2-planes-small svg:first-child':'.sq2-page .figure-block')})?.scrollIntoView({block:'center'})`);await shot(section+'-'+width)}
  }
 }
 await call('Emulation.setDeviceMetricsOverride',{width:390,height:950,deviceScaleFactor:1,mobile:true});
 for(const q of guide.questions){
  await route('quiz-2/solutions/'+q.id);await until(`document.querySelector('.sq2-question .exercise-index')?.textContent.endsWith('· '+${q.id})`);
  assert.ok(await js(`!document.querySelector('#sq2-solution')`),'no answer leak '+q.id);
  assert.equal(await js(`document.querySelectorAll('.sq2-prompt .concept-pill').length`),0,'no concept pills in prompt');
  await js(`document.querySelector('.sq2-question>button').click()`);await until(`!!document.querySelector('#sq2-solution')`);
  assert.ok((await js(`document.querySelector('#sq2-solution').textContent`)).length>50);
  await noOverflow('solution '+q.id);
  await proof.check(f=>f.key.startsWith('solutions/'+q.id+'/'),'solution '+q.id);
  if(q.id===13){assert.equal(await js(`document.querySelectorAll('.sq2-question>.theory-table-block tbody tr').length`),7);if(screenshots){await js(`document.querySelector('#sq2-solution .theory-table-block').scrollIntoView({block:'center'})`);await shot('solution-13-390')}}
  if(q.id===19&&screenshots){await js(`document.querySelector('#sq2-solution').scrollIntoView({block:'center'})`);await shot('solution-19-390')}
  await js(`document.querySelector('.sq2-question>button').click()`);assert.ok(await js(`!document.querySelector('#sq2-solution')`));
 }
 for(const q of guide.practice){await route('quiz-2/practice/'+q.id);await until(`document.querySelector('.sq2-question .exercise-index')?.textContent.endsWith('· '+${q.id})`);await js(`document.querySelector('.sq2-question>button').click()`);await until(`!!document.querySelector('#sq2-solution')`);await proof.check(f=>f.key.startsWith('practice/'+q.id+'/'),'practice '+q.id)}
 await route('quiz-2/recall');await until(`!!document.querySelector('.sq2-page .theory-table-block')`);await noOverflow('recall');
 await proof.check(f=>f.key.startsWith('recall/'),'recall prose');
 proof.complete();
 await route('SS8');await until(`!!document.querySelector('.sq2-topic-link a')`);assert.match(await js(`document.querySelector('.sq2-topic-link a').getAttribute('href')`),/quiz-2\/doping$/);
 await route('exercises');await until(`!!document.querySelector('#cx-quiz2')`);assert.equal(await js(`document.querySelectorAll('#cx-quiz2 .cx-row a[href*="quiz-2/solutions/"]').length`),19);
 // This stubbed browser has no registered worker. Verify already-loaded guide navigation without networking; the PWA gate covers persistent worker cache behavior.
 await route('quiz-2/diffraction');await until(`!!document.querySelector('.sq2-page .theory-reader')`);
 await call('Network.enable');await call('Network.emulateNetworkConditions',{offline:true,latency:0,downloadThroughput:0,uploadThroughput:0});
 await route('quiz-2/planes');await until(`!!document.querySelector('.sq2-page .figure-block')`);assert.ok(await js(`document.querySelector('.sq2-page').textContent.includes('מדדי מילר')`));
 assert.equal(await js(`localStorage.getItem('spectra-account-progress-v1:stub-learner:cache')`),saved,'guide leaves account progress untouched');
 assert.deepEqual(errors,[]);assert.deepEqual(external,[]);
 console.log('QUIZ 2 PASSED: course and lesson links; 19 exercise links; 4 chapters at 320/390/1280; concept/chemical pills; keyboard formula tooltip; source popup; slider; diagram zoom; 19 solution reveals and hides; 12 self-tests; already-loaded guide navigation with networking disabled; unchanged progress.');
}finally{
 ws?.close();chrome.kill('SIGKILL');server.closeAllConnections();await new Promise(r=>server.close(r));await rm(profile,{recursive:true,force:true,maxRetries:5,retryDelay:100});
}
