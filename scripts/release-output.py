#!/usr/bin/env python3
"""Packages static output; verifies candidates before Pages upload.
No secret reaches PR code. prepare/recheck read GitHub, package is local.
"""
import hashlib, io, json, os, re, stat, subprocess, sys, urllib.request, urllib.error, zipfile
from pathlib import Path, PurePosixPath

class Stop(RuntimeError): pass
MAX_BYTES=100*1024*1024
MAX_FILE=25*1024*1024
SUFFIXES={'.html','.js','.css','.json','.webmanifest','.svg','.png','.jpg','.jpeg','.webp','.gif','.ico','.woff','.woff2','.ttf','.txt','.xml','.pdf','.avif','.mp3','.mp4','.ogg','.wav'}
BLOCKED={'src','tests','test-stubs','node_modules','dist-test'}
def require(ok,msg):
    if not ok: raise Stop(msg)
def sha(b):return hashlib.sha256(b).hexdigest()
def git(*args):return subprocess.check_output(['git',*args],text=True).strip()
def safe_name(name):
    p=PurePosixPath(name)
    require(name and '\\' not in name and not p.is_absolute(),'unsafe output path')
    require(all(x and x not in {'.','..'} and not x.startswith('.') and x not in BLOCKED for x in name.split('/')),'source/hidden/traversal path')
    require(p.suffix.lower() in SUFFIXES and p.name not in {'package.json','package-lock.json','credentials.json','vite.config.js'},'non-output file')
    return name

def production_files():
    require(Path('dist').is_dir() and not Path('dist').is_symlink(),'missing/symlink production directory')
    files={}
    for p in sorted(Path('dist').rglob('*')):
        require(not p.is_symlink(),'symlink in dist')
        if p.is_file():files[safe_name(p.relative_to('dist').as_posix())]=p.read_bytes()
    require('index.html' in files and 'sw.js' in files,'missing entry/worker')
    require(len(files)<=20000 and sum(map(len,files.values()))<=MAX_BYTES,'output limit')
    require(all(len(v)<=MAX_FILE for v in files.values()),'file limit')
    return files

def package():
    files=production_files()
    check_snapshot(files)
    meta={'tree':git('rev-parse','HEAD^{tree}'),'commit':git('rev-parse','HEAD'),
          'repository':os.environ['GITHUB_REPOSITORY'],'run_id':int(os.environ['GITHUB_RUN_ID']),
          'pr':int(os.environ.get('PR_NUMBER') or 0),'head':os.environ.get('PR_HEAD',''),
          'base':os.environ.get('PR_BASE',''),'files':{k:sha(v) for k,v in files.items()}}
    with zipfile.ZipFile('release.zip','w',zipfile.ZIP_DEFLATED) as z:
        z.writestr('release.json',json.dumps(meta,sort_keys=True))
        for k,v in files.items():z.writestr('dist/'+k,v)
    print('Packaged',len(files),'production files for tree',meta['tree'])

class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self,*args,**kwargs):return None

def api(path,raw=False):
    require(path.startswith('/repos/'),'unexpected API path')
    req=urllib.request.Request('https://api.github.com'+path,headers={'Authorization':'Bearer '+os.environ['GH_TOKEN'],'Accept':'application/vnd.github+json','X-GitHub-Api-Version':'2022-11-28'})
    try:
        response=urllib.request.build_opener(NoRedirect).open(req)
    except urllib.error.HTTPError as e:
        if raw and e.code in {301,302,303,307}:
            # Signed object storage URL gets NO account Authorization header.
            location=e.headers.get('Location','')
            require(location.startswith('https://'),'unsafe artifact redirect')
            response=urllib.request.urlopen(urllib.request.Request(location))
        else:raise Stop('GitHub API read failed with status '+str(e.code)) from None
    with response:
        b=response.read(MAX_BYTES+1)
    require(len(b)<=MAX_BYTES,'response too large')
    return b if raw else json.loads(b)

def archive_members(data):
    with zipfile.ZipFile(io.BytesIO(data)) as z:
        infos=z.infolist()
        require(len(infos)<=20001,'too many members')
        require(len({i.filename for i in infos})==len(infos),'duplicate ZIP path')
        require(sum(i.file_size for i in infos)<=MAX_BYTES,'expanded limit')
        for i in infos:
            require(not i.is_dir() and stat.S_IFMT(i.external_attr>>16) in {0,stat.S_IFREG},'nonregular member')
            require(not(i.flag_bits&1) and i.file_size<=MAX_FILE,'encrypted or oversized member')
        return {i.filename:z.read(i) for i in infos}

def verify_release(data,expected):
    members=archive_members(data)
    require('release.json' in members,'missing manifest')
    meta=json.loads(members.pop('release.json'))
    for k,v in expected.items():require(meta.get(k)==v,'candidate metadata mismatch: '+k)
    declared=meta.get('files')
    require(isinstance(declared,dict) and declared,'invalid file manifest')
    require(set(members)=={'dist/'+n for n in declared},'extra or missing file')
    files={}
    for name,digest in declared.items():
        safe_name(name);b=members['dist/'+name]
        require(sha(b)==digest,'file hash mismatch');files[name]=b
    require('index.html' in files and 'sw.js' in files,'missing entry/worker')
    return meta,files

def prepare():
    repo=os.environ['GITHUB_REPOSITORY'];root='/repos/'+repo
    event=json.loads(Path(os.environ['GITHUB_EVENT_PATH']).read_text())
    restoring=os.environ.get('OPERATION')=='restore'
    main=api(root+'/commits/main')
    if os.environ.get('OPERATION')=='restore-snapshot':
        prepare_snapshot(main,root)
        return
    if restoring:
        run_id=os.environ.get('RESTORE_RUN','');commit=os.environ.get('RESTORE_COMMIT','')
        require(re.fullmatch(r'[1-9][0-9]*',run_id) and re.fullmatch(r'[0-9a-f]{40}',commit),'restore needs exact run ID and full source commit')
        source=api(root+'/commits/'+commit)
        relation=api(root+'/compare/'+commit+'...'+main['sha'])
        require(relation['status'] in {'ahead','identical'},'restore commit not main ancestor')
        candidates=[api(root+'/actions/runs/'+run_id)]
        pr=None
    else:
        require(os.environ.get('GITHUB_EVENT_NAME')=='push' and event.get('ref')=='refs/heads/main','promotion requires main push')
        commit=event.get('after','')
        require(re.fullmatch(r'[0-9a-f]{40}',commit) and main['sha']==commit,'main moved after push')
        associated=api(root+'/commits/'+commit+'/pulls?per_page=100')
        matches=[p for p in associated if p.get('merged_at') and p.get('merge_commit_sha')==commit and p.get('base',{}).get('ref')=='main']
        require(len(matches)==1,'push must identify exactly one merged PR')
        pr=api(root+'/pulls/'+str(matches[0]['number']))
        require(pr['merged'] and pr['merge_commit_sha']==commit and pr['base']['ref']=='main' and pr['head']['repo']['full_name']==repo,'PR not merged from same repository at pushed commit')
        source=api(root+'/commits/'+commit)
        require(main['commit']['tree']['sha']==source['commit']['tree']['sha'],'main moved after merge')
        # Bounded discovery, fail closed if the exact run is not in this page.
        candidates=api(root+'/actions/runs?per_page=50')['workflow_runs']
    chosen=None
    for run in candidates:
        if run.get('status')!='completed' or run.get('conclusion')!='success':continue
        if run.get('path')!='.github/workflows/pages.yml' or run.get('repository',{}).get('full_name')!=repo:continue
        if pr and (run.get('event')!='pull_request' or run.get('head_sha')!=pr['head']['sha']):continue
        if not pr and run.get('event') not in {'pull_request','workflow_dispatch'}:continue
        arts=api(root+'/actions/runs/'+str(run['id'])+'/artifacts')['artifacts']
        for art in arts:
            if art['name']!='tested-release' or art['expired']:continue
            require(art['size_in_bytes']<=MAX_BYTES,'artifact limit')
            outer=api(root+'/actions/artifacts/'+str(art['id'])+'/zip',raw=True)
            digest=art.get('digest','')
            require(digest.startswith('sha256:') and sha(outer)==digest[7:],'artifact API digest mismatch or unavailable')
            nested=archive_members(outer)
            require(set(nested)=={'release.zip'},'unexpected artifact container')
            expected={'repository':repo,'run_id':run['id'],'tree':source['commit']['tree']['sha']}
            if pr:expected.update(pr=pr['number'],head=pr['head']['sha'],base=pr['base']['sha'])
            meta,files=verify_release(nested['release.zip'],expected)
            if not pr:
                if meta['pr']:
                    original=api(root+'/pulls/'+str(meta['pr']))
                    require(original['merged'] and original['merge_commit_sha']==commit and original['head']['sha']==meta['head'] and run['head_sha']==meta['head'],'restore candidate not merged at supplied commit')
                else:require(meta['commit']==commit and run['event']=='workflow_dispatch' and run['head_sha']==commit,'invalid main candidate')
            chosen=(run,art,meta,files);break
        if chosen:break
    require(chosen is not None,'no successful matching retained candidate; revalidate intentionally')
    run,art,meta,files=chosen
    if pr:check_snapshot(files)
    target=Path('verified-dist');require(not target.exists(),'verified-dist already exists')
    for name,b in files.items():
        p=target/name;p.parent.mkdir(parents=True,exist_ok=True);p.write_bytes(b)
    Path('release-guard.json').write_text(json.dumps({'main_sha':main['sha'],'source_commit':commit,'artifact':art['id'],'run':run['id']}))
    print('Verified',len(files),'files; source',commit,'artifact',art['id'])

def snapshot_files(data,record):
    require(sha(data)==record['archive_sha256'],'snapshot archive digest mismatch')
    members=archive_members(data)
    require('snapshot-evidence.json' in members,'missing snapshot evidence')
    evidence=json.loads(members.pop('snapshot-evidence.json'))
    require(evidence.get('origin')==record['origin'] and evidence.get('service_worker_version')==record['service_worker_version'],'snapshot identity mismatch')
    declared=evidence.get('files')
    require(isinstance(declared,dict) and declared,'invalid snapshot file list')
    require(set(members)=={'dist/'+n for n in declared},'unlisted snapshot file')
    files={}
    for name,info in declared.items():
        safe_name(name);b=members['dist/'+name]
        require(sha(b)==info['sha256'] and len(b)==info['bytes'],'snapshot file mismatch')
        files[name]=b
    require('index.html' in files and 'sw.js' in files,'missing snapshot entry/worker')
    return files

def source_identity():
    # Content identity, not a self-referential commit SHA. Includes every tracked
    # file except the two generated recovery files, including build config/tests.
    entries=git('ls-files','--stage','-z').split('\0')
    identity=[]
    for entry in entries:
        if not entry:continue
        header,name=entry.split('\t',1)
        mode,blob,stage=header.split()
        require(stage=='0' and mode in {'100644','100755'},'unsupported tracked entry')
        if name in {'recovery/known-good.json','recovery/known-good.zip'}:continue
        p=Path(name);require(not p.is_symlink() and p.is_file(),'missing/nonregular tracked source')
        identity.append([name,mode,sha(p.read_bytes())])
    require(identity,'empty tracked source')
    return sha(json.dumps(sorted(identity),ensure_ascii=True,separators=(',',':')).encode())

def current_snapshot():
    base=Path('recovery')
    require(not base.is_symlink() and not (base/'known-good.json').is_symlink() and not (base/'known-good.zip').is_symlink(),'symlink recovery source')
    record=json.loads((base/'known-good.json').read_text())
    require(record.get('schema')==2 and record.get('origin')=='https://shyalon.github.io/chemistry/','snapshot schema/origin mismatch; refresh from production dist')
    require(record.get('source_identity')==source_identity(),'snapshot source identity stale; refresh in this PR')
    data=(base/'known-good.zip').read_bytes()
    return record,snapshot_files(data,record)

def check_snapshot(files=None):
    record,saved=current_snapshot()
    actual=production_files() if files is None else files
    require(saved==actual,'snapshot differs from tested production output; refresh in this PR')
    print('Snapshot matches',len(saved),'tested production files and current tracked source')

def refresh_snapshot(files=None):
    # Explicit local preparation. CI never calls this and never silently fixes it.
    # dist/ is untracked and survives checkouts, so a pre-existing dist can belong
    # to a different source state (or a test-stub build); stamping from it once
    # recorded bytes the stamped source does not build. Require the worktree to
    # match the index, then rebuild production output from the staged source.
    # files= is a test seam (same shape as check_snapshot); real refreshes get
    # their bytes only from the guarded rebuild below.
    if files is None:
        require(subprocess.run(['git','diff','--quiet']).returncode==0,'unstaged changes; stage everything (git add -A) before refresh')
        require(git('ls-files','--others','--exclude-standard')=='','untracked files; stage or remove them before refresh')
        env=dict(os.environ);env.pop('BROWSER_TEST_STUB',None)
        require(subprocess.run(['./node_modules/.bin/vite','build'],env=env).returncode==0,'production build failed; refresh refuses to stamp a non-production or stale dist')
        files=production_files()
    identity=source_identity()
    worker=files['sw.js'].decode()
    version=re.search(r'const VERSION="([0-9a-f]+)";',worker)
    require(version is not None,'missing generated worker version')
    evidence={'origin':'https://shyalon.github.io/chemistry/','service_worker_version':version[1],
              'files':{n:{'bytes':len(b),'sha256':sha(b)} for n,b in sorted(files.items())}}
    archive=io.BytesIO()
    with zipfile.ZipFile(archive,'w',zipfile.ZIP_DEFLATED) as z:
        for name,b in sorted({'snapshot-evidence.json':json.dumps(evidence,sort_keys=True).encode(),**{'dist/'+n:b for n,b in files.items()}}.items()):
            info=zipfile.ZipInfo(name,date_time=(1980,1,1,0,0,0))
            info.compress_type=zipfile.ZIP_DEFLATED;info.external_attr=(stat.S_IFREG|0o644)<<16
            z.writestr(info,b)
    data=archive.getvalue()
    record={'schema':2,'archive_sha256':sha(data),'source_identity':identity,
            'origin':evidence['origin'],'service_worker_version':version[1],
            'provenance':'Prepared from production dist; exact bytes and tracked source must pass CI before promotion'}
    snapshot_files(data,record)
    base=Path('recovery');base.mkdir(exist_ok=True)
    require(not base.is_symlink() and not (base/'known-good.json').is_symlink() and not (base/'known-good.zip').is_symlink(),'symlink recovery target')
    (base/'known-good.zip').write_bytes(data)
    (base/'known-good.json').write_text(json.dumps(record,indent=2)+'\n')
    check_snapshot(files)
    print('Refreshed recovery files locally; review and commit in the same PR')

def prepare_snapshot(main,root):
    # Trusted current-main checkout. No rebuild, runtime URL, or historical
    # provenance claim. A current-source identity mismatch fails closed.
    require(git('rev-parse','HEAD')==main['sha'],'snapshot checkout is not current main')
    record,files=current_snapshot()
    target=Path('verified-dist');require(not target.exists(),'verified-dist already exists')
    for name,b in files.items():
        p=target/name;p.parent.mkdir(parents=True,exist_ok=True);p.write_bytes(b)
    Path('release-guard.json').write_text(json.dumps({'main_sha':main['sha'],'source_identity':record['source_identity'],'snapshot_sha256':record['archive_sha256']}))
    print('Verified current-source snapshot',record['service_worker_version'],'with',len(files),'files')


def recheck():
    guard=json.loads(Path('release-guard.json').read_text())
    main=api('/repos/'+os.environ['GITHUB_REPOSITORY']+'/commits/main')
    require(main['sha']==guard['main_sha'],'main changed before publication; stop')
    print('Main unchanged before publication')

def export_guard():
    recheck()
    guard=json.loads(Path('release-guard.json').read_text())
    commit=guard['main_sha']
    require(re.fullmatch(r'[0-9a-f]{40}',commit) and git('rev-parse','HEAD')==commit,'handoff checkout mismatch')
    with Path(os.environ['GITHUB_OUTPUT']).open('a') as f:f.write('main_sha='+commit+'\n')
    print('Handed off verified main',commit)

def publish_guard():
    commit=os.environ.get('EXPECTED_MAIN','');artifact=os.environ.get('EXPECTED_ARTIFACT','')
    require(re.fullmatch(r'[0-9a-f]{40}',commit) and re.fullmatch(r'[1-9][0-9]*',artifact),'invalid publication handoff')
    require(os.environ.get('GITHUB_REF')=='refs/heads/main' and os.environ.get('GITHUB_EVENT_NAME') in {'push','workflow_dispatch'},'publication requires trusted main event')
    require(git('rev-parse','HEAD')==commit,'publication checkout mismatch')
    root='/repos/'+os.environ['GITHUB_REPOSITORY'];run_id=os.environ['GITHUB_RUN_ID']
    require(re.fullmatch(r'[1-9][0-9]*',run_id),'invalid run')
    meta=api(root+'/actions/artifacts/'+artifact)
    require(str(meta.get('id'))==artifact and meta.get('name')=='github-pages' and not meta.get('expired'),'publication artifact identity mismatch')
    run=meta.get('workflow_run',{})
    require(str(run.get('id'))==run_id and run.get('head_sha')==os.environ['GITHUB_SHA'],'publication artifact is not from this exact run')
    listed=api(root+'/actions/runs/'+run_id+'/artifacts?per_page=100')['artifacts']
    matches=[a for a in listed if a.get('name')=='github-pages' and not a.get('expired')]
    require(len(matches)==1 and str(matches[0]['id'])==artifact,'publication artifact discovery ambiguous or missing')
    # Check last, after artifact metadata reads, just before deploy-pages.
    require(api(root+'/commits/main')['sha']==commit,'main changed before publication; stop')
    print('Verified exact same-run Pages artifact',artifact,'and unchanged main',commit)

if __name__=='__main__':
    try:
        require(len(sys.argv)==2 and sys.argv[1] in {'package','prepare','recheck','refresh-snapshot','check-snapshot','export-guard','publish-guard'},'invalid operation')
        globals()[sys.argv[1].replace('-','_')]()
    except (Stop,ValueError,KeyError,zipfile.BadZipFile) as e:
        print('STOP:',e,file=sys.stderr);sys.exit(1)
