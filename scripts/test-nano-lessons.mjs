// Offline rendered acceptance: every Nano lesson, its source links, examples,
// diagrams and tables at phone and desktop widths. Uses Firebase test doubles.
import {launchChrome} from './launch-chrome.mjs';
import {createServer} from 'node:http';
import {readFile,mkdtemp,rm,writeFile,mkdir} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import assert from 'node:assert/strict';
import catalogue from '#catalogue';
const topics=catalogue.courses.find(c=>c.id==='nano').topics;
const root=path.resolve(process.env.DIST_DIR||'dist-test');
const out=process.env.NANO_SCREENSHOTS;
if(out)await mkdir(out,{recursive:true});
const server=createServer(async(req,res)=>{
 try{const file=decodeURIComponent(req.url.split('?')[0]).replace(/^\/chemistry\//,'')||'index.html';
  const body=await readFile(path.join(root,file));
  res.setHeader('Cache-Control','no-store');
  res.setHeader('Content-Type',({'.html':'text/html','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.png':'image/png','.webmanifest':'application/manifest+json'})[path.extname(file)]||'application/octet-stream');res.end(body);
 }catch{res.statusCode=404;res.end('Not found')}
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const origin=`http://127.0.0.1:${server.address().port}`;
const profile=await mkdtemp(path.join(tmpdir(),'nano-lessons-'));
const {chrome,endpoint}=await launchChrome(profile);
let ws,id=0;const pending=new Map(),errors=[];
try{
 const tabs=await(await fetch(`http://127.0.0.1:${new URL(endpoint).port}/json/list`)).json();
 ws=new WebSocket(tabs.find(t=>t.type==='page').webSocketDebuggerUrl);await new Promise(r=>ws.addEventListener('open',r,{once:true}));
 ws.addEventListener('message',e=>{const m=JSON.parse(e.data);if(m.id){const [resolve,reject]=pending.get(m.id)||[];pending.delete(m.id);m.error?reject?.(Error(JSON.stringify(m.error))):resolve?.(m.result)}else if(m.method==='Runtime.exceptionThrown')errors.push(m.params)});
 const call=(method,params={})=>new Promise((resolve,reject)=>{const n=++id;pending.set(n,[resolve,reject]);ws.send(JSON.stringify({id:n,method,params}))});
 const js=async expression=>{const r=await call('Runtime.evaluate',{expression:`(async()=>{${expression}})()`,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error(JSON.stringify(r.exceptionDetails));return r.result.value};
 const wait=async condition=>{for(let i=0;i<200;i++){if(await js('return '+condition))return;await new Promise(r=>setTimeout(r,50))}throw Error('Not ready: '+condition)};
 const shot=async name=>{if(out)await writeFile(path.join(out,name+'.png'),Buffer.from((await call('Page.captureScreenshot',{format:'png'})).data,'base64'))};
 await call('Runtime.enable');await call('Page.enable');
 for(const width of [320,390,1280]){
  await call('Emulation.setDeviceMetricsOverride',{width,height:1000,deviceScaleFactor:1,mobile:width<500});
  for(const topic of topics){
   const where=topic.id+' at '+width;
   await call('Page.navigate',{url:origin+'/chemistry/#course/nano/'+topic.id});
   await wait(`document.querySelector('.app')?.dataset.route==='course/nano/${topic.id}'&&!!document.querySelector('.nano-references')&&!!document.querySelector('.figure-block svg')`);
   await js('await document.fonts.ready; return true');
   const state=await js(`return {
    figures:document.querySelectorAll('.figure-block svg').length,
    links:[...document.querySelectorAll('.nano-references a')].map(a=>({url:a.href,target:a.target,text:a.textContent})),
    pageOverflow:document.documentElement.scrollWidth>innerWidth+1,
    clipped:[...document.querySelectorAll('.figure-block svg')].flatMap(svg=>{const v=svg.viewBox.baseVal;return [...svg.querySelectorAll('text')].filter(t=>{const b=t.getBBox();return b.x<v.x-1||b.y<v.y-1||b.x+b.width>v.x+v.width+1||b.y+b.height>v.y+v.height+1}).map(t=>t.textContent)}),
    tables:[...document.querySelectorAll('.theory-table')].map(t=>({rows:t.tBodies[0].rows.length,headers:t.querySelectorAll('th[scope="row"]').length,caption:!!t.getAttribute('aria-labelledby')}))
   }`);
   assert.equal(state.pageOverflow,false,where+' page overflow');
   assert.deepEqual(state.clipped,[],where+' clipped SVG labels');
   assert.equal(state.figures,topic.content.theory.filter(b=>b.style==='Figure').length,where+' figure coverage');
   assert.ok(state.links.length,where+' references');
   if(topic.id==='N9')assert.ok(state.links.some(l=>l.url==='https://doi.org/10.1021/jacs.6b11021'),where+' Campos source');
   if(topic.id==='N25')assert.ok(state.links.some(l=>l.url==='https://doi.org/10.1038/s41586-025-09773-7'),where+' Lin and JET evidence');
   for(const link of state.links){assert.match(link.url,/^https:\/\//);assert.equal(link.target,'_blank');assert.ok(link.text.length>20)}
   for(const table of state.tables){assert.ok(table.caption);assert.equal(table.rows,table.headers)}
   if(topic.id==='N26'){
    const metrics=await js(`return [...document.querySelectorAll('.theory-table tbody tr')].filter(r=>['קיבול מטען','אנרגיה'].includes(r.cells[0].textContent)).map(r=>{const note=r.querySelector('.theory-table-note');return [note?.textContent,note?.dir]})`);
    assert.deepEqual(metrics,[['Q = ∫I dt','ltr'],['E = ∫V dQ','ltr']],where+' isolated battery integrals');
   }
   if(['N5','N18','N24','N26','N27'].includes(topic.id)){
    await js("document.querySelector('.figure-block').scrollIntoView({block:'center'});return true");await shot(topic.id+'-diagram-'+width);
    if(state.tables.length){await js("document.querySelector('.theory-table-block').scrollIntoView({block:'start'});return true");await shot(topic.id+'-table-'+width)}
   }
   await js("[...document.querySelectorAll('.tabs button')].find(b=>b.textContent.includes('רואים איך פותרים')).click();return true");
   await wait("document.querySelectorAll('.worked').length>0");
   assert.equal(await js("return document.querySelectorAll('.worked').length"),topic.content.worked.length,where+' worked examples');
   await js("document.querySelectorAll('.worked > button.secondary').forEach(b=>b.click());return true");
   await wait(`document.querySelectorAll('.solution').length===${topic.content.worked.length}`);
   assert.ok(await js("return [...document.querySelectorAll('.solution')].every(s=>s.innerText.length>50)"),where+' every solution visible');
   assert.equal(await js('return document.documentElement.scrollWidth>innerWidth+1'),false,where+' solution overflow');
  }
  console.log(`Nano: ${topics.length} lessons, diagrams, references, tables and worked solutions passed at ${width}px`);
 }
 assert.equal(errors.length,0,'runtime exceptions');
}finally{ws?.close();chrome.kill('SIGTERM');server.close();await rm(profile,{recursive:true,force:true,maxRetries:4,retryDelay:300})}
