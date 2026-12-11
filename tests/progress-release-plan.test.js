import test from 'node:test';import assert from 'node:assert/strict';import {createHash} from 'node:crypto';
import {planRules} from '../scripts/plan-progress-rules.mjs';
const base=spec=>`rules_version = '2';\n    function questions(id) { return id=="c~t"?${JSON.stringify(spec)}:{}; }\n    // unrelated\n`;
const live=base({q:'mcq'}),expectedLiveSha=createHash('sha256').update(live).digest('hex');
const run=candidate=>planRules({live,candidate,expectedLiveSha});
test('additive validated local proposal names exact new key and refuses activation',()=>{const p=run(base({q:'mcq',z:'ranking'}));assert.deepEqual(p.additions,[{id:'c~t',key:'z',type:'ranking'}]);assert.match(p.status,/^HOLD/);assert.equal(p.mayActivate,false);assert.match(p.rollback,/Keep the current permissions/);});
test('no-op, changed type, removal, stale source and unrelated change fail safely',()=>{assert.match(run(live).status,/^NO_CHANGE/);for(const x of [base({q:'written'}),base({z:'written'}),live.replace('unrelated','different')])assert.throws(()=>run(x));assert.throws(()=>planRules({live,candidate:live,expectedLiveSha:'0'.repeat(64)}),/Unexpected live/);});
