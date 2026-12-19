import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {once} from 'node:events';
import {readFile,mkdtemp,rm,writeFile,mkdir} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {launchChrome} from './launch-chrome.mjs';

const dist=path.resolve(process.env.DIST_DIR||'dist-test');
const screens=process.env.DENSE_LAYOUT_SCREENSHOTS;
if(screens)await mkdir(screens,{recursive:true});
const prefix='/chemistry/',gc2='general-chemistry-2';
const {content:{theory}}=JSON.parse(await readFile(new URL('../src/content/general-chemistry-2/topics/E9.json',import.meta.url),'utf8'));
const exact=theory.find(x=>x.id==='E9-t30').text;
const edited=exact+' נוסח עודכן.';
let changed=false,changedLoads=0;
const server=createServer(async(req,res)=>{
 try{
  const url=new URL(req.url,'http://127.0.0.1').pathname;
  if(!url.startsWith(prefix))throw Error('outside app');
  const file=path.resolve(dist,decodeURIComponent(url.slice(prefix.length))||'index.html');
  if(!file.startsWith(dist+path.sep))throw Error('outside build');
  let body=await readFile(file);
  if(/^E9-[\w-]+\.js$/.test(path.basename(file))&&changed){
   const plain=body.toString();assert.ok(plain.includes(exact));
   body=plain.replace(exact,edited);changedLoads++;
  }
  res.setHeader('Content-Type',({'.html':'text/html;charset=utf-8','.js':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.png':'image/png'})[path.extname(file)]||'application/octet-stream');
  res.end(body);
 }catch(e){res.statusCode=404;res.end(String(e));}
});
server.listen(0,'127.0.0.1');await once(server,'listening');
const origin=`http://127.0.0.1:${server.address().port}`,profile=await mkdtemp(path.join(tmpdir(),'chem-inline-formulas-'));
let chrome,ws,serial=0;const pending=new Map(),exceptions=[];
try{
 const launched=await launchChrome(profile);chrome=launched.chrome;
 const tabs=await (await fetch(`http://127.0.0.1:${new URL(launched.endpoint).port}/json/list`)).json();
 ws=new WebSocket(tabs.find(x=>x.type==='page').webSocketDebuggerUrl);await once(ws,'open');
 ws.addEventListener('message',e=>{
  const m=JSON.parse(e.data);
  if(m.method==='Runtime.exceptionThrown')exceptions.push(m.params.exceptionDetails.text);
  if(m.method==='Fetch.requestPaused'){
   const local=m.params.request.url.startsWith(origin+prefix);
   ws.send(JSON.stringify({id:++serial,method:local?'Fetch.continueRequest':'Fetch.failRequest',params:{requestId:m.params.requestId,...(local?{}:{errorReason:'BlockedByClient'})}}));
  }
  if(pending.has(m.id)){const [resolve,reject]=pending.get(m.id);pending.delete(m.id);m.error?reject(Error(JSON.stringify(m.error))):resolve(m.result);}
 });
 const call=(method,params={})=>new Promise((resolve,reject)=>{const n=++serial;pending.set(n,[resolve,reject]);ws.send(JSON.stringify({id:n,method,params}));});
 const js=async expression=>{const r=await call('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error(JSON.stringify(r.exceptionDetails));return r.result.value;};
 const pause=ms=>new Promise(r=>setTimeout(r,ms));
 const until=async expression=>{for(let i=0;i<160;i++){if(await js(expression))return;await pause(40);}throw Error('Not ready: '+expression);};
 let visits=0;
 const go=async(topic,course=gc2)=>{const hash=`course/${course}/${topic}`;await call('Page.navigate',{url:`${origin}${prefix}?visit=${++visits}#${hash}`});await until(`document.readyState==='complete'&&document.querySelector('.app')?.dataset.route===${JSON.stringify(hash)}&&!!document.querySelector('article.theory')`);};
 const layout="document.querySelector('article.theory .dense-theory-layout')";
 for(const domain of ['Runtime','Page','Network'])await call(domain+'.enable');
 await call('Page.addScriptToEvaluateOnNewDocument',{source:`if(navigator.serviceWorker)navigator.serviceWorker.register=()=>Promise.reject(new Error('Workers tested by PWA suite'))`});
 await call('Fetch.enable',{patterns:[{urlPattern:'*'}]});
 for(const width of [320,390,1280]){
  await call('Emulation.setDeviceMetricsOverride',{width,height:950,deviceScaleFactor:1,mobile:width<700});
  await go('E9');await until(`!!${layout}`);
  await until(`(()=>{const root=${layout},head=root.previousElementSibling.getBoundingClientRect();const header=document.querySelector('.header').getBoundingClientRect().bottom;const target=header+18;const bottom=root.getBoundingClientRect().bottom;if(Math.abs(head.top-target)>3||bottom>innerHeight-30){scrollBy({top:head.top-target,behavior:'instant'});window.__denseStill=0;return false}return ++window.__denseStill>=3})()`);
  const actual=await js(`(()=>{const root=${layout},q=s=>root.querySelector(s),arr=s=>[...root.querySelectorAll(s)],dir=e=>getComputedStyle(e).direction,f=q('.dense-equation-face'),eq=f.querySelector('bdi'),lead=q('.dense-equation-lead'),rect=e=>e.getBoundingClientRect(),bounds=rect(root);return {
   text:root.textContent.replace(/[\u2066-\u2069]/gu,''),count:document.querySelectorAll('.dense-theory-layout').length,
   direction:dir(root),equation:eq.textContent,faceDir:dir(eq),operators:[...f.childNodes].slice(1).map(n=>n.textContent).join('').trim(),
   sameLine:Math.abs(rect(lead).top-rect(f).top)<2,leadToRight:rect(lead).left>=rect(f).right-1,
   values:arr('.activity-list .dense-math-token').map(e=>[e.textContent,dir(e)]),
   signs:arr('.sign-cases .dense-math-token').map(e=>[e.textContent,dir(e)]),
   counts:[arr('.activity-list>li').length,arr('.sign-cases>li').length],
   distinct:['.activity-list>li','.sign-cases>li'].every(sel=>arr(sel).every((e,i,a)=>!i||rect(e).top>=rect(a[i-1]).bottom-1)),
   inside:arr('li,.dense-equation-lead,.dense-equation-face,.dense-math-token').every(e=>rect(e).left>=bounds.left-1&&rect(e).right<=bounds.right+1),
   width:document.documentElement.scrollWidth,inline:!!document.querySelector('.inline-formula button'),gibbs:!!document.querySelector('.concept-pill')
  }})()`);
  if(screens)await writeFile(path.join(screens,`e9-dense-layout-${width}.png`),Buffer.from((await call('Page.captureScreenshot',{format:'png'})).data,'base64'));
  assert.equal(actual.text,exact);assert.equal(actual.count,1);assert.equal(actual.direction,'rtl');
  assert.equal(actual.equation,'ΔG° = −RT ln K');assert.equal(actual.faceDir,'ltr');assert.equal(actual.operators,':');
  assert.ok(actual.sameLine&&actual.leadToRight&&actual.distinct&&actual.inside&&actual.width<=width+1,JSON.stringify(actual));
  assert.deepEqual(actual.counts,[3,3]);assert.deepEqual(actual.values,[['P° = 1 bar','ltr'],['c° = 1 M','ltr']]);
  assert.deepEqual(actual.signs,[['K > 1','ltr'],['K = 1','ltr'],['K < 1','ltr']]);
  assert.ok(actual.inline&&actual.gibbs);
  console.log(`E9 reviewed layout passed at ${width}px`);
 }
 await call('Emulation.setEmulatedMedia',{media:'print'});
 assert.equal(await js(`getComputedStyle(${layout}.querySelector('.dense-equation-row')).breakInside`),'avoid');
 await call('Emulation.setEmulatedMedia',{media:''});
 for(const [tab,selector] of [[2,'.worked'],[3,'.question']]){
  await js(`document.querySelector('.tabs button:nth-child(${tab})').click()`);await until(`!!document.querySelector('${selector}')`);
  assert.equal(await js(`!!${layout}`),false);
 }
 await go('E8');assert.equal(await js(`!!${layout}`),false);
 changed=true;await call('Network.setCacheDisabled',{cacheDisabled:true});
 await go('E9');await until(`document.querySelector('article.theory').textContent.includes(${JSON.stringify(edited)})`);
 assert.ok(changedLoads>0,'changed lesson chunk actually served');assert.equal(await js(`!!${layout}`),false,'source drift uses ordinary prose');
 assert.deepEqual(exceptions,[]);
 console.log('E9 reviewed layout: print protection, other routes and assessment untouched; exact source drift falls back.');
}finally{ws?.close();chrome?.kill();server.close();await rm(profile,{recursive:true,force:true,maxRetries:5,retryDelay:200});}
