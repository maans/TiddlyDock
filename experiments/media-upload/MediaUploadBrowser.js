/* Experimental host-side bridge. Not loaded by the production browser.
 * rpc captures authenticated wiki session inside the host; chooseFolder wraps
 * the existing authorized Google Picker. No OAuth or session tokens reach the wiki.
 */
(function(root,factory){
  if(typeof module==='object'&&module.exports)module.exports=factory;
  else root.createDockMediaUploadPrototype=factory;
})(typeof globalThis==='undefined'?this:globalThis,function createDockMediaUploadPrototype(opts){
  'use strict';
  const {rpc,chooseFolder,isResolverReady=()=>false}=opts;
  const limit=4*1024*1024;
  const mimePattern=/^(?:image\/(?:png|jpeg|webp|gif|avif)|audio\/(?:mpeg|mp3|mp4|wav|x-wav|ogg|webm|aac|flac|aiff|x-aiff)|video\/(?:mp4|webm)|application\/pdf)$/;
  const valid=(m,s,h)=>typeof m==='string'&&mimePattern.test(m)&&Number.isSafeInteger(s)&&s>0&&s<=limit&&typeof h==='string'&&/^[a-f0-9]{64}$/.test(h);
  const idOk=id=>typeof id==='string'&&/^[A-Za-z0-9_-]{10,200}$/.test(id);
  const refOf=r=>{
    if(!r||Object.keys(r).sort().join(',')!=='id,mime,revision,size,storage,version'||r.version!==1||r.storage!=='tiddlydock'||!idOk(r.id)||!valid(r.mime,r.size,r.revision))throw Error('Invalid private media reference');
    return Object.freeze({...r});
  };
  const digest=async bytes=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join('');
  const encode=bytes=>{let s='';for(let i=0;i<bytes.length;i+=32768)s+=String.fromCharCode(...bytes.subarray(i,i+32768));return btoa(s);};
  const verified=async(blob,mime,size,revision)=>{
    if(!(blob instanceof Blob)||blob.type!==mime||blob.size!==size)throw Error('Media descriptor mismatch');
    const bytes=new Uint8Array(await blob.arrayBuffer());
    if(await digest(bytes)!==revision)throw Error('Media checksum mismatch');
    return bytes;
  };
  let destination=null,selecting=false,active=0;
  // Reservations survive failed commit RPCs for the life of this host session.
  // Never silently re-reserve a previously attempted upload.
  const reservations=new Map();
  async function chooseDestination(){
    if(selecting||active)throw Error('Media operation in progress');
    selecting=true;
    try {
      const folder=await chooseFolder(); // null means Picker cancelled
      if(folder==null)return false;
      if(!idOk(folder))throw Error('Invalid selected folder');
      const result=await rpc('dockMediaSelectFolderPrototype',{folderId:folder});
      if(!result||typeof result.destination!=='string'||!result.destination)throw Error('Destination not authorized');
      destination={folder,token:result.destination};
      return true;
    }finally{selecting=false;}
  }
  function getStatus(){return Object.freeze({canUpload:typeof rpc==='function'&&typeof chooseFolder==='function',privateResolverReady:isResolverReady()===true,destinationSelected:!!destination});}
  async function uploadConfirmed(item){
    if(selecting||!destination||!getStatus().privateResolverReady)throw Error('Select destination and install private media rendering first');
    if(!item||typeof item.title!=='string'||!item.title||typeof item.name!=='string'||!item.name.trim()||item.name.length>255||/[\x00-\x1f\x7f/\\]/.test(item.name)||!valid(item.mime,item.size,item.revision))throw Error('Invalid upload');
    const {title,name,mime,size,revision,blob}=item,dest=destination;
    active++;
    try {
      const bytes=await verified(blob,mime,size,revision);
      const key=JSON.stringify([dest.folder,title,name,mime,size,revision]);
      let entry=reservations.get(key);
      if(!entry){entry={reservation:null,inflight:null,result:null};reservations.set(key,entry);}
      if(entry.result)return entry.result;
      if(!entry.inflight){
        entry.inflight=(async()=>{
          if(!entry.reservation){
            const r=await rpc('dockMediaReservePrototype',{destination:dest.token,name,mime,size,revision});
            if(!r||typeof r.reservation!=='string'||!r.reservation)throw Error('Upload reservation unavailable');
            entry.reservation=r.reservation;
          }
          const r=await rpc('dockMediaCommitPrototype',{reservation:entry.reservation,base64:encode(bytes)});
          if(!r||r.confirmed!==true||r.readable!==true)throw Error('Unconfirmed upload');
          const reference=refOf(r.reference);
          if(reference.mime!==mime||reference.size!==size||reference.revision!==revision)throw Error('Upload acknowledgment mismatch');
          return entry.result=Object.freeze({confirmed:true,readable:true,reference});
        })().finally(()=>{entry.inflight=null;});
      }
      return await entry.inflight;
    }finally{active--;}
  }
  async function resolve(reference){
    const ref=refOf(reference);
    const r=await rpc('dockMediaReadPrototype',{reference:ref});
    if(!r||r.mime!==ref.mime||r.size!==ref.size||r.revision!==ref.revision||typeof r.base64!=='string'||r.base64.length!==4*Math.ceil(ref.size/3)||!/^[A-Za-z0-9+/]+={0,2}$/.test(r.base64))throw Error('Private media response mismatch');
    const blob=new Blob([Uint8Array.from(atob(r.base64),c=>c.charCodeAt(0))],{type:ref.mime});
    await verified(blob,ref.mime,ref.size,ref.revision);
    return blob;
  }
  // Host keeps folder selection out of the public wiki bridge; invoke via host UI.
  return Object.freeze({chooseDestination,bridge:Object.freeze({getStatus,uploadConfirmed,resolve})});
});
