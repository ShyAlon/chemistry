import {doc,getDocFromServer,serverTimestamp,writeBatch,setDoc} from 'firebase/firestore';
import {parseHomework} from '../../src/homework/contract.js';

// This adapter runs only in the emulator suite. Nothing here is imported by the app.
const utf8=new TextEncoder();
const fieldNames=(data,allowed)=>data!==null&&typeof data==='object'&&!Array.isArray(data)
 && Object.keys(data).length===allowed.length&&allowed.every(k=>Object.hasOwn(data,k));
const bankId=value=>typeof value==='string'&&/^[a-z0-9][a-z0-9-]{0,59}$/.test(value);
const hashId=value=>typeof value==='string'&&/^[0-9a-f]{64}$/.test(value);
export async function fixtureSha256(bytes){
 if(!(bytes instanceof Uint8Array))throw Error('expected exact raw bytes');
 return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join('');
}
export async function fixtureAttestCheckedText(text,expected){
 if(!hashId(expected)||typeof text!=='string'||await fixtureSha256(utf8.encode(text))!==expected)throw Error('checked content did not match the scoped eligibility record');
 return expected;
}
export function encodeGenericFixture(items,course){
 if(!Array.isArray(items)||items.some(item=>!fieldNames(item,['steps','answer','check','uncertainties'])))throw Error('invalid generic solution');
 const validation={version:1,id:'shared-fixture',title:'Synthetic bank fixture',provider:'manual',course,
  questions:items.map((item,i)=>({...item,id:'question-'+(i+1),title:'Synthetic exercise',prompt:'Synthetic context'}))};
 parseHomework(JSON.stringify(validation),course);
 const payload=JSON.stringify({version:1,items});if(utf8.encode(payload).length>120000)throw Error('generic solution is too large');return payload;
}
export async function exactFixtureLookup(db,bank,fileBytes,course){
 if(!bankId(bank))throw Error('invalid bank');const fileSha256=await fixtureSha256(fileBytes);
 const s=await getDocFromServer(doc(db,'worksheetBanks',bank,'solutions',fileSha256));
 if(!s.exists())return null;
 const d=s.data(); if(!fieldNames(d,['schema','revisionId','payload'])||d.schema!==1||!bankId(d.revisionId))throw Error('invalid projection');
 const parsed=JSON.parse(d.payload);if(!fieldNames(parsed,['version','items'])||parsed.version!==1)throw Error('invalid projection');
 encodeGenericFixture(parsed.items,course);
 return {reference:{bank,fileSha256,revisionId:d.revisionId},items:parsed.items};
}
export async function runFixtureChoice(readBank,fakeGenerate){const hit=await readBank();return hit?{source:'reuse',result:hit}:fakeGenerate();}
export function publishFixtureAfterReview(db,{bank,hash,revision,ownerUid,jobId,checkedTextSha256,course,payload}){
 if(!bankId(bank)||!hashId(hash)||!bankId(revision)||!bankId(jobId))throw Error('invalid publication IDs');
 const b=writeBatch(db);b.set(doc(db,'worksheetBanks',bank,'solutions',hash),{schema:1,revisionId:revision,payload});
 b.set(doc(db,'worksheetBanks',bank,'publications',revision),{schema:1,ownerUid,jobId,fileSha256:hash,checkedTextSha256,course,at:serverTimestamp()});return b.commit();
}
export function withdrawFixture(db,bank,revision){
 if(!bankId(bank)||!bankId(revision))throw Error('invalid withdrawal IDs');
 return setDoc(doc(db,'worksheetBanks',bank,'withdrawals',revision),{schema:1,at:serverTimestamp()});
}
