const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const {spawnSync} = require('node:child_process');
const {FILES,sha256,verifyArtifact,environmentFiles,verifyRemote,verifyRecord} = require('./artifact.cjs');
const CLASP_VERSION = '3.4.1';
function runClasp(args,cwd) {
  const result = spawnSync('clasp',args,{cwd,encoding:'utf8',maxBuffer:20*1024*1024,timeout:180000,
    env:{...process.env,NO_COLOR:'1'}});
  if (result.error || result.status !== 0) throw Error('clasp operation failed; credentials and provider output have been withheld.');
  return result.stdout.trim();
}
function createConfig(work,scriptId,sourceDir,auth,fileNames=FILES) {
  fs.mkdirSync(work,{recursive:true,mode:0o700});
  const authFile = path.join(work,'.clasprc.json');
  fs.writeFileSync(authFile,auth,{mode:0o600});
  const config = path.join(work,'.clasp.json');
  fs.writeFileSync(config,JSON.stringify({scriptId,rootDir:sourceDir}),{mode:0o600});
  const ignore = path.join(work,'.claspignore');
  fs.writeFileSync(ignore,'**/**\n' + fileNames.map(name=>'!'+name).join('\n')+'\n');
  return ['--auth',authFile,'--project',config,'--ignore',ignore,'--json'];
}
async function deploy(options,runner=runClasp) {
  const {artifact,environment,operation='deploy',receipt,recordDir,expectedCommit,browserConfirmed=false} = options;
  const env = options.env || process.env;
  if (!['test','production'].includes(environment) || !['deploy','rollback'].includes(operation)) throw Error('Invalid deployment mode.');
  if (environment === 'production' && env.ALLOW_PRODUCTION_RELEASE !== 'true') throw Error('Production release is not enabled.');
  const manifest = verifyArtifact(artifact,expectedCommit);
  if (environment === 'production' || operation === 'rollback') verifyRecord(receipt,manifest,environment,operation,browserConfirmed);
  const scriptId = env.APPS_SCRIPT_ID || '', deploymentId = env.APPS_SCRIPT_DEPLOYMENT_ID || '';
  if (!/^[A-Za-z0-9_-]{10,200}$/.test(scriptId) || !/^AKfy[A-Za-z0-9_-]{10,200}$/.test(deploymentId)) throw Error('Missing or invalid target configuration.');
  const fingerprint = sha256(scriptId);
  if (environment === 'production' && operation === 'deploy' && receipt.projectFingerprint === fingerprint) throw Error('Production and test projects must be distinct.');
  if (operation === 'rollback' && receipt.projectFingerprint !== fingerprint) throw Error('Rollback receipt belongs to a different project.');
  const auth = env.CLASPRC_JSON || '';
  try {const value=JSON.parse(auth);if(!value || typeof value !== 'object' || Array.isArray(value))throw Error();}
  catch (_) {throw Error('Missing or invalid CLASPRC_JSON secret.');}
  if (runner(['--version'],process.cwd()) !== CLASP_VERSION) throw Error('Unexpected clasp version.');
  const access=operation==='rollback' ? receipt.webappAccess || (environment==='test'?'MYSELF':'ANYONE') :
    environment==='test' ? env.TEST_WEBAPP_ACCESS : undefined;
  const files = environmentFiles(artifact,environment,access);
  fs.mkdirSync(recordDir,{recursive:true});
  const work = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(),'tiddlydock-deploy-')));
  let record = {schema:1,state:'not-published',environment,operation,commit:manifest.commit,
    artifactDigest:manifest.digest,projectFingerprint:fingerprint,browserVerification:'pending',
    webappAccess:JSON.parse(files['appsscript.json']).webapp.access,
    runId:env.GITHUB_RUN_ID || null};
  const saveRecord = () => fs.writeFileSync(path.join(recordDir,'deployment-record.json'),JSON.stringify(record,null,2)+'\n');
  try {
    const sourceDir = path.join(work,'src');
    fs.mkdirSync(sourceDir);
    for (const [name,content] of Object.entries(files)) fs.writeFileSync(path.join(sourceDir,name),content);
    const prefix = createConfig(work,scriptId,sourceDir,auth,Object.keys(files));
    const command = (...args) => JSON.parse(runner([...prefix,...args],work));
    const findDeployment = () => {
      const list = command('list-deployments');
      if (!Array.isArray(list)) throw Error('Invalid deployment listing.');
      const item = list.find(x=>x.deploymentId===deploymentId);
      if (!item || !Number.isSafeInteger(item.versionNumber) || item.versionNumber < 1) throw Error('Configured existing versioned deployment was not found.');
      return item;
    };
    const previous = findDeployment();
    record.previousVersion = previous.versionNumber;
    const status = command('show-file-status');
    const selected = (status.filesToPush || []).map(file=>path.relative(sourceDir,path.resolve(work,file))).sort();
    if (JSON.stringify(selected) !== JSON.stringify(Object.keys(files).sort())) throw Error('clasp selected files outside the app allowlist.');
    saveRecord();
    function checkVersion(version) {
      const verifyDir = fs.mkdtempSync(path.join(work,'verify-'));
      const remoteDir = path.join(verifyDir,'src');
      fs.mkdirSync(remoteDir);
      const verifyPrefix = createConfig(verifyDir,scriptId,remoteDir,auth,Object.keys(files));
      JSON.parse(runner([...verifyPrefix,'pull','--versionNumber',String(version)],verifyDir));
      verifyRemote(remoteDir,files);
    }
    let version;
    if (operation === 'rollback') {
      version = receipt.version;
      checkVersion(version); // Validate target before touching HEAD or published code.
    }
    command('push','--force');
    if (operation === 'deploy') {
      version = command('create-version','TiddlyDock git:' + manifest.commit).versionNumber;
      if (!Number.isSafeInteger(version) || version < 1) throw Error('Google did not return a valid version number.');
      checkVersion(version);
    }
    record.version = version;
    record.uploadedManifestSha256 = sha256(files['appsscript.json']);
    saveRecord();
    if (findDeployment().versionNumber !== previous.versionNumber) throw Error('Deployment changed outside this workflow; publication stopped.');
    const updated = command('update-deployment',deploymentId,'--versionNumber',String(version),
      '--description','TiddlyDock ' + operation + ' git:' + manifest.commit);
    if (updated.deploymentId !== deploymentId || updated.versionNumber !== version) throw Error('Unexpected deployment update response.');
    // Deployment listings may briefly show the replaced version after a successful update.
    // Retry reads only; never repeat the mutation to hide an uncertain outcome.
    const pause=options.pause || (ms=>new Promise(resolve=>setTimeout(resolve,ms)));
    let confirmed=false;
    record.confirmationVersions=[];
    const delays=[1000,2000,4000,8000,15000];
    for (let attempt=0;attempt<=delays.length;attempt++) {
      const observed=findDeployment().versionNumber;
      record.confirmationVersions.push(observed);
      if (observed===version) {confirmed=true;break;}
      if (attempt<delays.length) await pause(delays[attempt]);
    }
    if (!confirmed) throw Error('Published version was not confirmed.');
    record.state = 'published-api-verified';
    record.publishedAt = new Date().toISOString();
    saveRecord();
    return record;
  } catch (error) {
    record.state = 'failed';
    saveRecord();
    throw error;
  } finally {fs.rmSync(work,{recursive:true,force:true});}
}
if (require.main === module) {
  const env = process.env;
  let receipt;
  if (env.INPUT_RECEIPT) receipt=JSON.parse(fs.readFileSync(env.INPUT_RECEIPT,'utf8'));
  deploy({artifact:env.RELEASE_ARTIFACT,environment:env.DEPLOY_ENVIRONMENT,operation:env.DEPLOY_OPERATION,
    receipt,recordDir:env.DEPLOY_RECORD_DIR,expectedCommit:env.EXPECTED_COMMIT,
    browserConfirmed:env.BROWSER_TESTED==='true'}).then(record=>{
      console.log('Published and read back Apps Script version ' + record.version + ' for git:' + record.commit + '. Browser check pending.');
      if (env.GITHUB_STEP_SUMMARY) fs.appendFileSync(env.GITHUB_STEP_SUMMARY,
        '### Apps Script ' + record.environment + '\n\nCommit: `' + record.commit + '`\n\nVersion: ' + record.version +
        '\n\nCode and deployment were verified through the API. Authenticated browser check remains required.\n');
    }).catch(error=>{console.error(error.message);process.exitCode=1;});
}
module.exports = {deploy,runClasp,createConfig,CLASP_VERSION};
