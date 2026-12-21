import {launchChrome} from './launch-chrome.mjs';
import {createServer} from 'node:http';
import {readFile,mkdtemp,rm,writeFile,mkdir} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import assert from 'node:assert/strict';
const lesson=JSON.parse(await readFile(new URL('../src/content/general-chemistry-2/topics/E11.json',import.meta.url),'utf8'));
const authored=lesson.content.theory.find(b=>b.id==='E11-t24');
const root=path.resolve(process.env.DIST_DIR||'dist'),out=process.env.CATALYSIS_SCREENSHOTS;
if(out)await mkdir(out,{recursive:true});
const types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.png':'image/png','.webmanifest':'application/manifest+json'};
const server=createServer(async(req,res)=>{try{const file=decodeURIComponent(req.url.split('?')[0]).replace(/^\/chemistry\//,'')||'index.html';const body=await readFile(path.join(root,file));res.setHeader('Cache-Control','no-store');res.setHeader('Content-Type',types[path.extname(file)]||'application/octet-stream');res.end(body)}catch{res.statusCode=404;res.end('Not found')}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin=`http://127.0.0.1:${server.address().port}`;
const profile=await mkdtemp(path.join(tmpdir(),'chem-cx-'));
const {chrome,endpoint}=await launchChrome(profile,{loopbackOnly:true});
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
 await call('Network.enable');await call('Page.enable');
 await call('Page.addScriptToEvaluateOnNewDocument',{source:`Object.defineProperty(Navigator.prototype,'standalone',{get(){return true},configurable:true})`});
 const baseline=process.env.PILL_BASELINE==='1';
 for(const width of [320,390,1280]){
  await call('Emulation.setDeviceMetricsOverride',{width,height:900,deviceScaleFactor:1,mobile:false});
  await navigate('#course/general-chemistry-2/E11');
  await wait(`Boolean([...document.querySelectorAll('article.theory p')].find(e=>e.textContent.includes('בתהליך אוסוולד'))) `);
  const result=await js(`window.item=[...document.querySelectorAll('article.theory p')].find(e=>e.textContent.includes('בתהליך אוסוולד'));window.item.scrollIntoView({block:'center',behavior:'instant'});return {tokens:[...window.item.querySelectorAll('.el-pill-formula')].map(e=>e.textContent.trim()),contents:window.item.textContent};`);
  assert.deepEqual(result.tokens,baseline?['N₂','H₂','NH₃','O₂','CO₂','N₂','CO','H₂','CH₃OH','ZnO']:['N₂','H₂','NH₃','O₂','CO','NO','CO₂','N₂','CO','H₂','CH₃OH','ZnO']);
  assert.equal(await js('window.item.querySelector("[data-authored-reaction]")?.textContent??null'),baseline?null:'(2CO + 2NO → 2CO₂ + N₂).');
  assert.equal(result.contents,authored.text,'layout leaves the complete stored paragraph unchanged');
  assert.match(result.contents,/2CO \+ 2NO → 2CO₂ \+ N₂/u);assert.match(result.contents,/בחומרי הקורס/u);
  await new Promise(r=>setTimeout(r,450));
  const geometry=await js(`const box=window.item.getBoundingClientRect(),back=document.querySelector('.pwa-back').getBoundingClientRect();return {w:innerWidth,documentWidth:document.documentElement.scrollWidth,backOverParagraph:box.top<back.bottom&&box.bottom>back.top&&box.left<back.right&&box.right>back.left};`);
  console.log(JSON.stringify({width,...geometry,tokens:result.tokens}));await shot((baseline?'before-':'after-')+width);
  if(!baseline){
   const controls=await js(`const tokens=[...window.item.querySelectorAll('[data-authored-reaction] .el-pill-formula')];window.__catalysisTokens=tokens;return window.__catalysisTokens.map(e=>({name:e.textContent,role:e.getAttribute('role'),tab:e.tabIndex}));`);
   assert.deepEqual(controls.map(e=>[e.name,e.role,e.tab]),['CO','NO','CO₂','N₂'].map(formula=>[formula,'button',0]));
   assert.equal(await js('window.__catalysisTokens.at(-1).parentElement.textContent'), 'N₂).','the sentence period stays attached to the final product');
   for(let i=0;i<4;i++){
    await js(`window.__catalysisTokens[${i}].focus();true`);await call('Input.dispatchKeyEvent',{type:'keyDown',key:'Enter',code:'Enter',windowsVirtualKeyCode:13});await wait(`!!document.querySelector('.el-card')`);
    assert.ok(await js(`document.querySelector('.el-card').textContent.includes(${JSON.stringify(controls[i].name)})`));
    await call('Input.dispatchKeyEvent',{type:'keyDown',key:'Escape',code:'Escape',windowsVirtualKeyCode:27});
    await wait(`!document.querySelector('.el-card')`);
   }
  }
 }
 console.log('E11 CATALYSIS '+(baseline?'BASELINE':'PILLS')+' VERIFIED');
}finally{ws?.close();chrome.kill('SIGTERM');server.close();await rm(profile,{recursive:true,force:true,maxRetries:4,retryDelay:300})}
