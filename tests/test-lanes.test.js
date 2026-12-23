import assert from 'node:assert/strict';
import test from 'node:test';
import {execFileSync} from 'node:child_process';
import {mkdtempSync,mkdirSync,writeFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {laneNames,lanesForPaths,parseTestLanes,formatTestLanes} from '../scripts/lib/test-lanes.mjs';
import {selectHostedTestLanes,selectLocalTestLanes} from '../scripts/select-test-lanes.mjs';

test('test packs have explicit, strict and stable configuration',()=>{
 assert.deepEqual(parseTestLanes('smoke'),[]);
 assert.deepEqual(parseTestLanes('all'),[...laneNames]);
 assert.deepEqual(parseTestLanes('study,print'),['print','study']);
 for(const bad of ['',undefined,'none','print,print','responsive,','print, study'])assert.throws(()=>parseTestLanes(bad),/Invalid/);
 assert.equal(formatTestLanes([]),'smoke');
 assert.equal(formatTestLanes([...laneNames]),'all');
});

test('dedicated feature changes run the corresponding packs, combined when needed',()=>{
 assert.deepEqual(lanesForPaths(['src/FormulaPrint.jsx','src/formula-print-spacing.css']),['print']);
 assert.deepEqual(lanesForPaths(['src/anim-core.jsx','scripts/test-animations-nano.mjs']),['animations']);
 assert.deepEqual(lanesForPaths(['src/PracticeSessions.jsx','src/PaperDiscussion.jsx']),['study']);
 assert.deepEqual(lanesForPaths(['src/content/84102/topics/P7.json']),[...laneNames]);
 assert.deepEqual(lanesForPaths(['src/content/84101/topics/G10.json','src/content/solid-state/topics/SS7.json']),['print','animations','study']);
});

test('non-runtime changes stay routine and shared or unclassified changes fail wide',()=>{
 assert.deepEqual(lanesForPaths(['src/content/solid-state/topics/SS10.json','docs/example.md','ingest/coverage/solid-state/SS10.json','recovery/known-good.zip']),[]);
 for(const file of ['src/style.css','src/main.jsx','src/Formula.js','src/TopicFigure.jsx','public/a.woff2','package.json','package-lock.json','vite.config.js','.github/workflows/pages.yml','scripts/test-browser.mjs','src/unknown.js'])assert.deepEqual(lanesForPaths([file]),[...laneNames],file);
});

test('scheduled and manual main validation, and missing PR metadata, never skip deep checks',()=>{
 for(const event of ['schedule','workflow_dispatch','pull_request'])assert.deepEqual(selectHostedTestLanes({event}).lanes,[...laneNames]);
});


test('exact synthetic merge selects pack; wrong parents or unreadable history run all',t=>{
 const cwd=mkdtempSync(path.join(tmpdir(),'chem-test-lanes-'));
 t.after(()=>rmSync(cwd,{recursive:true,force:true}));
 const git=(...args)=>execFileSync('git',['-c','user.name=Fixture','-c','user.email=fixture@example.invalid','-c','commit.gpgsign=false','-c','core.hooksPath='+path.join(cwd,'unused-hooks'),...args],{cwd,encoding:'utf8',stdio:['ignore','pipe','pipe']}).trim();
 git('init','-q','-b','main');
 mkdirSync(path.join(cwd,'src'));
 writeFileSync(path.join(cwd,'src','FormulaPrint.jsx'),'initial');
 git('add','src');git('commit','-qm','base');
 const base=git('rev-parse','HEAD');
 git('switch','-qc','candidate');
 // A rename away from a print file still must include the old path.
 mkdirSync(path.join(cwd,'docs'));git('mv','src/FormulaPrint.jsx','docs/example.md');
 git('commit','-qm','rename');
 const head=git('rev-parse','HEAD');
 assert.deepEqual(selectLocalTestLanes('main',cwd).lanes,['print']);
 assert.deepEqual(selectLocalTestLanes('unknown-ref',cwd).lanes,[...laneNames]);
 git('switch','-q','main');git('merge','--no-ff','-qm','synthetic merge','candidate');
 assert.deepEqual(selectHostedTestLanes({event:'pull_request',base,head},cwd).lanes,['print']);
 assert.deepEqual(selectHostedTestLanes({event:'pull_request',base:head,head:base},cwd).lanes,[...laneNames]);
 assert.deepEqual(selectHostedTestLanes({event:'pull_request',base,head},path.join(cwd,'missing')).lanes,[...laneNames]);
 mkdirSync(path.join(cwd,'src'),{recursive:true});
 writeFileSync(path.join(cwd,'src','style.css'),'/* untracked */');
 assert.deepEqual(selectLocalTestLanes('HEAD',cwd).lanes,[...laneNames]);
});
