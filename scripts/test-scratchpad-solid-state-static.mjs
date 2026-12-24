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
 const fits=async label=>assert.ok(await js(`document.documentElement.scrollWidth<=innerWidth+1`),label+' page must not scroll horizontally');
 await call('Page.enable');await call('Runtime.enable');
 const noSW=`if(navigator.serviceWorker)navigator.serviceWorker.register=()=>Promise.reject(Error('No service worker in this focused theme test'))`;
 const groups={SS1:['solid-forms','bonding-families','ionic-transfer'],SS2:['ionic-melting','born-haber-nacl'],SS3:['radius-ratio-ladder','coordination-sketches'],SS4:['bond-type-scale','net-dipole','force-ranges'],SS10:['packing-ladder','cubic-directions','ss10-spacing-bridge'],SS11:['plane-spacing-sets'],SS12:['xrd-tube','xrd-two-spectra'],SS13:['ss13-points','ss13-ionic','ss13-energy','ss13-edge','ss13-extended','ss13-stress','ss13-selection']};
 const selects={390:['ionic-transfer','cubic-directions','xrd-tube','ss13-selection'],1280:['born-haber-nacl','ss13-energy']};
 const canvas='rgb(255, 249, 229)',panel='rgb(224, 239, 252)';
 const ratio=(a,b)=>{const y=s=>s.match(/\d+/g).slice(0,3).map(c=>+c/255).map(n=>n<=.04045?n/12.92:((n+.055)/1.055)**2.4).reduce((t,n,i)=>t+n*[.2126,.7152,.0722][i],0);return (Math.max(y(a),y(b))+.05)/(Math.min(y(a),y(b))+.05)};
 await call('Page.addScriptToEvaluateOnNewDocument',{source:noSW});
 await size(390,1000);await call('Page.navigate',{url:origin+'/chemistry/#course/solid-state/SS1'});await shown('.avatar-trigger');
 await click('.avatar-trigger');await shown('.theme-setting select');
 await js("{const select=document.querySelector('.theme-setting select');select.value='scratchpad';select.dispatchEvent(new Event('change',{bubbles:true}));}");
 await until("document.documentElement.dataset.theme==='scratchpad'");await click('.avatar-trigger');
 for(const width of [320,390,1280]){
  await size(width,width===1280?1130:1000);
  for(const [topic,ids] of Object.entries(groups)){
   const route='course/solid-state/'+topic;await go(route);await shown(`[data-scratchpad-art="${ids[0]}"] svg`);
   assert.deepEqual(await js(`Array.from(document.querySelectorAll('figure[data-scratchpad-art]')).map(n=>n.dataset.scratchpadArt).filter(id=>id!=='cubic-cells').sort()`),ids.filter(id=>id!=='ss13-selection').sort(),topic+' expected static opt-ins');
   for(const id of ids){
    if(id==='ss13-selection'){await click('.tabs > button:nth-child(2)');await shown('#worked-2');await shown('#worked-3 figure[data-scratchpad-art="ss13-selection"] svg');}
    const sel=`figure[data-scratchpad-art="${id}"]`;
    const result=await js(`(()=>{const f=document.querySelector(${JSON.stringify(sel)}),b=f.querySelector('.fig-zoom'),s=getComputedStyle, svg=f.querySelector('svg');return {card:s(f).backgroundColor,button:s(b).backgroundColor,buttonInk:s(b).color,v:svg.getAttribute('viewBox'),labels:[...svg.querySelectorAll('text')].filter(n=>n.textContent.trim()).map(n=>[n.textContent,s(n).fill]),marks:[...svg.querySelectorAll('line,path,polyline,polygon,rect,circle,ellipse')].flatMap(n=>[s(n).stroke,s(n).fill]).filter(x=>x.startsWith('rgb('))};})()`);
    assert.equal(result.card,canvas,width+' '+id);
    assert.ok(ratio(result.button,result.buttonInk)>=4.5,id+' Zoom contrast');
    assert.ok(result.labels.length,id+' labels rendered');
    for(const [label,paint] of result.labels)assert.ok(ratio(paint,canvas)>=4.5&&ratio(paint,panel)>=4.5,`${id} ${label} ${paint} label contrast`);
    for(const paint of result.marks.filter(p=>p!==panel))assert.ok(ratio(paint,canvas)>=3,`${id} ${paint} graphic contrast`);
    if(id==='xrd-tube'){
     const arrow=marker=>js(`getComputedStyle(document.querySelector('line[marker-end="url(#arr${marker})"]')).stroke`);
     assert.equal(await arrow('ss12-electrons'),'rgb(136, 80, 0)','caption identifies the electron path as gold');
     assert.equal(await arrow('ss12-xrays'),'rgb(33, 86, 142)','caption identifies the X-ray beam as blue');
    }
    if(selects[width]?.includes(id)){
     await js(`(()=>{const f=document.querySelector(${JSON.stringify(sel)});scrollTo({top:scrollY+f.getBoundingClientRect().top-155,behavior:'instant'});})()`);
     await shot(`${id}-${width}`);
     await click(sel+' .fig-zoom');await until(`document.querySelector(${JSON.stringify(sel+' .fig-zoom')}).getAttribute('aria-expanded')==='true'`);
     assert.equal(await js(`document.querySelector(${JSON.stringify(sel+' svg')}).getAttribute('viewBox')`),result.v,id+' Zoom preserves viewBox');await fits(id+' zoom');
     await click(sel+' .fig-zoom');await until(`document.querySelector(${JSON.stringify(sel+' .fig-zoom')}).getAttribute('aria-expanded')==='false'`);
    }
   }
   await fits(width+' '+topic);
  }
 }
 assert.equal(errors.length,0,JSON.stringify(errors));
 console.log('23 static Solid State diagrams, label and mark contrast, opt-ins, Zoom and no page overflow at 320, 390 and 1280px passed.');
}finally{ws?.close();chrome?.kill('SIGTERM');server.close();await rm(profile,{recursive:true,force:true,maxRetries:4,retryDelay:200})}
