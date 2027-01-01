/* AniMus packs and documents for plugins in the open wiki. The wiki never sees a token:
 * it gets the tiddlers' text, and hands over a new edition of the whole file.
 * window.tiddlyDockPacks: read(id), create({name,blob,progress}), update({id,blob,revision,progress}), choose(id)
 * window.tiddlyDockDocuments: choose(), take() */
'use strict';
const JSON_TYPE='application/json',UNIT=256*1024;
const code=e=>(/\[(access|type|download|size|changed|conflict|export)\]/.exec(String(e&&e.message))||[])[1]||(/HTTP 40[34]/.test(String(e&&e.message))?'access':'');
const fail=(name,cause)=>Object.assign(Error(name),{code:name,cause});
const bytesOf=base64=>Uint8Array.from(atob(base64),c=>c.charCodeAt(0));
module.exports=function create({rpc,host,chooseThese,chooseDocument,createHasher,createRpc,transfer,directUpload,origin,canEdit,fetch=window.fetch.bind(window)}){
 const coded=async run=>{try{return await run();}catch(e){const c=code(e);throw c?fail(c,e):e;}};
 async function hash(blob){const h=createHasher();for(let p=0;p<blob.size;p+=4*UNIT)h.update(new Uint8Array(await blob.slice(p,p+4*UNIT).arrayBuffer()));return h.digest('hex');}
 async function read(id,progress=()=>{}){
  return coded(async()=>{
   for(let n=0;;n++){
    const {token,...info}=await rpc('dockPackOpen',{fileId:id});
    let blob=null;
    try{
     const r=await fetch('https://www.googleapis.com/drive/v3/files/'+encodeURIComponent(id)+'?alt=media&supportsAllDrives=true',{headers:{Authorization:'Bearer '+token},cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer',redirect:'error'});
     if(r.ok)blob=await r.blob();
    }catch(_){}
    if(!blob){
     const parts=[],step=4*1024*1024;
     for(let p=0;p<info.size;p+=step){parts.push(bytesOf((await rpc('dockPackRead',{fileId:id,revision:info.revision,start:p,length:Math.min(step,info.size-p)})).base64));progress(Math.min(1,(p+step)/info.size));}
     blob=new Blob(parts);
    }
    // Never half a pack, and never one that was written while it was read.
    if(await hash(blob)===info.revision)return {...info,text:await blob.text()};
    if(n)throw fail('changed');
   }
  });
 }
 const whole=blob=>new Blob([blob],{type:JSON_TYPE});
 async function make({name,blob,progress=()=>{}}){
  if(!host.destination()&&!await host.chooseDestination())throw fail('cancelled');
  const r=await host.bridge.uploadFile({title:name,name,blob:whole(blob),onProgress:p=>{if(p.phase==='upload')progress(p.total?p.done/p.total:0);}});
  return {id:r.reference.id,revision:r.reference.revision,address:r.beside?'./'+encodeURIComponent(r.name):'https://drive.google.com/file/d/'+r.reference.id+'/view'};
 }
 async function update({id,blob,revision:base,progress=()=>{}}){
  return coded(async()=>{
   blob=whole(blob);const revision=await hash(blob),{name}=await rpc('dockPackOpen',{fileId:id});
   const nonce=Array.from(crypto.getRandomValues(new Uint8Array(16)),b=>b.toString(16).padStart(2,'0')).join('');
   const adapter=await createRpc({rpc,destination:'',replace:{id,base},nonce,name,mime:JSON_TYPE,size:blob.size,revision,...(origin?{origin}:{})});
   const onProgress=(done,total)=>progress(total?done/total:0);
   // The browser sends all but the last piece. The server sends that one, after making sure
   // that nobody else has changed the pack meanwhile. Until then Drive keeps the old one.
   const until=Math.floor((blob.size-1)/UNIT)*UNIT;
   if(origin&&until)await directUpload({blob,until,session:adapter.session,probe:adapter.transport.probe,onProgress});
   await transfer({blob,...adapter,onProgress});
   return {id,revision};
  });
 }
 let waiting=null;
 return {
  packs:Object.freeze({read,canEdit,choose:async id=>!!await chooseThese([id]),...(canEdit?{create:make,update}:{})}),
  documents:canEdit?Object.freeze({
   async choose(){
    const picked=await chooseDocument();if(!picked||!picked.length)return null;
    return coded(async()=>{
     let d;for(let n=0;;n++)try{d=await rpc('dockDocument',{fileId:picked[0].id});break;}catch(e){if(n>=3||code(e)!=='access')throw e;await new Promise(r=>setTimeout(r,500*2**n));}
     return new File([bytesOf(d.base64)],d.name,{type:d.mime});
    });
   },
   offer(file){waiting=file;window.dispatchEvent(new Event('tiddlydock-document'));},
   take(){const file=waiting;waiting=null;return file;}
  }):null
 };
};
