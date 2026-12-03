import {launchChrome} from './launch-chrome.mjs';
import {createServer} from 'node:http';
import {readFile,mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
const root=path.resolve(new URL('..',import.meta.url).pathname);
const server=createServer(async(req,res)=>{
 try{const file=path.join(root,process.env.DIST_DIR||'dist-test',decodeURIComponent(req.url.split('?')[0]).replace(/^\/chemistry\//,'')||'index.html');
 res.setHeader('Content-Type',({'.html':'text/html','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.png':'image/png'})[path.extname(file)]||'application/octet-stream');res.end(await readFile(file));
 }catch{res.statusCode=404;res.end('Not found')}
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const origin=`http://127.0.0.1:${server.address().port}`;
const profile=await mkdtemp(path.join(tmpdir(),'chem-gloss-'));
const {chrome,endpoint}=await launchChrome(profile);
let ws;
try{
 const port=new URL(endpoint).port;
 const tabs=await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
 ws=new WebSocket(tabs.find(t=>t.type==='page').webSocketDebuggerUrl);
 await new Promise(r=>ws.addEventListener('open',r,{once:true}));
 let id=0;const pending=new Map();
 ws.addEventListener('message',e=>{const m=JSON.parse(e.data);if(m.method==='Fetch.requestPaused'){const p=m.params;ws.send(JSON.stringify({id:++id,method:p.request.url.startsWith(origin+'/')?'Fetch.continueRequest':'Fetch.failRequest',params:p.request.url.startsWith(origin+'/')?{requestId:p.requestId}:{requestId:p.requestId,errorReason:'BlockedByClient'}}));}if(m.method==='Runtime.exceptionThrown')console.log('PAGE EXCEPTION:',JSON.stringify(m.params.exceptionDetails).slice(0,500));if(m.method==='Runtime.consoleAPICalled'&&m.params.type==='error')console.log('CONSOLE ERROR:',JSON.stringify(m.params.args).slice(0,400));if(m.id){const [resolve,reject]=pending.get(m.id)||[];pending.delete(m.id);m.error?reject?.(Error(JSON.stringify(m.error))):resolve?.(m.result)}});
 const call=(method,params={})=>new Promise((resolve,reject)=>{const n=++id;pending.set(n,[resolve,reject]);ws.send(JSON.stringify({id:n,method,params}))});
 const js=async expression=>{const r=await call('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)return 'EXC '+JSON.stringify(r.exceptionDetails).slice(0,300);return r.result.value};
 await call('Fetch.enable',{patterns:[{urlPattern:'*'}]});
 await call('Runtime.enable');await call('Page.enable');
 await call('Page.addScriptToEvaluateOnNewDocument',{source:`navigator.serviceWorker.register=()=>Promise.reject(new Error('no sw'))`});
 await call('Page.navigate',{url:origin+'/chemistry/index.html#/course/84101/glossary'});await new Promise(r=>setTimeout(r,800));await js(`const f=document.querySelector('.glossary-filter');Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype,'value').set.call(f,'osmosis');f.dispatchEvent(new Event('input',{bubbles:true}));new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))`);
 await new Promise(r=>setTimeout(r,300));
 await js(`location.hash='course/84102/glossary/aufbau'`);
 for(let i=0;i<12;i++){
  await new Promise(r=>setTimeout(r,150));
  if(i===3)console.log('FIBER:',await js(`(()=>{
 const el=document.querySelector('.glossary-page');if(!el)return 'no page';
 const fk=Object.keys(el).find(k=>k.startsWith('__reactFiber$'));if(!fk)return 'no fiber';
 let f=el[fk];const chain=[];
 while(f){chain.push((typeof f.type==='function'?f.type.name:String(f.type))+':'+(f.key===null?'null':f.key));f=f.return}
 return chain.slice(0,12).join(' < ');
})()`));
if(i===3)console.log('DETAIL:',await js(`(()=>{const eb=document.querySelector('.eyebrow bdi');return JSON.stringify({course:eb?.textContent,terms:document.querySelectorAll('.g-term').length,hasOsm:document.body.textContent.includes('אוסמוזה'),hasAufbau:document.body.textContent.includes('אאופבאו'),empty:document.querySelector('.glossary-list .ref-note')?.textContent||null})})()`));
 console.log(i, await js(`(()=>{const el=document.getElementById('g-aufbau');return el?el.className:'MISSING'})()`), 'route:', await js('location.hash'), 'filter:', await js(`document.querySelector('.glossary-filter')?.value??'none'`));
 }
}finally{ws?.close();chrome.kill('SIGTERM');server.close();await rm(profile,{recursive:true,force:true,maxRetries:4,retryDelay:300})}
