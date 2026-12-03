import {launchChrome} from './launch-chrome.mjs';
import {createServer} from 'node:http';
import {readFile,mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
const root=path.resolve(new URL('..',import.meta.url).pathname);
const server=createServer(async(req,res)=>{
 try{
  const url=decodeURIComponent(req.url.split('?')[0].split('#')[0]);
  let file=path.join(root,'dist-test',url.replace(/^\/chemistry\//,'')||'index.html');
  if(!path.extname(file))file=path.join(root,'dist-test','index.html');
  res.setHeader('Content-Type',({'.html':'text/html; charset=utf-8','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.png':'image/png','.woff2':'font/woff2'})[path.extname(file)]||'application/octet-stream');
  res.end(await readFile(file));
 }catch{res.statusCode=404;res.end('Not found')}
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const origin=`http://127.0.0.1:${server.address().port}`;
const profile=await mkdtemp(path.join(tmpdir(),'chem-fp-'));
const {chrome,endpoint}=await launchChrome(profile);
let ws;
try{
 const port=new URL(endpoint).port;
 const tabs=await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
 ws=new WebSocket(tabs.find(t=>t.type==='page').webSocketDebuggerUrl);
 await new Promise(r=>ws.addEventListener('open',r,{once:true}));
 let id=0;const pending=new Map();
 ws.addEventListener('message',e=>{const m=JSON.parse(e.data);if(m.id){const [resolve,reject]=pending.get(m.id)||[];pending.delete(m.id);m.error?reject?.(Error(JSON.stringify(m.error))):resolve?.(m.result)}});
 const call=(method,params={})=>new Promise((resolve,reject)=>{const n=++id;pending.set(n,[resolve,reject]);ws.send(JSON.stringify({id:n,method,params}))});
 const js=async expression=>{const r=await call('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error(JSON.stringify(r.exceptionDetails));return r.result.value};
 await call('Page.enable');await call('Runtime.enable');
 await call('Emulation.setDeviceMetricsOverride',{width:1280,height:1000,deviceScaleFactor:1,mobile:false});
 await call('Page.navigate',{url:origin+'/chemistry/index.html#/references/formulas'});
 const ready=async sel=>{for(let i=0;i<100;i++){if(await js(`!!document.querySelector('${sel}')`))return;await new Promise(r=>setTimeout(r,100))}throw Error(sel)};
 await ready('.formula-grid');
 await js(`document.querySelectorAll('.ref-tabs button')[0].click();true`);
 await ready('#ref-P1');
 await js(`document.querySelector('.formula-print-tool details').open=true;document.querySelector('.formula-print-tool details .primary').click();true`);
 await ready('.fp-paper');
 await new Promise(r=>setTimeout(r,500));
 const out=await js(`(()=>{
  const heads=[...document.querySelectorAll('.fp-paper .fp-column h2')];
  const colOf=e=>{const c=e.closest('.fp-column');return [...document.querySelectorAll('.fp-paper .fp-column')].indexOf(c)};
  const per={};
  for(const h of heads){const t=h.textContent.trim().slice(0,30);const col=colOf(h);let s=0,n=0;let el=h;const colEl=h.closest('.fp-column');
   for(const r of colEl.querySelectorAll('.fp-row')){}void s;
   per[t]=(per[t]||[]).concat(col);}
  const cols=[...document.querySelectorAll('.fp-paper .fp-column')].map(c=>({topics:[...c.querySelectorAll('h2')].map(h=>h.textContent.trim().slice(0,24)),h:Math.round(c.getBoundingClientRect().height)}));
  return cols;
 })()`);
 console.log(JSON.stringify(out,null,1));
}finally{
 ws?.close();chrome.kill('SIGKILL');server.close();
 await new Promise(r=>setTimeout(r,800));
 await rm(profile,{recursive:true,force:true,maxRetries:5,retryDelay:200}).catch(()=>{});
}
