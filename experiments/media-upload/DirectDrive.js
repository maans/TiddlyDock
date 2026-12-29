/* Direct browser <-> Drive transfer. Experimental, host side only.
 *
 * Upload: the server creates the resumable session for this page's origin and
 * hands over its URI, which can only fill the one reserved file. The browser
 * needs no OAuth token. Every outcome is judged by the server's own probe and
 * final SHA-256 confirmation, never by the browser's response.
 *
 * Read: Drive has no equivalent one-file address, so a short-lived token is
 * fetched per opened file, after the server has checked registration and access.
 * It is kept in this closure only: not in window, the wiki, storage or errors.
 */
(function(root,factory){
 if(typeof module==='object'&&module.exports)module.exports=factory();
 else root.dockDirectDrivePrototype=factory();
})(typeof globalThis==='undefined'?this:globalThis,function(){
 'use strict';
 const MiB=1024*1024;
 const UPLOAD=/^https:\/\/www\.googleapis\.com\/upload\/drive\/v3\/files(?:\/[A-Za-z0-9_-]{10,200})?\?/;
 function put({uri,blob,offset,until,signal,onProgress,XHR,stallMs}){
  return new Promise(resolve=>{
   const xhr=new XHR();let timer=null;
   const done=()=>{clearTimeout(timer);if(signal)signal.removeEventListener('abort',stop);resolve();};
   const stop=()=>xhr.abort();
   const alive=()=>{clearTimeout(timer);timer=setTimeout(stop,stallMs);};
   xhr.open('PUT',uri);
   const part=offset>0||until<blob.size;
   if(part)xhr.setRequestHeader('Content-Range','bytes '+offset+'-'+(until-1)+'/'+blob.size);
   xhr.upload.onprogress=e=>{alive();onProgress(Math.min(blob.size,offset+e.loaded),blob.size);};
   xhr.onloadend=done;
   if(signal)signal.addEventListener('abort',stop,{once:true});
   alive();xhr.send(part?blob.slice(offset,until):blob);
  });
 }
 // `until` stops earlier, so that somebody else can send the last piece.
 // Returns the server-confirmed state. Incomplete means: carry on with chunks.
 async function upload({blob,until=blob.size,session,probe,signal,onProgress=()=>{},XHR=globalThis.XMLHttpRequest,stallMs=60000,attempts=4}){
  const abort=()=>{if(signal&&signal.aborted)throw Error('Upload cancelled; source retained');};
  let state=await probe();
  if(state.complete||state.offset===until)return state;
  const uri=await session();
  if(typeof uri!=='string'||!UPLOAD.test(uri))return state;
  for(let idle=0,n=0;n<attempts&&idle<2;n++){
   abort();
   await put({uri,blob,offset:state.offset,until,signal,onProgress,XHR,stallMs});
   abort();
   const next=await probe();
   if(next.complete||next.offset===until)return next;
   if(!Number.isSafeInteger(next.offset)||next.offset<state.offset)throw Error('Unexpected confirmed offset');
   idle=next.offset===state.offset?idle+1:0;
   state=next;onProgress(state.offset,blob.size);
  }
  return state;
 }
 // Same interface as RangeReader, with larger steps. `fallback` is the RPC reader.
 function reader({rpc,fallback,fetch=globalThis.fetch.bind(globalThis),maxRead=16*MiB,onRoute=()=>{}}){
  const ref=fallback.reference,file='https://www.googleapis.com/drive/v3/files/'+encodeURIComponent(ref.id);
  let token=null,closed=false,direct=true,used=null,tail=Promise.resolve();
  const route=name=>{if(used!==name){used=name;onRoute(name);}};
  async function grant(){
   const r=await rpc('dockRangeGrantPrototype',{reference:ref});
   if(!r||typeof r.token!=='string'||!r.token||r.size!==ref.size||r.revision!==ref.revision)throw Error('Private media not authorized');
   token=r.token;
  }
  async function get(url,headers,signal){
   for(let n=0;;n++){
    if(!token)await grant();
    const r=await fetch(url,{headers:{...headers,Authorization:'Bearer '+token},signal,cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer',redirect:'error'});
    if(r.status!==401||n)return r;
    token=null; // expired: ask the server again, once
   }
  }
  async function unchanged(signal){
   const r=await get(file+'?supportsAllDrives=true&fields=id,trashed,size,sha256Checksum',{},signal);
   if(!r.ok)throw Error('Private media not authorized');
   const m=await r.json();
   if(m.id!==ref.id||m.trashed||Number(m.size)!==ref.size||m.sha256Checksum!==ref.revision)throw Object.assign(Error('Media content changed'),{fatal:true});
  }
  async function once(start,length,signal){
   const r=await get(file+'?alt=media&supportsAllDrives=true',{Range:'bytes='+start+'-'+(start+length-1)},signal);
   if(r.status!==206&&!(r.status===200&&start===0&&length===ref.size))throw Error('Drive did not honor exact media range');
   const bytes=new Uint8Array(await r.arrayBuffer());
   if(bytes.byteLength!==length)throw Error('Media range length mismatch');
   await unchanged(signal);
   return bytes;
  }
  async function chunks(start,length,options){
   const out=new Uint8Array(length);
   for(let p=0;p<length;){const n=Math.min(4*MiB,length-p);out.set(await fallback.read(start+p,n,options),p);p+=n;}
   return out;
  }
  function read(start,length,{signal}={}){
   if(closed||signal&&signal.aborted)return Promise.reject(Error('Media read cancelled'));
   if(!Number.isSafeInteger(start)||start<0||!Number.isSafeInteger(length)||length<=0||length>maxRead||start+length>ref.size)return Promise.reject(Error('Invalid media read range'));
   const task=tail.then(async()=>{
    const abort=()=>{if(closed||signal&&signal.aborted)throw Error('Media read cancelled');};
    abort();
    if(direct){
     try{const bytes=await once(start,length,signal);abort();route('direct');return bytes;}
     catch(error){
      abort();
      if(error&&error.fatal)throw error;
      // Network, CORS or permission trouble. The server path decides afresh
      // whether this user may read, so falling back never widens access.
      direct=false;token=null;
     }
    }
    const bytes=await chunks(start,length,{signal});route('server');return bytes;
   });
   tail=task.catch(()=>{});return task;
  }
  return Object.freeze({reference:ref,size:ref.size,mime:ref.mime,maxRead,read,prefetch:async(s,n,o)=>{await read(s,n,o);},close(){closed=true;token=null;fallback.close();}});
 }
 return Object.freeze({upload,reader});
});
