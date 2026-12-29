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
 if(grant.linked===true)return {ref,linked:true,driveMime:String(grant.driveMime)};
 return {ref,driveMime:ref.mime};
}
// Uploaded and linked files alike may be moved and shared afterwards, but a file
// must still be the same bytes, the same type and downloadable for this user.
function dockRangeVerifyLinked_(ref,driveMime,meta){
 if(!meta||meta.id!==ref.id||meta.trashed||meta.mimeType!==driveMime||Number(meta.size)!==ref.size||meta.sha256Checksum!==ref.revision||!meta.capabilities||meta.capabilities.canDownload!==true)throw Error('Linked media unavailable or changed');
}
// Drive keeps the type a file was uploaded with. These are the same containers.
const DOCK_LINK_MIME={'video/x-m4v':'video/mp4','video/quicktime':'video/mp4','audio/x-m4a':'audio/mp4','audio/m4a':'audio/mp4','audio/mp3':'audio/mpeg','audio/x-mp3':'audio/mpeg','audio/wave':'audio/wav','audio/vnd.wave':'audio/wav'};
function dockLinkMeta_(id){
 const fields=DOCK_MEDIA_PROTOTYPE_FIELDS+',ownedByMe,permissions(type)';
 const meta=dockMediaPrototypeJson_(dockMediaPrototypeRequest_('https://www.googleapis.com/drive/v3/files/'+encodeURIComponent(id)+'?supportsAllDrives=true&fields='+encodeURIComponent(fields)),[200]);
 if(meta.id!==id||meta.trashed)throw Error('File unavailable [access]');
 // Own files, files shared with this user and shared drives. Google has already
 // checked that this user can read it; nothing about the sharing is changed.
 const mime=DOCK_LINK_MIME[meta.mimeType]||meta.mimeType;
 if(!DOCK_MEDIA_PROTOTYPE_MIME.test(mime))throw Error('Unsupported file type [type]');
 if(!meta.capabilities||meta.capabilities.canDownload!==true)throw Error('Download not allowed [download]');
 if(!/^[a-f0-9]{64}$/.test(meta.sha256Checksum||''))throw Error('Drive has no checksum for this file [checksum]');
 const size=Number(meta.size);
 if(!Number.isSafeInteger(size)||size<1||size>DOCK_RESUME_MAX)throw Error('File size not supported [size]');
 return {meta,reference:{version:1,storage:'tiddlydock',id,mime,size,revision:meta.sha256Checksum}};
}
function dockLinkRegister_(wikiId,reference,meta){
 const user=dockMediaPrototypeUser_();
 dockRangeVerifyLinked_(reference,meta.mimeType,meta);
 dockResumeProps_().setProperty(dockRangeKey_(wikiId,user,reference),JSON.stringify({wikiId,user,reference,linked:true,driveMime:meta.mimeType}));
}
function dockMediaLinkPrototype(request){
 const wikiId=dockMediaPrototypeWiki_(request&&request.session),{meta,reference}=dockLinkMeta_(dockFileId_(request.fileId));
 dockLinkRegister_(wikiId,reference,meta);
 const open=(meta.permissions||[]).some(p=>p&&p.type==='anyone');
 return {linked:true,name:String(meta.name||''),beside:dockMediaBeside_(wikiId,meta.parents),reference,own:meta.ownedByMe===true,sharing:meta.ownedByMe!==true?'others':open?'link':meta.shared===false?'private':'shared'};
}
// Members of a shared wiki, including those who can only read it. Under drive.file
// each person must select each file once; a selected folder does not cover its files.
// Returns the positions of references this user has not opened up yet. It asks
// Drive nothing, so it is quick for many files and reveals nothing about them.
function dockMediaMissingPrototype(request){
 const wikiId=dockSessionFile_(request&&request.session),user=dockMediaPrototypeUser_(),list=request.references;
 if(!Array.isArray(list)||!list.length||list.length>200)throw Error('Invalid reference list');
 const props=dockResumeProps_(),missing=[];
 list.forEach((x,n)=>{if(!props.getProperty(dockRangeKey_(wikiId,user,dockRangeRef_(x))))missing.push(n);});
 return {missing};
}
// This user's own files that somebody with access to the wiki cannot see. Compares
// Drive's permission IDs, which are the same for a person on every file. Returns
// positions only; nobody's address leaves the server, and nothing is changed.
function dockMediaSharingPrototype(request){
 const wikiId=dockSessionFile_(request&&request.session),user=dockMediaPrototypeUser_(),list=request.references;
 if(!Array.isArray(list)||!list.length||list.length>200)throw Error('Invalid reference list');
 const ask=id=>({url:'https://www.googleapis.com/drive/v3/files/'+encodeURIComponent(id)+'?supportsAllDrives=true&fields='+encodeURIComponent('id,ownedByMe,permissions(id,type)'),muteHttpExceptions:true,headers:{Authorization:'Bearer '+ScriptApp.getOAuthToken()}});
 const read=r=>{try{return r.getResponseCode()===200?JSON.parse(r.getContentText('UTF-8')):null;}catch(_){return null;}};
 const wiki=read(UrlFetchApp.fetchAll([ask(wikiId)])[0]);
 // Drive only lists permissions for people who may share the file.
 if(!wiki||!Array.isArray(wiki.permissions)||wiki.permissions.length<2)return {unshared:[]};
 const props=dockResumeProps_(),own=[];
 list.forEach((x,n)=>{const ref=dockRangeRef_(x);if(props.getProperty(dockRangeKey_(wikiId,user,ref)))own.push([n,ref.id]);});
 if(!own.length)return {unshared:[]};
 const unshared=[];
 UrlFetchApp.fetchAll(own.map(x=>ask(x[1]))).forEach((r,i)=>{
  const file=read(r);
  if(!file||file.ownedByMe!==true||!Array.isArray(file.permissions)||file.permissions.some(p=>p.type==='anyone'))return;
  const has=file.permissions.map(p=>p.id);
  if(wiki.permissions.some(p=>!has.includes(p.id)))unshared.push(own[i][0]);
 });
 return {unshared};
}
// After the selection: registers exactly the version the wiki refers to.
function dockMediaAcceptPrototype(request){
 const wikiId=dockSessionFile_(request&&request.session),wanted=dockRangeRef_(request.reference),{meta,reference}=dockLinkMeta_(wanted.id);
 if(JSON.stringify(reference)!==JSON.stringify(wanted))throw Error('File differs from the wiki [changed]');
 dockLinkRegister_(wikiId,wanted,meta);
 return {accepted:true,id:wanted.id};
}
function dockRangeMeta_(grant){
 const ref=grant.ref,meta=dockMediaPrototypeMetadata_(ref.id,false);
 dockRangeVerifyLinked_(ref,grant.driveMime,meta);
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
