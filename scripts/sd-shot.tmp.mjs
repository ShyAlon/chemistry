// Local-only phone preview of the Study Day screen (never committed).
// Serves the stub build (dist-test) and screenshots #study-day at 390px.
// Usage: node scripts/sd-shot.tmp.mjs out-viewport.png out-full.png
import {launchChrome} from './launch-chrome.mjs';
import {createServer} from 'node:http';
import {readFile,mkdir,mkdtemp,rm,writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';

const root=path.resolve(new URL('..',import.meta.url).pathname);
const [outViewport,outFull]=process.argv.slice(2);
const width=390,height=844;

const server=createServer(async(req,res)=>{
 try{
  const url=decodeURIComponent(req.url.split('?')[0].split('#')[0]);
  let file=path.join(root,'dist-test',url.replace(/^\/chemistry\//,'')||'index.html');
  if(!path.extname(file))file=path.join(root,'dist-test','index.html');
  const ext=path.extname(file);
  res.setHeader('Content-Type',({'.html':'text/html; charset=utf-8','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.png':'image/png','.woff2':'font/woff2','.webmanifest':'application/manifest+json'})[ext]||'application/octet-stream');
  res.end(await readFile(file));
 }catch{res.statusCode=404;res.end('Not found')}
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const origin=`http://127.0.0.1:${server.address().port}`;
const profile=await mkdtemp(path.join(tmpdir(),'chem-sdshot-'));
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
 await call('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:2,mobile:true});
 await call('Page.navigate',{url:origin+'/chemistry/#study-day'});
 const waitFor=async(sel,label)=>{for(let i=0;i<200;i++){if(await js(`document.readyState==='complete' && !!document.querySelector('${sel}')`))return;await new Promise(r=>setTimeout(r,200))}throw Error(label+' did not render: '+await js('document.body.innerText.slice(0,300)'))};
 await waitFor('main.sd .sd-pick','picker');
 await js('document.fonts.ready');
 await new Promise(r=>setTimeout(r,600));
 if(outViewport){
  const r=await call('Page.captureScreenshot',{format:'png'});
  await writeFile(outViewport,Buffer.from(r.data,'base64'));
  console.log('wrote',outViewport);
 }
 // Confirm the default picks to reach the planned-day view.
 await js("[...document.querySelectorAll('button.primary')].find(b=>b.textContent.includes('מסדרים'))?.click(), true");
 await waitFor('main.sd .sd-day .sd-block','day view');
 await new Promise(r=>setTimeout(r,400));
 if(outFull){
  const metrics=await call('Page.getLayoutMetrics');
  const full=Math.min(Math.ceil(metrics.cssContentSize.height),4000);
  await call('Emulation.setDeviceMetricsOverride',{width,height:full,deviceScaleFactor:2,mobile:true});
  await new Promise(r=>setTimeout(r,300));
  const r=await call('Page.captureScreenshot',{format:'png'});
  await writeFile(outFull,Buffer.from(r.data,'base64'));
  console.log('wrote',outFull,full+'px tall');
 }
}finally{
 ws?.close();chrome.kill('SIGKILL');server.close();
 await new Promise(r=>setTimeout(r,800));
 await rm(profile,{recursive:true,force:true,maxRetries:5,retryDelay:200}).catch(()=>{});
}
