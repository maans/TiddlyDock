const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const {deployLab}=require('./deploy.cjs'),{CLASP_VERSION}=require('../../scripts/release/deploy.cjs'),{FILES,sha256}=require('../../scripts/release/artifact.cjs');
const manifestFile=path.join(__dirname,'../../migration/appsscript.json'),base=JSON.parse(fs.readFileSync(manifestFile,'utf8'));
const env={APPS_SCRIPT_ID:'isolated_script_identifier',APPS_SCRIPT_DEPLOYMENT_ID:'AKfy_example_deployment_identifier',CLASPRC_JSON:'{"tokens":{"secret":"never-log-this"}}'};
function setup(t,{action='lab',fault,manifest={}}={}){
 const labDir=fs.mkdtempSync(path.join(os.tmpdir(),'lab-test-'));t.after(()=>fs.rmSync(labDir,{recursive:true,force:true}));
 fs.writeFileSync(labDir+'/Lab.js','lab');fs.writeFileSync(labDir+'/appsscript.json',JSON.stringify({...base,webapp:{access:'MYSELF'},...manifest}));
 const version=Object.fromEntries(FILES.map(n=>[n,n.endsWith('.json')?JSON.stringify(base):'original '+n]));
 let head={'Old.js':'x'},lists=0;const calls=[];
 const runner=args=>{
  if(args[0]==='--version')return CLASP_VERSION;
  const dir=JSON.parse(fs.readFileSync(args[3],'utf8')).rootDir,[cmd,...rest]=args.slice(7);calls.push(cmd);
  const write=files=>{for(const [n,c] of Object.entries(files))fs.writeFileSync(path.join(dir,n),c);return '{}';};
  if(cmd==='list-deployments')return JSON.stringify([{deploymentId:env.APPS_SCRIPT_DEPLOYMENT_ID,versionNumber:fault==='race'&&lists++?47:46}]);
  if(cmd==='show-file-status')return JSON.stringify({filesToPush:fs.readdirSync(dir).map(n=>path.join(dir,n))});
  if(cmd==='pull')return write(rest[0]==='--versionNumber'?version:fault==='readback'?{...head,'Lab.js':'other'}:head);
  if(cmd==='push'){head=Object.fromEntries(fs.readdirSync(dir).map(n=>[n,fs.readFileSync(path.join(dir,n),'utf8')]));return '{}';}
  throw Error('Unexpected command '+cmd);
 };
 return {calls,version,head:()=>head,run:(e=env)=>deployLab({target:{action,projectFingerprint:sha256(env.APPS_SCRIPT_ID)},labDir,manifestFile,env:e},runner)};
}
test('lab replaces HEAD only, after the version has been read, and creates nothing',t=>{const x=setup(t);assert.deepEqual(x.run(),{action:'lab',version:46,files:2});assert.deepEqual(Object.keys(x.head()).sort(),['Lab.js','appsscript.json']);assert.ok(x.calls.indexOf('pull')<x.calls.indexOf('push'));assert.ok(!x.calls.some(c=>/create|update|delete/.test(c)));});
test('restore puts back exactly the served version',t=>{const x=setup(t,{action:'restore'});x.run();assert.deepEqual(x.head(),x.version);});
test('another project, wider scopes or wider access are refused before any change',t=>{
 const x=setup(t);assert.throws(()=>x.run({...env,APPS_SCRIPT_ID:'production_script_identifier'}),/not the approved/);assert.equal(x.calls.length,0);
 for(const manifest of [{webapp:{access:'ANYONE'}},{oauthScopes:[...base.oauthScopes,'https://www.googleapis.com/auth/drive']}]){const y=setup(t,{manifest});assert.throws(()=>y.run(),/access or scopes/);assert.ok(!y.calls.includes('push'));}
});
test('wrong readback and changed deployment fail the run',t=>{
 const x=setup(t,{fault:'race'});assert.throws(()=>x.run(),/changed during/);const y=setup(t,{fault:'readback'});assert.throws(()=>y.run(),/mismatch/);
});
