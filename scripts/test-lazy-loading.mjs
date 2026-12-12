import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile,mkdtemp,rm} from 'node:fs/promises';
import path from 'node:path';
import {tmpdir} from 'node:os';
import {launchChrome} from './launch-chrome.mjs';

const root=path.resolve(process.env.DIST_DIR||'dist-test');
const requests=[],errors=[];
const server=createServer(async(req,res)=>{
 try{
  const rel=decodeURIComponent(req.url.split('?')[0]).replace(/^\/chemistry\//,'')||'index.html';
  const file=path.resolve(root,rel);
  if(!file.startsWith(root+path.sep))throw Error('Invalid path');
  const body=await readFile(file);
  requests.push(rel);
  res.setHeader('Content-Type',({'.html':'text/html','.js':'text/javascript','.css':'text/css','.webmanifest':'application/manifest+json','.svg':'image/svg+xml','.png':'image/png'})[path.extname(file)]||'application/octet-stream');
  res.end(body);
 }catch{res.statusCode=404;res.end('Not found')}
});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const origin=`http://127.0.0.1:${server.address().port}`;
const profile=await mkdtemp(path.join(tmpdir(),'chem-loading-'));
let chrome,ws;
try{
 const launched=await launchChrome(profile);chrome=launched.chrome;
 const tabs=await(await fetch(`http://127.0.0.1:${new URL(launched.endpoint).port}/json/list`)).json();
 ws=new WebSocket(tabs.find(tab=>tab.type==='page').webSocketDebuggerUrl);
 await new Promise(resolve=>ws.addEventListener('open',resolve,{once:true}));
 let sequence=0;const pending=new Map();
 ws.addEventListener('message',event=>{
  const msg=JSON.parse(event.data);
  if(msg.method==='Runtime.exceptionThrown')errors.push(msg.params.exceptionDetails.text);
  if(!msg.id)return;
  const job=pending.get(msg.id);pending.delete(msg.id);
  if(msg.error)job.reject(Error(JSON.stringify(msg.error)));else job.resolve(msg.result);
 });
 const call=(method,params={})=>new Promise((resolve,reject)=>{const id=++sequence;pending.set(id,{resolve,reject});ws.send(JSON.stringify({id,method,params}))});
 const js=async expression=>{
  const result=await call('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});
  if(result.exceptionDetails)throw Error(JSON.stringify(result.exceptionDetails));
  return result.result.value;
 };
 const wait=async condition=>{
  for(let i=0;i<200;i++){
   if(await js(condition))return;
   await new Promise(resolve=>setTimeout(resolve,50));
  }
  throw Error('Timed out: '+condition+'; '+await js('document.body.innerText.slice(0,400)'));
 };
 const route=async(hash,condition)=>{await js(`location.hash=${JSON.stringify(hash)}`);await wait(condition)};
 await call('Runtime.enable');await call('Network.enable');await call('Page.enable');
 // Service-worker precaching downloads all assets independently of page
 // execution. The dedicated PWA suite covers that; isolate page requests here.
 await call('Page.addScriptToEvaluateOnNewDocument',{source:'delete Navigator.prototype.serviceWorker'});
 await call('Page.navigate',{url:origin+'/chemistry/'});
 await wait("!!document.querySelector('.course-picker')");
 assert.ok(!requests.some(file=>/assets\/(?:P\d|G\d|N\d|E\d|SS\d|TopicFigure-|ToolsApp-|Planner-|search-|firebase-ai-)/.test(file)),'home does not request lesson, figure, feature, search or AI chunks');
 await route('/course/84102/P14',"!!document.querySelector('.theory .fig-scroll svg')");
 assert.ok(requests.some(file=>/assets\/P14-/.test(file)),'topic data loads on navigation');
 assert.ok(requests.some(file=>/assets\/TopicFigure-/.test(file)),'figures load on demand');
 await js("[...document.querySelectorAll('.el-pill-formula')].find(el=>el.textContent==='NaCl').click()");
 await wait("!!document.querySelector('.ionic-notation')");
 assert.equal(await js("document.querySelector('.ionic-notation').querySelectorAll('.lewis-bracket').length"),2);
 assert.equal(await js("document.querySelector('.ionic-notation').querySelectorAll('circle').length"),8);
 await js("document.querySelector('.el-card-close').click()");
 await route('/tools/lewis/H2O',"!!document.querySelector('.tools-page .lewis-svg')");
 await route('/planner',"!!document.querySelector('.planner')");
 await route('',"!!document.querySelector('.course-picker')");
 const topicsBeforeSearch=requests.filter(file=>/assets\/(?:P\d|G\d|N\d|E\d|SS\d)/.test(file)).length;
 await js("document.querySelector('.search-trigger').click()");
 await wait("!!document.querySelector('.search-input-wrap input')&&!document.querySelector('.search-panel [role=status]')");
 await js("(()=>{const input=document.querySelector('.search-input-wrap input');Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(input,'H2O');input.dispatchEvent(new Event('input',{bubbles:true}));})()");
 await wait("document.querySelectorAll('.search-result').length>0");
 assert.ok(requests.some(file=>/assets\/search-/.test(file)),'search downloads its generated index when opened');
 assert.equal(requests.filter(file=>/assets\/(?:P\d|G\d|N\d|E\d|SS\d)/.test(file)).length,topicsBeforeSearch,'search does not fetch lesson bodies');
 assert.equal(await js('window.__stubAiInitializations||0'),0,'search and lessons do not initialize AI');
 await js("document.querySelector('.search-close').click()");
 // A failed chunk leaves navigation available and a different route recovers.
 await call('Network.setBlockedURLs',{urls:['*MockExam-*.js']});
 await route('/course/84101/mock-exam',"!!document.querySelector('main[role=alert]')");
 await route('',"!!document.querySelector('.course-picker')");
 assert.ok(await js("!!document.querySelector('.header')&&!!document.querySelector('.site-footer')"));
 // The one deliberately rejected chunk is reported by React's boundary.
 assert.ok(errors.length<=1,'unexpected runtime exceptions: '+errors.join(', '));
 console.log('Lazy loading: home, topic, ionic tooltip, tools, planner, search, AI deferral and chunk failure recovery passed.');
}finally{
 ws?.close();
 if(chrome){chrome.kill('SIGKILL');await new Promise(resolve=>chrome.once('exit',resolve))}
 await new Promise(resolve=>server.close(resolve));
 await rm(profile,{recursive:true,force:true});
}
