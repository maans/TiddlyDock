/* Host-only adapter from ResumableTransfer to experimental Apps Script RPC.
 * rpc captures signed wiki session; nonce and operation are host runtime data,
 * not tiddler fields. Caller supplies an independently calculated source hash.
 */
(function(root,factory){
 if(typeof module==='object'&&module.exports)module.exports=factory;
 else root.createDockResumableRpcPrototype=factory;
})(typeof globalThis==='undefined'?this:globalThis,async function create(opts){
 'use strict';
 const {rpc,destination,nonce,name,mime,size,revision,signal,origin,wait=ms=>new Promise(r=>setTimeout(r,ms))}=opts;
 const abort=()=>{if(signal&&signal.aborted)throw Error('Upload cancelled; source retained');};
 abort();
 if(typeof rpc!=='function'||typeof destination!=='string'||typeof nonce!=='string'||!/^[a-f0-9]{32,64}$/.test(nonce)||typeof revision!=='string'||!/^[a-f0-9]{64}$/.test(revision))throw Error('Invalid upload setup');
 const init=await rpc('dockResumeStartPrototype',{destination,nonce,name,mime,size,revision,...(origin?{origin}:{})});
 if(!init||typeof init.operation!=='string'||!/^[a-f0-9]{64}$/.test(init.operation)||!Number.isSafeInteger(init.chunkSize)||init.chunkSize<256*1024||init.chunkSize>4*1024*1024||init.chunkSize%(256*1024)!==0)throw Error('Invalid host operation');
 const operation=init.operation;
 const encode=bytes=>{let s='';for(let i=0;i<bytes.length;i+=32768)s+=String.fromCharCode(...bytes.subarray(i,i+32768));return btoa(s);};
 const invoke=async(method,args={})=>{abort();return rpc(method,{operation,...args});};
 const transport={
  async probe(){
   for(let n=0;n<5;n++){
    const r=await invoke('dockResumeProbePrototype');
    if(!r||r.retryable!==true)return r;
    await wait(250*2**n);
   }
   throw Error('Drive unavailable; resume same operation later');
  },
  async send({offset,total,chunk}){
   if(total!==size||!(chunk instanceof Blob)||chunk.size>init.chunkSize||!chunk.size)throw Error('Invalid transfer chunk');
   const base64=encode(new Uint8Array(await chunk.arrayBuffer()));
   let r;
   // An RPC rejection may be fatal or uncertain; stop safely and preserve
   // nonce. A subsequent user retry starts by probing the same operation.
   r=await invoke('dockResumeChunkPrototype',{offset,length:chunk.size,base64});
   if(r&&r.retryable===true){await wait(250);throw Object.assign(Error('Retryable Drive response'),{retryable:true});}
   return r;
  },
  async confirm(){
   const r=await invoke('dockResumeConfirmPrototype');
   if(!r||!r.reference||r.reference.revision!==revision||r.reference.mime!==mime||r.reference.size!==size)throw Error('Host acknowledgment does not match source');
   return r;
  }
 };
 const session=async()=>origin?(await invoke('dockResumeDirectPrototype',{origin})||{}).uri:null;
 return Object.freeze({session,transport:Object.freeze(transport),chunkSize:init.chunkSize});
});
