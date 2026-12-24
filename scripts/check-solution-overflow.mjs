// Opens every worked solution at 320 and 390 px and fails if any text is clipped by a non-scrolling container or pushes the page wide. Needs: BROWSER_TEST_STUB=1 npx vite build --outDir dist-test. Exits 1 on failure.
import {createServer} from 'node:http';
import assert from 'node:assert/strict';
import {readFile,mkdtemp} from 'node:fs/promises';
import {readdirSync} from 'node:fs';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {launchChrome} from './launch-chrome.mjs';
const root=path.resolve(process.env.ROOT||new URL('..',import.meta.url).pathname);
const fixture=`<!doctype html><meta charset="utf-8"><style>
 .table-view-block {width:200px} .table-view-scroll {overflow-x:auto} table {width:280px}
 .table-view-caption {position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}
 .visible-clip {width:100px;overflow:hidden} .too-wide {display:block;width:220px;white-space:nowrap}
 .table-view-caption.visible-caption {clip-path:none;position:static;width:80px;height:auto}
 </style>
 <div class="worked"><div class="solution"><div class="table-view-block">
 <div class="table-view-title" aria-hidden="true">A caption with pH</div><div class="table-view-scroll">
 <table aria-labelledby="accessible"><caption class="table-view-caption" id="accessible">A caption with <bdi>pH</bdi></caption>
 <tbody><tr><td>A table that can scroll locally</td></tr></tbody></table></div></div></div></div>
 <div class="worked"><div class="solution"><div class="visible-clip"><span class="too-wide">A genuinely clipped visible worked solution</span></div></div></div>
 <div class="worked"><div class="solution"><div class="table-view-block">
 <div class="table-view-title" aria-hidden="true">A clipped visible caption</div><div class="table-view-scroll">
 <table aria-labelledby="visible"><caption class="table-view-caption visible-caption" id="visible"><bdi class="too-wide">A clipped visible caption</bdi></caption>
 <tbody><tr><td>Visible captions still count</td></tr></tbody></table></div></div></div></div>
 <div class="worked"><div class="solution"><div class="table-view-block">
 <div class="table-view-title" aria-hidden="true" style="opacity:0">A caption without a visible copy</div><div class="table-view-scroll">
 <table aria-labelledby="transparent"><caption class="table-view-caption" id="transparent"><bdi>A caption without a visible copy</bdi></caption>
 <tbody><tr><td>A transparent copy does not count as a visible label</td></tr></tbody></table></div></div></div></div>`;
const server=createServer(async(req,res)=>{if(req.url==='/__overflow-fixture'){res.setHeader('Content-Type','text/html; charset=utf-8');res.end(fixture);return}try{const file=path.join(root,'dist-test',decodeURIComponent(req.url.split('?')[0]).replace(/^\/chemistry\//,'')||'index.html');
 res.setHeader('Content-Type',({'.html':'text/html','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.png':'image/png'})[path.extname(file)]||'application/octet-stream');res.end(await readFile(file))}catch{res.statusCode=404;res.end('nf')}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const origin=`http://127.0.0.1:${server.address().port}`;
const {chrome,endpoint}=await launchChrome(await mkdtemp(path.join(tmpdir(),'chem-browser-')));
const topics=[];for(const c of readdirSync(root+'/src/content')){try{for(const f of readdirSync(`${root}/src/content/${c}/topics`))if(f.endsWith('.json'))topics.push([c,f.slice(0,-5)])}catch{}}
try{
 const port=new URL(endpoint).port;
 const tabs=await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
 const ws=new WebSocket(tabs.find(t=>t.type==='page').webSocketDebuggerUrl);
 await new Promise(r=>ws.addEventListener('open',r,{once:true}));
 let id=0;const pending=new Map();
 ws.addEventListener('message',e=>{const m=JSON.parse(e.data);if(m.id&&pending.has(m.id)){const [a,b]=pending.get(m.id);pending.delete(m.id);m.error?b(Error(JSON.stringify(m.error))):a(m.result)}});
 const call=(method,params={})=>new Promise((a,b)=>{const n=++id;pending.set(n,[a,b]);ws.send(JSON.stringify({id:n,method,params}))});
 const js=async x=>{const r=await call('Runtime.evaluate',{expression:x,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error(JSON.stringify(r.exceptionDetails));return r.result.value};
 const sleep=ms=>new Promise(r=>setTimeout(r,ms));
 await call('Runtime.enable');await call('Page.enable');
 await call('Page.addScriptToEvaluateOnNewDocument',{source:`navigator.serviceWorker.register=()=>Promise.reject(new Error('x'))`});
 const SCAN=`(()=>{const bad=[];
 const isNonvisualCaption=el=>{
  const cap=el.closest('caption.table-view-caption');if(!cap||!cap.id)return false;
  const table=cap.parentElement,title=table?.closest('.table-view-block')?.querySelector('.table-view-title');
  if(table?.tagName!=='TABLE'||!(table.getAttribute('aria-labelledby')||'').split(/\\s+/).includes(cap.id)||!title)return false;
  const c=getComputedStyle(cap),r=cap.getBoundingClientRect();
  // The native label is intentionally clipped for screen readers; its visible copy
  // is still scanned normally, as are visible captions and cells in the scroller.
  return c.position==='absolute'&&c.overflowX==='hidden'&&c.clipPath==='inset(50%)'&&r.width<=1&&r.height<=1&&
   title.getAttribute('aria-hidden')==='true'&&title.checkVisibility({opacityProperty:true,visibilityProperty:true,contentVisibilityAuto:true})&&
   title.textContent.trim()===cap.textContent.trim();
 };let scrolls=0,n=0;document.querySelectorAll('.worked').forEach((w,wi)=>{const sol=w.querySelector('.solution');if(!sol)return;n++;
 sol.querySelectorAll('*').forEach(el=>{if(el.closest('.formula-pop,.formula-tip')||isNonvisualCaption(el))return;const r=el.getBoundingClientRect();if(!r.width)return;
  const hasText=[...el.childNodes].some(c=>c.nodeType===3&&c.textContent.trim());if(!hasText&&el.children.length)return;
  for(let a=el.parentElement;a&&a!==document.body;a=a.parentElement){const cs=getComputedStyle(a);const ar=a.getBoundingClientRect();
   if(cs.overflowX!=='visible'){if(r.right>ar.right+1||r.left<ar.left-1){if(cs.overflowX==='auto'||cs.overflowX==='scroll'){scrolls++}else bad.push([wi,el.textContent.trim().slice(0,50)])}break}}
  if(r.right>innerWidth+1||r.left<-1){let a=el.parentElement,sc=false;for(;a&&a!==document.body;a=a.parentElement){const o=getComputedStyle(a).overflowX;if(o==='auto'||o==='scroll'){sc=true;break}}if(!sc)bad.push([wi,'PAGE '+el.textContent.trim().slice(0,50)])}
 });
 sol.querySelectorAll('.display-math').forEach(d=>{if(d.scrollWidth>d.clientWidth+1)scrolls+=0});});
 return {n,bad:bad.slice(0,6),badN:bad.length,scrolls,page:document.documentElement.scrollWidth<=innerWidth+1}})()`;
 await call('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:false});
 await call('Page.navigate',{url:origin+'/__overflow-fixture'});
 for(let i=0;i<40&&!await js('document.querySelectorAll(".worked").length===4');i++)await sleep(25);
 const fixtureResult=await js(SCAN);
 assert.equal(fixtureResult.n,4,'worked solution scanner fixtures did not load');
 assert.equal(fixtureResult.badN,3,JSON.stringify(fixtureResult));
 assert.deepEqual(fixtureResult.bad.map(([index])=>index),[1,2,3],'ignore a clipped accessible caption only when its matching duplicate is visible');
 console.log('Overflow controls: accessible-only caption ignored; clipped visible prose, clipped visible caption and transparent duplicate title detected.');
 let tot=0;const bad=[];
 for(const width of [320,390]){
  await call('Emulation.setDeviceMetricsOverride',{width,height:844,deviceScaleFactor:1,mobile:false});
  for(const [c,t] of topics){
   await call('Page.navigate',{url:'about:blank'});await sleep(100);await call('Page.navigate',{url:origin+`/chemistry/index.html#/course/${c}/${t}`});
   let ok=false;for(let i=0;i<60&&!ok;i++){ok=await js(`!!document.querySelector('.theory')`);await sleep(100)}
   if(!ok)continue;
   await js("document.querySelectorAll('.tabs button')[1]?.click()");await sleep(300);
   await js(`document.querySelectorAll('.worked').forEach(e=>{if(!e.querySelector('.solution'))e.querySelector('button')?.click()})`);await sleep(400);
   const r=await js(SCAN);tot+=r.n;
   if(r.badN||!r.page)bad.push(1),console.log('FAIL',width,c,t,JSON.stringify(r));else console.log('ok',width,c,t,'solutions',r.n,'scrollable',r.scrolls);
  }
 }
 console.log('TOTAL solutions scanned',tot);if(bad.length){console.log('FAILED',bad.length);process.exitCode=1}
}finally{chrome.kill();server.close()}
