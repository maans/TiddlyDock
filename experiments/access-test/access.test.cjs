const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),crypto=require('node:crypto');
const {build}=require('./build.cjs'),{publish,NAME}=require('./deploy.cjs'),{CLASP_VERSION}=require('../../scripts/release/deploy.cjs'),{sha256}=require('../../scripts/release/artifact.cjs');
const files=build({users:[sha256('owner@example.org'),sha256('member@example.org')],key:'0123456789abcdef'}),manifestFile=path.join(__dirname,'../../migration/appsscript.json');
function app(){
 const props=new Map(),drive=new Map();let user='owner@example.org',n=0,picked=new Set();const calls=[];
 const c=vm.createContext({Session:{getEffectiveUser:()=>({getEmail:()=>user})},ScriptApp:{getOAuthToken:()=>'secret'},LockService:{getScriptLock:()=>({tryLock:()=>true,releaseLock(){}})},
  Utilities:{DigestAlgorithm:{SHA_256:1},Charset:{UTF_8:1},computeDigest:(_,s)=>[...new Int8Array(crypto.createHash('sha256').update(s).digest())]},
  PropertiesService:{getScriptProperties:()=>({getProperty:k=>props.get(k)??null,setProperty:(k,v)=>props.set(k,v)})},
  HtmlService:{createHtmlOutput:h=>({html:h,setTitle(){return this;},addMetaTag(){return this;}})},
  UrlFetchApp:{fetch(url,o){
   const res=(code,v={})=>({getResponseCode:()=>code,getContentText:()=>JSON.stringify(v)}),u=new URL(url),id=u.pathname.split('/').pop();calls.push((o.method||'get')+' '+u.pathname);
   if(o.method==='post'){const id='File'+String(++n).padStart(10,'0');drive.set(id,{...JSON.parse(o.payload),by:user});return res(200,{id});}
   if(o.method==='patch')return res(200);
   const sees=i=>drive.get(i).by===user||picked.has(i);
   if(id==='files')return res(200,{files:[...drive].filter(([i,f])=>f.parents&&sees(i)).map(([i,f])=>({id:i,name:f.name}))});
   return res(drive.has(id)&&sees(id)?200:404,{id,trashed:!!drive.get(id)?.trashed});
  }}});
 vm.runInContext(files['Access.js'],c);return {c,calls,drive,as:x=>{user=x;},pick:i=>picked.add(i),props};
}
test('only the two accounts get in, and only the owner creates files',()=>{
 const x=app();x.c.accessSetup();x.as('stranger@example.org');
 for(const f of ['accessMeasure','accessSetup','accessAddLater','accessPicker'])assert.throws(()=>x.c[f](),/ikke med i testen/);
 assert.ok(!x.c.doGet().html.includes('<script>'));x.as('');assert.throws(()=>x.c.accessMeasure(),/ikke med/);
 x.as('member@example.org');for(const f of ['accessSetup','accessAddLater'])assert.throws(()=>x.c[f](),/Kun ejeren/);
});
test('measurement is read only and shows what each account can reach',()=>{
 const x=app(),first=x.c.accessSetup();assert.equal(first.files.length,2);assert.equal(x.c.accessSetup().files.length,2);assert.equal(x.c.accessAddLater().files[2].name,'Tilføjet senere 1.txt');
 x.as('member@example.org');x.calls.length=0;let r=x.c.accessMeasure();assert.deepEqual([...r.files].map(f=>f.info),[404,404,404]);assert.equal(r.folderCode,404);
 x.pick(JSON.parse(x.props.get('dock.access.0123456789abcdef')).files[1].id);r=x.c.accessMeasure();assert.deepEqual([...r.files].map(f=>f.content),[404,200,404]);assert.equal(r.listed.length,1);
 assert.ok(x.calls.every(c=>c.startsWith('get ')));
});
test('a deleted test folder is replaced, an existing one is kept',()=>{
 const x=app(),a=x.c.accessSetup();assert.equal(x.c.accessSetup().folder,a.folder);
 x.drive.get(a.folder).trashed=true;const b=x.c.accessSetup();assert.notEqual(b.folder,a.folder);assert.equal(b.files.length,2);assert.ok(b.files.every(f=>f.id));
});
function google({fail,existing}={}){
 let head={'Lab.js':'lab','appsscript.json':'{"a":1}'},version=46;const start=head,versions={},deployments=[{deploymentId:'AKfy_head_00000000'},{deploymentId:'AKfy_served_000000',versionNumber:46,description:'TiddlyDock deploy'},...(existing?[{deploymentId:'AKfy_access_000000',versionNumber:40,description:NAME}]:[])],log=[];
 const runner=args=>{
  if(args[0]==='--version')return CLASP_VERSION;
  const dir=JSON.parse(fs.readFileSync(args[3],'utf8')).rootDir,[cmd,...a]=args.slice(7);log.push(cmd);if(cmd===fail)throw Error('failed '+cmd);
  if(cmd==='list-deployments')return JSON.stringify(deployments);
  if(cmd==='pull'){for(const [n,t] of Object.entries(a.length?versions[a[1]]:head))fs.writeFileSync(path.join(dir,n),t);return '{}';}
  if(cmd==='push'){head=Object.fromEntries(fs.readdirSync(dir).map(n=>[n,fs.readFileSync(path.join(dir,n),'utf8')]));return '{}';}
  if(cmd==='create-version'){versions[++version]=head;return JSON.stringify({versionNumber:version});}
  if(cmd==='create-deployment'){const i=a.indexOf('--deploymentId'),v=Number(a[1]);let d=deployments.find(x=>x.deploymentId===a[i+1]&&i>=0);if(!d)deployments.push(d={deploymentId:'AKfy_access_000000',description:NAME});d.versionNumber=v;return JSON.stringify(d);}
  throw Error('Unexpected '+cmd);
 };
 const env={APPS_SCRIPT_ID:'isolated_script_identifier',CLASPRC_JSON:'{"a":1}'};
 return {run:(over={})=>publish({target:{projectFingerprint:sha256(env.APPS_SCRIPT_ID)},files,manifestFile,env,...over},runner),head:()=>head,start,deployments,log};
}
test('publishes at its own address, reuses it, and restores HEAD',()=>{
 for(const existing of [false,true]){const g=google({existing}),r=g.run();assert.equal(r.version,47);assert.match(r.url,/AKfy_access_000000\/exec$/);assert.deepEqual(g.head(),g.start);assert.equal(g.deployments[1].versionNumber,46);assert.equal(g.deployments.length,3);}
});
test('HEAD is restored when publishing fails; other projects and scopes are refused first',()=>{
 const g=google({fail:'create-deployment'});assert.throws(()=>g.run(),/failed/);assert.deepEqual(g.head(),g.start);
 const h=google();assert.throws(()=>h.run({target:{projectFingerprint:'x'}}),/not the approved/);
 const m=JSON.parse(files['appsscript.json']);m.oauthScopes.push('https://www.googleapis.com/auth/drive');assert.throws(()=>h.run({files:{...files,'appsscript.json':JSON.stringify(m)}}),/scopes/);assert.equal(h.log.length,0);
});
