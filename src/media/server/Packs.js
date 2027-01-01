/** AniMus packs: one JSON file beside the wiki with the tiddlers of a large animation. And
 * documents the user selects for InstantWiki. Everything runs as the signed-in user with the
 * scopes TiddlyDock already has; the user has made or selected each file (drive.file). */
const DOCK_PACK_MAX=250*1024*1024;
const DOCK_PACK_NAME=/^[^\x00-\x1f\x7f/\\]{1,200}\.animus\.json$/i;
const DOCK_PACK_FIELDS='id,name,mimeType,trashed,size,sha256Checksum,version,capabilities(canDownload,canModifyContent)';
function dockPackMeta_(fileId){
 const id=dockFileId_(fileId);
 const meta=dockMediaJson_(dockMediaRequest_('https://www.googleapis.com/drive/v3/files/'+encodeURIComponent(id)+'?supportsAllDrives=true&fields='+encodeURIComponent(DOCK_PACK_FIELDS)),[200]);
 const size=Number(meta.size),can=meta.capabilities||{};
 // Only packs: a wiki must not be able to ask for other files this app happens to know.
 if(meta.id!==id||meta.trashed||meta.mimeType!=='application/json'||!DOCK_PACK_NAME.test(meta.name||''))throw Error('Not an AniMus pack [type]');
 if(can.canDownload!==true)throw Error('Download not allowed [download]');
 if(!/^[a-f0-9]{64}$/.test(meta.sha256Checksum||'')||!Number.isSafeInteger(size)||size<1||size>DOCK_PACK_MAX)throw Error('Pack cannot be read [size]');
 return {id,name:meta.name,size,revision:meta.sha256Checksum,canEdit:can.canModifyContent===true};
}
function dockPackOpen(request){
 dockSessionFile_(request&&request.session);dockMediaUser_();
 return Object.assign({token:ScriptApp.getOAuthToken()},dockPackMeta_(request.fileId));
}
// When the browser cannot read from Drive itself.
function dockPackRead(request){
 dockSessionFile_(request&&request.session);dockMediaUser_();
 const meta=dockPackMeta_(request.fileId),start=request.start,length=request.length;
 if(meta.revision!==request.revision)throw Error('Pack changed while it was read [changed]');
 if(!Number.isSafeInteger(start)||start<0||!Number.isSafeInteger(length)||length<=0||length>8*1024*1024||start+length>meta.size)throw Error('Invalid pack range');
 const response=dockResumeFetch_('https://www.googleapis.com/drive/v3/files/'+encodeURIComponent(meta.id)+'?alt=media&supportsAllDrives=true',{headers:{Range:'bytes='+start+'-'+(start+length-1),'Accept-Encoding':'identity'}});
 const bytes=response.getBlob().getBytes();
 if(response.getResponseCode()!==206||bytes.length!==length)throw Error('Drive did not honor exact pack range');
 return {base64:Utilities.base64Encode(bytes)};
}
const DOCK_DOC_MAX=20*1024*1024;
const DOCK_DOC_EXPORT={
 'application/vnd.google-apps.document':['application/vnd.openxmlformats-officedocument.wordprocessingml.document','docx'],
 'application/vnd.google-apps.spreadsheet':['application/vnd.openxmlformats-officedocument.spreadsheetml.sheet','xlsx']};
const DOCK_DOC_NAME=/\.(?:pdf|docx|odt|txt|md|html?|xlsx|xls|ods|csv|tsv)$/i;
function dockDocument(request){
 dockMediaWiki_(request&&request.session);dockMediaUser_();
 const id=dockFileId_(request.fileId),base='https://www.googleapis.com/drive/v3/files/'+encodeURIComponent(id);
 const meta=dockMediaJson_(dockMediaRequest_(base+'?supportsAllDrives=true&fields='+encodeURIComponent('id,name,mimeType,trashed,size,capabilities(canDownload)')),[200]);
 const as=DOCK_DOC_EXPORT[meta.mimeType];
 if(meta.id!==id||meta.trashed||(!as&&!DOCK_DOC_NAME.test(meta.name||'')))throw Error('Document type [type]');
 if(!meta.capabilities||meta.capabilities.canDownload!==true)throw Error('Download not allowed [download]');
 if(!as&&Number(meta.size)>DOCK_DOC_MAX)throw Error('Document too large [size]');
 const response=dockMediaRequest_(as?base+'/export?mimeType='+encodeURIComponent(as[0]):base+'?alt=media&supportsAllDrives=true');
 // Google exports at most 10 MB and answers 403 above that.
 if(response.getResponseCode()===403&&as)throw Error('Document too large [export]');
 if(response.getResponseCode()!==200)throw Error('Drive document request failed (HTTP '+response.getResponseCode()+')');
 const bytes=response.getBlob().getBytes();
 if(!bytes.length||bytes.length>DOCK_DOC_MAX)throw Error('Document too large [size]');
 return {name:String(meta.name||'Dokument')+(as?'.'+as[1]:''),mime:as?as[0]:String(meta.mimeType),base64:Utilities.base64Encode(bytes)};
}
