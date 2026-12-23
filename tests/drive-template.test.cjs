const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const {harness,html,hash}=require('./helpers/drive-harness.cjs');

const requestId='12345678-1234-1234-1234-123456789abc',templateId='source-template-12345';
const folderId='selected-folder-12345',copyId='reserved-copy-12345',templateSha=hash(html);
const request={requestId,templateId,templateSha,folderId,name:'Min kopi 🎵'};
const plain=value=>JSON.parse(JSON.stringify(value));

function drive(options={}) {
  const props={},h=harness({userProperties:props,lock:options.lock}),api=h.context;
  for(const name of ['App','Companion','Create']) {
    vm.runInContext(fs.readFileSync(path.join(__dirname,'../src',name+'.js'),'utf8'),api);
  }
  const source={id:templateId,name:'  Fællessang 🎵.HTML ',trashed:false,mimeType:'text/html',
    sha256Checksum:templateSha.toUpperCase(),size:String(Buffer.byteLength(html)),
    capabilities:{canCopy:true,canEdit:false},
    appProperties:{tiddlyDockCreation:'previous',sourceSha256:'previous',tiddlyDockTarget:'old-companion-target'}};
  const ticket=()=>JSON.parse(props['dock-create:'+requestId]||'null');
  const files=new Map(),posts=[],gets=[];
  const response=(status,data)=>({getResponseCode:()=>status,getContentText:()=>JSON.stringify(data)});
  api.UrlFetchApp.fetch=(url,opts)=>{
    const u=new URL(url),id=u.pathname.split('/').pop();
    assert.equal(u.origin,'https://www.googleapis.com');
    assert.equal(u.searchParams.has('alt'),false,'No source or target content download');
    assert.match(u.pathname,/^\/drive\/v3\/files\//,'No media upload or other API');
    if(opts.method==='get'){
      gets.push(id);
      if(id===folderId)return response(200,{id,mimeType:'application/vnd.google-apps.folder',
        trashed:false,capabilities:{canAddChildren:!options.readOnlyFolder}});
      if(id===templateId){
        assert.match(u.searchParams.get('fields'),/capabilities\(canCopy\)/);
        assert.equal(u.searchParams.get('supportsAllDrives'),'true');
        return response(options.sourceStatus||200,source);
      }
      if(id==='generateIds')return response(200,{ids:[options.generatedId||copyId]});
      if(id===copyId)return files.has(id)?response(200,files.get(id)):response(404,{});
      assert.fail('Unexpected GET '+u.pathname);
    }
    assert.equal(opts.method,'post');
    assert.equal(u.pathname,'/drive/v3/files/'+templateId+'/copy');
    assert.equal(u.searchParams.get('supportsAllDrives'),'true');
    assert.equal(u.searchParams.get('ignoreDefaultVisibility'),'true');
    assert.equal(opts.contentType,'application/json');
    const body=JSON.parse(opts.payload);
    assert.equal(body.id,copyId);
    assert.equal(ticket().fileId,copyId,'Persist reserved ID before POST');
    assert.equal(ticket().templateId,templateId);
    assert.equal(ticket().sha,templateSha);
    posts.push(body);
    if(options.beforePostFailure&&posts.length===1)throw Error('Network failed');
    if(options.copyStatus)return response(options.copyStatus,{});
    const meta={...body,trashed:false,size:source.size,sha256Checksum:templateSha,
      appProperties:{...source.appProperties,...body.appProperties},...options.overrideCopy};
    if(meta.appProperties.tiddlyDockTarget===null)delete meta.appProperties.tiddlyDockTarget;
    files.set(copyId,meta);
    if(options.lostAck)throw Error('Lost ACK');
    if(options.conflict)return response(409,{});
    return response(200,options.noResponseSha?{...meta,sha256Checksum:undefined}:meta);
  };
  return {...h,api,source,ticket,posts,gets,files,props,
    inspect:()=>api.dockDriveTemplate({fileId:templateId}),create:()=>api.dockCreateWiki(request),
    status:()=>api.dockCreateStatus({requestId})};
}

test('template inspection exposes only copyable HTML metadata, never a session or recent entry',()=>{
  const d=drive();
  assert.deepEqual(plain(d.inspect()),{ok:true,fileId:templateId,name:'Fællessang 🎵',size:Buffer.byteLength(html),sha:templateSha});
  assert.deepEqual(d.gets,[templateId]);
  assert.deepEqual(d.props,{});
  assert.equal(d.posts.length,0);
  d.api.Session.getEffectiveUser=()=>({getEmail:()=>''});
  assert.throws(d.inspect,/Log ind/);
  assert.equal(d.gets.length,1);
});
test('only source access failures ask for Picker, and a fresh copy never bypasses lost access',()=>{
  for(const sourceStatus of [403,404]){
    const d=drive({sourceStatus});
    assert.deepEqual(plain(d.inspect()),{ok:false,needsPicker:true});
    assert.throws(d.create,/give adgang/);
    assert.equal(d.posts.length,0);assert.equal(d.ticket(),null);
  }
  assert.throws(drive({sourceStatus:500}).inspect,/HTML-skabelon/);
});
test('invalid, trashed, restricted, native or unverified sources are refused before reserving an ID',()=>{
  for(const change of [{id:copyId},{trashed:true},{mimeType:'application/vnd.google-apps.shortcut'},
    {mimeType:'application/vnd.google-apps.document'},{mimeType:'text/plain'},{capabilities:{}},
    {capabilities:{canCopy:false}},{size:'0'},{size:'1.2'},{size:'40000001'},{size:undefined},
    {sha256Checksum:undefined},{sha256Checksum:'x'.repeat(64)}]){
    const d=drive();
    Object.assign(d.source,change);
    assert.throws(d.inspect);assert.throws(d.create);
    assert.equal(d.gets.includes('generateIds'),false);assert.equal(d.posts.length,0);
  }
});
test('template requests never fall back to HTML uploads or accept invalid IDs or mixed input',()=>{
  const d=drive();
  for(const change of [{templateId:'../wrong'},{templateSha:'wrong'},{templateId:undefined},
    {templateSha:undefined},{encoding:'plain',data:html},{data:html},{sourceHtml:html}]){
    assert.throws(()=>d.api.dockCreateWiki({...request,...change}));
  }
  assert.throws(()=>d.api.dockDriveTemplate({fileId:'../wrong'}));
  assert.deepEqual(d.gets,[]);assert.deepEqual(d.posts,[]);
});
test('Drive copies to the reserved ID in the chosen folder and only remembers the new file',()=>{
  const d=drive(),original=plain(d.source);
  d.inspect();
  const receipt=d.create();
  assert.equal(receipt.fileId,copyId);assert.equal(receipt.name,'Min kopi 🎵.html');
  assert.ok(receipt.url.endsWith('&fileId='+copyId));
  assert.deepEqual(d.posts,[{id:copyId,name:receipt.name,mimeType:'text/html',parents:[folderId],
    appProperties:{tiddlyDockCreation:requestId,sourceSha256:templateSha,tiddlyDockTarget:null}}]);
  assert.deepEqual(d.source,original);
  assert.deepEqual(plain(d.api.dockRecentFiles().items).map(i=>i.fileId),[copyId]);
  assert.ok(d.ticket().confirmedAt);assert.equal(d.released(),1);
  assert.equal(d.gets.filter(id=>id===templateId).length,2);
});
test('changed content, revoked copy permission, locked creation and invalid destinations are refused',()=>{
  const d=drive();
  d.inspect();d.source.sha256Checksum=hash('changed');
  assert.throws(d.create,/ændret/);
  d.source.capabilities.canCopy=false;
  assert.throws(d.create,/tilladelse/);
  assert.equal(d.ticket(),null);assert.equal(d.posts.length,0);
  assert.throws(drive({readOnlyFolder:true}).create,/skriveadgang/);
  assert.throws(drive({generatedId:templateId}).create,/reservere/);
  assert.throws(drive({lock:false}).create,/optaget/);
});
test('lost ACK and subsequent edits recover one copy even without further template access',()=>{
  const options={lostAck:true},d=drive(options);
  assert.throws(d.create,/Lost ACK/);
  options.sourceStatus=403;
  assert.equal(d.status().fileId,copyId);
  d.files.get(copyId).sha256Checksum=hash('later user edit');
  assert.equal(d.create().fileId,copyId);
  assert.equal(d.posts.length,1);assert.equal(d.gets.filter(id=>id===templateId).length,1);
  d.files.clear();
  assert.throws(d.create,/ikke længere/);assert.equal(d.posts.length,1);
});
test('a failed attempt checks source again, binds source ID and SHA, and reuses the reserved ID',()=>{
  const d=drive({beforePostFailure:true});
  assert.throws(d.create,/Network failed/);assert.equal(d.status().state,'pending');
  for(const change of [{templateId:'other-template-12345'},{templateSha:hash('changed')},
    {folderId:'other-folder-12345'},{name:'another'}]){
    assert.throws(()=>d.api.dockCreateWiki({...request,...change}),/andre valg/);
  }
  assert.throws(()=>d.api.dockCreateWiki({requestId,folderId,name:request.name,encoding:'plain',data:html}),/andre valg/);
  d.source.sha256Checksum=hash('changed');
  assert.throws(d.create,/ændret/);assert.equal(d.posts.length,1);
  d.source.sha256Checksum=templateSha;
  assert.equal(d.create().fileId,copyId);assert.equal(d.posts.length,2);
  assert.equal(d.gets.filter(id=>id==='generateIds').length,1);
});
test('409 or absent POST checksum verifies the matching reserved copy via Drive metadata',()=>{
  for(const options of [{conflict:true},{noResponseSha:true}]){
    const d=drive(options);
    assert.equal(d.create().fileId,copyId);assert.equal(d.posts.length,1);
    assert.equal(d.gets.at(-1),copyId);
  }
});
test('Drive refusal or stale and mismatched copy receipts never report success, open or upload',()=>{
  for(const copyStatus of [403,404,409,503]){
    const d=drive({copyStatus});
    assert.throws(d.create,/HTTP/);assert.equal(d.posts.length,1);assert.equal(d.status().state,'pending');
  }
  for(const overrideCopy of [{id:templateId},{parents:[templateId]},{trashed:true},
    {appProperties:{tiddlyDockCreation:requestId,sourceSha256:templateSha,tiddlyDockTarget:templateId}},
    {appProperties:{tiddlyDockCreation:'wrong',sourceSha256:templateSha}},
    {sha256Checksum:hash('changed during copy')},{sha256Checksum:undefined}]){
    const d=drive({overrideCopy});
    assert.throws(d.create,/bekræftet/);assert.throws(d.status,/bekræftet/);assert.throws(d.create,/bekræftet/);
    assert.equal(d.posts.length,1);assert.equal(d.ticket().confirmedAt,undefined);
    assert.equal(d.api.dockRecentFiles().items.length,0);
  }
});
