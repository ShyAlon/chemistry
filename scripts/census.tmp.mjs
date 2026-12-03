// Browser census: for every topic page, every rendered pill container's pill text
// sequence must equal the source string's isotope matches, in order.
// Real Chromium, local build only: no external network.
import {launchChrome} from './launch-chrome.mjs';
import {createServer} from 'node:http';
import {readFile,mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import fs from 'node:fs';
import {splitIsotopes} from '../src/element-pills.js';
import {normalizeSuperscripts} from '../src/superscripts.js';

const root=path.resolve(new URL('..',import.meta.url).pathname);
const shown=t=>normalizeSuperscripts(t).replace(/\^\{([^}]*)\}/g,'$1');
const BIDI=/[‎-‏‪-‮⁦-⁩]/g;
const norm=s=>s.replace(BIDI,'').replace(/\s+/g,' ').trim();

const topicFiles=[];
const walkDir=d=>{for(const f of fs.readdirSync(d,{withFileTypes:true})){const p=d+'/'+f.name;if(f.isDirectory())walkDir(p);else if(f.name.endsWith('.json'))topicFiles.push(p)}};
walkDir(path.join(root,'src/content'));
const expected={}; // 'course/Topic' -> Map(skeleton -> sequences[])
for(const file of topicFiles){
 const rel=path.relative(path.join(root,'src/content'),file);
 const m=rel.match(/^([^/]+)\/topics\/([^/]+)\.json$/);if(!m)continue;
 const key=m[1]+'/'+m[2];
 const map=new Map();
 const data=JSON.parse(fs.readFileSync(file,'utf8'));
 const walk=v=>{if(typeof v==='string'){
   const sh=shown(v);
   const parts=splitIsotopes(sh).filter(p=>p.iso);
   if(!parts.length)return;
   let skel=sh;for(const p of parts)skel=skel.replace(p.text,'');
   skel=norm(skel);
   if(!map.has(skel))map.set(skel,[]);
   map.get(skel).push(parts.map(p=>p.text));
  }else if(Array.isArray(v))v.forEach(walk);
  else if(v&&typeof v==='object')Object.values(v).forEach(walk);};
 walk(data);
 if(map.size)expected[key]=map;
}

const server=createServer(async(req,res)=>{
 try{const file=path.join(root,process.env.DIST_DIR||'dist',decodeURIComponent(req.url.split('?')[0]).replace(/^\/chemistry\//,'')||'index.html');
 res.setHeader('Content-Type',({'.html':'text/html','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.png':'image/png'})[path.extname(file)]||'application/octet-stream');res.end(await readFile(file));
 }catch{res.statusCode=404;res.end('Not found')}
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const origin=`http://127.0.0.1:${server.address().port}`;
const profile=await mkdtemp(path.join(tmpdir(),'chem-census-'));
const {chrome,endpoint}=await launchChrome(profile);
let ws;
try{
 const port=new URL(endpoint).port;
 const tabs=await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
 ws=new WebSocket(tabs.find(t=>t.type==='page').webSocketDebuggerUrl);
 await new Promise(r=>ws.addEventListener('open',r,{once:true}));
 let id=0;const pending=new Map();
 ws.addEventListener('message',e=>{const m=JSON.parse(e.data);if(m.method==='Fetch.requestPaused'){const p=m.params;ws.send(JSON.stringify({id:++id,method:p.request.url.startsWith(origin+'/')?'Fetch.continueRequest':'Fetch.failRequest',params:p.request.url.startsWith(origin+'/')?{requestId:p.requestId}:{requestId:p.requestId,errorReason:'BlockedByClient'}}));}if(m.id){const [resolve,reject]=pending.get(m.id)||[];pending.delete(m.id);m.error?reject?.(Error(JSON.stringify(m.error))):resolve?.(m.result)}});
 const call=(method,params={})=>new Promise((resolve,reject)=>{const n=++id;pending.set(n,[resolve,reject]);ws.send(JSON.stringify({id:n,method,params}))});
 const js=async expression=>{const r=await call('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error(JSON.stringify(r.exceptionDetails));return r.result.value};
 await call('Fetch.enable',{patterns:[{urlPattern:'*'}]});
 await call('Network.enable');await call('Runtime.enable');await call('Page.enable');
 await call('Page.addScriptToEvaluateOnNewDocument',{source:`navigator.serviceWorker.register=()=>Promise.reject(new Error('no sw'))`});
 await call('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true});

 const summary={};
 for(const key of Object.keys(expected)){
  const [cid,tid]=key.split('/');
  await call('Page.navigate',{url:origin+'/chemistry/index.html#course/'+cid+'/'+tid});
  await new Promise(r=>setTimeout(r,1500));
  const got=await js(`(()=>{
   const norm=s=>s.replace(/[‎-‏‪-‮⁦-⁩]/g,'').replace(/\\s+/g,' ').trim();
   const pills=[...document.querySelectorAll('.el-pill')];
   const containers=new Set();
   for(const p of pills)containers.add(p.closest('p,li,h1,h2,h3,h4,h5,h6,td,th,button,summary,figcaption')||p.parentElement);
   const out=[];
   for(const c of containers){
    const seq=[...c.querySelectorAll('.el-pill')].map(x=>x.textContent);
    let skel=c.textContent||'';
    for(const t of seq)skel=skel.replace(t,'');
    out.push({skel:norm(skel),seq});
   }
   return out;
  })()`);
  const map=expected[key];
  let ok=0;const mismatch=[],unmatched=[];
  for(const c of got){
   const exp=map.get(c.skel);
   if(!exp){unmatched.push(c);continue}
   if(exp.some(e=>JSON.stringify(e)===JSON.stringify(c.seq)))ok++;
   else mismatch.push(c);
  }
  const unused=[...map.keys()].filter(k=>!got.some(c=>c.skel===k));
  summary[key]={rendered:got.length,ok,mismatch,unmatched,notRendered:unused.length};
 }
 console.log(JSON.stringify(summary,null,1));
}finally{ws?.close();chrome.kill('SIGTERM');server.close();await rm(profile,{recursive:true,force:true,maxRetries:4,retryDelay:300})}
