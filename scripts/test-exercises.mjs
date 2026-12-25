import {launchChrome} from './launch-chrome.mjs';
import {createServer} from 'node:http';
import {readFile,mkdtemp,rm,writeFile,mkdir} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import assert from 'node:assert/strict';
const root=path.resolve(process.env.DIST_DIR||'dist'),out=process.env.EXERCISE_SCREENSHOTS;
if(out)await mkdir(out,{recursive:true});
const types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.png':'image/png','.webmanifest':'application/manifest+json'};
const server=createServer(async(req,res)=>{try{const file=decodeURIComponent(req.url.split('?')[0]).replace(/^\/chemistry\//,'')||'index.html';const body=await readFile(path.join(root,file));res.setHeader('Cache-Control','no-store');res.setHeader('Content-Type',types[path.extname(file)]||'application/octet-stream');res.end(body)}catch{res.statusCode=404;res.end('Not found')}});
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
 const wait=async condition=>{for(let i=0;i<200;i++){if(await js(condition))return;await new Promise(r=>setTimeout(r,50))}throw Error('Not ready: '+condition+' '+await js('location.href+" "+document.body.innerText.slice(0,300)'))};
 const navigate=async hash=>{await call('Page.navigate',{url:origin+'/chemistry/'+hash});await wait(`document.readyState==='complete'&&!!document.querySelector('.header')&&document.querySelector('.app')?.dataset.route===decodeURIComponent(location.hash.slice(1))&&[...document.querySelectorAll('main')].some(el=>el.offsetParent!==null&&el.getAttribute('role')!=='status')`)};
 const shot=async name=>{if(out)await writeFile(path.join(out,name+'.png'),Buffer.from((await call('Page.captureScreenshot',{format:'png'})).data,'base64'))};
 await call('Runtime.enable');await call('Page.enable');
 const errors=[];ws.addEventListener('message',e=>{const m=JSON.parse(e.data);if(m.method==='Runtime.exceptionThrown'){errors.push(m.params);console.error(m.params.exceptionDetails?.exception?.description);}if(m.method==='Runtime.consoleAPICalled'&&m.params.type==='error')console.error(m.params.args.map(x=>x.description||x.value).join(' '));});
 const noOverflow=async()=>{const g=await js(`({w:innerWidth,s:document.documentElement.scrollWidth})`);assert.ok(g.s<=g.w+1,JSON.stringify(g))};
 for(const width of [320,390,1280]){
  await call('Emulation.setDeviceMetricsOverride',{width,height:900,deviceScaleFactor:1,mobile:width<600});
  // Course home links to the index.
  await navigate('#course/84101');await wait(`!!document.querySelector('a[href="#course/84101/exercises"]')`);
  await navigate('#course/84101/exercises');await wait(`document.querySelectorAll('.cx-sheet').length===20`);await noOverflow();await shot('index-'+width);
  // Open homework 3: nine questions, each with at least one link.
  await js(`document.querySelector('#cx-hw3').open=true;true`);
  assert.equal(await js(`document.querySelectorAll('#cx-hw3 .cx-row').length`),9);
  assert.ok(await js(`[...document.querySelectorAll('#cx-hw3 .cx-row')].every(r=>r.querySelector('a'))`));
  await js(`document.querySelector('#cx-hw3').scrollIntoView();true`);await noOverflow();await shot('hw3-'+width);
  // Every homework 6 question is covered, so no row states a reason.
  await js(`document.querySelector('#cx-hw6').open=true;true`);
  assert.equal(await js(`document.querySelectorAll('#cx-hw6 .cx-row-not-covered .cx-reason').length`),0);
  // A worked-example link opens that example.
  const href=await js(`document.querySelector('#cx-hw3 a[href*="/worked/"]').getAttribute('href')`);
  await navigate(href);await wait(`!!document.querySelector('.worked')`);
  const n=href.split('/').pop();
  assert.equal(await js(`document.querySelectorAll('.worked')[${Number(n)-1}].id`),'worked-'+n);
  assert.ok(await js(`document.querySelectorAll('.tabs button')[1].getAttribute('aria-current')==='step'||document.querySelector('.tabs .active, .tabs [aria-current]')!==null`));
  await noOverflow();await shot('worked-'+width);
  // A quiz link opens that question.
  await navigate('#course/84101/exercises');await wait(`document.querySelectorAll('.cx-sheet').length===20`);
  await js(`document.querySelector('#cx-hw3').open=true;true`);
  const qhref=await js(`[...document.querySelectorAll('#cx-hw3 a[href*="/quiz/"]')].pop().getAttribute('href')`);
  await navigate(qhref);await wait(`document.body.innerText.includes('בוחן עצמי')`);
  assert.equal(await js(`[...document.querySelectorAll('.question-steps button')].findIndex(b=>b.getAttribute('aria-current')==='step')`),Number(qhref.split('/').pop())-1,'the quiz opens on the linked question');await noOverflow();await shot('quiz-'+width);
 }
 // Course indexes: exact sheet identities, topic links, answer focus, and alternative exercise disclosure.
 for(const width of [320,390,1280]){
  await call('Emulation.setDeviceMetricsOverride',{width,height:900,deviceScaleFactor:1,mobile:width<600});
  await navigate('#course/84102');await wait(`!!document.querySelector('a[href="#course/84102/exercises"]')`);
  const inorganicIDs=['original-practice','original-practice-models','hw1','hw2','hw3','hw4','hw6','hw8','hw9','hw10','rec11','hw11'];
  await navigate('#course/84102/exercises');await wait(`!!document.querySelector('#cx-hw11')`);
  assert.deepEqual(await js(`[...document.querySelectorAll('.cx-sheet')].map(e=>e.id)`),inorganicIDs.map(id=>'cx-'+id),'All twelve Inorganic exercise sections render in catalogue order');
  await noOverflow();await shot('inorg-index-'+width);
  assert.ok(await js(`[...document.querySelectorAll('.cx-sheet a')].every(a=>a.getAttribute('href').startsWith('#course/84102/'))`));
  await js(`document.querySelector('#cx-original-practice > summary').click();true`);
  const original=await js(`[...document.querySelectorAll('#cx-original-practice .cx-row')].map(r=>({label:r.querySelector('strong').textContent,href:r.querySelector('a').getAttribute('href'),kind:r.querySelector('.cx-chip').textContent}))`);
  assert.deepEqual(original.map(r=>r.href),['P14/worked/5','P14/worked/6','P15/worked/8','P15/worked/9','P16/worked/5','P17/worked/7'].map(x=>'#course/84102/'+x));
  assert.ok(original.every(r=>r.kind==='תרגול מקורי'));await noOverflow();await shot('inorg-original-'+width);
  for(const [i,{label,href}] of original.entries()){
   const number=href.split('/').at(-1),item='#worked-'+number;
   // Follow actual index anchors; assert the landing without test-side scrolling.
   await navigate('#course/84102/exercises');
   await js(`document.querySelector('#cx-original-practice').open=true;document.querySelectorAll('#cx-original-practice .cx-row a')[${i}].click();true`);
   const headingVisible=`return (()=>{const item=document.querySelector(${JSON.stringify(item)}),h=item?.querySelector('h3');if(!h||document.activeElement!==item||location.hash!==${JSON.stringify(href)})return false;
    const r=h.getBoundingClientRect(),roof=Math.max(0,...[...document.querySelectorAll('.header,.reader-strip,.pwa-back')].map(e=>e.getBoundingClientRect().bottom)),floor=document.querySelector('.site-footer')?.getBoundingClientRect().top??innerHeight;
    const y=r.top+Math.min(12,r.height/2),x=r.left+r.width/2;return r.top>=roof+1&&r.bottom<=Math.min(floor,innerHeight)&&h.contains(document.elementFromPoint(x,y));})();`;
   try{await wait(headingVisible);}catch(error){console.error(await js(`const item=document.querySelector(${JSON.stringify(item)}),h=item?.querySelector('h3'),r=h?.getBoundingClientRect();return {active:document.activeElement?.id,scroll:scrollY,heading:r?.toJSON(),header:document.querySelector('.header')?.getBoundingClientRect().toJSON(),footer:document.querySelector('.site-footer')?.getBoundingClientRect().toJSON(),hit:r&&document.elementFromPoint(r.left+r.width/2,r.top+12)?.outerHTML.slice(0,180)};`));throw error;}
   await js('return new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(true)))));');assert.ok(await js(headingVisible),href);
   assert.ok(await js(`document.querySelector(${JSON.stringify(item)}).innerText.includes(${JSON.stringify(label)})`),label);
   if(href.includes('/P15/worked/8')){await noOverflow();await shot('inorg-original-worked-'+width);}
   if(width!==320)await shot('inorg-landing-'+width+'-'+(i+1));
  }
  for(const [j,fixture] of [['P14',11,'אותה נוסחה, שני מבנים'],['P15',16,'ארבעה קשרים בקודקודי טטראדר']].entries()){
   const [topic,num,title]=fixture,href=`#course/84102/${topic}/worked/${num}`,sel='#worked-'+num;
   await navigate('#course/84102/exercises');
   await js(`document.querySelector('#cx-original-practice-models > summary').click();true`);
   assert.equal(await js(`document.querySelectorAll('#cx-original-practice-models .cx-row a')[${j}].getAttribute('href')`),href);
   await js(`document.querySelectorAll('#cx-original-practice-models .cx-row a')[${j}].click();true`);
   await wait(`location.hash===${JSON.stringify(href)}&&document.activeElement===document.querySelector('${sel}')`);
   const before=await js(`const c=document.querySelector('${sel}');return {title:c.querySelector('h3').textContent,answer:!!c.querySelector('.solution'),expanded:c.querySelector('button').getAttribute('aria-expanded'),diagrams:c.querySelectorAll('.practice-diagram').length};`);
   assert.deepEqual(before,{title,answer:false,expanded:'false',diagrams:j});
   if(!j){
    assert.deepEqual(await js(`Array.from(document.querySelectorAll('${sel} .practice-connectivity'),b=>[b.textContent,b.dir,b.closest('.el-pill')!==null])`),[['H–N–C–O','ltr',false],['H–O–C–N','ltr',false]]);
    assert.equal(await js(`Array.from(document.querySelectorAll('${sel} .el-pill')).find(b=>b.textContent==='CHNO')?.textContent`),'CHNO');
   }
   const frame=part=>`document.querySelector('${sel} ${part}')`;
   const center=async part=>{
    const visible=`const e=${frame(part)},r=e.getBoundingClientRect(),t=document.querySelector('.header').getBoundingClientRect().bottom,f=document.querySelector('.site-footer').getBoundingClientRect().top;return r.top>t&&r.bottom<f;`;
    for(let tries=0;tries<4;tries++){
     await js(`const e=${frame(part)},r=e.getBoundingClientRect();window.scrollTo({top:scrollY+r.top+(r.height-innerHeight)/2,behavior:'instant'});return true;`);
     await new Promise(r=>setTimeout(r,200));
     if(await js(visible))return;
    }
    assert.fail(`Could not center ${sel} ${part}`);
   };
   const verifyUnits=async(part,expected)=>{
    const units=await js(`const w=document.createTreeWalker(${frame(part)},NodeFilter.SHOW_TEXT);const hits=[];while(w.nextNode()){
     const n=w.currentNode;for(const m of n.data.matchAll(/(1\\.20|0\\.60|0\\.69)\\u00a0D/g)){
      const r=document.createRange();r.setStart(n,m.index);r.setEnd(n,m.index+m[0].length-1);const value=r.getBoundingClientRect();
      r.setStart(n,m.index+m[0].length-1);r.setEnd(n,m.index+m[0].length);const unit=r.getBoundingClientRect();
      hits.push([m[1],Math.abs(value.top-unit.top)<1&&value.left<unit.left]);
     }}return hits;`);
    assert.deepEqual(units,expected.map(v=>[v,true]),`${href} ${part} ${width}px`);
   };
   await noOverflow();
   if(j){await verifyUnits('.recitation-blocks',['1.20','0.60']);if(width<600){await center('.recitation-blocks p:nth-child(2)');await shot('inorg-model-units-'+width);}}
   if(width===390){await shot('inorg-model-prompt-'+j);await center(j?'.practice-diagram':'button');await shot('inorg-model-collapsed-'+j);}
   await js(`document.querySelector('${sel} button').click();true`);
   await wait(`!!document.querySelector('${sel} .solution')&&document.querySelector('${sel} .practice-diagram img').naturalWidth>0`);
   assert.ok(await js(`const img=document.querySelector('${sel} .practice-diagram img');const r=img.getBoundingClientRect(),c=img.closest('.worked').getBoundingClientRect();return img.alt.length>35&&r.width>=190&&r.height>70&&r.left>=c.left&&r.right<=c.right;`));
   if(j)await verifyUnits('.solution',['0.69','0.69']);
   if(width<600){await center('.practice-diagram');await shot('inorg-model-open-'+width+'-'+j);if(j===1){await center('.solution p:last-child');await shot('inorg-model-calc-'+width);}}
   await noOverflow();
  }
  await navigate('#course/solid-state');await wait(`!!document.querySelector('a[href="#course/solid-state/exercises"]')`);
  await navigate('#course/solid-state/exercises');await wait(`!!document.querySelector('#cx-quiz2')`);
  const ssIDs=[...Array.from({length:11},(_,i)=>'ta'+(i+1)),'quiz1','quiz2'];
  assert.deepEqual(await js(`[...document.querySelectorAll('.cx-sheet')].map(e=>e.id)`),ssIDs.map(id=>'cx-'+id));
  assert.equal(await js(`document.querySelectorAll('#cx-quiz2 .cx-row').length`),19);await noOverflow();await shot('ss-index-'+width);
  assert.ok(await js(`[...document.querySelectorAll('.cx-sheet a')].every(a=>a.getAttribute('href').startsWith('#course/solid-state/'))`));
  await navigate('#course/general-chemistry-2');await wait(`!!document.querySelector('a[href="#course/general-chemistry-2/exercises"]')`);
  await navigate('#course/general-chemistry-2/exercises');await wait(`!!document.querySelector('#cx-hw6')`);
  const gc2IDs=['ex1','ex2','ex3','rec1','rec2','rec3','rec4','rec5','rec6','rec7','hw1','hw2','hw3','hw4','hw6','hw7'];
  assert.deepEqual(await js(`[...document.querySelectorAll('.cx-sheet')].map(e=>e.id)`),gc2IDs.map(id=>'cx-'+id));await noOverflow();await shot('gc2-index-'+width);
  await js(`document.querySelector('#cx-rec7').open=true;document.querySelector('#cx-hw6').open=true;true`);
  assert.equal(await js(`document.querySelectorAll('#cx-rec7 .cx-row').length`),5);assert.equal(await js(`document.querySelectorAll('#cx-hw6 .cx-row').length`),7);
  assert.ok(await js(`const q=document.querySelectorAll('#cx-rec7 .cx-row')[2];return q.textContent.includes('10⁻⁸ M')&&q.textContent.includes('לפתרון בתיאוריה')&&!q.textContent.includes('6.98');`));
  await js(`document.querySelectorAll('#cx-rec7 .cx-row a')[2].click();true`);
  await wait(`document.activeElement?.id==='topic-theory-solution-E4-t10'&&document.activeElement.textContent.includes('6.98')`);
  await navigate('#course/general-chemistry-2/exercises');await js(`document.querySelector('#cx-hw6').open=true;true`);
  assert.ok(await js(`const q=document.querySelectorAll('#cx-hw6 .cx-row')[3];return q.classList.contains('cx-row-data-and-method')&&q.textContent.includes('פלואוראצטית');`));
  await js(`document.querySelectorAll('#cx-hw6 .cx-row')[3].querySelector('a[href*="/worked/"]').click();true`);
  await wait(`document.activeElement?.id==='worked-29'&&!document.activeElement.querySelector('.solution')`);
  await navigate('#course/general-chemistry-2/exercises');
  await js(`document.querySelector('#cx-ex3').open=true;true`);
  assert.equal(await js(`document.querySelectorAll('#cx-ex3 .cx-row').length`),6);
  assert.ok(await js(`[...document.querySelectorAll('#cx-ex3 .cx-row')].every(r=>r.querySelector('a'))`));
  assert.ok(await js(`[...document.querySelectorAll('.cx-sheet a')].every(a=>a.getAttribute('href').startsWith('#course/general-chemistry-2/'))`));
  await js(`document.querySelector('#cx-ex3').scrollIntoView();true`);await noOverflow();await shot('gc2-ex3-'+width);
  const href=await js(`document.querySelector('#cx-ex3 a[href*="/worked/"]').getAttribute('href')`);
  await navigate(href);await wait(`!!document.querySelector('.worked')`);
  const n=href.split('/').pop();
  assert.equal(await js(`document.querySelectorAll('.worked')[${Number(n)-1}].id`),'worked-'+n);await noOverflow();await shot('gc2-worked-'+width);
 }
 const route='#course/84102/', target=route+'exercises';
 for(const width of [320,390,1280]){
  await call('Emulation.setDeviceMetricsOverride',{width,height:width===320?700:900,deviceScaleFactor:1,mobile:false});
  for(const [section,n,start] of [['rec11',3,11],['hw11',4,14]]){
   for(let i=0;i<n;i++){
    await navigate(target);await wait(`document.querySelectorAll('#cx-${section} .cx-row').length===${n}`);
    await js(`document.querySelector('#cx-${section} > summary').click();true`);
    let id='worked-'+(start+i),href=route+'P17/worked/'+(start+i),card='#'+id,row=`#cx-${section} .cx-row`;
    assert.equal(await js(`document.querySelectorAll('${row} a')[${i}].getAttribute('href')`),href);
    await js(`document.querySelectorAll('${row} a')[${i}].click();true`);
    await wait(`document.activeElement?.id===${JSON.stringify(id)}&&location.hash===${JSON.stringify(href)}`);
    let closed=await js(`const e=document.querySelector('${card}');return {prompt:e.querySelector('.recitation-blocks').innerText.length,answer:!!e.querySelector('.solution'),hidden:e.querySelector('button[aria-expanded]').getAttribute('aria-expanded')};`);
    assert.ok(closed.prompt>80);assert.equal(closed.answer,false);assert.equal(closed.hidden,'false');await noOverflow();
    if(width===390){await js(`document.querySelector('${card} .recitation-blocks').scrollIntoView({block:'center'});true`); await new Promise(r=>setTimeout(r,120));await shot(`${section}-${i+1}-prompt-390`);}
    let maps=({13:['ester'],14:['aspirin'],15:['cytosine','adenine']})[start+i]||[];
    assert.deepEqual(await js(`Array.from(document.querySelectorAll('${card} [data-structure]'),g=>g.dataset.structure)`),maps);
    for(const name of maps){const sel=card+' [data-structure='+name+']';await wait(`document.querySelector('${sel} img')?.naturalWidth>0`);
     await js(`const fig=document.querySelector('${sel}');fig.scrollIntoView({block:'center',behavior:'instant'});true`);
     await new Promise(r=>setTimeout(r,140));
     const loc=await js(`const f=document.querySelector('${sel}'),img=f.querySelector('img'),r=f.getBoundingClientRect();return {top:r.top,bottom:r.bottom,w:r.width,head:document.querySelector('.header').getBoundingClientRect().bottom,foot:document.querySelector('.site-footer').getBoundingClientRect().top,alt:img.alt};`);
     assert.ok(loc.w>=200&&loc.top>=loc.head&&loc.bottom<=loc.foot&&loc.alt.includes('מפת חיבור'),JSON.stringify(loc));
     if(width===320)await shot('graph-'+name+'-320');
    }

    await js(`document.querySelector('${card} button[aria-expanded]').click();true`);
    await wait(`document.querySelector('${card} .solution')?.textContent.includes('תשובה:')`);
    assert.ok(await js(`document.querySelector('${card} .solution').innerText.length>150`));
    await noOverflow();if(width===390&&i===0){await js(`document.querySelector('${card} .solution p:first-child').scrollIntoView({block:'center'});true`);await new Promise(r=>setTimeout(r,150));await shot(`${section}-${i+1}-solution-390`);}
    await js(`document.querySelector('${card} button[aria-expanded]').click();true`);
    assert.ok(await js(`!document.querySelector('${card} .solution')`));
   }
  }
  console.log('PASS 7 Inorganic 11 index journeys, solution closed/reveal/re-hide at '+width);
 }
 assert.deepEqual(errors,[],'No runtime exceptions on the exercises journey');
 console.log('EXERCISES PASSED: course-home link, 20 sheets, GC2 sheets and links, six existing Inorganic links plus two original exercises with hidden answers and visible diagrams, homework 3 rows and links, no uncovered questions in homework 6, worked and quiz deep links, 320/390/1280 without overflow');
}finally{ws?.close();chrome.kill('SIGTERM');server.close();await rm(profile,{recursive:true,force:true,maxRetries:4,retryDelay:300})}
