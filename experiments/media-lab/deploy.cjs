// Puts the lab in the test project's HEAD, or restores HEAD from the version
// that the test deployment serves. Never creates a version or touches a
// deployment, so every /exec address keeps running the same code.
const fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const {runClasp,createConfig,CLASP_VERSION}=require('../../scripts/release/deploy.cjs');
const {FILES,sha256,verifyRemote}=require('../../scripts/release/artifact.cjs');
const scopes=text=>JSON.stringify([...JSON.parse(text).oauthScopes].sort());
function deployLab({target,labDir,manifestFile,env=process.env},runner=runClasp){
 const {APPS_SCRIPT_ID:scriptId='',APPS_SCRIPT_DEPLOYMENT_ID:deploymentId='',CLASPRC_JSON:auth=''}=env;
 if(!['lab','restore'].includes(target.action))throw Error('Unknown lab action.');
 if(!/^[A-Za-z0-9_-]{10,200}$/.test(scriptId)||!/^AKfy[A-Za-z0-9_-]{10,200}$/.test(deploymentId))throw Error('Missing or invalid target configuration.');
 // The one known test project, whatever the environment happens to contain.
 if(sha256(scriptId)!==target.projectFingerprint)throw Error('This is not the approved test project.');
 try{if(!JSON.parse(auth).constructor)throw 0;}catch(_){throw Error('Missing or invalid CLASPRC_JSON secret.');}
 if(runner(['--version'],process.cwd())!==CLASP_VERSION)throw Error('Unexpected clasp version.');
 const work=fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(),'media-lab-')));
 try{
  const folder=name=>{const dir=path.join(work,name),src=path.join(dir,'src');fs.mkdirSync(src,{recursive:true});return {dir,src};};
  const run=(at,names,...args)=>runner([...createConfig(at.dir,scriptId,at.src,auth,names),...args],at.dir);
  const pull=(name,names,...args)=>{const at=folder(name);run(at,names,'pull',...args);return at.src;};
  const probe=folder('probe');
  const live=()=>{
   const item=JSON.parse(run(probe,FILES,'list-deployments')).find(x=>x.deploymentId===deploymentId);
   if(!item||!Number.isSafeInteger(item.versionNumber)||item.versionNumber<1)throw Error('Versioned test deployment not found.');
   return item.versionNumber;
  };
  const version=live(),files={};
  // Always prove that the way back works before HEAD is changed.
  const original=pull('original',FILES,'--versionNumber',String(version));
  for(const name of FILES)files[name]=fs.readFileSync(path.join(original,name),'utf8');
  verifyRemote(original,files);
  const wanted={};
  if(target.action==='restore')Object.assign(wanted,files);
  else{
   for(const name of ['Lab.js','appsscript.json'])wanted[name]=fs.readFileSync(path.join(labDir,name),'utf8');
   const manifest=JSON.parse(wanted['appsscript.json']);
   if(manifest.webapp.access!=='MYSELF'||scopes(wanted['appsscript.json'])!==scopes(fs.readFileSync(manifestFile,'utf8')))throw Error('Lab manifest has other access or scopes than approved.');
  }
  const names=Object.keys(wanted).sort(),at=folder('push');
  for(const name of names)fs.writeFileSync(path.join(at.src,name),wanted[name]);
  const selected=(JSON.parse(run(at,names,'show-file-status')).filesToPush||[]).map(f=>path.relative(at.src,path.resolve(at.dir,f))).sort();
  if(JSON.stringify(selected)!==JSON.stringify(names))throw Error('clasp selected unexpected files.');
  run(at,names,'push','--force');
  verifyRemote(pull('check',['**/*']),wanted);
  if(live()!==version)throw Error('The versioned deployment changed during this run.');
  return {action:target.action,version,files:names.length};
 }finally{fs.rmSync(work,{recursive:true,force:true});}
}
if(require.main===module){
 try{
  const r=deployLab({target:JSON.parse(fs.readFileSync(path.join(__dirname,'target.json'),'utf8')),labDir:process.env.LAB_DIR,manifestFile:path.join(__dirname,'../../migration/appsscript.json')});
  const text=r.action==='lab'?`Media Lab is in HEAD of the test project. Version ${r.version} is still served at /exec.`:`HEAD of the test project is restored from version ${r.version} (${r.files} files, read back and compared).`;
  console.log(text);if(process.env.GITHUB_STEP_SUMMARY)fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY,'### Media Lab\n\n'+text+'\n');
 }catch(error){console.error(error.message);process.exitCode=1;}
}
module.exports={deployLab};
