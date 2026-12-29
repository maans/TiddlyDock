const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const {harness,fileId}=require('./helpers/drive-harness.cjs');
function companion(options={}) {
 const h=harness({...options,parents:['selected-folder-12345']}),original=h.context.UrlFetchApp.fetch,docs=options.docs||new Map(),posts=[];let serial=docs.size,failed=false;
 for(const source of ['src/Browser.js','src/App.js','src/Create.js','src/Companion.js'])vm.runInContext(fs.readFileSync(path.join(__dirname,'..',source),'utf8'),h.context);
 h.context.UrlFetchApp.fetch=(url,opts)=>{
  const parsed=new URL(url);let status=200,data;
  if(parsed.pathname.endsWith('/'+fileId))return original(url,opts);
  if(opts.method==='post') {
   const boundary=opts.contentType.split('boundary=')[1],parts=opts.payload.split('--'+boundary);
   const meta=JSON.parse(parts[1].split('\r\n\r\n')[1].trim()),html=parts[2].split('\r\n\r\n').slice(1).join('\r\n\r\n').slice(0,-2);
   posts.push({meta,html});assert.equal(meta.mimeType,'application/vnd.google-apps.document');assert.equal(meta.id,undefined);
   if(options.noFolder&&meta.parents){status=403;data={};}
   else if(options.reject){status=400;data={};}
   else if(options.unknownBeforeTransfer&&!failed){failed=true;throw Error('Network failed');}
   else {
    data={...meta,id:'entry-document-'+(++serial),trashed:false};docs.set(data.id,{meta:data,html});
    if(options.lostAck&&!failed){failed=true;throw Error('Lost ACK');}
   }
  } else if(parsed.searchParams.has('q')) {
   const canList=!options.sharedDrive||(parsed.searchParams.get('supportsAllDrives')==='true'&&parsed.searchParams.get('includeItemsFromAllDrives')==='true');
   data={files:canList?[...docs.values()].filter(d=>!d.meta.trashed).map(d=>d.meta):[]};
  } else {
   const doc=docs.get(parsed.pathname.split('/').pop()),canRead=!options.sharedDrive||parsed.searchParams.get('supportsAllDrives')==='true';
   if(doc&&canRead)data=doc.meta;else{status=404;data={};}
  }
  return {getResponseCode:()=>status,getContentText:()=>JSON.stringify(data)};
 };
 return {...h,docs,posts,ensure:()=>h.context.dockEnsureCompanion({fileId})};
}
test('all opened HTML gets a native launch document with a clean link label and same-folder target',()=>{
 const h=companion(),result=h.ensure(),post=h.posts[0];assert.equal(result.ok,true);assert.equal(post.meta.name,'Åbn wiki');
 assert.equal(post.meta.parents[0],'selected-folder-12345');assert.equal(post.meta.appProperties.tiddlyDockTarget,fileId);
 assert.match(post.html,/>Åbn wiki i TiddlyDock<\/a>/);assert.match(post.html,/href="https:\/\/example.invalid\/exec\?fileId=test-wiki-file-12345"/);
 assert.doesNotMatch(post.html,/authuser|test-only-token|signed-session/);assert.match(result.url,/docs.google.com\/document\/d\/entry-document-1\/edit/);
});
test('reopening reuses the same launch document without overwriting user content',()=>{
 const h=companion(),a=h.ensure();h.docs.get(a.id).html+='User note';const b=h.ensure();
 assert.equal(b.id,a.id);assert.equal(h.posts.length,1);assert.match(h.docs.get(a.id).html,/User note/);
});
test('repeated shared-drive openings reuse the cached launch document',()=>{
 const h=companion({sharedDrive:true}),first=h.ensure();h.docs.get(first.id).html+='User note';
 for(let i=0;i<4;i++)assert.equal(h.ensure().id,first.id);
 assert.equal(h.posts.length,1);assert.match(h.docs.get(first.id).html,/User note/);
});
test('a different account without a cached ID finds the existing shared-drive launch document',()=>{
 const docs=new Map(),first=companion({sharedDrive:true,docs}),created=first.ensure();
 const second=companion({sharedDrive:true,docs,email:'second@example.invalid'});
 assert.equal(second.ensure().id,created.id);assert.equal(second.posts.length,0);
});
for(const state of ['missing','trashed'])test('a '+state+' cached duplicate falls back to the remaining shared-drive launch document',()=>{
 const props={},h=companion({sharedDrive:true,userProperties:props}),kept=h.ensure(),duplicateId='entry-document-duplicate';
 if(state==='trashed')h.docs.set(duplicateId,{meta:{...h.docs.get(kept.id).meta,id:duplicateId,trashed:true},html:''});
 props['dock-entry:'+fileId]=JSON.stringify({id:duplicateId});
 assert.equal(h.ensure().id,kept.id);assert.equal(h.ensure().id,kept.id);assert.equal(h.posts.length,1);
 assert.equal(JSON.parse(props['dock-entry:'+fileId]).id,kept.id);
});
test('a lost shared-drive creation ACK is reconciled without creating another document',()=>{
 const h=companion({sharedDrive:true,lostAck:true});assert.throws(h.ensure,/Lost ACK/);
 assert.equal(h.ensure().ok,true);assert.equal(h.posts.length,1);
});
test('a lost Docs creation ACK is reconciled by its private app marker, without another POST',()=>{
 const h=companion({lostAck:true});assert.throws(h.ensure,/Lost ACK/);assert.equal(h.ensure().ok,true);assert.equal(h.posts.length,1);
});
test('an uncertain transfer never blindly duplicates the Google document',()=>{
 const h=companion({unknownBeforeTransfer:true});assert.throws(h.ensure,/Network/);const retry=h.ensure();assert.equal(retry.ok,false);assert.equal(retry.pending,true);assert.equal(h.posts.length,1);
});
test('a read-only source can have a private My Drive launcher when its folder refuses creation',()=>{
 const h=companion({readOnly:true,noFolder:true});assert.equal(h.ensure().ok,true);assert.equal(h.posts.length,2);
 assert.equal(h.posts[1].meta.parents,undefined);assert.equal(h.calls.some(c=>c.kind==='upload'),false);
});
test('source access is checked before any launch document is written',()=>{
 const h=companion({metadataCode:403});assert.throws(h.ensure,/afviste adgang/);assert.equal(h.posts.length,0);
});
test('a trashed launch document is replaced once, while a live document is retained',()=>{
 const h=companion(),a=h.ensure();h.docs.get(a.id).meta.trashed=true;const b=h.ensure();assert.notEqual(b.id,a.id);assert.equal(h.posts.length,2);assert.equal(h.ensure().id,b.id);
});
test('HTML escaping protects document labels and preserves a real clickable link',()=>{
 const h=companion();assert.equal(h.context.dockEscapeHtml_('Æ < & " >'), 'Æ &lt; &amp; &quot; &gt;');
});
test('recent files stay per account, retain creation state and have no session credentials',()=>{
 const props={},h=companion({userProperties:props,email:'first@example.invalid'});
 h.context.dockRememberFile_(fileId,'Music.html','tiddlywiki',true);h.context.dockRememberFile_(fileId,'Music.html','tiddlywiki',false);
 const a=h.context.dockRecentFiles();assert.equal(a.items.length,1);assert.equal(a.items[0].created,true);assert.match(a.items[0].url,/authuser=first%40example.invalid/);
 assert.doesNotMatch(JSON.stringify(a),/session|token/);assert.equal(companion({email:'second@example.invalid'}).context.dockRecentFiles().items.length,0);
});
test('recent history remains within a User Property size limit',()=>{
 const h=companion();for(let i=0;i<60;i++)h.context.dockRememberFile_('remembered-file-'+i,'🎵'.repeat(200),'html',false);
 const result=h.context.dockRecentFiles();assert.ok(result.items.length<=20);assert.ok(Buffer.byteLength(JSON.stringify(result.items.map(({url,...item})=>item)))<=8000);
});

test('the launch document explains sharing the folder, in the created document only',()=>{
 const source=require('node:fs').readFileSync(require('node:path').join(__dirname,'../src/Companion.js'),'utf8');
 const sent=[],c=require('node:vm').createContext({olavWebAppUrl_:()=>'https://script.google.com/macros/s/x/exec',Utilities:{getUuid:()=>'id'},dockCreateFetch_:(url,o)=>{sent.push(o.payload);return {status:200};}});
 require('node:vm').runInContext(source,c);c.dockCompanionPost_('File1234567890','Band <1>','Folder12345678');
 assert.match(sent[0],/<h2>Når du deler med andre<\/h2>/);assert.match(sent[0],/del mappen i stedet for kun filen/);assert.match(sent[0],/Band &lt;1&gt; i TiddlyDock/);assert.ok(sent[0].includes('</p></body></html>'));
});
