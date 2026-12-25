import {launchChrome} from './launch-chrome.mjs';
import {createServer} from 'node:http';
import {readFile,mkdir,mkdtemp,rm,writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import assert from 'node:assert/strict';
const root=path.resolve(process.env.DIST_DIR||'dist-test');
const out=process.env.SCREENSHOTS||path.join(tmpdir(),'gc2-hw7-review');await mkdir(out,{recursive:true});
const server=createServer(async(req,res)=>{try{const file=path.join(root,decodeURIComponent(req.url.split('?')[0]).replace(/^\/chemistry\//,'')||'index.html');res.setHeader('Content-Type',({'.html':'text/html; charset=utf-8','.js':'text/javascript','.css':'text/css','.png':'image/png','.pdf':'application/pdf','.svg':'image/svg+xml'})[path.extname(file)]||'application/octet-stream');res.end(await readFile(file));}catch{res.statusCode=404;res.end('Not found')}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin=`http://127.0.0.1:${server.address().port}`;
const profile=await mkdtemp(path.join(tmpdir(),'chem-companion-'));const {chrome,endpoint}=await launchChrome(profile);let ws;
try{
 const tabs=await(await fetch(`http://127.0.0.1:${new URL(endpoint).port}/json/list`)).json();ws=new WebSocket(tabs.find(t=>t.type==='page').webSocketDebuggerUrl);await new Promise(r=>ws.addEventListener('open',r,{once:true}));let id=0;const pending=new Map();const errors=[];
 ws.addEventListener('message',e=>{const m=JSON.parse(e.data);if(m.method==='Fetch.requestPaused'){const p=m.params,ok=p.request.url.startsWith(origin+'/');ws.send(JSON.stringify({id:++id,method:ok?'Fetch.continueRequest':'Fetch.failRequest',params:ok?{requestId:p.requestId}:{requestId:p.requestId,errorReason:'BlockedByClient'}}))}if(m.method==='Runtime.exceptionThrown')errors.push(m.params);if(m.id){const [resolve,reject]=pending.get(m.id)||[];pending.delete(m.id);m.error?reject?.(Error(JSON.stringify(m.error))):resolve?.(m.result)}});
 const call=(method,params={})=>new Promise((resolve,reject)=>{const n=++id;pending.set(n,[resolve,reject]);ws.send(JSON.stringify({id:n,method,params}))});
 const js=async expression=>{const r=await call('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error(JSON.stringify(r.exceptionDetails));return r.result.value};
 const ready=async selector=>{for(let i=0;i<100;i++){if(await js(`document.readyState==='complete'&&!!document.querySelector(${JSON.stringify(selector)})`)){await js('new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))');return}await new Promise(r=>setTimeout(r,50))}console.error('Browser state',await js('({body:document.body.innerText,url:location.href})'),errors);await shot('failure');throw Error('Missing '+selector)};
 const shot=async name=>{const r=await call('Page.captureScreenshot',{format:'png',captureBeyondViewport:false});await writeFile(path.join(out,name+'.png'),Buffer.from(r.data,'base64'))};
 await call('Page.enable');await call('Runtime.enable');await call('Fetch.enable',{patterns:[{urlPattern:'*'}]});await call('Page.addScriptToEvaluateOnNewDocument',{source:`if(navigator.serviceWorker)navigator.serviceWorker.register=()=>Promise.reject(new Error('Workers tested separately'))`});
 await call('Page.bringToFront');

 const expected=[
  [30,'E4','E4-t29',1,1,false], [31,'E4','E4-t30',1,0,true],
  [32,'E6','E6-t21',0,0,false], [33,'E4','E4-t26',0,2,true],
  [34,'E4','E4-t25',1,1,true], [35,'E4','E4-t23',0,0,true],
 ];
 for(const width of [320,390,1280]){
  await call('Emulation.setDeviceMetricsOverride',{width,height:900,deviceScaleFactor:1,mobile:false});
  await call('Page.navigate',{url:origin+'/chemistry/#course/general-chemistry-2/exercises'});
  await ready('#cx-hw7');
  await js("document.querySelector('#cx-hw7').open=true");
  const links=await js("[...document.querySelectorAll('#cx-hw7 .cx-row')].map(r=>[...r.querySelectorAll('a')].map(a=>a.getAttribute('href')))");
  assert.equal(links.length,6);assert.ok(links.every(l=>l.length===2));
  for(const [i,[id,topic,theory,promptTables,solutionTables,hasLegend]] of expected.entries()){
   assert.deepEqual(links[i],[
    '#course/general-chemistry-2/E4/worked/'+id,
    '#course/general-chemistry-2/'+topic+'/theory/'+theory,
   ]);
   const clickLink=async index=>{
    await call('Page.navigate',{url:origin+'/chemistry/#course/general-chemistry-2/exercises'});
    await ready('#cx-hw7');
    await js(`(()=>{const sheet=document.querySelector('#cx-hw7');sheet.open=true;sheet.querySelectorAll('.cx-row')[${i}].querySelectorAll('a')[${index}].click()})()`);
   };
   await clickLink(0);
   const selector='#worked-'+id;
   await ready(selector+':focus');
   assert.equal(await js(`!!document.querySelector('${selector} .solution')`),false);
   assert.equal(await js(`document.querySelectorAll('${selector} table').length`),promptTables);
   await js(`document.querySelector('${selector} button.secondary').click()`);await ready(selector+' .solution svg');
   await js('document.fonts.ready');
   const check=await js(`(()=>{const r=document.querySelector('${selector}');const sol=r.querySelector('.solution');return {svg:sol.querySelectorAll('svg').length,pills:sol.querySelectorAll('.concept-pill').length,tables:sol.querySelectorAll('table').length,bodyWidth:document.documentElement.scrollWidth,answer:sol.innerText.includes('תשובה:')}})()`);
   const clipped=await js(`(()=>{const svg=document.querySelector('${selector} .worked-figure-placement .fig-scroll svg');const v=svg.viewBox.baseVal;return [...svg.querySelectorAll('text')].map(t=>({text:t.textContent,b:t.getBBox()})).filter(({b})=>b.x<v.x-2||b.y<v.y-2||b.x+b.width>v.x+v.width+2||b.y+b.height>v.y+v.height+2).map(t=>t.text)})()`);assert.deepEqual(clipped,[],JSON.stringify({width,id,clipped}));
   assert.ok(check.svg>=1);assert.ok(check.pills>=1,JSON.stringify({width,id,...check}));assert.ok(check.answer);assert.ok(check.bodyWidth<=width+1,JSON.stringify({width,id,...check}));
   assert.equal(check.tables,solutionTables);
   assert.equal(await js(`Array.from(document.querySelectorAll('${selector} table')).every(t=>t.caption&&t.querySelector('thead th[scope=col]')&&t.querySelector('tbody th[scope=row]'))`),true);
   assert.equal(await js(`!!document.querySelector('${selector} .worked-figure-placement .formula-face [aria-describedby]')`),hasLegend);
   if(hasLegend){
    const face=selector+' .worked-figure-placement .formula-face [aria-describedby]';
    await js(`document.querySelector('${face}').focus()`);
    await ready(selector+' .worked-figure-placement .formula-tip.open .formula-explanation');
    if(id===34){
     const bracketedIons=await js(`(()=>{const findSuperscript=(where)=>{
      const box=document.querySelector('${selector} .worked-figure-placement '+where);
      return {fits:box.scrollWidth<=box.clientWidth+1,ions:[...box.querySelectorAll('.math-ion')].map(n=>({text:n.textContent,lines:n.getClientRects().length,wrap:getComputedStyle(n).whiteSpace}))};
     };return [findSuperscript('.formula-face .display-math'),findSuperscript('.formula-pop-eq')]})()`);
     for(const {fits,ions} of bracketedIons){assert.ok(fits,JSON.stringify({width,ions}));assert.deepEqual(ions.map(ion=>ion.text),['[PO₄³⁻]','[HPO₄²⁻]','[H₃O⁺]']);assert.ok(ions.every(ion=>ion.lines===1&&ion.wrap==='nowrap'),JSON.stringify({width,ions}));}
    }
    await js(`document.querySelector('${selector} .worked-figure-placement .formula-pop-close').click()`);
   }
   if(width===390){await js(`document.querySelector('${selector} .worked-figure-placement').scrollIntoView({block:'start',behavior:'instant'})`);await shot('hw7-'+id+'-'+width)}
   await clickLink(1);
   await ready('#topic-theory-solution-'+theory+':focus');
  }
  // Homework 6 has plain ion equations as well as an existing contextual one.
  await call('Page.navigate',{url:origin+'/chemistry/#course/general-chemistry-2/E4/worked/29'});
  await ready('#worked-29:focus');
  await js("document.querySelector('#worked-29 button.secondary').click()");
  const old='#worked-29 .worked-figure-placement .formula-face [aria-describedby]';
  await ready(old);
  await js(`document.querySelector('${old}').focus()`);
  await ready('#worked-29 .worked-figure-placement .formula-tip.open .formula-explanation');
  const olderIons=await js(`['#worked-29 .recitation-blocks .display-math .math-ion','#worked-29 .worked-figure-placement .formula-face .math-ion','#worked-29 .worked-figure-placement .formula-pop-eq .math-ion'].map(selector=>[...document.querySelectorAll(selector)].map(ion=>({text:ion.textContent,lines:ion.getClientRects().length,wrap:getComputedStyle(ion).whiteSpace})))`);
  assert.deepEqual(olderIons.map(group=>group.map(ion=>ion.text)),[['[H₃O⁺]','[OH⁻]'],['[H₃O⁺]'],['[H₃O⁺]']]);
  assert.ok(olderIons.flat().every(ion=>ion.lines===1&&ion.wrap==='nowrap'),JSON.stringify({width,olderIons}));
  console.log('PASS HW7 all 6 question links, hidden/revealed answers, tables, figures, concepts, legends, focused method links and existing HW6 ion formulas; width',width);
 }
 assert.deepEqual(errors,[]);
}finally{ws?.close();server.close();await new Promise(resolve=>{if(chrome.exitCode!==null)return resolve();chrome.once('exit',resolve);chrome.kill('SIGKILL')});await rm(profile,{recursive:true,force:true,maxRetries:10,retryDelay:100})}
