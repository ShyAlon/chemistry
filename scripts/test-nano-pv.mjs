import {launchChrome} from './launch-chrome.mjs';
import {createServer} from 'node:http';
import {readFile,mkdtemp,rm,writeFile,mkdir} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import assert from 'node:assert/strict';
const root=path.resolve(process.env.DIST_DIR||'dist'),out=process.env.PV_SCREENSHOTS;
if(out)await mkdir(out,{recursive:true});
const server=createServer(async(req,res)=>{
 try{
  let file=decodeURIComponent(req.url.split('?')[0]).replace(/^\/chemistry\//,'')||'index.html';
  const body=await readFile(path.join(root,file));
  res.setHeader('Cache-Control','no-store');
  res.setHeader('Content-Type',({'.html':'text/html','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.png':'image/png','.webmanifest':'application/manifest+json'})[path.extname(file)]||'application/octet-stream');res.end(body);
 }catch{res.statusCode=404;res.end('Not found')}
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin=`http://127.0.0.1:${server.address().port}`;
const profile=await mkdtemp(path.join(tmpdir(),'chem-pwa-'));
const {chrome,endpoint}=await launchChrome(profile);
let ws,id=0;const pending=new Map();
const predictions={
 N14:{figure:0,controls:['לפני הגילוי','חשיפת המסלולים'],initial:'האור פוגע בתא, והעומס מחובר למעגל.',absent:/החזרה, מעבר וחום|כאור מוחזר|עובר דרך התא|אור שעובר בלי להיבלע/,answers:[[/כאור מוחזר/,/חלק מהאנרגיה מגיע לעומס/]]},
 N15:{figure:0,controls:['לפני הגילוי','0.9 eV','1.5 eV'],initial:'אלקטרון בפס הערכיות; פס ההולכה מעליו.',absent:/פוטון חלש|פוטון מתאים|אין מספיק אנרגיה|לא מספיק למעבר|עובר את סף האנרגיה|משאיר חור/,answers:[[/לא מספיק למעבר/,/האלקטרון נשאר בפס הערכיות/],[/עובר את סף האנרגיה/,/משאיר חור בפס הערכיות/]]},
 N16:{figure:1,controls:['לפני המגע','אחרי המגע','תחת אור'],initial:'שני אזורי סיליקון לפני המגע.',absent:/האלקטרון נע לצד|דוחף את האלקטרון|האלקטרון נע לכיוון|החור לכיוון/,answers:[[/חזו לאיזה צד/,/שדה שמצביע/],[/דוחף את האלקטרון/,/האלקטרון נע לצד n והחור לצד p/]]},
 N18:{figure:0,figures:1,controls:['לפני הגילוי','בדיקת התחזית'],initial:'שתי דגימות שמקבלות אותה הארה; איננו מציגים את הזרם',absent:/חומר א׳ נותן יותר זרם|המטען מגיע למגע\.|לפני המגע\./,answers:[[/חומר א׳ נותן יותר זרם/,/בחומר ב חלק מהמטענים מתאחים לפני המגע/]]},
 N19:{figure:0,figures:2,controls:['לפני הגילוי','בדיקת התחזית'],initial:'שתי פרוסות באותו רוחב ובעוביים שונים; אין כאן תשובה לגבי האור',absent:/פרוסה דקה צורכת פחות|חלק גדול יותר ממנו יכול לצאת|בפרוסה הדקה מסלול מעבר קצר יותר/,answers:[[/פרוסה דקה צורכת פחות/,/בפרוסה הדקה מסלול מעבר קצר יותר/]]},
 N20:{figure:0,figures:1,controls:['לפני הגילוי','בדיקת התחזית'],initial:'אור מגיע לשכבה א, תחתיה החומר הבולע ואז שכבה ב',absent:/שכבה א׳ יכולה להיות מגע מוליך שקוף|אור עובר דרך המגע הקדמי/,answers:[[/שכבה א׳ יכולה להיות מגע מוליך שקוף/,/אור עובר דרך המגע הקדמי/]]},
 N17:{figure:0,controls:['לפני הגילוי','קצר','נקודה בעקומה','מעגל פתוח'],initial:'עקומת זרם–מתח של תא מואר ללא נקודה מסומנת.',absent:/מתח אפס|המתח אפס|זרם אפס|הזרם אפס|ההספק אפס|נקודת ההספק המרבי/,answers:[[/מתח אפס/,/בקצר המתח וההספק אפס/],[/המלבן הגדול ביותר/,/מלבן המתח כפול הזרם הגדול ביותר/],[/גם כאן ההספק אפס/,/במעגל פתוח הזרם וההספק אפס/]]},
};
try{
 const tabs=await(await fetch(`http://127.0.0.1:${new URL(endpoint).port}/json/list`)).json();
 ws=new WebSocket(tabs.find(t=>t.type==='page').webSocketDebuggerUrl);await new Promise(r=>ws.addEventListener('open',r,{once:true}));
 ws.addEventListener('message',e=>{const m=JSON.parse(e.data);if(m.id){const [resolve,reject]=pending.get(m.id)||[];pending.delete(m.id);m.error?reject?.(Error(JSON.stringify(m.error))):resolve?.(m.result)}});
 const call=(method,params={})=>new Promise((resolve,reject)=>{const n=++id;pending.set(n,[resolve,reject]);ws.send(JSON.stringify({id:n,method,params}))});
 const js=async expression=>{if(!expression.includes(';'))expression='return ('+expression+')';const r=await call('Runtime.evaluate',{expression:'(async()=>{'+expression+'})()',returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error(JSON.stringify(r.exceptionDetails));return r.result.value};
 const wait=async condition=>{for(let i=0;i<200;i++){if(await js(condition))return;await new Promise(r=>setTimeout(r,50))}throw Error('Not ready: '+condition+' '+await js('JSON.stringify({url:location.href,text:document.body.innerText.slice(0,1000),cells:document.querySelectorAll(".pt-cell").length})'))};
 const navigate=async hash=>{await call('Page.navigate',{url:origin+'/chemistry/'+hash});await wait(`document.readyState==='complete'&&!!document.querySelector('.header')&&document.querySelector('.app')?.dataset.route===decodeURIComponent(location.hash.slice(1))&&[...document.querySelectorAll('main')].some(el=>el.offsetParent!==null&&el.getAttribute('role')!=='status')`)};
 const shot=async name=>{if(out)await writeFile(path.join(out,name+'.png'),Buffer.from((await call('Page.captureScreenshot',{format:'png'})).data,'base64'))};
 await call('Accessibility.enable');await call('Network.enable');await call('Runtime.enable');await call('Page.enable');
 const errors=[];ws.addEventListener('message',e=>{const m=JSON.parse(e.data);if(m.method==='Runtime.exceptionThrown')errors.push(m.params)});
 for(const width of [320,390]){
  await call('Emulation.setDeviceMetricsOverride',{width,height:900,deviceScaleFactor:1,mobile:true});
  for(const id of ['N14','N15','N16','N17','N18','N19','N20']){
   const spec=predictions[id],figureCount=spec.figures||2;
   await navigate('#course/nano/'+id); await wait(`!!document.querySelector('.theory .figure-block')&&document.querySelectorAll('.figure-block svg').length===${figureCount}`);
   await js(`document.fonts.ready.then(()=>true)`);
   const check=async()=>{const box=await js(`return (()=>{const bad=[];for(const svg of document.querySelectorAll('.figure-block svg')){const v=svg.viewBox.baseVal;for(const t of svg.querySelectorAll('text')){const b=t.getBBox();if(b.x<-1||b.y<-1||b.x+b.width>v.width+1||b.y+b.height>v.height+1)bad.push(t.textContent)}}return {bad,scroll:document.documentElement.scrollWidth,width:innerWidth}})()`);assert.deepEqual(box.bad,[]);assert.ok(box.scroll<=box.width+1,JSON.stringify(box));};
   const fig=`document.querySelectorAll('.figure-block')[${spec.figure}]`;
   const axImageNames=async()=> (await call('Accessibility.getFullAXTree')).nodes.filter(n=>!n.ignored&&n.role?.value==='image').map(n=>n.name?.value);
   const toStep=async(n,j)=>{const b=`document.querySelectorAll('.figure-block')[${n}].querySelectorAll('[aria-pressed]')[${j}]`;await js(`${b}.click();true`);await wait(`${b}.getAttribute('aria-pressed')==='true'`);await check();};
   const status=`${fig}.querySelector('.pv-step-result')`;
   const neutral=async()=>{
    // Check user-facing text plus the browser's computed accessible image name.
    // Expanded prose teaches the answers explicitly; the initial figure itself
    // must still withhold its prediction result until the learner reveals it.
    const surface=await js(`${fig}.innerText`);
    assert.doesNotMatch(surface,spec.absent,`${id} ${width}: prediction text`);
    assert.equal(await js(`${status}.textContent`),'');
    assert.equal(await js(`${status}.getAttribute('role')`),'status');
    assert.equal(await js(`${fig}.querySelector('svg').getAttribute('aria-label')`),spec.initial);
    const ax=(await call('Accessibility.getFullAXTree')).nodes.filter(n=>!n.ignored);
    const names=ax.filter(n=>n.role?.value==='image').map(n=>n.name?.value);assert.ok(names.includes(spec.initial));
    const buttons=ax.filter(n=>n.role?.value==='button').map(n=>n.name?.value);
    for(const control of spec.controls)assert.ok(buttons.some(b=>b?.replace(/[\u2066-\u2069]/g,'').trim()===control),`${id}: expected accessible control ${control}`);
    assert.doesNotMatch(names.join(' '),spec.absent);
    if(id==='N17')assert.equal(await js(`${fig}.querySelectorAll('svg circle').length`),0,'no result marker on initial curve');
   };
   assert.deepEqual(await js(`Array.from(${fig}.querySelectorAll('[aria-pressed]'),b=>b.innerText.trim())`),spec.controls);
   assert.equal(await js(`${fig}.querySelectorAll('[aria-pressed]')[0].getAttribute('aria-pressed')`),'true');
   for(let n=0;n<figureCount;n++){
    await js(`document.querySelectorAll('.figure-block')[${n}].scrollIntoView({block:'center',behavior:'instant'});true`);
    await check();
    if(n===spec.figure){await neutral();await shot(id+'-predict-'+width);}
    const k=await js(`document.querySelectorAll('.figure-block')[${n}].querySelectorAll('[aria-pressed]').length`);
    for(let j=1;j<k;j++){
     await toStep(n,j);
     assert.equal(n,spec.figure);
     const [result,accessible]=spec.answers[j-1];
     assert.match(await js(`${status}.innerText`),result);
     assert.match((await axImageNames()).join(' '),accessible);
     if(id==='N16'&&j===1)assert.doesNotMatch(await js(`${fig}.innerText`),spec.absent,'field step still withholds charge directions');
     await shot(id+'-step-'+j+'-'+width);
    }
   }
   await toStep(spec.figure,0);await neutral();
  }
 }
 assert.equal(errors.length,0);console.log('PV: 12 app figures at 320/390px; verified predict/reveal text and accessible labels, no label clipping or page overflow');
}finally{ws?.close();chrome.kill('SIGTERM');server.close();await rm(profile,{recursive:true,force:true,maxRetries:4,retryDelay:300})}
