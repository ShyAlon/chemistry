// Used only by the isolated worksheet Vite configuration. This is a local
// fixture entitlement, not a Firebase grant or a production bypass.
export * from '../src/test-stubs/firebase-firestore.js';
if(typeof window!=='undefined'){
 const stub=window.__progressTest,key='users/stub-learner/homeworkAccess/import';
 if(stub&&!Object.hasOwn(stub.cloud(),key))stub.seed(key,{schema:1,mode:'import'});
}
