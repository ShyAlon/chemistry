// Opaque, stable progress keys.
//
// A saved result used to be identified by `course~topic` and validated against
// an admin-published quiz catalogue. The catalogue is gone: a result is now
// identified by a hash of the account and the quiz location (plus the storage
// generation for a quiz that was deliberately rewritten from scratch). Nothing
// about the question set is part of the identity, so adding, renaming or
// removing a question never invalidates a saved answer and never blocks a save.
//
// Firestore Rules cannot compute hashes, so to the server the key is opaque:
// the Rules enforce ownership, document shape and size, not the key's
// derivation. operations/firestore/README.md states that trade.
const SEED='spectra-progress-v1';
const ALPHABET='0123456789abcdefghijklmnopqrstuvwxyz';
export const KEY_PREFIX='p';
export const KEY_WIDTH=13;
export const KEY_PATTERN=/^p[0-9a-z]{13}$/;
// FNV-1a over 64 bits: deterministic, dependency-free and synchronous, which
// the manifest needs. It is an identifier, not a security boundary.
export function fnv1a64(text){
 let hash=0xcbf29ce484222325n;
 for(let i=0;i<text.length;i++){hash^=BigInt(text.charCodeAt(i));hash=BigInt.asUintN(64,hash*0x100000001b3n);}
 return hash;
}
export function toBase36(value,width=KEY_WIDTH){
 let rest=value,out='';
 while(rest>0n){out=ALPHABET[Number(rest%36n)]+out;rest/=36n;}
 return out.padStart(width,'0').slice(-width);
}
export const progressKey=(uid,course,topic)=>KEY_PREFIX+toBase36(fnv1a64([SEED,uid,course,topic].join('|')));
