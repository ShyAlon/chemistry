import {acceptsDemoFile,demoPdfBytes} from '/preview.js';
const $=id=>document.getElementById(id),actor=new URL(location.href).searchParams.get('actor')??'author';
let hash='',revision='';
const state=(name,text=name)=>{document.body.dataset.phase=name;$('status').textContent=text;};
const api=async (op,body={})=>{
 const response=await fetch('/fixture',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({op,actor,...body})});
 if(!response.ok)throw Error('fixture-request-failed');return response.json();
};
const digest=async bytes=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),n=>n.toString(16).padStart(2,'0')).join('');
const lookup=async value=>{
 const result=await api('lookup',{hash:value});state(result.status);
 $('generate').hidden=result.status!=='miss'||actor!=='author';
 if(result.status==='hit')$('projection').textContent=result.payload;
};
// Chrome supplies an in-memory synthetic File. No arbitrary local path is read.
window.fixturePick=({changed=false}={})=>{
 const bytes=demoPdfBytes(),file=new File(changed?[bytes,'\n']:[bytes],'synthetic-local-only.pdf',{type:'application/pdf'});
 const data=new DataTransfer();data.items.add(file);$('file').files=data.files;$('file').dispatchEvent(new Event('change'));
};
window.fixtureChangedLookup=async()=>lookup(await digest(new Uint8Array([...demoPdfBytes(),10])));
$('file').addEventListener('change',async()=>{
 try{
  $('generate').hidden=true;const file=$('file').files[0];state('uploading');
  if(!await acceptsDemoFile(file)){state('rejected');return;}
  hash=await digest(await file.arrayBuffer());await lookup(hash);
 }catch{state('error');}
});
$('generate').addEventListener('click',async()=>{
 try{
  $('generate').hidden=true;state('processing');
  const result=await api('generate',{hash,checkedText:$('checked').textContent});
  if(result.phase!=='ready'){state('error');return;}
  revision=result.revision;$('projection').textContent=result.payload;$('draft').textContent=result.answer;
  $('trail').replaceChildren(...result.events.map(event=>{const item=document.createElement('li'),time=document.createElement('time');
   time.dateTime=event.at;time.textContent=event.at;item.append(event.phase+' ',time);return item;}));
  $('review').hidden=false;state('ready');
 }catch{state('error');}
});
$('review').addEventListener('click',async()=>{
 try{
  const result=await api('review',{revision,displayed:$('projection').textContent});
  if(!result.accepted){state('review-rejected');return;}
  $('review').hidden=true;$('save').hidden=false;$('withdraw').hidden=false;state('reviewed');
 }catch{state('error');}
});
$('save').addEventListener('click',async()=>{try{await api('save');$('save').hidden=true;state('saved');}catch{state('error');}});
$('withdraw').addEventListener('click',async()=>{try{await api('withdraw',{revision});$('withdraw').hidden=true;state('withdrawn');}catch{state('error');}});
state('idle');
