import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {once} from 'node:events';
import {readFile,mkdtemp,rm,writeFile,mkdir} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {launchChrome} from './launch-chrome.mjs';

const prefix='/chemistry/';
const before=process.env.BASELINE_DIR;
const after=process.env.DIST_DIR||'dist-test';
const screens=process.env.LONG_FORMULA_SCREENSHOTS;
if(screens)await mkdir(screens,{recursive:true});
async function serve(dir){
 const root=path.resolve(dir),server=createServer(async(req,res)=>{
  try{
   const pathname=decodeURIComponent(new URL(req.url,'http://127.0.0.1').pathname);
   if(!pathname.startsWith(prefix))throw Error('outside app');
   const file=path.resolve(root,pathname.slice(prefix.length)||'index.html');
   if(!file.startsWith(root+path.sep))throw Error('outside build');
   res.setHeader('Content-Type',({'.html':'text/html;charset=utf-8','.js':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.png':'image/png'})[path.extname(file)]||'application/octet-stream');
   res.end(await readFile(file));
  }catch(error){res.statusCode=404;res.end(String(error));}
 });
 server.listen(0,'127.0.0.1');await once(server,'listening');return {server,origin:`http://127.0.0.1:${server.address().port}`};
}
const builds={after:await serve(after)};if(before)builds.before=await serve(before);
const profile=await mkdtemp(path.join(tmpdir(),'chem-long-formulas-'));
let chrome,ws,serial=0;const pending=new Map(),exceptions=[];
const pause=ms=>new Promise(r=>setTimeout(r,ms));
try{
 const launched=await launchChrome(profile);chrome=launched.chrome;
 const tabs=await (await fetch(`http://127.0.0.1:${new URL(launched.endpoint).port}/json/list`)).json();
 ws=new WebSocket(tabs.find(x=>x.type==='page').webSocketDebuggerUrl);await once(ws,'open');
 ws.addEventListener('message',e=>{
  const m=JSON.parse(e.data);
  if(m.method==='Runtime.exceptionThrown')exceptions.push(m.params.exceptionDetails.text);
  if(m.method==='Fetch.requestPaused'){
   const local=Object.values(builds).some(({origin})=>m.params.request.url.startsWith(origin+prefix));
   ws.send(JSON.stringify({id:++serial,method:local?'Fetch.continueRequest':'Fetch.failRequest',params:{requestId:m.params.requestId,...(local?{}:{errorReason:'BlockedByClient'})}}));
  }
  if(pending.has(m.id)){const [resolve,reject]=pending.get(m.id);pending.delete(m.id);m.error?reject(Error(JSON.stringify(m.error))):resolve(m.result);}
 });
 const call=(method,params={})=>new Promise((resolve,reject)=>{const n=++serial;pending.set(n,[resolve,reject]);ws.send(JSON.stringify({id:n,method,params}));});
 const js=async expression=>{const r=await call('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error(JSON.stringify(r.exceptionDetails));return r.result.value;};
 const until=async expression=>{for(let i=0;i<150;i++){if(await js(expression))return;await pause(40);}throw Error('Not ready: '+expression);};
 let visits=0;
 const routes={e9:'course/general-chemistry-2/E9',g10:'course/84101/G10'};
 const go=async (build,lesson)=>{
  const hash=routes[lesson];await call('Page.navigate',{url:`${builds[build].origin}${prefix}?visit=${++visits}#${hash}`});
  await until(`document.readyState==='complete'&&document.querySelector('.app')?.dataset.route===${JSON.stringify(hash)}&&!!document.querySelector('article.theory')`);
  await js('document.fonts.ready.then(()=>true)');
 };
 const shot=async name=>{if(screens)await writeFile(path.join(screens,name+'.png'),Buffer.from((await call('Page.captureScreenshot',{format:'png'})).data,'base64'));};
 const align=async (target,top)=>{
  let stable=0;
  for(let i=0;i<25;i++){
   const previous=await js(`(()=>{const n=${target};const y=n.getBoundingClientRect().top;if(Math.abs(y-${top})>2)scrollBy({top:y-${top},behavior:'instant'});return y;})()`);
   stable=Math.abs(previous-top)<=2?stable+1:0;
   if(stable===4)return;
   await pause(100);
  }
  throw Error('Screenshot target did not stabilize: '+target);
 };
 const marker=(lesson,build)=>lesson!=='e9'?region(lesson,build):`(()=>{const root=${region(lesson,build)},walk=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);for(let n=walk.nextNode();n;n=walk.nextNode()){const at=n.data.indexOf('כלומר');if(at>=0){const r=document.createRange();r.setStart(n,at);r.setEnd(n,at+5);return r;}}return root;})()`;
 const point=async target=>await js(`(()=>{const r=(${target}).getBoundingClientRect();return {x:Math.round(r.x+r.width/2),y:Math.round(r.y+r.height/2)};})()`);
 const tap=async target=>{const p=await point(target);await call('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[p]});await call('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});};
 const esc=async()=>{await call('Input.dispatchKeyEvent',{type:'keyDown',key:'Escape',code:'Escape',windowsVirtualKeyCode:27});await call('Input.dispatchKeyEvent',{type:'keyUp',key:'Escape',code:'Escape',windowsVirtualKeyCode:27});};
 const row="document.querySelector('article.theory .long-formula-row:has(.long-formula-trigger)')";
 const button=row+".querySelector('button')";
 const popup="document.querySelector('.source-popover.long-formula-pop')";
 const region=(lesson,build)=>lesson==='e9'
  ?build==='after'?row+".closest('.long-formula-prose')":"[...document.querySelectorAll('article.theory p')].find(n=>n.textContent.includes('אנטרופיה של גביש מושלם'))"
  :"[...document.querySelectorAll('.theory-reading-block')].find(n=>n.textContent.includes('צפיפות תערובת אידיאלית נותנת'))";
 const controls=`(()=>{const art=document.querySelector('article.theory');return [art.querySelector('.inline-formula .source-trigger')?.textContent,art.querySelector('.dense-equation-face bdi')?.textContent,art.querySelectorAll('.dense-theory-layout').length,art.querySelectorAll('.long-formula-row:has(.long-formula-trigger)').length];})()`;
 for(const domain of ['Runtime','Page','Network'])await call(domain+'.enable');
 await call('Page.addScriptToEvaluateOnNewDocument',{source:`if(navigator.serviceWorker)navigator.serviceWorker.register=()=>Promise.reject(new Error('Workers tested by dedicated PWA suite'))`});
 await call('Fetch.enable',{patterns:[{urlPattern:'*'}]});
 for(const width of [320,390,1280]){
  const mobile=width<700,height=mobile?860:960;
  await call('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile});
  await call('Emulation.setTouchEmulationEnabled',{enabled:mobile});
  for(const lesson of width===390?['e9','g10']:['e9']){
   if(before){await go('before',lesson);await align(marker(lesson,'before'),lesson==='e9'?260:195);await shot(`${lesson}-${width}-before`);if(lesson==='e9')assert.deepEqual(await js(controls),['ΔS = ΔHtr / Ttr','ΔG° = −RT ln K',1,0]);}
   await go('after',lesson);await until(`!!${row}`);
   if(lesson==='e9')assert.deepEqual(await js(controls),['ΔS = ΔHtr / Ttr','ΔG° = −RT ln K',1,1]);
   else assert.equal(await js(`${region(lesson,'after')}.querySelectorAll('.split-eq').length`),2,'both existing boxes retain their layout');
   await align(marker(lesson,'after'),lesson==='e9'?260:195);
   if(screens)await shot(`${lesson}-${width}-row`);
   await align(row,mobile?Math.round(height*.32):195);
   const info=await js(`(()=>{const r=${row},b=${button},face=r.querySelector('[role=math]'),bounds=r.getBoundingClientRect();const inside=n=>{const x=n.getBoundingClientRect();return x.left>=bounds.left-1&&x.right<=bounds.right+1};return {count:+r.dataset.longFormulaCount,inside:[...face.children,b].every(inside),height:b.offsetHeight,doc:document.documentElement.scrollWidth,dir:face.dir,label:face.getAttribute('aria-label')};})()`);
   assert.equal(info.count,lesson==='e9'?14:9);assert.ok(info.inside&&info.doc<=width+1&&info.height>=44&&info.dir==='ltr'&&info.label,JSON.stringify(info));
   if(mobile)await tap(button);else{
    const p=await point(button);await call('Input.dispatchMouseEvent',{type:'mouseMoved',...p});await pause(250);
    assert.equal(await js(`!!${popup}`),false,'hover delay');
   }
   await until(`!!${popup}`);
   const geometry=await js(`(()=>{const d=${popup},b=d.getBoundingClientRect(),rows=[...d.querySelectorAll('dl>div')];return {inside:b.left>=0&&b.right<=innerWidth&&b.top>=0&&b.bottom<=innerHeight,rows:rows.length,clips:d.scrollHeight>d.clientHeight,dialog:d.getAttribute('aria-label'),overlap:b.top<${button}.getBoundingClientRect().bottom&&b.bottom>${button}.getBoundingClientRect().top,scrollWidth:d.scrollWidth,clientWidth:d.clientWidth};})()`);
   assert.ok(geometry.inside&&!geometry.overlap&&geometry.scrollWidth<=geometry.clientWidth+1&&geometry.rows===(lesson==='e9'?8:5)&&geometry.dialog,JSON.stringify(geometry));
   await js(`Promise.all(${popup}.getAnimations().map(a=>a.finished.catch(()=>{})))`);
   await shot(`${lesson}-${width}-open`);
   if(geometry.clips){await js(`${popup}.scrollTop=${popup}.scrollHeight`);await shot(`${lesson}-${width}-open-scrolled`);}
   if(mobile)await tap(popup+".querySelector('.source-close')");else await esc();
   await until(`!${popup}`);
   assert.equal(await js(`document.activeElement===${button}`),true,'Escape/close restores trigger focus');
   await js(`${button}.blur()`);
   console.log(`${lesson} ${width}px: ${info.count} tokens, ${geometry.rows} legend rows, ${geometry.clips?'scrollable':'all visible'}, viewport fit and dismissal passed`);
  }
 }
 await call('Emulation.setEmulatedMedia',{media:'print'});
 assert.equal(await js(`getComputedStyle(${row}.querySelector('.long-formula-print')).display`),'block');
 await call('Emulation.setEmulatedMedia',{media:''});
 for(const [tab,selector] of [[2,'.worked'],[3,'.question']]){
  await js(`document.querySelector('.tabs button:nth-child(${tab})').click()`);await until(`!!document.querySelector('${selector}')`);assert.equal(await js(`!!${row}`),false);
 }
 const e9route=routes.e9;
 await call('Emulation.setDeviceMetricsOverride',{width:320,height:860,deviceScaleFactor:1,mobile:true});
 await go('after','e9');
 const plain="[...document.querySelectorAll('.long-formula-plain')].find(row=>row.textContent.includes('ΔG = ΔH'))";
 assert.ok(await js(`!!(${plain})&&!(${plain}).querySelector('button')`),'a real unreviewed theory formula gets a row without a pill');
 await align(plain,260);await shot('e9-320-unreviewed-theory');
 await js("document.querySelector('.tabs button:nth-child(2)').click()");await until("!!document.querySelector('.worked')");
 assert.equal(await js("document.querySelectorAll('.worked .long-formula-plain').length"),0);
 await js("document.querySelector('.worked button.secondary').click()");await until("!!document.querySelector('.worked .solution .long-formula-plain')");
 const work="document.querySelector('.worked .solution .long-formula-plain')";
 assert.ok(await js(`${work}.textContent.includes('385.6')&&!${work}.querySelector('button')&&document.documentElement.scrollWidth<=innerWidth+1`));
 await align(work,260);await shot('e9-320-worked-reveal');
 await js("document.querySelector('.worked button.secondary').click()");await until(`!${work}`);
 const quizHash=e9route+'/quiz/4';
 await call('Page.navigate',{url:`${builds.after.origin}${prefix}?visit=${++visits}#${quizHash}`});
 await until(`document.querySelector('.app')?.dataset.route===${JSON.stringify(quizHash)}&&!!document.querySelector('.question .choices')`);
 assert.equal(await js("document.querySelectorAll('.question .long-formula-row').length"),0);
 await js("document.querySelector('.question .choices button:nth-child(2)').click()");
 await until("!document.querySelector('.question .check-answer').disabled");
 await js("document.querySelector('.question .check-answer').click()");
 await until("!!document.querySelector('.question .feedback .long-formula-plain')");
 const quiz="document.querySelector('.question .feedback .long-formula-plain')";
 assert.ok(await js(`${quiz}.textContent.includes('RT ln(Q/K)')&&!${quiz}.querySelector('button')`));
 await align(quiz,320);await shot('e9-320-quiz-reveal');
 console.log('Unreviewed theory and worked/quiz reveal passed at 320px without exposing rows or pills before reveal.');
 assert.deepEqual(exceptions,[]);
}finally{ws?.close();chrome?.kill();for(const {server} of Object.values(builds))server.close();await rm(profile,{recursive:true,force:true,maxRetries:5,retryDelay:200});}
