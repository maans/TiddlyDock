const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const os=require('node:os');
const vm=require('node:vm');
const path=require('node:path');
const {build}=require('../scripts/release/build.cjs');
const {deploy,CLASP_VERSION}=require('../scripts/release/deploy.cjs');
const {FILES,sha256,digestFiles,verifyArtifact,environmentFiles,verifyRecord,verifyRemote}=require('../scripts/release/artifact.cjs');
const {validateRun}=require('../scripts/release/input.cjs');
const root=path.resolve(__dirname,'..'), commit='a'.repeat(40);
function fixture(t) {
  const work=fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(),'dock-release-test-')));
  t.after(()=>fs.rmSync(work,{recursive:true,force:true}));
  const artifact=path.join(work,'artifact'),recordDir=path.join(work,'record');
  const manifest=build({root,output:artifact,commit});
  const env={APPS_SCRIPT_ID:'isolated_script_identifier',APPS_SCRIPT_DEPLOYMENT_ID:'AKfy_example_deployment_identifier',CLASPRC_JSON:'{"tokens":{"secret":"never-log-this"}}'};
  return {work,artifact,manifest,recordDir,environment:'test',expectedCommit:commit,env};
}
function fake(options, fault) {
  const calls=[],tempDirs=[];
  let published=7,lists=0,pushedFiles;
  const access=options.operation==='rollback' ? options.receipt.webappAccess || (options.environment==='test'?'MYSELF':'ANYONE') :
    options.environment==='test' ? options.env.TEST_WEBAPP_ACCESS : undefined;
  const files=environmentFiles(options.artifact,options.environment,access),names=Object.keys(files).sort();
  const runner=(args,cwd)=>{
    if(args[0]==='--version')return CLASP_VERSION;
    const cmd=args[7]; calls.push(cmd);tempDirs.push(cwd);
    const config=JSON.parse(fs.readFileSync(args[3],'utf8'));
    assert.equal(fs.statSync(args[1]).mode & 0o777,0o600);
    switch(cmd){
      case 'list-deployments':
        lists++;
        return JSON.stringify(fault==='missing' ? [] : [{deploymentId:options.env.APPS_SCRIPT_DEPLOYMENT_ID,versionNumber:fault==='race' && lists===2?88:((fault==='eventual' && lists===3) || (fault==='never-confirm' && lists>=3))?7:published}]);
      case 'show-file-status':return JSON.stringify({filesToPush:[...names.map(n=>path.join(config.rootDir,n)),...(fault==='extra'?['unwanted.js']:[])]});
      case 'push':pushedFiles=Object.fromEntries(names.map(n=>[n,fs.readFileSync(path.join(config.rootDir,n),'utf8')]));return JSON.stringify(names);
      case 'create-version':return JSON.stringify({versionNumber:8});
      case 'pull':
        for(const [name,content]of Object.entries(files))fs.writeFileSync(path.join(config.rootDir,name),content+(fault==='corrupt' && name==='Kode.js'?'bad':''));
        return JSON.stringify({pulledFiles:names});
      case 'update-deployment':published=Number(args[10]);return JSON.stringify({deploymentId:options.env.APPS_SCRIPT_DEPLOYMENT_ID,versionNumber:published});
      default:throw Error('Unexpected fake command '+cmd);
    }
  };
  return {runner,calls,tempDirs,get pushedFiles(){return pushedFiles;}};
}
function receipt(f,environment='test') {
  return {schema:1,state:'published-api-verified',commit,artifactDigest:f.manifest.digest,version:4,
    environment,projectFingerprint:sha256(f.env.APPS_SCRIPT_ID)};
}
test('release artifact is deterministic, complete and free of private config',t=>{
  const f=fixture(t),other=path.join(f.work,'second');
  assert.deepEqual(build({root,output:other,commit}),f.manifest);
  assert.equal(FILES.length,11);
  const runtime={};vm.runInNewContext(fs.readFileSync(path.join(other,'App.js'),'utf8'),runtime);
  assert.equal(typeof runtime.dockEnsureCompanion,'function');assert.equal(typeof runtime.dockCreateWiki,'function');assert.equal(typeof runtime.dockCreateStatus,'function');
  assert.equal(JSON.parse(fs.readFileSync(path.join(other,'appsscript.json'))).timeZone,'Europe/Berlin');
  assert.match(fs.readFileSync(path.join(other,'Kode.js'),'utf8'),new RegExp('git:'+commit));
  assert.equal(JSON.parse(fs.readFileSync(path.join(other,'appsscript.json'))).webapp,undefined);
  assert.equal(environmentFiles(other,'test')['appsscript.json'].includes('MYSELF'),true);
  assert.equal(environmentFiles(other,'production')['appsscript.json'].includes('ANYONE'),true);
});
test('artifact rejects extra files, changed bytes and different approved commit',t=>{
  const f=fixture(t);
  assert.throws(()=>verifyArtifact(f.artifact,'b'.repeat(40)),/approved commit/);
  const extra=path.join(f.artifact,'credentials.json');fs.writeFileSync(extra,'{}');
  assert.throws(()=>verifyArtifact(f.artifact),/allowlist/);fs.unlinkSync(extra);
  fs.appendFileSync(path.join(f.artifact,'Kode.js'),' ');
  assert.throws(()=>verifyArtifact(f.artifact),/checksum/);
});
test('deploy reads immutable version back before changing existing URL; cleans secrets',async t=>{
  const f=fixture(t),mock=fake(f);const record=await deploy(f,mock.runner);
  assert.deepEqual(mock.calls,['list-deployments','show-file-status','push','create-version','pull','list-deployments','update-deployment','list-deployments']);
  assert.equal(record.state,'published-api-verified');assert.equal(record.previousVersion,7);assert.equal(record.version,8);
  assert.equal(record.browserVerification,'pending');
  assert.deepEqual(mock.pushedFiles,environmentFiles(f.artifact,'test'));
  for(const dir of mock.tempDirs)assert.equal(fs.existsSync(dir),false);
  const saved=fs.readFileSync(path.join(f.recordDir,'deployment-record.json'),'utf8');
  for(const secret of [f.env.APPS_SCRIPT_ID,f.env.APPS_SCRIPT_DEPLOYMENT_ID,'never-log-this'])assert.equal(saved.includes(secret),false);
});
for(const fault of ['missing','extra','corrupt','race'])test('publication stops for '+fault,async t=>{
  const f=fixture(t),mock=fake(f,fault);
  await assert.rejects(deploy(f,mock.runner));assert.equal(mock.calls.includes('update-deployment'),false);
  for(const dir of mock.tempDirs)assert.equal(fs.existsSync(dir),false);
  const saved=JSON.parse(fs.readFileSync(path.join(f.recordDir,'deployment-record.json'),'utf8'));assert.equal(saved.state,'failed');
});
test('rollback verifies old version before restoring HEAD and repoints existing deployment',async t=>{
  const f=fixture(t);f.operation='rollback';f.receipt=receipt(f);const mock=fake(f);
  const record=await deploy(f,mock.runner);
  assert.equal(record.version,4);
  assert.deepEqual(mock.calls,['list-deployments','show-file-status','pull','push','list-deployments','update-deployment','list-deployments']);
});
test('production needs enabled flag, matching test artifact, browser acceptance and a distinct project',async t=>{
  const f=fixture(t);f.environment='production';f.receipt=receipt(f);const mock=fake(f);
  await assert.rejects(deploy(f,mock.runner),/not enabled/);
  f.env.ALLOW_PRODUCTION_RELEASE='true';
  await assert.rejects(deploy(f,mock.runner),/browser approval/);
  f.browserConfirmed=true;
  await assert.rejects(deploy(f,mock.runner),/distinct/);
  f.env.APPS_SCRIPT_ID='separate_production_script';
  const record=await deploy(f,mock.runner);assert.equal(record.state,'published-api-verified');
});
test('rollback cannot use another project or environment receipt',async t=>{
  const f=fixture(t);f.operation='rollback';f.receipt=receipt(f);f.receipt.projectFingerprint='f'.repeat(64);
  await assert.rejects(deploy(f,()=>{throw Error('must not call clasp');}),/different project/);
  f.receipt=receipt(f,'production');
  assert.throws(()=>verifyRecord(f.receipt,f.manifest,'test','rollback',false),/wrong environment/);
});
test('source artifact run must be successful, manual, main and from this workflow/repository',()=>{
  const good={repository:{full_name:'maans/TiddlyDock'},event:'workflow_dispatch',head_branch:'main',status:'completed',conclusion:'success',path:'.github/workflows/deploy.yml'};
  assert.equal(validateRun(good,'maans/TiddlyDock'),good);
  for(const patch of [{event:'pull_request'},{head_branch:'feature'},{conclusion:'failure'},{path:'.github/workflows/test.yml'},{repository:{full_name:'other/repo'}}])
    assert.throws(()=>validateRun({...good,...patch},'maans/TiddlyDock'));
});

test('Google manifest formatting may vary; scopes and access may not',t=>{
  const f=fixture(t),files=environmentFiles(f.artifact,'test'),remote=path.join(f.work,'remote');fs.mkdirSync(remote);
  for(const [name,content]of Object.entries(files))fs.writeFileSync(path.join(remote,name),content);
  const manifest=JSON.parse(files['appsscript.json']);
  fs.writeFileSync(path.join(remote,'appsscript.json'),JSON.stringify(Object.fromEntries(Object.entries(manifest).reverse())));
  verifyRemote(remote,files);
  manifest.webapp.access='ANYONE';
  fs.writeFileSync(path.join(remote,'appsscript.json'),JSON.stringify(manifest));
  assert.throws(()=>verifyRemote(remote,files),/content mismatch/);
});

test('eventually consistent deployment listing is retried without repeating update',async t=>{
 const f=fixture(t),mock=fake(f,'eventual'),pauses=[];f.pause=async ms=>pauses.push(ms);
 const result=await deploy(f,mock.runner);
 assert.equal(result.state,'published-api-verified');assert.deepEqual(pauses,[1000]);
 assert.equal(mock.calls.filter(x=>x==='update-deployment').length,1);
});
test('persistently unconfirmed deployment stays failed after bounded reads',async t=>{
 const f=fixture(t),mock=fake(f,'never-confirm'),pauses=[];f.pause=async ms=>pauses.push(ms);
 await assert.rejects(deploy(f,mock.runner),/not confirmed/);
 assert.deepEqual(pauses,[1000,2000,4000,8000,15000]);assert.equal(mock.calls.filter(x=>x==='update-deployment').length,1);
 const saved=JSON.parse(fs.readFileSync(path.join(f.recordDir,'deployment-record.json')));assert.equal(saved.state,'failed');
});

// Without these a release could not be rolled back to one from before the media part.
test('current tooling still accepts and restores the nine-file release format',async t=>{
 const f=fixture(t),m=f.manifest;
 for(const name of ['Media.js','MediaPage.js']){fs.unlinkSync(path.join(f.artifact,name));delete m.files[name];}
 m.schema=2;m.digest=digestFiles(m.files);fs.writeFileSync(path.join(f.artifact,'release-manifest.json'),JSON.stringify(m));
 assert.equal(Object.keys(verifyArtifact(f.artifact).files).length,9);
 f.operation='rollback';f.receipt=receipt(f);const mock=fake(f);
 const record=await deploy(f,mock.runner);assert.equal(record.version,4);assert.equal(Object.keys(mock.pushedFiles).length,9);
});
test('current tooling still accepts and restores the original seven-file release format',async t=>{
 const f=fixture(t),m=f.manifest;
 for(const name of ['App.js','Browser.js','Media.js','MediaPage.js']){fs.unlinkSync(path.join(f.artifact,name));delete m.files[name];}
 m.schema=1;m.digest=digestFiles(m.files);fs.writeFileSync(path.join(f.artifact,'release-manifest.json'),JSON.stringify(m));
 assert.equal(Object.keys(verifyArtifact(f.artifact).files).length,7);
 f.operation='rollback';f.receipt=receipt(f);const mock=fake(f);
 const record=await deploy(f,mock.runner);assert.equal(record.version,4);assert.equal(Object.keys(mock.pushedFiles).length,7);
});


test('test access remains owner-only unless explicitly configured',async t=>{
 const f=fixture(t),mock=fake(f),record=await deploy(f,mock.runner);
 assert.equal(record.webappAccess,'MYSELF');
});
test('approved signed-in test access is recorded in the verified release',async t=>{
 const f=fixture(t);f.env.TEST_WEBAPP_ACCESS='ANYONE';const mock=fake(f),record=await deploy(f,mock.runner);
 assert.equal(record.webappAccess,'ANYONE');
 assert.equal(JSON.parse(mock.pushedFiles['appsscript.json']).webapp.access,'ANYONE');
});
for(const access of ['MYSELF','ANYONE'])test('rollback preserves recorded access '+access+' despite current configuration',async t=>{
 const f=fixture(t);f.operation='rollback';f.receipt={...receipt(f),webappAccess:access};
 f.env.TEST_WEBAPP_ACCESS=access==='ANYONE'?'MYSELF':'ANYONE';const mock=fake(f),record=await deploy(f,mock.runner);
 assert.equal(record.webappAccess,access);
 assert.equal(JSON.parse(mock.pushedFiles['appsscript.json']).webapp.access,access);
});
test('invalid or anonymous webapp access cannot reach the deployment command',async t=>{
 const f=fixture(t);f.env.TEST_WEBAPP_ACCESS='ANYONE_ANONYMOUS';const mock=fake({...f,env:{...f.env,TEST_WEBAPP_ACCESS:'MYSELF'}});
 await assert.rejects(deploy(f,mock.runner),/access/);assert.equal(mock.calls.length,0);
 assert.throws(()=>environmentFiles(f.artifact,'production','MYSELF'),/access/);
});
