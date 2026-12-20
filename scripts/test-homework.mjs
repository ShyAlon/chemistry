import {launchChrome} from './launch-chrome.mjs';
import {reloadDocument} from './browser-page.mjs';
import {createServer} from 'node:http';
import {readFile,mkdtemp,rm,writeFile,mkdir} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import assert from 'node:assert/strict';
const root=path.resolve(process.env.DIST_DIR||'dist'),out=process.env.HOMEWORK_SCREENSHOTS;
if(out)await mkdir(out,{recursive:true});
const types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.png':'image/png','.webmanifest':'application/manifest+json'};
const server=createServer(async(req,res)=>{try{const file=decodeURIComponent(req.url.split('?')[0]).replace(/^\/chemistry\//,'')||'index.html';const local=path.resolve(root,file);if(!local.startsWith(root+path.sep))throw Error('route');const body=await readFile(local);res.setHeader('Cache-Control','no-store');res.setHeader('Content-Type',types[path.extname(file)]||'application/octet-stream');res.end(body)}catch{res.statusCode=404;res.end('Not found')}});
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
 let quietPrivate=false;
 const wait=async condition=>{for(let i=0;i<200;i++){if(await js(condition))return;await new Promise(r=>setTimeout(r,50))}if(quietPrivate)throw Error('A private pilot browser check did not become ready.');throw Error('Not ready: '+condition+' '+await js('location.href+" "+document.body.innerText.slice(0,300)'))};
 const navigate=async hash=>{await call('Page.navigate',{url:origin+'/chemistry/'+hash});await wait(`document.readyState==='complete'&&!!document.querySelector('.header')&&document.querySelector('.app')?.dataset.route===decodeURIComponent(location.hash.slice(1))&&[...document.querySelectorAll('main')].some(el=>el.offsetParent!==null&&el.getAttribute('role')!=='status')`)};
 const shot=async name=>{if(out)await writeFile(path.join(out,name+'.png'),Buffer.from((await call('Page.captureScreenshot',{format:'png'})).data,'base64'))};
 await call('Runtime.enable');await call('Page.enable');
 const course='general-chemistry-2',pathPrefix='#course/'+course+'/homework',url=pathPrefix+'/synthetic-one',saved='users/stub-learner/homework/synthetic-one';
 const fixture={version:1,id:'synthetic-one',course,title:'תרגיל הדגמה מקומי',provider:'manual',topics:['E1'],questions:[{id:'q-1',title:'שאלה לדוגמה',prompt:'לבדיקה בלבד: חפשו מונחים כמו אנטרופיה ואת הכרטיסים למינים O₂ וגם ¹³C.',steps:[{label:'בחירת קשר',text:'מחשבים ריכוז על ידי חלוקת הכמות בנפח הליטרים.',math:'c = n / V'},{label:'הצבה עם יחידות',text:'בדיקת כרטיסי אנטרופיה, O₂ ו־¹³C גם בפתרון.',math:'c = 0.50 mol / 2.0 L',diagram:{title:'דוגמה לתרשים סכמטי',columns:[{label:'AO',levels:[{label:'1s',orbitals:[1]}]},{label:'MO',levels:[{label:'σ*',orbitals:[0]},{label:'σ',orbitals:[2]}]},{label:'AO',levels:[{label:'1s',orbitals:[1]}]}]}}],answer:'0.25 mol/L',check:'הכפלה בנפח מחזירה 0.50 מול.',uncertainties:[]}]};
 const valid=path.join(profile,'synthetic.json'),bad=path.join(profile,'bad.json');await writeFile(valid,JSON.stringify(fixture),{mode:0o600});await writeFile(bad,JSON.stringify({...fixture,course:'84102'}),{mode:0o600});
 const pick=async p=>{const {root}=await call('DOM.getDocument');const {nodeId}=await call('DOM.querySelector',{nodeId:root.nodeId,selector:'.hw-pick input'});assert.ok(nodeId);await call('DOM.setFileInputFiles',{nodeId,files:[p]});};
 await call('Page.addScriptToEvaluateOnNewDocument',{source:`navigator.serviceWorker.register=()=>Promise.reject(new Error('offline worker tested separately'));try{const key='stub-progress-cloud';if(!sessionStorage.getItem(key))sessionStorage.setItem(key,JSON.stringify(['stub-learner','different-student','private-control-learner'].map(uid=>['users/'+uid+'/homeworkAccess/import',{schema:1,mode:'import'}])));}catch{}`});
 await call('Emulation.setDeviceMetricsOverride',{width:390,height:900,deviceScaleFactor:1,mobile:false});
 if(process.env.HOMEWORK_EXPECT_DISABLED==='1'){
  await navigate('#course/'+course+'/exercises');assert.ok(await js(`!document.querySelector('a[href="${pathPrefix}"]')`));
  await navigate(url);assert.ok(await js('!document.querySelector(".hw-page")'));
  await navigate('#course/'+course+'/glossary/entropy');assert.ok(await js('!document.querySelector(".hw-related")'));
  console.log('PRIVATE HOMEWORK DEFAULT-OFF PASSED: entry, deep link and glossary backlink hidden.');
 }else{
 await navigate('#course/'+course+'/exercises');await wait(`!!document.querySelector('a[href="${pathPrefix}"]')`);await js(`document.querySelector('a[href="${pathPrefix}"]').click();true`);
 await wait('!!document.querySelector(".hw-import")');assert.equal(await js(`Boolean(window.__progressTest.cloud()[${JSON.stringify(saved)}])`),false);
 await pick(bad);await wait('!!document.querySelector(".hw-page [role=alert]")');assert.equal(await js('!!document.querySelector(".hw-preview")'),false);
 await pick(valid);await wait('!!document.querySelector(".hw-preview")');assert.equal(await js('document.querySelector(".hw-preview .primary").disabled'),true);assert.equal(await js(`Boolean(window.__progressTest.cloud()[${JSON.stringify(saved)}])`),false);
 await js('document.querySelector(".hw-preview input[type=checkbox]").click();true');
 await js('window.__progressTest.fail("unavailable");document.querySelector(".hw-preview .primary").click();true');await wait('!!document.querySelector(".hw-page [role=alert]")');assert.equal(await js(`Boolean(window.__progressTest.cloud()[${JSON.stringify(saved)}])`),false);
 await js('window.__progressTest.fail(null);document.querySelector(".hw-preview .primary").click();true');await wait(`location.hash===${JSON.stringify(url)}&&!!document.querySelector('.hw-question')`);
 assert.equal(await js(`window.__progressTest.cloud()[${JSON.stringify(saved)}].schema`),1);assert.ok(!(await js(`document.querySelector('.hw-page').innerText`)).includes('0.25 mol/L'));
 assert.ok(await js(`!!document.querySelector('.hw-question > p .concept-pill')`));
 assert.ok(await js(`!!document.querySelector('.hw-question > p .el-pill-formula')`));
 assert.ok(await js(`!!document.querySelector('.hw-question > p .el-pill:not(.el-pill-formula):not(.concept-pill)')`));
 assert.equal(await js(`document.querySelector('.hw-topic-links a').getAttribute('href')`),'#course/'+course+'/E1');

 for(const width of [320,390,1280]){
  await call('Emulation.setDeviceMetricsOverride',{width,height:900,deviceScaleFactor:1,mobile:false});
  await js(`document.querySelector('.hw-question details').open=true;document.querySelector('.hw-question summary').scrollIntoView({block:'start'});window.scrollBy(0,-85);true`);
  assert.ok(await js(`document.querySelector('.hw-page').innerText.includes('0.25 mol/L')`));assert.ok(await js(`!!document.querySelector('.hw-question details p .el-pill-formula')&&!!document.querySelector('.hw-question details p .concept-pill')&&document.querySelectorAll('.hw-orbital-boxes [role=img]').length===4`));assert.ok(await js(`document.documentElement.scrollWidth<=innerWidth+1`));await shot('private-homework-reveal-'+width);
  if(width===320){await js("document.querySelector('.hw-orbitals').scrollIntoView({block:'center'});document.querySelector('.hw-orbitals-scroll').focus({preventScroll:true});true");assert.ok(await js("const r=document.activeElement;return r.matches('.hw-orbitals-scroll')&&r.scrollWidth>r.clientWidth&&r.scrollHeight<=r.clientHeight+1"));await shot('private-homework-diagram-320');}
 }
 await reloadDocument(call,js);await wait(`document.readyState==='complete'&&!!document.querySelector('.hw-page .hw-question')`);
 assert.ok(!(await js(`document.querySelector('.hw-page')?.innerText||''`)).includes('0.25 mol/L'));
 await js("document.querySelector('.hw-question > p .concept-pill').click();true");await wait("!!document.querySelector('.el-card a[href=\"#course/general-chemistry-2/glossary/entropy\"]')");await js("document.querySelector('.el-card a[href=\"#course/general-chemistry-2/glossary/entropy\"]').click();true");
 await wait("!!document.querySelector('#g-entropy .hw-related')");await js("document.querySelector('#g-entropy .hw-related summary').click();true");await wait("!!document.querySelector('#g-entropy .hw-related-list a')");assert.equal(await js("document.querySelector('#g-entropy .hw-related-list a').getAttribute('href')"),url);await js("document.querySelector('#g-entropy .hw-related-list a').click();true");await wait("!!document.querySelector('.hw-topic-links a')");
 await js("document.querySelector('.hw-topic-links a').click();true");await wait("!!document.querySelector('.topic-page .hw-related')");
 assert.equal(await js("!!document.querySelector('.hw-related-list')"),false);await js("document.querySelector('.hw-related summary').click();true");await wait("!!document.querySelector('.hw-related-list a')");assert.equal(await js("document.querySelector('.hw-related-list a').getAttribute('href')"),url);
 await js("window.__setStubUser('different-student');true");await wait("!!document.querySelector('.topic-page .hw-related')");if(!await js("document.querySelector('.hw-related').open"))await js("document.querySelector('.hw-related summary').click();true");await wait("document.querySelector('.hw-related')?.innerText.includes('אין דפים שמקושרים')");assert.equal(await js("!!document.querySelector('.hw-related-list a')"),false);
 await navigate('#course/'+course+'/glossary/entropy');await wait("!!document.querySelector('#g-entropy .hw-related summary')");await js("document.querySelector('#g-entropy .hw-related summary').click();true");await wait("document.querySelector('#g-entropy .hw-related')?.innerText.includes('אין דפים שמקושרים')");assert.equal(await js("!!document.querySelector('.hw-related-list a')"),false);
 await navigate(url);
 await wait(`document.querySelector('.hw-page')?.innerText.includes('הדף לא נמצא בחשבון הזה')`);assert.ok(!(await js(`document.querySelector('.hw-page').innerText`)).includes(fixture.title));
 await js("window.__setStubUser('not-entitled-student');true");await wait("document.querySelector('.hw-unavailable')?.textContent.includes('אינם זמינים')");assert.ok(await js(`!document.querySelector('.hw-page')`));
 await navigate('#course/'+course+'/exercises');assert.ok(await js(`!document.querySelector('a[href="${pathPrefix}"]')`));
 await navigate(url);await js("window.__setStubUser('stub-learner'); true");await wait(`!!document.querySelector('.hw-question')`);
 await js("window.__progressTest.seed('users/stub-learner/homeworkAccess/import',{schema:1,mode:'revoked'});true");await wait("document.querySelector('.hw-unavailable')?.textContent.includes('אינם זמינים')");assert.ok(await js(`!document.querySelector('.hw-page')`));
 await js("window.__progressTest.seed('users/stub-learner/homeworkAccess/import',{schema:1,mode:'import'});true");await wait(`!!document.querySelector('.hw-question')`);await js("document.querySelector('.hw-actions button').click();true");await js("document.querySelector('.hw-actions .secondary').click();true");await wait(`location.hash===${JSON.stringify(pathPrefix)}&&!!document.querySelector('.hw-import')`);assert.equal(await js(`Boolean(window.__progressTest.cloud()[${JSON.stringify(saved)}])`),false);
 if(process.env.HOMEWORK_PRIVATE_PACKET){
  quietPrivate=true;
  const file=path.resolve(process.env.HOMEWORK_PRIVATE_PACKET);
  if(file.startsWith(process.cwd()+path.sep))throw Error('Private packet must be outside the code worktree.');
  const p=JSON.parse(await readFile(file,'utf8'));
  assert.ok(p.provider==='manual'&&p.questions.length===4&&p.questions.flatMap(q=>q.steps).filter(s=>s.diagram).length===8);
  const base='#course/'+p.course+'/homework',route=base+'/'+p.id;
  // Hermetic local fixture bridge: the real assignment never leaves this test browser/server.
  await call('Network.enable');await call('Network.setBlockedURLs',{urls:['https://*']});
  await call('Emulation.setDeviceMetricsOverride',{width:390,height:900,deviceScaleFactor:1,mobile:false});
  await navigate(base);await wait('!!document.querySelector(".hw-import")');await pick(file);
  await wait('document.querySelectorAll(".hw-preview .hw-question").length===4');
  assert.ok(await js(`Object.keys(window.__progressTest.cloud()).every(k=>!k.endsWith(${JSON.stringify('/'+p.id)}))`));
  assert.ok(await js(`document.querySelectorAll('.hw-preview .hw-question-topics').length===4&&document.querySelectorAll('.hw-preview .hw-orbitals-aligned').length===8`));
  await js(`document.querySelector('.hw-preview input[type=checkbox]').click();document.querySelector('.hw-preview .primary').click();true`);
  await wait('document.querySelectorAll(".hw-question").length===4&&!document.querySelector(".hw-preview")');
  assert.ok(await js(`location.hash===${JSON.stringify(route)}&&[...document.querySelectorAll('.hw-question > details')].every(d=>!d.open)`));
  assert.ok(await js(`document.querySelector('.hw-provenance').textContent.includes('ידנית')`));
  await js(`document.querySelector('.hw-sources summary').click();true`);assert.ok(await js(`document.querySelectorAll('.hw-sources li').length===9&&[...document.querySelectorAll('.hw-sources a')].every(a=>a.rel.includes('noreferrer'))`));await js(`document.querySelector('.hw-sources summary').click();true`);
  await js(`document.querySelectorAll('.hw-jump button')[2].click();true`);
  assert.ok(await js(`document.activeElement?.id==='hw-study-q-3'`));
  await js(`document.querySelectorAll('.hw-question > details')[0].open=true;document.querySelectorAll('.hw-question > details')[2].open=true;true`);
  function shownOrbitals(){return `const figs=[...document.querySelectorAll('.hw-orbitals-aligned')];const pt=(f,c,which)=>[...figs[f].children[c].querySelectorAll('li')].find(l=>l.textContent.startsWith(which))?.getBoundingClientRect().top;const equiv=(f)=>{const a=figs[f].children[0].querySelector('li'),b=figs[f].children[2].querySelector('li');return Math.abs(a.getBoundingClientRect().top-b.getBoundingClientRect().top)<2};return figs.length===8&&[2,4,5].every(f=>pt(f,1,'π(2p')<pt(f,1,'σ(2p'))&&pt(3,1,'σ(2p')<pt(3,1,'π(2p')&&pt(7,1,'σ(2p')<pt(7,1,'π(2p')&&equiv(4)&&!equiv(7)`;}
  for(const width of [320,390,1280]){
   await call('Emulation.setDeviceMetricsOverride',{width,height:900,deviceScaleFactor:1,mobile:false});
   assert.ok(await js(shownOrbitals()),'Orbital energies must render in reviewed order.');
   assert.ok(await js(`document.documentElement.scrollWidth<=innerWidth+1`),'Private page must not overflow.');
   await js(`document.querySelectorAll('.hw-orbitals')[${width===390?7:4}].scrollIntoView({block:'start'});window.scrollBy(0,-100);true`);
   if(width!==1280){await js(`document.querySelectorAll('.hw-orbitals')[${width===390?7:4}].querySelector('.hw-orbitals-steps button:nth-child(2)').click();true`);assert.ok(await js(`document.querySelectorAll('.hw-orbitals-scroll')[${width===390?7:4}].scrollLeft>0`));}
   await shot('reviewed-private-homework-diagram-'+width);
  }
  await js(`document.querySelectorAll('.hw-question-topics')[2].querySelector('a').click();true`);await wait('!!document.querySelector(".topic-page .hw-related")');
  await js(`document.querySelector('.hw-related summary').click();true`);await wait('!!document.querySelector(".hw-related-list a")');
  assert.ok(await js(`document.querySelector('.hw-related-list a').getAttribute('href')===${JSON.stringify(route)}`));
  await js("window.__setStubUser('private-control-learner');true");await wait('!!document.querySelector(".topic-page .hw-related")');if(!await js("document.querySelector('.hw-related').open"))await js("document.querySelector('.hw-related summary').click();true");await wait("document.querySelector('.hw-related')?.innerText.includes('אין דפים שמקושרים')");
  await navigate(route);await wait(`document.querySelector('.hw-page')?.innerText.includes('הדף לא נמצא בחשבון הזה')`);
  await js("window.__setStubUser('stub-learner'); true");await wait(`document.querySelectorAll('.hw-question').length===4`);
  await js("document.querySelector('.hw-actions button').click();true");await js("document.querySelector('.hw-actions .secondary').click();true");await wait(`!!document.querySelector('.hw-import')`);
  console.log('PRIVATE REVIEW BROWSER PASSED: reviewed manual provenance, four source questions, eight aligned diagrams, five energy orders, question jump and links, explicit save, owner-only links/direct route, deletion. No private content printed.');
 }
 console.log('HOMEWORK BROWSER PASSED: rejected wrong course, explicit preview, save rejects offline, fresh-document owner reload, unentitled/revoked UI hidden, hidden answers, 320/390/1280 fit, private two-way lesson and glossary links, concept/element/formula pills in problem and solution, accessible orbital occupancy, other account empty, confirmed deletion.');
 }
}finally{ws?.close();chrome.kill();server.close();await rm(profile,{recursive:true,force:true,maxRetries:4,retryDelay:200});}
