const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm'),crypto=require('node:crypto'),path=require('node:path');
const code=['MediaUpload.js','ResumableHost.js','RangeRead.js'].map(x=>fs.readFileSync(path.join(__dirname,x),'utf8')).join('\n');
const hash=b=>crypto.createHash('sha256').update(Buffer.from(b)).digest('hex');
const bytes=Buffer.alloc(5*1024*1024+123,7),revision=hash(bytes),name='video.mp4',mime='video/mp4',size=bytes.length;
function setup(){
 let account='me',edit=true,shared=false,stored=Buffer.alloc(0),starts=0,puts=0,metaBad=false,version='1',mutateRange=false,lost=false,locationBad=false,rangeOk=true;const props=new Map(),id='ReservedFile12345',folder='Folder12345678',uri='https://www.googleapis.com/upload/drive/v3/files?uploadType=resumable&upload_id=abc123';
 const res=(status,body={},headers={},data=[])=>({getResponseCode:()=>status,getContentText:()=>JSON.stringify(body),getAllHeaders:()=>headers,getBlob:()=>({getBytes:()=>Array.from(data)})});
 const metadata=()=>({id,mimeType:mime,size:String(size),version,sha256Checksum:metaBad?'a'.repeat(64):hash(stored),parents:[folder],shared:false,capabilities:{canDownload:true}});
 const ctx=vm.createContext({
  ScriptApp:{getOAuthToken:()=> 'fake-token'},Utilities:{newBlob:x=>({getBytes:()=>Array.from(Buffer.from(x)),getDataAsString:()=>Buffer.from(x).toString('utf8')}),base64EncodeWebSafe:x=>Buffer.from(x).toString('base64url'),base64DecodeWebSafe:x=>Array.from(Buffer.from(x,'base64url')),base64Encode:x=>Buffer.from(x).toString('base64'),base64Decode:x=>Array.from(Buffer.from(x,'base64'))},
  dockHash_:hash,dockSign_:body=>crypto.createHmac('sha256','test-key').update(body).digest('base64url'),dockUser_:()=>account,dockSessionFile_:s=>{if(s!=='signed')throw Error('invalid session');return 'Wiki12345678';},dockFileId_:id=>{if(typeof id!=='string'||!/^[A-Za-z0-9_-]{10,200}$/.test(id))throw Error('Invalid ID');return id;},dockDriveRequest_:()=>({}),dockMetadata_:()=>({capabilities:{canEdit:edit,canModifyContent:edit}}),
  PropertiesService:{getUserProperties:()=>({getProperty:k=>props.get(k)||null,setProperty:(k,v)=>props.set(k,v)})},LockService:{getUserLock:()=>({tryLock:()=>true,releaseLock:()=>{}})},
  UrlFetchApp:{fetch(url,opts){
   assert.equal(opts.headers.Authorization,'Bearer fake-token');
   if(url.includes('generateIds'))return res(200,{ids:[id]});
   if(url.includes('/'+folder+'?'))return res(200,{id:folder,mimeType:'application/vnd.google-apps.folder',shared,capabilities:{canAddChildren:true}});
   if(url.includes('alt=media')){const m=/^bytes=(\d+)-(\d+)$/.exec(opts.headers.Range);assert.ok(m);const start=Number(m[1]),end=Number(m[2]);if(mutateRange)version=String(Number(version)+1);return res(rangeOk?206:200,{}, {'Content-Range':'bytes '+start+'-'+end+'/'+size},stored.subarray(start,end+1));}
   if(url.includes('/'+id+'?'))return stored.length===size?res(200,metadata()):res(404);
   assert.equal(opts.followRedirects,false);
   if(url===uri){
    assert.equal(opts.method,'put');
    if(opts.headers['Content-Range']==='bytes */'+size)return stored.length===size?res(200):res(308,{},stored.length?{Range:'bytes=0-'+(stored.length-1)}:{});
    const m=/^bytes (\d+)-(\d+)\/(\d+)$/.exec(opts.headers['Content-Range']);assert.equal(Number(m[1]),stored.length);assert.equal(Number(m[3]),size);puts++;stored=Buffer.concat([stored,Buffer.from(opts.payload)]);
    if(lost){lost=false;throw Error('lost response');}
    return stored.length===size?res(201):res(308,{}, {Range:'bytes=0-'+(stored.length-1)});
   }
   if(url.includes('uploadType=resumable')){starts++;assert.equal(JSON.parse(opts.payload).id,id);return res(200,{}, {Location:locationBad?'https://evil.example/upload':uri});}
   throw Error('unexpected URL');
  }}
 });
 new vm.Script(code).runInContext(ctx);
 const destination=ctx.dockMediaSelectFolderPrototype({session:'signed',folderId:folder}).destination;
 const begin=()=>ctx.dockResumeStartPrototype({session:'signed',destination,nonce:'a'.repeat(32),name,mime,size,revision});
 const call=(method,operation,extra={})=>ctx[method]({session:'signed',operation,...extra});
 const send=(op,offset,length)=>call('dockResumeChunkPrototype',op,{offset,length,base64:bytes.subarray(offset,offset+length).toString('base64')});
 return {begin,call,send,stats:()=>({starts,puts,offset:stored.length}),tweak:o=>{if('account'in o)account=o.account;if('edit'in o)edit=o.edit;if('shared'in o)shared=o.shared;if('lost'in o)lost=o.lost;if('metaBad'in o)metaBad=o.metaBad;if('locationBad'in o)locationBad=o.locationBad;if('rangeOk'in o)rangeOk=o.rangeOk;if('mutateRange'in o)mutateRange=o.mutateRange;}};
}
test('real protocol shape: reserve once, upload chunks, private checksum/range confirmation',()=>{const x=setup(),a=x.begin(),op=a.operation;assert.equal(a.chunkSize,1024*1024);assert.equal(x.begin().operation,op);assert.equal(x.stats().starts,1);assert.ok(!JSON.stringify(a).includes('upload_id'));let offset=0;while(offset<size){const r=x.send(op,offset,Math.min(a.chunkSize,size-offset));offset=r.offset;}assert.equal(x.stats().puts,6);const r=x.call('dockResumeConfirmPrototype',op);assert.equal(r.reference.revision,revision);assert.equal(r.readable,true);});
test('lost chunk response and stale retry do not duplicate data',()=>{const x=setup(),a=x.begin();x.tweak({lost:true});assert.equal(x.send(a.operation,0,a.chunkSize).retryable,true);assert.equal(x.call('dockResumeProbePrototype',a.operation).offset,a.chunkSize);assert.equal(x.send(a.operation,0,a.chunkSize).offset,a.chunkSize);assert.equal(x.stats().puts,1);});
test('reject hostile session URI; ambiguous start does not initiate again',()=>{const x=setup();x.tweak({locationBad:true});assert.throws(x.begin,/Unexpected Google/);x.tweak({locationBad:false});assert.throws(x.begin,/uncertain/);assert.equal(x.stats().starts,1);});
test('permission rechecks and malformed chunk fail before writes',()=>{const x=setup(),a=x.begin();assert.throws(()=>x.send(a.operation,0,123),/Invalid chunk/);x.tweak({edit:false});assert.throws(()=>x.send(a.operation,0,a.chunkSize));x.tweak({edit:true,shared:true});assert.throws(()=>x.send(a.operation,0,a.chunkSize));x.tweak({shared:false,account:'other'});assert.throws(()=>x.send(a.operation,0,a.chunkSize));assert.equal(x.stats().puts,0);});
test('require stored full checksum and authorized partial read',()=>{const x=setup(),a=x.begin();let n=0;while(n<size)n=x.send(a.operation,n,Math.min(a.chunkSize,size-n)).offset;x.tweak({metaBad:true});assert.throws(()=>x.call('dockResumeConfirmPrototype',a.operation),/verification failed/);x.tweak({metaBad:false,rangeOk:false});assert.throws(()=>x.call('dockResumeConfirmPrototype',a.operation),/range read/);});

test('range read requires a verified registered reference and exact current version',()=>{const x=setup(),a=x.begin();let n=0;while(n<size)n=x.send(a.operation,n,Math.min(a.chunkSize,size-n)).offset;const ref={version:1,storage:'tiddlydock',id:'ReservedFile12345',mime,size,revision};const read=(extra={})=>x.call('dockRangeReadPrototype',a.operation,{reference:ref,start:1024,length:4096,version:'1',...extra});assert.throws(()=>read(),/not registered/);x.call('dockResumeConfirmPrototype',a.operation);assert.equal(x.call('dockRangeCheckPrototype',a.operation,{reference:ref}).version,'1');assert.equal(read().base64,bytes.subarray(1024,5120).toString('base64'));assert.throws(()=>read({length:2*1024*1024}),/Invalid media range/);assert.throws(()=>read({reference:{...ref,revision:'a'.repeat(64)}}),/not registered/);x.tweak({edit:false});assert.equal(read().length,4096);x.tweak({account:'other'});assert.throws(()=>read(),/not registered/);});
test('range read rejects changes during fetch and range-ignoring response',()=>{const x=setup(),a=x.begin();let n=0;while(n<size)n=x.send(a.operation,n,Math.min(a.chunkSize,size-n)).offset;const ref=x.call('dockResumeConfirmPrototype',a.operation).reference;const read=()=>x.call('dockRangeReadPrototype',a.operation,{reference:ref,start:100,length:100,version:'1'});x.tweak({rangeOk:false});assert.throws(read,/exact media range/);x.tweak({rangeOk:true,mutateRange:true});assert.throws(read,/changed during/);assert.throws(read,/version changed/);});
test('session URI allows reordered Google upload parameters only on the exact upload endpoint',()=>{
 const context=vm.createContext({});vm.runInContext(code,context);
 const base='https://www.googleapis.com/upload/drive/v3/files?';
 const uri=base+'upload_id=abc-123&upload_protocol=resumable&uploadType=resumable';
 assert.equal(context.dockResumeUri_(uri),uri);
 for(const bad of [uri+'&upload_id=x',uri+'&alt=media',uri+'#x',uri.replace('.com/','.com.example/'),base+'uploadType=resumable',uri.replace('files?', 'files/abc?')])
  assert.throws(()=>context.dockResumeUri_(bad),/Unexpected Google/);
});
