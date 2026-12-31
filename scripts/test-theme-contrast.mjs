// Every route, every theme, every width: does each piece of text stay legible on the
// surface it is actually painted on? Report-only for now (--report): it prints the
// failures and compares them with config/theme-contrast-baseline.json. Pass --enforce
// to fail the build when a theme gets worse than the recorded baseline.
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {mkdir,mkdtemp,readFile,rm,writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {extname,join,resolve} from 'node:path';
import {launchChrome} from './launch-chrome.mjs';

const arg=(n,d)=>{const i=process.argv.indexOf('--'+n);return i>0?process.argv[i+1]:d};
const enforce=process.argv.includes('--enforce');
const root=resolve(process.env.DIST_DIR||'dist-test');
const manifest=JSON.parse(await readFile('config/theme-contrast-routes.json','utf8'));
const baseline=JSON.parse(await readFile('config/theme-contrast-baseline.json','utf8'));
const out=arg('screenshots','');
if(out)await mkdir(out,{recursive:true});

const MEASURE=String.raw`(()=>{
 const P=c=>{const m=/rgba?\(([^)]+)\)/.exec(c||'');if(!m)return null;const p=m[1].split(/[,\s\/]+/).filter(Boolean).map(Number);return {r:p[0],g:p[1],b:p[2],a:p.length>3?p[3]:1}};
 const L=c=>{const f=v=>{v/=255;return v<=.04045?v/12.92:Math.pow((v+.055)/1.055,2.4)};return .2126*f(c.r)+.7152*f(c.g)+.0722*f(c.b)};
 const R=(a,b)=>{const x=L(a),y=L(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05)};
 const O=(t,b)=>({r:t.r*t.a+b.r*(1-t.a),g:t.g*t.a+b.g*(1-t.a),b:t.b*t.a+b.b*(1-t.a),a:1});
 const paper=el=>{const s=[];let n=el;while(n&&n.nodeType===1){const bg=P(getComputedStyle(n).backgroundColor);if(bg&&bg.a>0)s.push(bg);n=n.parentElement}let c={r:255,g:255,b:255,a:1};for(let i=s.length-1;i>=0;i--)c=O(s[i],c);return c};
 const sel=el=>{const p=[];let n=el,d=0;while(n&&n.nodeType===1&&d<3){let s=n.tagName.toLowerCase();const c=[...n.classList].slice(0,2).join('.');if(c)s+='.'+c;p.unshift(s);n=n.parentElement;d++}return p.join('>')};
 const fails=[];
 for(const el of document.querySelectorAll('body *')){
  if(el.closest('svg'))continue;
  const cs=getComputedStyle(el);
  if(cs.visibility==='hidden'||cs.display==='none'||parseFloat(cs.opacity)===0)continue;
  if(!el.getClientRects().length)continue;
  if(![...el.childNodes].some(n=>n.nodeType===3&&n.textContent.trim()))continue;
  const c=P(cs.color);if(!c)continue;
  const p=paper(el),ink=c.a<1?O(c,p):c,ratio=R(ink,p);
  const fs=parseFloat(cs.fontSize)||16,fw=parseInt(cs.fontWeight)||400;
  const need=fs>=24||(fs>=18.66&&fw>=700)?3:4.5;
  if(ratio+0.01<need)fails.push({sel:sel(el),text:el.textContent.trim().replace(/\s+/g,' ').slice(0,50),ink:'rgb('+[ink.r,ink.g,ink.b].map(Math.round)+')',paper:'rgb('+[p.r,p.g,p.b].map(Math.round)+')',ratio:+ratio.toFixed(2)});
 }
 const svg=[...document.querySelectorAll('svg text')].filter(t=>{const c=P(getComputedStyle(t).fill);if(!c)return false;const p=paper(t);return R(c.a<1?O(c,p):c,p)<4.5}).length;
 return JSON.stringify({fails,svg});
})()`;

const types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.png':'image/png','.webmanifest':'application/manifest+json','.json':'application/json','.woff2':'font/woff2'};
const server=createServer(async(req,res)=>{
 try{
  const url=new URL(req.url,'http://localhost');
  if(!url.pathname.startsWith('/chemistry/'))throw Error('outside app base');
  const file=resolve(root,decodeURIComponent(url.pathname.slice(11))||'index.html');
  if(!file.startsWith(root+'/'))throw Error('outside app base');
  const data=await readFile(file);
  res.setHeader('Content-Type',types[extname(file)]||'application/octet-stream');res.end(data);
 }catch{res.statusCode=404;res.end('Not found')}
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const origin=`http://127.0.0.1:${server.address().port}`;
const profile=await mkdtemp(join(tmpdir(),'chem-contrast-'));
let chrome,ws;
const results=[];
let errors=[];
try{
 const launched=await launchChrome(profile,{loopbackOnly:true});chrome=launched.chrome;
 const tabs=await(await fetch(`http://127.0.0.1:${new URL(launched.endpoint).port}/json/list`)).json();
 ws=new WebSocket(tabs.find(t=>t.type==='page').webSocketDebuggerUrl);
 await new Promise(r=>ws.addEventListener('open',r,{once:true}));
 let id=0;const pending=new Map();
 ws.addEventListener('message',e=>{const m=JSON.parse(e.data);if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails?.text||'exception');if(m.id){const [r,j]=pending.get(m.id)||[];pending.delete(m.id);m.error?j?.(Error(JSON.stringify(m.error))):r?.(m.result)}});
 const call=(method,params={})=>new Promise((r,j)=>{const n=++id;pending.set(n,[r,j]);ws.send(JSON.stringify({id:n,method,params}))});
 const js=async expression=>{const r=await call('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error(JSON.stringify(r.exceptionDetails).slice(0,300));return r.result.value};
 const until=async(expression,tries=200)=>{for(let i=0;i<tries;i++){if(await js('!!('+expression+')'))return true;await new Promise(r=>setTimeout(r,40))}return false};
 const size=(width,height)=>call('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:width<500});
 await call('Page.enable');await call('Runtime.enable');
 await call('Page.addScriptToEvaluateOnNewDocument',{source:`if(navigator.serviceWorker)navigator.serviceWorker.register=()=>Promise.reject(Error('no service worker in the contrast check'))`});
 await size(1280,930);await call('Page.navigate',{url:origin+'/chemistry/'});
 await until("typeof window.__setStubUser==='function'&&!!document.querySelector('.course-picker-grid')");
 for(const theme of manifest.themes){
  await js(`document.querySelector('.avatar-trigger').click()`);await until(`!!document.querySelector('.theme-setting select')`);
  await js(`{const s=document.querySelector('.theme-setting select');s.value=${JSON.stringify(theme)};s.dispatchEvent(new Event('change',{bubbles:true}))}`);
  await until(`document.documentElement.dataset.theme===${JSON.stringify(theme)}`);
  await js(`document.querySelector('.avatar-trigger').click()`);
  for(const width of manifest.widths){
   await size(width,width<500?900:930);
   for(const [name,route,openSelector,waitSelector] of manifest.routes){
    await js(`location.hash=${JSON.stringify(route)};scrollTo(0,0)`);
    await until(`document.querySelector('.app')?.dataset.route===${JSON.stringify(route)}`);
    await until(`![...document.querySelectorAll('main')].some(el=>el.getAttribute('role')==='status')`);
    if(openSelector){
     for(const one of openSelector.split(',')){
      await js(`document.querySelector(${JSON.stringify(one)})?.click()`);
      await new Promise(r=>setTimeout(r,180));
     }
     if(waitSelector&&!await until(`!!document.querySelector(${JSON.stringify(waitSelector)})`,80))throw Error('state did not open: '+waitSelector);
    }
    await new Promise(r=>setTimeout(r,180));
    const m=JSON.parse(await js(MEASURE));
    results.push({theme,width,name,fails:m.fails.length,svg:m.svg,worst:m.fails.reduce((a,f)=>Math.min(a,f.ratio),99),sample:m.fails.slice(0,3)});
    if(openSelector)await js(`document.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true}));document.querySelector('.save-log-backdrop')?.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}))`);
    if(out)await writeFile(join(out,`${theme}-${width}-${name}.json`),JSON.stringify(m.fails,null,1));
   }
  }
 }
}finally{ws?.close();chrome?.kill('SIGTERM');server.close();await rm(profile,{recursive:true,force:true,maxRetries:4,retryDelay:200}).catch(()=>{})}

const rows=[];
for(const theme of manifest.themes)for(const width of manifest.widths){
 const set=results.filter(r=>r.theme===theme&&r.width===width);
 const total=set.reduce((n,r)=>n+r.fails,0),svg=set.reduce((n,r)=>n+r.svg,0);
 const routes=set.filter(r=>r.fails>0).length;
 const base=baseline.counts?.[theme]?.[String(width)];
 rows.push({theme,width,total,svg,routes,base,worst:set.reduce((a,r)=>Math.min(a,r.worst),99)});
}
for(const r of rows)console.log(`${r.theme.padEnd(11)} ${String(r.width).padStart(4)}  failures ${String(r.total).padStart(4)}  svg ${String(r.svg).padStart(2)}  routes ${String(r.routes).padStart(2)}  worst ${r.worst===99?'-':r.worst}  baseline ${r.base??'-'}`);
const worse=rows.filter(r=>r.base!=null&&r.total>r.base);
const totalAll=rows.reduce((n,r)=>n+r.total,0),baseAll=rows.reduce((n,r)=>n+(r.base||0),0);
console.log(`\n${totalAll} contrast failures across ${manifest.routes.length} routes x ${manifest.themes.length} themes x ${manifest.widths.length} widths (baseline ${baseAll}).`);
if(errors.length)console.log(`Page errors: ${errors.length}`);
if(!enforce){
 console.log('Report only. Record the numbers in config/theme-contrast-baseline.json; --enforce makes them a build gate.');
 process.exit(0);
}
assert.deepEqual(worse.map(r=>`${r.theme}@${r.width}: ${r.total} > ${r.base}`),[],'no theme may get worse than the recorded baseline');
console.log('PASS no theme is worse than the recorded baseline.');
