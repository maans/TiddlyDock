const {test}=require('node:test');
const assert=require('node:assert/strict');
const crypto=require('node:crypto');
const create=require('../../src/media/page/ResumableRpc.js'),transfer=require('../../src/media/page/ResumableTransfer.js');
const bytes=Buffer.alloc(5*1024*1024+7,2),blob=new Blob([bytes],{type:'audio/wav'}),revision=crypto.createHash('sha256').update(bytes).digest('hex');
function setup(){
 let offset=0,retry=true,bad=false,probes=0,starts=0;const operation='a'.repeat(64),chunks=[];
 const status=()=>({offset,complete:offset===bytes.length});
 const rpc=async(method,p)=>{
  if(method==='dockResumeStart'){starts++;assert.equal(p.revision,revision);return {operation,chunkSize:1024*1024};}
  assert.equal(p.operation,operation);
  if(method==='dockResumeProbe'){probes++;return status();}
  if(method==='dockResumeChunk'){assert.equal(p.offset,offset);const b=Buffer.from(p.base64,'base64');assert.equal(b.length,p.length);assert.deepEqual(b,bytes.subarray(offset,offset+p.length));offset+=p.length;chunks.push(p.length);if(retry){retry=false;return {retryable:true};}return status();}
  if(method==='dockResumeConfirm')return {confirmed:true,readable:true,reference:{mime:blob.type,size:bytes.length,revision:bad?'c'.repeat(64):revision}};
  throw Error('unexpected RPC');
 };
 return {options:{rpc,destination:'host-only',nonce:'b'.repeat(32),name:'audio.wav',mime:blob.type,size:blob.size,revision,wait:async()=>{}},chunks,stats:()=>({starts,probes,offset}),bad:()=>bad=true};
}
test('bounded RPC connects transfer engine and resumes confirmed chunk after uncertainty',async()=>{const x=setup(),a=await create(x.options);await transfer({blob,...a});assert.deepEqual(x.chunks,[...Array(5).fill(1024*1024),7]);assert.equal(x.stats().probes,2);assert.equal(x.stats().starts,1);assert.equal(a.operation,undefined);});
test('mismatched final checksum never approves the upload',async()=>{const x=setup();x.bad();const a=await create(x.options);await assert.rejects(transfer({blob,...a}),/does not match source/);});
