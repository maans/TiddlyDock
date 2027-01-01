/** Host-side staged direct file upload. Avoids ever creating a binary tiddler.
 * All dependencies injected by trusted host (no OAuth/session URI in wiki).
 * Not installed in production. A locally pinned incremental SHA-256 factory
 * is required; the browser bundle for it is a separate release gate.
 */
(function(root,factory){
 if(typeof module==='object'&&module.exports)module.exports=factory;
 else root.createDockLargeMediaBridge=factory;
})(typeof globalThis==='undefined'?this:globalThis,function create(opts){
 'use strict';
 const {rpc,chooseFolder,createHasher,createRpc,transfer,directUpload=null,origin=null,isRendererReady=()=>false,randomNonce=()=>Array.from(crypto.getRandomValues(new Uint8Array(16)),b=>b.toString(16).padStart(2,'0')).join('')}=opts||{};
 const maxSize=1024*1024*1024,block=1024*1024,pattern=/^(?:image\/(?:png|jpeg|webp|gif|avif)|audio\/(?:mpeg|mp3|mp4|wav|x-wav|ogg|webm|aac|flac|aiff|x-aiff)|video\/(?:mp4|webm)|application\/pdf|text\/html|application\/json)$/;
 if([rpc,chooseFolder,createHasher,createRpc,transfer].some(fn=>typeof fn!=='function'))throw Error('Missing direct media dependencies');
 let destination=null,suggestion=null,selecting=false,active=false;
 const operations=new Map();
 function abort(signal){if(signal&&signal.aborted)throw Error('Upload cancelled; local file retained');}
 const accept=r=>({folder:r.folder,token:r.destination,name:String(r.name||''),shared:r.shared===true});
 // The folder used last for this wiki, otherwise the wiki's own folder, if any.
 async function restoreDestination(){
  const r=await rpc('dockMediaFolder',{});
  if(r&&typeof r.suggest==='string')suggestion=r.suggest;
  if(!destination&&!selecting&&r&&typeof r.destination==='string'&&r.destination)destination=accept(r);
  return !!destination;
 }
 async function chooseDestination(){
  if(selecting||active)throw Error('Media operation in progress');
  selecting=true;
  try{
   const folder=await chooseFolder(suggestion);if(folder==null)return false;
   if(typeof folder!=='string'||!/^[A-Za-z0-9_-]{10,200}$/.test(folder))throw Error('Invalid folder selection');
   const result=await rpc('dockMediaSelectFolder',{folderId:folder});
   if(!result||typeof result.destination!=='string'||!result.destination)throw Error('Destination not authorized');
   destination=accept({folder,...result});return true;
  }finally{selecting=false;}
 }
 function getStatus(mime){return Object.freeze({destinationSelected:!!destination,canUpload:typeof mime==='string'&&pattern.test(mime)&&isRendererReady(mime)===true&&!selecting&&!active,maxSize});}
 async function uploadFile({title,name,blob,signal,onProgress=()=>{}}={}){
  if(!(blob instanceof Blob)||!getStatus(blob.type).canUpload||!destination||typeof title!=='string'||!title.trim()||typeof name!=='string'||!name.trim()||name.length>255||/[\x00-\x1f\x7f/\\]/.test(name)||!Number.isSafeInteger(blob.size)||blob.size<1||blob.size>maxSize)throw Error('Direct media upload unavailable or invalid');
  active=true;
  try{
   const dest=destination,mime=blob.type,size=blob.size,hasher=createHasher();
   if(!hasher||typeof hasher.update!=='function'||typeof hasher.digest!=='function')throw Error('Incremental checksum unavailable');
   for(let p=0;p<size;){
    abort(signal);const end=Math.min(p+block,size),bytes=new Uint8Array(await blob.slice(p,end).arrayBuffer());
    abort(signal);hasher.update(bytes);p=end;onProgress({phase:'hash',done:p,total:size});
   }
   const revision=hasher.digest('hex');
   if(typeof revision!=='string'||!/^[a-f0-9]{64}$/.test(revision))throw Error('Invalid source checksum');
   abort(signal);
   const key=JSON.stringify([dest.folder,title,name,mime,size,revision]);
   if(!operations.has(key)){
    if(operations.size>=128)throw Error('Too many media operations; review recovery before starting another');
    const nonce=randomNonce();if(typeof nonce!=='string'||!/^[a-f0-9]{32,64}$/.test(nonce))throw Error('Invalid operation nonce');
    operations.set(key,nonce);
   }
   const adapter=await createRpc({rpc,destination:dest.token,nonce:operations.get(key),name,mime,size,revision,signal,...(directUpload&&origin?{origin}:{})});
   const report=(done,total)=>onProgress({phase:'upload',done,total});
   // Optional accelerator. Whatever it achieves is probed again and confirmed by
   // the ordinary transfer below, which also finishes anything left over.
   if(directUpload&&origin)await directUpload({blob,session:adapter.session,probe:adapter.transport.probe,signal,onProgress:report});
   const result=await transfer({blob,...adapter,signal,onProgress:report});
   abort(signal);
   const ref=result&&result.reference;
   if(!result||result.confirmed!==true||result.readable!==true||!ref||Object.keys(ref).sort().join(',')!=='id,mime,revision,size,storage,version'||ref.version!==1||ref.storage!=='tiddlydock'||typeof ref.id!=='string'||!/^[A-Za-z0-9_-]{10,200}$/.test(ref.id)||ref.mime!==mime||ref.size!==size||ref.revision!==revision)throw Error('Unconfirmed direct media upload');
   return Object.freeze({confirmed:true,readable:true,reference:Object.freeze({...ref}),name,beside:result.beside===true});
  }finally{active=false;}
 }
 return Object.freeze({chooseDestination,restoreDestination,destination:()=>destination&&Object.freeze({id:destination.folder,name:destination.name,shared:destination.shared}),bridge:Object.freeze({getStatus,uploadFile})});
});
