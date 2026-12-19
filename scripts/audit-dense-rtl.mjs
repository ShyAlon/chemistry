#!/usr/bin/env node
import {readFileSync} from 'node:fs';
import {parseArgs} from 'node:util';
import catalogue from './content-store.mjs';
import {auditDenseRtl,unreviewedDenseRtl} from './lib/dense-rtl-layout.mjs';
const {values:{topic,json,check}}=parseArgs({options:{topic:{type:'string'},json:{type:'boolean'},check:{type:'string'}}});
const audit=auditDenseRtl(catalogue,{topic});
if(topic&&!audit.counts.topics)throw Error('Unknown course/topic');
const fresh=check?unreviewedDenseRtl(audit,JSON.parse(readFileSync(check,'utf8'))):null;
if(json)console.log(JSON.stringify({...audit,...(fresh?{unreviewed:fresh.map(row=>row.key)}:{})},null,2));
else{
 console.log(JSON.stringify(audit.counts));
 for(const row of fresh??audit.dense)console.log(`${row.key}\t${row.proposed.length} display proposal(s)\t${row.ambiguous.length} review candidate(s)\t${row.sha256}`);
}
if(fresh?.length)process.exitCode=1;
