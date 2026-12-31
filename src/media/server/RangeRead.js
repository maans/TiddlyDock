/** Reading files that a wiki refers to. A file must be registered for this user and
 * wiki, by a confirmed upload or by the user's own selection in Google's window. */
const DOCK_RANGE_MAX=1024*1024;
function dockRangeRef_(ref){
 if(!ref||Object.keys(ref).sort().join(',')!=='id,mime,revision,size,storage,version'||ref.version!==1||ref.storage!=='tiddlydock')throw Error('Invalid range reference');
 dockResumeDescriptor_({name:'media',mime:ref.mime,size:ref.size,revision:ref.revision});
 return {version:1,storage:'tiddlydock',id:dockFileId_(ref.id),mime:ref.mime,size:ref.size,revision:ref.revision};
}
function dockRangeKey_(wikiId,user,ref){
 return 'dock.media.file.'+dockHash_(Utilities.newBlob(JSON.stringify([wikiId,user,ref])).getBytes());
}
// The key covers wiki, user and the exact version; the value is Drive's own type. Many
// files must fit in the user's property store, so nothing is stored twice.
function dockRangeRegister_(wikiId,user,reference,driveMime){
 try{dockResumeProps_().setProperty(dockRangeKey_(wikiId,user,dockRangeRef_(reference)),String(driveMime));}
 catch(_){throw Error('Too many remembered files [full]');}
}
function dockRangeGrant_(request){
 const wikiId=dockSessionFile_(request&&request.session),user=dockMediaUser_(),ref=dockRangeRef_(request.reference);
 const driveMime=dockResumeProps_().getProperty(dockRangeKey_(wikiId,user,ref));
 if(!driveMime)throw Error('Media is not registered for this wiki and user');
 return {ref,driveMime};
}
// Uploaded and linked files alike may be moved and shared afterwards, but a file
// must still be the same bytes, the same type and downloadable for this user.
function dockRangeVerifyLinked_(ref,driveMime,meta){
 if(!meta||meta.id!==ref.id||meta.trashed||meta.mimeType!==driveMime||Number(meta.size)!==ref.size||meta.sha256Checksum!==ref.revision||!meta.capabilities||meta.capabilities.canDownload!==true)throw Error('Linked media unavailable or changed');
}
// Drive keeps the type a file was uploaded with. These are the same containers.
const DOCK_LINK_MIME={'video/x-m4v':'video/mp4','video/quicktime':'video/mp4','audio/x-m4a':'audio/mp4','audio/m4a':'audio/mp4','audio/mp3':'audio/mpeg','audio/x-mp3':'audio/mpeg','audio/wave':'audio/wav','audio/vnd.wave':'audio/wav'};
function dockLinkMeta_(id){
 const fields=DOCK_MEDIA_FIELDS+',ownedByMe,permissions(type)';
 const meta=dockMediaJson_(dockMediaRequest_('https://www.googleapis.com/drive/v3/files/'+encodeURIComponent(id)+'?supportsAllDrives=true&fields='+encodeURIComponent(fields)),[200]);
 if(meta.id!==id||meta.trashed)throw Error('File unavailable [access]');
 // Own files, files shared with this user and shared drives. Google has already
 // checked that this user can read it; nothing about the sharing is changed.
 const mime=DOCK_LINK_MIME[meta.mimeType]||meta.mimeType;
 if(!DOCK_MEDIA_MIME.test(mime)||mime==='text/html')throw Error('Unsupported file type [type]');
 if(!meta.capabilities||meta.capabilities.canDownload!==true)throw Error('Download not allowed [download]');
 if(!/^[a-f0-9]{64}$/.test(meta.sha256Checksum||''))throw Error('Drive has no checksum for this file [checksum]');
 const size=Number(meta.size);
 if(!Number.isSafeInteger(size)||size<1||size>DOCK_RESUME_MAX)throw Error('File size not supported [size]');
 return {meta,reference:{version:1,storage:'tiddlydock',id,mime,size,revision:meta.sha256Checksum}};
}
function dockLinkRegister_(wikiId,reference,meta){
 const user=dockMediaUser_();
 dockRangeVerifyLinked_(reference,meta.mimeType,meta);
 dockRangeRegister_(wikiId,user,reference,meta.mimeType);
}
function dockMediaLink(request){
 const wikiId=dockMediaWiki_(request&&request.session),{meta,reference}=dockLinkMeta_(dockFileId_(request.fileId));
 dockLinkRegister_(wikiId,reference,meta);
 const open=(meta.permissions||[]).some(p=>p&&p.type==='anyone');
 return {linked:true,name:String(meta.name||''),beside:dockMediaBeside_(wikiId,meta.parents),reference,own:meta.ownedByMe===true,sharing:meta.ownedByMe!==true?'others':open?'link':meta.shared===false?'private':'shared'};
}
// Members of a shared wiki, including those who can only read it. Under drive.file
// each person must select each file once; a selected folder does not cover its files.
// Returns the positions of references this user has not opened up yet. It asks
// Drive nothing, so it is quick for many files and reveals nothing about them.
function dockMediaMissing(request){
 const wikiId=dockSessionFile_(request&&request.session),user=dockMediaUser_(),list=request.references;
 if(!Array.isArray(list)||!list.length||list.length>200)throw Error('Invalid reference list');
 const known=dockResumeProps_().getProperties(),missing=[];
 list.forEach((x,n)=>{if(!known[dockRangeKey_(wikiId,user,dockRangeRef_(x))])missing.push(n);});
 return {missing};
}
// This user's own files that somebody with access to the wiki cannot see. Compares
// Drive's permission IDs, which are the same for a person on every file. Returns
// positions only; nobody's address leaves the server, and nothing is changed.
function dockMediaSharing(request){
 const wikiId=dockSessionFile_(request&&request.session),user=dockMediaUser_(),list=request.references;
 if(!Array.isArray(list)||!list.length||list.length>200)throw Error('Invalid reference list');
 const ask=id=>({url:'https://www.googleapis.com/drive/v3/files/'+encodeURIComponent(id)+'?supportsAllDrives=true&fields='+encodeURIComponent('id,ownedByMe,permissions(id,type)'),muteHttpExceptions:true,headers:{Authorization:'Bearer '+ScriptApp.getOAuthToken()}});
 const read=r=>{try{return r.getResponseCode()===200?JSON.parse(r.getContentText('UTF-8')):null;}catch(_){return null;}};
 const wiki=read(UrlFetchApp.fetchAll([ask(wikiId)])[0]);
 // Drive only lists permissions for people who may share the file.
 if(!wiki||!Array.isArray(wiki.permissions)||wiki.permissions.length<2)return {unshared:[]};
 const known=dockResumeProps_().getProperties(),own=[];
 list.forEach((x,n)=>{const ref=dockRangeRef_(x);if(known[dockRangeKey_(wikiId,user,ref)])own.push([n,ref.id]);});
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
function dockMediaAccept(request){
 const wikiId=dockSessionFile_(request&&request.session),wanted=dockRangeRef_(request.reference),{meta,reference}=dockLinkMeta_(wanted.id);
 if(JSON.stringify(reference)!==JSON.stringify(wanted))throw Error('File differs from the wiki [changed]');
 dockLinkRegister_(wikiId,wanted,meta);
 return {accepted:true,id:wanted.id};
}
function dockRangeMeta_(grant){
 const ref=grant.ref,meta=dockMediaMetadata_(ref.id,false);
 dockRangeVerifyLinked_(ref,grant.driveMime,meta);
 // Drive's monotonically increasing version detects changes during read,
 // including changes that return to the same content checksum.
 if(typeof meta.version!=='string'||!/^[0-9]+$/.test(meta.version))throw Error('Drive version unavailable');
 return meta.version;
}
function dockRangeCheck(request){
 const grant=dockRangeGrant_(request);
 return {version:dockRangeMeta_(grant),size:grant.ref.size,revision:grant.ref.revision};
}
// Direct reads need a bearer token; Drive has no one-file read address. The token
// has the user's existing drive.file grant. dockPickerConfig already returns the
// same kind of token to this page; this call adds registration and access checks.
function dockRangeGrant(request){
 const grant=dockRangeGrant_(request);
 dockRangeMeta_(grant);
 return {token:ScriptApp.getOAuthToken(),size:grant.ref.size,revision:grant.ref.revision};
}
function dockRangeRead(request){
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
