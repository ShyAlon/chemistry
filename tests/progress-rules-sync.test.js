import test from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {MAX_RECORDS,MAX_STORED_RECORDS} from '../src/progress-model.js';
import catalogue from '#catalogue';
import {sessions} from '../src/practice-sessions.js';

const repo=fileURLToPath(new URL('..',import.meta.url));
const run=(...args)=>spawnSync(process.execPath,['scripts/build-progress-rules.mjs',...args],{cwd:repo,encoding:'utf8'});

// Cheap guard that runs in `npm test`: the generated Rules must be current, and
// nothing may reintroduce a published question list behind the save path.
test('generated progress Rules are current and validate structure only',()=>{
 const r=run('--check');
 assert.equal(r.status,0,'run npm run rules:generate and commit operations/firestore/progress.rules: '+r.stderr.split('\n').slice(0,4).join(' '));
 const text=readFileSync(new URL('../operations/firestore/progress.rules',import.meta.url),'utf8');
 assert.ok(!/quizCatalogue/.test(text),'no catalogue document is read or matched');
 assert.ok(!/function questions\(/.test(text),'no generated question allowlist');
 assert.match(text,/function progressDoc\(id,d\)/);
 assert.match(text,/function legacyProgressDoc\(id,d\)/,'the transition shape stays until the rollout is verified');
 assert.ok(text.includes("id.matches('^p[0-9a-z]{13}$')"),'the key format is enforced');
 assert.ok(MAX_STORED_RECORDS>MAX_RECORDS,'the stored cap holds both shapes while devices migrate');
});

// The Rules cap one document at 60 answers. A topic that ever grew past that
// would fail every write, so the catalogue is pinned under the cap here.
test('no topic outgrows the 60-answer document cap',()=>{
 const longest=[...catalogue.courses.flatMap(c=>c.topics.map(t=>({id:c.id+'/'+t.id,n:(t.content?.quiz||t.quiz||[]).length})))].sort((a,b)=>b.n-a.n)[0];
 assert.ok(longest.n<=60,`${longest.id} has ${longest.n} questions; the Rules cap one document at 60`);
 assert.ok(sessions.every(s=>s.questions.length<=10),'practice documents stay inside their own shape');
});
