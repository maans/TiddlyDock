/** Media beside a wiki: destination folder and shared checks. Everything runs as the
 * signed-in user with the scopes TiddlyDock already has, and never changes sharing.
 * Script Property TIDDLYDOCK_MEDIA=off switches the whole media part off at once,
 * without a new release: pages opened afterwards are as before, and calls are refused. */
function dockMediaOn_(){return String(PropertiesService.getScriptProperties().getProperty('TIDDLYDOCK_MEDIA')||'').trim().toLowerCase()!=='off';}
const DOCK_MEDIA_MIME = /^(?:image\/(?:png|jpeg|webp|gif|avif)|audio\/(?:mpeg|mp3|mp4|wav|x-wav|ogg|webm|aac|flac|aiff|x-aiff)|video\/(?:mp4|webm)|application\/pdf|text\/html)$/;
const DOCK_MEDIA_FIELDS = 'id,name,mimeType,trashed,size,sha256Checksum,version,parents,shared,driveId,capabilities(canAddChildren,canDownload)';
// What an open wiki gets. Never a reason for the wiki not to open.
function dockMediaPage_(){
  try{return dockMediaOn_()?'\n'+Utilities.ungzip(Utilities.newBlob(Utilities.base64Decode(DOCK_MEDIA_PAGE),'application/gzip')).getDataAsString('UTF-8'):'';}
  catch(error){console.error('TiddlyDock media: '+error.message);return '';}
}
// The PDF engine, compressed, when a PDF is opened.
function dockMediaPdf(request){dockSessionFile_(request&&request.session);dockMediaUser_();return DOCK_MEDIA_PDF;}
function dockMediaRequest_(endpoint,opts) {
  // Called exclusively with fixed Google endpoints plus validated Drive IDs/parameters.
  const options=Object.assign({},opts||{},{muteHttpExceptions:true,headers:{Authorization:'Bearer '+ScriptApp.getOAuthToken()}});
  return UrlFetchApp.fetch(endpoint,options);
}
function dockMediaJson_(response,allowed) {
  if(!allowed.includes(response.getResponseCode())) throw Error('Drive media request failed (HTTP '+response.getResponseCode()+')');
  return JSON.parse(response.getContentText('UTF-8'));
}
function dockMediaMetadata_(id,allowMissing) {
  const response=dockMediaRequest_('https://www.googleapis.com/drive/v3/files/'+encodeURIComponent(dockFileId_(id))+'?supportsAllDrives=true&fields='+encodeURIComponent(DOCK_MEDIA_FIELDS));
  if(allowMissing&&response.getResponseCode()===404)return null;
  return dockMediaJson_(response,[200]);
}
function dockMediaWiki_(session) {
  const id=dockSessionFile_(session);
  const meta=dockMetadata_(dockDriveRequest_(id,'metadata'),id);
  if(!meta.capabilities||meta.capabilities.canEdit!==true||meta.capabilities.canModifyContent!==true)throw Error('Wiki is not editable');
  return id;
}
function dockMediaFolder_(folderId) {
  const id=dockFileId_(folderId),meta=dockMediaMetadata_(id,false);
  // A shared folder is fine: the page says so before anything is uploaded, and the
  // app never changes the sharing itself. Shared drives are not covered yet.
  if(!meta||meta.id!==id||meta.trashed||meta.mimeType!=='application/vnd.google-apps.folder'||meta.driveId||!meta.capabilities||meta.capabilities.canAddChildren!==true)throw Error('Choose a writable My Drive folder');
  return id;
}
// Whether a file lies in the wiki's own folder, so that a relative address finds it.
// Unknown counts as no: a member may not be allowed to see the folder.
function dockMediaBeside_(wikiId,parents){
  try{const own=dockMediaMetadata_(wikiId,false).parents;return Array.isArray(own)&&Array.isArray(parents)&&parents.length===1&&own.includes(parents[0]);}catch(_){return false;}
}
function dockMediaUser_(){if(!dockMediaOn_())throw Error('Mediedelen er slået fra. [off]');return dockHash_(Utilities.newBlob(dockUser_()).getBytes());}
function dockMediaToken_(claims){const body=Utilities.base64EncodeWebSafe(JSON.stringify(claims));return body+'.'+dockSign_(body);}
function dockMediaVerify_(token,purpose,wikiId){
  if(typeof token!=='string'||token.length>4096)throw Error('Invalid media token');
  const parts=token.split('.');if(parts.length!==2)throw Error('Invalid media token');
  const expected=dockSign_(parts[0]);let diff=expected.length^parts[1].length;for(let i=0;i<expected.length;i++)diff|=expected.charCodeAt(i)^(parts[1].charCodeAt(i)||0);if(diff)throw Error('Invalid media token');
  let claim;try{claim=JSON.parse(Utilities.newBlob(Utilities.base64DecodeWebSafe(parts[0])).getDataAsString('UTF-8'));}catch(_){throw Error('Invalid media token');}
  if(!claim||claim.version!==1||claim.purpose!==purpose||claim.wikiId!==wikiId||claim.user!==dockMediaUser_()||!Number.isSafeInteger(claim.expires)||claim.expires<=Date.now())throw Error('Expired or unrelated media token');
  return claim;
}
// Caller may invoke only after the user selects a folder in the authenticated Picker.
// This checks real drive.file access; Picker action itself is not a cryptographic proof.
function dockMediaFolderKey_(wikiId){return 'dock.media.folder.'+wikiId;}
function dockMediaFolderGrant_(wikiId,folderId){
  const meta=dockMediaMetadata_(folderId,false);
  return {destination:dockMediaToken_({version:1,purpose:'media-folder',wikiId,user:dockMediaUser_(),folderId,expires:Date.now()+12*3600000}),folder:folderId,name:String(meta.name||''),shared:meta.shared!==false};
}
function dockMediaSelectFolder(request){
  const wikiId=dockMediaWiki_(request&&request.session),folderId=dockMediaFolder_(request.folderId);
  PropertiesService.getUserProperties().setProperty(dockMediaFolderKey_(wikiId),folderId);
  return dockMediaFolderGrant_(wikiId,folderId);
}
// The folder this user chose last for this wiki, otherwise the wiki's own folder.
// An empty answer means that the user must choose one.
function dockMediaFolder(request){
  const wikiId=dockMediaWiki_(request&&request.session),own=dockMediaMetadata_(wikiId,false);
  const home=own.parents&&own.parents[0];
  for(const id of [PropertiesService.getUserProperties().getProperty(dockMediaFolderKey_(wikiId)),home]){
    if(!id)continue;
    try{return dockMediaFolderGrant_(wikiId,dockMediaFolder_(id));}catch(_){}
  }
  return home?{suggest:home}:{};
}
