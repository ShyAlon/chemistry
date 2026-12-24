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
 const groups={SS1:['coulomb-melting'],SS2:['born-haber-steps'],SS3:['ratio-pick'],SS4:['hydride-pairs'],SS10:['miller-steps'],SS11:['miller-102','bragg-path-difference'],SS12:['xrd-selection-grid']};
 const points={'coulomb-melting':[0,100,350,550,780,1000],'born-haber-steps':[0,100,350,800,1000],'ratio-pick':[0,100,350,550,780,1000],'hydride-pairs':[0,100,350,600,1000],'miller-steps':[0,280,450,550,700,800,1000],'miller-102':[0,360,680,1000],'bragg-path-difference':[0,380,720,1000],'xrd-selection-grid':[1000]};
 const snapshots=[];
 const baseline=process.env.BASELINE==='1';
 const ratio=(a,b)=>{const y=s=>s.match(/\d+/g).slice(0,3).map(c=>+c/255).map(n=>n<=.04045?n/12.92:((n+.055)/1.055)**2.4).reduce((t,n,i)=>t+n*[.2126,.7152,.0722][i],0);return (Math.max(y(a),y(b))+.05)/(Math.min(y(a),y(b))+.05)};
 const canvas='rgb(255, 249, 229)';
 const blend=(paint,alpha,bg=canvas)=>{const rgb=c=>c.match(/\d+/g).slice(0,3).map(Number); return 'rgb('+rgb(paint).map((c,i)=>Math.round(c*alpha+rgb(bg)[i]*(1-alpha))).join(', ')+')';};
 const planeStyle=sel=>js(`(()=>{const p=document.querySelector(${JSON.stringify(sel)}),s=getComputedStyle(p);return {opacity:+s.opacity,fillOpacity:+s.fillOpacity,strokeOpacity:+s.strokeOpacity,stroke:s.stroke,fill:s.fill};})()`);
 const checkPlane=async(sel,title)=>{const p=await planeStyle(sel);const face=blend(p.fill,p.fillOpacity*p.opacity),edge=blend(p.stroke,p.strokeOpacity*p.opacity);assert.ok(p.opacity===1&&p.fillOpacity>0&&p.fillOpacity<.5,title+' face translucent, outline opaque');assert.ok(ratio(edge,face)>=3&&ratio(edge,canvas)>=3,title+' boundary contrast to both sides');};
 const scrollToArt=async q=>js(`(()=>{const f=document.querySelector(${q}).closest('figure');scrollTo({top:scrollY+f.getBoundingClientRect().top-110,behavior:'instant'});return new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));})()`);
 const pixelCheck=async q=>{
  await scrollToArt(q);
  const coords=await js(`(()=>{const p=document.querySelector(${q}+' svg .miller-plane'),d=p.getAttribute('d').match(/[0-9]+/g).map(Number),m=p.getScreenCTM();const xy=(x,y)=>new DOMPoint(x,y).matrixTransform(m);return [2,6].flatMap(i=>{const a=xy(d[i],d[i+1]),b=xy(d[(i+2)%8],d[(i+3)%8]),dx=b.x-a.x,dy=b.y-a.y,n=Math.hypot(dx,dy);return [.25,.77].map(r=>[a.x+dx*r,a.y+dy*r,-dy/n,dx/n]);});})()`);
  // Compare the actual rendered diagonal centerline against pixels on each side.
  const png=(await call('Page.captureScreenshot',{format:'png',captureBeyondViewport:false})).data;
  const samples=await js(`(async()=>{const data=new Image();data.src='data:image/png;base64,${png}';await data.decode();const c=document.createElement('canvas');c.width=data.width;c.height=data.height;const ctx=c.getContext('2d');ctx.drawImage(data,0,0);const px=(x,y)=>'rgb('+Array.from(ctx.getImageData(Math.floor(x),Math.floor(y),1,1).data).slice(0,3).join(', ')+')';const mode=a=>a.sort((x,y)=>a.filter(v=>v===y).length-a.filter(v=>v===x).length)[0];return ${JSON.stringify(coords)}.map(([x,y,nx,ny])=>({edges:[-.5,0,.5].map(s=>px(x+nx*s,y+ny*s)),sides:[-1,1].map(sign=>mode([4,6,8,10,12].map(d=>px(x+nx*d*sign,y+ny*d*sign))))}));})()`);
  const min=Math.min(...samples.map(({edges,sides})=>Math.max(...edges.map(edge=>Math.min(...sides.map(side=>ratio(edge,side)))))));
  assert.ok(min>=3,'Miller diagonal pixel contrast against both sides: '+JSON.stringify({min,samples}));
  return min;
 };
 const setRange=(sel,value)=>js(`(()=>{const r=document.querySelector(${JSON.stringify(sel)});Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(r,${JSON.stringify(String(value))});r.dispatchEvent(new Event('input',{bubbles:true}));})()`);
 await call('Page.addScriptToEvaluateOnNewDocument',{source:noSW});
 await size(390,1000);await call('Page.navigate',{url:origin+'/chemistry/#course/solid-state/SS1'});await shown('.avatar-trigger');
 await click('.avatar-trigger');await shown('.theme-setting select');await js("{const s=document.querySelector('.theme-setting select');s.value='scratchpad';s.dispatchEvent(new Event('change',{bubbles:true}));}");await until("document.documentElement.dataset.theme==='scratchpad'");await click('.avatar-trigger');
 for(const width of [320,390,1280]){
  await size(width,width===1280?1130:1000);
  for(const [topic,ids] of Object.entries(groups)){
   await go('course/solid-state/'+topic);
   for(const id of ids){
    const sel=`[data-anim-id="${id}"]`,q=JSON.stringify(sel);await shown(sel+' svg');
    if(id==='miller-steps'){
     const plane=sel+' svg path'+(baseline?'[opacity="0.3"]':'.miller-plane');
     if(baseline){const p=await planeStyle(plane);assert.equal(p.opacity,.3);assert.equal(p.fillOpacity,1);}
     else{
      await checkPlane(plane,width+'px Miller poster');const contrast=await pixelCheck(q);console.log(`${width}px Miller poster diagonal minimum sampled contrast: ${contrast.toFixed(2)}:1`);if(width!==320)await shot(`miller-plane-poster-${width}`);
      await call('Emulation.setEmulatedMedia',{media:'print'});
      const p=await planeStyle(plane);assert.equal(p.opacity,.3,'print keeps authored overall opacity');assert.equal(p.fillOpacity,1);assert.equal(await js(`getComputedStyle(document.querySelector(${JSON.stringify(plane)})).vectorEffect`),'none');
      await call('Emulation.setEmulatedMedia',{media:'screen'});
     }
    }
    const sliders=await js(`(()=>{const a=document.querySelector(${q}),s=a.querySelector('input[data-param]');return s?{name:s.dataset.param,min:+s.min,max:+s.max,step:+s.step,default:+s.value}:null;})()`);
    const param=sliders?sel+' input[data-param="'+sliders.name+'"]':null;
    const values=sliders?Array.from({length:(sliders.max-sliders.min)/sliders.step+1},(_,i)=>sliders.min+i*sliders.step):[null];
    const timeline=id!=='xrd-selection-grid';
    assert.equal(await js(`!!document.querySelector(${q}+' .anim-controls')`),timeline);
    for(const value of values){
     if(param){await setRange(param,value);await until(`JSON.parse(document.querySelector(${q}).dataset.animParams)[${JSON.stringify(sliders.name)}]===${value}`);}
     for(const t of points[id]){
      if(timeline){await setRange(sel+' .anim-scrub',t);await until(`Math.round(Number(document.querySelector(${q}).dataset.animT)*1000)===${t}`);}
      const {card,button,buttonInk,labels,geometry,...state}=await js(`(()=>{const f=document.querySelector(${q}),svg=f.querySelector('svg'),s=getComputedStyle,b=f.querySelector('.anim-play,.anim-param-reset'),c=svg.cloneNode(true);c.querySelector('.miller-plane')?.removeAttribute('class');for(const node of c.querySelectorAll('*'))for(const prop of ['fill','stroke'])if(node.hasAttribute(prop)&&/^(?:#|var\\(--figure-)/.test(node.getAttribute(prop)))node.setAttribute(prop,'PAINT'); return {card:s(f.closest('figure')).backgroundColor,button:s(b).backgroundColor,buttonInk:s(b).color,labels:[...svg.querySelectorAll('text')].filter(n=>n.textContent.trim()).map(n=>[n.textContent,s(n).fill]),geometry:c.outerHTML,stage:f.dataset.animStage,state:f.dataset.animParams,status:f.querySelector('.anim-stage')?.textContent||'',output:f.querySelector('output')?.textContent||'',visible:f.getBoundingClientRect().width};})()`);
      assert.equal(card,baseline?'rgb(16, 24, 39)':canvas,id+' card');
      if(!baseline){assert.ok(ratio(button,buttonInk)>=4.5,id+' playback contrast');for(const [text,paint] of labels)assert.ok(ratio(paint,canvas)>=4.5,`${id} ${text} ${paint} label contrast`);}
      if(!baseline&&id==='ratio-pick'&&t===1000){
       const highlight=await js(`(()=>{const a=document.querySelector(${q}),r=a.querySelector('rect[opacity="0.8"]'),s=getComputedStyle(r),bg=[255,249,229],alpha=Number(s.opacity),ch=s.fill.match(/\\d+/g).slice(0,3).map((n,i)=>Math.round(n*alpha+bg[i]*(1-alpha)));return 'rgb('+ch.join(', ')+')';})()`);
       assert.ok(ratio(highlight,canvas)>=3,'selected coordination cell stands out');assert.ok(ratio(highlight,'rgb(25, 36, 59)')>=4.5,'selected coordination label remains readable');
      }
      if(!baseline&&id==='miller-102'&&t===1000)await checkPlane(sel+' svg polygon',width+'px (102) plane');
      if(!baseline&&['hydride-pairs','born-haber-steps'].includes(id)&&t===1000){
       const bars=await js(`Array.from(document.querySelectorAll(${JSON.stringify(sel+' svg rect')})).map(n=>{const p=getComputedStyle(n),g=getComputedStyle(n.parentNode);return [p.fill,+p.opacity*+g.opacity]})`);
       assert.ok(bars.length,`${id} completed bars`);for(const [paint,opacity] of bars)assert.ok(ratio(blend(paint,opacity),canvas)>=3,`${id} completed bar contrast`);
      }
      snapshots.push({width,id,value,t,geometry,...state});
      if(width===390&&t===1000&&value===values.at(-1)&&['ratio-pick','miller-102','xrd-selection-grid'].includes(id)||width===1280&&t===1000&&id==='bragg-path-difference'){
       await js(`(()=>{const f=document.querySelector(${q}).closest('figure');scrollTo({top:scrollY+f.getBoundingClientRect().top-110,behavior:'instant'});})()`);await shot(`${id}-${width}`);
      }
     }
    }
    if(param){const reset=sel+' .anim-param-reset';if(param&&sliders.default!==values.at(-1)){await click(reset);await until(`JSON.parse(document.querySelector(${q}).dataset.animParams)[${JSON.stringify(sliders.name)}]===${sliders.default}`);}}
    if(width===390&&timeline){
     await js(`document.querySelector(${q}).scrollIntoView({block:'center',behavior:'instant'})`);
     await setRange(sel+' .anim-scrub',0);
     const prev=sel+' .anim-controls button:first-child',next=sel+' .anim-controls button:nth-child(3)',play=sel+' .anim-play';
     await click(next);await until(`Number(document.querySelector(${q}).dataset.animT)>0`);
     await click(prev);await until(`Number(document.querySelector(${q}).dataset.animT)===0`);
     await click(play);await until(`document.querySelector(${q}).dataset.animPlaying==='1'&&Number(document.querySelector(${q}).dataset.animT)>0`);
     await click(play);await until(`document.querySelector(${q}).dataset.animPlaying==='0'`);
     await setRange(sel+' .anim-scrub',750);await click(sel+' .anim-controls button:last-of-type');
     await until(`document.querySelector(${q}).dataset.animPlaying==='1'&&Number(document.querySelector(${q}).dataset.animT)<0.25`);
     await click(play);await until(`document.querySelector(${q}).dataset.animPlaying==='0'`);
    }
    await fits(width+' '+id);
   }
  }
 }
 assert.equal(errors.length,0,JSON.stringify(errors));
 if(out)await writeFile(join(out,'state.json'),JSON.stringify(snapshots));
 console.log(`Eight Solid State animations: ${snapshots.length} SVG/parameter/stage snapshots at 320, 390 and 1280px; play/pause/replay, previous/next, parameter reset, panel and contrast checks including Miller contour pixels and print fallback, and page fit passed.`);
}finally{ws?.close();chrome?.kill('SIGTERM');server.close();await rm(profile,{recursive:true,force:true,maxRetries:4,retryDelay:200})}
