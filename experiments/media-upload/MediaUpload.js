/** Experimental Apps Script server endpoint. NOT in src/ or the release allowlist. */
const DOCK_MEDIA_PROTOTYPE_LIMIT = 4*1024*1024;
const DOCK_MEDIA_PROTOTYPE_MIME = /^(?:image\/(?:png|jpeg|webp|gif|avif)|audio\/(?:mpeg|mp3|mp4|wav|x-wav|ogg|webm|aac|flac|aiff|x-aiff)|video\/(?:mp4|webm)|application\/pdf)$/;
const DOCK_MEDIA_PROTOTYPE_FIELDS = 'id,name,mimeType,trashed,size,sha256Checksum,version,parents,shared,driveId,capabilities(canAddChildren,canDownload)';
function dockMediaPrototypeRequest_(endpoint,opts) {
  // Called exclusively with fixed Google endpoints plus validated Drive IDs/parameters.
  const options=Object.assign({},opts||{},{muteHttpExceptions:true,headers:{Authorization:'Bearer '+ScriptApp.getOAuthToken()}});
  return UrlFetchApp.fetch(endpoint,options);
}
function dockMediaPrototypeJson_(response,allowed) {
  if(!allowed.includes(response.getResponseCode())) throw Error('Drive media request failed (HTTP '+response.getResponseCode()+')');
  return JSON.parse(response.getContentText('UTF-8'));
}
function dockMediaPrototypeMetadata_(id,allowMissing) {
  const response=dockMediaPrototypeRequest_('https://www.googleapis.com/drive/v3/files/'+encodeURIComponent(dockFileId_(id))+'?supportsAllDrives=true&fields='+encodeURIComponent(DOCK_MEDIA_PROTOTYPE_FIELDS));
  if(allowMissing&&response.getResponseCode()===404)return null;
  return dockMediaPrototypeJson_(response,[200]);
}
function dockMediaPrototypeWiki_(session) {
  const id=dockSessionFile_(session);
  const meta=dockMetadata_(dockDriveRequest_(id,'metadata'),id);
  if(!meta.capabilities||meta.capabilities.canEdit!==true||meta.capabilities.canModifyContent!==true)throw Error('Wiki is not editable');
  return id;
}
function dockMediaPrototypeFolder_(folderId) {
  const id=dockFileId_(folderId),meta=dockMediaPrototypeMetadata_(id,false);
  // A shared folder is fine: the page says so before anything is uploaded, and the
  // app never changes the sharing itself. Shared drives are not covered yet.
  if(!meta||meta.id!==id||meta.trashed||meta.mimeType!=='application/vnd.google-apps.folder'||meta.driveId||!meta.capabilities||meta.capabilities.canAddChildren!==true)throw Error('Choose a writable My Drive folder');
  return id;
}
// Whether a file lies in the wiki's own folder, so that a relative address finds it.
// Unknown counts as no: a member may not be allowed to see the folder.
function dockMediaBeside_(wikiId,parents){
  try{const own=dockMediaPrototypeMetadata_(wikiId,false).parents;return Array.isArray(own)&&Array.isArray(parents)&&parents.length===1&&own.includes(parents[0]);}catch(_){return false;}
}
function dockMediaPrototypeUser_(){return dockHash_(Utilities.newBlob(dockUser_()).getBytes());}
function dockMediaPrototypeToken_(claims){const body=Utilities.base64EncodeWebSafe(JSON.stringify(claims));return body+'.'+dockSign_(body);}
function dockMediaPrototypeVerify_(token,purpose,wikiId){
  if(typeof token!=='string'||token.length>4096)throw Error('Invalid media token');
  const parts=token.split('.');if(parts.length!==2)throw Error('Invalid media token');
  const expected=dockSign_(parts[0]);let diff=expected.length^parts[1].length;for(let i=0;i<expected.length;i++)diff|=expected.charCodeAt(i)^(parts[1].charCodeAt(i)||0);if(diff)throw Error('Invalid media token');
  let claim;try{claim=JSON.parse(Utilities.newBlob(Utilities.base64DecodeWebSafe(parts[0])).getDataAsString('UTF-8'));}catch(_){throw Error('Invalid media token');}
  if(!claim||claim.version!==1||claim.purpose!==purpose||claim.wikiId!==wikiId||claim.user!==dockMediaPrototypeUser_()||!Number.isSafeInteger(claim.expires)||claim.expires<=Date.now())throw Error('Expired or unrelated media token');
  return claim;
}
function dockMediaPrototypeDescriptor_(request){
  const name=request&&request.name,mime=request&&request.mime,size=request&&request.size,revision=request&&request.revision;
  if(typeof name!=='string'||!name.trim()||name.length>255||/[\x00-\x1f\x7f/\\]/.test(name)||typeof mime!=='string'||!DOCK_MEDIA_PROTOTYPE_MIME.test(mime)||!Number.isSafeInteger(size)||size<=0||size>DOCK_MEDIA_PROTOTYPE_LIMIT||typeof revision!=='string'||!/^[a-f0-9]{64}$/.test(revision))throw Error('Invalid or unsupported media descriptor');
  return {name,mime,size,revision};
}
// Caller may invoke only after the user selects a folder in the authenticated Picker.
// This checks real drive.file access; Picker action itself is not a cryptographic proof.
function dockMediaFolderKey_(wikiId){return 'dock.media.folder.'+wikiId;}
function dockMediaFolderGrant_(wikiId,folderId){
  const meta=dockMediaPrototypeMetadata_(folderId,false);
  return {destination:dockMediaPrototypeToken_({version:1,purpose:'media-folder',wikiId,user:dockMediaPrototypeUser_(),folderId,expires:Date.now()+12*3600000}),folder:folderId,name:String(meta.name||''),shared:meta.shared!==false};
}
function dockMediaSelectFolderPrototype(request){
  const wikiId=dockMediaPrototypeWiki_(request&&request.session),folderId=dockMediaPrototypeFolder_(request.folderId);
  PropertiesService.getUserProperties().setProperty(dockMediaFolderKey_(wikiId),folderId);
  return dockMediaFolderGrant_(wikiId,folderId);
}
// The folder this user chose last for this wiki, otherwise the wiki's own folder.
// An empty answer means that the user must choose one.
function dockMediaFolderPrototype(request){
  const wikiId=dockMediaPrototypeWiki_(request&&request.session),own=dockMediaPrototypeMetadata_(wikiId,false);
  const home=own.parents&&own.parents[0];
  for(const id of [PropertiesService.getUserProperties().getProperty(dockMediaFolderKey_(wikiId)),home]){
    if(!id)continue;
    try{return dockMediaFolderGrant_(wikiId,dockMediaPrototypeFolder_(id));}catch(_){}
  }
  return home?{suggest:home}:{};
}
function dockMediaReservePrototype(request){
  const wikiId=dockMediaPrototypeWiki_(request&&request.session),folder=dockMediaPrototypeVerify_(request.destination,'media-folder',wikiId),folderId=dockMediaPrototypeFolder_(folder.folderId),descriptor=dockMediaPrototypeDescriptor_(request);
  const response=dockMediaPrototypeRequest_('https://www.googleapis.com/drive/v3/files/generateIds?count=1&space=drive&type=files');
  const ids=dockMediaPrototypeJson_(response,[200]).ids;if(!Array.isArray(ids)||ids.length!==1)throw Error('Drive did not reserve a file ID');
  return {reservation:dockMediaPrototypeToken_({version:1,purpose:'media-upload',wikiId,user:dockMediaPrototypeUser_(),folderId,id:dockFileId_(ids[0]),expires:Date.now()+3600000,...descriptor})};
}
function dockMediaPrototypeConfirm_(claim,meta){
  if(!meta||meta.id!==claim.id||meta.trashed||meta.mimeType!==claim.mime||Number(meta.size)!==claim.size||!Array.isArray(meta.parents)||meta.parents.length!==1||meta.parents[0]!==claim.folderId||meta.driveId||!meta.capabilities||meta.capabilities.canDownload!==true)throw Error('Drive did not confirm private media metadata');
  if(meta.sha256Checksum&&meta.sha256Checksum!==claim.revision)throw Error('Drive media checksum mismatch');
  // Small-file prototype deliberately proves actual authorized readback byte-for-byte.
  const r=dockMediaPrototypeRequest_('https://www.googleapis.com/drive/v3/files/'+encodeURIComponent(claim.id)+'?alt=media&supportsAllDrives=true');
  if(r.getResponseCode()!==200)throw Error('Drive media readback failed');
  const data=r.getBlob().getBytes();if(data.length!==claim.size||dockHash_(data)!==claim.revision)throw Error('Drive media readback mismatch');
  return {confirmed:true,readable:true,reference:{version:1,storage:'tiddlydock',id:claim.id,mime:claim.mime,size:claim.size,revision:claim.revision}};
}
function dockMediaCommitPrototype(request){
  const wikiId=dockMediaPrototypeWiki_(request&&request.session),claim=dockMediaPrototypeVerify_(request.reservation,'media-upload',wikiId);
  dockMediaPrototypeFolder_(claim.folderId);dockMediaPrototypeDescriptor_(claim);dockFileId_(claim.id);
  const data=request.base64;
  if(typeof data!=='string'||data.length!==4*Math.ceil(claim.size/3)||!/^[A-Za-z0-9+/]+={0,2}$/.test(data))throw Error('Invalid encoded content');
  const bytes=Utilities.base64Decode(data);if(bytes.length!==claim.size||dockHash_(bytes)!==claim.revision)throw Error('Upload bytes do not match reservation');
  const existing=dockMediaPrototypeMetadata_(claim.id,true);
  if(existing)return dockMediaPrototypeConfirm_(claim,existing); // same reservation: no overwrite
  const boundary='dockmedia_'+Utilities.getUuid().replace(/-/g,'');
  const metadata={id:claim.id,name:claim.name,mimeType:claim.mime,parents:[claim.folderId]};
  const header='--'+boundary+'\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n'+JSON.stringify(metadata)+'\r\n--'+boundary+'\r\nContent-Type: '+claim.mime+'\r\n\r\n';
  const payload=Utilities.newBlob(header).getBytes().concat(bytes,Utilities.newBlob('\r\n--'+boundary+'--\r\n').getBytes());
  let response;
  try{response=dockMediaPrototypeRequest_('https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&supportsAllDrives=true&fields='+encodeURIComponent(DOCK_MEDIA_PROTOTYPE_FIELDS),{method:'post',contentType:'multipart/related; boundary='+boundary,payload});}catch(_){throw Error('Upload outcome unclear; retry with the same reservation');}
  if(![200,201,409].includes(response.getResponseCode()))throw Error('Upload not confirmed; retry with the same reservation (HTTP '+response.getResponseCode()+')');
  // Never rely on upload response alone; validate stored ID and actual readability.
  return dockMediaPrototypeConfirm_(claim,dockMediaPrototypeMetadata_(claim.id,false));
}

// Private, bounded readback for an already-authorized Drive file. Read-only wiki
// sessions may resolve media, but actual Drive access is checked on every read.
function dockMediaReadPrototype(request) {
  dockSessionFile_(request&&request.session);
  const ref=request&&request.reference;
  if(!ref||Object.keys(ref).sort().join(',')!=='id,mime,revision,size,storage,version'||ref.version!==1||ref.storage!=='tiddlydock')throw Error('Invalid media reference');
  dockMediaPrototypeDescriptor_({name:'media',mime:ref.mime,size:ref.size,revision:ref.revision});
  const id=dockFileId_(ref.id),meta=dockMediaPrototypeMetadata_(id,false);
  if(!meta||meta.id!==id||meta.trashed||meta.mimeType!==ref.mime||Number(meta.size)!==ref.size||meta.driveId||!meta.capabilities||meta.capabilities.canDownload!==true||(meta.sha256Checksum&&meta.sha256Checksum!==ref.revision))throw Error('Private media unavailable or changed');
  const r=dockMediaPrototypeRequest_('https://www.googleapis.com/drive/v3/files/'+encodeURIComponent(id)+'?alt=media&supportsAllDrives=true');
  if(r.getResponseCode()!==200)throw Error('Private media read failed');
  const bytes=r.getBlob().getBytes();
  if(bytes.length!==ref.size||dockHash_(bytes)!==ref.revision)throw Error('Private media readback mismatch');
  return {mime:ref.mime,size:ref.size,revision:ref.revision,base64:Utilities.base64Encode(bytes)};
}
