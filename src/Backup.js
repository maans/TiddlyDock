/**
 * Only for the rare case where changes could not be saved in the wiki: a small JSON
 * file in the user's own My Drive, offered the next time the wiki is opened. One Drive
 * call to write it and one to remove it. Nothing happens here in ordinary use.
 */
const DOCK_BACKUP_BYTES=10000000;
function dockBackupKey_(fileId) {return 'dock-backup:'+fileId;}
function dockBackupList_(raw) {
  try {
    const list=JSON.parse(raw||'[]');
    return (Array.isArray(list)?list:[]).filter(x=>x&&/^[A-Za-z0-9_-]{10,200}$/.test(x.id||'')&&typeof x.tab==='string').slice(-5);
  } catch(_) {return [];}
}
function dockBackupChange_(fileId,change) {
  const lock=LockService.getUserLock();if(!lock.tryLock(10000))throw new Error('Forbindelsen er optaget. Prøv igen.');
  try {
    const props=PropertiesService.getUserProperties(),key=dockBackupKey_(fileId),list=change(dockBackupList_(props.getProperty(key)));
    if(list.length)props.setProperty(key,JSON.stringify(list.slice(-5)));else props.deleteProperty(key);
  } finally {lock.releaseLock();}
}
function dockBackupTab_(request) {
  const tab=String(request&&request.tab||'');if(!/^[A-Za-z0-9-]{16,40}$/.test(tab))throw new Error('Ugyldig forespørgsel.');return tab;
}
function dockSaveBackup(request) {
  const fileId=dockSessionFile_(request&&request.session),tab=dockBackupTab_(request),data=String(request.data||'');
  if(!data||dockUtf8Size_(data)>DOCK_BACKUP_BYTES)throw new Error('Backuppen er for stor. Hent din egen kopi med Gem-knappen.');
  const parsed=JSON.parse(data);
  if(!parsed||!Array.isArray(parsed.tiddlers)||!Array.isArray(parsed.deleted))throw new Error('Ugyldig backup.');
  const count=parsed.tiddlers.length+parsed.deleted.length,at=Date.now();
  const old=dockBackupList_(PropertiesService.getUserProperties().getProperty(dockBackupKey_(fileId))).find(x=>x.tab===tab);
  let id='';
  if(old) {
    const result=dockCreateFetch_('upload/drive/v3/files/'+encodeURIComponent(old.id)+'?uploadType=media&fields=id',
      {method:'patch',contentType:'application/json; charset=UTF-8',payload:data});
    if(result.status===200)id=old.id;
  }
  if(!id) {
    const name=String(request.name||'wiki').replace(/[\u0000-\u001f/\\]/g,'-').replace(/\.html?$/i,'').slice(0,120);
    const meta={name:name+' – '+(String(request.label||'').replace(/[\u0000-\u001f/\\]/g,'-').slice(0,40)||'unsaved changes')+'.json',mimeType:'application/json',appProperties:{tiddlyDockBackupOf:fileId}};
    const boundary='dock_backup_'+Utilities.getUuid();
    const result=dockCreateFetch_('upload/drive/v3/files?uploadType=multipart&fields=id',{method:'post',contentType:'multipart/related; boundary='+boundary,
      payload:'--'+boundary+'\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n'+JSON.stringify(meta)+
        '\r\n--'+boundary+'\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n'+data+'\r\n--'+boundary+'--'});
    if(result.status!==200)throw new Error('Drev kunne ikke gemme backuppen (HTTP '+result.status+').');
    id=dockFileId_(result.data&&result.data.id);
  }
  dockBackupChange_(fileId,list=>list.filter(x=>x.tab!==tab).concat({id,tab,at,count}));
  return {ok:true};
}
function dockReadBackup(request) {
  const fileId=dockSessionFile_(request&&request.session),tab=dockBackupTab_(request);
  const entry=dockBackupList_(PropertiesService.getUserProperties().getProperty(dockBackupKey_(fileId))).find(x=>x.tab===tab);
  if(!entry)throw new Error('Backuppen findes ikke længere.');
  return {data:dockDriveRequest_(entry.id,'content').getContentText('UTF-8')};
}
// Moved to Drive's trash, where Google keeps it for 30 days.
function dockDropBackup(request) {
  const fileId=dockSessionFile_(request&&request.session),tab=dockBackupTab_(request);let id='';
  dockBackupChange_(fileId,list=>{const x=list.find(y=>y.tab===tab);id=x?x.id:'';return list.filter(y=>y.tab!==tab);});
  if(id)dockCreateFetch_('drive/v3/files/'+encodeURIComponent(id)+'?fields=id',{method:'patch',contentType:'application/json',payload:'{"trashed":true}'});
  return {ok:true};
}
/** The newest file for merging in the browser. One Drive call, only when versions differ. */
function dockReadLatest(request) {
  const session=dockSessionData_(request&&request.session),fileId=dockFileId_(session.fileId),at=Date.now();
  const html=dockReadWikiBlob_(fileId).getDataAsString('UTF-8');dockCheckHtml_(html);
  const sha=dockHash_(html);let by=null;
  try {
    const saved=JSON.parse(CacheService.getScriptCache().get('dock-saved:'+fileId)||'null');
    if(saved&&saved.sha===sha)by={self:saved.user===dockHash_(dockUser_()),name:session.edit===true?saved.name||'':'',person:session.edit===true?saved.person||'':''};
  } catch(_) {}
  const plain=request.plain===true;
  return {ok:true,sha,at,by,encoding:plain?'plain':'gzip-base64',
    data:plain?html:Utilities.base64Encode(Utilities.gzip(Utilities.newBlob(html,'text/html','wiki.html'),'wiki.html.gz').getBytes())};
}
