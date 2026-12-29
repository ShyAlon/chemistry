import {launchChrome} from './launch-chrome.mjs';
import {reloadDocument} from './browser-page.mjs';
import {createServer} from 'node:http';
import {readFile,writeFile,mkdir,mkdtemp,rm} from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {guide,overlapCases} from '../src/inorganic-quiz-prep.js';
import {prepTermData} from '../src/inorganic-prep-terms.js';
import {guideConceptFields} from './concept-coverage.mjs';
import {guideConceptBrowserProof} from './guide-concept-browser-proof.mjs';
import {inorganicPrepChapters} from '../src/inorganic-quiz-prep-routes.js';
const dist=path.resolve(process.env.DIST_DIR||'dist-test'),screens=process.env.INORGANIC_PREP_SCREENSHOTS;
if(screens)await mkdir(screens,{recursive:true});
const server=createServer(async(req,res)=>{try{const location=decodeURIComponent(new URL(req.url,'http://local').pathname);if(!location.startsWith('/chemistry/'))throw Error('outside mount');const file=path.resolve(dist,location.slice('/chemistry/'.length)||'index.html');if(!file.startsWith(dist+path.sep))throw Error('outside build');res.setHeader('Content-Type',({'.html':'text/html; charset=utf-8','.js':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp'})[path.extname(file)]||'application/octet-stream');res.end(await readFile(file))}catch{res.statusCode=404;res.end('Not found')}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const origin=`http://127.0.0.1:${server.address().port}`,profile=await mkdtemp('/tmp/inorganic-prep-browser-');
const {chrome,endpoint}=await launchChrome(profile,{loopbackOnly:true});let ws;
try{
 const tabs=await(await fetch(`http://127.0.0.1:${new URL(endpoint).port}/json/list`)).json();ws=new WebSocket(tabs.find(t=>t.type==='page').webSocketDebuggerUrl);await new Promise(r=>ws.addEventListener('open',r,{once:true}));
 let id=0;const pending=new Map(),errors=[],external=[];
 ws.addEventListener('message',e=>{const m=JSON.parse(e.data);if(m.method==='Runtime.consoleAPICalled'&&['error','warn'].includes(m.params.type))errors.push(...m.params.args.map(a=>a.description||a.value));if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails.exception?.description||m.params.exceptionDetails.text);if(m.method==='Fetch.requestPaused'){const p=m.params,local=p.request.url.startsWith(origin+'/');if(!local)external.push(p.request.url);ws.send(JSON.stringify({id:++id,method:local?'Fetch.continueRequest':'Fetch.failRequest',params:local?{requestId:p.requestId}:{requestId:p.requestId,errorReason:'BlockedByClient'}}))}if(m.id){const pair=pending.get(m.id);pending.delete(m.id);if(pair)m.error?pair[1](Error(JSON.stringify(m.error))):pair[0](m.result)}});
 const call=(method,params={})=>new Promise((r,j)=>{const n=++id;pending.set(n,[r,j]);ws.send(JSON.stringify({id:n,method,params}))});
 const js=async expression=>{const r=await call('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error(JSON.stringify(r.exceptionDetails));return r.result.value};
 const proof=guideConceptBrowserProof(js,guideConceptFields('inorganic',guide),{course:'prep',data:prepTermData});
 const until=async expr=>{for(let i=0;i<150;i++){try{if(await js(expr))return}catch(e){if(!/context|navigated/.test(e.message))throw e}await new Promise(r=>setTimeout(r,40))}throw Error('Timeout: '+expr+' at '+await js('location.hash')+' errors: '+JSON.stringify(errors)+' main: '+await js('document.querySelector(\'main\')?.textContent.slice(0,400)'))};
 const route=async part=>{await js(`location.hash=${JSON.stringify('course/84102/'+part)}`);await until(`document.querySelector('.app')?.dataset.route===${JSON.stringify('course/84102/'+part)}`)};
 const noOverflow=async label=>assert.ok(await js('document.documentElement.scrollWidth<=innerWidth+1'),label+' page overflow');
 const shot=async name=>{if(screens){const p=await call('Page.captureScreenshot',{format:'png'});await writeFile(path.join(screens,name+'.png'),Buffer.from(p.data,'base64'))}};
 await call('Page.enable');await call('Runtime.enable');await call('Network.enable');await call('Fetch.enable',{patterns:[{urlPattern:'*'}]});
 await call('Page.navigate',{url:origin+'/chemistry/index.html#course/84102'});await until(`!!document.querySelector('a[href="#course/84102/quiz-prep"]')`);
 const progress=await js(`localStorage.getItem('spectra-account-progress-v1:stub-learner:cache')`);
 await js(`document.querySelector('a[href="#course/84102/quiz-prep"]').click()`);await until(`!!document.querySelector('.iqp-vb-start')`);assert.equal(await js(`document.querySelectorAll('.iqp-chapter-card').length`),12);
 const opening='.iqp-opening > p:first-of-type';
 await proof.check(f=>f.key==='intro'||f.key==='scope'||f.key.startsWith('overview/'),'guide overview');
 const expectedPills=[
  ['ברדיוס אטומי','84102/glossary/atomic-radius'],
  ['לאורביטלים','84102/glossary/orbital'],
  ['להכלאה','84102/glossary/hybridization'],
  ['לאנתלפיה','general-chemistry-2/glossary/enthalpy'],
  ['ולאנטרופיה','general-chemistry-2/glossary/entropy'],
 ];
 for(const width of [390,1280]){
  await call('Emulation.setDeviceMetricsOverride',{width,height:1000,deviceScaleFactor:1,mobile:width<600});
  assert.equal(await js(`document.querySelector(${JSON.stringify(opening)}).textContent`),guide.scope,'the source prose is not rewritten');
  assert.deepEqual(await js(`[...document.querySelectorAll(${JSON.stringify(opening+' .concept-pill')})].map(p=>p.textContent)`),expectedPills.map(([form])=>form),'every intended written form, and no generic bonding or isolated adjective');
  assert.equal(await js(`document.querySelectorAll('.iqp-opening h2 .concept-pill, .iqp-chapter-card .concept-pill').length`),0,'no pills in headings or card links');
  for(const [selector,key] of [['.iqp-vb-start > p','valenceBond'],['.iqp-source-map > p','sourceMap']]){
   assert.equal(await js(`document.querySelector(${JSON.stringify(selector)}).textContent`),guide.overview[key]);
   assert.ok(await js(`!!document.querySelector(${JSON.stringify(selector+' .concept-pill')})`),'other overview prose uses the same rendering policy');
  }
  for(const [i,[,target]] of expectedPills.entries()){
   await js(`document.querySelectorAll(${JSON.stringify(opening+' .concept-pill')})[${i}].click()`);
   await until(`!!document.querySelector(${JSON.stringify('.el-card a[href="#course/'+target+'"]')})`);
   await js(`document.querySelector('.el-card-close').click()`);
   await until(`!document.querySelector('.el-card')`);
  }
  await noOverflow('overview '+width);
  await shot('overview-'+width);
 }
 await shot('overview');
 for(const width of [320,390,1280]){
  await call('Emulation.setDeviceMetricsOverride',{width,height:1000,deviceScaleFactor:1,mobile:width<600});
  for(const chapter of inorganicPrepChapters){
   await route('quiz-prep/'+chapter.id);await until(`document.querySelector('#iqp-chapter')?.value===${JSON.stringify(chapter.id)}&&!!document.querySelector('.iqp-page .theory-reader')`);
   if(width===1280)await proof.check(f=>f.key.startsWith(chapter.id+'/')&&!f.key.startsWith(chapter.id+'/example/'),'chapter '+chapter.id);
   await noOverflow(chapter.id+' '+width);assert.ok(await js(`document.querySelectorAll('.iqp-page .concept-pill').length>0`),chapter.id+' needs native concept pills');
   const expected=guide.chapters[chapter.id].examples.length;assert.equal(await js(`document.querySelectorAll('.iqp-example').length`),expected);
   // Open every worked example at phone width and desktop; no explanation is pre-revealed.
   for(let i=0;i<expected;i++){
    assert.ok(await js(`!document.querySelectorAll('.iqp-example')[${i}].querySelector('.solution')`));
    await js(`document.querySelectorAll('.iqp-example')[${i}].querySelector('button').click()`);await until(`!!document.querySelectorAll('.iqp-example')[${i}].querySelector('.solution')`);await noOverflow(chapter.id+' example '+i+' '+width);
    if(width===1280){
     const example=guide.chapters[chapter.id].examples[i];
     await proof.check(f=>f.key.startsWith(chapter.id+'/example/'+(example.id??i)+'/'),'revealed example '+example.id);
    }
    await js(`document.querySelectorAll('.iqp-example')[${i}].querySelector('button').click()`);
   }
   if(['valence-bond','bond-types','enthalpy','entropy'].includes(chapter.id)){
    await until(`!!document.querySelector('.iqp-page [data-prep-figure] svg')`);
    const clipped=await js(`(()=>[...document.querySelectorAll('[data-prep-figure] svg text')].filter(t=>t.getClientRects().length).filter(t=>{const b=t.getBBox(),v=t.ownerSVGElement.viewBox.baseVal;return b.x<v.x-1||b.y<v.y-1||b.x+b.width>v.x+v.width+1||b.y+b.height>v.y+v.height+1}).map(t=>t.textContent))()`);assert.deepEqual(clipped,[],chapter.id+' clipped custom labels');
    if(screens){await js(`document.querySelector('[data-prep-figure]').scrollIntoView({block:'center'})`);await shot(chapter.id+'-'+width)}
    if(width<650){assert.ok(await js(`(()=>{const f=document.querySelector('[data-prep-figure] .fig-scroll');return f.scrollWidth<=f.clientWidth+1&&!!f.querySelector('.iqp-mobile-drawing svg').getClientRects().length})()`),chapter.id+' compact figure fits without panning');await js(`document.querySelector('[data-prep-figure] .fig-zoom').click()`);await until(`!!document.querySelector('[data-prep-figure].zoomed .iqp-wide-drawing svg').getClientRects().length`);await js(`document.querySelector('[data-prep-figure] .fig-zoom').click()`);}
   }
  }
 }
 // Clear any inherited section focus so we observe the new route's focus handoff.
 await js(`document.getElementById('iqp-content')?.blur()`);
 await route('quiz-prep/radii');
 await until(`document.querySelector('#iqp-chapter')?.value==='radii'&&document.activeElement===document.getElementById('iqp-content')`);
 assert.ok(await js(`(()=>{const pill=document.querySelector('.iqp-page .concept-pill');pill?.focus();return !!pill&&document.activeElement===pill})()`),'radii glossary pill must have focus before trusted Enter');await call('Input.dispatchKeyEvent',{type:'keyDown',key:'Enter',code:'Enter',windowsVirtualKeyCode:13});await call('Input.dispatchKeyEvent',{type:'keyUp',key:'Enter',code:'Enter',windowsVirtualKeyCode:13});await until(`!!document.querySelector('.el-card .concept-card a[href*="glossary"]')`);await js(`document.querySelector('.el-card').focus()`);await call('Input.dispatchKeyEvent',{type:'keyDown',key:'Escape',code:'Escape',windowsVirtualKeyCode:27});await until(`!document.querySelector('.el-card')`);
 await js(`document.querySelector('.iqp-page .formula-face [tabindex]').focus()`);await until(`!!document.querySelector('.iqp-page .formula-tip.open')`);assert.ok(await js(`document.querySelector('.iqp-page .formula-tip.open .formula-explanation').textContent.length>20`));
 await js(`document.querySelector('.lesson-intro .source-trigger').click()`);await until(`!!document.querySelector('.source-popover')`);assert.ok(await js(`document.querySelector('.source-popover a').href.startsWith('https://')`));await js(`document.querySelector('.source-close').click()`);
 await route('quiz-prep/bond-types');await until(`!!document.querySelector('#iqp-orbitals')`);
 await proof.check(f=>f.key==='overlap/intro','overlap lab intro');
 for(let i=0;i<overlapCases.length;i++){
  await js(`document.querySelector('#iqp-orbitals').value='${i}';document.querySelector('#iqp-orbitals').dispatchEvent(new Event('change',{bubbles:true}))`);
  await js(`document.querySelector('[data-overlap-kind="${overlapCases[i].kind}"]').click()`);await until(`!document.querySelector('.iqp-overlap>.primary').disabled`);await js(`document.querySelector('.iqp-overlap>.primary').click()`);await until(`!!document.querySelector('.iqp-overlap .feedback.correct')`);
  const feedback='.iqp-overlap .feedback p:first-of-type';
  const authored=overlapCases[i].reason.text;
  // Reconstruct source notation from actual subscript elements. Plain text with
  // a missing underscore or an unformatted index must not pass this assertion.
  const restored=await js(`(()=>{const p=document.querySelector(${JSON.stringify(feedback)}).cloneNode(true);for(const sub of p.querySelectorAll('sub'))sub.replaceWith(document.createTextNode('_'+sub.textContent));return p.textContent;})()`);
  assert.equal(restored,authored,'overlap wording and subscript notation survive the move');
  await proof.check(f=>f.key==='overlap/after-feedback'||f.key==='overlap/cases/'+overlapCases[i].id,'overlap case '+overlapCases[i].id);
 }
 await call('Emulation.setDeviceMetricsOverride',{width:390,height:900,deviceScaleFactor:1,mobile:true});
 await js(`(()=>{const p=[...document.querySelectorAll('.iqp-page .concept-pill')].find(p=>p.textContent==='קשר δ');p.click()})()`);await until(`!!document.querySelector('.el-card a[href*="terms/delta-bond"]')`);assert.ok(await js(`(()=>{const r=document.querySelector('.el-card').getBoundingClientRect();return r.left>=0&&r.right<=innerWidth+1})()`));await js(`document.querySelector('.el-card a[href*="terms/delta-bond"]').click()`);await until(`!!document.querySelector('#iqp-term-delta-bond.hl')`);await noOverflow('local glossary');
 await route('quiz-prep/practice/1');await until(`!!document.querySelector('.iqp-question[data-question="1"]')`);await js(`document.querySelectorAll('.iqp-question .choices button')[0].click()`);await until(`!document.querySelector('.iqp-submit').disabled`);await js(`document.querySelector('.iqp-submit').click()`);await until(`!!document.querySelector('.iqp-question .feedback.incorrect')`);await js(`document.querySelector('.iqp-question .feedback button').click()`);await until(`document.querySelector('.iqp-submit')?.disabled===true&&document.querySelector('.iqp-question [aria-pressed="true"]')===null`);
 for(const q of guide.questions){
  await route('quiz-prep/practice/'+q.id);await until(`!!document.querySelector('.iqp-question[data-question="${q.id}"]')`);assert.equal(await js(`document.querySelectorAll('.iqp-prompt .concept-pill').length`),0);
  if(q.type==='mcq')await js(`document.querySelectorAll('.iqp-question .choices button')[${q.correct}].click()`);
  else for(let i=0;i<q.fields.length;i++){
   await js(`(()=>{const e=document.querySelector('#iqp-number-${i}');Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(e,${JSON.stringify(String(q.fields[i].value))});e.dispatchEvent(new Event('input',{bubbles:true}));const s=e.closest('.numeric-row').querySelector('select');s.value=${JSON.stringify(q.fields[i].unit)};s.dispatchEvent(new Event('change',{bubbles:true}));})()`);
  }
  await js(`document.querySelector('.iqp-submit').click()`);await until(`!!document.querySelector('.iqp-question .feedback.correct')`);await noOverflow('question '+q.id);
  await proof.check(f=>f.key.startsWith('practice/'+q.id+'/'),'practice feedback '+q.id);
 }
 assert.ok(await js(`document.querySelector('.quiz-progress').textContent.includes('46 מתוך 46')`));
 await js(`document.querySelector('.avatar-trigger').click()`);await until(`!!document.querySelector('.theme-setting select')`);
 await js(`(()=>{const s=document.querySelector('.theme-setting select');s.value='scratchpad';s.dispatchEvent(new Event('change',{bubbles:true}));})()`);await until(`document.documentElement.dataset.theme==='scratchpad'`);await js(`document.querySelector('.avatar-trigger').click()`);
 await route('quiz-prep/practice/13');await until(`!!document.querySelector('.iqp-question[data-question="13"] .feedback.correct')`);await noOverflow('Scratchpad question 13');
 const contrast=await js(`(()=>{const rgb=s=>s.match(/[\\d.]+/g).map(Number),lum=c=>c.slice(0,3).map(v=>v/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4).reduce((s,v,i)=>s+v*[.2126,.7152,.0722][i],0);return ['.iqp-question .exercise-index','.iqp-question .iqp-prompt','.iqp-question>p a','.iqp-question .feedback h3'].map(q=>{const el=document.querySelector(q);let p=el;while(p){const bg=rgb(getComputedStyle(p).backgroundColor);if(bg.length===3||bg[3]===1){const a=lum(rgb(getComputedStyle(el).color)),b=lum(bg);return (Math.max(a,b)+.05)/(Math.min(a,b)+.05)}p=p.parentElement}return 0})})()`);
 assert.ok(contrast.every(n=>n>=4.5),'Scratchpad study text contrast: '+contrast.join(', '));
 if(screens){await js(`document.querySelector('.iqp-question .feedback').scrollIntoView({block:'center'})`);await shot('scratchpad-answer-390')}
 await route('quiz-prep/bond-types');await until(`!!document.querySelector('[data-prep-figure="prep-overlap-symmetry"] svg')`);await noOverflow('Scratchpad bond types');
 if(screens){await js(`document.querySelector('[data-prep-figure]').scrollIntoView({block:'center'})`);await shot('scratchpad-bond-types-390')}

 await route('quiz-prep/recall');await until(`!!document.querySelector('.iqp-page .theory-table-block')`);await noOverflow('recall');
 await proof.check(f=>f.key.startsWith('recall/'),'recall prose');
 proof.complete();
 await route('P17');await until(`!!document.querySelector('.prep-strip a[href="#course/84102/P18"]')`);assert.ok(await js(`document.querySelector('.prep-strip').textContent.includes('מתוך')`),'the step strip names the place in the path');
 await route('exercises');await until(`!!document.querySelector('#cx-hw10')`);assert.ok(await js(`!!document.querySelector('#cx-hw11 a[href="#course/84102/quiz-prep/hybridization"]')`));
 // Verify a real service-worker-controlled offline reload, not the previous DOM.
 await route('quiz-prep/valence-bond');await until(`!!document.querySelector('.iqp-page .theory-reader')`);await js('navigator.serviceWorker.ready.then(()=>true)');await reloadDocument(call,js);await until(`!!navigator.serviceWorker.controller&&!!document.querySelector('.iqp-page .theory-reader')`);
 await call('Network.emulateNetworkConditions',{offline:true,latency:0,downloadThroughput:0,uploadThroughput:0});await reloadDocument(call,js);await until(`!!document.querySelector('#iqp-chapter')&&document.querySelector('#iqp-chapter').value==='valence-bond'`);
 await route('quiz-prep/bond-types');await until(`!!document.querySelector('#iqp-orbitals')`);await route('quiz-prep/enthalpy');await until(`document.querySelector('#iqp-chapter')?.value==='enthalpy'&&!!document.querySelector('[data-prep-figure] svg')`);
 assert.equal(await js(`localStorage.getItem('spectra-account-progress-v1:stub-learner:cache')`),progress,'preparation never changes account scores');assert.deepEqual(errors,[]);assert.deepEqual(external,[]);
 console.log('INORGANIC PREP PASSED: 12 chapters at 320/390/1280; 29 worked examples; 46 graded questions; all 9 overlap cases; native pills/tooltips; local delta glossary; SVG bounds; lesson/exercise links; real offline reload; unchanged account progress.');
}finally{ws?.close();chrome.kill('SIGKILL');server.closeAllConnections();await new Promise(r=>server.close(r));await rm(profile,{recursive:true,force:true,maxRetries:5,retryDelay:100})}
