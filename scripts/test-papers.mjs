import {nuclearCo2Paper} from '../src/paper-nuclear-co2.js';
import {deepTest} from './lib/test-lanes.mjs';
import {spawn} from 'node:child_process';
import {launchChrome} from './launch-chrome.mjs';
import {createServer} from 'node:http';
import {readFile,mkdtemp,rm,writeFile,mkdir} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import assert from 'node:assert/strict';
let edition=1,offline=false,requests=0,failInstall=false;
const root=path.resolve(process.env.DIST_DIR||'dist'),out=process.env.PAPER_SCREENSHOTS;
if(out)await mkdir(out,{recursive:true});
const server=createServer(async(req,res)=>{
 requests++;
 if(offline){res.statusCode=503;return res.end('Offline test')}
 try{
  let file=decodeURIComponent(req.url.split('?')[0]).replace(/^\/chemistry\//,'')||'index.html';
  if(failInstall&&file.startsWith('orbitals/')&&file.endsWith('.png')){res.statusCode=503;return res.end('Interrupted update')}
  let body=await readFile(path.join(root,file));
  if(file==='sw.js')body=Buffer.from(body.toString().replace(/const VERSION=(.+);/,`const VERSION=$1+'-test${edition}';`));
  if(file==='index.html')body=Buffer.from(body.toString().replace('</head>',`<meta name="test-edition" content="${edition}"/></head>`));
  res.setHeader('Cache-Control','no-store');
  res.setHeader('Content-Type',({'.html':'text/html','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.png':'image/png','.webmanifest':'application/manifest+json'})[path.extname(file)]||'application/octet-stream');res.end(body);
 }catch{res.statusCode=404;res.end('Not found')}
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin=`http://127.0.0.1:${server.address().port}`;
const profile=await mkdtemp(path.join(tmpdir(),'chem-pwa-'));
const {chrome,endpoint}=await launchChrome(profile);
let ws,id=0;const pending=new Map();
try{
 const tabs=await(await fetch(`http://127.0.0.1:${new URL(endpoint).port}/json/list`)).json();
 ws=new WebSocket(tabs.find(t=>t.type==='page').webSocketDebuggerUrl);await new Promise(r=>ws.addEventListener('open',r,{once:true}));
 ws.addEventListener('message',e=>{const m=JSON.parse(e.data);if(m.id){const [resolve,reject]=pending.get(m.id)||[];pending.delete(m.id);m.error?reject?.(Error(JSON.stringify(m.error))):resolve?.(m.result)}});
 const call=(method,params={})=>new Promise((resolve,reject)=>{const n=++id;pending.set(n,[resolve,reject]);ws.send(JSON.stringify({id:n,method,params}))});
 const js=async expression=>{if(!expression.includes(';'))expression='return ('+expression+')';const r=await call('Runtime.evaluate',{expression:'(async()=>{'+expression+'})()',returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error(JSON.stringify(r.exceptionDetails));return r.result.value};
 const wait=async condition=>{for(let i=0;i<200;i++){if(await js(condition))return;await new Promise(r=>setTimeout(r,50))}throw Error('Not ready: '+condition+' '+await js('JSON.stringify({url:location.href,text:document.body.innerText.slice(0,1000),cells:document.querySelectorAll(".pt-cell").length})'))};
 const navigate=async hash=>{await call('Page.navigate',{url:origin+'/chemistry/'+hash});await wait(`document.readyState==='complete'&&!!document.querySelector('.header')&&document.querySelector('.app')?.dataset.route===decodeURIComponent(location.hash.slice(1))&&[...document.querySelectorAll('main')].some(el=>el.offsetParent!==null&&el.getAttribute('role')!=='status')`)};
 const shot=async name=>{if(out)await writeFile(path.join(out,name+'.png'),Buffer.from((await call('Page.captureScreenshot',{format:'png'})).data,'base64'))};
 await call('Network.enable');await call('Runtime.enable');await call('Page.enable');
 const errors=[];ws.addEventListener('message',e=>{const m=JSON.parse(e.data);if(m.method==='Runtime.exceptionThrown')errors.push(m.params);if(m.method==='Runtime.consoleAPICalled'&&m.params.type==='error')console.error('Browser:',...m.params.args.map(a=>a.description||a.value))});
 const geometry=async()=>{const g=await js(`({w:innerWidth,scroll:document.documentElement.scrollWidth,footer:document.querySelector('.site-footer').getBoundingClientRect().bottom,height:innerHeight})`);assert.ok(g.scroll<=g.w+1,JSON.stringify(g));assert.ok(Math.abs(g.footer-g.height)<2,JSON.stringify(g))};
 const clickTab=async n=>{await js(`document.querySelectorAll('.paper-tabs button')[${n}].click();true`);await wait(`document.querySelectorAll('.paper-tabs button')[${n}].getAttribute('aria-current')==='step'`)};
 const nuclearRoute='course/nuclear/papers/co2-to-co';
 const posterRoute=nuclearRoute+'/poster';
 const perovskiteRoute='course/nano/papers/perovskite-tandem-2025';
 const center=async selector=>{
  const sel=JSON.stringify(selector);
  await js(`document.querySelector(${sel}).scrollIntoView({block:'center',behavior:'instant'});true`);
  return js(`const r=document.querySelector(${sel}).getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2}`);
 };
 const tap=async selector=>{const point=await center(selector);await call('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[point]});await call('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});};
 const checkGlossary=async (id,width,capture=false)=>{
  const panel='.paper-glossary',summary=panel+' summary';
  await wait(`!!document.querySelector('${summary}')`);
  assert.ok(await js(`document.querySelectorAll('${panel} dt').length>0`));
  assert.ok(await js(`!!(document.querySelector('${panel}').compareDocumentPosition(document.querySelector('#paper-section-0'))&Node.DOCUMENT_POSITION_FOLLOWING)`));
  assert.equal(await js(`document.querySelector('${panel} details').open`),false);
  assert.equal(await js(`document.querySelector('${panel} dl').getClientRects().length`),0);
  await js(`document.querySelector('${panel}').scrollIntoView({block:'start',behavior:'instant'});true`);
  if(capture)await shot(id+'-glossary-closed-'+width);
  await js(`document.querySelector('${summary}').focus();document.querySelector('${summary}').click();true`);
  await wait(`document.querySelector('${panel} details').open`);
  assert.ok(await js(`document.querySelector('${panel} dl').getClientRects().length>0`));
  await geometry();
  await js(`document.querySelector('${panel}').scrollIntoView({block:'start',behavior:'instant'});true`);
  if(capture)await shot(id+'-glossary-open-'+width);
  await js(`document.querySelector('${summary}').click();true`);
  await wait(`!document.querySelector('${panel} details').open`);
 };
 const fullStudy=deepTest('study');
 const stored='{"N3":{"answers":{},"complete":true,"score":7}}';
 for(const width of fullStudy?[320,390,1280]:[390]){
  await call('Emulation.setDeviceMetricsOverride',{width,height:900,deviceScaleFactor:1,mobile:width<600});
  await navigate('#course/nano');await wait(`!!document.querySelector('.paper-entry')`);await geometry();await js(`document.querySelector('.paper-entry').scrollIntoView({block:'center'});true`);await shot('nano-map-'+width);
  assert.equal(await js(`document.querySelectorAll('.topic-card').length`),28);
  await js(`localStorage.setItem('spectra-course-nano-progress-v1',${JSON.stringify(stored)});true`);
  for(const id of ['shape-2026','pbse-2017']){
   await navigate('#course/nano');await wait(`!!document.querySelector('.paper-entry')`);await js(`document.querySelector('.paper-entry a[href="#course/nano/papers/${id}"]').click();true`);await wait(`!!document.querySelector('.paper-reading')`);await geometry();await shot(id+'-reading-'+width);
   await checkGlossary(id,width);
   assert.equal(await js(`document.querySelector('.paper-page').textContent.includes('פוטון נפלט')`),false);
   assert.ok(await js(`document.querySelectorAll('.paper-section').length>=11`));
   await js(`document.querySelector('.paper-mechanism').scrollIntoView({block:'center'});true`);await shot(id+'-diagram-'+width);
   await js(`document.querySelector('.paper-hero .source-trigger').click();true`);await wait(`!!document.querySelector('.source-popover')`);
   assert.ok(await js(`document.querySelector('.source-popover a').href.startsWith('https://')`));
   await js(`document.querySelector('.source-close').click();true`);
   await clickTab(1);await wait(`document.querySelectorAll('.paper-evidence').length===4`);await geometry();await shot(id+'-evidence-'+width);
   assert.ok(await js(`!!document.querySelector('.paper-comparison')`));
   assert.equal(await js(`document.querySelector('.paper-next .secondary').getAttribute('href')`),'#course/nano/papers/'+(id==='pbse-2017'?'shape-2026':'pbse-2017'));
   const details=await js(`document.querySelectorAll('.paper-example-list details').length`);assert.ok(details>=3);
   for(let i=0;i<details;i++){await js(`document.querySelectorAll('.paper-example-list details')[${i}].open=true;true`);assert.ok(await js(`document.querySelectorAll('.paper-example-list details')[${i}].textContent.length>100`))}
   await clickTab(2);await wait(`!!document.querySelector('.paper-oral')`);await geometry();
   for(let i=0;i<10;i++){
    await js(`document.querySelectorAll('.paper-oral .question-steps button')[${i}].click();true`);await wait(`document.querySelectorAll('.paper-oral .question-steps button')[${i}].getAttribute('aria-current')==='step'`);
    assert.equal(await js(`document.querySelector('.paper-reveal').getAttribute('aria-expanded')`),'false');
    await js(`document.querySelector('.paper-reveal').click();true`);await wait(`!!document.querySelector('[aria-label="נקודות בדיקה"]')`);
    assert.ok(await js(`document.querySelector('[aria-label="נקודות בדיקה"]').textContent.includes('שאלת המשך לתרגול')`));
   }
   await js(`document.querySelector('.paper-question').scrollIntoView({block:'start'});true`);await shot(id+'-oral-'+width);
   assert.equal(await js(`localStorage.getItem('spectra-course-nano-progress-v1')`),stored);
  }
  // The new guide appears on Nano's map, but does not join the legacy comparison pair.
  await navigate('#course/nano');await wait(`!!document.querySelector('.paper-entry a[href="#${perovskiteRoute}"]')`);
  await center('.paper-entry a[href="#'+perovskiteRoute+'"]');await shot('tandem-map-'+width);
  assert.equal(await js(`document.querySelectorAll('.paper-entry').length`),3);
  await js(`document.querySelector('.paper-entry a[href="#${perovskiteRoute}"]').click();true`);
  await wait(`document.querySelector('.app')?.dataset.route==='${perovskiteRoute}'&&!!document.querySelector('.pv-photon')`);
  await checkGlossary('tandem',width,true);
  assert.ok(await js(`document.querySelectorAll('.paper-reading .concept-pill').length>5`));
  assert.ok(await js(`document.querySelector('.paper-reading .paper-concept-pill').getClientRects().length===1`));
  await js(`const pill=[...document.querySelectorAll('.paper-reading .concept-pill')].find(el=>el.textContent==='פרובסקיט');pill.focus();true`);
  await call('Input.dispatchKeyEvent',{type:'keyDown',key:'Enter',code:'Enter',windowsVirtualKeyCode:13});
  await call('Input.dispatchKeyEvent',{type:'keyUp',key:'Enter',code:'Enter',windowsVirtualKeyCode:13});
  await wait(`document.querySelector('.el-card .concept-card')?.textContent.includes('ABX₃')`);
  await wait(`document.activeElement?.matches('.el-card')`);
  await call('Input.dispatchKeyEvent',{type:'keyDown',key:'Escape',code:'Escape',windowsVirtualKeyCode:27});
  await call('Input.dispatchKeyEvent',{type:'keyUp',key:'Escape',code:'Escape',windowsVirtualKeyCode:27});
  await wait(`!document.querySelector('.el-card')&&document.activeElement?.matches('.paper-concept-pill')`);

  assert.ok(await js(`document.querySelectorAll('.paper-reading .el-pill-formula').length>0`));
  // Tap/keyboard through the actual paper prose, not a standalone fixture.
  for(const [formula,charge] of [['NH₃⁺','+'],['SO₃⁻','−']]){
   const quoted=JSON.stringify(formula);
   const selector=await js(`const pill=[...document.querySelectorAll('.paper-reading .el-pill-formula')].find(el=>el.textContent===${quoted});pill?.setAttribute('data-test-group','active');return pill?'[data-test-group="active"]':null`);
   assert.ok(selector,formula);
   if(width<600)await tap(selector);else{
    await js(`document.querySelector('[data-test-group="active"]').focus();true`);
    await call('Input.dispatchKeyEvent',{type:'keyDown',key:'Enter',code:'Enter',windowsVirtualKeyCode:13});
    await call('Input.dispatchKeyEvent',{type:'keyUp',key:'Enter',code:'Enter',windowsVirtualKeyCode:13});
   }
   await wait(`document.querySelector('.el-card img.lewis-svg')?.naturalWidth>0`);
   assert.ok(await js(`document.querySelector('.el-card').textContent.includes('קבוצה במולקולה')`),formula);
   const asset=await js(`const img=document.querySelector('.el-card img.lewis-svg');const res=await fetch(img.currentSrc);const doc=new DOMParser().parseFromString(await res.text(),'image/svg+xml');return {ok:res.ok&&!doc.querySelector('parsererror')&&doc.documentElement.localName==='svg',hasR:[...doc.querySelectorAll('text')].some(el=>el.textContent==='R'),charge:doc.querySelector('.lewis-total')?.textContent,alt:img.alt}`);
   assert.ok(asset.ok&&asset.hasR&&asset.alt.includes('R'),formula);
   assert.ok(await js(`!document.querySelector('.el-card').textContent.includes('g/mol')`),formula);
   assert.equal(asset.charge,charge);
   assert.ok(await js(`const r=document.querySelector('.el-card').getBoundingClientRect();return r.left>=0&&r.right<=innerWidth+1&&r.top>=0&&r.bottom<=innerHeight+1`),formula);
   if(width===320){
    await js(`window.getSelection().removeAllRanges();true`);
    await shot('tandem-group-'+(charge==='+'?'ammonium':'sulfonate')+'-'+width);
   }
   if(width<600)await tap('.el-card-close');else{
    await call('Input.dispatchKeyEvent',{type:'keyDown',key:'Escape',code:'Escape',windowsVirtualKeyCode:27});
    await call('Input.dispatchKeyEvent',{type:'keyUp',key:'Escape',code:'Escape',windowsVirtualKeyCode:27});
   }
   await wait(`!document.querySelector('.el-card')&&document.activeElement?.matches('[data-test-group="active"]')`);
   await js(`document.querySelector('[data-test-group="active"]').removeAttribute('data-test-group');true`);
  }

  await wait(`!!document.querySelector('.paper-glossary')`);
  assert.ok(await js(`['פרובסקיט','טנדם','PEDOT:PSS'].every(term=>[...document.querySelectorAll('.paper-glossary dt')].some(el=>el.textContent===term))`));
  assert.ok(await js(`!!(document.querySelector('.paper-glossary').compareDocumentPosition(document.querySelector('#paper-section-0'))&Node.DOCUMENT_POSITION_FOLLOWING)`));
  await geometry();await shot('tandem-reading-'+width);
  assert.ok(await js(`!document.querySelector('.paper-reading').textContent.includes('**')`));
  assert.equal(await js(`document.querySelector('#paper-section-4 > p strong')?.textContent`),'ללא טיפול:');
  assert.equal(await js(`document.querySelector('.paper-next a').getAttribute('href')`),'#course/nano');
  assert.equal(await js(`!!document.querySelector('.paper-next .secondary, .paper-mechanism')`),false);
  assert.deepEqual(await js(`[...document.querySelectorAll('.paper-reading h2')].slice(0,3).map(h=>h.textContent.trim().replace('ⓘ',''))`),['תקציר','מוטיבציה','מה לוקחים מהמאמר']);
  await js(`document.querySelector('.paper-hero .source-trigger').click();true`);await wait(`document.querySelector('.source-popover a')?.href.includes('s41586-025-09773-7')`);
  assert.equal(await js(`document.querySelectorAll('.source-popover a').length`),2);
  await js(`document.querySelector('.source-close').click();document.querySelector('.paper-hero .source-trigger').blur();true`);
  await wait(`!document.querySelector('.source-popover')`);
  for(const [wave,layer] of [['500','pv-front'],['850','pv-back'],['1100',null]]){
   const sel='.pv-controls button[data-wave="'+wave+'"]';
   if(width<600)await tap(sel);else await js(`document.querySelector(${JSON.stringify(sel)}).click();true`);
   await wait(`document.querySelector('.pv-stack')?.dataset.wave==='${wave}'`);
   assert.equal(await js(`document.querySelectorAll('.pv-photon [aria-pressed=true]').length`),1);
   assert.equal(await js(`document.querySelector('.pv-layer[data-active=true]')?.classList[1]||null`),layer);
   await geometry();
  }
  await js(`document.querySelector('[data-wave="850"]').click();true`);
  await center('.pv-photon');await shot('tandem-light-'+width);
  const gapPill='.pv-photon .pv-term-trigger';
  if(width<600)await tap(gapPill);else{
   const pos=await center(gapPill);
   await call('Input.dispatchMouseEvent',{type:'mouseMoved',x:4,y:4});
   await call('Input.dispatchMouseEvent',{type:'mouseMoved',...pos});
  }
  await wait(`!!document.querySelector('.source-popover')&&document.querySelector('.source-popover p')?.textContent.includes('פס הערכיות')`);
  await wait(`getComputedStyle(document.querySelector('.source-popover')).opacity==='1'`);
  await shot('tandem-pill-'+width);
  await call('Input.dispatchKeyEvent',{type:'keyDown',key:'Escape',code:'Escape',windowsVirtualKeyCode:27});await wait(`!document.querySelector('.source-popover')`);
  await js(`document.querySelector('${gapPill}').blur();document.querySelector('${gapPill}').focus();true`);
  await wait(`document.querySelector('${gapPill}').getAttribute('aria-expanded')==='true'`);await js(`document.querySelector('.source-close').click();true`);
  for(const [i,state] of ['control','sa'].entries()){
   const sel='.pv-interface .pv-controls button:nth-child('+(i+1)+')';
   if(width<600)await tap(sel);else await js(`document.querySelector('${sel}').click();true`);
   await wait(`document.querySelector('.pv-junction')?.dataset.interface==='${state}'`);
   assert.equal(await js(`!!document.querySelector('.pv-molecule svg')`),state==='sa');
   await geometry();await center('.pv-junction');await shot('tandem-interface-'+state+'-'+width);
  }
  await clickTab(1);await wait(`!!document.querySelector('.pv-efficiency')`);await geometry();
  assert.equal(await js(`document.querySelectorAll('.paper-evidence').length`),4);
  const figureRefs=await js(`[...document.querySelectorAll('.paper-evidence .paper-source-figure a')].map(a=>({id:a.closest('[data-source-figure]').dataset.sourceFigure,href:a.href}))`);
  assert.deepEqual(figureRefs.map(f=>f.id),['figure-1','figure-2','figure-3','figure-4','supplement-62']);
  for(const [i,figure] of figureRefs.slice(0,4).entries())assert.equal(figure.href,'https://www.nature.com/articles/s41586-025-09773-7/figures/'+(i+1));
  assert.ok(figureRefs[4].href.endsWith('41586_2025_9773_MOESM1_ESM.pdf'));
  assert.equal(await js(`document.querySelectorAll('.paper-source-figure img').length`),0);
  await js(`document.querySelector('.paper-source-figure a').focus();true`);
  await geometry();await center('.paper-source-figure');await shot('tandem-source-links-'+width);
  assert.equal(await js(`document.querySelectorAll('.pv-current input[type=range]').length`),1);
  assert.equal(await js(`document.querySelector('.pv-current-series div:first-child bdi').textContent`),'16 mA/cm²');
  assert.match(await js(`document.querySelector('.pv-current-assumption').textContent`),/בטור.*שטחם המואר שווה/);
  assert.match(await js(`document.querySelector('.pv-current output strong').textContent`),/צפיפות זרם הקצר המשוערת/);
  assert.match(await js(`document.querySelector('#pv-retention-baseline').textContent`),/יעילות התחלתית/);
  for(const [key,label] of [['Home','12 mA/cm²'],['End','16 mA/cm²']]){
   await js(`document.querySelector('.pv-current input').focus();true`);
   await call('Input.dispatchKeyEvent',{type:'keyDown',key,code:key});
   await call('Input.dispatchKeyEvent',{type:'keyUp',key,code:key});
   await wait(`document.querySelector('.pv-current .pv-explain').textContent.includes('${label}')`);
  }
  await geometry();await center('.pv-current');await shot('tandem-current-'+width);
  if(width===320){await js(`document.querySelector('.pv-current').scrollIntoView({block:'start',behavior:'instant'});window.scrollBy({top:-96,behavior:'instant'});true`);await shot('tandem-current-top-320');}
  assert.ok(await js(`document.querySelector('.pv-retention svg').getAttribute('aria-label').includes('87')`));
  await js(`document.querySelector('.pv-retention button[data-baseline="32"]').click();true`);
  await wait(`document.querySelector('.pv-retention output').textContent.includes('27.84%')`);
  await center('.pv-retention');await shot('tandem-retention-'+width);
  if(width===320){await js(`document.querySelector('.pv-retention').scrollIntoView({block:'start',behavior:'instant'});window.scrollBy({top:-96,behavior:'instant'});true`);await shot('tandem-retention-top-320');}
  assert.equal(await js(`!!document.querySelector('.paper-comparison')`),false);
  assert.deepEqual(await js(`[...document.querySelectorAll('.pv-metric strong')].map(e=>e.textContent)`),['30.6%','30.2%','30.1%','29.6%']);
  assert.match(await js(`document.querySelector('.pv-efficiency figcaption').textContent`),/J–V.+1\.05 cm².+58a/);
  await js(`document.querySelector('.pv-efficiency summary').click();true`);await wait(`document.querySelector('.pv-efficiency details')?.open`);
  await center('.pv-values.pv-certified');await shot('tandem-efficiency-'+width);
  await center('.pv-efficiency figcaption');await shot('tandem-efficiency-source-'+width);
  for(let i=0;i<3;i++){
   await js(`document.querySelectorAll('.paper-example-list summary')[${i}].click();true`);
   assert.ok(await js(`document.querySelectorAll('.paper-example-list details')[${i}].open`));
  }
  assert.deepEqual(await js(`[...document.querySelectorAll('.paper-example-list article:first-of-type > p bdi.pv-ltr-token[dir=ltr]')].slice(0,3).map(e=>e.textContent)`),['Voc = 2.211 V','Jsc = 16.6 mA/cm²','FF = 83.4%']);
  await clickTab(2);await wait(`!!document.querySelector('.paper-oral')`);
  for(let i=0;i<4;i++){
   await js(`document.querySelectorAll('.paper-oral .question-steps button')[${i}].click();true`);
   assert.equal(await js(`document.querySelector('.paper-reveal').getAttribute('aria-expanded')`),'false');
   await js(`document.querySelector('.paper-reveal').click();true`);
   await wait(`!!document.querySelector('[aria-label="נקודות בדיקה"]')`);
   if(i===2)assert.match(await js(`document.querySelector('.paper-question h3').textContent`),/16\.6 mA\/cm²/);
  }
  await geometry();await center('.paper-question');await shot('tandem-oral-'+width);
  assert.equal(await js(`localStorage.getItem('spectra-course-nano-progress-v1')`),stored);
  await js(`document.querySelector('.paper-next a').click();true`);
  await wait(`document.querySelector('.app')?.dataset.route==='course/nano'&&!!document.querySelector('.topic-card')`);
  await js(`document.querySelector('.search-trigger').click();true`);
  await wait(`document.activeElement===document.querySelector('.search-row input')`);
  await js(`document.querySelector('.search-row input').select();true`);
  await call('Input.insertText',{text:width===390?'איך טיפול בממשק משפר תא פרובסקיט בטנדם':'All-perovskite tandem solar cells'});
  await wait(`document.querySelector('.search-result')?.textContent.includes('איך טיפול בממשק משפר תא פרובסקיט בטנדם')`);
  await js(`document.querySelector('.search-result').click();true`);
  await wait(`document.querySelector('.app')?.dataset.route==='${perovskiteRoute}'&&!!document.querySelector('.pv-photon')`);
  // Nuclear course card, entry and return path are isolated from the Nano pair.
  await navigate('#course/nuclear');await wait(`!!document.querySelector('.paper-entry')`);
  assert.deepEqual(await js(`[...document.querySelectorAll('.paper-entry a')].map(a=>a.getAttribute('href'))`),['#'+nuclearRoute]);
  assert.equal(await js(`document.querySelectorAll('.topic-card').length`),10);
  const progress=await js(`localStorage.getItem('spectra-course-nuclear-progress-v1')`);
  await js(`document.querySelector('.paper-entry a').click();true`);
  await wait(`document.querySelector('.app')?.dataset.route==='${nuclearRoute}'&&!!document.querySelector('.nuclear-cell')`);
  await geometry();
  await checkGlossary('nuclear',width);
  await js(`document.querySelector('.paper-hero .nuclear-poster-link').click();true`);
  await wait(`document.querySelector('.app')?.dataset.route==='${posterRoute}'&&!!document.querySelector('.nuclear-poster-prep')`);
  await geometry();
  assert.equal(await js(`document.querySelectorAll('.nuclear-poster-metric').length`),4);
  assert.equal(await js(`document.querySelectorAll('.nuclear-poster-question:not([open])').length`),6);
  assert.equal(await js(`document.querySelector('.nuclear-poster-prep').innerText.includes(document.querySelector('.nuclear-poster-question .solution p').textContent)`),false);
  await shot('nuclear-poster-prep-'+width);
  await center('.nuclear-poster-metric:nth-child(2)');await shot('nuclear-poster-evidence-'+width);
  for(let i=1;i<=6;i++){
   const summary='.nuclear-poster-rehearsal details:nth-of-type('+i+') summary';
   const sel=JSON.stringify(summary);
   await js(`document.querySelector(${sel}).click();true`);
   assert.ok(await js(`document.querySelector(${sel}).parentElement.open`));
   if(i===4){await center(summary);await shot('nuclear-poster-reveal-'+width);}
   await js(`document.querySelector(${sel}).click();true`);
   assert.equal(await js(`document.querySelector(${sel}).parentElement.open`),false);
  }
  assert.equal(await js(`localStorage.getItem('spectra-course-nuclear-progress-v1')`),progress);
  await js(`document.querySelector('.nuclear-poster-prep .back').click();true`);
  await wait(`document.querySelector('.app')?.dataset.route==='course/nuclear/E10'&&!!document.querySelector('.topic-page .nuclear-poster-link')`);
  await js(`document.querySelector('.topic-page .nuclear-poster-link').click();true`);
  await wait(`!!document.querySelector('.nuclear-poster-prep')`);
  await js(`document.querySelector('.nuclear-poster-sources .secondary').click();true`);
  await wait(`document.querySelector('.app')?.dataset.route==='${nuclearRoute}'&&!!document.querySelector('.nuclear-cell')`);
  assert.equal(await js(`document.querySelector('.paper-next a').getAttribute('href')`),'#course/nuclear');
  assert.equal(await js(`!!document.querySelector('.paper-next .secondary')`),false);
  assert.deepEqual(await js(`[...document.querySelectorAll('.paper-reading h2')].slice(0,3).map(h=>h.textContent.trim().replace('ⓘ',''))`),['תקציר','מוטיבציה','מה לוקחים מהמאמר']);
  const noOverflow=async()=>assert.ok(await js(`document.documentElement.scrollWidth<=innerWidth+1`));
  await center('.nuclear-cell');await noOverflow();await shot('nuclear-cell-'+width);
  assert.equal(await js(`document.querySelector('.nuclear-radical')?.textContent`),'CO₂•−');
  await center('.nuclear-hypothesis');await noOverflow();await shot('nuclear-mechanism-'+width);
  assert.equal(await js(`document.querySelectorAll('.paper-reading>.paper-section').length`),nuclearCo2Paper.sections.length);
  for(const visual of ['redox','radiation','energy','charge']){
   await center('[data-co2-visual="'+visual+'"]');await noOverflow();await shot('nuclear-foundation-'+visual+'-'+width);
  }
  const energyFits=await js(`const chart=document.querySelector('.co2-energy-chart'),svg=chart.querySelector('svg');const r=chart.getBoundingClientRect(),v=svg.getBoundingClientRect();return r.left>=0&&r.right<=innerWidth+.5&&v.width<=r.width+.5&&chart.scrollWidth<=chart.clientWidth+1`);
  assert.ok(energyFits,'energy diagram fits the page without panning');
  await center('.co2-energy-chart');await shot('nuclear-learning-energy-'+width);
  await js(`document.querySelector('.co2-energy-toggle').click();true`);
  await wait(`document.querySelector('.co2-energy-toggle').getAttribute('aria-pressed')==='false'&&!document.querySelector('svg .co2-energy-catalyzed')`);
  await js(`document.querySelector('.co2-energy-toggle').click();true`);
  await wait(`document.querySelector('.co2-energy-toggle').getAttribute('aria-pressed')==='true'&&!!document.querySelector('svg .co2-energy-catalyzed')`);
  assert.equal(await js(`document.querySelector('[data-co2-amount]').textContent`),'2.49 mmol');
  // Real keyboard input exercises the slider's accessible native controls.
  await js(`document.querySelector('[data-co2-fe]').focus();true`);
  await call('Input.dispatchKeyEvent',{type:'keyDown',key:'End',code:'End',windowsVirtualKeyCode:35});
  await call('Input.dispatchKeyEvent',{type:'keyUp',key:'End',code:'End',windowsVirtualKeyCode:35});
  await wait(`document.querySelector('[data-co2-fe]').value==='100'`);
  await wait(`document.querySelector('[data-co2-amount]').textContent==='3.11 mmol'`);
  await call('Input.dispatchKeyEvent',{type:'keyDown',key:'Home',code:'Home',windowsVirtualKeyCode:36});
  await call('Input.dispatchKeyEvent',{type:'keyUp',key:'Home',code:'Home',windowsVirtualKeyCode:36});
  await wait(`document.querySelector('[data-co2-amount]').textContent==='0.00 mmol'`);
  assert.equal(await js(`document.querySelector('[data-co2-charge]').textContent`),'600 C');
  await js(`document.querySelector('[data-co2-fe]').blur();true`);
  assert.equal(await js(`new Set([...document.querySelectorAll('.paper-reading [data-source-figure]')].map(x=>x.dataset.sourceFigure)).size`),6);

  const term='.nuclear-pills .nuclear-term-trigger';
  if(width<600){await tap(term)}else{
   await call('Input.dispatchMouseEvent',{type:'mouseMoved',x:4,y:4});
   await center(term);
   await js('await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));true');
   const pos=await js(`const b=document.querySelector('${term}'),r=b.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2;return {x,y,hittable:b.contains(document.elementFromPoint(x,y)),hover:b.matches(':hover')}`);
   assert.ok(pos.hittable&&!pos.hover,'desktop gamma pill must be hittable from outside before hover');
   await call('Input.dispatchMouseEvent',{type:'mouseMoved',x:pos.x,y:pos.y});
  }
  await wait(`document.querySelector('.source-popover a')?.getAttribute('href')==='#course/nuclear/glossary/gamma'`);
  await shot('nuclear-pill-'+width);
  await call('Input.dispatchKeyEvent',{type:'keyDown',key:'Escape',code:'Escape',windowsVirtualKeyCode:27});
  await wait(`!document.querySelector('.source-popover')`);
  await js(`document.querySelector('${term}').blur();document.querySelector('${term}').focus();true`);
  await wait(`document.querySelector('${term}').getAttribute('aria-expanded')==='true'`);
  await js(`document.querySelector('.source-close').click();true`);await wait(`!document.querySelector('.source-popover')`);
  await clickTab(1);await wait(`!!document.querySelector('.nuclear-experiment')`);
  assert.equal(await js(`!!document.querySelector('.paper-comparison')`),false);
  assert.equal(await js(`document.querySelectorAll('.paper-evidence').length`),4);
  assert.equal(await js(`document.querySelectorAll('.paper-evidence .paper-source-figure a').length`),5);
  assert.equal(await js(`document.querySelector('.co2-manuscript-link').href`),'https://www.osti.gov/servlets/purl/2503499');
  for(const [i,stage] of ['baseline','first','off','late'].entries()){
   const sel='.nuclear-stages button:nth-child('+(i+1)+')';
   if(width<600)await tap(sel);else await js(`document.querySelector('${sel}').click();true`);
   await wait(`document.querySelector('.nuclear-experiment [data-stage]')?.dataset.stage==='${stage}'`);
   assert.equal(await js(`document.querySelectorAll('.nuclear-stages [aria-pressed=true]').length`),1);
   await noOverflow();
   if(stage==='first'){
    assert.match(await js(`document.querySelector('.nuclear-experiment [data-stage]').innerText`),/1\.10 A/);
    assert.match(await js(`document.querySelector('.nuclear-experiment [data-stage]').innerText`),/25%/);
    await center('.nuclear-stages');await shot('nuclear-evidence-'+width);
   }
  }
  await center('.nuclear-droplet');await shot('nuclear-wetting-'+width);
  await js(`document.querySelector('.nuclear-predict summary').click();true`);
  assert.ok(await js(`document.querySelector('.nuclear-predict').open`));
  for(let i=0;i<nuclearCo2Paper.examples.length;i++){
   await js(`document.querySelectorAll('.paper-example-list summary')[${i}].click();true`);
   assert.ok(await js(`document.querySelectorAll('.paper-example-list details')[${i}].open`));
  }
  await clickTab(2);await wait(`!!document.querySelector('.paper-oral')`);
  for(let i=0;i<nuclearCo2Paper.oral.length;i++){
   await js(`document.querySelectorAll('.paper-oral .question-steps button')[${i}].click();true`);
   assert.equal(await js(`document.querySelector('.paper-reveal').getAttribute('aria-expanded')`),'false');
   await js(`document.querySelector('.paper-reveal').click();true`);
   await wait(`!!document.querySelector('[aria-label="נקודות בדיקה"]')`);
  }
  await noOverflow();await center('.paper-question');await shot('nuclear-oral-'+width);
  assert.equal(await js(`localStorage.getItem('spectra-course-nuclear-progress-v1')`),progress);
  await js(`document.querySelector('.paper-next a').click();true`);
  await wait(`document.querySelector('.app')?.dataset.route==='course/nuclear'&&!!document.querySelector('.topic-card')`);
  await js(`document.querySelector('.search-trigger').click();true`);
  await wait(`document.activeElement===document.querySelector('.search-row input')`);
  await js(`document.querySelector('.search-row input').select();true`);
  await call('Input.insertText',{text:'Radiation-assisted electrochemical reduction'});
  await wait(`document.querySelector('.search-result')?.textContent.includes('קרינת גמא ואלקטרוליזה')`);
  await js(`document.querySelector('.search-result').click();true`);
  await wait(`document.querySelector('.app')?.dataset.route==='${nuclearRoute}'&&!!document.querySelector('.nuclear-cell')`);
 }
 // A genuine service worker precache and network-offline reload, not structural inference.
 await wait(`!!navigator.serviceWorker.controller`);await wait(`!!document.querySelector('.avatar-trigger')`);await js(`document.querySelector('.avatar-trigger').click();true`);await wait(`!!document.querySelector('.avatar-offline')`);await js(`document.querySelector('.avatar-offline').click();true`);await wait(`document.querySelector('.pwa-status')?.textContent.includes('מוכן')`);await js(`document.querySelector('.ra-close').click();true`);
 offline=true;await call('Network.emulateNetworkConditions',{offline:true,latency:0,downloadThroughput:0,uploadThroughput:0});
 for(const route of ['course/nano/papers/shape-2026','course/nano/papers/pbse-2017',perovskiteRoute,nuclearRoute]){
  await navigate('#'+route);await wait(`!!document.querySelector('.paper-reading')`);await clickTab(1);await wait(`document.querySelectorAll('.paper-evidence').length===4`);await clickTab(2);await js(`document.querySelector('.paper-reveal').click();true`);await wait(`!!document.querySelector('[aria-label="נקודות בדיקה"]')`);
  if(route===nuclearRoute){
   await clickTab(0);await wait(`document.querySelectorAll('[data-co2-visual]').length===4`);
   assert.equal(await js(`document.querySelector('[data-co2-amount]').textContent`),'2.49 mmol');
   await clickTab(1);await wait(`document.querySelectorAll('.paper-evidence .paper-source-figure a').length===5`);
  }
  if(route===perovskiteRoute){
   await clickTab(1);
   await wait(`document.querySelectorAll('.paper-source-figure a').length===5&&!!document.querySelector('.pv-current input')&&!!document.querySelector('.pv-retention svg')`);
  }
  assert.equal(await js(`localStorage.getItem('spectra-course-nano-progress-v1')`),stored);
 }
 await navigate('#'+posterRoute);await wait(`document.querySelectorAll('.nuclear-poster-question').length===6`);
 assert.deepEqual(errors,[],'No runtime exceptions on paper journeys');
 console.log('PAPERS PASSED: Nuclear and three Nano routes; '+(fullStudy?'320/390/1280':'390')+'; search, reveals, figures, unchanged progress and real service-worker offline reloads on every guide.');
}finally{ws?.close();chrome.kill('SIGTERM');server.close();await rm(profile,{recursive:true,force:true,maxRetries:4,retryDelay:300})}

// Keep the Nuclear study-palette checks in the regular paper test lane.
await import('./test-scratchpad-poster-study.mjs');
