// Dependency-free text extraction from OOXML (.docx/.pptx) sources.
// Reads only the document's own XML; embedded content is never executed or fetched.
import zlib from 'node:zlib';
const EOCD=Buffer.from([0x50,0x4b,0x05,0x06]);
const MAX_ENTRIES=10000, MAX_ENTRY_BYTES=64*1024*1024;
const CRC_TABLE=(()=>{const t=new Uint32Array(256);for(let n=0;n<256;n++){let c=n;for(let k=0;k<8;k++)c=c&1?0xEDB88320^(c>>>1):c>>>1;t[n]=c>>>0;}return t;})();
export function crc32(buf){let c=0xFFFFFFFF;for(let i=0;i<buf.length;i++)c=CRC_TABLE[(c^buf[i])&0xFF]^(c>>>8);return (c^0xFFFFFFFF)>>>0;}
function entries(buf){
 const e=buf.lastIndexOf(EOCD);
 if(e<0||e+22>buf.length)throw Error('not an OOXML zip');
 const n=buf.readUInt16LE(e+10);let p=buf.readUInt32LE(e+16);const out=[];
 if(n>MAX_ENTRIES)throw Error('OOXML zip has too many entries');
 for(let i=0;i<n;i++){
  if(p+46>buf.length||buf.readUInt32LE(p)!==0x02014b50)throw Error('corrupt OOXML zip');
  const flags=buf.readUInt16LE(p+8),method=buf.readUInt16LE(p+10),crc=buf.readUInt32LE(p+16),csize=buf.readUInt32LE(p+20),size=buf.readUInt32LE(p+24),nl=buf.readUInt16LE(p+28),el=buf.readUInt16LE(p+30),cl=buf.readUInt16LE(p+32),lho=buf.readUInt32LE(p+42);
  const name=buf.toString('utf8',p+46,p+46+nl);
  if(flags&1)throw Error('encrypted OOXML entry not supported: '+name);
  if(size>MAX_ENTRY_BYTES)throw Error('OOXML entry too large: '+name);
  if(lho+30>buf.length)throw Error('corrupt OOXML zip');
  const dnl=buf.readUInt16LE(lho+26),del=buf.readUInt16LE(lho+28),start=lho+30+dnl+del;
  if(start+csize>buf.length)throw Error('corrupt OOXML zip');
  const data=buf.subarray(start,start+csize);
  const raw=method===0?data.subarray(0,size):method===8?zlib.inflateRawSync(data):null;
  if(!raw)throw Error('unsupported zip compression method '+method);
  if(raw.length!==size||crc32(raw)!==crc)throw Error('CRC mismatch in '+name);
  out.push({name,raw});p+=46+nl+el+cl;
 }
 return out;
}
const unescape=s=>s.replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&apos;/g,"'").replace(/&#x?[0-9a-fA-F]+;/g,' ').replace(/&amp;/g,'&');
const runs=(xml,tag)=>[...xml.matchAll(new RegExp(`<${tag}(?:\\s[^>/]*)?>([\\s\\S]*?)</${tag}>`,'g'))].map(m=>unescape(m[1])).join('');
export function docxText(buf){
 const doc=entries(buf).find(x=>x.name==='word/document.xml');
 if(!doc)throw Error('not a Word document');
 return doc.raw.toString('utf8').split('</w:p>').map(p=>runs(p,'w:t').trim()).filter(Boolean).join('\n');
}
export function pptxTexts(buf){
 const slides=entries(buf).filter(x=>/^ppt\/slides\/slide\d+\.xml$/.test(x.name)).sort((a,b)=>Number(a.name.match(/\d+/)[0])-Number(b.name.match(/\d+/)[0]));
 if(!slides.length)throw Error('not a PowerPoint presentation');
 return slides.map(s=>s.raw.toString('utf8').split('</a:p>').map(p=>runs(p,'a:t').trim()).filter(Boolean).join('\n'));
}
