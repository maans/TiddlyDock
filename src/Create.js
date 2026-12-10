/** New-file creation only. A reserved Drive ID makes retries safe after lost ACKs. */
const DOCK_CREATE_FIELDS='id,name,mimeType,trashed,size,sha256Checksum,parents,appProperties';
function dockCreateRequestId_(value) {
  if(typeof value!=='string'||!/^[a-f0-9-]{36}$/i.test(value))throw new Error('Ugyldig oprettelse.');
  return value;
}
function dockCreateProperties_() {dockUser_();return PropertiesService.getUserProperties();}
function dockCreateFetch_(path,options) {
  const result=UrlFetchApp.fetch('https://www.googleapis.com/'+path,Object.assign({method:'get',muteHttpExceptions:true,
    headers:{Authorization:'Bearer '+ScriptApp.getOAuthToken()}},options||{}));
  const status=result.getResponseCode();let data=null;
  try {data=JSON.parse(result.getContentText('UTF-8'));}catch(_){}
  return {status,data};
}
function dockCreateGet_(id) {
  return dockCreateFetch_('drive/v3/files/'+encodeURIComponent(dockFileId_(id))+'?supportsAllDrives=true&fields='+encodeURIComponent(DOCK_CREATE_FIELDS));
}
function dockCreationReceipt_(meta,ticket) {
  if(!meta||meta.id!==ticket.fileId||meta.trashed||meta.mimeType!=='text/html'||
    !Array.isArray(meta.parents)||!meta.parents.includes(ticket.folderId)||
    meta.appProperties?.tiddlyDockCreation!==ticket.requestId||meta.appProperties?.sourceSha256!==ticket.sha) {
    throw new Error('Drev har ikke bekræftet den oprettede wiki. Intet eksisterende indhold er overskrevet.');
  }
  if(!ticket.confirmedAt) {
    const confirmedSha=dockMetadataSha_(meta)||dockHash_(dockReadWikiBlob_(ticket.fileId).getBytes());
    if(confirmedSha!==ticket.sha)throw new Error('Drev har ikke bekræftet wikiens indhold. Genoptag oprettelsen.');
    ticket.confirmedAt=Date.now();dockCreateProperties_().setProperty('dock-create:'+ticket.requestId,JSON.stringify(ticket));
  }
  try {dockRememberFile_(meta.id,meta.name||ticket.name,'',true);}catch(_){}
  return {ok:true,fileId:meta.id,name:String(meta.name||ticket.name),url:dockAccountUrl_()+'&fileId='+encodeURIComponent(meta.id)};
}
function dockCreateStatus(request) {
  const requestId=dockCreateRequestId_(request&&request.requestId),properties=dockCreateProperties_();
  const raw=properties.getProperty('dock-create:'+requestId);if(!raw)return {ok:false,state:'not-started'};
  const ticket=JSON.parse(raw),result=dockCreateGet_(ticket.fileId);
  if(result.status===404)return {ok:false,state:'pending'};
  if(result.status!==200)throw new Error('Drev kunne ikke bekræfte oprettelsen. Prøv igen (HTTP '+result.status+').');
  return dockCreationReceipt_(result.data,ticket);
}
function dockCreateWiki(request) {
  const requestId=dockCreateRequestId_(request&&request.requestId),properties=dockCreateProperties_();
  const folderId=dockFileId_(request.folderId),html=dockUnpack_(request);dockHtmlKind_(html);
  const size=dockUtf8Size_(html);if(size>DOCK_MAX_WIKI_BYTES)throw new Error('Wikien er for stor til oprettelse (maks. 25 MB).');
  const sha=dockHash_(html),name=String(request.name||'Min wiki').trim().replace(/[\u0000-\u001f/\\]/g,'-').slice(0,150).replace(/\.html?$/i,'')+'.html';
  const key='dock-create:'+requestId,lock=LockService.getScriptLock();
  if(!lock.tryLock(30000))throw new Error('Drev er optaget. Prøv igen.');
  try {
    const raw=properties.getProperty(key);let ticket=raw?JSON.parse(raw):null;
    if(ticket) {
      if(ticket.sha!==sha||ticket.folderId!==folderId||ticket.name!==name)throw new Error('Denne oprettelse har andre valg. Genoptag den oprindelige oprettelse.');
      const existing=dockCreateGet_(ticket.fileId);
      if(existing.status===200)return dockCreationReceipt_(existing.data,ticket);
      if(existing.status!==404)throw new Error('Drev kunne ikke kontrollere oprettelsen (HTTP '+existing.status+').');
    }
    const folder=dockCreateFetch_('drive/v3/files/'+encodeURIComponent(folderId)+'?supportsAllDrives=true&fields='+
      encodeURIComponent('id,mimeType,trashed,capabilities(canAddChildren)'));
    if(folder.status!==200||folder.data?.id!==folderId||folder.data?.trashed||
      folder.data?.mimeType!=='application/vnd.google-apps.folder'||folder.data?.capabilities?.canAddChildren!==true) {
      throw new Error('Du kan ikke oprette filer i den valgte mappe. Vælg en mappe med skriveadgang.');
    }
    if(!ticket) {
      const generated=dockCreateFetch_('drive/v3/files/generateIds?count=1&space=drive&type=files');
      const id=generated.data?.ids?.[0];
      if(generated.status!==200||!id)throw new Error('Drev kunne ikke reservere en ny fil.');
      ticket={fileId:dockFileId_(id),requestId,folderId,name,sha,createdAt:Date.now()};
      // Persist BEFORE sending bytes. Any retry uses this same unique ID.
      properties.setProperty(key,JSON.stringify(ticket));
    }
    const boundary='tiddlydock_'+Utilities.getUuid();
    const meta={id:ticket.fileId,name,mimeType:'text/html',parents:[folderId],
      appProperties:{tiddlyDockCreation:requestId,sourceSha256:sha}};
    const body='--'+boundary+'\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n'+JSON.stringify(meta)+
      '\r\n--'+boundary+'\r\nContent-Type: text/html; charset=UTF-8\r\n\r\n'+html+'\r\n--'+boundary+'--';
    const result=dockCreateFetch_('upload/drive/v3/files?uploadType=multipart&supportsAllDrives=true&fields='+encodeURIComponent(DOCK_CREATE_FIELDS),
      {method:'post',contentType:'multipart/related; boundary='+boundary,payload:body});
    if(result.status===409) {
      const existing=dockCreateGet_(ticket.fileId);
      if(existing.status===200)return dockCreationReceipt_(existing.data,ticket);
    }
    if(result.status<200||result.status>=300)throw new Error('Drev har ikke bekræftet oprettelsen. Genoptag for at kontrollere samme fil (HTTP '+result.status+').');
    let confirmed=result.data;
    if(!dockMetadataSha_(confirmed)) {
      const fetched=dockCreateGet_(ticket.fileId);if(fetched.status===200)confirmed=fetched.data;
    }
    return dockCreationReceipt_(confirmed,ticket);
  } finally {lock.releaseLock();}
}

/** Forge carries an Edition choice, never arbitrary fetch URLs or credentials. */
function dockForgeConfig_(params) {
  if(params.create!=='forge')return null;
  const editionId=String(params.edition||'');
  if(!/^[a-z0-9][a-z0-9-]{0,99}$/.test(editionId))throw new Error('Vælg en Edition på Forge.');
  return {editionId,language:/^da(?:-|$)/i.test(String(params.lang||''))?'da-DK':'en-GB'};
}

