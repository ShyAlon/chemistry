import {createServer} from 'node:http';import {readFile,writeFile,mkdtemp,rm} from 'node:fs/promises';import path from 'node:path';import {tmpdir} from 'node:os';import {launchChrome} from './launch-chrome.mjs';
import assert from 'node:assert/strict';const out=path.resolve(process.env.DIST_DIR||'dist-test');
const s=createServer(async(q,r)=>{try{let u=new URL(q.url,'http://l').pathname.replace(/^\/chemistry/,'')||'/index.html';if(u==='/')u='/index.html';r.setHeader('Content-Type',({'.html':'text/html','.js':'text/javascript','.css':'text/css'})[path.extname(u)]||'application/octet-stream');r.end(await readFile(path.join(out,u)))}catch{r.statusCode=404;r.end('')}});
await new Promise(r=>s.listen(0,'127.0.0.1',r));
const profile=await mkdtemp(path.join(tmpdir(),'chem-animation-'));
const {chrome:ch,endpoint}=await launchChrome(profile);
let ws;
try{
const tg=await (await fetch(`http://127.0.0.1:${new URL(endpoint).port}/json/list`)).json();
ws=new WebSocket(tg.find(t=>t.type==='page').webSocketDebuggerUrl);await new Promise(r=>ws.onopen=r);
let id=0;const pend={};ws.onmessage=m=>{const d=JSON.parse(m.data);if(d.id&&pend[d.id])pend[d.id](d)};
const call=(method,params={})=>new Promise(r=>{const i=++id;pend[i]=r;ws.send(JSON.stringify({id:i,method,params}))});
const ev=async e=>(await call('Runtime.evaluate',{expression:e,returnByValue:true,awaitPromise:true})).result.result?.value;
const sleep=t=>new Promise(r=>setTimeout(r,t));
const shot=async(f,clip)=>{const r=await call('Page.captureScreenshot',{format:'png',captureBeyondViewport:true,clip:{...clip,scale:1}});await writeFile(f,Buffer.from(r.result.data,'base64'))};
// P16 stepped MO figures in the real app at phone width: open on the finished frame, fit, controls work, no NaN,
// all SVG text inside its viewBox. Screenshots land in MO_SHOTS when set.
const SHOTS=process.env.MO_SHOTS||'';
const base=`http://127.0.0.1:${s.address().port}/chemistry/index.html#/course/84102/P16`;
const A=(id,js)=>ev(`(()=>{const a=document.querySelector('.anim[data-anim-id="${id}"]');${js}})()`);
const setParam=(id,pid,v)=>A(id,`const i=a.querySelector('[data-param="${pid}"]');Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(i,'${v}');i.dispatchEvent(new Event('input',{bubbles:true}))`);
const setScrub=(id,v)=>A(id,`const i=a.querySelector('.anim-scrub');Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(i,'${v}');i.dispatchEvent(new Event('input',{bubbles:true}))`);
const svgText=id=>A(id,`return a.querySelector('svg').textContent`);
const check=id=>A(id,`const s=a.querySelector('svg');const vb=s.viewBox.baseVal;let bad=0;[...s.querySelectorAll('*')].forEach(e=>{for(const at of e.getAttributeNames())if(/NaN|undefined|Infinity/.test(e.getAttribute(at)))bad++});const out=[];[...s.querySelectorAll('text')].forEach(t=>{const b=t.getBBox();if(b.x<vb.x-1||b.y<vb.y-1||b.x+b.width>vb.x+vb.width+1||b.y+b.height>vb.y+vb.height+1)out.push(t.textContent)});return {bad,out}`);
const bare=t=>t.replace(/[\u2066-\u2069]/g,'');
await call('Emulation.setDeviceMetricsOverride',{width:390,height:800,deviceScaleFactor:2,mobile:true});
await call('Page.navigate',{url:'about:blank'});await call('Page.navigate',{url:base});await sleep(3000);
const IDS=['mo-lcao-wave','mo-hetero-tilt'];
for(const id of IDS){
  assert.equal(await A(id,'return a?1:0'),1,id+' is present in P16');
  assert.equal(await A(id,'return a.dataset.animT'),'1.000',id+' opens on its finished frame');
  assert.equal(await A(id,'return a.scrollWidth<=document.documentElement.clientWidth+1?1:0'),1,id+' fits the phone width');
}
assert.ok(bare(await svgText('mo-lcao-wave')).includes('σ*1s')&&bare(await svgText('mo-lcao-wave')).includes('σ1s'),'wave poster shows both molecular orbitals');
assert.ok(bare(await svgText('mo-hetero-tilt')).includes('Cx < Cy'),'tilt poster is the heteronuclear case');
for(const id of IDS){for(let i=0;i<=10;i++){await setScrub(id,i*100);await sleep(30);const c=await check(id);assert.equal(c.bad,0,id+' no NaN');assert.deepEqual(c.out,[],id+' text inside viewBox at '+i+': '+c.out)}await setScrub(id,1000)}
for(const d of [0,2,1]){await setParam('mo-lcao-wave','dist',d);await sleep(100);const c=await check('mo-lcao-wave');assert.equal(c.bad,0);assert.deepEqual(c.out,[],'wave text inside at distance '+d)}
await setParam('mo-hetero-tilt','tilt',0);await sleep(100);assert.ok(bare(await svgText('mo-hetero-tilt')).includes('Cx = Cy'),'equal atoms share equally');
await setParam('mo-hetero-tilt','tilt',1);await sleep(100);assert.ok(bare(await svgText('mo-hetero-tilt')).includes('Cx < Cy'));
await setParam('mo-hetero-tilt','tilt',2);await sleep(100);assert.ok(bare(await svgText('mo-hetero-tilt')).includes('C*x > C*y'),'reset restores the lesson case');
if(SHOTS){for(const id of IDS){await A(id,'a.scrollIntoView({block:"center"})');await sleep(300);const r=JSON.parse(await ev(`JSON.stringify(document.querySelector('.anim[data-anim-id="${id}"]').getBoundingClientRect())`));await shot(`${SHOTS}/${id}.png`,{x:0,y:Math.max(0,r.y+(await ev('scrollY'))-60),width:390,height:r.height+60})}}
console.log('MO HETERO ANIMATIONS PASSED: P16 LCAO wave and heteronuclear tilt render at phone width, open on the finished frame, respond to scrub and parameters, stay inside their viewBox');
}finally{ws?.close();s.close();ch.kill('SIGKILL');await new Promise(resolve=>{if(ch.exitCode!==null||ch.signalCode!==null)return resolve();ch.once('exit',resolve);setTimeout(resolve,3000).unref()});await rm(profile,{recursive:true,force:true,maxRetries:5,retryDelay:200});}
