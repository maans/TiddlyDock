/* Transport-independent experimental resumable upload loop.
 * Host owns the Drive session URI/reservation and authenticates each RPC.
 * No Drive URL, bearer token, Base64 encoding or full-file buffer in this loop.
 * The transport must normalize Google's 308/Range and status probe responses,
 * verify reservation/permissions and confirm the final Drive file independently.
 */
(function(root,factory){
  if(typeof module==='object'&&module.exports)module.exports=factory;
  else root.dockResumableTransferPrototype=factory;
})(typeof globalThis==='undefined'?this:globalThis,async function transfer(opts){
  'use strict';
  const {blob,transport,chunkSize=8*1024*1024,maxRetries=4,signal,onProgress=()=>{}}=opts;
  const unit=256*1024;
  if(!(blob instanceof Blob)||!Number.isSafeInteger(blob.size)||blob.size<1)throw Error('Invalid source Blob');
  if(!Number.isSafeInteger(chunkSize)||chunkSize<unit||chunkSize%unit!==0||chunkSize>32*1024*1024)throw Error('Invalid chunk size');
  if(!Number.isSafeInteger(maxRetries)||maxRetries<0||maxRetries>10)throw Error('Invalid retry limit');
  if(!transport||typeof transport.probe!=='function'||typeof transport.send!=='function'||typeof transport.confirm!=='function')throw Error('Missing host transport');
  const checkAbort=()=>{if(signal&&signal.aborted)throw Error('Upload cancelled; source retained');};
  const normalize=r=>{
    if(!r||!Number.isSafeInteger(r.offset)||r.offset<0||r.offset>blob.size||typeof r.complete!=='boolean'||(r.complete!==(r.offset===blob.size)))throw Error('Invalid upload status');
    return r;
  };
  checkAbort();
  let state=normalize(await transport.probe({size:blob.size,signal})),stalls=0;
  onProgress(state.offset,blob.size);
  while(!state.complete){
    checkAbort();
    const start=state.offset,end=Math.min(start+chunkSize,blob.size);
    let response;
    try {
      response=await transport.send({offset:start,total:blob.size,chunk:blob.slice(start,end),signal});
    }catch(error){
      checkAbort();
      // Transport distinguishes transient/uncertain errors from fatal permission,
      // expiry and validation errors. Never open a new session automatically.
      if(!error||error.retryable!==true)throw error;
      response=await transport.probe({size:blob.size,signal});
    }
    checkAbort();
    const next=normalize(response);
    if(next.offset<start||next.offset>end)throw Error('Unexpected confirmed offset');
    stalls=next.offset===start?stalls+1:0;
    if(stalls>maxRetries)throw Error('Upload paused: retry using the same reservation');
    state=next;
    onProgress(state.offset,blob.size);
  }
  checkAbort();
  const result=await transport.confirm({size:blob.size,mime:blob.type,signal});
  if(!result||result.confirmed!==true||result.readable!==true||!result.reference||result.reference.size!==blob.size||result.reference.mime!==blob.type)throw Error('Upload not verified; source retained');
  return result;
});
