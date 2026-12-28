const {test}=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const {upload}=require('../media-upload/DirectDrive.js'),create=require('./LargeWikiClient.js');
const hex=b=>crypto.createHash('sha256').update(b).digest('hex'),root=path.join(__dirname,'../..'),origin='https://n-a-0lu-script.googleusercontent.com';
function server(content='old'){
 const props=new Map(),file={data:Buffer.from(content),canEdit:true,sha:true},log=[];let session=null,locked=0;
 const c=vm.createContext({ScriptApp:{getOAuthToken:()=>'t'},LockService:{getScriptLock:()=>({tryLock:()=>{locked++;return true;},releaseLock(){locked--;}})},
  Utilities:{getUuid:()=>crypto.randomUUID(),DigestAlgorithm:{},Charset:{},newBlob:x=>({getBytes:()=>[...Buffer.from(x)]}),base64Decode:s=>[...Buffer.from(s,'base64')],computeDigest:(_,b)=>[...new Int8Array(crypto.createHash('sha256').update(typeof b==='string'?b:Buffer.from(b)).digest())]},
  PropertiesService:{getUserProperties:()=>({getProperty:k=>props.get(k)||null,setProperty:(k,v)=>props.set(k,v),deleteProperty:k=>props.delete(k)})},
  UrlFetchApp:{fetch(url,o={}){
   const u=new URL(url),range=o.headers['Content-Range'],res=(code,body,h={})=>({getResponseCode:()=>code,getContentText:()=>JSON.stringify(body||{}),getAllHeaders:()=>h});
   const meta=()=>({id:'WikiFile12345',mimeType:'text/html',name:'W.html',...(file.sha?{sha256Checksum:hex(file.data)}:{}),capabilities:{canEdit:file.canEdit,canModifyContent:file.canEdit}});
   if(!u.pathname.startsWith('/upload'))return res(200,meta());
   log.push([o.method,range||'start',locked]);
   if(o.method==='delete'){session=null;return res(499);}
   if(!u.searchParams.get('upload_id')){session={size:Number(o.headers['X-Upload-Content-Length']),got:Buffer.alloc(0),origin:o.headers.Origin};return res(200,{},{Location:'https://www.googleapis.com/upload/drive/v3/files/WikiFile12345?uploadType=resumable&upload_id=abc'});}
   if(!range.startsWith('bytes */')){session.got=Buffer.concat([session.got,Buffer.from(o.payload)]);if(session.got.length===session.size){file.data=session.got;return res(200,meta());}}
   return res(308,{},session.got.length?{Range:'bytes=0-'+(session.got.length-1)}:{});
  }}});
 for(const f of ['src/DriveStore.js','experiments/media-upload/MediaUpload.js','experiments/media-upload/ResumableHost.js','experiments/large-wiki/LargeWiki.js'])vm.runInContext(fs.readFileSync(path.join(root,f),'utf8'),c);
 c.dockSessionFile_=s=>{if(s!=='S')throw Error('No session');return 'WikiFile12345';};c.dockUser_=()=>c.user||'me';
 return {c,file,log,props,put:b=>{session.got=Buffer.concat([session.got,b]);}};
}
const big=Buffer.alloc(600000,7),tail=524288;
const start=(x,o={})=>x.c.dockLargeSavePrototype({session:'S',baseSha:hex(x.base||'old'),size:big.length,sha:hex(big),origin,...o});
const commit=(x,s,o={})=>x.c.dockLargeCommitPrototype({operation:s.operation,fileId:s.fileId,base64:big.subarray(tail).toString('base64'),...o});
test('nothing is stored before the server sends the last piece, under the lock',()=>{
 const x=server(),s=start(x);assert.equal(s.tail,tail);x.put(big.subarray(0,tail));assert.equal(x.file.data.toString(),'old');
 const {result}=commit(x,s);assert.equal(result.ok,true);assert.equal(result.baseSha,hex(big));assert.equal(hex(x.file.data),hex(big));
 assert.deepEqual(x.log.at(-1),['put','bytes 524288-599999/600000',1]);assert.equal(x.props.size,0);
});
test('conflicts are found at the start and again before the last piece',()=>{
 const x=server();assert.equal(start(x,{baseSha:'b'.repeat(64)}).result.error,'CONFLICT');assert.equal(x.log.length,0);
 const s=start(x);x.put(big.subarray(0,tail));x.file.data=Buffer.from('newer');assert.equal(commit(x,s).result.error,'CONFLICT');
 assert.equal(x.file.data.toString(),'newer');assert.equal(x.log.at(-1)[0],'delete');assert.throws(()=>commit(x,s),/afløst/);
});
test('incomplete, foreign, replaced and malformed transfers store nothing',()=>{
 const x=server(),s=start(x);assert.deepEqual({...commit(x,s)},{offset:0});
 x.put(big.subarray(0,tail));assert.throws(()=>commit(x,s,{base64:'AAAA'}),/Ugyldig/);
 x.c.user='other';assert.throws(()=>commit(x,s),/afløst/);x.c.user='me';
 const newer=start(x);assert.throws(()=>commit(x,s),/afløst/);assert.notEqual(newer.operation,s.operation);
 for(const bad of [{size:150000001},{size:0},{sha:'x'},{origin:'https://example.org'},{origin:undefined},{baseSha:''},{session:'T'}])assert.throws(()=>start(x,bad));
 x.file.canEdit=false;assert.throws(()=>start(x),/skriveadgang/);x.file.canEdit=true;x.file.sha=false;assert.throws(()=>start(x),/kontrolsum/);
 assert.equal(x.file.data.toString(),'old');
});
test('the same content is recognised as saved, also after a lost answer',()=>{
 const x=server(),s=start(x);x.put(big.subarray(0,tail));commit(x,s);const again=start(x);assert.equal(again.result.alreadySaved,true);
});
test('upload addresses outside this file are refused',()=>{
 const {c}=server(),ok='https://www.googleapis.com/upload/drive/v3/files/WikiFile12345?uploadType=resumable&upload_id=abc';assert.equal(c.dockLargeUri_(ok,'WikiFile12345'),ok);
 for(const bad of [ok.replace('WikiFile','Another1'),ok.replace('www.','x.'),ok+'&access_token=x',null])assert.throws(()=>c.dockLargeUri_(bad,'WikiFile12345'));
});
test('browser part: sends all but the last piece itself, and checks what it opens',async()=>{
 const sent=[];class XHR{constructor(){this.upload={};this.h={};}open(m,u){this.u=u;}setRequestHeader(k,v){this.h[k]=v;}abort(){}send(b){sent.push([b.size,this.h['Content-Range']]);x.offset=tail;queueMicrotask(()=>this.onloadend());}}
 const x={offset:0},html='<html><head></head>'+'x'.repeat(599981),calls=[];
 const rpc=async(m,p)=>{calls.push(m);if(m==='dockLargeSavePrototype')return {operation:'o',fileId:'WikiFile12345',uri:'https://www.googleapis.com/upload/drive/v3/files/WikiFile12345?upload_id=a',tail};if(m==='dockLargeProbePrototype')return {offset:x.offset};return {result:{ok:true,tail:Buffer.from(p.base64,'base64').length}};};
 const c=create({rpc,origin,upload:o=>upload({...o,XHR}),tools:{check(h){if(!h.includes('<head>'))throw Error('bad');},titles:()=>['A']},fetch:async()=>new Response(x.body)});
 assert.deepEqual(await c.save({html,baseSha:'a'}),{ok:true,tail:600000-tail});assert.deepEqual(sent,[[tail,'bytes 0-524287/600000']]);assert.deepEqual(calls,['dockLargeSavePrototype','dockLargeProbePrototype','dockLargeProbePrototype','dockLargeCommitPrototype']);
 await assert.rejects(c.save({html:'nej',baseSha:'a'}),/bad/);assert.equal(calls.length,4);
 const info={fileId:'WikiFile12345',size:600000,sha:hex(html),token:'secret',script:'a</script>',context:{session:'</script>'}};
 x.body=html;const page=await c.open(info);assert.ok(page.includes('"sourceTiddlerTitles":["A"]')&&page.includes('a<\\/script></script></head>')&&!page.includes('secret')&&!page.includes('"</script>'));
 x.body=html.replace('x','y');await assert.rejects(c.open(info),/ændret/);x.body=html+'z';await assert.rejects(c.open(info),/ændret/);
});
