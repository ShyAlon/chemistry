import {launchChrome} from './launch-chrome.mjs';
import {createServer} from 'node:http';
import {readFile,mkdir,mkdtemp,rm,writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import assert from 'node:assert/strict';
const root=path.resolve(process.env.DIST_DIR||'dist-test');
const out=process.env.SCREENSHOTS||path.join(tmpdir(),'gc2-hw7-review');await mkdir(out,{recursive:true});
const server=createServer(async(req,res)=>{try{const file=path.join(root,decodeURIComponent(req.url.split('?')[0]).replace(/^\/chemistry\//,'')||'index.html');res.setHeader('Content-Type',({'.html':'text/html; charset=utf-8','.js':'text/javascript','.css':'text/css','.png':'image/png','.pdf':'application/pdf','.svg':'image/svg+xml'})[path.extname(file)]||'application/octet-stream');res.end(await readFile(file));}catch{res.statusCode=404;res.end('Not found')}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin=`http://127.0.0.1:${server.address().port}`;
const profile=await mkdtemp(path.join(tmpdir(),'chem-companion-'));const {chrome,endpoint}=await launchChrome(profile);let ws;
try{
 const tabs=await(await fetch(`http://127.0.0.1:${new URL(endpoint).port}/json/list`)).json();ws=new WebSocket(tabs.find(t=>t.type==='page').webSocketDebuggerUrl);await new Promise(r=>ws.addEventListener('open',r,{once:true}));let id=0;const pending=new Map();const errors=[];
 ws.addEventListener('message',e=>{const m=JSON.parse(e.data);if(m.method==='Fetch.requestPaused'){const p=m.params,ok=p.request.url.startsWith(origin+'/');ws.send(JSON.stringify({id:++id,method:ok?'Fetch.continueRequest':'Fetch.failRequest',params:ok?{requestId:p.requestId}:{requestId:p.requestId,errorReason:'BlockedByClient'}}))}if(m.method==='Runtime.exceptionThrown')errors.push(m.params);if(m.id){const [resolve,reject]=pending.get(m.id)||[];pending.delete(m.id);m.error?reject?.(Error(JSON.stringify(m.error))):resolve?.(m.result)}});
 const call=(method,params={})=>new Promise((resolve,reject)=>{const n=++id;pending.set(n,[resolve,reject]);ws.send(JSON.stringify({id:n,method,params}))});
 const js=async expression=>{const r=await call('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error(JSON.stringify(r.exceptionDetails));return r.result.value};
 const ready=async selector=>{for(let i=0;i<100;i++){if(await js(`document.readyState==='complete'&&!!document.querySelector(${JSON.stringify(selector)})`)){await js('new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))');return}await new Promise(r=>setTimeout(r,50))}console.error('Browser state',await js('({body:document.body.innerText,url:location.href})'),errors);await shot('failure');throw Error('Missing '+selector)};
 const shot=async name=>{const r=await call('Page.captureScreenshot',{format:'png',captureBeyondViewport:false});await writeFile(path.join(out,name+'.png'),Buffer.from(r.data,'base64'))};
 await call('Page.enable');await call('Runtime.enable');await call('Fetch.enable',{patterns:[{urlPattern:'*'}]});await call('Page.addScriptToEvaluateOnNewDocument',{source:`if(navigator.serviceWorker)navigator.serviceWorker.register=()=>Promise.reject(new Error('Workers tested separately'))`});
 await call('Page.bringToFront');

 const ids=[30,31,32,33,34,35];
 for(const width of [320,390,1280]){
  await call('Emulation.setDeviceMetricsOverride',{width,height:900,deviceScaleFactor:1,mobile:false});
  await call('Page.navigate',{url:origin+'/chemistry/#course/general-chemistry-2/exercises'});
  await ready('#cx-hw7');
  await js("document.querySelector('#cx-hw7').open=true");
  const links=await js("[...document.querySelectorAll('#cx-hw7 .cx-row')].map(r=>[...r.querySelectorAll('a')].map(a=>a.getAttribute('href')))");
  assert.equal(links.length,6);assert.ok(links.every(l=>l.length===2));
  for(const [i,id] of ids.entries()){
   assert.equal(links[i][0],'#course/general-chemistry-2/E4/worked/'+id);
   await call('Page.navigate',{url:origin+'/chemistry/'+links[i][0]});await ready('#worked-'+id);
   const selector='#worked-'+id;
   assert.equal(await js(`!!document.querySelector('${selector} .solution')`),false);
   await js(`document.querySelector('${selector} button.secondary').click()`);await ready(selector+' .solution svg');
   await js('document.fonts.ready');
   const check=await js(`(()=>{const r=document.querySelector('${selector}');const sol=r.querySelector('.solution');return {svg:sol.querySelectorAll('svg').length,pills:sol.querySelectorAll('.concept-pill').length,tables:sol.querySelectorAll('table').length,bodyWidth:document.documentElement.scrollWidth,answer:sol.innerText.includes('תשובה:')}})()`);
   const clipped=await js(`(()=>{const svg=document.querySelector('${selector} .worked-figure-placement .fig-scroll svg');const v=svg.viewBox.baseVal;return [...svg.querySelectorAll('text')].map(t=>({text:t.textContent,b:t.getBBox()})).filter(({b})=>b.x<v.x-2||b.y<v.y-2||b.x+b.width>v.x+v.width+2||b.y+b.height>v.y+v.height+2).map(t=>t.text)})()`);assert.deepEqual(clipped,[],JSON.stringify({width,id,clipped}));
   assert.ok(check.svg>=1);assert.ok(check.pills>=1,JSON.stringify({width,id,...check}));assert.ok(check.answer);assert.ok(check.bodyWidth<=width+1,JSON.stringify({width,id,...check}));
   if(width===390&&[30,32,33,34,35].includes(id)){await js(`document.querySelector('${selector} .worked-figure-placement').scrollIntoView({block:'start'})`);await shot('hw7-'+id+'-'+width)}
  }
  // Every topic method link lands on its intended theory block.
  for(const pair of links){await call('Page.navigate',{url:origin+'/chemistry/'+pair[1]});await ready('#topic-theory-solution-'+pair[1].split('/').at(-1));}
  console.log('PASS HW7 all 6 exact-question links, reveal, figures, concepts, method links; width',width);
 }
 assert.deepEqual(errors,[]);
}finally{ws?.close();server.close();await new Promise(resolve=>{if(chrome.exitCode!==null)return resolve();chrome.once('exit',resolve);chrome.kill('SIGKILL')});await rm(profile,{recursive:true,force:true,maxRetries:10,retryDelay:100})}
