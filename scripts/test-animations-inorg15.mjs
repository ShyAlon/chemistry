import {launchChrome} from './launch-chrome.mjs';
import {createServer} from 'node:http';
import {readFile,mkdtemp,rm,writeFile,mkdir} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import assert from 'node:assert/strict';
const root=path.resolve(process.env.DIST_DIR||'dist-test'),out=process.env.EXERCISE_SCREENSHOTS;
if(out)await mkdir(out,{recursive:true});
const types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.png':'image/png','.webmanifest':'application/manifest+json'};
const server=createServer(async(req,res)=>{try{const file=decodeURIComponent(req.url.split('?')[0]).replace(/^\/chemistry\//,'')||'index.html';const body=await readFile(path.join(root,file));res.setHeader('Cache-Control','no-store');res.setHeader('Content-Type',types[path.extname(file)]||'application/octet-stream');res.end(body)}catch{res.statusCode=404;res.end('Not found')}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin=`http://127.0.0.1:${server.address().port}`;
const profile=await mkdtemp(path.join(tmpdir(),'chem-cx-'));
const {chrome,endpoint}=await launchChrome(profile);
let ws,id=0;const pending=new Map();
try{
 const tabs=await(await fetch(`http://127.0.0.1:${new URL(endpoint).port}/json/list`)).json();
 ws=new WebSocket(tabs.find(t=>t.type==='page').webSocketDebuggerUrl);await new Promise(r=>ws.addEventListener('open',r,{once:true}));
 ws.addEventListener('message',e=>{const m=JSON.parse(e.data);if(m.id){const [resolve,reject]=pending.get(m.id)||[];pending.delete(m.id);m.error?reject?.(Error(JSON.stringify(m.error))):resolve?.(m.result)}});
 const call=(method,params={})=>new Promise((resolve,reject)=>{const n=++id;pending.set(n,[resolve,reject]);ws.send(JSON.stringify({id:n,method,params}))});
 const js=async expression=>{if(!expression.includes(';'))expression='return ('+expression+')';const r=await call('Runtime.evaluate',{expression:'(async()=>{'+expression+'})()',returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error(JSON.stringify(r.exceptionDetails));return r.result.value};
 const wait=async condition=>{for(let i=0;i<200;i++){if(await js(condition))return;await new Promise(r=>setTimeout(r,50))}throw Error('Not ready: '+condition+' '+await js('location.href+" "+document.body.innerText.slice(0,300)'))};
 const navigate=async hash=>{await call('Page.navigate',{url:origin+'/chemistry/'+hash});await wait(`document.readyState==='complete'&&!!document.querySelector('.header')&&document.querySelector('.app')?.dataset.route===decodeURIComponent(location.hash.slice(1))&&[...document.querySelectorAll('main')].some(el=>el.offsetParent!==null&&el.getAttribute('role')!=='status')`)};
 const shot=async name=>{if(out)await writeFile(path.join(out,name+'.png'),Buffer.from((await call('Page.captureScreenshot',{format:'png'})).data,'base64'))};
 await call('Runtime.enable');await call('Page.enable');
 const errors=[];ws.addEventListener('message',e=>{const m=JSON.parse(e.data);if(m.method==='Runtime.exceptionThrown')errors.push(m.params)});
 const noOverflow=async()=>{const g=await js(`({w:innerWidth,s:document.documentElement.scrollWidth})`);assert.ok(g.s<=g.w+1,JSON.stringify(g))};


 const control=async(id,param,v)=>await js(`(()=>{const a=document.querySelector('[data-anim-id="${id}"]');const r=a.querySelector('${param==='t'?'.anim-scrub':'[data-param='+param+']'}');Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(r,'${v}');r.dispatchEvent(new Event('input',{bubbles:true}));return true})()`);
 const svgCheck=async()=>assert.deepEqual(await js(`return [...document.querySelectorAll('.figure-block svg')].flatMap((s,i)=>{const v=s.viewBox.baseVal;return [...s.querySelectorAll('text')].filter(t=>{const b=t.getBBox();return b.x<v.x-1||b.y<v.y-1||b.x+b.width>v.x+v.width+1||b.y+b.height>v.y+v.height+1}).map(t=>[i,t.textContent]);});`),[],'all seven SVG text labels stay in viewBox');
 const capture=async(selector,name)=>{await js(`document.querySelector(${JSON.stringify(selector)}).scrollIntoView({block:'center'});true`);await new Promise(r=>setTimeout(r,175));await shot(name)};
 for(const width of [320,390,1280]){
  await call('Emulation.setDeviceMetricsOverride',{width,height:840,deviceScaleFactor:1,mobile:width<600});
  await navigate('#course/84102/P17');await wait(`document.querySelectorAll('.figure-block svg').length===7`);await noOverflow();await svgCheck();
  const hf='inorg-hf-overlap', sel=`[data-anim-id="${hf}"]`;
  assert.equal(await js(`document.querySelector('${sel}').dataset.animT`),'0.000');
  await control(hf,'orb',3);await wait(`document.querySelector('${sel}').textContent.includes('מתערבבים משמעותית')`);
  if(width===320)await capture(sel,'inorg15-hf-predict-320');
  await control(hf,'t',1000);await wait(`document.querySelector('${sel}').textContent.includes('חפיפה לאורך הציר')`);
  for(const orb of [0,1,2,3]){await control(hf,'orb',orb);await svgCheck()}
  if(width===390)await capture(sel,'inorg15-hf-reveal-390');
  const shapes='inorg-hybrid-shapes', sh=`[data-anim-id="${shapes}"]`;
  for(const p of [3,4]){await control(shapes,'groups',p);await js(`(()=>{const a=document.querySelector('[data-anim-id="${shapes}"]');const r=a.querySelector('.anim-scrub');Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(r,'0');r.dispatchEvent(new Event('input',{bubbles:true}));return true})()`);await svgCheck();if(width===390)await capture(`[data-anim-id="${shapes}"]`,'inorg15-hybrid-pre-'+(p+2)+'-390')}
  for(let p=0;p<=4;p++){await control(shapes,'groups',p);await control(shapes,'t',1000);await svgCheck()}
  await wait(`document.querySelector('${sh}').textContent.includes('אוקטהדרון')`);
  if(width===390)await capture(sh,'inorg15-hybrid-390');
  const twist='inorg-pi-twist', tw=`[data-anim-id="${twist}"]`;
  await control(twist,'angle',90);await wait(`document.querySelector('${tw} svg').textContent.includes('90°')`);
  assert.equal(await js(`document.querySelector('${tw} svg rect:last-of-type').getAttribute('width')`),'0');
  for(const p of [0,30,60,90]){await control(twist,'angle',p);await svgCheck()}
  if(width===320)await capture(tw,'inorg15-twist-320');
  if(width===390)await capture('.figure-block:has(svg[aria-label^="חלקו"])','inorg15-last-390');
  if(width===390)await capture('.figure-block:has(svg[aria-label^="שני איזומרים"])','inorg15-cis-trans-390');
  if(width===390)await capture('.figure-block:has(svg[aria-label^="רמות HF"])','inorg15-hf-levels-390');
  if(width===390)await capture('.figure-block:has(svg[aria-label^="שלושה חתכי"])','inorg15-sigma-pi-390');
  for(const path of ['worked','quiz/5','formulas']){await navigate('#course/84102/P17/'+path);await noOverflow()}
  console.log(JSON.stringify({width,figures:7,hfGuess:true,hfReveal:true,shapeSelector:5,twistRightAngle:true,lessonWorkedQuizFormulas:true}));
 }
 assert.equal(errors.length,0);
}finally{ws?.close();chrome.kill();server.close();await rm(profile,{recursive:true,force:true,maxRetries:4,retryDelay:300});}
