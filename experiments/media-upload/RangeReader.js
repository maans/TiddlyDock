/* Host-side bounded range reader. Not a streaming URL, service worker, MSE
 * player or PDF integration. Authenticated RPC must capture the wiki session.
 */
(function(root,factory){
 if(typeof module==='object'&&module.exports)module.exports=factory;
 else root.createDockRangeReaderPrototype=factory;
})(typeof globalThis==='undefined'?this:globalThis,function create(opts){
 'use strict';
 const {rpc,reference,blockSize=1024*1024,cacheBytes=8*1024*1024,maxRead=4*1024*1024,wait=ms=>new Promise(r=>setTimeout(r,ms))}=opts;
 const MiB=1024*1024;
 if(typeof rpc!=='function'||!reference||Object.keys(reference).sort().join(',')!=='id,mime,revision,size,storage,version'||reference.version!==1||reference.storage!=='tiddlydock'||typeof reference.id!=='string'||!/^[A-Za-z0-9_-]{10,200}$/.test(reference.id)||typeof reference.mime!=='string'||!Number.isSafeInteger(reference.size)||reference.size<=0||typeof reference.revision!=='string'||!/^[a-f0-9]{64}$/.test(reference.revision))throw Error('Invalid reader reference');
 if(!Number.isSafeInteger(blockSize)||blockSize<1||blockSize>MiB||!Number.isSafeInteger(cacheBytes)||cacheBytes<0||cacheBytes>32*MiB||!Number.isSafeInteger(maxRead)||maxRead<1||maxRead>4*MiB)throw Error('Invalid reader limits');
 const ref=Object.freeze({...reference}),cache=new Map();
 let used=0,version=null,closed=false,queued=0,tail=Promise.resolve();
 function clear(){cache.clear();used=0;version=null;}
 function abort(signal){if(closed||signal&&signal.aborted)throw Error('Media read cancelled');}
 function remember(start,bytes){
  if(bytes.byteLength>cacheBytes)return;
  while(used+bytes.byteLength>cacheBytes&&cache.size){const key=cache.keys().next().value;used-=cache.get(key).byteLength;cache.delete(key);}
  cache.set(start,bytes);used+=bytes.byteLength;
 }
 async function check(signal){
  abort(signal);
  const r=await rpc('dockRangeCheckPrototype',{reference:ref});
  abort(signal);
  if(!r||typeof r.version!=='string'||!/^[0-9]+$/.test(r.version)||r.revision!==ref.revision||r.size!==ref.size)throw Error('Media access or version not confirmed');
  if(version!==r.version){clear();version=r.version;}
 }
 async function block(start,signal){
  abort(signal);
  if(cache.has(start)){const bytes=cache.get(start);cache.delete(start);cache.set(start,bytes);return bytes;}
  const length=Math.min(blockSize,ref.size-start);
  const r=await rpc('dockRangeReadPrototype',{reference:ref,start,length,version});
  abort(signal);
  if(!r||r.start!==start||r.length!==length||r.size!==ref.size||r.revision!==ref.revision||r.version!==version||typeof r.base64!=='string'||r.base64.length!==4*Math.ceil(length/3)||!/^[A-Za-z0-9+/]+={0,2}$/.test(r.base64))throw Error('Media range response mismatch');
  const bytes=Uint8Array.from(atob(r.base64),c=>c.charCodeAt(0));
  if(bytes.byteLength!==length)throw Error('Media range length mismatch');
  remember(start,bytes);return bytes;
 }
 async function once(start,length,signal){
  // Even a cache hit needs an authorization and version check. No persistent
  // storage. Already delivered bytes cannot be remotely revoked.
  await check(signal);
  const out=new Uint8Array(length);
  for(let p=start;p<start+length;){
   const offset=Math.floor(p/blockSize)*blockSize,bytes=await block(offset,signal),from=p-offset,n=Math.min(bytes.byteLength-from,start+length-p);
   out.set(bytes.subarray(from,from+n),p-start);p+=n;
  }
  abort(signal);
  const prior=version;await check(signal);
  if(prior!==version)throw Error('Media version changed during read');
  return out;
 }
 function read(start,length,{signal}={}){
  if(closed||signal&&signal.aborted)return Promise.reject(Error('Media read cancelled'));
  if(!Number.isSafeInteger(start)||start<0||!Number.isSafeInteger(length)||length<=0||length>maxRead||start+length>ref.size)return Promise.reject(Error('Invalid media read range'));
  if(queued>=4)return Promise.reject(Error('Too many queued media reads'));
  queued++;
  // Serialize per reader: bounded buffers and no stale cache races on seek.
  const task=tail.then(async()=>{
   try{
    for(let attempt=0;;attempt++){
     try{return await once(start,length,signal);}
     catch(error){
      // Drive bumps a file's version shortly after upload (indexing, previews)
      // without changing its bytes. Discard everything and read again from one
      // stable version. The server still requires the exact SHA-256 on every
      // check, so changed content can never be accepted by a retry.
      clear();
      if(attempt>=3||!/Media (?:version )?changed/.test(String(error&&error.message)))throw error;
      abort(signal);await wait(400*2**attempt);abort(signal);
     }
    }
   }catch(error){clear();throw error;}
   finally{queued--;}
  });
  tail=task.catch(()=>{});return task;
 }
 return Object.freeze({reference:ref,size:ref.size,mime:ref.mime,read,prefetch:async(start,length,options)=>{await read(start,length,options);},close(){closed=true;clear();}});
});
