// Rendered review of expanded Solid State lessons and original worked additions.
import {launchChrome} from './launch-chrome.mjs';
import catalogue from '#catalogue';
import {normalizeSuperscripts} from '../src/superscripts.js';
import {createServer} from 'node:http';
import {once} from 'node:events';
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
 const normalize=text=>text.replace(/[\s\u200b-\u200f\u2060-\u2069]/gu,'');
 // DOM textContent flattens <sup> runs; normalize the authored side the same way.
 const expectedText=text=>normalize(normalizeSuperscripts(text).replace(/\^\{([^{}]*)\}/gu,'$1'));
 const topics=catalogue.courses.find(c=>c.id==='solid-state').topics;
 const errors=[];ws.addEventListener('message',e=>{const m=JSON.parse(e.data);if(m.method==='Runtime.exceptionThrown')errors.push(m.params)});
 const noOverflow=async label=>{
  const geometry=await js(`({page:document.documentElement.scrollWidth,width:innerWidth})`);
  assert.ok(geometry.page<=geometry.width+1,label+' '+JSON.stringify(geometry));
 };
 for(const width of [320,390,1280]){
  await call('Emulation.setDeviceMetricsOverride',{width,height:900,deviceScaleFactor:1,mobile:width<600});
  for(const topic of topics){
   await call('Page.navigate',{url:`${origin}/chemistry/?expansion=${width}#course/solid-state/${topic.id}`});
   await until(`document.querySelector('.app')?.dataset.route==='course/solid-state/${topic.id}'&&document.querySelector('.topic-hero .eyebrow bdi')?.textContent==='${topic.id}'&&!!document.querySelector('.theory')`);
   const paragraphs=topic.content.theory.filter(b=>b.id.includes('-depth-'));
   const shown=(await js(`[...document.querySelectorAll('.theory p')].map(p=>p.textContent)`)).map(normalize);
   for(const p of paragraphs)assert.ok(shown.includes(expectedText(p.text)),topic.id+' missing full explanation '+p.id);
   if(topic.id==='SS7')assert.equal(await js(`[...document.querySelectorAll('.theory p')].find(p=>p.textContent.includes('S/cm')&&p.textContent.includes('S/m'))?.querySelectorAll('sup').length`),2,'negative density powers are rendered as superscripts');
   assert.equal(await js(`document.querySelectorAll('.theory table').length`),topic.content.theory.filter(b=>b.table).length);
   await noOverflow(topic.id+' theory '+width);
   if(topic.id==='SS7'&&width===390&&screenshots){
    await js(`[...document.querySelectorAll('.theory p')].find(p=>p.textContent.includes('S/cm')&&p.textContent.includes('S/m')).scrollIntoView({block:'center',behavior:'instant'})`);
    await shot('SS7-density-units-390');
   }
   if(['SS3','SS7','SS11'].includes(topic.id)){
    const start=topic.content.theory.find(b=>b.id.includes('-depth-')).text.slice(0,24);
    await js(`(()=>{const el=[...document.querySelectorAll('.theory p')].find(e=>e.textContent.includes(${JSON.stringify(start)}));el?.scrollIntoView({block:'start',behavior:'instant'});})()`);
    await shot(topic.id+'-expanded-'+width);
   }
   await js(`document.querySelectorAll('.topic-page > .tabs button')[1].click()`);
   await until(`document.querySelectorAll('article.worked').length===${topic.content.worked.length}`);
   const last=topic.content.worked.at(-1);
   assert.ok(await js(`document.querySelector('article.worked:last-of-type').textContent.includes(${JSON.stringify(last.title)})`));
   assert.ok(await js(`document.querySelector('article.worked:last-of-type button').getAttribute('aria-expanded')==='false' && !document.querySelector('article.worked:last-of-type .solution')`),topic.id+' solution must start closed');
   await js(`document.querySelector('article.worked:last-of-type button').click()`);
   await until(`!!document.querySelector('article.worked:last-of-type .solution')`);
   const answer=normalize(await js(`document.querySelector('article.worked:last-of-type .solution').textContent`));
   for(const line of last.content.slice(1))assert.ok(answer.includes(expectedText(line.slice(0,32))),topic.id+' missing solution text');
   await noOverflow(topic.id+' worked '+width);
   await js(`document.querySelector('article.worked:last-of-type button').click()`);
   await until(`document.querySelector('article.worked:last-of-type button').getAttribute('aria-expanded')==='false' && !document.querySelector('article.worked:last-of-type .solution')`,topic.id+' solution should close again');
  }
 }
 assert.deepEqual(errors,[]);
 console.log('SOLID STATE EXPANSION PASSED: all 12 topics, all new explanation paragraphs and worked solutions, existing tables, no page overflow at 320/390/1280.');
}finally{
 ws?.close();
 if(chrome.exitCode===null&&chrome.signalCode===null){const closed=once(chrome,'exit');chrome.kill('SIGKILL');await closed;}
 server.closeAllConnections();await new Promise(r=>server.close(r));
 await rm(profile,{recursive:true,force:true,maxRetries:5,retryDelay:100});
}
