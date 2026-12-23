// Topic drawer journeys on the real app with loopback-only data and auth.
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
 const until=async(expr,label=expr)=>{for(let i=0;i<130;i++){if(await poll(expr))return;await wait(40);}throw Error('Timed out: '+label);};
 let usingTouch=false;
 const tap=async(x,y)=>{
  if(usingTouch){await call('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});await call('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});return;}
  await call('Input.dispatchMouseEvent',{type:'mousePressed',button:'left',clickCount:1,x,y});await call('Input.dispatchMouseEvent',{type:'mouseReleased',button:'left',clickCount:1,x,y});
 };
 const click=async selector=>{
  const pos=await js(`(()=>{const el=document.querySelector(${JSON.stringify(selector)});el.scrollIntoView({block:'nearest'});const r=el.getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2};})()`);
  await tap(pos.x,pos.y);
 };
 const key=async(name,code)=>{for(const type of ['keyDown','keyUp'])await call('Input.dispatchKeyEvent',{type,key:name,code:name,windowsVirtualKeyCode:code});};
 const trigger='.topic-sidebar-trigger',drawer='.topic-sidebar',close='.topic-sidebar-close';
 const accessibleName=async()=>{
  const {root}=await call('DOM.getDocument');
  const {nodeId}=await call('DOM.querySelector',{nodeId:root.nodeId,selector:trigger});
  const {nodes}=await call('Accessibility.getPartialAXTree',{nodeId,fetchRelatives:false});
  return nodes.find(node=>node.role.value==='button')?.name?.value;
 };
 let visit=0;
 const route=async(course,id)=>{await call('Page.navigate',{url:origin+`/chemistry/?sidebar-test=${++visit}#/course/${course}/${id}`});await ready(trigger);await until(`document.querySelector('.app')?.dataset.route.replace(/^\\//,'')===${JSON.stringify(`course/${course}/${id}`)}`);};
 const closed=()=>until(`!document.querySelector('${drawer}[open]')&&document.querySelector('${trigger}').getAttribute('aria-expanded')==='false'`,'dialog closes and trigger reports collapsed');
 const headerFit=()=>js(`(()=>{const button=document.querySelector('${trigger}'),header=button.closest('.header');
  const r=button.getBoundingClientRect(), h=header.getBoundingClientRect();
  const intersect=(a,b)=>Math.min(a.right,b.right)>Math.max(a.left,b.left)+1&&Math.min(a.bottom,b.bottom)>Math.max(a.top,b.top)+1;
  const controls=[...header.querySelectorAll('button,.progress-state')].filter(e=>e.getClientRects().length);
  const conflicts=controls.filter(e=>e!==button&&intersect(r,e.getBoundingClientRect())).map(e=>e.className);
  const over=controls.filter(e=>{const b=e.getBoundingClientRect();return b.left<-.5||b.right>innerWidth+1;}).map(e=>e.className);
  const search=header.querySelector('.search-trigger').getBoundingClientRect();
  const bottomControls=[...document.querySelectorAll('.chat-fab,.pomo')].map(e=>e.getBoundingClientRect());
  return {ok:r.top>=0&&r.bottom<=h.bottom+1&&r.left>=0&&r.right<=innerWidth+1&&document.documentElement.scrollWidth<=innerWidth+1&&getComputedStyle(button).position!=='fixed'&&bottomControls.every(b=>!intersect(r,b))&&!conflicts.length&&!over.length&&search.width>=44&&search.height>=44,width:innerWidth,search:[search.width,search.height],scrollWidth:document.documentElement.scrollWidth,over,header:[h.top,h.bottom],trigger:[r.left,r.right,r.top,r.bottom],conflicts};})()`);

 const jump=async id=>{
  // Capture the start before clicking so a slow CDP round trip cannot miss the animation.
  const animated=await js(`(()=>{
   if(matchMedia('(prefers-reduced-motion: reduce)').matches)return false;
   const box=document.querySelector('${drawer}'), controller=new AbortController();
   const retract=window.__testTopicSidebarRetract={started:false,controller};
   box.addEventListener('animationstart',event=>{
    if(event.target===box&&event.animationName==='topic-sidebar-retract')retract.started=true;
   },{signal:controller.signal});
   return true;
  })()`);
  await click(`[data-topic-jump="${id}"]`);
  await closed();
  if(animated)assert.ok(await js(`(()=>{
   const {started,controller}=window.__testTopicSidebarRetract;
   controller.abort();delete window.__testTopicSidebarRetract;
   return started;
  })()`),`sidebar retract animation starts for ${id}`);
  try{await until(`(()=>{const el=document.getElementById(${JSON.stringify(id)});if(el!==document.activeElement)return false;
   const chrome=(document.querySelector('.reader-strip')||document.querySelector('.header')).getBoundingClientRect().bottom;
   const top=el.getBoundingClientRect().top;return top>=chrome-1&&top<=chrome+105;})()`,`${id} is focused and visible below site chrome`);}catch(error){console.error(await js(`(()=>{const e=document.getElementById(${JSON.stringify(id)});return {focus:document.activeElement.outerHTML.slice(0,200),target:e?.getBoundingClientRect().top,chrome:document.querySelector('.header').getBoundingClientRect().bottom,y:scrollY,drawer:document.querySelector('.topic-sidebar').open};})()`));throw error;}
 };
 for(const [width,height] of [[1280,900],[390,844],[320,568]]){
  usingTouch=width<700;
  await call('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:usingTouch});
  await call('Emulation.setTouchEmulationEnabled',{enabled:usingTouch,maxTouchPoints:1});
  await route('84102','P17');await closed();
  assert.equal(await js(`document.querySelector('${trigger}').getAttribute('aria-haspopup')`),'dialog');
  assert.equal(await accessibleName(),width<=520?'קטעים':'ניווט בנושא','accessible name matches visible launcher copy');
  assert.ok(await js(`(()=>{const r=document.querySelector('${trigger}').getBoundingClientRect();return r.left>=0&&r.right<=innerWidth&&r.bottom<=innerHeight&&r.height>=44})()`));
  if(width===390)await shot('phone-collapsed');
  await click(trigger);await until(`document.querySelector('${drawer}[open]')&&document.activeElement.matches('${close}')`,'open and focus moves in');
  assert.ok(await js(`document.querySelector('${drawer}').getAnimations().some(a=>a.animationName==='topic-sidebar-extend')`));
  assert.ok(await js(`document.querySelector('${drawer} .topic-orbit-rings').getAnimations().some(a=>a.animationName==='topic-sidebar-orbit')`));
  if(width===390&&screenshots){
   await js(`(()=>{const d=document.querySelector('${drawer}');for(const a of d.getAnimations({subtree:true})){a.pause();a.currentTime=120;}})()`);
   await shot('phone-orbit-opening');
   await js(`(()=>{for(const a of document.querySelector('${drawer}').getAnimations({subtree:true}))a.play();})()`);
  }
  await wait(570);
  const info=await js(`(()=>{const box=document.querySelector('${drawer}'),r=box.getBoundingClientRect(),n=box.querySelector('nav');return {x:r.x,right:r.right,height:r.height,navScroll:n.scrollHeight>n.clientHeight,links:n.querySelectorAll('[data-topic-jump]').length,overflow:box.scrollWidth>box.clientWidth+1}})()`);
  assert.ok(info.x>=0&&info.right<=width+1&&info.height<=height+1,JSON.stringify(info));
  assert.ok(info.links>=5&&!info.overflow);
  if(width===320)assert.ok(info.navScroll,'short phone gets inner scrolling');
  const label=width===1280?'desktop':width===390?'phone':'compact-phone';
  await shot(label+'-sidebar');
  if(width===1280){
   for(let i=0;i<12;i++){await key('Tab',9);assert.ok(await js(`document.querySelector('${drawer}').contains(document.activeElement)||document.activeElement===document.body`),'keyboard focus cannot reach underlying controls');}
   await key('Escape',27);await closed();assert.ok(await js(`document.activeElement.matches('${trigger}')`));
   await click(trigger);await wait(300);await tap(32,220);await closed();
   await click(trigger);await wait(300);
  }
  const theoryId=await js("[...document.querySelectorAll('[data-topic-jump^=topic-theory-]')].at(2).dataset.topicJump");
  await jump(theoryId);await wait(420);
  const fit=await headerFit();assert.ok(fit.ok,JSON.stringify(fit));
  await shot(label+'-theory-jump');
  await click(trigger);await wait(300);await jump('worked-2');await wait(410);
  assert.equal(await js("[...document.querySelectorAll('.tabs button')].findIndex(e=>e.getAttribute('aria-current')==='step')"),1);
  if(width===390)await shot('phone-worked-jump');
  await click(trigger);await wait(300);await jump('topic-quiz-start');
  assert.equal(await js("[...document.querySelectorAll('.tabs button')].findIndex(e=>e.getAttribute('aria-current')==='step')"),2);
  assert.ok(await js("location.hash==='#/course/84102/P17'&&document.documentElement.scrollWidth<=innerWidth+1"));
 }
 for(const width of [360,430,520,521,600,700,701,800,801,960,1020,1021,1100,1101,1150]){
  await call('Emulation.setDeviceMetricsOverride',{width,height:800,deviceScaleFactor:1,mobile:false});await wait(80);
  for(const y of [0,600]){await js(`window.scrollTo(0,${y})`);await wait(80);const fit=await headerFit();assert.ok(fit.ok,JSON.stringify(fit));if(width===520||width===521)await shot('header-'+width+'-'+y);}
  if(width===801){
   assert.equal(await accessibleName(),'ניווט בנושא','icon-only launcher retains a name');
   const more=()=>click('.hd-more-btn');
   const item=(i)=>click(`.hd-more-item:nth-of-type(${i})`);
   await more();await until("document.querySelectorAll('.hd-more-panel .hd-more-item').length===3");await shot('tablet-header-more');
   await key('Escape',27);await until("!document.querySelector('.hd-more-panel')&&document.activeElement.matches('.hd-more-btn')");
   await more();await item(3);await until("!!document.querySelector('.about')&&location.hash.endsWith('/P17')");
   await more();await item(2);await until("!!document.querySelector('.ref-page')&&location.hash.endsWith('references')");
   await route('84102','P17');await more();await item(1);await until("!!document.querySelector('.course-picker')&&!location.hash");
   await route('84102','P17');
  }
 }
 {
  usingTouch=true;
  await call('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true});
  await route('84102','P17');await click(trigger);await until(`!!document.querySelector('${drawer}[open]')`);await wait(570);
  const filter='.topic-sidebar-filter-input';
  const count=()=>js(`document.querySelectorAll('${drawer} [data-topic-jump]').length`);
  const total=await count();
  assert.ok(await js(`(()=>{const r=document.querySelector('${filter}').getBoundingClientRect();return r.height>=44&&r.left>=0&&r.right<=innerWidth})()`));
  await click(filter);await call('Input.insertText',{text:'zzzzqqq'});
  await until(`document.querySelectorAll('${drawer} [data-topic-jump]').length===0&&document.querySelector('.topic-sidebar-filter-status').textContent.length>0`,'no-match state');
  await key('Escape',27);await until(`document.querySelector('${filter}').value===''`,'Escape clears the filter');
  assert.ok(await js(`!!document.querySelector('${drawer}[open]')`),'first Escape keeps the drawer open');
  assert.equal(await count(),total);
  const sample=await js(`(()=>{const b=[...document.querySelectorAll('${drawer} [data-topic-jump]')].at(3);return {id:b.dataset.topicJump,word:b.querySelector('.topic-sidebar-label').textContent.trim().split(/\\s+/)[0],n:b.querySelector('.topic-sidebar-index').textContent}})()`);
  await call('Input.insertText',{text:sample.word});
  await until(`(()=>{const n=document.querySelectorAll('${drawer} [data-topic-jump]').length;return n>0&&n<=${total}&&!!document.querySelector('${drawer} [data-topic-jump="${sample.id}"]')})()`,'filter keeps a matching row');
  assert.equal(await js(`document.querySelector('${drawer} [data-topic-jump="${sample.id}"] .topic-sidebar-index').textContent`),sample.n,'row numbers keep their original position');
  await shot('phone-filter');
  await jump(sample.id);
  await click(trigger);await until(`!!document.querySelector('${drawer}[open]')`);
  assert.equal(await js(`document.querySelector('${filter}').value`),'','filter resets on reopen');
  assert.equal(await count(),total);
  await key('Escape',27);await closed();
 }
 {
  usingTouch=false;
  await call('Emulation.setDeviceMetricsOverride',{width:1280,height:900,deviceScaleFactor:1,mobile:false});
  await route('84102','P17');await closed();
  const hover=async x=>{await call('Input.dispatchMouseEvent',{type:'mouseMoved',x,y:400,button:'none',buttons:0,pointerType:'mouse'});};
  const cw=await js('document.documentElement.clientWidth'),inside=Math.floor(cw*.97),edge=Math.floor(cw*.94);
  await hover(1100);await wait(400);assert.ok(await js(`!document.querySelector('${drawer}[open]')`),'outside the edge zone nothing opens');
  await hover(edge);await wait(300);assert.ok(await js(`!document.querySelector('${drawer}[open]')`),'just outside 5% does not open');
  await hover(inside);await hover(1100);await wait(400);assert.ok(await js(`!document.querySelector('${drawer}[open]')`),'a fly-by through the zone does not open it');
  await hover(inside);await until(`!!document.querySelector('${drawer}[open]')`,'hovering the rightmost 5% opens the drawer');
  await wait(570);await key('Escape',27);await closed();
  await hover(inside+2);await wait(500);assert.ok(await js(`!document.querySelector('${drawer}[open]')`),'no reopen while the cursor stays in the zone');
  await hover(900);await hover(inside);await until(`!!document.querySelector('${drawer}[open]')`,'leaving and re-entering opens again');
  await wait(570);await key('Escape',27);await closed();
  await hover(900);await hover(inside);
  await call('Input.dispatchMouseEvent',{type:'mousePressed',x:inside,y:400,button:'left',buttons:1,clickCount:1,pointerType:'mouse'});
  await wait(500);assert.ok(await js(`!document.querySelector('${drawer}[open]')`),'pressing inside the zone before the dwell cancels the hover');
  await call('Input.dispatchMouseEvent',{type:'mouseMoved',x:inside-3,y:420,button:'left',buttons:1,pointerType:'mouse'});
  await call('Input.dispatchMouseEvent',{type:'mouseReleased',x:inside-3,y:420,button:'left',buttons:0,clickCount:1,pointerType:'mouse'});
  await wait(500);assert.ok(await js(`!document.querySelector('${drawer}[open]')`),'releasing inside the zone does not open it');
  assert.ok(await js(`!document.querySelector('${drawer}').contains(document.activeElement)&&!document.activeElement.matches('${close}')`),'a canceled hover never moves focus into the drawer');
  await hover(900);await hover(inside);await until(`!!document.querySelector('${drawer}[open]')`,'leaving then re-entering after a canceled press opens again');await wait(570);await key('Escape',27);await closed();
  await hover(900);await click('.search-trigger');await until(`!!document.querySelector('[role=dialog][aria-modal=true] input')&&document.activeElement.tagName==='INPUT'`,'global Search is open with its input focused');
  await hover(inside);await wait(500);
  assert.ok(await js(`!document.querySelector('${drawer}[open]')`),'hover yields to global Search');
  assert.ok(await js(`document.activeElement.tagName==='INPUT'&&!document.querySelector('${drawer}').contains(document.activeElement)`),'Search keeps input focus');
  await key('Escape',27);await until(`!document.querySelector('[role=dialog][aria-modal=true]')`,'Search closes');
  await hover(900);await hover(inside);await js(`document.querySelector('.search-trigger').click()`);await wait(500);
  assert.ok(await js(`!document.querySelector('${drawer}[open]')`),'an overlay opening during the dwell cancels the pending open');
  await key('Escape',27);await until(`!document.querySelector('[role=dialog][aria-modal=true]')`);
  await hover(900);await hover(inside);await js(`window.dispatchEvent(new Event('blur'))`);await wait(500);
  assert.ok(await js(`!document.querySelector('${drawer}[open]')`),'window blur during the dwell cancels the pending open');
  await hover(900);await hover(inside);await js(`(()=>{Object.defineProperty(document,'visibilityState',{configurable:true,get:()=>'hidden'});document.dispatchEvent(new Event('visibilitychange'));})()`);await wait(500);
  assert.ok(await js(`!document.querySelector('${drawer}[open]')`),'tab hide during the dwell cancels the pending open');
  await js(`delete document.visibilityState`);
  await hover(900);await click(trigger);await until(`!!document.querySelector('${drawer}[open]')`);await wait(570);await key('Escape',27);await closed();
 }
 await call('Emulation.setDeviceMetricsOverride',{width:320,height:568,deviceScaleFactor:1,mobile:true});
 await call('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'reduce'}]});
 await route('84101','G3');await click(trigger);await until(`!!document.querySelector('${drawer}[open]')`);
 assert.equal(await js(`getComputedStyle(document.querySelector('${drawer}')).animationName`),'none');
 assert.equal(await js(`getComputedStyle(document.querySelector('${drawer} .topic-orbit-rings')).animationName`),'none');
 const generalHeading=await js("[...document.querySelectorAll('[data-topic-jump^=topic-theory-]')].at(1).dataset.topicJump");
 await jump(generalHeading);assert.ok(await js("document.activeElement.closest('.theory-reading-block')!==null"));
 await click(trigger);await jump('topic-formulas-start');assert.ok(await js("!!document.querySelector('.topic-formulas')"));
 await route('solid-state','SS9');await closed();assert.ok(await js("document.querySelector('.topic-sidebar-name').textContent.length>10"));
 const themes={classic:{panel:'rgb(16, 30, 44)',scheme:'normal'},academic:{panel:'rgb(26, 34, 42)',scheme:'dark'},scratchpad:{panel:'rgb(255, 253, 244)',scheme:'light'}};
 for(const [theme,expected] of Object.entries(themes)){
  await js(`localStorage.setItem('chemistry-theme-v1',${JSON.stringify(theme)})`);
  for(const [width,height] of [[320,568],[390,844],[1280,900]]){
   usingTouch=width<700;
   await call('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:usingTouch});
   await call('Emulation.setTouchEmulationEnabled',{enabled:usingTouch,maxTouchPoints:1});
   await route('84102','P17');await closed();
   assert.equal(await js("document.documentElement.dataset.theme||'classic'"),theme);
   assert.ok((await headerFit()).ok,`launcher stays in ${theme} chrome at ${width}px`);
   await js(`document.querySelector('${trigger}').focus()`);await shot(theme+'-launcher-'+width);
   await click(trigger);await until(`document.querySelector('${drawer}[open]')&&document.activeElement.matches('${close}')`);
   await key('Tab',9);await shot(theme+'-drawer-'+width);
   const paint=await js(`(()=>{
    const one=s=>document.querySelector(s),cs=(s,p)=>getComputedStyle(one(s),p),bg=s=>cs(s).backgroundColor;
    const lum=c=>c.match(/\\d+/g).slice(0,3).map(Number).map(v=>v/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4).reduce((a,v,i)=>a+v*[.2126,.7152,.0722][i],0);
    const ratio=(a,b)=>{const x=lum(a),y=lum(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05)};
    const text=(s,b=s,p)=>ratio(cs(s,p).color,bg(b));
    const panel='${drawer}',launch='${trigger}',row='.topic-sidebar-group button',input='.topic-sidebar-filter-input';
    const heading='.topic-sidebar-chrome',gradient=cs(heading).backgroundImage.match(/rgb\\([^)]+\\)/g);
    const headerText=['h2','.topic-sidebar-kicker','.topic-sidebar-name'].flatMap(s=>gradient.map(b=>ratio(cs(heading+' '+s).color,b)));
    const focus=cs(input).outlineColor,indicator=cs('.topic-sidebar-group[data-current] h3','::before').backgroundColor;
    const d=one(panel),r=d.getBoundingClientRect();
    return {panel:bg(panel),scheme:cs(panel).colorScheme,fit:r.left>=0&&r.right<=innerWidth+1&&d.scrollWidth<=d.clientWidth+1,
     minText:Math.min(...headerText,text(launch),text('${close}'),text('.topic-sidebar-group h3',panel),text(row),text('.topic-sidebar-index',row),text('.topic-sidebar-arrow',row),text(input),text(input,input,'::placeholder')),
     minUI:Math.min(text('.topic-orbit-small',launch),ratio(indicator,bg(panel)),ratio(focus,bg(panel))),
     focus:one(input)===document.activeElement&&one(input).matches(':focus-visible')&&cs(input).outlineWidth==='2px'};
   })()`);
   assert.equal(paint.panel,expected.panel,theme);assert.equal(paint.scheme,expected.scheme,theme);
   assert.ok(paint.fit&&paint.focus&&paint.minText>=4.5&&paint.minUI>=3,JSON.stringify({theme,width,...paint}));
   console.log('Topic sidebar theme:',JSON.stringify({theme,width,...paint}));
   if(theme==='classic'&&width===1280){
    await call('Input.insertText',{text:'HF'});
    await until(`document.querySelector('.topic-sidebar-filter-input').value==='HF'`);
    assert.equal(await js("getComputedStyle(document.querySelector('.topic-sidebar-filter-input')).colorScheme"),'normal','Classic filled search retains its native clear-control palette');
    await shot('classic-filter-filled-1280');
    await key('Escape',27);await until(`document.querySelector('.topic-sidebar-filter-input').value===''`);
   }

   await key('Escape',27);await closed();
  }
 }
 console.log('Topic sidebar passed: desktop, 390px and 320px, animated open/retract, keyboard/Escape/backdrop, scroll and focus in theory, switch to worked/quiz/formulas, reader compatibility, route reset and reduced motion.');
}finally{ws?.close();chrome.kill('SIGTERM');server.close();await rm(profile,{recursive:true,force:true,maxRetries:4,retryDelay:300});}
