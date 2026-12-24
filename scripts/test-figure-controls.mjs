import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readdir,readFile,mkdtemp,rm,writeFile,mkdir} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {launchChrome} from './launch-chrome.mjs';
import {readDocuments} from './content-store.mjs';
import {deepTest} from './lib/test-lanes.mjs';
import {assertResponse,assertTransport,assertHittable,assertAvailability} from './lib/figure-control-proof.mjs';

const dir=path.resolve(process.env.DIST_DIR||'dist-test'),full=deepTest('animations');
const out=process.env.FIGURE_CONTROL_SCREENSHOTS,focused=process.argv.includes('--interaction-only');
if(out)await mkdir(out,{recursive:true});
const decode=JSON.parse(await readFile(new URL('./figure-control-witnesses.json',import.meta.url)));
const q=JSON.stringify,delay=ms=>new Promise(r=>setTimeout(r,ms));
const src=new URL('../src/',import.meta.url);
const sourceFiles=(await readdir(src)).filter(name=>/^(?:figures(?:-[a-z0-9-]+)?|anim-figures)\.jsx$/.test(name));
const source=await Promise.all(sourceFiles.map(name=>readFile(new URL(name,src),'utf8')));
const registry=new Map();
for(const component of source)for(const [_,id,mode] of component.matchAll(/\bid\s*:\s*'([\w-]+)'\s*,\s*mode\s*:\s*'(timeline|parameter-only)'/g)){
 assert.ok(!registry.has(id),'duplicate figure spec '+id);registry.set(id,mode);
}
assert.deepEqual([...registry.keys()].sort(),Object.keys(decode).sort(),'register a witness for every shared spec');
const aliases={'eq-extract-tool':'eq-extract','le-chatelier-sim':'eq-le-chatelier'};
const revealIds=new Set(['pv-flow','pv-bands','pv-junction','pv-iv','pv-mat-collection','pv-mat-wafer','pv-mat-thin-film']);
const mapId=id=>aliases[id]||id;
const guide=JSON.parse(await readFile(new URL('inorganic-quiz-prep-data.json',src)));
const routes=new Map();
const add=(route,blocks)=>{
 const ids=blocks.filter(b=>b.style==='Figure'&&b.figure).map(b=>b.figure);
 if(ids.length)routes.set(route,ids);
};
for(const [file,topic] of Object.entries(readDocuments())){
 const match=file.match(/^([^/]+)\/topics\/([^/]+)\.json$/);
 if(match)add(`course/${match[1]}/${match[2]}`,topic.content?.theory||[]);
}
for(const [id,ch] of Object.entries(guide.chapters))add('course/84102/quiz-prep/'+id,ch.blocks);
assert.deepEqual([...new Set([...routes.values()].flat().map(mapId).filter(id=>registry.has(id)))].sort(),[...registry.keys()].sort(),'a declared figure has no audited authored placement');

const server=createServer(async(req,res)=>{
 try{
  const url=new URL(req.url,'http://local'),prefix='/chemistry/';if(!url.pathname.startsWith(prefix))throw Error('mount');
  const file=path.resolve(dir,decodeURIComponent(url.pathname.slice(prefix.length))||'index.html');if(!file.startsWith(dir+path.sep))throw Error('path');
  const types={'.html':'text/html; charset=utf-8','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp','.json':'application/json'};
  res.setHeader('Content-Type',types[path.extname(file)]||'application/octet-stream');res.end(await readFile(file));
 }catch{res.statusCode=404;res.end('Not found')}
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const origin=`http://127.0.0.1:${server.address().port}/chemistry/`,profile=await mkdtemp(path.join(tmpdir(),'chem-control-'));
const {chrome,endpoint}=await launchChrome(profile,{loopbackOnly:true});let ws;
try{
 const tabs=await(await fetch(`http://127.0.0.1:${new URL(endpoint).port}/json/list`)).json();
 ws=new WebSocket(tabs.find(t=>t.type==='page').webSocketDebuggerUrl);await new Promise(r=>ws.addEventListener('open',r,{once:true}));
 let next=0;const pending=new Map(),errors=[];
 ws.addEventListener('message',e=>{
  const m=JSON.parse(e.data),p=pending.get(m.id);
  if(p){pending.delete(m.id);m.error?p[1](Error(JSON.stringify(m.error))):p[0](m.result)}
  if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails.exception?.description||m.params.exceptionDetails.text);
 });
 const c=(method,params={})=>new Promise((resolve,reject)=>{const id=++next;pending.set(id,[resolve,reject]);ws.send(JSON.stringify({id,method,params}));});
 const js=async expression=>{const r=await c('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description||r.exceptionDetails.text);return r.result.value};
 const until=async (condition,label)=>{for(let i=0;i<150;i++){try{if(await js(condition))return}catch(e){if(!/context|navigat/i.test(e.message))throw e}await delay(20)}throw Error('Timed out: '+label+' '+await js('location.href'))};
 const keys={Home:36,End:35,ArrowRight:39,ArrowLeft:37,Space:32};
 const key=async name=>{for(const type of ['keyDown','keyUp'])await c('Input.dispatchKeyEvent',{type,key:name==='Space'?' ':name,code:name,windowsVirtualKeyCode:keys[name]})};
 const setMobile=async width=>{await c('Emulation.setDeviceMetricsOverride',{width,height:940,deviceScaleFactor:1,mobile:width<600});await c('Emulation.setTouchEmulationEnabled',{enabled:width<600,...(width<600?{maxTouchPoints:1}:{})});};
 const shot=async name=>{if(out)await writeFile(path.join(out,name+'.png'),Buffer.from((await c('Page.captureScreenshot',{format:'png'})).data,'base64'))};
 let navigation=0;
 const nav=async (route,n,selector)=>{await c('Page.navigate',{url:origin+'?figure-test='+encodeURIComponent(route)+'-'+(++navigation)+'#'+route});await until(`document.querySelector('.app')?.dataset.route===${q(route)}&&document.querySelectorAll(${q(selector)}).length===${n}`,route+' artwork count')};
 const probe=async (index,id,witness)=>js(`(${browserProbe.toString()})(${index},${q(id)},${q(witness)})`);
 const tap=async(sel,fraction=.5)=>{
  const pos=`(()=>{const e=document.querySelector(${q(sel)});const r=e.getBoundingClientRect(),x=r.left+r.width*${fraction},y=r.top+r.height/2;return {x,y,hit:e.contains(document.elementFromPoint(x,y)),inView:x>=0&&x<innerWidth&&y>=0&&y<innerHeight}})()`;
  await js(`document.querySelector(${q(sel)}).scrollIntoView({block:'center',inline:'nearest',behavior:'instant'})`);
  await js('new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))');
  const point=await js(pos);
  assertHittable(point,sel);const {x,y}=point;
  await c('Input.synthesizeTapGesture',{x,y,duration:70,tapCount:1,gestureSourceType:'touch'});
 };
 const drag=async(sel,begin,end)=>{
  const p=await js(`(()=>{const e=document.querySelector(${q(sel)});e.scrollIntoView({block:'center',inline:'nearest',behavior:'instant'});const r=e.getBoundingClientRect();return {x:r.x,y:r.y+r.height/2,w:r.width,hit:e===document.elementFromPoint(r.x+r.width*${begin},r.y+r.height/2),inView:r.left>=0&&r.right<=innerWidth}})()`);
  assertHittable(p,sel);
  const point=ratio=>[{x:p.x+p.w*ratio,y:p.y}];
  await c('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:point(begin)});
  for(const ratio of [begin+(end-begin)/2,end])await c('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:point(ratio)});
  await c('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
 };
 const focus=sel=>js(`document.querySelector(${q(sel)}).focus()`);
 await c('Runtime.enable');await c('Page.enable');await setMobile(390);
 const failed=[];
 let placements=0,obligations=0,visitedRoutes=0;const seen=new Set();
 for(const [route,placementsForRoute] of focused?[]:routes){
  visitedRoutes++;
  const ids=placementsForRoute.map(mapId).filter(id=>registry.has(id));
  const reveals=placementsForRoute.filter(id=>revealIds.has(id));
  const placementSelector='main [data-course-figure],main [data-prep-figure]';
  await nav(route,placementsForRoute.length,placementSelector);
  const inventory=await js(`([...document.querySelectorAll(${q(placementSelector)})].map(f=>({id:f.dataset.courseFigure||f.dataset.prepFigure,custom:!!f.querySelector('.pv-step-result'),extra:[...f.querySelectorAll('.fig-scroll button,.fig-scroll input,.fig-scroll select,.fig-scroll [role=slider],.fig-scroll [role=button]')].filter(e=>!e.closest('.anim')&&!(f.querySelector('.pv-step-result')&&e.closest('[role=group]'))).map(e=>e.getAttribute('aria-label')||e.textContent||e.tagName)})))`);
  assert.deepEqual(inventory.map(f=>f.id),placementsForRoute,route+' all authored figure placements');
  assert.deepEqual(inventory.filter(f=>f.custom).map(f=>f.id),reveals,route+' registered custom figure placements');
  assert.deepEqual(inventory.flatMap(f=>f.extra),[],route+' unregistered artwork controls');
  const actual=await js(`[...document.querySelectorAll('main .anim[data-anim-id]')].map(a=>a.dataset.animId)`);
  assert.deepEqual(actual,ids,route+' declared vs rendered controls');
  for(const [index,id] of actual.entries()){
   const fixture=decode[id],label=route+' '+id;
   const p=await probe(index,id,fixture);
   assert.equal(p.mode,registry.get(id),label+' mode');assert.deepEqual(p.keys,[...fixture.params].sort(),label+' parameter inventory');
   assert.deepEqual(p.unregistered,[],label+' unregistered DOM controls');assert.deepEqual(p.badBindings,[],label+' missing control or bad artwork binding');
   assert.deepEqual(p.badGrid,[],label+' native and authored values/precision diverged');
   assert.equal(p.fit,true,label+' normal artwork fits the phone');
   assert.equal(p.controlsOutside,true,label+' controls are not in the SVG pan viewport');
   for(const hit of p.probeHits)assertHittable(hit,label+' '+hit.key);
   for(const test of p.availability)assertAvailability(test,label+' '+test.key);
   for(const test of p.responses){try{assertResponse(test,label+' '+test.key+' at t='+test.t)}catch(error){failed.push(error.message)}obligations++}
   assertTransport(p.timeline,label);seen.add(id);placements++;
  }
  if(reveals.length){
   const f='main .figure-block:has(.pv-step-result)';
   assert.equal(await js(`document.querySelectorAll(${q(f)}).length`),reveals.length,route+' reveal inventory');
   for(let i=0;i<reveals.length;i++){
    const snapshot=()=>js(`(()=>{const e=document.querySelectorAll(${q(f)})[${i}];return [e.querySelector('svg').innerHTML,e.querySelector('.pv-step-result').textContent]})()`);
    const buttons=await js(`(()=>{const e=document.querySelectorAll(${q(f)})[${i}];return [...e.querySelectorAll('[role=group]>button')].map((_,k)=>k+1)})()`);
    assert.ok(buttons.length>1,route+' reveal controls missing');
    const values=[];for(const button of buttons){await js(`document.querySelectorAll(${q(f)})[${i}].querySelectorAll('[role=group]>button')[${button-1}].click()`);await until(`document.querySelectorAll(${q(f)})[${i}].querySelectorAll('[role=group]>button')[${button-1}].getAttribute('aria-pressed')==='true'`,route+' reveal state');values.push((await snapshot()).join('\n'))}
    assert.equal(new Set(values).size,buttons.length,route+' every revealed case must have a teaching output');
   }
  }
 }
 if(!focused)assert.equal(seen.size,registry.size,'all shared figures visited');
 assert.deepEqual(failed,[],'every enabled parameter drives its diagram');

 const bond='course/84102/quiz-prep/bond-types',twist='[data-anim-id="inorg-pi-twist"]',angle=twist+' [data-param=angle]';
 const angleValue=n=>`document.querySelector(${q(angle)})?.value===${q(String(n))}`;
 const expectedAngle=async n=>{
  const state=await js(`(()=>{const a=document.querySelector(${q(twist)});return [a.querySelector('[data-figure-result=twist-orbital]').getAttribute('transform'),Number(a.querySelector('[data-figure-result=overlap-bar]').getAttribute('width'))]})()`);
  assert.equal(state[0],`rotate(${90+n} 180 92)`,'orbital rotates by the actual selected angle');
  assert.ok(Math.abs(state[1]-(n===90?0:126*Math.cos(n*Math.PI/180)))<1e-9,'overlap bar follows the selected angle');
 };
 for(const width of full?[320,390,1280]:[390,1280]){
  await setMobile(width);await nav(bond,1,twist);await expectedAngle(0);
  if(width<600)await drag(angle,.05,.96);else{await focus(angle);await key('End')}
  await until(angleValue(90),width+' π-twist interaction');await expectedAngle(90);
  const reset=twist+' [data-figure-control=reset]';
  await focus(reset);await key('Space');
  await until(angleValue(0),width+' reset').catch(async e=>{await shot('reset-failure-'+width);throw e});await expectedAngle(0);
  const zoom=`figure:has(${twist}) .fig-zoom`;
  await focus(zoom);await key('Space');
  await until(`document.querySelector(${q(twist)}).closest('figure').classList.contains('zoomed')`,width+' zoom');
  assert.equal(await js(`(()=>{const a=document.querySelector(${q(twist)}), art=a.querySelector('.anim-artwork');return art.scrollWidth>art.clientWidth||innerWidth>=820})()`),true);
  if(width<600)await tap(angle,.96);else{await focus(angle);await key('End')}
  await until(angleValue(90),width+' zoomed slider');await expectedAngle(90);
  if(width===390&&out){
   await focus(zoom);await key('Space');
   await until(`!document.querySelector(${q(twist)}).closest('figure').classList.contains('zoomed')`,'unzoom for evidence');
   await js(`(()=>{document.activeElement.blur();const f=document.querySelector(${q(twist)}).closest('figure');scrollTo({top:scrollY+f.getBoundingClientRect().top-110,behavior:'instant'})})()`);
   await js('new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))');await shot('bond-types-live-390');
  }
 }

 // Non-framework lesson controls with their own meaningful outputs.
 await setMobile(390);
 await nav('course/nano/batteries',3,'.battery-check');
 for(const card of ['B1','B2','B3']){
  const b='#'+card+' .battery-check',answer='#'+card+' .battery-reveal:not([hidden]) svg';
  assert.equal(await js(`!!document.querySelector(${q(answer)})`),false);
  await focus(b);await key('Space');await until(`!!document.querySelector(${q(answer)})`,card+' revealed drawing');
  await focus(b);await key('Space');await until(`!document.querySelector(${q(answer)})`,card+' conceal drawing');
 }
 await nav('course/solid-state/quiz-2/optics',1,'#sq2-wave');
 const waveResult=()=>js("document.querySelector('.sq2-explorer [role=status]').textContent");
 await focus('#sq2-wave');await key('Home');const high=await waveResult();
 await focus('#sq2-wave');await key('End');const low=await waveResult();
 assert.match(high,/מספיקה למעבר/,'short wavelength crosses the gap');
 assert.match(low,/קטנה מהפער/,'long wavelength falls below the gap');

 // Trusted keyboard controls and a manually advanced browser clock, not a wall-time assertion.
 await setMobile(1280);
 const route='course/solid-state/SS10',m='[data-anim-id="miller-steps"]',sel=k=>m+' [data-figure-control='+JSON.stringify(k)+']';
 await nav(route,1,m);
 await js(`(()=>{let now=0,id=0;const frames=new Map();Object.defineProperty(performance,'now',{value:()=>now,configurable:true});window.requestAnimationFrame=f=>{frames.set(++id,f);return id};window.cancelAnimationFrame=i=>frames.delete(i);window.advanceFigureClock=ms=>{now+=ms;const queued=[...frames.values()];frames.clear();for(const f of queued)f(now);return queued.length};})()`);
 const time=()=>js(`Number(document.querySelector(${q(m)}).dataset.animT)`);
 const playingOn=v=>`document.querySelector(${q(m)}).dataset.animPlaying===${q(v?'1':'0')}`;
 const press=async k=>{await focus(sel(k));await key('Space')};
 const scrub=async k=>{await focus(sel('scrub'));await key(k)};
 const tick=async ms=>{await delay(40);await js(`advanceFigureClock(${ms})`);await delay(15);return time()};
 await scrub('Home');assert.equal(await time(),0);
 await press('next');assert.ok(await time()>0);
 await press('previous');assert.equal(await time(),0);
 await press('play');await until(playingOn(true),'play');const one=await tick(500);assert.ok(one>0,'play advances the timeline');
 await press('play');await until(playingOn(false),'pause');assert.equal(await tick(500),one,'pause holds the frame');
 await scrub('Home');await press('speed');assert.equal(await js(`document.querySelector(${q(sel('speed'))}).textContent`),'2×');
 await press('play');await until(playingOn(true),'double speed');const two=await tick(500);assert.ok(Math.abs(two-2*one)<=.002,'2× draws twice as much elapsed time: '+JSON.stringify({one,two}));
 await press('play');await until(playingOn(false),'pause 2×');await scrub('End');assert.equal(await time(),1);
 await press('replay');await until(playingOn(true),'replay');assert.equal(await time(),0);await press('play');
 await c('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'reduce'}]});
 await until(`document.querySelector(${q(sel('speed'))}).disabled`,'reduced motion disables playback rate');
 const reducedStart=await time();await press('play');const reducedEnd=await time();assert.notEqual(reducedEnd,reducedStart);assert.equal(await tick(500),reducedEnd,'reduced motion steps without autonomous playback');
 assert.deepEqual(errors,[],'browser exceptions');
 console.log(`Figure controls: ${seen.size} shared figures, ${placements} interactive placements on ${visitedRoutes} authored routes, ${obligations} diagram response checks, ${revealIds.size} custom lesson reveals; trusted touch/keyboard, zoom and fixed-clock transport passed.`);
}finally{ws?.close();chrome.kill();server.closeAllConnections();await new Promise(r=>server.close(r));await rm(profile,{recursive:true,force:true,maxRetries:4,retryDelay:200});}

async function browserProbe(index,id,fixture){
 const root=document.querySelectorAll('main .anim[data-anim-id]')[index];
 if(root.dataset.animId!==id)throw Error('figure changed while checking '+id);
 const art=root.querySelector('.anim-artwork'),svg=art?.querySelector('svg[data-figure-output=artwork]');
 if(!svg)throw Error(id+' has no registered SVG output');
 // Compare visible teaching geometry and text only. State data, a widget's echoed current value,
 // IDs and ARIA labels are deliberately excluded, as are invisible SVG resources.
 const view=()=>JSON.stringify([...svg.querySelectorAll('path,ellipse,rect,circle,line,polygon,polyline,use,image,g,text,foreignObject')]
  .filter(e=>!e.closest('defs')&&getComputedStyle(e).display!=='none'&&getComputedStyle(e).visibility!=='hidden')
  .map(e=>[e.localName,[...e.attributes].filter(a=>!['id','class','aria-label','data-figure-result'].includes(a.name)&&!a.name.startsWith('data-')).map(a=>[a.name,a.value.replace(/url\(#[^)]+\)/g,'url(#paint)')]),['text','foreignObject'].includes(e.localName)?e.textContent:null]));
 const tick=()=>new Promise(r=>setTimeout(r,0));
 const set=async (r,n)=>{Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(r,String(n));r.dispatchEvent(new Event('input',{bubbles:true}));await tick()};
 const current=()=>JSON.parse(root.dataset.animParams);
 const input=k=>root.querySelector(`[data-param="${CSS.escape(k)}"]`);
 const scrub=ms=>{const r=root.querySelector('.anim-scrub');return r?set(r,ms):Promise.resolve()};
 const inputs=[...root.querySelectorAll('[data-param]')],defaults=current();
 const keys=inputs.map(e=>e.dataset.param).sort();
 const transport=['previous','play','next','scrub','speed','replay'];
 const expected=new Set([...transport,'reset',...keys.map(k=>'param:'+k)]);
 const controls=[...root.querySelectorAll('button,input,select,[role=button],[role=slider]')];
 const controlsOutside=controls.every(e=>!art.contains(e));
 const badBindings=controls.filter(e=>e.getAttribute('aria-controls')!==art.id||document.getElementById(art.id)!==art).map(e=>e.dataset.figureControl||e.tagName);
 const unregistered=controls.filter(e=>!expected.has(e.dataset.figureControl)).map(e=>e.dataset.figureControl||e.tagName);
 const outputText=r=>{const o=r.parentElement.querySelector('output').cloneNode(true);for(const sub of o.querySelectorAll('sub'))sub.replaceWith('_'+sub.textContent);return o.textContent};
 const badGrid=inputs.filter(r=>Number(r.value)!==defaults[r.dataset.param]||r.getAttribute('aria-valuetext')!==outputText(r)||(r.dataset.paramKind==='number'&&parseFloat(r.getAttribute('aria-valuetext'))!==defaults[r.dataset.param])).map(r=>[r.dataset.param,r.value,defaults[r.dataset.param]]);
 const fit=art.scrollWidth<=art.clientWidth+1&&svg.getBoundingClientRect().width<=art.clientWidth+1;
 const probeHits=controls.filter(e=>!e.disabled).map(e=>{
  e.scrollIntoView({block:'center',inline:'nearest',behavior:'instant'});
  const r=e.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2;
  return {key:e.dataset.figureControl,hit:e.contains(document.elementFromPoint(x,y)),inView:r.left>=0&&r.right<=innerWidth&&y>=0&&y<innerHeight};
 });
 const responses=[],availability=[];
 const disabledWithHint=(r,shouldBlock)=>({key:r.dataset.param,shouldBlock,disabled:r.disabled,hint:!!document.getElementById(r.getAttribute('aria-describedby'))?.textContent.trim()});
 for(const r of inputs){
  const k=r.dataset.param,f=fixture.conditions?.[k]||{};
  if(f.blocked!==undefined){
   for(const [dep,value] of Object.entries(f.blockedSetup||{}))await set(input(dep),value);
   await scrub(f.blocked);availability.push(disabledWithHint(r,true));
   const valueBefore=current()[k],viewBefore=view();await set(r,Number(r.value)===Number(r.min)?r.max:r.min);
   availability.at(-1).ignored=current()[k]===valueBefore&&view()===viewBefore;
   const p=Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set;p.call(r,String(valueBefore));
   for(const dep of Object.keys(f.blockedSetup||{}))await set(input(dep),defaults[dep]);
  }
  for(const [dep,value] of Object.entries(f.setup||{}))await set(input(dep),value);
  const times=root.dataset.figureMode==='timeline'&&root.querySelector('.anim-scrub')?[f.start??0,1000]:[1000];
  for(const t of new Set(times)){
   await scrub(t);
   availability.push(disabledWithHint(r,false));
   const tried=[Number(r.min),Number(r.min)+Number(r.step),Number(r.min)+Math.floor((Number(r.max)-Number(r.min))/Number(r.step)/2)*Number(r.step),Number(r.max)];
   const snapshots=[];
   for(const val of tried){await set(r,val);snapshots.push({value:Number(r.value),committed:current()[k],out:view(),readout:outputText(r),announced:r.getAttribute('aria-valuetext'),numeric:r.dataset.paramKind==='number'})}
   responses.push({key:k,t,snapshots});await set(r,defaults[k]);
  }
  for(const dep of Object.keys(f.setup||{}))await set(input(dep),defaults[dep]);
 }
 // Test the clock in a context where it should affect the picture, not just a position counter.
 const timeline={mode:root.dataset.figureMode,controls:[...root.querySelectorAll('.anim-controls [data-figure-control]')].map(e=>e.dataset.figureControl),views:[]};
 if(fixture.transport){
  timeline.conditional=true;timeline.hint=!!root.querySelector('[data-figure-unavailable=transport]')?.textContent.trim();
  for(const [dep,value] of Object.entries(fixture.transport))await set(input(dep),value);
 }
 if(timeline.mode==='timeline'){
  timeline.enabled=[...root.querySelectorAll('.anim-controls [data-figure-control]')].map(e=>e.dataset.figureControl);
  // Stage boundaries, interior frames, and endpoints, app geometry stays deterministic at each.
  const timepoints=new Set([0,250,500,750,1000,...root.dataset.animStages.split(',').map(x=>Math.round(Number(x)*1000))]);
  for(const p of timepoints){await scrub(p);timeline.views.push({position:Number(root.dataset.animT),view:view()})}
 }
 return {mode:root.dataset.figureMode,keys,unregistered,badBindings,badGrid,fit,controlsOutside,probeHits,availability,responses,timeline};
}
