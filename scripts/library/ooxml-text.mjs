// Dependency-free text extraction from OOXML (.docx/.pptx) sources.
// Reads only the document's own XML; embedded content is never executed or fetched.
import zlib from 'node:zlib';
import {MAX_SOURCE_BYTES} from './bounded-source.mjs';
const EOCD=Buffer.from([0x50,0x4b,0x05,0x06]);
const MAX_ENTRIES=10000, MAX_ENTRY_BYTES=64*1024*1024, MAX_EXPANDED=128*1024*1024;
const CRC_TABLE=(()=>{const t=new Uint32Array(256);for(let n=0;n<256;n++){let c=n;for(let k=0;k<8;k++)c=c&1?0xEDB88320^(c>>>1):c>>>1;t[n]=c>>>0;}return t;})();
export function crc32(buf){let c=0xFFFFFFFF;for(let i=0;i<buf.length;i++)c=CRC_TABLE[(c^buf[i])&0xFF]^(c>>>8);return (c^0xFFFFFFFF)>>>0;}
function entries(buf,wanted){
 if(buf.length>MAX_SOURCE_BYTES)throw Error('OOXML archive too large');
 let e=buf.lastIndexOf(EOCD);
 while(e>0&&(e+22>buf.length||e+22+buf.readUInt16LE(e+20)!==buf.length))e=buf.lastIndexOf(EOCD,e-1);
 if(e<0||e+22>buf.length)throw Error('not an OOXML zip');
 const n=buf.readUInt16LE(e+10), directory=buf.readUInt32LE(e+16);let p=directory;const out=[], names=new Set();let expanded=0,xmlBytes=0;
 if(buf.readUInt16LE(e+4)||buf.readUInt16LE(e+6)||buf.readUInt16LE(e+8)!==n||directory+buf.readUInt32LE(e+12)!==e)throw Error('Unsupported or corrupt OOXML directory');
 if(n>MAX_ENTRIES)throw Error('OOXML zip has too many entries');
 for(let i=0;i<n;i++){
  if(p+46>e||buf.readUInt32LE(p)!==0x02014b50)throw Error('corrupt OOXML zip');
  const flags=buf.readUInt16LE(p+8),method=buf.readUInt16LE(p+10),crc=buf.readUInt32LE(p+16),csize=buf.readUInt32LE(p+20),size=buf.readUInt32LE(p+24),nl=buf.readUInt16LE(p+28),el=buf.readUInt16LE(p+30),cl=buf.readUInt16LE(p+32),lho=buf.readUInt32LE(p+42);
  if(p+46+nl+el+cl>e)throw Error('corrupt OOXML directory');
  const name=buf.toString('utf8',p+46,p+46+nl);
  if(names.has(name))throw Error('duplicate OOXML entry');
  names.add(name);
  if(flags&1)throw Error('encrypted OOXML entry not supported');
  if(size>MAX_ENTRY_BYTES)throw Error('OOXML entry too large: '+name);
  expanded+=size;
  if(expanded>MAX_EXPANDED)throw Error('OOXML expanded archive too large');
  if(lho+30>buf.length||buf.readUInt32LE(lho)!==0x04034b50)throw Error('corrupt OOXML zip');
  const dnl=buf.readUInt16LE(lho+26),del=buf.readUInt16LE(lho+28),start=lho+30+dnl+del;
  if(start+csize>directory)throw Error('corrupt OOXML zip');
  const data=buf.subarray(start,start+csize);
  const keep=wanted(name);
  if(keep&&(xmlBytes+=size)>16*1024*1024)throw Error('OOXML text XML exceeds 16 MiB');
  let raw;
  try{raw=method===0?data:method===8?zlib.inflateRawSync(data,{maxOutputLength:Math.max(1,size)}):null;}
  catch{throw Error('Invalid deflate stream or expanded entry exceeds declared size');}
  if(!raw)throw Error('unsupported zip compression method '+method);
  if(raw.length!==size||crc32(raw)!==crc)throw Error('CRC mismatch in '+name);
  if(keep)out.push({name,raw});p+=46+nl+el+cl;
 }
 if(p!==e)throw Error('corrupt OOXML directory');
 return out;
}
const unescape=s=>s.replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&apos;/g,"'").replace(/&#(x[0-9a-fA-F]+|[0-9]+);/g,(_,n)=>{const c=n[0]==='x'?parseInt(n.slice(1),16):Number(n);return c>0&&c<=0x10ffff?String.fromCodePoint(c):' ';}).replace(/&amp;/g,'&');
const MAX_TEXT_BYTES=1024*1024, MAX_SLIDES=1000;
function textOf(xml,paragraph,tag,budget){
 const text=[];
 const add=part=>{budget.bytes+=Buffer.byteLength(part);if(budget.bytes>MAX_TEXT_BYTES)throw Error('OOXML extracted text exceeds 1 MiB');text.push(part);};
 const runs=new RegExp(`<${tag}(?:\\s[^>/]*)?>([\\s\\S]*?)</${tag}>`,'g');
 let first=true, offset=0;
 const endTag=`</${paragraph}>`;
 while(offset<xml.length){
  const end=xml.indexOf(endTag,offset), chunk=xml.slice(offset,end<0?xml.length:end);
  offset=end<0?xml.length:end+endTag.length;
  let started=false, pending='';
  for(const m of chunk.matchAll(runs)){
   let part=unescape(m[1]);
   if(!started)part=part.trimStart();
   const body=part.trimEnd();
   if(!body){if(started)pending+=part;continue;}
   if(!started){if(!first)add('\n');first=false;started=true;}
   if(pending)add(pending);
   add(body);pending=part.slice(body.length);
  }
 }
 return text.join('');
}
export function docxText(buf){
 const doc=entries(buf,n=>n==='word/document.xml')[0];
 if(!doc)throw Error('not a Word document');
 return textOf(doc.raw.toString('utf8'),'w:p','w:t',{bytes:0});
}
const slidePath=/^ppt\/slides\/slide\d+\.xml$/;
const attrs=tag=>Object.fromEntries([...tag.matchAll(/([\w:.]+)\s*=\s*(["'])(.*?)\2/g)].map(m=>[m[1],m[3]]));
export function pptxTexts(buf){
 const parts=new Map(entries(buf,n=>slidePath.test(n)||['ppt/presentation.xml','ppt/_rels/presentation.xml.rels'].includes(n)).map(({name,raw})=>[name,raw.toString('utf8')]));
 const presentation=parts.get('ppt/presentation.xml'), relationships=parts.get('ppt/_rels/presentation.xml.rels');
 if(!presentation||!relationships)throw Error('missing PowerPoint slide order');
 const rels=new Map();
 for(const [tag] of relationships.matchAll(/<(?:[\w-]+:)?Relationship\s+[^>]*>/g)){
  const a=attrs(tag);
  if(a.Type?.endsWith('/slide')&&a.TargetMode!=='External'&&a.Target){
   const target=a.Target.startsWith('/')?a.Target.slice(1):'ppt/'+a.Target;
   if(slidePath.test(target))rels.set(a.Id,target);
  }
 }
 const slides=[],seen=new Set();
 for(const [tag] of presentation.matchAll(/<p:sldId\s+[^>]*>/g)){
  if(slides.length===MAX_SLIDES)throw Error('PowerPoint exceeds 1000 resolved slides');
  const target=rels.get(attrs(tag)['r:id']);
  if(!parts.has(target))throw Error('missing PowerPoint slide or unsupported slide order');
  if(seen.has(target))throw Error('repeated PowerPoint slide reference');
  seen.add(target);slides.push(parts.get(target));
 }
 if(!slides.length)throw Error('missing PowerPoint slides');
 const budget={bytes:0};
 return slides.map(s=>textOf(s,'a:p','a:t',budget));
}
