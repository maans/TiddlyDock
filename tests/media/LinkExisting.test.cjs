const {test}=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const create=require('../../src/media/page/LinkExisting.js'),hash=b=>crypto.createHash('sha256').update(Buffer.from(b)).digest('hex');
function server(change={}){
 const props=new Map(),meta={id:'ExistingFile1',name:'Sang.m4a',mimeType:'audio/x-m4a',trashed:false,size:'10',sha256Checksum:'a'.repeat(64),version:'7',parents:['Somewhere1234'],shared:false,ownedByMe:true,permissions:[{type:'user'}],capabilities:{canDownload:true},...change};
 const c=vm.createContext({ScriptApp:{getOAuthToken:()=>'t'},Utilities:{newBlob:x=>({getBytes:()=>[...Buffer.from(x)]})},dockHash_:hash,dockUser_:()=>c.user||'me',dockSessionFile_:s=>'Wiki'+s+'12345678',dockFileId_:x=>x,dockDriveRequest_:()=>({}),dockMetadata_:()=>({capabilities:{canEdit:true,canModifyContent:true}}),
  PropertiesService:{getScriptProperties:()=>({getProperty:()=>null}),getUserProperties:()=>({getProperties:()=>Object.fromEntries(props),deleteProperty:k=>props.delete(k),getProperty:k=>props.get(k)||null,setProperty:(k,v)=>props.set(k,v)})},UrlFetchApp:{fetch:()=>({getResponseCode:()=>200,getContentText:()=>JSON.stringify(meta)})}});
 for(const f of ['MediaUpload.js','ResumableHost.js','RangeRead.js'])vm.runInContext(fs.readFileSync(path.join(__dirname,'../../src/media/server',f),'utf8'),c);
 return {c,meta,link:()=>c.dockMediaLink({session:'A',fileId:meta.id})};
}
test('own file is registered in place and survives moving and sharing, not changed content or type',()=>{
 const x=server(),r=x.link(),check=(session='A')=>x.c.dockRangeCheck({session,reference:r.reference});
 assert.equal(r.reference.mime,'audio/mp4');assert.equal(r.sharing,'private');assert.equal(check().version,'7');
 Object.assign(x.meta,{parents:['Elsewhere1234'],shared:true,version:'8'});assert.equal(check().version,'8');
 assert.throws(()=>check('B'),/not registered/);x.c.user='other';assert.throws(()=>check(),/not registered/);x.c.user='me';
 for(const bad of [{sha256Checksum:'b'.repeat(64)},{mimeType:'text/html'},{trashed:true},{capabilities:{canDownload:false}}]){const before={...x.meta};Object.assign(x.meta,bad);assert.throws(()=>check(),/unavailable or changed/);Object.assign(x.meta,before);}
});
test('sharing is reported, and unsuitable files are refused with a reason',()=>{
 assert.equal(server({shared:true}).link().sharing,'shared');
 for(const x of [{ownedByMe:false,shared:true},{ownedByMe:undefined,driveId:'TeamDrive123'}])assert.equal(server(x).link().sharing,'others');assert.equal(server({shared:true,permissions:[{type:'anyone'}]}).link().sharing,'link');
 for(const [change,why] of [[{mimeType:'text/html'},'type'],[{mimeType:'image/svg+xml'},'type'],[{sha256Checksum:undefined},'checksum'],[{capabilities:{}},'download'],[{size:'0'},'size']])assert.throws(()=>server(change).link(),new RegExp('\\['+why+'\\]'));
});
test('one refused file does not stop the others; late access is retried; cancel adds nothing',async()=>{
 let n=0;const ref=id=>({version:1,storage:'tiddlydock',id,mime:'image/png',size:1,revision:'a'.repeat(64)});
 const rpc=async(m,{fileId})=>{if(fileId==='LateFile1234'&&n++<2)throw Error('Drive media request failed (HTTP 404)');if(fileId==='TypeFile1234')throw Error('Unsupported file type [type]');return {linked:true,name:fileId,reference:ref(fileId),sharing:'private'};};
 const out=await create({rpc,wait:async()=>{},chooseFiles:async()=>['LateFile1234','TypeFile1234','GoodFile1234'].map(id=>({id,name:id}))}).pickFiles();
 assert.deepEqual(out.map(x=>x.ok||x.reason),[true,'type',true]);
 assert.equal(await create({rpc,chooseFiles:async()=>null}).pickFiles(),null);
 await assert.rejects(create({rpc,chooseFiles:async()=>[{id:'../x'}]}).pickFiles(),/Invalid file selection/);
});
