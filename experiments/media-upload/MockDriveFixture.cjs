// Test-only simulated Drive HTTP and Apps Script surfaces; never deploy.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),crypto=require('node:crypto');
const hash=b=>crypto.createHash('sha256').update(Buffer.from(b)).digest('hex');
function setup(size){
 const source=['MediaUpload.js','ResumableHost.js','RangeRead.js'].map(x=>fs.readFileSync(path.join(__dirname,x),'utf8')).join('\n');
 const file=Buffer.alloc(size),props=new Map(),id='ReservedFile12345',folder='Folder12345678',uri='https://www.googleapis.com/upload/drive/v3/files?uploadType=resumable&upload_id=abc123';
 let offset=0,starts=0,puts=0,rangeBytes=0,rangeCalls=0,meta=null,lost=true,revoked=false,account='fixture-user',folderShared=false;
 const res=(status,body={},headers={},data=[])=>({getResponseCode:()=>status,getContentText:()=>JSON.stringify(body),getAllHeaders:()=>headers,getBlob:()=>({getBytes:()=>Array.from(data)})});
 const context=vm.createContext({
  ScriptApp:{getOAuthToken:()=> 'mock-token'},Utilities:{newBlob:x=>({getBytes:()=>Array.from(Buffer.from(x)),getDataAsString:()=>Buffer.from(x).toString('utf8')}),base64EncodeWebSafe:x=>Buffer.from(x).toString('base64url'),base64DecodeWebSafe:x=>Array.from(Buffer.from(x,'base64url')),base64Encode:x=>Buffer.from(x).toString('base64'),base64Decode:x=>Array.from(Buffer.from(x,'base64'))},
  dockHash_:hash,dockSign_:b=>crypto.createHmac('sha256','test-only').update(b).digest('base64url'),dockUser_:()=>account,dockSessionFile_:s=>{if(s==='session-a'||s==='session-b')return 'Wiki12345678';if(s==='other-wiki')return 'OtherWiki1234';throw Error('Invalid session');},dockFileId_:v=>{if(typeof v!=='string'||!/^[A-Za-z0-9_-]{10,200}$/.test(v))throw Error('Invalid ID');return v;},dockDriveRequest_:()=>({}),dockMetadata_:()=>({capabilities:{canEdit:true,canModifyContent:true}}),
  PropertiesService:{getUserProperties:()=>({getProperty:k=>props.get(k)||null,setProperty:(k,v)=>props.set(k,v)})},LockService:{getUserLock:()=>({tryLock:()=>true,releaseLock(){}})},
  UrlFetchApp:{fetch(url,opts){
   assert.equal(opts.headers.Authorization,'Bearer mock-token');
   if(url.includes('generateIds'))return res(200,{ids:[id]});
   if(url.includes('/'+folder+'?'))return res(200,{id:folder,mimeType:'application/vnd.google-apps.folder',shared:folderShared,capabilities:{canAddChildren:true}});
   if(url.includes('/'+id+'?')){
    if(revoked)return res(403);
    if(!meta)return res(404);
    if(!url.includes('alt=media'))return res(200,meta);
    const m=/^bytes=(\d+)-(\d+)$/.exec(opts.headers.Range);assert.ok(m,'no whole-file read');const a=Number(m[1]),b=Number(m[2]);assert.ok(b<size&&b-a+1<=1024*1024);rangeCalls++;rangeBytes+=b-a+1;return res(206,{}, {'Content-Range':'bytes '+a+'-'+b+'/'+size},file.subarray(a,b+1));
   }
   assert.equal(opts.followRedirects,false);
   if(url===uri){
    assert.equal(opts.method,'put');
    if(opts.headers['Content-Range']==='bytes */'+size)return meta?res(200):res(308,{},offset?{Range:'bytes=0-'+(offset-1)}:{});
    const m=/^bytes (\d+)-(\d+)\/(\d+)$/.exec(opts.headers['Content-Range']);assert.equal(Number(m[1]),offset);assert.equal(Number(m[3]),size);const b=Buffer.from(opts.payload);assert.equal(b.length,Number(m[2])+1-offset);b.copy(file,offset);offset+=b.length;puts++;
    if(offset===size)meta={id,mimeType:'application/pdf',size:String(size),sha256Checksum:hash(file),version:'1',parents:[folder],shared:false,capabilities:{canDownload:true}};
    if(lost){lost=false;throw Error('Simulated lost response');}
    return meta?res(201):res(308,{}, {Range:'bytes=0-'+(offset-1)});
   }
   if(url.includes('uploadType=resumable')){starts++;assert.equal(JSON.parse(opts.payload).id,id);return res(200,{}, {Location:uri});}
   throw Error('Unexpected mocked URL');
  }}
 });
 new vm.Script(source).runInContext(context);
 return {folder,rpc:session=>async(method,payload)=>{if(!/^dock(?:MediaSelectFolder|ResumeStart|ResumeProbe|ResumeChunk|ResumeConfirm|RangeCheck|RangeRead)Prototype$/.test(method))throw Error('Unexpected method');return context[method]({session,...payload});},stats:()=>({starts,puts,offset,rangeBytes,rangeCalls}),tweak:o=>{if('revoked'in o)revoked=o.revoked;if('account'in o)account=o.account;if('folderShared'in o)folderShared=o.folderShared;},bytes:()=>Buffer.from(file)};
}
module.exports=setup;
