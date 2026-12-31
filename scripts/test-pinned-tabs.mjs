// The lesson tab row pins under the header. This check exists because a version of it pinned the row
// without a stacking level: the row painted, but lesson headings and text painted over it and showed
// through the band under the header. It walks a lesson that has headings and inline formulas, at three
// widths and on two themes, and asks the browser what is actually on top at the row.
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {mkdtemp,readFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {extname,join,resolve} from 'node:path';
import {launchChrome} from './launch-chrome.mjs';

const root=resolve(process.env.DIST_DIR||'dist-test');
const types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.png':'image/png','.webmanifest':'application/manifest+json','.json':'application/json'};
const server=createServer(async(req,res)=>{try{const url=new URL(req.url,'http://localhost');if(!url.pathname.startsWith('/chemistry/'))throw 0;const file=resolve(root,decodeURIComponent(url.pathname.slice(11))||'index.html');if(!file.startsWith(root+'/'))throw 0;res.setHeader('Content-Type',types[extname(file)]||'application/octet-stream');res.end(await readFile(file))}catch{res.statusCode=404;res.end('Not found')}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const origin=`http://127.0.0.1:${server.address().port}`;
const profile=await mkdtemp(join(tmpdir(),'chem-pinned-'));
const {chrome,endpoint}=await launchChrome(profile,{loopbackOnly:true});
const tabs=await(await fetch(`http://127.0.0.1:${new URL(endpoint).port}/json/list`)).json();
const ws=new WebSocket(tabs.find(t=>t.type==='page').webSocketDebuggerUrl);
await new Promise(r=>ws.addEventListener('open',r,{once:true}));
let id=0;const pending=new Map();
ws.addEventListener('message',e=>{const m=JSON.parse(e.data);if(m.id){const [r,j]=pending.get(m.id)||[];pending.delete(m.id);m.error?j?.(Error(JSON.stringify(m.error))):r?.(m.result)}});
const call=(method,params={})=>new Promise((r,j)=>{const n=++id;pending.set(n,[r,j]);ws.send(JSON.stringify({id:n,method,params}))});
const js=async expression=>{const r=await call('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error(JSON.stringify(r.exceptionDetails).slice(0,300));return r.result.value};
const until=async expression=>{for(let i=0;i<200;i++){try{if(await js(expression))return}catch{}await new Promise(r=>setTimeout(r,50))}throw Error('Not ready: '+expression)};
try{
 await call('Page.enable');await call('Runtime.enable');
 await call('Page.addScriptToEvaluateOnNewDocument',{source:`if(navigator.serviceWorker)navigator.serviceWorker.register=()=>Promise.reject(new Error('No worker in the pinned-tabs check'))`});
 const route='course/general-chemistry-2/E9';
 let visits=0;
 for(const theme of ['classic','scratchpad']){
  for(const width of [320,390,1280]){
   const touch=width<700;
   await call('Emulation.setDeviceMetricsOverride',{width,height:900,deviceScaleFactor:1,mobile:touch});
   await call('Page.navigate',{url:`${origin}/chemistry/?visit=${++visits}#${route}`});
   await until("typeof window.__setStubUser==='function'");
   await js(`localStorage.setItem('chemistry-theme-v1',${JSON.stringify(theme)})`);
   await call('Page.navigate',{url:`${origin}/chemistry/?visit=${++visits}#${route}`});
   await until(`(document.documentElement.dataset.theme||'classic')===${JSON.stringify(theme)}&&!!document.querySelector('.tabs')&&!!document.querySelector('article.theory')`);
   await js('document.fonts.ready');await new Promise(r=>setTimeout(r,250));
   const opaque=await js(`(()=>{const cs=getComputedStyle(document.querySelector('.tabs'));const m=/rgba?\\(([^)]+)\\)/.exec(cs.backgroundColor);const a=m?(m[1].split(/[,\\s\\/]+/).filter(Boolean)[3]??'1'):'1';return Number(a)===1})()`);
   assert.ok(opaque,`the pinned row paints an opaque background (${theme} ${width})`);
   // Scrolled content < pinned row < formula popover < header. Read the levels, then prove the ordering
   // against the browser below: the chip must never paint over the header.
   const levels=await js(`(()=>{const z=sel=>{const el=document.querySelector(sel);return el?Number(getComputedStyle(el).zIndex)||0:null};return {row:z('.tabs'),trigger:z('.inline-formula'),header:z('.header')}})()`);
   assert.ok(levels.row>0,`the pinned row has a stacking level (${theme} ${width}): ${JSON.stringify(levels)}`);
   assert.ok(levels.trigger!==null&&levels.trigger>levels.row&&levels.trigger<levels.header,`the formula trigger sits between the row and the header (${theme} ${width}): ${JSON.stringify(levels)}`);
   for(const offset of [120,160,200,240,280,320,360,400,440,480,520,600,700,800]){
    await js(`scrollTo(0,${offset});new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))`);
    // Anything painted inside the row's band must actually be covered by the row: walk every text-bearing
    // element that overlaps the band and ask the browser what is on top at the overlap.
    const uncovered=await js(`(()=>{const row=document.querySelector('.tabs');const rr=row.getBoundingClientRect();const bad=[];
     for(const el of document.querySelectorAll('main *')){if(row.contains(el))continue;const r=el.getBoundingClientRect();if(r.width<2||r.height<2)continue;if(r.bottom<=rr.top+1||r.top>=rr.bottom-1)continue;if(![...el.childNodes].some(n=>n.nodeType===3&&n.textContent.trim()))continue;
      const left=Math.max(r.left,rr.left),right=Math.min(r.right,rr.right),top=Math.max(r.top,rr.top),bottom=Math.min(r.bottom,rr.bottom);if(right-left<4||bottom-top<2)continue;
      const x=Math.round((left+right)/2),y=Math.round((top+bottom)/2);const hit=document.elementFromPoint(x,y);
      if(!(hit&&row.contains(hit)))bad.push((el.tagName+'.'+el.className).slice(0,40)+' hit='+(hit?hit.tagName+'.'+String(hit.className).slice(0,30):'none'))}
     return bad.slice(0,5)})()`);
    assert.deepEqual(uncovered,[],`nothing from the lesson is painted inside the pinned row's band (${theme} ${width} @${offset})`);
    // Nothing from the lesson may paint over the header either - a formula chip with too high a level does.
    const overHeader=await js(`(()=>{const head=document.querySelector('.header');const hr=head.getBoundingClientRect();const bad=[];
     for(const el of document.querySelectorAll('main *')){if(head.contains(el))continue;const r=el.getBoundingClientRect();if(r.width<2||r.height<2)continue;if(r.bottom<=hr.top+1||r.top>=hr.bottom-1)continue;if(![...el.childNodes].some(n=>n.nodeType===3&&n.textContent.trim()))continue;
      const left=Math.max(r.left,hr.left),right=Math.min(r.right,hr.right),top=Math.max(r.top,hr.top),bottom=Math.min(r.bottom,hr.bottom);if(right-left<4||bottom-top<2)continue;
      const x=Math.round((left+right)/2),y=Math.round((top+bottom)/2);const hit=document.elementFromPoint(x,y);
      if(!(hit&&head.contains(hit)))bad.push((el.tagName+'.'+el.className).slice(0,40)+' hit='+(hit?hit.tagName+'.'+String(hit.className).slice(0,30):'none'))}
     return bad.slice(0,5)})()`);
    assert.deepEqual(overHeader,[],`nothing from the lesson paints over the header (${theme} ${width} @${offset})`);
    const probe=await js(`(()=>{const row=document.querySelector('.tabs'),h=document.querySelector('.header');const rr=row.getBoundingClientRect(),hr=h.getBoundingClientRect();const y=Math.round(rr.top+Math.min(8,rr.height/2));const xs=[Math.round(rr.left+6),Math.round(rr.left+rr.width/2),Math.round(rr.right-6)];const hits=xs.map(x=>{const el=document.elementFromPoint(x,y);return !!(el&&row.contains(el))});const below=Math.round(hr.bottom+2);const el=document.elementFromPoint(Math.round(rr.left+rr.width/2),below);return {rowTop:Math.round(rr.top),headerBottom:Math.round(hr.bottom),hits,below:!!(el&&row.contains(el)),belowY:below}})()`);
    assert.ok(probe.hits.every(Boolean),`the pinned row is on top of the content at every probe point (${theme} ${width} @${offset}): ${JSON.stringify(probe)}`);
    if(probe.rowTop<=probe.headerBottom+1)assert.ok(probe.below,`no see-through band under the header (${theme} ${width} @${offset}): ${JSON.stringify(probe)}`);
    if(offset>=800)assert.ok(Math.abs(probe.rowTop-probe.headerBottom)<=1,`the row pins at the header's edge (${theme} ${width} @${offset}): ${JSON.stringify(probe)}`);
   }
   // The formula popover must still open, and open above the pinned row.
   await js(`scrollTo(0,0)`);
   const hasButton=await js(`!!document.querySelector('article.theory .inline-formula button')`);
   if(hasButton){
    await js(`document.querySelector('article.theory .inline-formula button').scrollIntoView({block:'center'});new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))`);
    const point=await js(`(()=>{const r=document.querySelector('article.theory .inline-formula button').getBoundingClientRect();return {x:Math.round(r.left+r.width/2),y:Math.round(r.top+r.height/2)}})()`);
    if(touch){await call('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[point]});await call('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});}
    else{await call('Input.dispatchMouseEvent',{type:'mouseMoved',x:point.x,y:point.y});}
    await until(`!!document.querySelector('.inline-formula-pop')`);
    const above=await js(`(()=>{const d=document.querySelector('.inline-formula-pop');const r=d.getBoundingClientRect();const x=Math.round(r.left+r.width/2),y=Math.round(r.top+Math.min(20,r.height/2));const el=document.elementFromPoint(x,y);return !!(el&&(d.contains(el)||el===d))})()`);
    assert.ok(above,`the formula popover is above the pinned row (${theme} ${width})`);
   }
  }
 }
 console.log('Pinned tab row: on top of the content, opaque, pinned at the header edge and never above the formula popover - classic and scratchpad at 320/390/1280.');
}finally{
 ws.close();chrome.kill('SIGKILL');server.close();
 await new Promise(r=>setTimeout(r,600));await rm(profile,{recursive:true,force:true,maxRetries:4,retryDelay:200}).catch(()=>{});
}
