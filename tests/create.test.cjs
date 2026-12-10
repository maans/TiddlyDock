const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const {harness,html,hash}=require('./helpers/drive-harness.cjs');
const requestId='12345678-1234-1234-1234-123456789abc',folderId='selected-folder-12345';
function creation(options={}) {
 const h=harness(),files=new Map(),users=new Map(),calls=[];let email='owner@example.invalid',serial=0,postCount=0,failed=false;
 h.context.Session.getEffectiveUser=()=>({getEmail:()=>email});
 h.context.PropertiesService.getUserProperties=()=>{
  if(!users.has(email))users.set(email,new Map());const props=users.get(email);
  return {getProperty:key=>props.get(key)||null,setProperty(key,value){if(options.propertyFailure)throw Error('Storage unavailable');props.set(key,value);}};
 };
 h.context.UrlFetchApp.fetch=(url,opts)=>{
  calls.push({url,method:opts.method});let code=200,data;
  if(url.includes('/generateIds?'))data={ids:['reserved-new-wiki-'+(++serial)]};
  else if(opts.method==='post') {
   postCount++;
   const boundary=opts.contentType.split('boundary=')[1],parts=opts.payload.split('--'+boundary);
   const meta=JSON.parse(parts[1].split('\r\n\r\n')[1].trim());
   const content=parts[2].slice(parts[2].indexOf('\r\n\r\n')+4,-2);
   assert.equal(meta.mimeType,'text/html');assert.equal(meta.parents[0],folderId);
   assert.ok([...users.get(email).values()].some(v=>JSON.parse(v).fileId===meta.id),'Reserved ID must be durable before POST');
   if(options.failBeforePost&&!failed){failed=true;throw Error('Network failed before transfer');}
   if(files.has(meta.id)){code=409;data={};}
   else {
    data={...meta,trashed:false,size:String(Buffer.byteLength(content)),sha256Checksum:options.wrongSha?'a'.repeat(64):hash(content)};
    files.set(meta.id,{meta:data,content});
    if(options.lostAck&&!failed){failed=true;throw Error('Lost ACK after accepted create');}
    if(options.conflictResponse)code=409;
    if(options.noUploadSha)data={...data,sha256Checksum:undefined};
   }
  } else {
   const id=decodeURIComponent(new URL(url).pathname.split('/').pop());
   if(id===folderId)data={id,mimeType:'application/vnd.google-apps.folder',trashed:false,capabilities:{canAddChildren:!options.readOnlyFolder}};
   else if(files.has(id))data=files.get(id).meta;
   else {code=404;data={};}
  }
  return {getResponseCode:()=>code,getContentText:()=>JSON.stringify(data)};
 };
 for(const source of ['src/Browser.js','src/App.js','src/Create.js'])vm.runInContext(fs.readFileSync(path.join(__dirname,'..',source),'utf8'),h.context);
 const request={requestId,folderId,name:'Min æøå wiki.html',encoding:'plain',data:html.replace('xxx','ÆØÅ 🎵')};
 return {...h,request,files,users,calls,setEmail:e=>{email=e;},posts:()=>postCount,ids:()=>serial};
}
test('new wiki uses selected folder, exact Unicode bytes and a durable reserved ID',()=>{
 const h=creation(),r=h.context.dockCreateWiki(h.request);
 assert.equal(r.ok,true);assert.equal(h.files.size,1);assert.equal(h.posts(),1);assert.equal(h.ids(),1);
 assert.equal(h.files.get(r.fileId).content,h.request.data);
 assert.equal(h.files.get(r.fileId).meta.sha256Checksum,hash(h.request.data));
 assert.match(r.url,/authuser=owner%40example.invalid&fileId=reserved-new-wiki-1/);
 assert.equal(h.calls.some(c=>c.method==='patch'),false);
});
test('repeated click returns same created file and never overwrites later edits',()=>{
 const h=creation(),a=h.context.dockCreateWiki(h.request);
 const file=h.files.get(a.fileId);file.content='A subsequent user edit';file.meta.sha256Checksum=hash(file.content);
 const b=h.context.dockCreateWiki(h.request);assert.equal(a.fileId,b.fileId);assert.equal(h.posts(),1);assert.equal(file.content,'A subsequent user edit');
});
test('lost create ACK is reconciled to one file without another POST',()=>{
 const h=creation({lostAck:true});assert.throws(()=>h.context.dockCreateWiki(h.request),/Lost ACK/);
 const r=h.context.dockCreateWiki(h.request);assert.equal(r.ok,true);assert.equal(h.files.size,1);assert.equal(h.posts(),1);assert.equal(h.ids(),1);
});
test('failed transfer resumes with same reserved file ID',()=>{
 const h=creation({failBeforePost:true});assert.throws(()=>h.context.dockCreateWiki(h.request),/Network failed/);
 assert.equal(h.context.dockCreateStatus({requestId}).state,'pending');
 assert.equal(h.context.dockCreateWiki(h.request).ok,true);assert.equal(h.files.size,1);assert.equal(h.ids(),1);assert.equal(h.posts(),2);
});
test('Drive 409 after same reserved ID confirms existing creation',()=>{
 const h=creation({conflictResponse:true});assert.equal(h.context.dockCreateWiki(h.request).ok,true);assert.equal(h.files.size,1);
});
test('folder permissions are checked before reserving or uploading a file',()=>{
 const h=creation({readOnlyFolder:true});assert.throws(()=>h.context.dockCreateWiki(h.request),/skriveadgang/);
 assert.equal(h.posts(),0);assert.equal(h.ids(),0);assert.equal(h.context.dockCreateStatus({requestId}).state,'not-started');
});
test('missing checksum reads small metadata and wrong checksum cannot report success',()=>{
 const h=creation({noUploadSha:true});assert.equal(h.context.dockCreateWiki(h.request).ok,true);
 const bad=creation({wrongSha:true});assert.throws(()=>bad.context.dockCreateWiki(bad.request),/indhold/);
 assert.throws(()=>bad.context.dockCreateStatus({requestId}),/indhold/);
 assert.throws(()=>bad.context.dockCreateWiki(bad.request),/indhold/);
});
test('creation recovery binds the original folder, name and content',()=>{
 const h=creation();h.context.dockCreateWiki(h.request);
 for(const change of [{name:'Other'},{folderId:'other-folder-12345'},{data:html}])assert.throws(()=>h.context.dockCreateWiki({...h.request,...change}),/andre valg/);
 assert.equal(h.posts(),1);
});
test('status recovery needs no HTML and uses per-user records',()=>{
 const h=creation();assert.equal(h.context.dockCreateStatus({requestId}).state,'not-started');
 const created=h.context.dockCreateWiki(h.request);assert.equal(h.context.dockCreateStatus({requestId}).fileId,created.fileId);
 h.setEmail('other@example.invalid');assert.equal(h.context.dockCreateStatus({requestId}).state,'not-started');
 const other=h.context.dockCreateWiki(h.request);assert.notEqual(other.fileId,created.fileId);assert.equal(h.files.size,2);
});
test('failed id persistence stops before file creation',()=>{
 const h=creation({propertyFailure:true});assert.throws(()=>h.context.dockCreateWiki(h.request),/Storage/);assert.equal(h.posts(),0);assert.equal(h.files.size,0);
});
test('invalid payload and byte limit never write',()=>{
 const h=creation();
 for(const change of [{requestId:'bad'},{folderId:'../../bad'},{data:'not a wiki'},{data:html+'Æ'.repeat(20000000)}])assert.throws(()=>h.context.dockCreateWiki({...h.request,...change}));
 assert.equal(h.posts(),0);assert.equal(h.ids(),0);
});

test('ordinary HTML creates an exact new file without requiring a wiki store',()=>{
 const h=creation(),source='<html><head><title>Min HTML</title></head><body>ÆØÅ 🎵</body></html>';
 const result=h.context.dockCreateWiki({...h.request,data:source,name:'Min HTML'});
 assert.equal(h.files.get(result.fileId).content,source);assert.equal(h.posts(),1);
});

test('a wiki above the old 9.5 MB limit creates with its exact content',()=>{
 const h=creation(),source=html+'Æ'.repeat(15000000);
 const result=h.context.dockCreateWiki({...h.request,data:source});
 assert.equal(h.files.get(result.fileId).content,source);
 assert.equal(h.posts(),1);
});

