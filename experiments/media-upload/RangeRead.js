/** Experimental authenticated range reader, requires MediaUpload + ResumableHost.
 * Access is limited to exact references registered by successful uploads for
 * this user and wiki. Arbitrary Drive IDs from wiki text are not authorized.
 */
const DOCK_RANGE_MAX=1024*1024;
function dockRangeRef_(ref){
 if(!ref||Object.keys(ref).sort().join(',')!=='id,mime,revision,size,storage,version'||ref.version!==1||ref.storage!=='tiddlydock')throw Error('Invalid range reference');
 dockResumeDescriptor_({name:'media',mime:ref.mime,size:ref.size,revision:ref.revision});
 return {version:1,storage:'tiddlydock',id:dockFileId_(ref.id),mime:ref.mime,size:ref.size,revision:ref.revision};
}
function dockRangeKey_(wikiId,user,ref){
 return 'dock.range.prototype.'+dockHash_(Utilities.newBlob(JSON.stringify([wikiId,user,ref])).getBytes());
}
function dockRangeRegister_(state,reference){
 // Called only inside final verified upload confirmation, not exposed as RPC.
 const ref=dockRangeRef_(reference),key=dockRangeKey_(state.wikiId,state.user,ref);
 dockResumeProps_().setProperty(key,JSON.stringify({wikiId:state.wikiId,user:state.user,reference:ref,folderId:state.folderId}));
}
function dockRangeGrant_(request){
 const wikiId=dockSessionFile_(request&&request.session),user=dockMediaPrototypeUser_(),ref=dockRangeRef_(request.reference);
 const raw=dockResumeProps_().getProperty(dockRangeKey_(wikiId,user,ref));
 if(!raw)throw Error('Media is not registered for this wiki and user');
 let grant;try{grant=JSON.parse(raw);}catch(_){throw Error('Invalid media registration');}
 if(grant.wikiId!==wikiId||grant.user!==user||JSON.stringify(grant.reference)!==JSON.stringify(ref))throw Error('Invalid media registration');
 return {ref,folderId:dockFileId_(grant.folderId)};
}
function dockRangeMeta_(grant){
 const ref=grant.ref,meta=dockMediaPrototypeMetadata_(ref.id,false);
 dockResumeVerifyMeta_({...ref,folderId:grant.folderId},meta);
 // Drive's monotonically increasing version detects changes during read,
 // including changes that return to the same content checksum.
 if(typeof meta.version!=='string'||!/^[0-9]+$/.test(meta.version))throw Error('Drive version unavailable');
 return meta.version;
}
function dockRangeCheckPrototype(request){
 const grant=dockRangeGrant_(request);
 return {version:dockRangeMeta_(grant),size:grant.ref.size,revision:grant.ref.revision};
}
// Direct reads need a bearer token; Drive has no one-file read address. The token
// has the user's existing drive.file grant. dockPickerConfig already returns the
// same kind of token to this page; this call adds registration and access checks.
function dockRangeGrantPrototype(request){
 const grant=dockRangeGrant_(request);
 dockRangeMeta_(grant);
 return {token:ScriptApp.getOAuthToken(),size:grant.ref.size,revision:grant.ref.revision};
}
function dockRangeReadPrototype(request){
 const grant=dockRangeGrant_(request),ref=grant.ref,start=request.start,length=request.length;
 if(!Number.isSafeInteger(start)||start<0||!Number.isSafeInteger(length)||length<=0||length>DOCK_RANGE_MAX||start+length>ref.size)throw Error('Invalid media range');
 const version=dockRangeMeta_(grant);
 if(request.version!==version)throw Error('Media version changed; reopen media');
 const end=start+length-1;
 const response=dockResumeFetch_('https://www.googleapis.com/drive/v3/files/'+encodeURIComponent(ref.id)+'?alt=media&supportsAllDrives=true',{headers:{Range:'bytes='+start+'-'+end,'Accept-Encoding':'identity'}});
 const encoding=dockResumeHeader_(response,'Content-Encoding');
 if(response.getResponseCode()!==206||dockResumeHeader_(response,'Content-Range')!=='bytes '+start+'-'+end+'/'+ref.size||(encoding!==null&&encoding.toLowerCase()!=='identity'))throw Error('Drive did not honor exact media range');
 const bytes=response.getBlob().getBytes();
 if(bytes.length!==length||dockRangeMeta_(grant)!==version)throw Error('Media changed during range read');
 return {start,length,size:ref.size,revision:ref.revision,version,base64:Utilities.base64Encode(bytes)};
}
