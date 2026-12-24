// Verify membership in a specific previously reviewed Git tree even in the
// depth-2 CI checkout, where that old tree may not be present. Git object IDs
// only establish the source tree; they say nothing about who approved it.
import {gitObjectId} from './review-bindings.mjs';
const id=/^[a-f0-9]{40}$/;
export function verifyFrameworkTree(binding,treeId,proof){
 if(!id.test(treeId)||proof?.schema!==1||proof.sourceTree!==treeId||!proof.trees)return 'missing or wrong reviewed Git source tree';
 const seen=new Map();
 function entries(oid){
  if(seen.has(oid))return seen.get(oid);
  const encoded=proof.trees[oid];
  if(typeof encoded!=='string')throw Error('unresolvable reviewed tree '+oid);
  const raw=Buffer.from(encoded,'base64');
  if(raw.toString('base64')!==encoded||gitObjectId('tree',raw)!==oid)throw Error('invalid reviewed tree bytes '+oid);
  const children=new Map();
  let p=0;
  while(p<raw.length){
   const space=raw.indexOf(32,p),nul=raw.indexOf(0,space+1);
   if(space<=p||nul<=space+1||nul+21>raw.length)throw Error('invalid Git tree entry');
   const mode=raw.toString('ascii',p,space),name=raw.toString('utf8',space+1,nul);
   if(children.has(name)||name.includes('/'))throw Error('invalid Git tree path');
   children.set(name,{mode,oid:raw.subarray(nul+1,nul+21).toString('hex')});
   p=nul+21;
  }
  seen.set(oid,children);
  return children;
 }
 try{
  for(const f of binding.files){
   let cursor={mode:'40000',oid:treeId};
   for(const part of f.split('/')){
    if(!part||part==='.'||part==='..'||cursor?.mode!=='40000')throw Error('invalid reviewed path '+f);
    cursor=entries(cursor.oid).get(part);
   }
   if(!cursor||!['100644','100755'].includes(cursor.mode)||cursor.oid!==binding.blobs[f])throw Error('reviewed tree does not contain the bound bytes: '+f);
  }
 }catch(e){return e.message}
 return null;
}
