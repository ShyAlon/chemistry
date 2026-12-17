import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile,mkdtemp,mkdir,writeFile} from 'node:fs/promises';
import path from 'node:path';
import {tmpdir} from 'node:os';
import {launchChrome} from './launch-chrome.mjs';
const root=path.resolve(import.meta.dirname,'..');
const shots=process.env.KINETICS_SCREENSHOTS;
if(shots)await mkdir(shots,{recursive:true});
const server=createServer(async(req,res)=>{try{const file=path.join(root,process.env.DIST_DIR||'dist-test',decodeURIComponent(req.url.split('?')[0]).replace(/^\/chemistry\//,'')||'index.html');res.setHeader('Content-Type',({'.html':'text/html','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.png':'image/png'})[path.extname(file)]||'application/octet-stream');res.end(await readFile(file));}catch{res.statusCode=404;res.end('nf')}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const origin=`http://127.0.0.1:${server.address().port}`;
let chrome,ws;
try{
 console.log('launch');const launched=await launchChrome(await mkdtemp(path.join(tmpdir(),'gc2-kinetics-')));chrome=launched.chrome;
 const port=new URL(launched.endpoint).port;
 const tabs=await(await fetch(`http://127.0.0.1:${port}/json/list`,{signal:AbortSignal.timeout(10000)})).json();
 ws=new WebSocket(tabs.find(t=>t.type==='page').webSocketDebuggerUrl);
 await new Promise((r,j)=>{ws.addEventListener('open',r,{once:true});ws.addEventListener('error',j,{once:true})});
 let id=0;const pending=new Map();
 ws.addEventListener('message',e=>{let m=JSON.parse(e.data);if(!m.id)return;const job=pending.get(m.id);if(!job)return;clearTimeout(job.timer);pending.delete(m.id);m.error?job.reject(Error(JSON.stringify(m.error))):job.resolve(m.result)});
 const call=(method,params={})=>new Promise((resolve,reject)=>{const n=++id;const timer=setTimeout(()=>{pending.delete(n);reject(Error('CDP timeout: '+method))},15000);pending.set(n,{resolve,reject,timer});ws.send(JSON.stringify({id:n,method,params}))});
 const js=async expression=>{const r=await call('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error(JSON.stringify(r.exceptionDetails));return r.result.value};
 const wait=async expression=>{for(let i=0;i<100;i++){if(await js(expression))return;await new Promise(r=>setTimeout(r,60))}throw Error('Not ready: '+expression)};
 await call('Runtime.enable');await call('Page.enable');
 await call('Page.addScriptToEvaluateOnNewDocument',{source:`delete Navigator.prototype.serviceWorker`});
 await call('Network.enable');await call('Network.setBlockedURLs',{urls:['https://*','http://www.*']});
 console.log('navigate');await call('Page.navigate',{url:origin+'/chemistry/#course/general-chemistry-2/exercises'});
 await wait("!!document.querySelector('#cx-rec5')");
 await js("document.querySelector('#cx-rec5').open=true");
 const links=await js("[...document.querySelectorAll('#cx-rec5 a')].map(a=>a.getAttribute('href'))");
 assert.deepEqual(links,Array.from({length:6},(_,i)=>'#course/general-chemistry-2/E10/worked/'+(21+i)));
 for(const [i,href] of links.entries()){
  await js(`location.hash='course/general-chemistry-2/exercises'`);await wait("!!document.querySelector('#cx-rec5')");
  await js(`document.querySelector('#cx-rec5').open=true;[...document.querySelectorAll('#cx-rec5 a')].find(a=>a.getAttribute('href')===${JSON.stringify(href)}).click()`);
  await wait(`!!document.querySelector('#worked-${21+i}')`);
  const sel='#worked-'+(21+i);const title=await js(`document.querySelector('${sel} h3').textContent`);assert.ok(title.includes('תרגיל '+(i+1)),title);
  await js(`document.querySelector('${sel} button').click()`);await wait(`!!document.querySelector('${sel} .solution')`);
  console.log('link',i+1,'pass');
 }
 for(const width of [320,390,1440]){
  await call('Emulation.setDeviceMetricsOverride',{width,height:1000,deviceScaleFactor:1,mobile:false});
  await js("document.querySelectorAll('.worked').forEach(w=>{if(!w.querySelector('.solution'))w.querySelector('button')?.click()})");
  await js('new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))');
  const report=await js(`(()=>{const rows=[];for(let n=21;n<=26;n++){const w=document.querySelector('#worked-'+n);const sol=w.querySelector('.solution');if(!sol)throw Error('missing solution '+n);const tables=[...w.querySelectorAll('table')].map(t=>({rows:t.rows.length,headers:t.querySelectorAll('thead th[scope=col]').length,rowHeaders:t.querySelectorAll('tbody th[scope=row]').length,label:t.getAttribute('aria-labelledby'),cells:[...t.querySelectorAll('td')].map(c=>c.textContent),scroll:t.parentElement.scrollWidth>t.parentElement.clientWidth+1,keyboard:t.parentElement.tabIndex===0,region:t.parentElement.getAttribute('role')}));rows.push({n,tables,text:w.textContent});}return {page:document.documentElement.scrollWidth<=innerWidth+1,rows}})()`);
  assert.ok(report.page,'page overflow '+width);
  const q3=report.rows[2],q6=report.rows[5];assert.equal(q3.tables[0].rows,9);assert.equal(q3.tables[0].headers,4);assert.equal(q3.tables[0].rowHeaders,8);assert.ok(q3.tables[0].label);assert.equal(q3.tables[0].cells.filter(c=>c==='').length,3);assert.ok(q3.text.includes('0.24'));assert.ok(q3.text.includes('הרחבה'));
  assert.equal(q6.tables[0].rows,5);assert.equal(q6.tables[0].headers,5);assert.ok(q6.text.includes('0.1625'));assert.ok(q6.text.includes('0.0538'));
  for(const r of report.rows)for(const t of r.tables)if(t.scroll){assert.ok(t.keyboard);assert.equal(t.region,'region')}
  assert.ok(report.rows[4].text.includes('נניח'));assert.ok(report.rows[0].text.includes('0.285'));assert.ok(report.rows[3].text.includes('34.8'));
  for(const n of [23,26]){const sel='#worked-'+n+' .theory-table-scroll';const overflow=await js(`(()=>{const e=document.querySelector('${sel}');return e.scrollWidth>e.clientWidth+1})()`);if(overflow){await js(`(()=>{const e=document.querySelector('${sel}');e.scrollLeft=0;e.focus()})()`);await call('Input.dispatchKeyEvent',{type:'keyDown',key:'ArrowLeft',code:'ArrowLeft',windowsVirtualKeyCode:37});await call('Input.dispatchKeyEvent',{type:'keyUp',key:'ArrowLeft',code:'ArrowLeft',windowsVirtualKeyCode:37});await js('new Promise(r=>setTimeout(r,250))');assert.ok(await js(`document.querySelector('${sel}').scrollLeft<0`),'keyboard table scroll '+width+'/'+n);assert.ok(await js(`(()=>{const e=document.querySelector('${sel}');e.scrollLeft=-e.scrollWidth;const cell=e.querySelector('thead th:last-child').getBoundingClientRect(),r=e.getBoundingClientRect();const visible=cell.left>=r.left-1&&cell.right<=r.right+1;e.scrollLeft=0;return visible})()`),'last column reachable '+width+'/'+n);}}
  if(shots)for(const n of [23,26]){const r=await js(`(()=>{const r=document.querySelector('#worked-${n}').getBoundingClientRect();return {x:Math.max(0,r.left+scrollX),y:r.top+scrollY,width:r.width,height:Math.min(r.height,3000),scale:1}})()`);const s=await call('Page.captureScreenshot',{format:'png',captureBeyondViewport:true,clip:r});await writeFile(path.join(shots,`q${n-20}-${width}.png`),Buffer.from(s.data,'base64'));}
  console.log('width',width,'all six prompts/solutions and tables pass');
 }
 console.log('Kinetics focused browser check passed: 6 exact index links; 18 exercise-width cases.');
}finally{ws?.close();chrome?.kill();server.close()}
