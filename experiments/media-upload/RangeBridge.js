/** Host-only factory for the staged wiki-facing private range bridge.
 * rpc captures the authenticated wiki session. No raw RPC, credentials or
 * registration methods exposed. The production host does not install this yet.
 */
(function(root,factory){
 if(typeof module==='object'&&module.exports)module.exports=factory;
 else root.createDockRangeBridgePrototype=factory;
})(typeof globalThis==='undefined'?this:globalThis,function create(opts){
 'use strict';
 const {rpc,createReader,wrapReader=x=>x}=opts||{};
 if(typeof rpc!=='function'||typeof createReader!=='function')throw Error('Missing private media host');
 return Object.freeze({async openRangeReader(reference){
  // The reader validates shape locally; the server verifies registration and
  // current Drive permissions before returning any bytes.
  const reader=createReader({rpc,reference});
  try{
   const status=await rpc('dockRangeCheckPrototype',{reference:reader.reference});
   if(!status||status.size!==reader.size||status.revision!==reader.reference.revision||typeof status.version!=='string'||!/^[0-9]+$/.test(status.version))throw Error('Private media not authorized');
   return wrapReader(reader);
  }catch(error){reader.close();throw error;}
 }});
});
