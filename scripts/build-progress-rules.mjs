import {applyWorksheetDraft} from './worksheet-draft-rule-patch.mjs';
import {readFile,writeFile} from 'node:fs/promises';
// Progress documents are validated structurally: no published question list.
const block=`
    // Account-bound outcomes only. No activity or reset-history collections.
    // A result is identified by an opaque key derived from the account and the
    // quiz location. There is no published question list, so adding, renaming or
    // removing a question can never block a save. The Rules enforce ownership,
    // document shape and size only: any signed-in user can write a structurally
    // valid result for their own account, bounded by 60 answers per document and
    // the client's read cap. No user can read or write another user's results.
    function owned(uid) { return request.auth != null && request.auth.uid==uid
      && !exists(/databases/$(database)/documents/users/$(uid)/studyAccess/closed); }
    function time(v) { return v.at is string && v.at.matches('^[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9]{2}:[0-9]{2}:[0-9]{2}\\\\.[0-9]{3}Z$'); }
    function answerKind(v) { return v in ['mcq','numeric','ranking','written']; }
    function answer(v) { return v is map && v.keys().hasOnly(['correct','kind','at']) && v.correct is bool && answerKind(v.kind) && time(v); }
    function questionKey(k) { return k is string && k.matches('^[0-9]{1,3}$'); }
    function answersOk(m,key) { return m is map && m.keys().size()>=1 && m.keys().size()<=60 && questionKey(key) && answer(m[key]); }
    function choice(v) { return v is int && v>=0 && v<=3; }
    function practiceValue(v) { return v is map && v.keys().hasOnly(['choices','score','at','attempts']) && v.choices is list && v.choices.size()==10
      && choice(v.choices[0]) && choice(v.choices[1]) && choice(v.choices[2]) && choice(v.choices[3]) && choice(v.choices[4])
      && choice(v.choices[5]) && choice(v.choices[6]) && choice(v.choices[7]) && choice(v.choices[8]) && choice(v.choices[9])
      && v.score is int && v.score>=0 && v.score<=10 && v.attempts is int && v.attempts>0 && time(v); }
    function locOk(v) { return v is string && v.size()>=3 && v.size()<=60 && v.matches('^[A-Za-z0-9._-]+/[A-Za-z0-9._-]+$'); }
    // The Rules cannot tie the document key to d.loc: a client can file its own
    // answers under a key that does not match the location. That can only corrupt
    // its own progress, and it is accepted rather than faked with a hash check the
    // Rules language cannot perform.
    // The 60-answer cap is far above any real quiz (the largest topic has 40
    // questions); a topic that ever exceeds it would fail every write, so
    // tests/progress-rules-sync.test.js pins the catalogue under the cap.
    function progressDoc(id,d) {
      return d.keys().hasAny(['schema','loc','kind','updatedAt']) && d.schema==2 && id.matches('^p[0-9a-z]{13}$') && locOk(d.loc) && d.updatedAt==request.time
        && ((d.kind=='topic' && d.keys().hasAny(['answers','changedQuestion'])
             && d.keys().hasOnly(['schema','loc','kind','answers','changedQuestion','updatedAt'])
             && answersOk(d.answers,d.changedQuestion)
             && (resource==null || !resource.data.keys().hasAny(['answers']) || !(resource.data.answers is map) || d.answers.diff(resource.data.answers).affectedKeys().hasOnly([d.changedQuestion])))
         || (d.kind=='practice' && d.keys().hasAny(['value'])
             && d.keys().hasOnly(['schema','loc','kind','value','updatedAt'])
             && practiceValue(d.value)));
    }
    // Transition only: documents and devices written before the catalogue removal
    // keep saving until every client runs the current build. Remove this branch
    // and the client migration once the rollout is verified.
    function legacyProgressDoc(id,d) {
      // A retired Nano generation (nano~N5 without the ~v2 suffix) stays unwritable:
      // the 2026-12-18 restart deliberately began those quizzes with fresh progress.
      return d.keys().hasAny(['schema','kind','updatedAt','course','topic']) && d.schema==1 && d.keys().hasAny(['course','topic'])
        && id==(d.course=='nano' ? d.course+'~'+d.topic+'~v2' : d.course+'~'+d.topic) && d.updatedAt==request.time
        && ((d.kind=='topic' && d.keys().hasAny(['answers','changedQuestion'])
             && d.keys().hasOnly(['schema','course','topic','kind','answers','changedQuestion','updatedAt'])
             && answersOk(d.answers,d.changedQuestion)
             && (resource==null || !resource.data.keys().hasAny(['answers']) || !(resource.data.answers is map) || d.answers.diff(resource.data.answers).affectedKeys().hasOnly([d.changedQuestion])))
         || (d.kind=='practice' && d.keys().hasAny(['value'])
             && d.keys().hasOnly(['schema','course','topic','kind','value','updatedAt'])
             && practiceValue(d.value)));
    }
    match /users/{uid}/studyProgress/{id} {
      allow get,list,delete: if owned(uid);
      allow create,update: if owned(uid) && (progressDoc(id,request.resource.data) || legacyProgressDoc(id,request.resource.data));
    }
    // Mock-exam attempts: one bounded document per attempt, owner only.
    // The paper itself is a bounded JSON string: Firestore's expression
    // budget cannot afford per-part validation of five nested questions.
    function mockStr(v,n) { return v is string && v.size()<=n; }
    function validMock(id,d) {
      return id==d.id && d.schema==1 && mockStr(d.id,64) && d.course=='84101' && mockStr(d.seed,64)
        && d.keys().hasOnly(['schema','id','course','seed','status','createdAt','submittedAt','expireAt','elapsedSec','timerRunning','drafts','selfMarks','questions','_ts'])
        && (d.status=='open'||d.status=='submitted')
        && mockStr(d.createdAt,40) && (d.submittedAt==null || mockStr(d.submittedAt,40))
        && (d.expireAt==null || mockStr(d.expireAt,40))
        && d.elapsedSec is int && d.elapsedSec>=0 && d.elapsedSec<=864000 && d.timerRunning is bool
        && d.drafts is map && d.drafts.keys().size()<=10 && d.selfMarks is map && d.selfMarks.keys().size()<=10
        && d.questions is string && d.questions.size()<=60000
        && d._ts==request.time;
    }
    match /users/{uid}/mockExam/{id} {
      allow get,list,delete: if owned(uid);
      allow create,update: if owned(uid) && validMock(id,request.resource.data);
    }
    // Study Day: editable task list and one bounded doc per study day.
    function dayStr(v) { return v is string && v.matches('^[0-9]{4}-[0-9]{2}-[0-9]{2}$'); }
    function validStudyTask(id,d) {
      return d.schema==1 && d.keys().hasOnly(['schema','course','title','minutes','deadline','status','order','updatedAt'])
        && d.course is string && d.course.size()<=20 && d.title is string && d.title.size()>=1 && d.title.size()<=120
        && d.minutes is int && d.minutes>=5 && d.minutes<=600 && dayStr(d.deadline)
        && (d.status=='open'||d.status=='done') && d.order is int && d.order>=1 && d.order<=500
        && d.updatedAt==request.time;
    }
    function validBlock(v) { return v is map
      && v.keys().hasOnly(['taskId','status','focusSec','note','skippedReason','runningSince'])
      && (!v.keys().hasAny(['taskId']) || (v.taskId is string && v.taskId.size()<=64))
      && (v.status=='pending'||v.status=='active'||v.status=='done'||v.status=='missed'||v.status=='skipped')
      && v.focusSec is int && v.focusSec>=0 && v.focusSec<=86400
      && (!v.keys().hasAny(['note']) || (v.note is string && v.note.size()<=200))
      && (!v.keys().hasAny(['skippedReason']) || (v.skippedReason is string && v.skippedReason.size()<=120))
      && (!v.keys().hasAny(['runningSince']) || (v.runningSince is int && v.runningSince>=0));
    }
    function validStudyDay(id,d) { let b=d.blocks;
      return id==d.date && d.schema==1 && dayStr(d.date)
        && d.keys().hasOnly(['schema','date','blocks','updatedAt'])
        && b is map && b.keys().hasOnly(['B1','B2','B3','B4','B5','B6'])
        && (!b.keys().hasAny(['B1']) || validBlock(b.B1)) && (!b.keys().hasAny(['B2']) || validBlock(b.B2))
        && (!b.keys().hasAny(['B3']) || validBlock(b.B3)) && (!b.keys().hasAny(['B4']) || validBlock(b.B4))
        && (!b.keys().hasAny(['B5']) || validBlock(b.B5)) && (!b.keys().hasAny(['B6']) || validBlock(b.B6))
        && d.updatedAt==request.time;
    }
    match /users/{uid}/studyTasks/{id} {
      allow get,list,delete: if owned(uid);
      allow create,update: if owned(uid) && validStudyTask(id,request.resource.data);
    }
    match /users/{uid}/studyDays/{id} {
      allow get,list,delete: if owned(uid);
      allow create,update: if owned(uid) && validStudyDay(id,request.resource.data);
    }
    // Calibration log: one small document per item, owner only. Latest outcome wins: an update may not carry an older t.
    function calStr(v,n) { return v is string && v.size()<=n; }
    function validCalibration(id,d) {
      return d.schema==1 && id.size()<=120 && d.keys().hasOnly(['schema','k','c','ok','t','q','a','x','g','updatedAt'])
        && calStr(d.k,120) && d.k.size()>=1 && (d.c==0||d.c==1) && (d.ok==0||d.ok==1)
        && d.t is int && d.t>0 && d.t<=request.time.toMillis()+86400000
        && calStr(d.q,300) && calStr(d.a,160) && calStr(d.x,500) && calStr(d.g,40)
        && d.updatedAt==request.time;
    }
    match /users/{uid}/calibration/{id} {
      allow get,list,delete: if owned(uid);
      allow create: if owned(uid) && validCalibration(id,request.resource.data);
      allow update: if owned(uid) && validCalibration(id,request.resource.data) && request.resource.data.t>=resource.data.t;
    }
    // Piloted private homework requires both ownership and a separate admin-only grant.
    // A user can read just their own entitlement to gate the UI; no client can grant it.
    function homeworkEntitled(uid) {
      let p=/databases/$(database)/documents/users/$(uid)/homeworkAccess/import;
      return owned(uid) && exists(p) && get(p).data.keys().hasOnly(['schema','mode']) && get(p).data.schema==1 && get(p).data.mode=='import';
    }
    match /users/{uid}/homeworkAccess/import { allow get: if owned(uid) && (resource==null || resource.data.keys().hasOnly(['schema','mode'])); }
    // Only an entitled owner can create, read, list or delete their homework.
    // No collection-group reads, shared writes, raw files, or provider credentials.
    function validHomework(id,d) {
      return d.keys().hasOnly(['schema','id','course','title','payload','updatedAt'])
        && d.schema==1 && d.id==id && id.matches('^[a-z0-9][a-z0-9-]{0,59}$')
        && d.course in ['84101','84102','general-chemistry-2','solid-state']
        && d.title is string && d.title.size()>=1 && d.title.size()<=120
        && d.payload is string && d.payload.size()>=2 && d.payload.size()<=160000
        && d.updatedAt==request.time;
    }
    match /users/{uid}/homework/{id} {
      allow get,delete: if homeworkEntitled(uid);
      allow list: if homeworkEntitled(uid) && request.query.limit != null && request.query.limit<=40;
      allow create: if homeworkEntitled(uid) && validHomework(id,request.resource.data);
    }
    // Privacy/account closure only, never used for ordinary progress reset.
    match /users/{uid}/studyAccess/{id} { allow read,write: if false; }
`;
const baseline=await readFile(new URL('../operations/firestore/baseline.rules',import.meta.url),'utf8'),worksheet=await readFile(new URL('../operations/firestore/worksheet-jobs.addition.rules',import.meta.url),'utf8'),bank=await readFile(new URL('../operations/firestore/worksheet-bank.addition.rules',import.meta.url),'utf8'),draft=await readFile(new URL('../operations/firestore/worksheet-draft.addition.rules',import.meta.url),'utf8'),
 output=applyWorksheetDraft(baseline.replace('    match /{document=**}',()=>block+worksheet+bank+'    match /{document=**}'),draft),target=new URL('../operations/firestore/progress.rules',import.meta.url);
if(process.argv.includes('--check')){if(await readFile(target,'utf8')!==output)throw Error('Progress Rules are stale: npm run rules:generate');}else await writeFile(target,output);
console.log('Progress Rules: structural progress validation; no quiz catalogue, epochs, activity or recovery paths');
