import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {once} from 'node:events';
import {readFile,mkdtemp,rm,writeFile,mkdir} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {launchChrome} from './launch-chrome.mjs';
import {reloadDocument} from './browser-page.mjs';
import {conceptPillMatches,conceptTextFields,planTopicConcepts} from '../src/concept-terms.js';
import {resolveConstants} from '../src/constants.js';
import {splitEquations} from '../src/split-equations.js';
import {isCalculationStep,solutionDisplayText,splitIslands,splitSignedQuantities,splitSolutionSteps,splitQuantities} from '../src/solution-steps.js';

const dist=path.resolve(process.env.DIST_DIR||'dist-test'),screens=process.env.CONCEPT_SCREENSHOTS;
if(screens)await mkdir(screens,{recursive:true});
const gc2='general-chemistry-2',prefix='/chemistry/';
const cases={'84101':['G10','G11','G12','G13','G14'],'84102':['P5','P6','P7','P8','P9','P10','P12','P14','P15','P16','P17'],'solid-state':['SS2'],[gc2]:['E2','E3','E8','E9','E10','E11'],nano:['N3'],nuclear:['E1']};
let offline=false;
const server=createServer(async(req,res)=>{
 try{
  const p=new URL(req.url,'http://127.0.0.1').pathname;
  if(offline||!p.startsWith(prefix)){res.statusCode=503;return res.end()}
  const rel=decodeURIComponent(p.slice(prefix.length))||'index.html';
  const file=path.resolve(dist,rel);
  if(!file.startsWith(dist+path.sep)){res.statusCode=404;return res.end()}
  const data=await readFile(file);
  res.setHeader('Cache-Control','no-store');
  res.setHeader('Content-Type',({'.html':'text/html; charset=utf-8','.js':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.png':'image/png','.webmanifest':'application/manifest+json'})[path.extname(file)]||'application/octet-stream');
  return res.end(data);
 }catch{res.statusCode=404;res.end()}
});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const origin=`http://127.0.0.1:${server.address().port}`;
const profile=await mkdtemp(path.join(tmpdir(),'chem-concepts-'));
let ws,chrome,id=0;const pending=new Map(),exceptions=[];
const sorted=x=>[...x].sort();
const topics={};
for(const [course,ids] of Object.entries(cases))for(const t of ids){
 const {content}=JSON.parse(await readFile(new URL(`../src/content/${course}/topics/${t}.json`,import.meta.url),'utf8'));
 topics[course+'/'+t]={content,plan:planTopicConcepts(course,content,t)};
}
const expected=(course,t,array,block,i)=>conceptTextFields(array,block).flatMap(({text,field})=>{
 const shown=resolveConstants(text);
 let prose=course==='84101'&&array==='theory'?splitEquations(shown).filter(s=>s.t==='text').map(s=>s.s):[shown];
 if(array==='worked'&&!field.startsWith('recitationSolution['))prose=(splitSolutionSteps(shown).length<2?[shown]:splitSolutionSteps(shown).filter(s=>!isCalculationStep(s))).flatMap(step=>splitIslands(solutionDisplayText(step)).flatMap(part=>part.equation?[]:splitQuantities(part.text).flatMap(q=>q.quantity?[]:splitSignedQuantities(q.text).filter(p=>!p.quantity).map(p=>p.text))));
 return prose.flatMap(line=>conceptPillMatches(line,course,topics[course+'/'+t].plan[array][i],t).map(m=>m.form.replace(/_([A-Za-z0-9]+)/g,'$1')));
});
try{
 const launch=await launchChrome(profile);chrome=launch.chrome;
 const tabs=await (await fetch(`http://127.0.0.1:${new URL(launch.endpoint).port}/json/list`)).json();
 ws=new WebSocket(tabs.find(t=>t.type==='page').webSocketDebuggerUrl);await once(ws,'open');
 ws.addEventListener('message',e=>{
  const m=JSON.parse(e.data);
  if(m.method==='Runtime.exceptionThrown')exceptions.push(m.params.exceptionDetails.text);
  if(m.method==='Fetch.requestPaused'){
   const local=m.params.request.url.startsWith(origin+prefix);
   ws.send(JSON.stringify({id:++id,method:local?'Fetch.continueRequest':'Fetch.failRequest',params:{requestId:m.params.requestId,...(local?{}:{errorReason:'BlockedByClient'})}}));
  }
  if(m.id&&pending.has(m.id)){const [resolve,reject]=pending.get(m.id);pending.delete(m.id);m.error?reject(Error(JSON.stringify(m.error))):resolve(m.result)}
 });
 const call=(method,params={})=>new Promise((resolve,reject)=>{const n=++id;pending.set(n,[resolve,reject]);ws.send(JSON.stringify({id:n,method,params}))});
 const js=async expression=>{const r=await call('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error(JSON.stringify(r.exceptionDetails));return r.result.value};
 const wait=async expression=>{for(let i=0;i<160;i++){try{if(await js(expression))return}catch(e){if(!/context|undefined|null/i.test(e.message))throw e}await new Promise(r=>setTimeout(r,40))}throw Error('Not ready: '+expression)};
 const go=async(t,selector='.theory',course=gc2)=>{const hash=`course/${course}/${t}`;await call('Page.navigate',{url:origin+prefix+'#'+hash});await wait(`document.readyState==='complete'&&document.querySelector('.app')?.dataset.route===${JSON.stringify(hash)}&&!!document.querySelector(${JSON.stringify(selector)})`)};
 const click=selector=>js(`document.querySelector(${JSON.stringify(selector)}).click()`);
 const text=selector=>js(`Array.from(document.querySelectorAll(${JSON.stringify(selector)}),e=>e.textContent)`);
 const withinWidth=()=>js('document.documentElement.scrollWidth<=innerWidth+1');
 const shot=async name=>{if(!screens)return;await js('new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))');await writeFile(path.join(screens,name+'.png'),Buffer.from((await call('Page.captureScreenshot',{format:'png'})).data,'base64'))};
 const key=async (key,code=key)=>{const windowsVirtualKeyCode={Enter:13,Escape:27,Space:32}[code];const params={key,code,windowsVirtualKeyCode,nativeVirtualKeyCode:windowsVirtualKeyCode};await call('Input.dispatchKeyEvent',{type:'rawKeyDown',...params});await call('Input.dispatchKeyEvent',{type:'keyUp',...params})};
 const card='.el-card:has(.concept-card)';
 const trig=`[role=button].concept-pill`;
 const gibbs='האנרגיה החופשית של גיבס';
 const selectGibbs=`Array.from(document.querySelectorAll('.theory ${trig}')).find(e=>e.textContent===${JSON.stringify(gibbs)})`;
 const placetrigger=async()=>{
  await js(`window.__pill=${selectGibbs};window.__pill.scrollIntoView({block:'center',behavior:'instant'})`);
  // Sidebar collapse and lazy figures can reflow the lesson after scrolling.
  // Wait for a stable, hittable trigger rather than dispatching at stale pixels.
  await wait(`(()=>{const p=window.__pill;if(!p?.isConnected)return false;const r=p.getClientRects()[0];if(!r)return false;const x=r.x+r.width/2,y=r.y+r.height/2;const middle=y>innerHeight*.23&&y<innerHeight*.72;if(!middle||!p.contains(document.elementFromPoint(x,y))){window.__pillPoint=null;window.scrollBy({top:y-innerHeight*.45,behavior:'instant'});return false}const old=window.__pillPoint;window.__pillPoint={x,y};return !!old&&Math.abs(old.x-x)<1&&Math.abs(old.y-y)<1})()`);
 };
 const xy=()=>js(`(()=>{const r=window.__pill.getClientRects()[0];const x=r.x+r.width/2,y=r.y+r.height/2;if(!window.__pill.contains(document.elementFromPoint(x,y)))throw Error('Gibbs trigger no longer hittable');return {x,y}})()`);
 const cardFits=`(()=>{const c=document.querySelector(${JSON.stringify(card)});if(!c)return false;const r=c.getBoundingClientRect();return r.x>=0&&r.y>=0&&r.right<=innerWidth+1&&r.bottom<=innerHeight+1&&c.scrollWidth<=c.clientWidth+1&&c.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))})()`;
 const checkCard=()=>js(cardFits);
 for(const d of ['Network','Runtime','Page'])await call(d+'.enable');
 await call('Fetch.enable',{patterns:[{urlPattern:'*'}]});
 for(const [width,height] of [[1280,900],[390,844],[320,844]]){
  await call('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:width<700});
  for(const [course,ids] of Object.entries(cases))for(const t of ids){
   await go(t,'.theory',course);
   const {content}=topics[course+'/'+t];
   assert.deepEqual(sorted(await text(`.theory ${trig}`)),sorted(content.theory.flatMap((b,i)=>expected(course,t,'theory',b,i))),course+'/'+t+' theory exact forms');
   assert.ok(await withinWidth(),t+' theory fits '+width);
   assert.equal(await js(`!!document.querySelector('.theory :is(a, table, .fig-scroll, .display-math) ${trig}')`),false,'no pills in excluded theory elements');
   await click('.tabs button:nth-child(2)');await wait("!!document.querySelector('.worked')");
   assert.deepEqual(await text(`.worked ${trig}`),[],'no pills in unrevealed worked pages or prompts');
   if(course===gc2&&t==='E11')assert.ok((await text('.worked .recitation-blocks')).some(p=>p.includes('משוואת ארניוס')),'the Arrhenius problem statement stays plain');
   for(const [i,b] of content.worked.entries()){
    const want=expected(course,t,'worked',b,i);if(!want.length)continue;
    const selector='#worked-'+(i+1);await click(selector+' > button');
    const got=await text(`${selector} .solution ${trig}`);
    assert.deepEqual(sorted(got),sorted(want),t+' worked '+(i+1)+' exact forms');
    assert.ok(await withinWidth(),t+' worked '+width);
   }
   await click('.tabs button:nth-child(3)');
   await wait("!!document.querySelector('.question-steps')");
   assert.deepEqual(await text(`.lesson-main ${trig}`),[],'no quiz pills');
   if(['E8','E9','E11','G12'].includes(t))for(let i=1;i<=content.quiz.length;i++){
    await click(`.question-steps button:nth-child(${i})`);
    assert.deepEqual(await text(`.lesson-main ${trig}`),[],`${t} quiz ${i} remains plain`);
   }
  }
  // Independent of the production matcher: the text is heat q, not quotient Q.
  await go('E8');
  const heat=await js(`(()=>{const p=[...document.querySelectorAll('.theory p')].find(e=>e.textContent.includes('אינם פונקציות מצב')&&e.textContent.includes('(q)'));return p&&{text:p.textContent,pills:[...p.querySelectorAll('.concept-pill')].map(e=>e.textContent)}})()`);
  assert.ok(heat?.text.includes('חום (q)'), 'fixture contains thermodynamic heat q');
  assert.ok(!heat.pills.some(t=>t==='q'||t==='Q'),'heat q stays plain in E8 at '+width);
  await js(`[...document.querySelectorAll('.theory p')].find(e=>e.textContent.includes('אינם פונקציות מצב')&&e.textContent.includes('(q)')).scrollIntoView({block:'center'})`);
  await shot('e8-heat-q-plain-'+width);
  // WebKit fragments a cloned inline pill around a nested short LTR isolate.
  // Require an atomic pill for each complete ΔH label, not a second/partial match.
  const hessPills=await js(`(()=>{const p=[...document.querySelectorAll('.theory p')].filter(e=>e.textContent.includes('פונקציית מצב')&&e.textContent.includes('ΔH'));return p.slice(0,2).flatMap(e=>[...e.querySelectorAll('.concept-pill')]).map(e=>({label:e.textContent,direction:e.dir,display:getComputedStyle(e).display,wrap:getComputedStyle(e).whiteSpace,rects:e.getClientRects().length,onlyShort:e.childNodes.length===1&&!!e.firstElementChild?.matches('.bidi-short')}))})()`);
  const deltas=hessPills.filter(p=>p.label==='ΔH');
  assert.equal(deltas.length,4,'four intact ΔH triggers at '+width);
  assert.ok(deltas.every(p=>p.direction==='ltr'&&p.onlyShort&&p.display==='inline-block'&&p.wrap==='nowrap'&&p.rects===1),JSON.stringify(deltas));
  assert.ok(hessPills.some(p=>p.label==='חוק הס'&&p.direction==='rtl'&&p.display==='inline'&&p.wrap==='normal'),'Hebrew concept stays wrap-capable');
  const longConcept=await js(`(()=>{const p=document.createElement('span'),b=document.createElement('bdi');p.className='el-pill concept-pill';p.dir='ltr';b.className='bidi-run';b.dir='ltr';b.textContent='long English concept label';p.append(b);document.querySelector('.theory p').append(p);const s=getComputedStyle(p),out=[s.display,s.whiteSpace];p.remove();return out})()`);
  assert.deepEqual(longConcept,['inline','normal'],'long LTR labels keep ordinary wrapping');
  await go('G1','.theory','84101');
  const versusText=`[...document.querySelectorAll('.theory p')].find(e=>e.textContent.includes('אינטנסיבי')&&e.textContent.includes('אקסטנסיבי')&&e.textContent.includes('לזיהוי'))`;
  await wait(`!!(${versusText})`);
  const comparison=await js(`(()=>{const p=${versusText};p.scrollIntoView({block:'center'});return {text:p.textContent,pills:[...p.querySelectorAll('.concept-pill')].map(e=>e.textContent)}})()`);
  assert.ok(comparison?.text.replace(/\p{Cf}/gu,'').replace(/\s+/g,' ').includes('אינטנסיבי מול אקסטנסיבי'),'fixture contains Hebrew versus');
  assert.ok(!comparison.pills.includes('מול'),'Hebrew versus stays plain at '+width);
  await shot('g1-versus-plain-'+width);
  await call('Page.navigate',{url:origin+prefix+'#course/84101/glossary/mole'});
  await wait(`!!document.querySelector('#g-mole')`);
  assert.ok((await text('#g-mole')).some(t=>t.includes('מול')&&t.includes('Mole')),'mole remains in the glossary');
  await go('E9','.lesson-main');await click('.tabs button:nth-child(1)');await wait("!!document.querySelector('.theory')");await placetrigger();
  assert.ok(await js(`!!document.querySelector('.theory .el-pill-formula')`),'existing molecule pills still render');
  const standardText=`[...document.querySelectorAll('.theory p')].find(p=>p.textContent.includes('146.5')&&p.textContent.includes('NO₂'))`;
  await wait(`!!(${standardText})`);
  const standard=await js(`(()=>{const p=${standardText};p.scrollIntoView({block:'center'});return {notation:[...p.querySelectorAll('bdi,[dir="ltr"]')].map(e=>e.textContent),concepts:[...p.querySelectorAll('.concept-pill')].map(e=>e.textContent)}})()`);
  assert.ok(standard.notation.some(t=>t.includes('ΔS°')),'standard-state entropy is intact in an LTR span at '+width);
  assert.ok(!standard.concepts.includes('ΔS'),'no partial entropy pill detaches the degree marker');
  await shot('e9-standard-state-'+width);
  await placetrigger();
  await shot('e9-prose-'+width);
  if(width>=700){
   await call('Input.dispatchMouseEvent',{type:'mouseMoved',x:1,y:1});
   const hit=await xy();
   assert.ok(await js(`document.elementFromPoint(${hit.x},${hit.y})?.closest('.concept-pill')===window.__pill`),'desktop hover physically hits the Gibbs pill');
   await call('Input.dispatchMouseEvent',{type:'mouseMoved',...hit});await wait(`!!document.querySelector(${JSON.stringify(card)})`);
   await wait(cardFits);await shot('e9-gibbs-card-'+width);await call('Input.dispatchMouseEvent',{type:'mouseMoved',x:1,y:1});
   await wait(`!document.querySelector(${JSON.stringify(card)})`);
  }else{
   await call('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:1});
   await call('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[await xy()]});await call('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
   await wait(cardFits);await shot('e9-gibbs-card-'+width);
   await click('.el-card:has(.concept-card) > .el-card-close');
   await call('Emulation.setTouchEmulationEnabled',{enabled:false});
  }
  await js('window.getSelection()?.removeAllRanges();window.__pill.focus({preventScroll:true})');assert.ok(await js('document.activeElement===window.__pill&&window.__pill.isConnected'),'focus trigger before Enter');await key('Enter');await wait(`!!document.querySelector(${JSON.stringify(card)})`);
  assert.ok(await js(`document.activeElement===document.querySelector(${JSON.stringify(card)})`),'keyboard focus moves into card');
  assert.ok(await checkCard(),'card visible and in bounds '+width);
  await js('scrollBy(0,170)');await wait(`!!document.querySelector(${JSON.stringify(card)})`);assert.ok(await checkCard(),'open card follows scroll or stays docked');
  assert.deepEqual(await text('.concept-card-expanded dt'),['G','H','T','S'],'Gibbs state quantities, not reaction changes');
  assert.deepEqual(await text('.concept-card-expanded .formula-pop-eq'),['G = H − T·S']);
  assert.deepEqual(await text('.concept-card-expanded dd'),['אנרגיה חופשית של גיבס, ב־J','אנתלפיה של המערכת, ב־J','טמפרטורה מוחלטת, בקלווין (K)','האנטרופיה של המערכת, ב־J/K']);
  assert.ok(await js("!!document.querySelector('.concept-card-expanded .concept-definition')&&document.querySelector('.concept-card-expanded .inline-formula-note').textContent.includes('J/(mol·K)')&&!document.querySelector('.concept-card-expanded :is(a,mark,button,[role=button])')"),'expanded Gibbs has no citations, highlights or nested controls');
  await key('Escape');assert.ok(await js(`!document.querySelector(${JSON.stringify(card)})&&document.activeElement===window.__pill`),'Escape restores focus');
  await key(' ','Space');await wait(`!!document.querySelector(${JSON.stringify(card)})`);
  await js(`location.hash='#course/${gc2}/glossary/gibbs-energy'`);
  await wait(`!!document.querySelector('#g-gibbs-energy')`);
  assert.match((await text('#g-gibbs-energy dd p:not(.g-say)'))[0],/G = H − TS/,'Gibbs glossary remains available');
  await go('SS2','.theory','solid-state');
  assert.ok((await text('.theory figcaption')).length,'caption fixture is present');
  assert.deepEqual(await text('.theory figcaption .concept-pill'),[],'figure captions stay outside glossary pill scope');
  const figureFormulas=await text('.theory figcaption .el-pill-formula');
  assert.ok(figureFormulas.includes('NaCl')&&figureFormulas.includes('Cl₂'),'chemical formula pills still render in figure captions');
  await js(`Array.from(document.querySelectorAll('.theory figcaption')).find(c=>c.textContent.includes('NaCl')&&c.textContent.includes('Cl₂'))?.scrollIntoView({block:'center'})`);
  await shot('ss2-molecules-'+width);
  await go('E11');
  assert.ok((await text('.theory h3')).some(t=>t.includes('ארניוס')),'Arrhenius heading fixture is present');
  assert.deepEqual(await text('.theory :is(h1,h2,h3,h4,h5,h6) .concept-pill'),[],'headings stay outside glossary pill scope');
  assert.ok((await text(`.theory ${trig}`)).includes('במשוואת ארניוס'),'the exact Arrhenius phrase still renders in prose');
  await js(`window.__pill=Array.from(document.querySelectorAll(${JSON.stringify('.theory '+trig)})).find(e=>e.textContent.includes('ארניוס'));window.__pill.scrollIntoView({block:'center'});window.__pill.focus({preventScroll:true})`);
  await key('Enter');await wait(`!!document.querySelector(${JSON.stringify(card)})`);
  assert.ok(await checkCard(),'Arrhenius card fits '+width);
  await shot('e11-arrhenius-card-'+width);
  const [arrheniusDef]=await text('.concept-card .concept-definition');
  assert.equal(await js("document.querySelector('.concept-card a').getAttribute('href')"),`#course/${gc2}/glossary/arrhenius`);
  await click('.concept-card a');await wait(`location.hash==='#course/${gc2}/glossary/arrhenius'&&!!document.querySelector('#g-arrhenius')`);
  assert.deepEqual(await text('#g-arrhenius dd p:not(.g-say)'),[arrheniusDef],'same definition in the card and its own course glossary');
 }
 // Check the three named radiation types in the standalone lesson's penetration paragraph.
 await call('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true});
 await go('E9','.theory','nuclear');
 await click('.avatar-trigger');await wait("!!document.querySelector('.theme-setting select')");
 await js("{const select=document.querySelector('.theme-setting select');select.value='scratchpad';select.dispatchEvent(new Event('change',{bubbles:true}));}");
 await wait("document.documentElement.dataset.theme==='scratchpad'");await click('.avatar-trigger');
 const nuclearAlpha=await js(`(()=>{const p=[...document.querySelectorAll('.theory p')].find(el=>el.textContent.startsWith('טווח החדירה אינו תכונה קבועה'));if(!p)return [];window.__alpha=[...p.querySelectorAll('.concept-pill')].find(el=>el.textContent==='אלפא');window.__alpha?.scrollIntoView({block:'center',behavior:'instant'});return [...p.querySelectorAll('.concept-pill')].map(el=>el.textContent)})()`);
 assert.deepEqual(nuclearAlpha,['אלפא','בטא','גמא']);
 assert.ok(await withinWidth(),'Nuclear E9 fits at phone width');
 await shot('nuclear-e9-alpha-inline-390');
 await wait(`(()=>{const r=window.__alpha.getBoundingClientRect();return window.__alpha.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))})()`);
 const alphaPoint=await js(`(()=>{const r=window.__alpha.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2}})()`);
 await call('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:1});
 await call('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[alphaPoint]});await call('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
 await wait(cardFits);
 assert.equal(await js("document.querySelector('.concept-card a').getAttribute('href')"),'#course/nuclear/glossary/alpha');
 await shot('nuclear-e9-alpha-card-390');
 await click('.el-card:has(.concept-card) > .el-card-close');
 await call('Emulation.setTouchEmulationEnabled',{enabled:false});
 await go('N3','.theory','nano');
 const nanoGibbs=await js(`(()=>{const b=[...document.querySelectorAll('.theory ${trig}')].find(e=>e.textContent==='באנרגיה החופשית של גיבס');b?.click();return !!b;})()`);
 assert.ok(nanoGibbs);await wait(`!!document.querySelector('.concept-card-expanded')`);
 assert.deepEqual(await text('.concept-card-expanded dt'),['G','H','T','S'],'shared Gibbs definition on another course');
 await wait('!!navigator.serviceWorker.controller');
 offline=true;await call('Network.emulateNetworkConditions',{offline:true,latency:0,downloadThroughput:0,uploadThroughput:0});
 await reloadDocument(call,js);await go('E9');await placetrigger();await js('window.__pill.click()');await wait(`!!document.querySelector(${JSON.stringify(card)})`);
 assert.deepEqual(await text('.concept-card-expanded dt'),['G','H','T','S']);
 await js(`location.hash='#course/${gc2}/glossary/gibbs-energy'`);await wait(`!!document.querySelector('#g-gibbs-energy')`);
 await go('E11');await js(`Array.from(document.querySelectorAll(${JSON.stringify('.theory '+trig)})).find(e=>e.textContent.includes('ארניוס')).click()`);await wait(`!!document.querySelector(${JSON.stringify(card)})`);
 await click('.concept-card a');await wait(`location.hash==='#course/${gc2}/glossary/arrhenius'&&!!document.querySelector('#g-arrhenius')`);
 assert.deepEqual(exceptions,[]);
 console.log('Concept pills Chromium passed: exact spans across all affected topics, assessment and nonmatch exclusions, heat q and Hebrew versus exclusions, preserved mole glossary entry, plain headings and captions, retained caption formula pills, physical hover/touch/keyboard, focus/scroll/geometry at 320/390/1280, expanded Gibbs in GC2 and Nano, glossary link equality and offline reload + navigation');
}finally{
 ws?.close();if(chrome){chrome.kill();await Promise.race([once(chrome,'close'),new Promise(r=>setTimeout(r,400))])}
 await rm(profile,{recursive:true,force:true,maxRetries:5});server.close();
}
