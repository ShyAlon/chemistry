// Render Recitation 11 and the defect lesson at narrow widths in the test build.
import {launchChrome} from './launch-chrome.mjs';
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
 const shot=async name=>{if(screenshots){const r=await call('Page.captureScreenshot',{format:'png',captureBeyondViewport:false});await (await import('node:fs/promises')).writeFile(path.join(screenshots,name+'.png'),Buffer.from(r.data,'base64'))}};
 await call('Fetch.enable',{patterns:[{urlPattern:'*'}]});
 await call('Network.enable');await call('Runtime.enable');await call('Page.enable');
 await call('Page.addScriptToEvaluateOnNewDocument',{source:`if(navigator.serviceWorker)navigator.serviceWorker.register=()=>Promise.reject(new Error('Workers tested by dedicated PWA suite'))`});
 const poll=async expr=>{try{return await js(expr)}catch(e){if(/-32000|navigated or closed|Execution context/.test(String(e.message)))return false;throw e}};
 const wait=ms=>new Promise(r=>setTimeout(r,ms));
 const until=async(expr,label=expr)=>{for(let i=0;i<130;i++){if(await poll(expr))return;await wait(40);}throw Error('Timed out: '+label);};
 const errors=[];ws.addEventListener('message',e=>{const m=JSON.parse(e.data);if(m.method==='Runtime.exceptionThrown')errors.push(m.params)});
 const noOverflow=async label=>{
  const geometry=await js(`({page:document.documentElement.scrollWidth,width:innerWidth})`);
  assert.ok(geometry.page<=geometry.width+1,label+' '+JSON.stringify(geometry));
 };
 for(const width of [320,390]){
  await call('Emulation.setDeviceMetricsOverride',{width,height:900,deviceScaleFactor:1,mobile:true});
  const go=async route=>{await call('Page.navigate',{url:`${origin}/chemistry/?ss13=${width}#${route}`});await until(`document.querySelector('.app')?.dataset.route===${JSON.stringify(route)}`);};
  const focus=async expr=>{await js(expr+`.scrollIntoView({block:'center',behavior:'instant'})`);await wait(120);};
  await go('course/solid-state/SS13');
  await until(`document.querySelectorAll('.theory .fig-svg').length===6 && document.querySelector('.theory table')?.tBodies[0].rows.length===6`);
  await noOverflow('SS13 theory '+width);
  await until(`document.querySelectorAll('.ss13-equation .display-math').length===5`);
  const equations=await js(`[...document.querySelectorAll('.ss13-equation .display-math')].map(e=>({full:e.scrollWidth,visible:e.clientWidth}))`);
  assert.ok(equations.every(e=>e.full<=e.visible+1),'formula clipped at '+width+'px: '+JSON.stringify(equations));
  for(const i of [1,2]){
   await focus(`document.querySelectorAll('.ss13-equation')[${i}]`);await shot('SS13-'+width+'-equation-'+i);
  }
  assert.ok(await js(`(()=>{const d=document.querySelectorAll('.ss13-equation details')[1];d.querySelector('summary').click();const ok=d.open&&d.querySelectorAll('dt').length===7;d.querySelector('summary').click();return ok&&!d.open})()`));
  const boxes=await js(`[...document.querySelectorAll('.theory .figure-block')].map(f=>{const b=f.querySelector('.fig-zoom').getBoundingClientRect(),a=f.querySelector('.fig-scroll').getBoundingClientRect();return {control:b.bottom,art:a.top}})`);
  assert.equal(boxes.length,6);assert.ok(boxes.every(b=>b.control<=b.art+1),JSON.stringify(boxes));
  for(let i=0;i<6;i++){await focus(`document.querySelectorAll('.theory .fig-svg')[${i}]`);await shot('SS13-'+width+'-theory-'+(i+1));}
  await focus(`document.querySelector('.theory table')`);await shot('SS13-'+width+'-summary');
  for(const n of [1,2,3]){
   await go('course/solid-state/exercises');await until(`!!document.querySelector('#cx-ta11')`);
   const target=`#course/solid-state/SS13/worked/${n}`;
   const sel=`#cx-ta11 a[href="${target}"]`;
   await js(`document.querySelector('#cx-ta11').open=true`);await until(`!!document.querySelector(${JSON.stringify(sel)})`);
   await js(`document.querySelector(${JSON.stringify(sel)}).click()`);
   await until(`!!document.querySelector('#worked-${n}')`);
   assert.ok(await js(`location.hash===${JSON.stringify(target)}`));
   if(n===2){const rows=await js(`[...document.querySelectorAll('#worked-2 table tbody tr')].map(row=>[...row.cells].map(c=>c.textContent.trim()))`);assert.deepEqual(rows,[['1234 °C','3.091×10⁻⁵'],['2446 °C','5.26×10−3']]);await focus(`document.querySelector('#worked-2 table')`);await shot('SS13-'+width+'-iridium');}
   if(n===3){await until(`!!document.querySelector('#worked-3 .fig-svg')`);await focus(`document.querySelector('#worked-3 .fig-svg')`);await shot('SS13-'+width+'-selection');}
   await js(`document.querySelector('#worked-${n} > button.secondary[aria-expanded=false]').click()`);await until(`!!document.querySelector('#worked-${n} .solution')`);
   assert.ok(await js(`document.querySelector('#worked-${n} .solution').textContent.includes(${JSON.stringify(['2.15','1.50','נבחר C'][n-1])})`));
   await noOverflow('SS13 worked '+width+'/'+n);
  }
 }
 assert.deepEqual(errors,[]);
 console.log('SS13 browser passed: tables, original figures, exact links and revealed solutions at 320/390px.');
}finally{
 ws?.close();
 if(chrome.exitCode===null&&chrome.signalCode===null){const closed=once(chrome,'exit');chrome.kill('SIGKILL');await closed;}
 server.closeAllConnections();await new Promise(r=>server.close(r));
 await rm(profile,{recursive:true,force:true,maxRetries:5,retryDelay:100});
}
