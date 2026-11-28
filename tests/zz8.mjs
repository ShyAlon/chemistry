import {undoNotation} from '/tmp/chem-g7/tests/notation-baseline.js';
import {readFileSync} from 'node:fs';
const h=JSON.parse(readFileSync('/tmp/G7head.json')),b=JSON.parse(readFileSync('/tmp/chem-g7/tests/g7-baseline-0e71ee4.json'));
console.log(JSON.stringify(h)===JSON.stringify(b));
const A=JSON.stringify(h),B=JSON.stringify(b);let i=0;while(A[i]===B[i])i++;console.log(A.slice(i-100,i+150),'|||',B.slice(i-100,i+150));
