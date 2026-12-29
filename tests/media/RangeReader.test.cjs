const {test}=require('node:test');
const assert=require('node:assert/strict');
const create=require('../../src/media/page/RangeReader.js');
const bytes=Buffer.from(Array.from({length:100},(_,i)=>i));
const reference={version:1,storage:'tiddlydock',id:'DriveFile1234',mime:'video/mp4',size:bytes.length,revision:'a'.repeat(64)};
function setup(opts={}){
 let version='1',denied=false,wrong=false,checks=0,changeOnCheck=false,controller=null;
 const calls=[];
 const reader=create({reference,blockSize:16,cacheBytes:32,maxRead:64,...opts,rpc:async(method,p)=>{
  assert.deepEqual(p.reference,reference);
  if(denied)throw Error('permission revoked');
  if(method==='dockRangeCheck'){checks++;if(changeOnCheck==='always')version=String(checks);else if(changeOnCheck&&checks===2)version='2';return {version,size:bytes.length,revision:reference.revision};}
  assert.equal(method,'dockRangeRead');assert.equal(p.version,version);calls.push(p.start);
  if(controller)controller.abort();
  return {start:p.start,length:p.length,size:bytes.length,revision:reference.revision,version,base64:bytes.subarray(p.start,p.start+(wrong?p.length-1:p.length)).toString('base64')};
 }});
 return {reader,calls,tweak:o=>{if('version'in o)version=o.version;if('denied'in o)denied=o.denied;if('wrong'in o)wrong=o.wrong;if('changeOnCheck'in o)changeOnCheck=o.changeOnCheck;if('controller'in o)controller=o.controller;},checks:()=>checks};
}
test('cross-block read, seek and prefetch with bounded least-recently-used cache',async()=>{const x=setup();assert.deepEqual(Buffer.from(await x.reader.read(14,8)),bytes.subarray(14,22));assert.deepEqual(x.calls,[0,16]);await x.reader.prefetch(19,3);assert.deepEqual(x.calls,[0,16]);await x.reader.read(75,5);assert.deepEqual(x.calls,[0,16,64]);await x.reader.read(1,1);assert.deepEqual(x.calls,[0,16,64,0]);assert.ok(x.checks()>=8);});
test('revoked permission denies cache hits and clears previous blocks',async()=>{const x=setup();await x.reader.read(1,2);x.tweak({denied:true});await assert.rejects(x.reader.read(1,2),/revoked/);x.tweak({denied:false});await x.reader.read(1,2);assert.deepEqual(x.calls,[0,0]);});
test('new version discards old cache; changes during read fail closed',async()=>{const x=setup();await x.reader.read(1,2);x.tweak({version:'2'});await x.reader.read(1,2);assert.deepEqual(x.calls,[0,0]);const y=setup({wait:async()=>{}});y.tweak({changeOnCheck:'always'});await assert.rejects(y.reader.read(1,2),/version changed/);assert.equal(y.checks(),8);});
test('short response, oversized request, cancellation and closed reader rejected',async()=>{const x=setup();x.tweak({wrong:true});await assert.rejects(x.reader.read(1,2),/mismatch/);await assert.rejects(x.reader.read(1,65),/range/);const y=setup(),controller=new AbortController();y.tweak({controller});await assert.rejects(y.reader.read(1,2,{signal:controller.signal}),/cancelled/);y.reader.close();await assert.rejects(y.reader.read(1,2),/cancelled/);});
test('last block clamps to file length; callers cannot mutate cached bytes',async()=>{const x=setup();const a=await x.reader.read(97,3);a[0]=0;assert.deepEqual(Buffer.from(await x.reader.read(97,3)),bytes.subarray(97,100));assert.deepEqual(x.calls,[96]);});
test('one metadata-only version bump is re-read completely from a stable version',async()=>{const waits=[],x=setup({wait:async ms=>{waits.push(ms);}});x.tweak({changeOnCheck:true});assert.deepEqual(Buffer.from(await x.reader.read(1,2)),bytes.subarray(1,3));assert.deepEqual(x.calls,[0,0]);assert.deepEqual(waits,[400]);});
test('retry never hides revoked access, and cancellation stops the wait',async()=>{const x=setup({wait:async()=>x.tweak({denied:true})});x.tweak({changeOnCheck:true});await assert.rejects(x.reader.read(1,2),/revoked/);const controller=new AbortController(),y=setup({wait:async()=>controller.abort()});y.tweak({changeOnCheck:true});await assert.rejects(y.reader.read(1,2,{signal:controller.signal}),/cancelled/);assert.deepEqual(y.calls,[0]);});
