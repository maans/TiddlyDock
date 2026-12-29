const {test}=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const {upload,reader}=require('../../src/media/page/DirectDrive.js');
const uri='https://www.googleapis.com/upload/drive/v3/files?uploadType=resumable&upload_id=x',blob=new Blob([new Uint8Array(1000)]);
const revision='a'.repeat(64),reference={version:1,storage:'tiddlydock',id:'DriveFile1234',mime:'video/mp4',size:100,revision};
class XHR{constructor(){this.upload={};this.headers={};}open(m,u){this.m=m;this.u=u;}setRequestHeader(k,v){this.headers[k]=v;}abort(){this.onloadend();}send(b){XHR.sent.push([this.u,b.size,this.headers]);queueMicrotask(()=>XHR.act(this,b));}}
const setup=steps=>{XHR.sent=[];XHR.act=x=>x.onloadend();return async()=>{const offset=steps.length>1?steps.shift():steps[0];return {offset,complete:offset===blob.size};};};
test('upload sends no token, resumes from the confirmed offset and trusts only the server probe',async()=>{
 assert.deepEqual(await upload({blob,session:async()=>uri,probe:setup([0,400,1000]),XHR}),{offset:1000,complete:true});
 assert.deepEqual(XHR.sent,[[uri,1000,{}],[uri,600,{'Content-Range':'bytes 400-999/1000'}]]);
});
test('no progress twice, no session or a foreign address leaves the rest to server chunks',async()=>{
 assert.equal((await upload({blob,session:async()=>uri,probe:setup([0]),XHR})).complete,false);assert.equal(XHR.sent.length,2);
 for(const bad of [null,'https://example.org/upload/drive/v3/files?upload_id=x'])assert.equal((await upload({blob,session:async()=>bad,probe:setup([0]),XHR})).offset,0),assert.equal(XHR.sent.length,0);
});
test('cancelling stops the running request',async()=>{
 const c=new AbortController(),probe=setup([0]);XHR.act=()=>c.abort();
 await assert.rejects(upload({blob,session:async()=>uri,probe,signal:c.signal,XHR}),/cancelled/);assert.equal(XHR.sent.length,1);
});
function direct({sha=revision,status=206,fail=false}={}){
 const calls=[],routes=[];let grants=0,closed=0;
 const fallback={reference,size:100,mime:reference.mime,read:async(a,n)=>{calls.push('server');return new Uint8Array(n);},close(){closed++;}};
 const fetch=async(url,o)=>{if(fail)throw TypeError('Failed to fetch');calls.push(o.headers.Range||'meta');return url.includes('alt=media')?new Response(new Uint8Array(10),{status}):Response.json({id:reference.id,trashed:false,size:'100',sha256Checksum:sha});};
 return {r:reader({fallback,fetch,onRoute:x=>routes.push(x),rpc:async m=>{assert.equal(m,'dockRangeGrant');grants++;return {token:'secret',size:100,revision};}}),calls,routes,grants:()=>grants,closed:()=>closed};
}
test('direct read checks the stored hash after each read; failure uses the server for the rest',async()=>{
 const x=direct();await x.r.read(0,10);await x.r.read(10,10);assert.deepEqual(x.calls,['bytes=0-9','meta','bytes=10-19','meta']);assert.equal(x.grants(),1);assert.deepEqual(x.routes,['direct']);
 for(const y of [direct({fail:true}),direct({status:403})]){await y.r.read(0,10);await y.r.read(0,10);assert.deepEqual(y.routes,['server']);assert.equal(y.grants(),1);}
});
test('changed content never falls back, and the token is not exposed',async()=>{
 const x=direct({sha:'b'.repeat(64)});await assert.rejects(x.r.read(0,10),e=>/changed/.test(e.message)&&!/secret/.test(e.stack));assert.ok(!x.calls.includes('server'));
 assert.ok(!JSON.stringify(x.r).includes('secret'));x.r.close();assert.equal(x.closed(),1);await assert.rejects(x.r.read(0,10),/cancelled/);
});
test('upload origin accepts only Apps Script sandbox origins',()=>{
 const c=vm.createContext({});vm.runInContext(fs.readFileSync(__dirname+'/../../src/media/server/ResumableHost.js','utf8'),c);
 const good='https://n-abc-0lu-script.googleusercontent.com';assert.equal(c.dockResumeOrigin_(good),good);assert.equal(c.dockResumeOrigin_(undefined),null);
 for(const bad of ['https://example.org','http://a.googleusercontent.com',good+'/x',good+'.example.org','*'])assert.throws(()=>c.dockResumeOrigin_(bad),/Invalid upload origin/);
});
