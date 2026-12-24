import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {mkdir,mkdtemp,readFile,rm,writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {extname,join,resolve} from 'node:path';
import {launchChrome} from './launch-chrome.mjs';

const root=resolve(process.env.DIST_DIR||'dist');
const out=process.env.PAPER_SCREENSHOTS;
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
 const baseline=process.env.BASELINE==='1';
 const reading='course/nuclear/papers/co2-to-co',poster=reading+'/poster';
 const tandem='course/nano/papers/perovskite-tandem-2025';
 const otherGuides=['course/nano/papers/shape-2026','course/nano/papers/pbse-2017'];
 const selectTheme=async theme=>{
  await click('.avatar-trigger');await shown('.theme-setting select');await js(`{const s=document.querySelector('.theme-setting select');s.value=${JSON.stringify(theme)};s.dispatchEvent(new Event('change',{bubbles:true}));}`);
  await until(`document.documentElement.dataset.theme===${JSON.stringify(theme)}`);await click('.avatar-trigger');
 };
 const freeze=async()=>js("document.fonts.ready.then(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))))");
 const bg=selector=>js(`getComputedStyle(document.querySelector(${JSON.stringify(selector)})).backgroundColor`);
 const surface=async(selector,light)=>assert.equal(await bg(selector),light&&!baseline?'rgb(255, 253, 244)':'rgb(16, 24, 39)',selector);
 const save=[];
 const checkEdge=async (selector,label,pseudo=null)=>{
  if(baseline)return;
  const paints=await js(`(()=>{const n=document.querySelector(${JSON.stringify(selector)}),edge=getComputedStyle(n,${JSON.stringify(pseudo)});let bg;for(let p=n.parentElement;p;p=p.parentElement){const color=getComputedStyle(p).backgroundColor;if(color.startsWith('rgb(')){bg=color;break;}}return [pseudoColor(edge,${JSON.stringify(pseudo)}),bg];function pseudoColor(s,pseudo){return pseudo?s.backgroundColor:s.borderTopColor}})()`);
  assert.ok(ratio(...paints)>=3,`${label} ${paints.join(' on ')}`);
 };
 const capture=async label=>{
  await freeze();await fits(label);
  const sample=await js(`(()=>{const root=document.querySelector('.paper-page');const nodes=[root,...root.querySelectorAll('h1,h2,h3,.panel,.nuclear-figure,.nuclear-cell-part,.nuclear-metric,.paper-tabs button,figure,textarea,summary,a')];return {text:root.textContent,controls:nodes.map(n=>{const b=n.getBoundingClientRect();return [n.tagName,n.id,n.className.baseVal??n.className,n.getAttribute('href'),b.x,b.y+scrollY,b.width,b.height];})};})()`);
  save.push({label,...sample});
 };
 const ratio=(a,b)=>{const y=s=>s.match(/\d+/g).slice(0,3).map(c=>+c/255).map(n=>n<=.04045?n/12.92:((n+.055)/1.055)**2.4).reduce((t,n,i)=>t+n*[.2126,.7152,.0722][i],0);return (Math.max(y(a),y(b))+.05)/(Math.min(y(a),y(b))+.05)};
 const contrast=async(selector,label)=>{
  if(baseline)return;
  await freeze();
  const runs=await js(`(()=>{const el=document.querySelector(${JSON.stringify(selector)}),out=[];for(const n of [el,...el.querySelectorAll('*')]){const snippet=[...n.childNodes].filter(x=>x.nodeType===3).map(x=>x.textContent.trim()).filter(Boolean).join(' ');if(!snippet||!n.getClientRects().length||n.closest('[disabled],[aria-hidden=true],svg'))continue;const s=getComputedStyle(n);if(s.visibility!=='visible')continue;let bg;for(let p=n;p;p=p.parentElement){const v=getComputedStyle(p).backgroundColor;if(v.startsWith('rgb(')){bg=v;break;}}if(bg)out.push([snippet.slice(0,70),s.color,bg]);}return out;})()`);
  assert.ok(runs.length,label+' text was present');
  for(const [text,ink,fill] of runs)assert.ok(ratio(ink,fill)>=4.5,JSON.stringify({label,text,ink,fill,ratio:ratio(ink,fill)}));
  console.log(label+': '+runs.length+' visible text runs, min '+Math.min(...runs.map(([,a,b])=>ratio(a,b))).toFixed(2)+':1');
 };
 const view=async sel=>js(`document.querySelector(${JSON.stringify(sel)}).scrollIntoView({block:'center',behavior:'instant'})`);
 const openDetails=async sel=>{await click(sel+' summary');await until(`document.querySelector(${JSON.stringify(sel)}).open`)};
 await call('Page.addScriptToEvaluateOnNewDocument',{source:noSW});
 await size(390,900);await call('Page.navigate',{url:origin+'/chemistry/#'+reading});await shown('.paper-page');
 await selectTheme('scratchpad');
 for(const width of [320,390,1280]){
  await size(width,width===1280?960:900);
  await go(tandem);await shown('.pv-photon');await surface('.paper-page',true);await capture('tandem-reading-'+width);await contrast('.paper-page',`Tandem reading ${width}`);
  if(width!==320)await shot('tandem-reading-'+width);
  await click('.pv-photon [data-wave="500"]');await until(`document.querySelector('.pv-stack').dataset.wave==='500'`);
  await click('.pv-terms .pv-term-trigger');await shown('body>.source-popover');await contrast('body>.source-popover',`Tandem diagram disclosure ${width}`);await click('body>.source-popover .source-close');
  await click('.paper-tabs button:nth-child(2)');await shown('.pv-retention');await click('.pv-retention [data-baseline="32"]');await until(`document.querySelector('.pv-retention output').textContent.includes('27.84%')`);
  await contrast('.paper-page',`Tandem evidence ${width}`);await fits('Tandem evidence '+width);
  if(width===390){await view('.pv-retention');await shot('tandem-figure-'+width);}
  await click('.paper-tabs button:nth-child(3)');await shown('.paper-question textarea');await click('.paper-reveal');await shown('.paper-oral .solution');
  await contrast('.paper-page',`Tandem oral and solution ${width}`);await fits('Tandem oral '+width);
  for(const route of otherGuides){await go(route);await shown('.paper-mechanism');await surface('.paper-page',true);await contrast('.paper-page',route+' '+width);await fits(route+' '+width);}
  await go('tools');await shown('.tools-page');
  assert.equal(await js("getComputedStyle(document.body).getPropertyValue('--study-panel').trim()"),'','non-paper workspace has no study palette');
  await go(reading);await shown('.paper-glossary');await surface('.paper-page',true);await capture('reading-'+width);await contrast('.paper-page',`reading ${width}`);await checkEdge('.paper-tabs .active','active reading indicator','::after');
  if(width!==320)await shot('reading-'+width);
  const nuclearToggle='.co2-energy-toggle';
  await shown(nuclearToggle);
  const nuclearPressed=()=>js(`document.querySelector('${nuclearToggle}').getAttribute('aria-pressed')==='true'`);
  const wasPressed=await nuclearPressed();
  if(!wasPressed)await click(nuclearToggle);
  await freeze();
  const pressedPaint=await js(`(()=>{const c=getComputedStyle(document.querySelector('${nuclearToggle}[aria-pressed="true"]'));return [c.color,c.backgroundColor,c.borderTopColor]})()`);
  assert.deepEqual(pressedPaint,['rgb(25, 31, 48)','rgb(248, 237, 202)','rgb(145, 115, 59)'],'Nuclear pressed toggle retains its deployed Scratchpad palette');
  if(!wasPressed)await click(nuclearToggle);
  for(const figure of ['redox','radiation','energy','charge']){
   const selector='[data-co2-visual="'+figure+'"]';
   await contrast(selector,`Scratchpad ${figure} ${width}`);
   if(figure==='energy'||(figure==='charge'&&width!==320)){await view(figure==='energy'?'.co2-energy-chart':'.co2-charge-bar');await shot('scratchpad-'+figure+'-'+width);}
  }
  if(!baseline){
   const paints=await js(`(()=>{const q=s=>document.querySelector(s),css=e=>getComputedStyle(e);const chart=q('[data-co2-visual="energy"]'),bar=q('.co2-charge-bar');return [css(chart).backgroundColor,css(q('.co2-energy-svg .co2-energy-axes')).stroke,css(q('.co2-energy-svg .co2-energy-uncatalyzed')).stroke,css(q('.co2-energy-svg .co2-energy-catalyzed')).stroke,css(bar).backgroundColor,css(bar.firstElementChild).backgroundColor]})()`);
   for(const stroke of paints.slice(1,4))assert.ok(ratio(stroke,paints[0])>=3,`Energy chart line contrast: ${stroke} on ${paints[0]}`);
   assert.ok(ratio(...paints.slice(4))>=3,'The two parts of the charge bar are distinguishable');
  }

  await openDetails('.paper-glossary details');await contrast('.paper-glossary',`open glossary ${width}`);await click('.paper-glossary summary');
  await click('.paper-hero .source-trigger');await shown('body>.source-popover');await contrast('body>.source-popover',`source disclosure ${width}`);await click('body>.source-popover .source-close');
  await shown('.paper-reading .paper-concept-pill');await click('.paper-reading .paper-concept-pill');await shown('body>.el-card');await contrast('body>.el-card',`concept disclosure ${width}`);await click('body>.el-card .el-card-close');
  await click('.paper-tabs button:nth-child(2)');await shown('.nuclear-stages');await click('.nuclear-stages button:nth-child(2)');await until(`document.querySelector('.nuclear-experiment [data-stage]').dataset.stage==='first'`);
  await openDetails('.paper-example-list details');await contrast('.paper-page',`evidence and solution ${width}`);await capture('evidence-'+width);await checkEdge('.nuclear-stages [aria-pressed=true]','selected stage border');
  if(width!==320){await view('.nuclear-experiment');await shot('evidence-'+width);}
  await click('.paper-tabs button:nth-child(3)');await shown('.paper-question textarea');await click('.paper-reveal');await shown('.paper-oral .solution');
  await contrast('.paper-page',`oral and solution ${width}`);await capture('oral-'+width);if(width===390){await view('.paper-question');await shot('oral-'+width);}
  await go(poster);await shown('.nuclear-poster-rehearsal');await surface('.paper-page',true);await contrast('.paper-page',`poster rehearsal ${width}`);
  assert.equal(await js("document.querySelectorAll('.nuclear-poster-question:not([open])').length"),6);await capture('poster-'+width);
  if(width!==320)await shot('poster-'+width);
  await openDetails('.nuclear-poster-question');await contrast('.nuclear-poster-question',`poster answer ${width}`);await capture('poster-answer-'+width);
  if(width===390){await view('.nuclear-poster-question');await shot('poster-answer-'+width);}
  await click('.nuclear-poster-sources .secondary');await shown('.paper-glossary');await surface('.paper-page',true);
 }
 await go('/'+reading);await shown('.paper-glossary');await surface('.paper-page',true);
 await go('/'+poster);await shown('.nuclear-poster-prep');await surface('.paper-page',true);
 await size(390,900);
 for(const theme of ['classic','academic']){
  await selectTheme(theme);
  await go(tandem);await shown('.pv-photon');
  assert.equal(await js("getComputedStyle(document.body).getPropertyValue('--study-panel').trim()"),'',theme+' does not inherit the Scratchpad study palette');
  assert.equal(await bg('.pv-photon'),'rgb(16, 32, 51)',theme+' keeps the dark Tandem figure');
  await go(poster);await shown('.nuclear-poster-prep');await capture(theme+'-poster');await shot(theme+'-poster');
  await go(reading);await shown('.paper-glossary');await capture(theme+'-reading');await shot(theme+'-reading');
  assert.equal(await bg('.co2-learning-card'),'rgb(19, 44, 59)',theme+' keeps the new figure cards in the existing dark figure palette');
  await contrast('[data-co2-visual="energy"]',theme+' energy 390');await contrast('[data-co2-visual="charge"]',theme+' charge 390');
  await view('.co2-energy-chart');await shot(theme+'-energy-390');

 }
 await selectTheme('scratchpad');await call('Emulation.setEmulatedMedia',{media:'print'});await freeze();
 assert.equal(await js("getComputedStyle(document.body).getPropertyValue('--study-panel').trim()"),'','print has no study palette');
 await capture('print-reading');await shot('print-reading');
 await go(poster);await shown('.nuclear-poster-prep');
 assert.equal(await js("getComputedStyle(document.body).getPropertyValue('--study-panel').trim()"),'','poster print has no study palette');
 await capture('print-poster');await shot('print-poster');
 assert.equal(errors.length,0,JSON.stringify(errors));
 if(out)await writeFile(join(out,'structure.json'),JSON.stringify(save));
 console.log('Nano and Nuclear study guides and poster rehearsal: contrast, paper-scoped palette, reveals and navigation passed at three widths.');
}finally{ws?.close();chrome?.kill('SIGTERM');server.close();await rm(profile,{recursive:true,force:true,maxRetries:4,retryDelay:200})}
