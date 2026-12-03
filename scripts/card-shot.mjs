// Local-only screenshot helper: renders one glossary card through the real
// shared Formula component with the real stylesheets (fixture, same pattern as
// scripts/test-browser.mjs), captured by headless Chrome at a phone viewport.
// Never committed (untracked helper).
import {launchChrome} from './launch-chrome.mjs';
import {createServer} from 'node:http';
import {mkdtemp,rm,writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {glossary} from '../src/glossary-data.js';
import {Formula} from '../src/Formula.js';
import {bidiElement} from '../src/bidi-react.js';
import {loadStyles} from './lib/load-styles.mjs';

const root=path.resolve(new URL('..',import.meta.url).pathname);
const [slug,outName]=process.argv.slice(2);
const width=Number(process.env.WIDTH||390),height=Number(process.env.HEIGHT||844);

const entry=(glossary['84101']||[]).find(e=>e.slug===slug);
if(!entry)throw Error('no glossary entry '+slug);

const fixture=renderToStaticMarkup(React.createElement('html',{dir:'rtl',lang:'he'},
 React.createElement('head',null,React.createElement('meta',{charSet:'utf-8'}),React.createElement('meta',{name:'viewport',content:'width=device-width'}),React.createElement('style',null,await loadStyles(root))),
 React.createElement('body',null,
  React.createElement('main',{className:'topic-page ref-page glossary-page'},
   React.createElement('div',{className:'glossary-list'},
    React.createElement('section',{className:'panel ref-topic'},
     React.createElement('h2',null,React.createElement('bdi',{dir:'ltr',className:'ref-id'},entry.topic),' ',entry.topic),
     React.createElement('dl',{className:'glossary-terms'},
      React.createElement('div',{id:'g-'+entry.slug,className:'g-term hl'},
       React.createElement('dt',null,bidiElement('span',{},entry.he),entry.en&&React.createElement('bdi',{dir:'ltr',className:'g-en'},entry.en)),
       React.createElement('dd',null,
        bidiElement('p',{},entry.def),
        entry.eq&&React.createElement(Formula,{expr:entry.eq,symbols:entry.eqSymbols}))))))))));

const server=createServer((req,res)=>{res.setHeader('Content-Type','text/html; charset=utf-8');res.end(fixture)});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const origin=`http://127.0.0.1:${server.address().port}`;
const profile=await mkdtemp(path.join(tmpdir(),'chem-cardshot-'));
const {chrome,endpoint}=await launchChrome(profile);
let ws;
try{
 const port=new URL(endpoint).port;
 const tabs=await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
 ws=new WebSocket(tabs.find(t=>t.type==='page').webSocketDebuggerUrl);
 await new Promise(r=>ws.addEventListener('open',r,{once:true}));
 let id=0;const pending=new Map();
 ws.addEventListener('message',e=>{const m=JSON.parse(e.data);if(m.id){const [resolve,reject]=pending.get(m.id)||[];pending.delete(m.id);m.error?reject?.(Error(JSON.stringify(m.error))):resolve?.(m.result)}});
 const call=(method,params={})=>new Promise((resolve,reject)=>{const n=++id;pending.set(n,[resolve,reject]);ws.send(JSON.stringify({id:n,method,params}))});
 const js=async expression=>{const r=await call('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error(JSON.stringify(r.exceptionDetails));return r.result.value};
 await call('Page.enable');await call('Runtime.enable');
 await call('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:2,mobile:true});
 await call('Page.navigate',{url:origin+'/'});
 for(let i=0;i<100;i++){
  if(await js(`document.readyState==='complete' && !!document.querySelector('#g-${slug} .display-math')`))break;
  await new Promise(r=>setTimeout(r,100));
  if(i===99)throw Error('card did not render');
 }
 await js('document.fonts.ready');
 await js('new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))');
 const clip=await js(`(()=>{const r=document.getElementById('g-${slug}').getBoundingClientRect();const top=Math.max(0,r.top-8);const h=Math.min(r.height+16,innerHeight-top);window.scrollTo(0,Math.max(0,r.top+scrollY-8));return null})()`);
 await new Promise(r=>setTimeout(r,250));
 const rect=await js(`(()=>{const r=document.getElementById('g-${slug}').getBoundingClientRect();return {x:0,y:Math.max(0,r.top),width:innerWidth,height:Math.min(r.height,innerHeight-Math.max(0,r.top))}})()`);
 const r=await call('Page.captureScreenshot',{format:'png',captureBeyondViewport:false,clip:{...rect,scale:2}});
 await writeFile(outName,Buffer.from(r.data,'base64'));
 console.log('wrote',outName);
}finally{
 ws?.close();chrome.kill('SIGKILL');server.close();
 await new Promise(r=>setTimeout(r,800));
 await rm(profile,{recursive:true,force:true,maxRetries:5,retryDelay:200}).catch(()=>{});
}
