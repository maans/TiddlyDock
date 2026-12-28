// Publishes the access test at its own address in the test project. HEAD is put
// back afterwards, and every existing deployment must be unchanged at the end.
const fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const {runClasp,createConfig,CLASP_VERSION}=require('../../scripts/release/deploy.cjs');
const {sha256,verifyRemote}=require('../../scripts/release/artifact.cjs');
const NAME='TiddlyDock access test (two accounts)';
const scopes=text=>JSON.stringify([...JSON.parse(text).oauthScopes].sort());
function publish({name=NAME,target,files,manifestFile,env=process.env},runner=runClasp){
 const {APPS_SCRIPT_ID:scriptId='',CLASPRC_JSON:auth=''}=env;
 if(!/^[A-Za-z0-9_-]{10,200}$/.test(scriptId)||sha256(scriptId)!==target.projectFingerprint)throw Error('This is not the approved test project.');
 try{if(!JSON.parse(auth).constructor)throw 0;}catch(_){throw Error('Missing or invalid CLASPRC_JSON secret.');}
 const manifest=JSON.parse(files['appsscript.json']);
 if(manifest.webapp.executeAs!=='USER_ACCESSING'||scopes(files['appsscript.json'])!==scopes(fs.readFileSync(manifestFile,'utf8')))throw Error('Manifest differs from the approved scopes.');
 if(runner(['--version'],process.cwd())!==CLASP_VERSION)throw Error('Unexpected clasp version.');
 const work=fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(),'access-test-')));let n=0;
 try{
  const folder=()=>{const dir=path.join(work,String(++n)),src=path.join(dir,'src');fs.mkdirSync(src,{recursive:true});return {dir,src};};
  const run=(at,names,...args)=>runner([...createConfig(at.dir,scriptId,at.src,auth,names),...args],at.dir);
  const pull=(...args)=>{const at=folder();run(at,['**/*'],'pull',...args);return at.src;};
  const read=dir=>Object.fromEntries(fs.readdirSync(dir).filter(x=>!x.startsWith('.')).map(x=>[x,fs.readFileSync(path.join(dir,x),'utf8')]));
  const push=wanted=>{const at=folder(),names=Object.keys(wanted);for(const x of names)fs.writeFileSync(path.join(at.src,x),wanted[x]);run(at,names,'push','--force');verifyRemote(pull(),wanted);};
  const list=()=>JSON.parse(run(folder(),['**/*'],'list-deployments')).map(x=>({id:x.deploymentId,version:x.versionNumber??null,name:x.description||''}));
  const before=list(),mine=before.filter(x=>x.name===name),head=read(pull());
  if(mine.length>1||!Object.keys(head).includes('appsscript.json'))throw Error('Unexpected project state.');
  let result;
  try{
   push(files);
   const version=JSON.parse(run(folder(),['**/*'],'create-version',name)).versionNumber;
   if(!Number.isSafeInteger(version)||version<1)throw Error('No valid version number.');
   verifyRemote(pull('--versionNumber',String(version)),files);
   const made=JSON.parse(run(folder(),['**/*'],'create-deployment','--versionNumber',String(version),'--description',name,...(mine.length?['--deploymentId',mine[0].id]:[])));
   if(!/^AKfy[A-Za-z0-9_-]{10,200}$/.test(made.deploymentId||'')||made.versionNumber!==version||mine.length&&made.deploymentId!==mine[0].id)throw Error('Unexpected deployment response.');
   result={version,url:'https://script.google.com/macros/s/'+made.deploymentId+'/exec'};
  }finally{push(head);}
  const others=x=>JSON.stringify(x.filter(d=>d.name!==name).sort((a,b)=>a.id<b.id?-1:1));
  if(others(list())!==others(before))throw Error('Another deployment changed during this run.');
  return result;
 }finally{fs.rmSync(work,{recursive:true,force:true});}
}
if(require.main===module){
 try{
  const read=x=>fs.readFileSync(path.join(process.env.ACCESS_DIR,x),'utf8');
  const r=publish({target:JSON.parse(fs.readFileSync(path.join(__dirname,'target.json'),'utf8')),files:{'Access.js':read('Access.js'),'appsscript.json':read('appsscript.json')},manifestFile:path.join(__dirname,'../../migration/appsscript.json')});
  // The address is not a secret: the server admits two accounts only.
  const text='Access test version '+r.version+': '+r.url;
  console.log(text);if(process.env.GITHUB_STEP_SUMMARY)fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY,'### Access test\n\n'+text+'\n');
 }catch(error){console.error(error.message);process.exitCode=1;}
}
module.exports={publish,NAME};
