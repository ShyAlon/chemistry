// References browser gates (file name kept for the existing test:browser list): real Chromium against the local stub build.
// No external network, models, databases or accounts.
import {reloadDocument} from './browser-page.mjs';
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
 // Deterministic waits: reload is confirmed by a marker that only the old document carries, and an account switch by the avatar label.
 const reload=async sel=>{await js('window.__old=1');await call('Page.reload');for(let i=0;i<200;i++){if(await poll(`!window.__old&&document.readyState==='complete'&&!!document.querySelector(${JSON.stringify(sel)})`)){await poll('new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))');return}await wait(50)}throw Error('reload: missing '+sel)};
 const asUser=async(uid,label)=>{await js(`window.__setStubUser(${uid?JSON.stringify(uid):'null'})`);for(let i=0;i<200;i++){if(await poll(`(document.querySelector('.avatar-trigger')?.getAttribute('aria-label')||'').includes(${JSON.stringify(label)})`))return;await wait(50)}throw Error('account switch not shown: '+label)};
 const KEY='spectra-planner-v1:'+encodeURIComponent('stub-learner');
 const setVal=(sel,v)=>js(`(()=>{const el=document.querySelector(${JSON.stringify(sel)});const proto=el.tagName==='SELECT'?HTMLSelectElement.prototype:HTMLInputElement.prototype;Object.getOwnPropertyDescriptor(proto,'value').set.call(el,${JSON.stringify(v)});el.dispatchEvent(new Event(el.tagName==='SELECT'?'change':'input',{bubbles:true}))})()`);
 const iso=n=>js(`(()=>{const d=new Date();d.setDate(d.getDate()+${n});const p=x=>String(x).padStart(2,'0');return d.getFullYear()+'-'+p(d.getMonth()+1)+'-'+p(d.getDate())})()`);
 // G3 ammonium sulfate makes a tall ionic card. Exercise the real keyboard path.
 {
  const formula='(NH₄)₂SO₄';
  const trigger=`[...document.querySelectorAll('.theory .el-pill-formula')].find(e=>e.textContent.trim()===${JSON.stringify(formula)})`;
  const key=async name=>{const windowsVirtualKeyCode={Enter:13,End:35,Escape:27}[name];const args={key:name,code:name,windowsVirtualKeyCode};await call('Input.dispatchKeyEvent',{type:'keyDown',...args});await call('Input.dispatchKeyEvent',{type:'keyUp',...args});};
  for(const [width,height] of [[1100,800],[1100,360],[320,800]]){
   await call('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:false});
   await call('Page.navigate',{url:origin+'/chemistry/index.html#/course/84101/G3'});await ready('.theory .el-pill-formula');
   assert.ok(await js(`(()=>{const e=${trigger};if(!e)return false;e.scrollIntoView({block:'center'});e.focus();return document.activeElement===e})()`),'G3 formula trigger');
   await key('Enter');await ready('.el-card .ionic-notation');
   const before=await js(`(()=>{const c=document.querySelector('.el-card'),r=c.getBoundingClientRect(),t=c.querySelector('.el-card-title').getBoundingClientRect(),x=c.querySelector('.el-card-close').getBoundingClientRect();return {inBounds:r.top>=7&&r.bottom<=innerHeight-7&&r.left>=7&&r.right<=innerWidth-7,header:t.top>=r.top&&t.bottom<=r.bottom&&x.top>=r.top&&x.bottom<=r.bottom,focused:document.activeElement===c,overflow:c.scrollWidth>c.clientWidth+1,canScroll:c.scrollHeight>c.clientHeight}})()`);
   assert.ok(before.inBounds&&before.header&&before.focused&&!before.overflow,JSON.stringify({width,height,before}));
   await shot('ionic-g3-'+width+'x'+height);
   if(height===360||width===320){
    assert.ok(before.canScroll,'short desktop and phone have internal scroll');
    await key('End');await wait(300);
    assert.ok(await js(`(()=>{const c=document.querySelector('.el-card'),r=c.getBoundingClientRect(),n=c.querySelector('.lewis-note').getBoundingClientRect();return c.scrollTop>0&&n.top>=r.top&&n.bottom<=r.bottom})()`),'keyboard reaches bottom note');
    await shot('ionic-g3-'+width+'x'+height+'-scrolled');
   }
   await key('Escape');
   assert.ok(await js(`!document.querySelector('.el-card')&&document.activeElement===(${trigger})`),'Escape restores focus to G3 trigger');
  }
  console.log('IONIC CARD PASSED: G3 ammonium sulfate at 1100x800, 1100x360 and 320x800; viewport bounds, heading, close, keyboard scroll and focus return');
 }
 for(const width of [320,390,1280]){
  await call('Emulation.setDeviceMetricsOverride',{width,height:1400,deviceScaleFactor:1,mobile:false});
  await call('Page.navigate',{url:origin+'/chemistry/index.html#/references'});await ready('.ref-group-title');
  const landing=await js(`document.body.innerText`);
  assert.ok(!landing.includes('ניסוי הקראה בעברית'),'the read-aloud trial entry is gone');
  assert.ok(landing.includes('גאומטריה מולקולרית'),'geometry entry on the references landing');
  assert.deepEqual(await js(`[...document.querySelectorAll('.ref-group-title')].map(e=>e.textContent)`),['נוסחאות','טבלאות ויסודות','מבנה וצורה'],'landing groups');
  await call('Page.navigate',{url:origin+'/chemistry/index.html#/references/read-aloud'});await ready('.ref-group-title');
  assert.ok(!(await js(`document.body.innerText`)).includes('ניסוי הקראה'),'the old route shows the landing');
  await call('Page.navigate',{url:origin+'/chemistry/index.html#/references/geometry'});await ready('.geo-table');
  assert.equal(await js(`document.querySelectorAll('.geo-table td:not(.geo-empty)').length`),15,'15 shapes');
  assert.equal(await js(`document.querySelectorAll('.geo-table td.geo-empty').length`),10,'10 empty cells');
  assert.equal(await js(`document.querySelectorAll('.geo-table svg').length`),15);
  assert.ok(await js(`document.documentElement.scrollWidth<=innerWidth+1`),'no page overflow at '+width);
  assert.ok(await js(`[...document.querySelectorAll('.geo-table svg')].every(e=>{const r=e.getBoundingClientRect();return r.width>=80&&r.height>=70})`),'drawings stay readable');
  await js(`(()=>{const s=document.querySelector('.geo-scroll');s.scrollLeft=-(s.scrollWidth-s.clientWidth);return 1})()`);await wait(200);
  assert.ok(await js(`(()=>{const s=document.querySelector('.geo-scroll').getBoundingClientRect();const ths=[...document.querySelectorAll('.geo-table tbody tr:last-child th')].slice(0,${width<=600?1:2});return ths.length>=1&&ths.every(t=>{const r=t.getBoundingClientRect();return r.right<=s.right+1&&r.right>=s.right-200&&r.left>=s.left-1})})()`),'row labels stay in view after scrolling the table to its far end at '+width);
  await shot('geometry-'+width);
 }
 for(const width of [320,390,521,600,700]){
  await call('Emulation.setDeviceMetricsOverride',{width,height:900,deviceScaleFactor:1,mobile:false});
  await call('Page.navigate',{url:origin+'/chemistry/index.html#/course/84102/P15'});await wait(1500);
  for(const [f,expect] of [['SO₄²⁻','תהודה'],['SO₂','תהודה'],['NO','רדיקל'],['BF₃','חסר אלקטרונים'],['BF₄⁻','יון'],['AlCl₄⁻','יון'],['ICl₄⁻','אוקטט מורחב'],['PCl₅','אוקטט מורחב']]){
   assert.ok(await js(`(()=>{const e=[...document.querySelectorAll('.el-pill-formula')].find(x=>x.textContent===${JSON.stringify(f)});if(!e)return false;e.scrollIntoView({block:'center'});e.click();return true})()`),'pill '+f);await wait(400);
   assert.ok(await js(`!!document.querySelector('.el-card .lewis-svg')`),'Lewis drawing for '+f);
   assert.ok((await js(`document.querySelector('.el-card .lewis-box').innerText`)).includes(expect),f+' note');
   assert.ok(await js(`(()=>{const c=document.querySelector('.el-card').getBoundingClientRect(),v=document.querySelector('.el-card .lewis-svg').getBoundingClientRect();return v.width>=120&&v.left>=c.left&&v.right<=c.right+1})()`),'drawing fits the card at '+width);
   assert.ok(await js(`(()=>{const sv=document.querySelector('.el-card .lewis-svg');const num=(e,k)=>+e.getAttribute(k);const dots=[...sv.querySelectorAll(':scope > circle')].map(c=>[num(c,'cx'),num(c,'cy')]);const labels=[...sv.querySelectorAll(':scope > text:not(.lewis-total)')].map(t=>[num(t,'x'),num(t,'y')]);const segs=[...sv.querySelectorAll(':scope > line')].map(l=>[[num(l,'x1'),num(l,'y1')],[num(l,'x2'),num(l,'y2')]]);const dseg=(p,[u,v])=>{const dx=v[0]-u[0],dy=v[1]-u[1],L2=dx*dx+dy*dy||1;let t=((p[0]-u[0])*dx+(p[1]-u[1])*dy)/L2;t=Math.max(0,Math.min(1,t));return Math.hypot(p[0]-u[0]-t*dx,p[1]-u[1]-t*dy)};return [...sv.querySelectorAll(':scope > g')].every(g=>{const c=g.querySelector('circle');const q=[num(c,'cx'),num(c,'cy')],r=num(c,'r');const dd=labels.map(l=>Math.hypot(l[0]-q[0],l[1]-q[1]));if(dd.indexOf(Math.min(...dd))!==+g.getAttribute('data-atom'))return false;return dots.every(d=>Math.hypot(d[0]-q[0],d[1]-q[1])-r-1.9>=2.99)&&dd.every((x,k)=>x-r-9.5>=(k===+g.getAttribute('data-atom')?0.99:2.99))&&segs.every(sg=>dseg(q,sg)-r-1>=2.99)})})()`),'charge badges keep 3 units clear and sit nearest their atom: '+f+' at '+width);
   const isIon=/[⁺⁻]/.test(f);
   assert.equal(await js(`!!document.querySelector('.el-card .lewis-svg .lewis-bracket')&&!!document.querySelector('.el-card .lewis-svg .lewis-total')`),isIon,'bracket and total charge exactly for ions: '+f);
   if(f==='BF₄⁻'||f==='AlCl₄⁻')assert.ok((await js(`document.querySelector('.el-card .lewis-box').innerText`)).includes('מטענים פורמליים'),'omitted formal charge is listed: '+f);
   await js(`document.querySelector('.el-card-close').click()`);await wait(200);
  }
 }
 // Top bar on phones: Study Day stays, the other entries live in the "עוד" menu; wide screens keep every button.
 for(const width of [320,390]){
  await call('Emulation.setDeviceMetricsOverride',{width,height:700,deviceScaleFactor:1,mobile:false});
  await call('Page.navigate',{url:origin+'/chemistry/index.html#/course/84101/G1'});await ready('.header-tools');await wait(500);
  const bar=await js(`(()=>({h:document.querySelector('.header').getBoundingClientRect().height,over:document.documentElement.scrollWidth>innerWidth,shown:[...document.querySelectorAll('.header-tools button')].filter(e=>getComputedStyle(e).display!=='none'&&!e.closest('.hd-more-panel')).map(e=>e.textContent.trim())}))()`);
  if(width<=520)assert.equal(bar.h,104,'phone bar at '+width);assert.ok(!bar.over,'no horizontal overflow at '+width);
  assert.deepEqual(bar.shown.map(t=>t.replace(/\s*▾/,'')),['יום לימוד','כלים','עוד'],'three buttons on the phone bar at '+width);
  await js(`document.querySelector('.hd-more-btn').click()`);await wait(200);
  const menu=await js(`(()=>({exp:document.querySelector('.hd-more-btn').getAttribute('aria-expanded'),items:[...document.querySelectorAll('.hd-more-item')].map(e=>[e.textContent,Math.round(e.getBoundingClientRect().height)])}))()`);
  assert.equal(menu.exp,'true');assert.deepEqual(menu.items.map(i=>i[0]),['כל הקורסים','מקראות','על המעבדה']);assert.ok(menu.items.every(i=>i[1]>=44),'44px menu items at '+width);
  await js(`document.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape'}))`);await wait(150);
  assert.equal(await js(`document.querySelector('.hd-more-panel')`),null,'Escape closes the menu');
  await js(`document.querySelector('.hd-more-btn').click()`);await wait(150);
  await js(`document.body.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}))`);await wait(150);
  assert.equal(await js(`document.querySelector('.hd-more-panel')`),null,'outside tap closes the menu');
  await js(`document.querySelector('.hd-more-btn').click()`);await wait(150);
  await js(`[...document.querySelectorAll('.hd-more-item')].find(e=>e.textContent==='מקראות').click()`);await wait(500);
  assert.ok((await js('location.hash')).includes('references'),'menu item navigates');assert.equal(await js(`document.querySelector('.hd-more-panel')`),null,'menu closes after a choice');
 }
 // Menu behaviour: plain disclosure, Tab past the last item closes it, focus returns to the button, About scrolls into view.
 await call('Emulation.setDeviceMetricsOverride',{width:390,height:700,deviceScaleFactor:1,mobile:false});
 await call('Page.navigate',{url:origin+'/chemistry/index.html#/course/84101/G1'});await ready('.header-tools');await wait(500);
 await js(`document.querySelector('.hd-more-btn').click()`);await wait(150);
 assert.equal(await js(`document.querySelectorAll('[role=menu],[role=menuitem]').length`),0,'plain disclosure, no menu roles');
 await js(`const l=[...document.querySelectorAll('.hd-more-item')].pop();l.focus();l.dispatchEvent(new KeyboardEvent('keydown',{key:'Tab',bubbles:true}))`);await wait(150);
 assert.equal(await js(`document.querySelector('.hd-more-panel')`),null,'Tab past the last item closes the menu');
 await js(`window.scrollTo(0,900);new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))`);
 await js(`document.querySelector('.hd-more-btn').click()`);await wait(150);
 await js(`[...document.querySelectorAll('.hd-more-item')].find(e=>e.textContent==='על המעבדה').click()`);await wait(600);
 assert.equal(await js(`document.activeElement.classList.contains('hd-more-btn')`),true,'focus returns to the more button');
 const about=await js(`(()=>{const r=document.querySelector('.about')?.getBoundingClientRect();return r?{top:r.top,h:r.height}:null})()`);
 assert.ok(about&&about.top>=0&&about.top<400,'About section scrolled into view: '+JSON.stringify(about));

 // Tools: landing with filter, VSEPR tool with prefill from the geometry table, back arrow.
 for(const width of [320,390,1280]){
  await call('Emulation.setDeviceMetricsOverride',{width,height:900,deviceScaleFactor:1,mobile:false});
  await call('Page.navigate',{url:origin+'/chemistry/index.html#/references/geometry'});await ready('.geo-table');await wait(400);
  const links=await js(`[...document.querySelectorAll('.geo-open')].map(a=>a.getAttribute('href'))`);
  assert.equal(links.length,15,'one open-in-tool link per geometry cell');assert.ok(links.includes('#/tools/vsepr/3-1')&&links.includes('#/tools/vsepr/4-2'));
  await js(`document.querySelector('.geo-open[href="#/tools/vsepr/3-1"]').click()`);await ready('.tool-result');await wait(300);
  let t=await js(`(()=>({h:document.querySelector('.tool-result h2').textContent,x:document.querySelector('.tool-stepper .val').textContent,over:document.documentElement.scrollWidth>innerWidth,small:[...document.querySelectorAll('.tools-page *')].filter(e=>e.children.length===0&&e.textContent.trim()&&parseFloat(getComputedStyle(e).fontSize)<18&&!e.closest('svg')).map(e=>e.textContent.slice(0,20)),tap:[...document.querySelectorAll('.tools-page button,.tools-page a')].filter(e=>e.getBoundingClientRect().height<44).map(e=>e.textContent)}))()`);
  assert.equal(t.h,'פירמידה משולשת','NH3-type prefill shows the pyramid');assert.equal(t.x,'3');assert.ok(!t.over,'no overflow at '+width);assert.deepEqual(t.small,[],'tools text is 18px or larger');assert.deepEqual(t.tap,[],'tools targets are 44px or taller');
  await js(`[...document.querySelectorAll('.tool-chip')].find(b=>b.textContent==='CH₄').click()`);await wait(200);
  assert.equal(await js(`document.querySelector('.tool-result h2').textContent`),'טטראדרית');
  await js(`[...document.querySelectorAll('.tool-bar .tool-btn')].find(b=>b.textContent.includes('איפוס')).click()`);await wait(150);
  assert.equal(await js(`document.querySelector('.tool-result dd').textContent`),'AX₄ · CH₄');
  await js(`[...document.querySelectorAll('.tool-bar .tool-btn')].find(b=>b.textContent.includes('חזרה')).click()`);await wait(500);
  assert.ok((await js('location.hash')).includes('references/geometry'),'back returns to the geometry table');
  await call('Page.navigate',{url:origin+'/chemistry/index.html#/tools'});await ready('.tools-filter');await wait(300);
  assert.equal(await js(`document.querySelectorAll('.tool-card').length`),5);
  await js(`(()=>{const i=document.querySelector('.tools-filter');Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(i,'zzz');i.dispatchEvent(new Event('input',{bubbles:true}))})()`);await wait(200);
  assert.equal(await js(`document.querySelectorAll('.tool-card').length`),0,'filter hides non-matching tools');
  await js(`(()=>{const i=document.querySelector('.tools-filter');Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(i,'צורה');i.dispatchEvent(new Event('input',{bubbles:true}))})()`);await wait(200);
  assert.equal(await js(`document.querySelectorAll('.tool-card').length`),1,'filter finds the VSEPR tool');
  assert.ok(!(await js(`document.documentElement.scrollWidth>innerWidth`)),'landing has no overflow at '+width);
 }

 // Lewis tool: typed formula, resonance forms drawn, layout checks.
 for(const width of [320,390,1280]){
  await call('Emulation.setDeviceMetricsOverride',{width,height:900,deviceScaleFactor:1,mobile:false});
  await call('Page.navigate',{url:origin+'/chemistry/index.html#/tools/lewis'});await ready('.tool-formula');await wait(300);
  const setText=v=>js(`(()=>{const i=document.querySelector('.tool-formula');Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(i,${JSON.stringify(v)});i.dispatchEvent(new Event('input',{bubbles:true}))})()`);
  for(const [f,k] of [['CO3^2-',3],['NO3-',3],['SO4^2-',6],['O3',2],['H2O',1]]){
   await setText(f);await wait(250);
   assert.equal(await js(`document.querySelectorAll('.lewis-form svg').length`),k,f+' forms drawn');
   assert.ok(!(await js(`document.documentElement.scrollWidth>innerWidth`)),'no overflow for '+f+' at '+width);
  }
  await setText('CO3^2-');await wait(250);
  const t=await js(`(()=>({small:[...document.querySelectorAll('.tools-page *')].filter(e=>e.children.length===0&&e.textContent.trim()&&parseFloat(getComputedStyle(e).fontSize)<18&&!e.closest('svg')).map(e=>e.textContent.slice(0,20)),tap:[...document.querySelectorAll('.tools-page button,.tools-page a,.tools-page input')].filter(e=>e.getBoundingClientRect().height<44).map(e=>e.textContent)}))()`);
  assert.deepEqual(t.small,[],'Lewis tool text is 18px or larger');assert.deepEqual(t.tap,[],'Lewis tool targets are 44px or taller');
  await setText('NO3-');await wait(250);
  const fcLine=await js(`(()=>{const l=[...document.querySelectorAll('.tool-step .line')].find(e=>e.textContent.includes('N +1'));const b=l&&l.querySelector('bdi[dir=ltr]');return b?b.textContent:null})()`);
  assert.ok(fcLine&&fcLine.startsWith('N +1')&&fcLine.includes('O −1'),'formal-charge line is one left-to-right run at '+width+': '+fcLine);
  await js(`[...document.querySelectorAll('.tool-chip')].find(b=>b.textContent==='NH₄⁺').click()`);await wait(250);
  assert.equal(await js(`document.querySelector('.tool-formula').value`),'NH₄⁺');
  await setText('NaCl');await wait(200);assert.ok((await js(`document.querySelector('.tools-empty').textContent`)).includes('יוני'),'ionic note');
  await setText('xx');await wait(200);assert.ok((await js(`document.querySelector('.tools-empty').textContent`)).includes('לא הצלחתי'),'unreadable note');
  await js(`[...document.querySelectorAll('.tool-bar .tool-btn')].find(b=>b.textContent.includes('איפוס')).click()`);await wait(150);
  assert.equal(await js(`document.querySelector('.tool-formula').value`),'');assert.equal(await js(`document.querySelector('.tool-result')`),null,'reset clears the result');
 }

 // Ideal gas tool: unknown picker, unit selects, substituted steps, layout checks.
 for(const width of [320,390,1280]){
  await call('Emulation.setDeviceMetricsOverride',{width,height:900,deviceScaleFactor:1,mobile:false});
  await call('Page.navigate',{url:origin+'/chemistry/index.html#/tools/gas'});await ready('.gas-row');await wait(300);
  const fill=(id,v)=>js(`(()=>{const i=document.getElementById(${JSON.stringify(id)});Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(i,${JSON.stringify(v)});i.dispatchEvent(new Event('input',{bubbles:true}))})()`);
  const pick=(sel,v)=>js(`(()=>{const e=document.querySelector(${JSON.stringify(sel)});Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype,'value').set.call(e,${JSON.stringify(v)});e.dispatchEvent(new Event('change',{bubbles:true}))})()`);
  await js(`[...document.querySelectorAll('.tool-bar .tool-btn')].find(b=>b.textContent.includes('איפוס')).click()`);await wait(200);
  assert.equal(await js(`!!document.querySelector('.tool-result')`),false,'no result before input');
  await js(`[...document.querySelectorAll('.gas-pick .tool-chip')].find(b=>b.textContent.includes('(P)')||b.textContent.includes('P')&&b.textContent.includes('לחץ')).click()`);await wait(150);
  await fill('gas-v','5');await fill('gas-n','2');await fill('gas-t','300');await wait(250);
  assert.equal(await js(`document.querySelector('.tool-formula-title').textContent`),'P = 9.847 atm','ideal gas answer at '+width);
  const lines=await js(`[...document.querySelectorAll('.tool-step .line')].map(e=>({t:e.textContent,ltr:!!e.querySelector('bdi[dir=ltr]')}))`);
  assert.ok(lines.some(l=>l.t.replace(/\u00A0/g,' ')==='P = (2 mol × 0.08206 L·atm/(mol·K) × 300 K) / 5 L'&&l.ltr),'substitution line is one left-to-right run at '+width);
  await pick('select[aria-label="יחידה של טמפרטורה"]','°C');await wait(200);
  await fill('gas-t','25');await wait(250);
  assert.ok((await js(`document.querySelector('.tool-formula-title').textContent`)).startsWith('P = 9.786'),'Celsius converted');
  await fill('gas-t','1,000');await wait(250);
  assert.ok((await js(`document.querySelector('.gas-err').textContent`)).includes('מפריד אלפים'),'thousands separator is rejected');
  await fill('gas-t','-300');await wait(250);
  assert.ok((await js(`document.querySelector('.gas-err').textContent`)).includes('0 K'),'below absolute zero is explained');
  const g=await js(`(()=>({small:[...document.querySelectorAll('.tools-page *')].filter(e=>e.children.length===0&&e.textContent.trim()&&parseFloat(getComputedStyle(e).fontSize)<18&&!e.closest('svg')).map(e=>e.textContent.slice(0,20)),tap:[...document.querySelectorAll('.tools-page button,.tools-page a,.tools-page input,.tools-page select')].filter(e=>e.getBoundingClientRect().height<44).map(e=>e.tagName),over:document.documentElement.scrollWidth>innerWidth}))()`);
  assert.deepEqual(g.small,[],'gas tool text is 18px or larger');assert.deepEqual(g.tap,[],'gas tool targets are 44px or taller');assert.ok(!g.over,'no overflow at '+width);
  await js(`[...document.querySelectorAll('.tool-chip')].find(b=>b.textContent.includes('O₂')).click()`);await wait(250);
  assert.ok(!!(await js(`!!document.getElementById('gas-molar')`)),'molar mass field appears for grams');
  assert.equal(await js(`document.querySelector('.tool-formula-title').textContent`),'V = 12.23 L','grams example');
 }

 // Real gas tool: van der Waals pressure and Z, a from Z, validation, layout checks.
 for(const width of [320,390,1280]){
  await call('Emulation.setDeviceMetricsOverride',{width,height:900,deviceScaleFactor:1,mobile:false});
  await call('Page.navigate',{url:origin+'/chemistry/index.html#/tools/gas-real'});await ready('.gas-row');await wait(300);
  const fill=(id,v)=>js(`(()=>{const i=document.getElementById(${JSON.stringify(id)});Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(i,${JSON.stringify(v)});i.dispatchEvent(new Event('input',{bubbles:true}))})()`);
  await js(`[...document.querySelectorAll('.tool-bar .tool-btn')].find(b=>b.textContent.includes('איפוס')).click()`);await wait(200);
  assert.equal(await js(`!!document.querySelector('.tool-result')`),false,'no real gas result before input');
  await fill('rg-n','1');await fill('rg-v','1');await fill('rg-t','300');await wait(150);
  await js(`[...document.querySelectorAll('.tool-chip')].find(b=>b.textContent==='CO₂').click()`);await wait(250);
  assert.equal(await js(`document.querySelector('.tool-formula-title').textContent`),'P = 22.12 atm, Z = 0.8987','vdW answer at '+width);
  const lines=await js(`[...document.querySelectorAll('.tool-step .line')].map(e=>({t:e.textContent.replace(/\u00A0/g,' '),ltr:!!e.querySelector('bdi[dir=ltr]')}))`);
  assert.ok(lines.some(l=>l.t.startsWith('V − nb = 1 L − 1 mol × 0.04267 L/mol')&&l.ltr),'free volume line is one left-to-right run at '+width);
  assert.ok(lines.some(l=>l.t==='P = 25.7153 atm − 3.592 atm = 22.12 atm'&&l.ltr),'pressure line at '+width);
  await fill('rg-v','0.04');await wait(250);
  assert.ok((await js(`document.querySelector('.gas-err').textContent`)).includes('nb'),'volume below nb is explained');
  await fill('rg-v','1');await fill('rg-a','3,592');await wait(250);
  assert.ok((await js(`document.querySelector('.gas-err').textContent`)).includes('מפריד אלפים'),'thousands separator rejected');
  await js(`[...document.querySelectorAll('.tool-chip')].find(b=>b.textContent.includes('מ־Z')).click()`);await wait(300);
  assert.equal(await js(`document.querySelector('.tool-formula-title').textContent`),'a = 3.467 L²·atm/mol²','a from Z at '+width);
  await fill('rg-z','1.2');await wait(250);
  assert.ok((await js(`document.querySelector('.gas-err').textContent`)).includes('Z גבוה מדי')&&(await js(`document.querySelector('.gas-err').textContent`)).includes('1.0'),'high Z is explained with the bound at '+width);
  await js(`[...document.querySelectorAll('.tool-chip')].find(b=>b.textContent.includes('n מלחץ'))?.click()`);await wait(250);
  await js(`[...document.querySelectorAll('.tool-bar .tool-btn')].find(b=>b.textContent.includes('איפוס')).click()`);await wait(200);
  await js(`[...document.querySelectorAll('.tool-chip')].find(b=>b.textContent.includes('n מלחץ')).click()`);await wait(250);
  await js(`[...document.querySelectorAll('.tool-chip')].find(b=>b.textContent.includes('n של NH')).click()`);await wait(300);
  assert.equal(await js(`document.querySelector('.tool-formula-title').textContent`),'n = 1.324 mol','n from measured pressure at '+width);
  const nl=await js(`[...document.querySelectorAll('.tool-step .line')].map(e=>e.textContent.replace(/\u00A0/g,' '))`);
  assert.ok(nl.some(t=>t.startsWith('n₀ = PV / (RT)')),'ideal starting guess at '+width);
  assert.ok((await js(`document.querySelector('.tool-result').textContent`)).includes('פתרונות נוספים'),'extra roots are named at '+width);
  await fill('rg-p','-3');await wait(250);
  assert.ok((await js(`document.querySelector('.gas-err').textContent`)).includes('0'),'negative pressure is explained at '+width);
  const g=await js(`(()=>({small:[...document.querySelectorAll('.tools-page *')].filter(e=>e.children.length===0&&e.textContent.trim()&&parseFloat(getComputedStyle(e).fontSize)<18&&!e.closest('svg')).map(e=>e.textContent.slice(0,20)),tap:[...document.querySelectorAll('.tools-page button,.tools-page a,.tools-page input,.tools-page select')].filter(e=>e.getBoundingClientRect().height<44).map(e=>e.tagName),over:document.documentElement.scrollWidth>innerWidth}))()`);
  assert.deepEqual(g.small,[],'real gas text is 18px or larger');assert.deepEqual(g.tap,[],'real gas targets are 44px or taller');assert.ok(!g.over,'no overflow at '+width);
 }

 // MO tool: diagram, configuration, bond order, compare mode, layout checks.
 for(const width of [320,390,1280]){
  await call('Emulation.setDeviceMetricsOverride',{width,height:900,deviceScaleFactor:1,mobile:false});
  await call('Page.navigate',{url:origin+'/chemistry/index.html#/tools/mo'});await ready('.tool-formula');await wait(300);
  const fillN=(n,v)=>js(`(()=>{const i=document.querySelectorAll('.tool-formula')[${n}];Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(i,${JSON.stringify(v)});i.dispatchEvent(new Event('input',{bubbles:true}));return true})()`);
  await js(`[...document.querySelectorAll('.tool-bar .tool-btn')].find(b=>b.textContent.includes('איפוס')).click()`);await wait(200);
  assert.equal(await js(`!!document.querySelector('.tool-result')`),false,'no MO result before input');
  await fillN(0,'NO+');await wait(300);
  assert.ok(!!(await js(`!!document.querySelector('.tool-result svg')`)),'MO drawing at '+width);
  const t1=await js(`document.querySelector('.tool-result').textContent`);
  assert.ok(t1.includes('3')&&t1.includes('דיאמגנטי'),'NO+ bond order 3 and diamagnetic at '+width);
  await fillN(0,'O2');await wait(250);await fillN(1,'O2-');await wait(300);
  assert.ok((await js(`document.querySelector('[aria-label="השוואה"]').textContent`)).includes('π*2p'),'compare names the orbital at '+width);
  await fillN(1,'');await fillN(0,'HF');await wait(250);
  assert.ok(!!(await js(`!!document.querySelector('.tools-empty')`)),'unsupported pair is explained at '+width);
  await fillN(0,'N2');await wait(300);
  const g=await js(`(()=>({small:[...document.querySelectorAll('.tools-page *')].filter(e=>e.children.length===0&&e.textContent.trim()&&parseFloat(getComputedStyle(e).fontSize)<18&&!e.closest('svg')).map(e=>e.textContent.slice(0,20)),tap:[...document.querySelectorAll('.tools-page button,.tools-page a,.tools-page input,.tools-page select')].filter(e=>e.getBoundingClientRect().height<44).map(e=>e.tagName),over:document.documentElement.scrollWidth>innerWidth}))()`);
  assert.deepEqual(g.small,[],'MO text is 18px or larger');assert.deepEqual(g.tap,[],'MO targets are 44px or taller');assert.ok(!g.over,'no overflow at '+width);
 }

 // Share links: live address, share panel, hostile and broken links.
 for(const width of [320,1280]){
  await call('Emulation.setDeviceMetricsOverride',{width,height:900,deviceScaleFactor:1,mobile:false});
  const fillN=(n,v)=>js(`(()=>{const i=document.querySelectorAll('.tool-formula')[${n}];Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(i,${JSON.stringify(v)});i.dispatchEvent(new Event('input',{bubbles:true}));return true})()`);
  await call('Page.navigate',{url:'about:blank'});await wait(200);
  await call('Page.navigate',{url:origin+'/chemistry/index.html#tools/lewis/NH4%2B'});await ready('.tool-formula');await wait(400);
  assert.equal(await js(`document.querySelector('.tool-formula').value`),'NH4+','shared Lewis link prefills at '+width);
  assert.ok((await js(`document.querySelector('.tool-formula-title').textContent`)).includes('NH₄⁺'),'shared Lewis link shows the ion at '+width);
  await fillN(0,'NO3-');await wait(300);
  assert.equal(await js(`location.hash`),'#tools/lewis/NO3-','live link follows typing at '+width);
  await fillN(0,'NO+');await wait(300);
  assert.equal(await js(`location.hash`),'#tools/lewis/NO%2B','plus sign is escaped in the live link at '+width);
  assert.equal(await js(`document.querySelectorAll('.tool-share button').length`),1,'one share button at '+width);
  await js(`document.querySelector('.tool-share button').click()`);await wait(250);
  const sh=await js(`(()=>({url:document.querySelector('.share-url').value,links:[...document.querySelectorAll('.share-link')].map(a=>a.getAttribute('href')),copy:!![...document.querySelectorAll('.share-panel .tool-chip')].find(b=>b.textContent.includes('העתקת')),rel:[...document.querySelectorAll('.share-link')].every(a=>a.rel.includes('noopener')&&a.target==='_blank'),small:[...document.querySelectorAll('.tool-share *')].filter(e=>e.children.length===0&&e.textContent.trim()&&parseFloat(getComputedStyle(e).fontSize)<18).map(e=>e.textContent),tap:[...document.querySelectorAll('.tool-share button,.tool-share a,.tool-share input')].filter(e=>e.getBoundingClientRect().height<44||e.getBoundingClientRect().width<44).map(e=>e.tagName),over:document.documentElement.scrollWidth>innerWidth}))()`);
  assert.equal(sh.url,origin+'/chemistry/index.html#tools/lewis/NO%2B','share url at '+width);
  assert.equal(sh.links.length,3);assert.ok(sh.links[0].startsWith('https://wa.me/?text='));assert.ok(sh.links[1].startsWith('https://t.me/share/url?'));assert.ok(sh.links[2].startsWith('https://twitter.com/intent/tweet?'));
  assert.ok(sh.copy&&sh.rel,'copy button and safe link attributes at '+width);
  assert.deepEqual(sh.small,[],'share text is 18px or larger');assert.deepEqual(sh.tap,[],'share targets are 44px or taller');assert.ok(!sh.over,'no overflow with the share panel at '+width);
  // MO with compare
  await call('Page.navigate',{url:'about:blank'});await wait(200);
  await call('Page.navigate',{url:origin+'/chemistry/index.html#tools/mo/O2/O2-'});await ready('.tool-formula');await wait(400);
  assert.ok((await js(`document.querySelector('[aria-label="השוואה"]').textContent`)).includes('π*2p'),'shared MO compare link at '+width);
  await fillN(1,'O2^2-');await wait(300);
  assert.equal(await js(`location.hash`),'#tools/mo/O2/O2%5E2-','MO live link keeps the compare species at '+width);
  // VSEPR
  await call('Page.navigate',{url:'about:blank'});await wait(200);
  await call('Page.navigate',{url:origin+'/chemistry/index.html#tools/vsepr/3-1'});await ready('.tool-result');await wait(300);
  assert.equal(await js(`document.querySelectorAll('.tool-share button').length`),1,'VSEPR share button at '+width);
  // broken and hostile links do not crash or prefill
  await call('Page.navigate',{url:'about:blank'});await wait(200);
  await call('Page.navigate',{url:origin+'/chemistry/index.html#tools/lewis/%E0%A4%A'});await wait(900);
  assert.equal(await js(`!!document.querySelector('.header-tools')`),true,'broken escape does not crash the app at '+width);
  await call('Page.navigate',{url:'about:blank'});await wait(200);
  await call('Page.navigate',{url:origin+'/chemistry/index.html#tools/lewis/%3Cimg%20src%3Dx%20onerror%3D1%3E'});await ready('.tool-formula');await wait(300);
  assert.equal(await js(`document.querySelector('.tool-formula').value`),'','hostile formula is not prefilled at '+width);
  assert.equal(await js(`!!document.querySelector('.tool-result svg, .tool-result .tool-steps')`),false,'hostile formula gives no result at '+width);
 }
 await call('Emulation.setDeviceMetricsOverride',{width:1280,height:700,deviceScaleFactor:1,mobile:false});
 await call('Page.navigate',{url:origin+'/chemistry/index.html#/course/84101/G1'});await ready('.header-tools');await wait(500);
 const wide=await js(`[...document.querySelectorAll('.header-tools button')].filter(e=>getComputedStyle(e).display!=='none'&&!e.closest('.hd-more')).map(e=>e.textContent.trim())`);
 assert.deepEqual(wide,['כל הקורסים','יום לימוד','כלים','מקראות','על המעבדה'],'wide screens keep every button on the bar');
 // Equation lines cut out of Hebrew paragraphs (Inorganic P15/P16 and GC1): boxed, inside the screen, 18px or larger, text intact.
 for(const width of [320,390,1280]){
  await call('Emulation.setDeviceMetricsOverride',{width,height:900,deviceScaleFactor:1,mobile:width<500});
  const looks=async(route,prep)=>{
   await call('Page.navigate',{url:'about:blank'});await wait(150);
   await call('Page.navigate',{url:origin+'/chemistry/index.html#/'+route});await ready('.topic-page .theory');
   for(const step of prep||[]){await js(step);await wait(450)}
   return js(`(()=>{const eq=[...document.querySelectorAll('.split-eq')];return {n:eq.length,out:eq.filter(e=>{const r=e.getBoundingClientRect();return r.left<-1||r.right>innerWidth+1}).length,small:eq.filter(e=>parseFloat(getComputedStyle(e).fontSize)<18).length,empty:eq.filter(e=>!e.textContent.trim()).length,hebrew:eq.filter(e=>/[\u0590-\u05FF]/.test(e.textContent)).length,over:document.documentElement.scrollWidth>innerWidth+1,brace:/\{[A-Za-z]+\}/.test(document.body.innerText),scroll:eq.filter(e=>e.scrollWidth>e.clientWidth+1).length}})()`)
  };
  const tab=name=>`(()=>{[...document.querySelectorAll('.topic-page nav button')].filter(b=>b.textContent.includes(${JSON.stringify(name)})).forEach(b=>b.click());return 1})()`;
  const asks=[['course/84102/P15',null],['course/84102/P16',null],['course/84101/G10',[tab('בודקים'),'document.querySelector(\'[aria-label="שאלה 11"]\').click()']],['course/84101/G5',[tab('בודקים'),'document.querySelector(\'[aria-label="שאלה 7"]\').click()']],['course/84101/G5',[tab('בודקים'),'document.querySelector(\'[aria-label="שאלה 14"]\').click()']],['course/84101/G4',[tab('בודקים'),'document.querySelector(\'[aria-label="שאלה 5"]\').click()']]];
  for(const [route,prep] of asks){
   const r=await looks(route,prep);
   assert.ok(r.n>0,'equation lines appear on '+route+' at '+width);
   assert.equal(r.out,0,'equation lines stay inside the screen on '+route+' at '+width);
   assert.equal(r.small,0,'equation lines are 18px or larger on '+route+' at '+width);
   assert.equal(r.empty+r.hebrew,0,'equation lines hold no Hebrew and are not empty on '+route+' at '+width);
   assert.ok(!r.over,'no horizontal overflow on '+route+' at '+width);
   assert.equal(r.scroll,0,'equation lines wrap instead of scrolling sideways on '+route+' at '+width);
   assert.ok(!r.brace,'no {constant} placeholder shows on '+route+' at '+width);
  }
  await call('Page.navigate',{url:'about:blank'});await wait(150);
  await call('Page.navigate',{url:origin+'/chemistry/index.html#/course/84102/P1'});await ready('.topic-page .theory');
  assert.equal(await js(`document.querySelectorAll('.split-eq').length`),0,'topics outside the first rollout are not split at '+width);
 }
 console.log('REFERENCES PASSED: no read-aloud trial entry, old route falls back to the landing, grouped landing, Tools landing with filter, VSEPR and Lewis tools (prefill, chips, back, 18px text, no overflow at 320/390/1280), phone top bar with the עוד menu, Lewis section in the formula cards, geometry table with 15 drawings at 320/390/1280 without page overflow.');
}finally{ws?.close();chrome.kill('SIGTERM');server.close();await rm(profile,{recursive:true,force:true,maxRetries:4,retryDelay:300})}
