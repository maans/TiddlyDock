const {test}=require('node:test');
const assert=require('node:assert/strict');
const transfer=require('../../src/media/page/ResumableTransfer.js');
const MiB=1024*1024;
function setup(size){
 const blob=new Blob([new Uint8Array(size)],{type:'video/mp4'});
 let offset=0,probes=0,confirmations=0,requests=[],lost=false,stall=false,cancel=null,bad=false;
 const status=()=>({offset,complete:offset===size});
 const transport={
  async probe(){probes++;return status();},
  async send({offset:start,total,chunk}){assert.equal(start,offset);assert.equal(total,size);requests.push(chunk.size);if(!stall)offset+=chunk.size;if(cancel)cancel.abort();if(lost){lost=false;throw Object.assign(Error('lost acknowledgment'),{retryable:true});}return status();},
  async confirm(){confirmations++;return {confirmed:!bad,readable:true,reference:{size,mime:blob.type}};}
 };
 return {blob,transport,requests,stats:()=>({offset,probes,confirmations}),tweak:o=>{if('offset'in o)offset=o.offset;if('lost'in o)lost=o.lost;if('stall'in o)stall=o.stall;if('cancel'in o)cancel=o.cancel;if('bad'in o)bad=o.bad;}};
}
test('64 MiB video uses bounded chunks, final remainder, progress and verified confirmation',async()=>{const x=setup(64*MiB+123),progress=[];await transfer({...x,onProgress:(n)=>progress.push(n)});assert.deepEqual(x.requests,[...Array(8).fill(8*MiB),123]);assert.equal(progress.at(-1),x.blob.size);assert.equal(x.stats().confirmations,1);});
test('lost response probes accepted offset; never resends acknowledged bytes',async()=>{const x=setup(17*MiB);x.tweak({lost:true});await transfer(x);assert.deepEqual(x.requests,[8*MiB,8*MiB,MiB]);assert.equal(x.stats().probes,2);});
test('resume existing session without restarting or reuploading prefix',async()=>{const x=setup(100*MiB);x.tweak({offset:96*MiB});await transfer(x);assert.deepEqual(x.requests,[4*MiB]);});
test('stall is bounded, cancellation never confirms, final confirmation required',async()=>{const x=setup(9*MiB);x.tweak({stall:true});await assert.rejects(transfer({...x,maxRetries:1}),/paused/);assert.equal(x.stats().confirmations,0);const y=setup(9*MiB),c=new AbortController();y.tweak({cancel:c});await assert.rejects(transfer({...y,signal:c.signal}),/cancelled/);assert.equal(y.stats().confirmations,0);const z=setup(9*MiB);z.tweak({bad:true});await assert.rejects(transfer(z),/not verified/);});
test('reject invalid status and fatal authorization errors without re-reservation',async()=>{const x=setup(9*MiB);x.transport.send=async()=>({offset:x.blob.size,complete:true});await assert.rejects(transfer(x),/Unexpected/);x.transport.send=async()=>{throw Error('authorization revoked');};await assert.rejects(transfer(x),/revoked/);assert.equal(x.stats().confirmations,0);});
