/* Gives one member of a shared wiki access to the files the wiki refers to. The
 * member selects them in Google Picker, many at a time. Writes nothing to the wiki
 * and changes no sharing: Picker only offers files already shared with the member. */
(function(root,factory){
 if(typeof module==='object'&&module.exports)module.exports=factory;
 else root.createDockMemberAccessPrototype=factory;
})(typeof globalThis==='undefined'?this:globalThis,function create(opts){
 'use strict';
 const {rpc,chooseThese,wait=ms=>new Promise(r=>setTimeout(r,ms))}=opts||{},CHECK=200,SHOW=50;
 if(typeof rpc!=='function'||typeof chooseThese!=='function')throw Error('Missing access dependencies');
 async function accept(reference){
  for(let n=0;;n++){
   try{return await rpc('dockMediaAcceptPrototype',{reference});}
   // Access can lag a moment behind the selection.
   catch(error){if(n>=3||!/HTTP 40[34]/.test(String(error&&error.message)))throw error;await wait(500*2**n);}
  }
 }
 // The server answers with positions in the list it was given.
 async function pickOut(method,field,references){
  const out=[];
  for(let at=0;at<references.length;at+=CHECK){
   const part=references.slice(at,at+CHECK),r=await rpc(method,{references:part}),list=r&&r[field];
   if(!Array.isArray(list)||list.some(n=>!Number.isInteger(n)||n<0||n>=part.length))throw Error('Invalid access answer');
   for(const n of list)out.push(part[n]);
  }
  return out;
 }
 return Object.freeze({
  batch:SHOW,
  missing:references=>pickOut('dockMediaMissingPrototype','missing',references),
  unshared:references=>pickOut('dockMediaSharingPrototype','unshared',references),
  // One Picker window with at most 50 files. Null means the member cancelled.
  async request(references,{onProgress=()=>{}}={}){
   const asked=references.slice(0,SHOW),picked=await chooseThese([...new Set(asked.map(r=>r.id))]);
   if(picked==null)return null;
   const ids=new Set(picked.map(x=>x&&x.id)),chosen=asked.filter(r=>ids.has(r.id)),out=[];
   for(const reference of asked){
    if(!ids.has(reference.id)){out.push({id:reference.id,status:'skipped'});continue;}
    onProgress(out.filter(x=>x.status!=='skipped').length,chosen.length);
    try{
     const r=await accept(reference);
     if(!r||r.accepted!==true||r.id!==reference.id)throw Error('Access not confirmed');
     out.push({id:reference.id,status:'ok'});
    }catch(error){out.push({id:reference.id,status:/\[changed\]/.test(String(error&&error.message))?'changed':'failed'});}
   }
   return out;
  }
 });
});
