const {test}=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const create=require('../../src/media/page/MemberAccess.js'),hash=b=>crypto.createHash('sha256').update(Buffer.from(b)).digest('hex');
const ref=(id,o={})=>({version:1,storage:'tiddlydock',id,mime:'audio/mp4',size:10,revision:'a'.repeat(64),...o});
function server({canEdit=false}={}){
 const props=new Map(),visible=new Set();let requests=0;
 const c=vm.createContext({ScriptApp:{getOAuthToken:()=>'t'},Utilities:{newBlob:x=>({getBytes:()=>[...Buffer.from(x)]})},dockHash_:hash,dockUser_:()=>c.user||'member',dockSessionFile_:s=>{if(!s)throw Error('No session');return 'Wiki'+s+'12345678';},dockFileId_:x=>x,dockDriveRequest_:()=>({}),dockMetadata_:()=>({capabilities:{canEdit,canModifyContent:canEdit}}),
  PropertiesService:{getScriptProperties:()=>({getProperty:()=>null}),getUserProperties:()=>({getProperties:()=>Object.fromEntries([...props].filter(([k])=>k.startsWith(String(c.user))).map(([k,v])=>[k.slice(String(c.user).length),v])),getProperty:k=>props.get(c.user+k)||null,setProperty:(k,v)=>props.set(c.user+k,v)})},
  UrlFetchApp:{fetch:u=>{requests++;const id=new URL(u).pathname.split('/').pop();return {getResponseCode:()=>visible.has(id)?200:404,getContentText:()=>JSON.stringify({id,mimeType:'audio/x-m4a',size:'10',sha256Checksum:'a'.repeat(64),version:'1',shared:true,ownedByMe:false,capabilities:{canDownload:true}})};}}});
 for(const f of ['MediaUpload.js','ResumableHost.js','RangeRead.js'])vm.runInContext(fs.readFileSync(path.join(__dirname,'../../src/media/server',f),'utf8'),c);
 return {c,visible,requests:()=>requests,rpc:async(m,p)=>JSON.parse(JSON.stringify(c[m]({...p,session:'A'})))};
}
test('a reader of the wiki opens files up once; access is per person and per wiki',async()=>{
 const x=server(),refs=['FileOne12345','FileTwo12345','FileSix12345'].map(i=>ref(i)),asked=[];
 const a=create({rpc:x.rpc,wait:async()=>{},chooseThese:async ids=>{asked.push(ids);x.visible.add(ids[0]);return [{id:ids[0]},{id:'Unrelated1234'}];}});
 assert.deepEqual(await a.missing(refs),refs);assert.equal(x.requests(),0);
 assert.deepEqual((await a.request(refs)).map(r=>r.status),['ok','skipped','skipped']);assert.deepEqual(asked[0],refs.map(r=>r.id));
 assert.deepEqual(await a.missing(refs),refs.slice(1));
 assert.equal(x.c.dockRangeCheck({session:'A',reference:refs[0]}).size,10);
 assert.throws(()=>x.c.dockRangeCheck({session:'B',reference:refs[0]}),/not registered/);
 x.c.user='other';assert.deepEqual(await a.missing(refs),refs);
});
test('a selected file is registered only when it is the version in the wiki and Drive shows it',async()=>{
 const x=server(),refs=[ref('FileOne12345',{revision:'b'.repeat(64)}),ref('FileTwo12345')];x.visible.add('FileOne12345');
 const a=create({rpc:x.rpc,wait:async()=>{},chooseThese:async ids=>ids.map(id=>({id}))});
 assert.deepEqual((await a.request(refs)).map(r=>r.status),['changed','failed']);assert.deepEqual(await a.missing(refs),refs);
 for(const bad of [[],null,Array(201).fill(refs[0]),[{...refs[0],extra:1}]])assert.throws(()=>x.c.dockMediaMissing({session:'A',references:bad}),/Invalid/);
 assert.throws(()=>x.c.dockMediaMissing({references:refs}),/No session/);
});
test('many files: checked 200 at a time, 50 per Google window; cancel is quiet',async()=>{
 const refs=Array.from({length:230},(_,n)=>ref('File'+String(n).padStart(8,'0'))),sizes=[];let ids;
 const a=create({rpc:async(m,p)=>{sizes.push(p.references.length);return {missing:p.references.map((_,n)=>n)};},chooseThese:async x=>{ids=x;return null;}});
 assert.equal((await a.missing(refs)).length,230);assert.deepEqual(sizes,[200,30]);assert.equal(await a.request(refs),null);assert.equal(ids.length,50);
});
test('own files are compared with the people who have the wiki; nothing but positions is returned',()=>{
 const x=server(),refs=['FileOne12345','FileTwo12345','FileSix12345','FileTen12345'].map(i=>ref(i)),p=(...ids)=>ids.map(id=>({id,type:id==='anyoneWithLink'?'anyone':'user'}));
 const files={WikiA12345678:{ownedByMe:true,permissions:p('me','friend')},FileOne12345:{ownedByMe:true,permissions:p('me')},FileTwo12345:{ownedByMe:true,permissions:p('me','friend','x')},FileSix12345:{ownedByMe:true,permissions:p('me','anyoneWithLink')},FileTen12345:{ownedByMe:false,permissions:p('else')}};
 x.c.UrlFetchApp.fetchAll=l=>l.map(r=>{const id=new URL(r.url).pathname.split('/').pop();return {getResponseCode:()=>files[id]?200:404,getContentText:()=>JSON.stringify({id,...files[id]})};});
 const ask=()=>JSON.parse(JSON.stringify(x.c.dockMediaSharing({session:'A',references:refs})));
 assert.deepEqual(ask(),{unshared:[]}); // none registered for this person
 for(const r of refs){x.visible.add(r.id);x.c.dockMediaAccept({session:'A',reference:r});}
 assert.deepEqual(ask(),{unshared:[0]});
 files.WikiA12345678.permissions=p('me');assert.deepEqual(ask(),{unshared:[]});delete files.WikiA12345678.permissions;assert.deepEqual(ask(),{unshared:[]});
});
