import fs from 'node:fs';
export const MAX_SOURCE_BYTES=128*1024*1024;
export function readBoundedSource(file){
 const fd=fs.openSync(file,fs.constants.O_RDONLY|fs.constants.O_NOFOLLOW|fs.constants.O_NONBLOCK);
 try{
  const stat=fs.fstatSync(fd);
  if(!stat.isFile()||stat.size>MAX_SOURCE_BYTES)throw Error('Expected a regular file up to 128 MiB');
  const bytes=Buffer.allocUnsafe(stat.size);
  let offset=0;
  while(offset<bytes.length){
   const n=fs.readSync(fd,bytes,offset,bytes.length-offset,null);
   if(!n)throw Error('Source size changed while reading');
   offset+=n;
  }
  if(fs.readSync(fd,Buffer.alloc(1),0,1,null))throw Error('Source size changed while reading');
  return bytes;
 }finally{fs.closeSync(fd);}
}
