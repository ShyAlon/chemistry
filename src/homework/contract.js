const ID=/^[a-z0-9][a-z0-9-]{0,59}$/;
export const MAX_PACKET_BYTES=160000;
export const homeworkId=value=>typeof value==='string'&&ID.test(value);
const bounded=(x,max)=>typeof x==='string'&&x.trim().length>0&&x.length<=max&&!/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/u.test(x);
const only=(x,keys)=>x&&typeof x==='object'&&!Array.isArray(x)&&Object.keys(x).every(k=>keys.includes(k));
const list=(x,max,fn)=>Array.isArray(x)&&x.length>0&&x.length<=max&&x.every(fn);
const validTopics=t=>Array.isArray(t)&&t.length<=8&&new Set(t).size===t.length&&t.every(v=>typeof v==='string'&&/^[A-Z]{1,3}[0-9]{1,3}$/.test(v));
const sourceUrl=value=>{if(!bounded(value,320))return false;try{const url=new URL(value);return url.protocol==='https:'&&!url.username&&!url.password;}catch{return false;}};
const validSources=values=>Array.isArray(values)&&values.length<=16&&values.every(x=>only(x,['label','url'])&&bounded(x.label,320)&&(x.url===undefined||sourceUrl(x.url)));
export const linkedTopics=p=>[...new Set([...(p.topics||[]),...p.questions.flatMap(q=>q.topics||[])])];
const orbitalDiagram=d=>{
 if(!only(d,['title','columns'])||!bounded(d.title,120)||!list(d.columns,3,c=>only(c,['label','levels'])&&bounded(c.label,55)&&list(c.levels,17,l=>only(l,['label','orbitals','row'])&&bounded(l.label,50)&&list(l.orbitals,3,n=>Number.isInteger(n)&&n>=0&&n<=2))))return false;
 const aligned=d.columns.some(c=>c.levels.some(l=>l.row!==undefined));
 return !aligned||d.columns.every(c=>c.levels.every((l,i)=>Number.isInteger(l.row)&&l.row>=1&&l.row<=24&&(!i||l.row>c.levels[i-1].row)));
};
export function homeworkRoute(route){const m=/^\/?course\/([a-z0-9-]{1,60})\/homework(?:\/([a-z0-9-]{1,60}))?$/.exec(route);return m&&homeworkId(m[1])&&(!m[2]||homeworkId(m[2]))?{course:m[1],id:m[2]||null}:null;}
export const homeworkHref=(course,id)=>'#course/'+course+'/homework'+(id?'/'+id:'');
export function parseHomework(text,course){
 if(typeof text!=='string'||new TextEncoder().encode(text).length>MAX_PACKET_BYTES)throw Error('packet-size');
 const p=JSON.parse(text);if(!only(p,['version','id','course','title','provider','topics','questions','sources'])||p.version!==1||!homeworkId(p.id)||p.course!==course||!bounded(p.title,120)||!['github-copilot','microsoft-copilot','manual'].includes(p.provider))throw Error('packet-header');
 if(p.topics!==undefined&&!validTopics(p.topics))throw Error('packet-topics');
 if(p.sources!==undefined&&!validSources(p.sources))throw Error('packet-sources');
 const seen=new Set();if(!list(p.questions,30,q=>{
  if(!only(q,['id','title','prompt','steps','answer','check','uncertainties','topics'])||(q.topics!==undefined&&!validTopics(q.topics))||!homeworkId(q.id)||seen.has(q.id)||!bounded(q.title,100)||!bounded(q.prompt,6000)||!list(q.steps,24,s=>only(s,['label','text','math','diagram'])&&bounded(s.label,100)&&bounded(s.text,2300)&&(s.math===undefined||bounded(s.math,220))&&(s.diagram===undefined||orbitalDiagram(s.diagram)))||!bounded(q.answer,1800)||!bounded(q.check,1800)||!(Array.isArray(q.uncertainties)&&q.uncertainties.length<=12&&q.uncertainties.every(v=>bounded(v,600))))return false;
  seen.add(q.id);return true;
 }))throw Error('packet-questions');return p;
}
