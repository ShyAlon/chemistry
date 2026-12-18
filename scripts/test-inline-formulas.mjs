import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {once} from 'node:events';
import {readFile,mkdtemp,rm,writeFile,mkdir} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {launchChrome} from './launch-chrome.mjs';

const dist=path.resolve(process.env.DIST_DIR||'dist-test');
const screens=process.env.INLINE_FORMULA_SCREENSHOTS;
if(screens)await mkdir(screens,{recursive:true});
const prefix='/chemistry/',gc2='general-chemistry-2';
const load=async topic=>JSON.parse(await readFile(new URL(`../src/content/${gc2}/topics/${topic}.json`,import.meta.url),'utf8')).content;
const E9=(await load('E9')).theory.find(x=>x.id==='E9-t16');
const E7=(await load('E7')).theory.find(x=>x.id==='E7-t56');
const E7Fixture='זו דוגמה עצמאית בנושא אחר: ΔS=ΔH_tr/T_tr. במקביל נבדוק גם את האנטרופיה ואת NaCl.';
// Inject the second topic's plain sentence at the test server, into the lazy
// topic chunk only. The same app path renders it, with no fixture app hooks.
let fixtures=0;
const server=createServer(async(req,res)=>{
 try{
  const url=new URL(req.url,'http://127.0.0.1').pathname;
  if(!url.startsWith(prefix))throw Error('outside app');
  const file=path.resolve(dist,decodeURIComponent(url.slice(prefix.length))||'index.html');
  if(!file.startsWith(dist+path.sep))throw Error('outside build');
  let body=await readFile(file);
  if(/^E7-[\w-]+\.js$/.test(path.basename(file))){
   const script=body.toString();assert.ok(script.includes(E7.text),'matched real E7 source in the lazy chunk');
   body=script.replace(E7.text,E7Fixture);fixtures++;
  }
  res.setHeader('Content-Type',({'.html':'text/html;charset=utf-8','.js':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.png':'image/png'})[path.extname(file)]||'application/octet-stream');
  res.end(body);
 }catch(e){res.statusCode=404;res.end(String(e));}
});
server.listen(0,'127.0.0.1');await once(server,'listening');
const origin=`http://127.0.0.1:${server.address().port}`,profile=await mkdtemp(path.join(tmpdir(),'chem-inline-formulas-'));
let chrome,ws,serial=0;const pending=new Map(),exceptions=[];
try{
 const launched=await launchChrome(profile);chrome=launched.chrome;
 const tabs=await (await fetch(`http://127.0.0.1:${new URL(launched.endpoint).port}/json/list`)).json();
 ws=new WebSocket(tabs.find(x=>x.type==='page').webSocketDebuggerUrl);await once(ws,'open');
 ws.addEventListener('message',e=>{
  const m=JSON.parse(e.data);
  if(m.method==='Runtime.exceptionThrown')exceptions.push(m.params.exceptionDetails.text);
  if(m.method==='Fetch.requestPaused'){
   const local=m.params.request.url.startsWith(origin+prefix);
   ws.send(JSON.stringify({id:++serial,method:local?'Fetch.continueRequest':'Fetch.failRequest',params:{requestId:m.params.requestId,...(local?{}:{errorReason:'BlockedByClient'})}}));
  }
  if(pending.has(m.id)){const [resolve,reject]=pending.get(m.id);pending.delete(m.id);m.error?reject(Error(JSON.stringify(m.error))):resolve(m.result);}
 });
 const call=(method,params={})=>new Promise((resolve,reject)=>{const n=++serial;pending.set(n,[resolve,reject]);ws.send(JSON.stringify({id:n,method,params}));});
 const js=async expression=>{const r=await call('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error(JSON.stringify(r.exceptionDetails));return r.result.value;};
 const pause=ms=>new Promise(r=>setTimeout(r,ms));
 const until=async expression=>{for(let i=0;i<160;i++){if(await js(expression))return;await pause(40);}throw Error('Not ready: '+expression);};
 let visits=0;
 const go=async(topic,course=gc2)=>{const hash=`course/${course}/${topic}`;await call('Page.navigate',{url:`${origin}${prefix}?visit=${++visits}#${hash}`});await until(`document.readyState==='complete'&&document.querySelector('.app')?.dataset.route===${JSON.stringify(hash)}&&!!document.querySelector('article.theory')`);};
 const button=`document.querySelector('article.theory .inline-formula button')`;
 const pop=`document.querySelector('.inline-formula-pop')`;
 const pos=async expression=>js(`(()=>{const r=(${expression}).getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2}})()`);
 const mouse=(type,point,more={})=>call('Input.dispatchMouseEvent',{type,...point,...more});
 const tap=async point=>{await call('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[point]});await call('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});};
 const setView=async(width,touch)=>{await call('Emulation.setDeviceMetricsOverride',{width,height:900,deviceScaleFactor:1,mobile:touch});await call('Emulation.setTouchEmulationEnabled',{enabled:touch,maxTouchPoints:1});};
 const key=async(key,code=key)=>{const n={Tab:9,Enter:13,Escape:27,Space:32,ArrowDown:40}[code];const p={key,code,windowsVirtualKeyCode:n,nativeVirtualKeyCode:n};await call('Input.dispatchKeyEvent',{type:'rawKeyDown',...p});await call('Input.dispatchKeyEvent',{type:'keyUp',...p});};
 const shot=async name=>{if(!screens)return;await js(`Promise.all((${pop}?.getAnimations()||[]).map(a=>a.finished.catch(()=>{})))`);await writeFile(path.join(screens,name+'.png'),Buffer.from((await call('Page.captureScreenshot',{format:'png'})).data,'base64'));};
 for(const domain of ['Runtime','Page','Network'])await call(domain+'.enable');
 await call('Page.addScriptToEvaluateOnNewDocument',{source:`if(navigator.serviceWorker)navigator.serviceWorker.register=()=>Promise.reject(new Error('Workers tested by PWA suite'))`});
 await call('Fetch.enable',{patterns:[{urlPattern:'*'}]});
 for(const width of [1280,390,320]){
  const touch=width<700;
  await setView(width,touch);await go('E9');await until(`!!${button}`);
  const text=await js(`(()=>{const b=${button},p=b.closest('p'),c=p.querySelector('.concept-pill');return {count:document.querySelectorAll('article.theory .inline-formula').length,face:b.querySelector('bdi').textContent,subs:[...b.querySelectorAll('sub')].map(s=>s.textContent),p:p.innerText,neighbor:b.parentElement.nextSibling?.textContent?.startsWith(' ('),isolated:getComputedStyle(b.parentElement).direction,rtl:getComputedStyle(p).direction,concept:c?.textContent,overflow:document.documentElement.scrollWidth>innerWidth+1}})()`);
  assert.deepEqual(text,{count:1,face:'ΔS = ΔHtr / Ttr',subs:['tr','tr'],p:E9.text.replace(/_(tr|fus|vap)/g,'$1'),neighbor:true,isolated:'ltr',rtl:'rtl',concept:'האנטרופיה',overflow:false},'the entire paragraph and its other decorations remain in order at '+width);
  assert.ok(await js(`!${button}.closest('.concept-pill')&&!${button}.querySelector('.concept-pill')`),'registered equation takes precedence over concept pills');
  await js(`${button}.scrollIntoView({block:'center'});new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))`);
  await shot('inline-formula-closed-'+width);
  if(touch)await tap(await pos(button));
  else{await mouse('mouseMoved',await pos(button));await pause(320);assert.equal(await js(`!!${pop}`),false,'hover delay');}
  await until(`!!${pop}`);
  const card=await js(`(()=>{const d=${pop},b=${button},r=d.getBoundingClientRect(),s=b.getBoundingClientRect();return {viewport:r.left>=0&&r.top>=0&&r.right<=innerWidth+1&&r.bottom<=innerHeight+1,position:getComputedStyle(d).position,rows:[...d.querySelectorAll('dt')].map(e=>e.textContent),copy:d.textContent,frac:!!d.querySelector('.math-fraction'),ltr:d.querySelector('.formula-pop-eq').dir,aria:b.getAttribute('aria-controls')===d.id&&b.getAttribute('aria-expanded')==='true'&&d.getAttribute('role')==='dialog',noOverlap:r.bottom<=s.top||r.top>=s.bottom,cardTop:r.top,cardBottom:r.bottom,triggerTop:s.top,triggerBottom:s.bottom,closeVisible:getComputedStyle(d.querySelector('.source-close')).opacity==='1'}})()`);
  await shot('inline-formula-open-'+width);
  assert.ok(card.viewport&&card.frac&&card.aria&&card.noOverlap,JSON.stringify(card));assert.equal(card.position,'fixed');assert.equal(card.ltr,'ltr');assert.equal(card.closeVisible,touch);assert.deepEqual(card.rows,['ΔS','ΔHtr','Ttr']);assert.match(card.copy,/J\/\(mol·K\)/);assert.match(card.copy,/kJ\/mol/);assert.match(card.copy,/קלווין/);
  if(touch){
   await tap(await pos(`${pop}.querySelector('.source-close')`));await until(`!${pop}`);
   assert.ok(await js(`document.activeElement===${button}`),'close returns focus');
   await tap(await pos(button));await until(`!!${pop}`);await tap(await pos(button));await until(`!${pop}`);
   await tap(await pos(button));await until(`!!${pop}`);await tap({x:10,y:10});await until(`!${pop}`);
  }else{
   await mouse('mouseMoved',await pos(pop));await pause(220);assert.ok(await js(`!!${pop}`),'pointer can move onto the legend');
   await mouse('mouseMoved',{x:2,y:2});await until(`!${pop}`);
   await js(`(()=>{const anchor=${button}.parentElement;const before=document.createElement('span');before.tabIndex=0;anchor.before(before);before.focus({preventScroll:true});})()`);
   await key('Tab');assert.ok(await js(`document.activeElement===${button}&&!!${pop}`),'native Tab focuses and opens immediately');
   await key('ArrowDown');assert.ok(await js(`document.activeElement===${pop}.querySelector('.source-close')`));
   await key('Escape');assert.ok(await js(`document.activeElement===${button}&&!${pop}`),'Escape restores focus without reopening');
   await key('Enter');await until(`!!${pop}`);await key('Escape');await until(`!${pop}`);
   await key(' ','Space');await until(`!!${pop}`);await key('Escape');await until(`!${pop}`);
  }
  await call('Emulation.setEmulatedMedia',{media:'print'});
  assert.ok(await js(`document.querySelector('.inline-formula-print').innerText.includes('קלווין')`),'shared symbol key included in print');
  await call('Emulation.setEmulatedMedia',{media:''});
  for(const [tab,selector] of [[2,'.worked'],[3,'.question']]){
   await js(`document.querySelector('.tabs button:nth-child(${tab})').click()`);await until(`!!document.querySelector('${selector}')`);
   assert.equal(await js(`document.querySelectorAll('.inline-formula').length`),0,'worked/quiz view unchanged');
  }
 }
 await setView(390,true);await go('E7');await until(`!!${button}`);assert.equal(await js(`${button}.querySelector('bdi').textContent`),'ΔS=ΔHtr/Ttr');
 assert.equal(await js(`document.querySelectorAll('article.theory .inline-formula').length`),1);assert.ok(fixtures>0,'separate topic fixture was actually served');
 await setView(1280,false);await go('G10','84101');await until(`!!document.querySelector('article.theory .formula-tip .display-math')`);
 await js(`document.querySelector('article.theory .formula-tip .display-math').focus()`);
 assert.ok(await js(`!!document.querySelector('article.theory .formula-tip.open .formula-pop dl')&&!document.querySelector('.inline-formula-pop')`),'GC1 original block legend unaffected');
 assert.deepEqual(exceptions,[]);
 console.log('Inline formula passed: E9 1280/390/320, independent E7 inheritance, RTL, hover/focus/Enter/Space/Escape/touch/print, concepts, assessments and original GC1 legend.');
}finally{ws?.close();chrome?.kill();server.close();await rm(profile,{recursive:true,force:true,maxRetries:5,retryDelay:200});}
