/* Links files that already are on Drive. The user selects them in Google Picker,
 * which is what gives this app access under drive.file. Nothing is copied. */
(function(root,factory){
 if(typeof module==='object'&&module.exports)module.exports=factory;
 else root.createDockLinkExistingPrototype=factory;
})(typeof globalThis==='undefined'?this:globalThis,function create(opts){
 'use strict';
 const {rpc,chooseFiles,wait=ms=>new Promise(r=>setTimeout(r,ms))}=opts||{};
 if(typeof rpc!=='function'||typeof chooseFiles!=='function')throw Error('Missing link dependencies');
 async function link(fileId){
  for(let n=0;;n++){
   try{return await rpc('dockMediaLinkPrototype',{fileId});}
   // Access can lag a moment behind the selection.
   catch(error){if(n>=3||!/HTTP 40[34]/.test(String(error&&error.message)))throw error;await wait(500*2**n);}
  }
 }
 return Object.freeze({
  // A file the wiki already refers to: its name and whether it lies beside the wiki.
  async describe(id){const r=await rpc('dockMediaLinkPrototype',{fileId:id});return {name:String(r.name||''),beside:r.beside===true,reference:r.reference};},
  async pickFiles({onProgress=()=>{}}={}){
  const picked=await chooseFiles();
  if(picked==null)return null;
  if(!Array.isArray(picked)||!picked.length||picked.length>50||picked.some(x=>typeof x.id!=='string'||!/^[A-Za-z0-9_-]{10,200}$/.test(x.id)))throw Error('Invalid file selection');
  const out=[];
  for(const x of picked){
   onProgress(out.length,picked.length);
   try{
    const r=await link(x.id);
    if(!r||r.linked!==true||!r.reference||r.reference.id!==x.id)throw Error('File not confirmed');
    out.push(Object.freeze({ok:true,name:String(r.name||x.name||'Fil'),beside:r.beside===true,reference:Object.freeze({...r.reference}),sharing:['private','shared','link','others'].includes(r.sharing)?r.sharing:'shared'}));
   }catch(error){out.push(Object.freeze({ok:false,name:String(x.name||'Fil'),reason:(/\[(type|download|checksum|size)\]/.exec(String(error&&error.message))||[])[1]||'access'}));}
  }
  return out;
 }});
});
