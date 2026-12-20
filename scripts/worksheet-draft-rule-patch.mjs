// The old worksheet/bank fragments remain literal rollback source. Apply
// each hook once, so an upstream edit cannot silently skip a review gate.
const pairs=[
 ["      return j.diff(old).affectedKeys().hasOnly(['phase','reason','seq','lastEventId','updatedAt'])",
  "      return j.diff(old).affectedKeys().hasOnly(['phase','reason','seq','lastEventId','updatedAt','review'])\n        && (j.phase=='reviewed' || !j.diff(old).affectedKeys().hasAny(['review']))"],
 ["            && worksheetPairedEvent(uid,id,request.resource.data,'owner'))",
  "            && (request.resource.data.phase!='reviewed' || worksheetDraftOwnerReview(uid,id,request.resource.data.review))\n            && worksheetPairedEvent(uid,id,request.resource.data,'owner'))"],
 ["            && worksheetPairedEvent(uid,id,request.resource.data,'runner')));",
  "            && (request.resource.data.phase!='ready' || worksheetDraftReady(uid,id))\n            && worksheetPairedEvent(uid,id,request.resource.data,'runner')));"],
 ["        && worksheetActive(job) && job.phase=='reviewed' && d.course==job.course",
  "        && worksheetActive(job) && job.phase=='reviewed' && d.course==job.course\n        && worksheetDraftBankReviewed(job,revision)"],
];
function once(source,old,next){
 if(source.split(old).length!==2)throw Error('Expected one worksheet draft Rules hook');
 return source.replace(old,()=>next);
}
export function applyWorksheetDraft(source,fragment){
 const rules=pairs.reduce((text,[before,after])=>once(text,before,after),source);
 return once(rules,'    match /{document=**}',fragment+'    match /{document=**}');
}
export function removeWorksheetDraft(source,fragment){
 const rules=once(source,fragment,'');
 return [...pairs].reverse().reduce((text,[before,after])=>once(text,after,before),rules);
}
