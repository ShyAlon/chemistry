import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {mkdir,mkdtemp,readFile,rm,writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {extname,join,resolve} from 'node:path';
import {launchChrome} from './launch-chrome.mjs';
import {reloadDocument} from './browser-page.mjs';

const root=resolve(process.env.DIST_DIR||'dist-test');
const out=process.env.THEME_SCREENSHOTS;
if(out)await mkdir(out,{recursive:true});
const types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.png':'image/png','.webmanifest':'application/manifest+json'};
let holdP17;
const server=createServer(async(req,res)=>{
 try{
  const url=new URL(req.url,'http://localhost');
  if(!url.pathname.startsWith('/chemistry/'))throw Error('Outside app base');
  const file=resolve(root,decodeURIComponent(url.pathname.slice(11))||'index.html');
  if(!file.startsWith(root+'/'))throw Error('Outside app base');
  if(/\/P17-[A-Za-z0-9_-]+\.js$/.test(file)){res.setHeader('Cache-Control','no-store');if(holdP17)await holdP17;}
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
 const progress=()=>js(`JSON.stringify(Object.entries(localStorage).filter(([k])=>k.startsWith('spectra-account-progress-v1:')))`);
 await call('Page.enable');await call('Runtime.enable');
 await call('Page.addScriptToEvaluateOnNewDocument',{source:`if(navigator.serviceWorker)navigator.serviceWorker.register=()=>Promise.reject(Error('No service worker in this focused theme test'))`});
 await size(1280,930);await call('Page.navigate',{url:origin+'/chemistry/'});await shown('.course-picker-grid');
 await choose('scratchpad');
 assert.equal(await js('document.title'),'Chemistry');assert.equal(await js("getComputedStyle(document.documentElement).colorScheme"),'light');
 assert.equal(await js("localStorage.getItem('chemistry-theme-v1')"),'scratchpad');
 await fits('Scratchpad desktop');await shot('chemistry-scratchpad-home-desktop');
 await size(390,880);await fits('Scratchpad home phone');await shot('chemistry-scratchpad-home-phone');
 await go('course/84102');await shown('.academic-course-head');await fits('Scratchpad topic list phone');await shot('chemistry-scratchpad-course-phone');
 await go('course/84102/P14');await shown('.theory h3');await fits('Scratchpad lesson phone');await shot('chemistry-scratchpad-lesson-phone');
 await click('.topic-hero .source-trigger');await shown('.source-popover');
 assert.equal(await js("getComputedStyle(document.querySelector('.source-popover')).backgroundColor"),'rgb(255, 249, 223)');
 await until("Number(getComputedStyle(document.querySelector('.source-popover')).opacity)>=.99");await shot('chemistry-scratchpad-tooltip-phone');await click('.source-close');
 await click('.theory .el-pill.concept-pill');await shown('.concept-card');
 assert.equal(await js("getComputedStyle(document.querySelector('.concept-card').closest('.el-card')).backgroundColor"),'rgb(255, 249, 223)');await click('.el-card-close');
 await shown('figure.figure-block svg');await js("document.querySelector('.figure-block').scrollIntoView({block:'center'})");await shot('chemistry-scratchpad-diagram-phone');
 const figureAppearance=await js("getComputedStyle(document.querySelector('figure.figure-block')).backgroundColor");assert.equal(figureAppearance,'rgb(16, 24, 39)');
 await click('.fig-zoom');assert.equal(await js("document.querySelector('.fig-zoom').getAttribute('aria-expanded')"),'true');await click('.fig-zoom');
 assert.ok(await js("document.querySelector('.fig-zoom').getBoundingClientRect().bottom<=document.querySelector('.fig-scroll').getBoundingClientRect().top"),'Scratchpad phone zoom does not cover the art');
 await go('course/84102/P15');await shown('figcaption .el-pill-formula');await shown('.callout .el-pill-formula');
 assert.equal(await js("getComputedStyle(document.querySelector('.callout .el-pill-formula')).backgroundColor"),'rgb(237, 240, 252)','molecule chip on a light callout');
 assert.notEqual(await js("getComputedStyle(document.querySelector('figcaption .el-pill-formula')).backgroundColor"),'rgb(237, 240, 252)','figure caption keeps the dark palette');
 await size(320,800);await fits('Scratchpad figures at 320');
 await go('course/solid-state/SS3');await shown('.theory-table');await js("document.querySelector('.theory-table').scrollIntoView({block:'center'})");await fits('Scratchpad theory table at 320');await shot('chemistry-scratchpad-table-phone');
 await go('course/84102/P14');await shown('.theory h3');await reloadDocument(call,js);await shown('.theory h3');
 assert.equal(await js('document.documentElement.dataset.theme'),'scratchpad');assert.equal(await js("document.querySelector('meta[name=theme-color]').content"),'#f8dc62');
 const readable=(selector,backgroundSelector=selector)=>js(`(()=>{
  const l=c=>{const rgb=c.match(/\\d+/g).slice(0,3).map(n=>Number(n)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);return rgb[0]*.2126+rgb[1]*.7152+rgb[2]*.0722};
  const b=${JSON.stringify(backgroundSelector)},samples=[...document.querySelectorAll(${JSON.stringify(selector)})];
  return samples.length>0&&samples.every(el=>{let bg=el.closest(b);while(bg&&getComputedStyle(bg).backgroundColor==='rgba(0, 0, 0, 0)')bg=bg.parentElement;const a=l(getComputedStyle(el).color),z=l(getComputedStyle(bg).backgroundColor);return (Math.max(a,z)+.05)/(Math.min(a,z)+.05)>=4.5});
 })()`);
 // Short scientific definition lists are shared by P7 and P13, not figure SVGs.
 const cleanDefinitionText=el=>el.textContent.replace(/[\u2066-\u2069]/g,'');
 const definitionCells='article.theory .scientific-definition .math-definitions > div';
 for(const width of [320,390,1280]){
  await size(width,900);
  for(const topic of ['P7','P13']){
   const authored=JSON.parse(await readFile(new URL(`../src/content/84102/topics/${topic}.json`,import.meta.url),'utf8'));
   const expected=authored.content.theory.flatMap(block=>block.definition?.mappings||[]);
   await go('course/84102/'+topic);await until(`document.querySelectorAll(${JSON.stringify(definitionCells)}).length===${expected.length}`);
   const tileData=()=>js(`(()=>{const clean=${cleanDefinitionText.toString()};return [...document.querySelectorAll(${JSON.stringify(definitionCells)})].map(el=>{
    const [label,value]=[el.querySelector('dt'),el.querySelector('dd')],r=el.getBoundingClientRect(),b=value.getBoundingClientRect(),a=label.getBoundingClientRect();
    return {labels:[clean(label),clean(value)],fit:a.left>=r.left-.5&&b.left>=r.left-.5&&a.right<=r.right+.5&&b.right<=r.right+.5,background:getComputedStyle(el).backgroundColor,color:getComputedStyle(value).color};
   })})()`);
   const tiles=await tileData();
   assert.deepEqual(tiles.map(t=>t.labels),expected,`${topic}: every term/value is preserved`);
   assert.ok(tiles.every(t=>t.fit&&t.background==='rgb(255, 249, 223)'),`${topic}: tiles fit and keep the light surface at ${width}`);
   assert.ok(await readable(definitionCells+' dt,'+definitionCells+' dd',definitionCells),`${topic}: all Scratchpad terms and values meet 4.5:1 at ${width}`);
   if(topic==='P13'){
    await js(`(()=>{const row=[...document.querySelectorAll('.math-definitions')].find(n=>[...n.querySelectorAll('dd')].some(d=>d.textContent.includes('206')));row.scrollIntoView({block:'center'})})()`);
    await shot(`scratchpad-P13-value-tiles-${width}`);
   }else if(width===320){
    await js(`document.querySelector('.math-definitions').scrollIntoView({block:'center'})`);
    await shot('scratchpad-P7-value-tiles-320');
   }
   await call('Emulation.setEmulatedMedia',{media:'print'});
   assert.ok((await tileData()).every(t=>t.background!=='rgb(255, 249, 223)'),`${topic}: Scratchpad tile color is screen-only`);
   await call('Emulation.setEmulatedMedia',{media:'screen'});
   for(const theme of ['classic','academic']){
    await choose(theme);
    const dark=await tileData();
    assert.ok(dark.every(t=>t.background==='rgb(21, 33, 49)'&&t.color==='rgb(156, 229, 238)'),`${topic}: ${theme} keeps the authored dark palette`);
    assert.ok(await readable(definitionCells+' dt,'+definitionCells+' dd',definitionCells));
   }
   await choose('scratchpad');await fits(`${topic} scientific definition lists at ${width}`);
  }
 }
 for(const width of [1418,390]){
  await size(width,900);await go('course/84102');await shown('.topic-card h3 .el-pill');
  const pills=await js("[...document.querySelectorAll('.topic-card h3 .el-pill')].map(el=>el.textContent.trim())");
  assert.ok(['NO','CO','NO⁺','HF'].every(f=>pills.includes(f)),'molecule title pills are present');
  assert.ok(await readable('.topic-card h3 .el-pill'),'topic-list molecule pills meet 4.5:1 at '+width);
  await go('references/formulas/84102');await shown('#ref-P2 dd .chip');await fits('Scratchpad formula cards at '+width);
  const cards=()=>Promise.all([readable('#ref-P1 > h2,#ref-P1 .ref-items > div > dt,#ref-P2 > h2,#ref-P2 .ref-items > div > dt','.ref-topic'),readable('#ref-P1 dd .chip,#ref-P2 dd .chip')]);
  assert.ok((await cards()).every(Boolean),'P1/P2 headings, labels and formula chips meet 4.5:1 at '+width);
  await reloadDocument(call,js);await shown('#ref-P2 dd .chip');
  assert.equal(await js('document.documentElement.dataset.theme'),'scratchpad');
  assert.ok((await cards()).every(Boolean),'formula-card contrast survives refresh at '+width);
 }
 await go('course/84102/P1');await shown('.topic-page .tabs button:nth-child(4)');await click('.topic-page .tabs button:nth-child(4)');await shown('.topic-formulas .ref-items > div > dt');
 assert.ok(await readable('.topic-formulas .ref-items > div > dt','.ref-topic'),'lesson formula labels remain readable on the shared dark info card');
 for(const width of [390,1280]){
  await size(width,900);
  let releaseP17;
  holdP17=new Promise(r=>releaseP17=r);
  try{
   await call('Page.navigate',{url:origin+`/chemistry/?cold-route-loader=${width}#course/84102/P17`});
   await shown('.app > main.route-loading[role=status][aria-live=polite]');
   const loader=await js(`(()=>{const el=document.querySelector('.route-loading'),s=getComputedStyle(el);return [s.backgroundColor,s.borderTopWidth,s.color,getComputedStyle(el.parentElement).color]})()`);
   assert.equal(loader[0],'rgba(0, 0, 0, 0)',`Scratchpad loading status is transparent at ${width}px`);
   assert.equal(loader[1],'0px');assert.equal(loader[2],loader[3],'loading text inherits themed ink');
   await fits('pending route at '+width);await shot('scratchpad-route-loading-'+width);
  }finally{releaseP17();holdP17=null;}
  await shown('.topic-page h1');
  assert.ok(await js("!document.querySelector('.route-loading')"),'loading status goes away when lesson is ready');
  await go('planner');await shown('.app > main.planner .planner-form');
  // The planner is a study form, not a scientific workspace: on paper it paints the
  // page surface and its own card, and its ink must be legible on that card.
  assert.equal(await js("getComputedStyle(document.querySelector('.app > main.planner')).backgroundColor"),'rgba(0, 0, 0, 0)','the planner leaves the paper visible');
  assert.equal(await js("getComputedStyle(document.querySelector('.planner-form')).backgroundColor"),'rgb(255, 253, 244)','the planner card takes the paper surface');
  assert.ok(await js("(()=>{const l=c=>{const v=c.match(/\\d+/g).slice(0,3).map(n=>Number(n)/255).map(x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4);return .2126*v[0]+.7152*v[1]+.0722*v[2]};const el=document.querySelector('.planner-form label');const a=l(getComputedStyle(el).color),b=l(getComputedStyle(document.querySelector('.planner-form')).backgroundColor);return (Math.max(a,b)+.05)/(Math.min(a,b)+.05)>=4.5})()"),'planner labels are legible on the paper card');
  await shot('scratchpad-planner-dark-'+width);
 }
 await choose('academic');assert.equal(await js("getComputedStyle(document.documentElement).colorScheme"),'dark');await choose('classic');
 await choose('scratchpad');
 const pilot=[
  ['inorg-s-character','course/84102/P17','0 -37 360 211',[]],
  ['mo-bonding','course/solid-state/SS5','0 -10 560 250',['arrmo-e']],
  ['mo-fill-o2family','course/84102/P15','0 0 560 250',['arrmf-e']],
  ['mo-co','course/84102/P16','0 0 520 240',['arrmo-co-energy']],
  ['mo-no','course/84102/P16','0 0 520 240',['arrmo-no-energy']],
  ['mo-o2','course/84102/P15','0 0 520 240',['arrmo-o2-energy']],
  ['atom-ion-radii','course/84102/P13','0 -30 240 360',[]],
  ...['vsepr-2-3','vsepr-4','vsepr-5','vsepr-6'].map(id=>[id,'course/84102/P14','0 0 360 390',[]]),
  ...['vsepr-5','vsepr-6'].map(id=>[id,'course/84102/P15/worked/15','0 0 360 390',[]]),
  ['orbital-guide-vsepr','course/84102/P14/worked/8','0 0 440 535',[]],
  ['orbital-guide-oxygen-ions','course/84102/P15/worked/13','0 0 440 465',[]],
  ['inorg-hf-levels','course/84102/P17','0 -37 360 244',['arrhf-energy']],
  ['inorg-cis-trans','course/84102/P17','0 -37 360 206',[]],
  ...['P17','P17/worked/8','P17/worked/10'].map(route=>['inorg-bond-overlap','course/84102/'+route,'0 0 360 401',[]]),
  ...[['h2','P15/worked/10','H₂'],['n2','P15','N₂'],['n2','P15/worked/11','N₂'],['b2','P15/worked/12','B₂'],['o2','P15','O₂'],['f2','P15/worked/14','F₂'],['no','P16/worked/6','NO']]
   .map(([id,route,name])=>['orbital-guide-'+id,'course/84102/'+route,'0 0 440 580',['arrguide-E-'+name]]),
 ];
 const pilotSample=selector=>js(`(()=>{
  const figure=document.querySelector(${JSON.stringify(selector)}), svg=figure.querySelector('svg');
  const style=el=>getComputedStyle(el), canvas=style(figure).backgroundColor;
  const l=c=>{const rgb=c.match(/\\d+/g).slice(0,3).map(n=>Number(n)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);return rgb[0]*.2126+rgb[1]*.7152+rgb[2]*.0722};
  const ratio=(a,b)=>(Math.max(l(a),l(b))+.05)/(Math.min(l(a),l(b))+.05);
  const circles=[...svg.querySelectorAll('circle')];
  // Actual fill behind text/boundaries; the radii circles deliberately use translucent fills.
  const effectiveFill=el=>{const {fill,fillOpacity}=style(el),a=Number(fillOpacity),ch=c=>c.match(/\\d+/g).slice(0,3).map(Number);
   return a===1?fill:'rgb('+ch(fill).map((v,i)=>Math.round(a*v+(1-a)*ch(canvas)[i])).join(', ')+')';
  };
  const text=[...svg.querySelectorAll('text')].map(el=>{
   const under=circles.find(c=>c.getAttribute('cx')===el.getAttribute('x')&&Math.abs(Number(c.getAttribute('cy'))-Number(el.getAttribute('y')))<=5);
   return ratio(style(el).fill,under?effectiveFill(under):canvas);
  });
  const shapes=[...svg.querySelectorAll('rect, line, path, circle, polygon')].map(el=>{const s=style(el);return ratio(el.matches('line,circle')&&s.stroke!=='none'?s.stroke:s.fill,canvas)});
  if(figure.dataset.scratchpadArt==='inorg-bond-overlap')for(const e of svg.querySelectorAll('ellipse')){
   const s=style(e),useStroke=s.fill==='none',p=useStroke?s.stroke:s.fill;
   const alpha=Number(s.opacity)*Number(useStroke?s.strokeOpacity:s.fillOpacity);
   const rgb=c=>c.match(/\\d+/g).slice(0,3).map(Number);
   const painted='rgb('+rgb(p).map((v,i)=>Math.round(v*alpha+rgb(canvas)[i]*(1-alpha))).join(', ')+')';
   shapes.push(ratio(painted,canvas));
  }
  for(const el of circles){
   if(style(el).stroke==='none')continue;
   // In a ball-and-stick figure the stroke and fill form the same atom, so
   // assess that atom against the canvas; circles in other artwork can encode
   // a contrasting interior label or zone, checked against the actual fill.
   if(!figure.dataset.scratchpadArt.startsWith('vsepr-'))shapes.push(ratio(style(el).stroke,effectiveFill(el)));
   else shapes.push(ratio(effectiveFill(el),canvas));
  }
  const bars=[...svg.querySelectorAll('rect')];
  if(bars.length)shapes.push(ratio(style(bars[0]).fill,style(bars[1]).fill));
  const ui=[...figure.querySelectorAll('figcaption,figcaption p,figcaption a,figcaption .el-pill,.fig-zoom,.anim-btn:not(:disabled),.anim-stage,.anim-param-name,.anim-param-val')].map(el=>{
   const bg=style(el).backgroundColor;
   return ratio(style(el).color,bg==='rgba(0, 0, 0, 0)'?canvas:bg);
  });
  for(const el of figure.querySelectorAll('input[type=range]'))shapes.push(ratio(style(el).accentColor,canvas));
  return {markup:svg.outerHTML,viewBox:svg.getAttribute('viewBox'),markers:[...svg.querySelectorAll('marker')].map(m=>m.id),canvas,
   minText:Math.min(...text,...ui),minShape:Math.min(...shapes),
   phasePaint:[...svg.querySelectorAll('line[stroke^="var(--figure-antibonding,"],line[stroke^="var(--figure-bonding,"]')].map(n=>style(n).stroke),
   darkArt:[...svg.querySelectorAll('text,rect,line,circle,path,polygon,ellipse')].every(n=>['fill','stroke'].every(k=>!n.hasAttribute(k)||(n.getAttribute(k)==='none'&&style(n)[k]==='none')||style(n)[k]===('rgb('+n.getAttribute(k).match(/#[a-f0-9]{6}/i)?.[0].slice(1).match(/../g).map(x=>Number.parseInt(x,16)).join(', ')+')'))),
   electrons:[...svg.querySelectorAll('text')].filter(n=>n.textContent==='↑'||n.textContent==='↓').length,
   energy:svg.textContent};
 })()`);
 const setPilotRange=(selector,value)=>js(`{const el=document.querySelector(${JSON.stringify(selector)}); Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(el,${JSON.stringify(String(value))});el.dispatchEvent(new Event('input',{bubbles:true}));}`);
 const clearZoom=selector=>js(`(()=>{const e=document.querySelector(${JSON.stringify(selector)});return e.querySelector('.fig-zoom').getBoundingClientRect().bottom<=e.querySelector('.fig-scroll').getBoundingClientRect().top})()`);
 for(const width of [320,390,1280]){
  await size(width,910);
  const floors={};
  for(const [id,route,viewBox,markers] of pilot){
   if(width===320&&route!=='course/84102/P17'&&id!=='inorg-bond-overlap'&&!id.startsWith('orbital-guide-')&&!id.startsWith('vsepr-')&&!['mo-co','mo-no','mo-o2','atom-ion-radii'].includes(id))continue;
   const selector=`.figure-block[data-scratchpad-art="${id}"]`;
   await go(route);
   const worked=route.match(/\/worked\/(\d+)$/);
   if(worked){
    const reveal='#worked-'+worked[1]+' > button[aria-expanded]';await shown(reveal);
    if(await js(`document.querySelector(${JSON.stringify(reveal)}).getAttribute('aria-expanded')==='false'`)){
     assert.ok(await js(`!document.querySelector(${JSON.stringify(selector)})`),'The diagrams stay hidden until the worked solution opens');
     await click(reveal);
    }
   }
   await shown(selector+' svg');
   await js(`document.querySelector(${JSON.stringify(selector)}).scrollIntoView({block:'start'})`);
   assert.deepEqual(await js(`[...document.querySelectorAll('.figure-block[data-scratchpad-art]')].map(n=>n.dataset.scratchpadArt).sort()`),pilot.filter(row=>row[1]===route).map(row=>row[0]).sort());
   assert.ok(await js(`[...document.querySelectorAll('.theory .figure-block:not([data-scratchpad-art])')].every(f=>getComputedStyle(f).backgroundColor==='rgb(16, 24, 39)')`),`Unconverted art in ${route} stays navy`);
   const light=await pilotSample(selector);
   assert.equal(light.canvas,'rgb(255, 249, 229)');assert.equal(light.viewBox,viewBox);assert.deepEqual(light.markers,markers);
   assert.ok(light.minText>=4.5&&light.minShape>=3,`${id} at ${width}: text ${light.minText}, shape ${light.minShape}`);
   floors[id]=[light.minText,light.minShape];
   if(id==='mo-bonding')assert.deepEqual([...new Set(light.phasePaint)].sort(),['rgb(0, 100, 95)','rgb(161, 44, 70)']);
   await fits(id+' at '+width);
   if(['orbital-guide-n2','orbital-guide-oxygen-ions','orbital-guide-vsepr'].includes(id)){
    const key=route.split('/').slice(2).join('-')+'-'+id;
    if(width===1280)await size(width,1250);
    await js(`document.querySelector(${JSON.stringify(selector+' svg')}).scrollIntoView({block:'center',behavior:'instant'})`);
    await shot(`scratchpad-${key}-${width}`);
    if(width===1280)await size(width,910);
   }
   if(id.startsWith('vsepr-')){
    const key=route.split('/').slice(2).join('-')+'-'+id;
    assert.ok(await js(`document.querySelector(${JSON.stringify(selector)}).querySelectorAll('svg g>circle[r="12"]').length>=3`));
    await js(`document.querySelector(${JSON.stringify(selector)}).scrollIntoView({block:'center'})`);
    await shot(`scratchpad-${key}-${width}`);
   }
   if(id==='mo-o2'||id==='atom-ion-radii'){
    assert.match(light.energy.replace(/[\u2066-\u2069]/g,''),id==='mo-o2'?/BO = \(8 − 4\) \/ 2 = 2.*2 unpaired/:/Na154 pmNa⁺116 pmCl99 pmCl⁻167 pm/);
    await js(`document.querySelector(${JSON.stringify(selector)}).scrollIntoView({block:'center'})`);
    await shot(`scratchpad-${id}-${width}`);
   }
   if(['mo-co','mo-no'].includes(id)){
    const isNO=id==='mo-no';
    assert.match(light.energy,isNO?/N 2p.*O 2p.*BO = \(8 − 3\) \/ 2 = 2.5.*1 unpaired/:/C 2p.*O 2p.*BO = \(8 − 2\) \/ 2 = 3.*0 unpaired/);
    await js(`document.querySelector(${JSON.stringify(selector)}).scrollIntoView({block:'center'})`);
    await shot(`scratchpad-${id}-${width}`);
   }
   if(width<=390){
    await click(selector+' .fig-zoom');
    assert.equal(await js(`document.querySelector(${JSON.stringify(selector+' .fig-zoom')}).getAttribute('aria-expanded')`),'true');
    assert.ok(await clearZoom(selector),`${id}: zoom button does not cover art`);
    const pan=await js(`(()=>{const f=document.querySelector(${JSON.stringify(selector)}),outer=f.querySelector('.fig-scroll'),art=f.querySelector('.anim-artwork'),e=art||outer;
     const svg=f.querySelector('svg.fig-svg'),groups=[f.querySelector('.anim-controls'),f.querySelector('.anim-params')];
     if(art&&!art.contains(svg))return null;
     const outside=!!art&&groups.every(g=>g&&!art.contains(g));
     const before=e.scrollLeft,gap=e.scrollWidth-e.clientWidth;
     const controlsBefore=groups.map(g=>g?.getBoundingClientRect().x??null), artBefore=svg.getBoundingClientRect().x;
     e.scrollLeft=gap/2;
     const moved=Math.abs(e.scrollLeft-before)>1;
     const controlsAfter=groups.map(g=>g?.getBoundingClientRect().x??null), artAfter=svg.getBoundingClientRect().x;
     e.scrollLeft=before;
     return {moved,gap,inner:!!art,outside,controlsBefore,controlsAfter,artBefore,artAfter,outerGap:outer.scrollWidth-outer.clientWidth};})()`);
    assert.ok(pan&&pan.gap>0&&pan.moved,`${id}: enlarged art can pan`);
    if(id==='mo-fill-o2family'){
     assert.ok(pan.inner&&pan.outerGap<=1,`${id}: only the artwork container can pan`);
     assert.ok(Math.abs(pan.artAfter-pan.artBefore)>1,`${id}: artwork moves when panned`);
     assert.ok(pan.outside,`${id}: transport and parameters are both outside the artwork scroller`);
     assert.ok(pan.controlsBefore.every((x,i)=>x!==null&&pan.controlsAfter[i]!==null&&Math.abs(x-pan.controlsAfter[i])<=0.5),`${id}: transport and parameters remain stationary during the pan`);
    }
    await fits(id+' zoomed');
    if(id==='mo-co'||id==='mo-no'||(id==='orbital-guide-n2'&&route==='course/84102/P15')){
     assert.ok(await js(`(()=>{const scroller=document.querySelector(${JSON.stringify(selector+' .fig-scroll')});scroller.scrollIntoView({block:'center',behavior:'instant'});scroller.scrollLeft=(scroller.scrollWidth-scroller.clientWidth)/2;return scroller.scrollLeft>0})()`),`${id}: phone zoom pans to the middle of the diagram`);
     await shot(`scratchpad-${id}-${width}-zoom`);
    }
    await click(selector+' .fig-zoom');
   }
   for(const theme of ['classic','academic']){
    await choose(theme);
    const dark=await pilotSample(selector);
    assert.equal(dark.markup,light.markup,`${id}: ${theme} keeps full SVG markup`);
    assert.notEqual(dark.canvas,light.canvas);assert.ok(dark.darkArt,`${id}: ${theme} retains authored paint`);
   }
   await choose('scratchpad');
   if(id==='mo-fill-o2family'){
    for(const [molecule,n,bond] of [[0,12,2],[1,14,1],[2,16,0]]){
     await setPilotRange(selector+' [data-param=mol]',molecule);
     await until(`document.querySelector('.anim[data-anim-id="mo-fill-o2family"]').dataset.animParams==='{\u0022mol\u0022:${molecule}}'`);
     for(let j=0;j<=n;j++){
      const t=Math.ceil(1000*j/n);
      await setPilotRange(selector+' .anim-scrub',t);
      await until(`document.querySelector('.anim[data-anim-id="mo-fill-o2family"]').dataset.animT==='${(t/1000).toFixed(3)}'`);
      const frame=await pilotSample(selector);
      assert.equal(frame.electrons,j,`Molecule ${molecule} at ${width}: frame ${j}`);
      assert.ok(frame.minText>=4.5&&frame.minShape>=3,`Molecule ${molecule} at ${width}: frame ${j} contrast`);
      floors[id]=[Math.min(floors[id][0],frame.minText),Math.min(floors[id][1],frame.minShape)];
      if(j===n)assert.match(frame.energy,new RegExp(' / 2 = '+bond));
     }
    }
   }
  }
  console.log('Light-art contrast floors at '+width+'px (text, graphics): '+JSON.stringify(floors));
 }
 assert.deepEqual(errors,[]);console.log('Scratchpad passes theme persistence, unchanged switchover, light shell, figure and table rendering, zoom and page fit.');
}finally{ws?.close();chrome?.kill('SIGTERM');server.close();await rm(profile,{recursive:true,force:true,maxRetries:4,retryDelay:200});}
