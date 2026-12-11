// Floating-chrome fade gates: real Chromium against the local stub build.
// The back, timer and chat controls rest at 15% opacity, turn solid while the page
// scrolls (one-second fade both ways), and stay solid for keyboard focus, hover and
// an open panel. No external network, models, databases or accounts.
import {launchChrome} from './launch-chrome.mjs';
import {createServer} from 'node:http';
import {readFile,mkdir,mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import assert from 'node:assert/strict';

const root=path.resolve(new URL('..',import.meta.url).pathname);
const screenshots=process.env.SCREENSHOTS;
if(screenshots)await mkdir(screenshots,{recursive:true});
const server=createServer(async(req,res)=>{
 try{const file=path.join(root,process.env.DIST_DIR||'dist',decodeURIComponent(req.url.split('?')[0]).replace(/^\/chemistry\//,'')||'index.html');
 res.setHeader('Content-Type',({'.html':'text/html','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.png':'image/png'})[path.extname(file)]||'application/octet-stream');res.end(await readFile(file));
 }catch{res.statusCode=404;res.end('Not found')}
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const origin=`http://127.0.0.1:${server.address().port}`;
const profile=await mkdtemp(path.join(tmpdir(),'chem-fade-'));
const {chrome,endpoint}=await launchChrome(profile);
let ws;
try{
 const port=new URL(endpoint).port;
 const tabs=await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
 ws=new WebSocket(tabs.find(t=>t.type==='page').webSocketDebuggerUrl);
 await new Promise(r=>ws.addEventListener('open',r,{once:true}));
 let id=0;const pending=new Map();
 ws.addEventListener('message',e=>{const m=JSON.parse(e.data);if(m.id){const [a,b]=pending.get(m.id)||[];pending.delete(m.id);m.error?b?.(Error(JSON.stringify(m.error))):a?.(m.result)}});
 const call=(method,params={})=>new Promise((a,b)=>{const n=++id;pending.set(n,[a,b]);ws.send(JSON.stringify({id:n,method,params}))});
 const js=async expression=>{const r=await call('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error(JSON.stringify(r.exceptionDetails));return r.result.value};
 const poll=async expr=>{try{return await js(expr)}catch(e){if(/-32000|navigated or closed|Execution context/.test(String(e.message)))return false;throw e}};
 const ready=async selector=>{for(let i=0;i<100;i++){if(await poll(`document.readyState==='complete' && !!document.querySelector(${JSON.stringify(selector)})`)){await poll('new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))');return}await new Promise(r=>setTimeout(r,50))}throw Error('Missing '+selector)};
 const shot=async name=>{if(screenshots){const r=await call('Page.captureScreenshot',{format:'png',captureBeyondViewport:false});await (await import('node:fs/promises')).writeFile(path.join(screenshots,name+'.png'),Buffer.from(r.data,'base64'))}};
 const wait=ms=>new Promise(r=>setTimeout(r,ms));
 const untilBody=async(want,timeout=2000)=>{const t0=Date.now();for(;;){const v=await js(`document.body.classList.contains('scrolling')`);if(v===want)return;if(Date.now()-t0>timeout)throw Error('body.scrolling stuck at '+v);await wait(40)}};
 // Waits for a computed opacity with a generous bound: the fade itself lasts one second.
 const opacity=sel=>js(`getComputedStyle(document.querySelector(${JSON.stringify(sel)})).opacity`);
 const untilOpacity=async(sel,want,timeout=5000)=>{const t0=Date.now();for(;;){const v=parseFloat(await opacity(sel));if(want(v))return v;if(Date.now()-t0>timeout)throw Error('opacity of '+sel+' stuck at '+v);await wait(60)}};
 const key=async key=>{const params={key,code:key,nativeVirtualKeyCode:9,windowsVirtualKeyCode:9};await call('Input.dispatchKeyEvent',{type:'keyDown',...params});await call('Input.dispatchKeyEvent',{type:'keyUp',...params})};
 await call('Runtime.enable');await call('Page.enable');
 await call('Page.addScriptToEvaluateOnNewDocument',{source:`if(navigator.serviceWorker)navigator.serviceWorker.register=()=>Promise.reject(new Error('Workers tested by dedicated PWA suite'))`});

 // Phone: a topic page carries all three controls (the back pill needs installed-app mode).
 await call('Page.addScriptToEvaluateOnNewDocument',{source:`Object.defineProperty(Navigator.prototype,'standalone',{get(){return true},configurable:true})`});
 await call('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true});
 await call('Page.navigate',{url:origin+'/chemistry/index.html#/course/84102/P7'});await ready('.theory');await ready('.chat-fab');await ready('.pomo-chip');await ready('.pwa-back');
 for(const sel of ['.chat-fab','.pomo-chip','.pwa-back']){
  assert.equal(await opacity(sel),'0.15',sel+' rests translucent');
  assert.match(await js(`getComputedStyle(document.querySelector(${JSON.stringify(sel)})).transitionDuration`),/(^|, )1s/,sel+' fades over one second');
 }
 assert.equal(await js(`document.body.classList.contains('scrolling')`),false,'idle at load');
 assert.ok(await js(`document.documentElement.scrollWidth<=innerWidth+1`),'no page overflow at 390');
 await shot('fade-idle-390');

 // Scrolling marks the body and every control fades in; stillness fades them back out.
 // The pump keeps tiny scrolls coming the way a real finger does, since the class lifts 700ms after the last event.
 const pumpOn=()=>js(`window.__pump=setInterval(()=>scrollBy(0,Math.round(scrollY)%2?-1:1),90);true`);
 const pumpOff=()=>js(`clearInterval(window.__pump);true`);
 await js(`window.scrollTo(0,400);true`);
 await untilBody(true);assert.ok(true,'scroll marks the body');
 await pumpOn();
 for(const sel of ['.chat-fab','.pomo-chip','.pwa-back'])assert.ok((await untilOpacity(sel,v=>v>0.99))>0.99,sel+' solid while scrolling');
 await shot('fade-solid-390');
 await pumpOff();await js(`window.scrollTo(0,0);true`);
 for(const sel of ['.chat-fab','.pomo-chip','.pwa-back'])assert.ok((await untilOpacity(sel,v=>v<0.2))<0.2,sel+' fades back once still');
 assert.equal(await js(`document.body.classList.contains('scrolling')`),false,'idle again');

 // A scroll inside a nested box counts as page activity.
 await js(`(()=>{const s=document.createElement('div');s.style.cssText='height:100px;overflow:auto';s.innerHTML='<p style="height:400px">x</p>';document.body.appendChild(s);s.scrollTop=50})()`);
 await untilBody(true);assert.ok(true,'nested scroll reveals the controls');
 await untilOpacity('.chat-fab',v=>v<0.2);

 // Keyboard focus keeps a control solid even while idle (Tab sets keyboard modality first).
 await key('Tab');
 await js(`document.querySelector('.chat-fab').focus();true`);
 assert.equal(await js(`document.querySelector('.chat-fab').matches(':focus-visible')`),true,'keyboard focus lands on the chat control');
 await untilOpacity('.chat-fab',v=>v>0.99,2500);
 assert.ok(parseFloat(await opacity('.chat-fab'))>0.9,'focused control is solid while idle');

 // A real touch tap lands on each control straight from the faded idle state, and its function works.
 await js(`(document.activeElement||document.body).blur();true`);
 await untilOpacity('.chat-fab',v=>v<0.2);
 const tap=async sel=>{const r=await js(`(()=>{const b=document.querySelector(${JSON.stringify(sel)}).getBoundingClientRect();return {x:b.left+b.width/2,y:b.top+b.height/2}})()`);await call('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:r.x,y:r.y}]});await call('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})};
 for(const sel of ['.chat-fab','.pomo-chip','.pwa-back'])assert.ok(parseFloat(await opacity(sel))<0.2,sel+' faded before the tap');
 await tap('.pomo-chip');await ready('.pomo-panel');assert.ok(true,'faded timer chip tap opens the timer panel');
 assert.ok((await untilOpacity('.pomo-chip',v=>v>0.9,2500))>0.9,'open timer keeps its chip solid');
 await tap('.pomo-chip');await wait(150);
 await tap('.chat-fab');await ready('.chat-panel');assert.ok(true,'faded chat tap opens the chat panel');
 await js(`document.querySelector('.chat-fab').click();true`);await wait(150);
 const before=await js(`location.hash`);
 await tap('.pwa-back');await wait(400);
 assert.notEqual(await js(`location.hash`),before,'faded back pill tap navigates back');
 await call('Page.navigate',{url:origin+'/chemistry/index.html#/course/84102/P7'});await ready('.chat-fab');await ready('.pwa-back');

 // An open panel keeps its own control solid; the other one fades as usual.
 await js(`document.querySelector('.chat-fab').blur();document.querySelector('.chat-fab').click();true`);await ready('.chat-panel');
 assert.equal(await js(`document.querySelector('.chat-fab').getAttribute('aria-expanded')`),'true');
 await untilOpacity('.pomo-chip',v=>v<0.2);
 assert.ok((await untilOpacity('.chat-fab',v=>v>0.9,2500))>0.9,'open chat keeps its button solid');
 assert.ok(parseFloat(await opacity('.pomo-chip'))<0.2,'timer chip still fades');
 await shot('fade-chat-open-390');
 await js(`document.querySelector('.chat-fab').click();true`);

 // Reduced motion: the state change stays, the animation goes (global rule zeroes transitions).
 await call('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'reduce'}]});
 assert.equal(await js(`getComputedStyle(document.querySelector('.chat-fab')).transitionDuration`),'0s','reduced motion removes the fade animation');
 await pumpOn();await untilOpacity('.chat-fab',v=>v>0.99,2500);
 assert.ok(parseFloat(await opacity('.chat-fab'))>0.9,'reduced motion still gets the solid state');
 await pumpOff();await js(`window.scrollTo(0,0);true`);await untilOpacity('.chat-fab',v=>v<0.2,3000);
 await call('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:''}]});

 // Desktop: same resting and scrolling states.
 await call('Emulation.setDeviceMetricsOverride',{width:1280,height:900,deviceScaleFactor:1,mobile:false});
 await call('Page.navigate',{url:origin+'/chemistry/index.html#/course/84102/P7'});await ready('.chat-fab');await ready('.pomo-chip');await ready('.pwa-back');
 assert.equal(await opacity('.chat-fab'),'0.15','desktop rests translucent');
 await pumpOn();
 assert.ok((await untilOpacity('.chat-fab',v=>v>0.99))>0.99,'desktop solid while scrolling');
 await pumpOff();
 assert.ok(await js(`document.documentElement.scrollWidth<=innerWidth+1`),'no page overflow at 1280');

 console.log('FADE CHROME PASSED: back, timer and chat rest at 15% opacity, fade in over 1s while scrolling (window and nested boxes), fade out when still, stay solid on keyboard focus and with an open panel, keep their functions, snap instantly under reduced motion, at 390 and 1280 with no overflow.');
}finally{ws?.close();chrome.kill('SIGTERM');server.close();await rm(profile,{recursive:true,force:true,maxRetries:4,retryDelay:300})}
