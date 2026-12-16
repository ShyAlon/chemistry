// Exact CO formula-card repro on the P15 lesson. Uses the loopback stub build.
import {launchChrome} from './launch-chrome.mjs';
import {createServer} from 'node:http';
import {readFile,mkdir,mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import assert from 'node:assert/strict';

const screenshots=process.env.SCREENSHOTS;
const dist=path.resolve(process.env.DIST_DIR||'dist-test');
if(screenshots)await mkdir(screenshots,{recursive:true});
const server=createServer(async(req,res)=>{
 try{const file=path.join(dist,decodeURIComponent(req.url.split('?')[0]).replace(/^\/chemistry\//,'')||'index.html');
 res.setHeader('Content-Type',({'.html':'text/html','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.png':'image/png'})[path.extname(file)]||'application/octet-stream');res.end(await readFile(file));
 }catch{res.statusCode=404;res.end('Not found')}
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const origin=`http://127.0.0.1:${server.address().port}`;
const profile=await mkdtemp(path.join(tmpdir(),'chem-planner-'));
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
 const baseline=process.env.CO_CAPTURE_BASELINE==='1';
 for(const [width,height] of [[390,844],[375,812],[320,700],[320,568],[430,932],[1280,800]]){
  await call('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:width<700});
  await call('Emulation.setTouchEmulationEnabled',{enabled:width<700});
  await call('Page.navigate',{url:origin+'/chemistry/#/course/84102/P15'});await ready('.theory .el-pill-formula');
  const octet=await js(`(()=>{const rows=[...document.querySelectorAll('.theory p,.theory li')];
   const short=rows.find(e=>e.textContent.startsWith('אטומים של יסודות קבוצה 13'));
   const count=rows.find(e=>e.textContent.includes('לבורון 6 אלקטרונים סביבו'));
   const long=rows.find(e=>e.textContent.startsWith('אטומי בלוק s'));
   if(!short||!count||!long)return null;
   const describe=box=>[...box.querySelectorAll('.el-paren-list')].map(list=>{
    const items=[...list.children],rects=items.map(e=>e.getBoundingClientRect());const lines=new Set(rects.map(r=>Math.round(r.top)));
    return {text:list.textContent,dir:getComputedStyle(list).direction,chips:items.map(e=>e.querySelector('.el-pill-formula')?.textContent),lines:lines.size,
     punct:items.every((e,i)=>(i>0||e.textContent.startsWith('('))&&(i===items.length-1?e.textContent.endsWith(')'):e.textContent.trimEnd().endsWith(','))),
     order:rects.every((r,i)=>!i||r.top>rects[i-1].top+2||Math.abs(r.top-rects[i-1].top)<=2&&r.left>rects[i-1].left)};
   });
   const qty=[...count.querySelectorAll('bdi')].find(b=>b.textContent==='(3 קשרים)');
   const lines=qty&&[...qty.getClientRects()].map(r=>r.y);
   return {short:describe(short),long:describe(long),qty:qty&&{dir:getComputedStyle(qty).direction,wrap:getComputedStyle(qty).whiteSpace,split:Math.max(...lines)-Math.min(...lines)>=12},
     bfChip:!![...count.querySelectorAll('.el-pill-formula')].find(e=>e.textContent==='BF₃'),noOverflow:document.documentElement.scrollWidth<=innerWidth+1};})()`);
  assert.ok(octet);assert.ok(octet.bfChip);assert.ok(octet.noOverflow);
  if(!baseline){
   assert.deepEqual(octet.short.map(o=>o.chips),[['B','Al']]);assert.deepEqual(octet.long.map(o=>o.chips),[['H','He','Li','Be'],['B','C','N','O','F','Ne']]);
   assert.deepEqual(octet.short.map(o=>o.text),['(B, Al)']);assert.equal(octet.short[0].lines,1);assert.deepEqual(octet.long.map(o=>o.text),['(H, He, Li, Be)','(B, C, N, O, F, Ne)']);
   assert.ok([...octet.short,...octet.long].every(o=>o.dir==='ltr'&&o.punct&&o.order));
   assert.deepEqual(octet.qty,{dir:'rtl',wrap:'nowrap',split:false});
  }
  if(width===375||width===390||width===320&&height===700){
   for(const [name,selector] of [['octet','אוקטט לא מלא'],['block','בלוק p:']]){
    await js(`(()=>{const e=[...document.querySelectorAll('.theory h3')].find(e=>e.textContent.startsWith(${JSON.stringify(selector)}));if(!e)return false;e.scrollIntoView({block:'start'});window.scrollBy(0,-115);return true})()`);
    await wait(150);await shot(name+'-'+(baseline?'before':'after')+'-'+width);
   }
  }
  console.log(JSON.stringify({width,height,octet}));
  const trigger=`[...document.querySelectorAll('.theory .el-pill-formula')].find(e=>e.textContent.trim()==='CO')`;
  assert.ok(await js(`(()=>{const e=${trigger};if(!e)return false;e.scrollIntoView({block:'center'});e.click();return true})()`));
  await ready('.el-card .lewis-svg');
  const m=await js(`(()=>{const card=document.querySelector('.el-card'),s=card.querySelector('.lewis-svg'),v=s.viewBox.baseVal,r=card.getBoundingClientRect(),mat=s.getScreenCTM();
   const circles=[...s.querySelectorAll(':scope>g[data-atom]>circle,:scope>circle')].map(c=>{const x=+c.getAttribute('cx'),y=+c.getAttribute('cy'),r=+c.getAttribute('r')+(+c.getAttribute('stroke-width')||0)/2;return[x-r,y-r,x+r,y+r]});
   const minX=Math.min(...circles.map(c=>c[0])),minY=Math.min(...circles.map(c=>c[1])),maxX=Math.max(...circles.map(c=>c[2])),maxY=Math.max(...circles.map(c=>c[3]));
   const bottom=new DOMPoint(maxX,maxY).matrixTransform(mat).y;
   return {badges:[...s.querySelectorAll('g[data-atom] text')].map(x=>x.textContent),dots:s.querySelectorAll(':scope>circle').length,bonds:s.querySelectorAll(':scope>line').length,viewBox:[v.x,v.y,v.width,v.height],minX,clips:minX<v.x||minY<v.y||maxX>v.x+v.width||maxY>v.y+v.height,bottomInset:r.bottom-bottom,scroll:card.scrollHeight-card.clientHeight,closeInBounds:card.querySelector('button').getBoundingClientRect().bottom<r.bottom,viewport:[innerWidth,innerHeight]}})()`);
  assert.deepEqual(m.badges.toSorted(),['+','−'].toSorted());assert.equal(m.dots,4);assert.equal(m.bonds,3);assert.ok(m.closeInBounds);
  if(!baseline){assert.equal(m.clips,false,'painted geometry must fit the SVG viewBox');if(width<700)assert.ok(m.bottomInset>=8,'whole CO diagram visible without scrolling: '+JSON.stringify(m));}
  if(width===390||width===320)await shot('co-'+(baseline?'before':'after')+'-'+width+'x'+height);
  console.log(JSON.stringify({width,height,...m}));
  await js(`document.querySelector('.el-card-close').click()`);
 }
 if(!baseline){
  await call('Emulation.setDeviceMetricsOverride',{width:320,height:700,deviceScaleFactor:1,mobile:true});
  await call('Page.navigate',{url:origin+'/chemistry/#/course/84102/P13'});await ready('.theory .el-pill-formula');
  for(let i=0;i<50&&!await poll(`document.querySelector('.topic-page .eyebrow bdi')?.textContent==='P13'`);i++)await wait(50);
  assert.equal(await js(`document.querySelector('.topic-page .eyebrow bdi')?.textContent`),'P13');
  const generic=await js(`(()=>{const box=[...document.querySelectorAll('.theory .el-paren-list')].find(e=>e.textContent==='(Li, Na, K, Rb, Cs)');
    if(!box)return null;box.scrollIntoView({block:'center'});return {chips:[...box.querySelectorAll('.el-pill-formula')].map(x=>x.textContent),inBounds:box.getBoundingClientRect().left>=0&&box.getBoundingClientRect().right<=innerWidth}})()`);
  assert.deepEqual(generic,{chips:['Li','Na','K','Rb','Cs'],inBounds:true});await wait(150);await shot('p13-shared-after-320');
 }
}finally{ws?.close();chrome.kill('SIGTERM');server.close();await rm(profile,{recursive:true,force:true,maxRetries:4,retryDelay:300})}
