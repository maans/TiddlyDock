/** Experimental: wikis above the size Apps Script can carry. Requires App,
 * DriveStore, Create, MediaUpload and ResumableHost. The browser moves the bytes;
 * the server decides. All bytes but the last piece go straight to Drive. Drive
 * stores nothing in the wiki until the server itself sends that last piece, under
 * the same lock and straight after the same SHA-256 conflict check as dockSaveWiki.
 */
const DOCK_LARGE_MAX=150000000; // test target, not a product limit
const DOCK_LARGE_UNIT=256*1024;
function dockLargeInput_(request){
 const size=request&&request.size,sha=request&&request.sha;
 if(!Number.isSafeInteger(size)||size<1||size>DOCK_LARGE_MAX)throw Error('Wikien er for stor (maks. '+DOCK_LARGE_MAX/1000000+' MB).');
 if(typeof sha!=='string'||!DOCK_SHA256_PATTERN.test(sha))throw Error('Ugyldig kontrolsum.');
 const origin=dockResumeOrigin_(request.origin);
 if(!origin)throw Error('Ugyldig upload-adresse.');
 return {size,sha,origin,user:dockMediaPrototypeUser_()};
}
function dockLargeTail_(size){return Math.floor((size-1)/DOCK_LARGE_UNIT)*DOCK_LARGE_UNIT;}
function dockLargeUri_(uri,fileId){
 // For an existing file Google puts its ID in the path; the rest is the same.
 const base='https://www.googleapis.com/upload/drive/v3/files',own=base+'/'+dockFileId_(fileId)+'?';
 dockResumeUri_(typeof uri==='string'&&uri.startsWith(own)?base+'?'+uri.slice(own.length):uri);
 return uri;
}
function dockLargeSession_(url,method,state,meta){
 const response=dockResumeFetch_(url,{method,contentType:'application/json',payload:JSON.stringify(meta),
  headers:{'X-Upload-Content-Type':'text/html','X-Upload-Content-Length':String(state.size),Origin:state.origin}});
 if(response.getResponseCode()!==200)throw Error('Drev startede ikke overførslen (HTTP '+response.getResponseCode()+').');
 state.uri=dockLargeUri_(dockResumeHeader_(response,'Location'),state.fileId);
 // One unfinished transfer per wiki and user. A newer one replaces it.
 state.operation=dockHash_(Utilities.getUuid());
 dockResumeProps_().setProperty('dock.large.'+state.fileId,JSON.stringify(state));
 return {operation:state.operation,fileId:state.fileId,uri:state.uri,tail:dockLargeTail_(state.size)};
}
function dockLargeLoad_(request){
 const raw=dockResumeProps_().getProperty('dock.large.'+dockFileId_(request&&request.fileId)),state=raw?JSON.parse(raw):null;
 if(!state||state.operation!==request.operation||state.user!==dockMediaPrototypeUser_())throw Error('Overførslen er afløst af en nyere. Prøv igen.');
 return state;
}
function dockLargeForget_(state){dockResumeProps_().deleteProperty('dock.large.'+state.fileId);}
function dockLargeEditable_(fileId){
 const meta=dockMetadata_(dockDriveRequest_(fileId,'metadata'),fileId);
 if(!meta.capabilities||meta.capabilities.canEdit!==true||meta.capabilities.canModifyContent!==true)throw Error('Du har ikke skriveadgang til den valgte fil. Hent din egen kopi med Gem-knappen.');
 const sha=dockMetadataSha_(meta);
 // Small wikis are re-read when Drive gives no checksum. That is not possible here.
 if(!sha)throw Error('Drev oplyste ingen kontrolsum. Intet er skrevet. Prøv igen.');
 return sha;
}
const DOCK_LARGE_CONFLICT={ok:false,error:'CONFLICT',message:'Der ligger en nyere wiki på Drev. Intet er overskrevet. Hent din egen kopi med Gem-knappen.'};
const dockLargeSaved_=(sha,size,extra)=>({ok:true,baseSha:sha,size,savedAt:new Date().toISOString(),verification:'drive-sha256',...extra});
function dockLargeSavePrototype(request){
 const fileId=dockSessionFile_(request&&request.session),input=dockLargeInput_(request),baseSha=String(request.baseSha||'');
 if(!DOCK_SHA256_PATTERN.test(baseSha))throw Error('Ugyldig eller manglende åbningsversion. Genindlæs siden.');
 const current=dockLargeEditable_(fileId);
 if(current===input.sha)return {result:dockLargeSaved_(current,input.size,{alreadySaved:true})};
 // Known before anything is sent. The binding check is the one in the commit.
 if(current!==baseSha)return {result:DOCK_LARGE_CONFLICT};
 return dockLargeSession_('https://www.googleapis.com/upload/drive/v3/files/'+fileId+'?uploadType=resumable&supportsAllDrives=true','patch',{kind:'save',fileId,baseSha,...input},{mimeType:'text/html'});
}
// The caller has checked the folder. A reserved ID makes a repeated start harmless.
function dockLargeCreate_(folderId,request){
 const input=dockLargeInput_(request),requestId=dockCreateRequestId_(request.requestId);
 const name=String(request.name||'Min wiki').trim().replace(/[\u0000-\u001f/\\]/g,'-').slice(0,150).replace(/\.html?$/i,'')+'.html';
 const props=dockResumeProps_(),key='dock.large.create.'+requestId,raw=props.getProperty(key);
 let ticket=raw?JSON.parse(raw):null;
 if(ticket&&(ticket.sha!==input.sha||ticket.folderId!==folderId))throw Error('Denne oprettelse har andre valg. Begynd forfra.');
 if(!ticket){
  const id=(dockMediaPrototypeJson_(dockMediaPrototypeRequest_('https://www.googleapis.com/drive/v3/files/generateIds?count=1&space=drive&type=files'),[200]).ids||[])[0];
  ticket={requestId,folderId,name,sha:input.sha,fileId:dockFileId_(id)};
  props.setProperty(key,JSON.stringify(ticket));
 }
 const existing=dockCreateGet_(ticket.fileId);
 if(existing.status===200)return {result:dockLargeCreated_(existing.data,ticket)};
 if(existing.status!==404)throw Error('Drev kunne ikke kontrollere oprettelsen (HTTP '+existing.status+').');
 return dockLargeSession_('https://www.googleapis.com/upload/drive/v3/files?uploadType=resumable&supportsAllDrives=true','post',{kind:'create',...input,...ticket},
  {id:ticket.fileId,name:ticket.name,mimeType:'text/html',parents:[folderId],appProperties:{tiddlyDockCreation:requestId,sourceSha256:input.sha}});
}
function dockLargeCreated_(meta,ticket){
 if(!meta||meta.id!==ticket.fileId||meta.trashed||meta.mimeType!=='text/html'||!Array.isArray(meta.parents)||!meta.parents.includes(ticket.folderId)||
  meta.appProperties?.tiddlyDockCreation!==ticket.requestId||dockMetadataSha_(meta)!==ticket.sha)throw Error('Drev har ikke bekræftet den oprettede wiki. Intet eksisterende indhold er overskrevet.');
 dockResumeProps_().deleteProperty('dock.large.create.'+ticket.requestId);
 return {ok:true,created:true,fileId:meta.id,name:String(meta.name||ticket.name),baseSha:ticket.sha};
}
function dockLargeStatus_(state){
 const r=dockResumeFetch_(dockLargeUri_(state.uri,state.fileId),{method:'put',headers:{'Content-Range':'bytes */'+state.size},payload:[]});
 return dockResumeStatus_(r,state);
}
function dockLargeProbePrototype(request){return dockLargeStatus_(dockLargeLoad_(request));}
function dockLargeCommitPrototype(request){
 const state=dockLargeLoad_(request),tail=dockLargeTail_(state.size),length=state.size-tail,base64=request.base64;
 if(typeof base64!=='string'||base64.length!==4*Math.ceil(length/3)||!/^[A-Za-z0-9+/]+={0,2}$/.test(base64))throw Error('Ugyldig afslutning på overførslen.');
 const bytes=Utilities.base64Decode(base64);if(bytes.length!==length)throw Error('Ugyldig afslutning på overførslen.');
 const lock=LockService.getScriptLock();
 if(!lock.tryLock(30000))throw Error('Google Drev er optaget. Prøv igen senere.');
 try{
  const status=dockLargeStatus_(state);
  if(status.retryable)throw Error('Google Drev svarede ikke. Prøver igen.');
  if(!status.complete){
   if(status.offset!==tail)return {offset:status.offset};
   if(state.kind==='save'){
    const current=dockLargeEditable_(state.fileId);
    if(current===state.sha){dockLargeForget_(state);return {result:dockLargeSaved_(current,state.size,{alreadySaved:true})};}
    if(current!==state.baseSha){
     dockLargeForget_(state);
     try{dockResumeFetch_(dockLargeUri_(state.uri,state.fileId),{method:'delete'});}catch(_){}
     return {result:DOCK_LARGE_CONFLICT};
    }
   }
   const sent=dockResumeStatus_(dockResumeFetch_(dockLargeUri_(state.uri,state.fileId),{method:'put',contentType:'text/html',headers:{'Content-Range':'bytes '+tail+'-'+(state.size-1)+'/'+state.size},payload:bytes}),state);
   if(!sent.complete)throw Error('Google Drev har ikke bekræftet det gemte indhold. Behold siden åben og hent en lokal kopi.');
  }
  // Drive's own checksum of the stored file decides, not the upload answer.
  if(state.kind==='create'){
   const made=dockCreateGet_(state.fileId);
   if(made.status!==200)throw Error('Drev har ikke bekræftet den oprettede wiki. Intet eksisterende indhold er overskrevet.');
   const result=dockLargeCreated_(made.data,state);dockLargeForget_(state);return {result};
  }
  if(dockLargeEditable_(state.fileId)!==state.sha)throw Error('Google Drev har ikke bekræftet det gemte indhold. Behold siden åben og hent en lokal kopi.');
  dockLargeForget_(state);return {result:dockLargeSaved_(state.sha,state.size)};
 }finally{lock.releaseLock();}
}
// Everything the page needs to open the wiki itself. The token has the user's
// existing drive.file grant, like the one dockPickerConfig returns today.
function dockLargeOpen_(fileId){
 const meta=dockMetadata_(dockDriveRequest_(fileId,'metadata'),fileId),sha=dockMetadataSha_(meta),size=Number(meta.size);
 if(!sha||!Number.isSafeInteger(size)||size<1)throw Error('Drev oplyste ingen kontrolsum. Prøv igen.');
 if(size>DOCK_LARGE_MAX)throw Error('Wikien er for stor (maks. '+DOCK_LARGE_MAX/1000000+' MB).');
 const canEdit=!!(meta.capabilities&&meta.capabilities.canEdit===true&&meta.capabilities.canModifyContent===true);
 return {fileId,size,sha,token:ScriptApp.getOAuthToken(),script:dockBrowserScript_(),
  context:{session:dockIssueSession_(fileId),baseSha:sha,fileId,name:String(meta.name||'wiki.html'),canEdit,waitMs:size>20000000?5000:1000,account:dockUser_(),appUrl:ScriptApp.getService().getUrl()}};
}
