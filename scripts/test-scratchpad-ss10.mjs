import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {mkdir,mkdtemp,readFile,rm,writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {extname,join,resolve} from 'node:path';
import {launchChrome} from './launch-chrome.mjs';

const root=resolve(process.env.DIST_DIR||'dist-test');
const out=process.env.THEME_SCREENSHOTS;
if(out)await mkdir(out,{recursive:true});
const types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.png':'image/png','.webmanifest':'application/manifest+json'};
const server=createServer(async(req,res)=>{
 try{
  const url=new URL(req.url,'http://localhost');
  if(!url.pathname.startsWith('/chemistry/'))throw Error('Outside app base');
  const file=resolve(root,decodeURIComponent(url.pathname.slice(11))||'index.html');
  if(!file.startsWith(root+'/'))throw Error('Outside app base');
  const data=await readFile(file);res.setHeader('Content-Type',types[extname(file)]||'application/octet-stream');res.end(data);
 }catch{res.statusCode=404;res.end('Not found')}
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const origin=`http://127.0.0.1:${server.address().port}`;
const profile=await mkdtemp(join(tmpdir(),'chem-theme-'));
let chrome,ws;
try{
 const launched=await launchChrome(profile,{loopbackOnly:true});chrome=launched.chrome;
 const tabs=await(await fetch(`http://127.0.0.1:${new URL(launched.endpoint).port}/json/list`)).json();
 ws=new WebSocket(tabs.find(t=>t.type==='page').webSocketDebuggerUrl);
 await new Promise(r=>ws.addEventListener('open',r,{once:true}));
 let id=0;const pending=new Map(),errors=[];
 ws.addEventListener('message',e=>{const m=JSON.parse(e.data);if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails);if(m.id){const [r,j]=pending.get(m.id)||[];pending.delete(m.id);m.error?j?.(Error(JSON.stringify(m.error))):r?.(m.result)}});
 const call=(method,params={})=>new Promise((r,j)=>{const n=++id;pending.set(n,[r,j]);ws.send(JSON.stringify({id:n,method,params}))});
 const js=async expression=>{const r=await call('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error(JSON.stringify(r.exceptionDetails));return r.result.value};
 const until=async expression=>{for(let i=0;i<120;i++){if(await js(expression))return;await new Promise(r=>setTimeout(r,50))}throw Error('Timed out: '+expression)};
 const go=async route=>{await js(`location.hash=${JSON.stringify(route)};scrollTo(0,0)`);await until(`document.querySelector('.app')?.dataset.route===${JSON.stringify(route)}`)};
 const size=(width,height)=>call('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:false});
 const shown=selector=>until(`!!document.querySelector(${JSON.stringify(selector)})`);
 const shot=async name=>{if(!out)return;await js('new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))');await writeFile(join(out,name+'.png'),Buffer.from((await call('Page.captureScreenshot',{format:'png'})).data,'base64'));};
 const click=selector=>js(`document.querySelector(${JSON.stringify(selector)}).click()`);
 const choose=async value=>{
  await click('.avatar-trigger');await shown('.theme-setting select');
  await js(`{const select=document.querySelector('.theme-setting select'); select.value=${JSON.stringify(value)}; select.dispatchEvent(new Event('change',{bubbles:true}));}`);
  await until(`document.documentElement.dataset.theme===${JSON.stringify(value)}`);
  await click('.avatar-trigger');
 };
 const fits=async label=>assert.ok(await js(`document.documentElement.scrollWidth<=innerWidth+1`),label+' page must not scroll horizontally');
 await call('Page.enable');await call('Runtime.enable');
 const noSW=`if(navigator.serviceWorker)navigator.serviceWorker.register=()=>Promise.reject(Error('No service worker in this focused theme test'))`;
 const hook=await call('Page.addScriptToEvaluateOnNewDocument',{source:noSW+";Object.defineProperty(navigator,'standalone',{value:true})"});
 const route='course/solid-state/SS10', course='course/solid-state', target='[data-anim-id="cubic-cells"]';
 const old=process.env.BASELINE==='1';
 const sample=()=>js(`(()=>{
  const a=document.querySelector(${JSON.stringify(target)}), f=a.closest('figure'), b=document.querySelector('.pwa-back'), p=a.querySelector('.anim-param-reset'), s=getComputedStyle;
  const value=(node,fields)=>fields.map(k=>s(node)[k]);
  return {card:value(f,['backgroundColor','borderColor']),back:value(b,['backgroundColor','borderColor','color','position']),
    controls:value(p,['backgroundColor','borderColor','color']),contact:s(a.querySelector('svg line[stroke-dasharray="7 5"]')).stroke,formula:s([...a.querySelectorAll('svg text')].at(-1)).fill,svg:[...a.querySelectorAll('svg text,svg circle,svg line')].map(n=>[n.textContent,...value(n,['fill','stroke'])]),
    other:[...document.querySelectorAll('.theory figure')].filter(n=>n!==f).map(n=>[n.dataset.courseFigure,s(n).backgroundColor]).sort(([a],[b])=>a.localeCompare(b))};
 })()`);
 const ratio=(a,b)=>{const y=s=>s.match(/\d+/g).slice(0,3).map(c=>+c/255).map(n=>n<=.04045?n/12.92:((n+.055)/1.055)**2.4).reduce((t,n,i)=>t+n*[.2126,.7152,.0722][i],0);return (Math.max(y(a),y(b))+.05)/(Math.min(y(a),y(b))+.05)};
 const jumpToCard=async()=>{
  await js(`(()=>{const f=document.querySelector(${JSON.stringify(target)}).closest('figure');scrollTo({top:scrollY+f.getBoundingClientRect().top-155,behavior:'instant'});document.querySelector('.pwa-back').focus({preventScroll:true});})()`);
  const point=await js(`(()=>{const b=document.querySelector('.pwa-back').getBoundingClientRect();return {x:b.x+b.width/2,y:b.y+b.height/2}})()`);
  await call('Input.dispatchMouseEvent',{type:'mouseMoved',...point});
  await until("Number(getComputedStyle(document.querySelector('.pwa-back')).opacity)>.95");
 };
 await size(390,1000);await call('Page.navigate',{url:origin+'/chemistry/#'+route});await shown(target);await shown('.pwa-back');
 for(const width of [320,390,1280]){
  await size(width,width===1280?1130:1000);
  await choose('scratchpad');
  for(const [value,text,count] of [[0,'SC',8],[1,'BCC',9],[2,'FCC',14]]){
   const slider=target+' input[data-param="l"]';
   await js(`(()=>{const r=document.querySelector(${JSON.stringify(slider)});Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(r,${JSON.stringify(String(value))});r.dispatchEvent(new Event('input',{bubbles:true}));})()`);
   await until(`document.querySelector(${JSON.stringify(target+' output')}).textContent==='${text}'`);
   assert.equal(await js(`document.querySelectorAll(${JSON.stringify(target+' svg circle')}).length`),count);
   assert.equal(await js(`!!document.querySelector(${JSON.stringify(target+' .anim-controls')})`),false,'lattice selector does not show inert transport');
   const s=await sample();assert.equal(s.card[0],old?'rgb(16, 24, 39)':'rgb(255, 249, 229)');assert.equal(s.back[0],old?'rgba(10, 18, 28, 0.92)':'rgb(255, 253, 244)');
   assert.equal(s.contact,old?'rgb(240, 201, 120)':'rgb(183, 129, 37)',width+' '+text+' contact line stays gold as named in the caption');
   assert.equal(s.formula,old?'rgb(240, 201, 120)':'rgb(33, 86, 142)',width+' '+text+' formula paint is independent');
   assert.equal(s.back[3],'sticky');
   if(old)assert.ok(s.other.every(([,color])=>color==='rgb(16, 24, 39)'));
   else assert.deepEqual(s.other,['cubic-directions','miller-steps','packing-ladder','ss10-spacing-bridge'].map(id=>[id,'rgb(255, 249, 229)']), 'the four other SS10 illustrations keep their approved light art');
   if(!old){
    assert.ok(ratio(s.contact,s.card[0])>=3,width+' '+text+' contact line contrast');
    assert.ok(ratio(s.back[0],s.back[2])>=4.5);assert.ok(ratio(s.controls[0],s.controls[2])>=4.5);
    assert.ok(s.svg.filter(([tx])=>tx).every(([,color])=>ratio(color,s.card[0])>=4.5));
    assert.ok(s.svg.filter(([tx])=>!tx).every(([,fill,stroke])=>ratio(stroke==='none'?fill:stroke,s.card[0])>=3));
   }
   await fits(width+' '+text);
   if((width===390&&value<=1)||(width===1280&&value===2)){await jumpToCard();await shot('ss10-'+width+'-'+text);}
  }
  await click('.avatar-trigger');await shown('.avatar-menu');assert.equal(await js("getComputedStyle(document.querySelector('.avatar-menu')).backgroundColor"),'rgb(16, 28, 44)');await click('.avatar-trigger');
  for(const theme of ['classic','academic']){await choose(theme);const s=await sample();assert.equal(s.back[0],'rgba(10, 18, 28, 0.92)');console.log(JSON.stringify({theme,width,appearance:s}));}
 }
 await choose('scratchpad');await go(course);await go(route);await shown(target);await click('.pwa-back');await until(`document.querySelector('.app')?.dataset.route==='${course}'`);
 await call('Page.navigate',{url:'about:blank'});await call('Page.navigate',{url:origin+'/chemistry/#'+route});await shown(target);await click('.pwa-back');await until(`document.querySelector('.app')?.dataset.route==='${course}'`);
 await call('Page.removeScriptToEvaluateOnNewDocument',{identifier:hook.identifier});await call('Page.addScriptToEvaluateOnNewDocument',{source:noSW});
 await call('Page.navigate',{url:'about:blank'});await call('Page.navigate',{url:origin+'/chemistry/#'+route});await shown(target);
 assert.equal(await js("!!document.querySelector('.pwa-back')"),false,'ordinary browser still has no installed Back pill');
 console.log('SS10 Scratchpad art, screen contrast, all three lattice states, other cards and avatar menu, installed Back history/fallback, and ordinary browser absence passed.');
}finally{ws?.close();chrome?.kill('SIGTERM');server.close();await rm(profile,{recursive:true,force:true,maxRetries:4,retryDelay:200})}
